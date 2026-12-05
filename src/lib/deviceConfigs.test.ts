import { describe, expect, it } from "vitest";
import {
  activeDeviceConfig,
  afterDeviceLost,
  canGoExclusive,
  deleteDeviceConfig,
  deviceConfigSummary,
  deviceLabel,
  hqplayerAddress,
  isConnected,
  parsePort,
  saveDeviceConfig,
  STARTUP_SYSTEM_DEFAULT,
  startupDeviceConfig,
  supportedRatesText,
} from "./deviceConfigs";
import { translator } from "./i18n/core";
import type { DeviceConfig, OutputDevice } from "./subsonic/types";

const desk: DeviceConfig = {
  id: "desk",
  name: "Desk DAC",
  device: "coreaudio:dac",
  matchSourceRate: true,
  supportedRates: [],
  exclusiveOutput: true,
  lockDevice: false,
  hqplayer: null,
};
const speakers: DeviceConfig = {
  id: "speakers",
  name: "Speakers",
  device: null,
  matchSourceRate: false,
  supportedRates: [],
  exclusiveOutput: false,
  lockDevice: false,
  hqplayer: null,
};
const prefs = {
  deviceConfigs: [desk, speakers],
  activeDeviceConfig: "desk",
  startupDeviceConfig: null,
};

describe("activeDeviceConfig", () => {
  it("finds the config by id", () => {
    expect(activeDeviceConfig(prefs)).toBe(desk);
  });

  it("is the system default with no config active, or one that was deleted", () => {
    expect(activeDeviceConfig({ ...prefs, activeDeviceConfig: null })).toBeNull();
    expect(activeDeviceConfig({ ...prefs, activeDeviceConfig: "gone" })).toBeNull();
  });
});

describe("saveDeviceConfig", () => {
  it("adds a new config and makes it the active one", () => {
    const fresh = { ...speakers, id: "new", name: "Headphones" };
    expect(saveDeviceConfig(prefs, fresh)).toEqual({
      deviceConfigs: [desk, speakers, fresh],
      activeDeviceConfig: "new",
      startupDeviceConfig: null,
    });
  });

  it("edits a config in place without changing which one is active", () => {
    const renamed = { ...speakers, name: "Living room" };
    expect(saveDeviceConfig(prefs, renamed)).toEqual({
      deviceConfigs: [desk, renamed],
      activeDeviceConfig: "desk",
      startupDeviceConfig: null,
    });
  });

  it("keeps the startup config", () => {
    const withStartup = { ...prefs, startupDeviceConfig: "speakers" };
    const fresh = { ...speakers, id: "new", name: "Headphones" };
    expect(saveDeviceConfig(withStartup, fresh).startupDeviceConfig).toBe("speakers");
    expect(saveDeviceConfig(withStartup, desk).startupDeviceConfig).toBe("speakers");
  });
});

describe("deleteDeviceConfig", () => {
  it("keeps the active config when another one goes", () => {
    expect(deleteDeviceConfig(prefs, "speakers")).toEqual({
      deviceConfigs: [desk],
      activeDeviceConfig: "desk",
      startupDeviceConfig: null,
    });
  });

  it("falls back to the system default when the active one goes", () => {
    expect(deleteDeviceConfig(prefs, "desk")).toEqual({
      deviceConfigs: [speakers],
      activeDeviceConfig: null,
      startupDeviceConfig: null,
    });
  });

  it("drops the startup config when it goes, and only then", () => {
    const withStartup = { ...prefs, startupDeviceConfig: "speakers" };
    expect(deleteDeviceConfig(withStartup, "speakers").startupDeviceConfig).toBeNull();
    expect(deleteDeviceConfig(withStartup, "desk").startupDeviceConfig).toBe("speakers");
  });
});

describe("startupDeviceConfig", () => {
  it("is a config's id, or the system default", () => {
    expect(startupDeviceConfig({ ...prefs, startupDeviceConfig: "speakers" })).toBe("speakers");
    const systemDefault = { ...prefs, startupDeviceConfig: STARTUP_SYSTEM_DEFAULT };
    expect(startupDeviceConfig(systemDefault)).toBe(STARTUP_SYSTEM_DEFAULT);
  });

  it("is none without one, or with one that was deleted", () => {
    expect(startupDeviceConfig(prefs)).toBeNull();
    expect(startupDeviceConfig({ ...prefs, startupDeviceConfig: "gone" })).toBeNull();
  });
});

describe("afterDeviceLost", () => {
  it("moves to the system default and keeps the config's device", () => {
    const after = afterDeviceLost(prefs, "coreaudio:dac");
    expect(after.activeDeviceConfig).toBeNull();
    expect(after.deviceConfigs).toEqual([desk, speakers]);
  });

  it("leaves a config switched to since alone", () => {
    const switched = { ...prefs, activeDeviceConfig: "speakers" };
    expect(afterDeviceLost(switched, "coreaudio:dac")).toBe(switched);
  });
});

const fiio: OutputDevice = { id: "alsa:hw:CARD=1,DEV=0", label: "FiiO BTR17", direct: true };
const mac: OutputDevice = { id: "coreaudio:mac", label: "MacBook Pro Speakers", direct: false };

describe("devices", () => {
  it("names a device by id, or by the display name older settings held", () => {
    expect(deviceLabel([fiio], fiio.id)).toBe("FiiO BTR17");
    expect(deviceLabel([mac], "MacBook Pro Speakers")).toBe("MacBook Pro Speakers");
    expect(deviceLabel([mac], null)).toBeNull();
  });

  it("cannot name a device it cannot see", () => {
    expect(deviceLabel([mac], fiio.id)).toBeUndefined();
    expect(deviceLabel(undefined, fiio.id)).toBeUndefined();
  });

  it("reports an unplugged device, but not one it has not looked for yet", () => {
    expect(isConnected([mac], fiio.id)).toBe(false);
    expect(isConnected([mac, fiio], fiio.id)).toBe(true);
    expect(isConnected(undefined, fiio.id)).toBe(true);
    expect(isConnected([], null)).toBe(true);
  });
});

describe("deviceConfigSummary", () => {
  const t = translator("en");
  const fiioDesk: DeviceConfig = { ...desk, device: fiio.id, lockDevice: true };

  it("names the device and how the config plays through it", () => {
    expect(deviceConfigSummary(fiioDesk, [fiio], t)).toEqual({
      text: "FiiO BTR17 · Exclusive · Matches source rate · Locked",
      missing: false,
    });
    expect(deviceConfigSummary(speakers, [fiio], t)).toEqual({
      text: "System default · Shared",
      missing: false,
    });
  });

  it("adds the rates rate matching may pick from, when it is limited to some", () => {
    const limited = { ...fiioDesk, supportedRates: [96_000, 44_100, 48_000] };
    expect(deviceConfigSummary(limited, [fiio], t).text).toBe(
      "FiiO BTR17 · Exclusive · Matches source rate · 44.1/48.0/96.0 kHz · Locked",
    );
    // Without rate matching they mean nothing, so they go unsaid.
    expect(
      deviceConfigSummary({ ...limited, matchSourceRate: false }, [fiio], t).text,
    ).toBe("FiiO BTR17 · Exclusive · Locked");
  });

  it("leads with an unplugged device", () => {
    expect(deviceConfigSummary(fiioDesk, [mac], t)).toEqual({
      text: "Device not connected · Exclusive · Matches source rate · Locked",
      missing: true,
    });
  });

  it("names the HQPlayer an HQPlayer config hands playback to", () => {
    const hq = { ...desk, hqplayer: { host: "studio.local", port: 4321 } };
    expect(deviceConfigSummary(hq, [], t)).toEqual({
      text: "HQPlayer at studio.local",
      missing: false,
    });
  });
});

describe("canGoExclusive", () => {
  it("needs a direct device where devices are told apart that way (Linux)", () => {
    const linux: OutputDevice[] = [fiio];
    expect(canGoExclusive(linux, fiio.id)).toBe(true);
    expect(canGoExclusive(linux, null)).toBe(false);
    expect(canGoExclusive(linux, "alsa:pulse")).toBe(false);
  });

  it("works on any device where none is direct (macOS, Windows)", () => {
    expect(canGoExclusive([mac], null)).toBe(true);
    expect(canGoExclusive([mac], mac.id)).toBe(true);
  });

  it("does not disable the toggle while the list is loading", () => {
    expect(canGoExclusive(undefined, null)).toBe(true);
  });
});

describe("hqplayerAddress", () => {
  it("leaves out the usual port", () => {
    expect(hqplayerAddress({ host: "studio.local", port: 4321 })).toBe("studio.local");
  });

  it("shows any other port", () => {
    expect(hqplayerAddress({ host: "192.168.1.20", port: 4322 })).toBe("192.168.1.20:4322");
  });
});

describe("parsePort", () => {
  it("takes a blank field as the usual port", () => {
    expect(parsePort("")).toBe(4321);
    expect(parsePort("  ")).toBe(4321);
  });

  it("reads a port in range", () => {
    expect(parsePort(" 4322 ")).toBe(4322);
    expect(parsePort("65535")).toBe(65535);
  });

  it("refuses anything that is not a port", () => {
    expect(parsePort("0")).toBeNull();
    expect(parsePort("65536")).toBeNull();
    expect(parsePort("43.21")).toBeNull();
    expect(parsePort("-1")).toBeNull();
    expect(parsePort("http")).toBeNull();
  });
});

describe("supportedRatesText", () => {
  it("lists the rates lowest first, in kHz", () => {
    expect(supportedRatesText([192_000, 44_100], translator("en"))).toBe("44.1/192.0 kHz");
  });

  it("writes them the language's way", () => {
    expect(supportedRatesText([44_100, 48_000], translator("de"))).toBe("44,1/48,0 kHz");
  });
});
