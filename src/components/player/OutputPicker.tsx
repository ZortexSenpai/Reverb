// Output picker: switches the active device config from the player bar, so
// moving between, say, headphones and speakers needs no trip to Settings. Shown
// only when turned on in Settings → Audio, which is still where configs are
// made and edited.

import { useQuery } from "@tanstack/react-query";
import { DropdownMenu } from "radix-ui";
import { Settings2, Speaker } from "lucide-react";
import { useNavigate } from "react-router";
import { activeDeviceConfig, AUDIO_PATH, deviceConfigSummary } from "../../lib/deviceConfigs";
import { useT } from "../../lib/i18n";
import { cmd } from "../../lib/ipc/commands";
import { usePrefsStore } from "../../stores/prefsStore";
import { useUiStore } from "../../stores/uiStore";

/** Radio value for the system default, which has no config id. */
const SYSTEM_DEFAULT = "";

const itemClass =
  "group flex cursor-pointer items-center gap-2.5 rounded px-2.5 py-1.5 text-sm outline-none select-none data-highlighted:bg-surface-2";

function Choice({
  value,
  name,
  summary,
  missing = false,
}: {
  value: string;
  name: string;
  summary: string;
  /** The config's device is not plugged in. */
  missing?: boolean;
}) {
  return (
    <DropdownMenu.RadioItem value={value} className={`${itemClass} text-text`}>
      <span
        aria-hidden
        className="flex size-4 shrink-0 items-center justify-center rounded-full border border-faint group-data-[state=checked]:border-accent"
      >
        <DropdownMenu.ItemIndicator>
          <span className="block size-2 rounded-full bg-accent" />
        </DropdownMenu.ItemIndicator>
      </span>
      <span className="min-w-0">
        <span className="block truncate">{name}</span>
        <span className={`block truncate text-xs ${missing ? "text-danger" : "text-faint"}`}>
          {summary}
        </span>
      </span>
    </DropdownMenu.RadioItem>
  );
}

function Picker() {
  const t = useT();
  const navigate = useNavigate();
  const prefs = usePrefsStore((s) => s.prefs);
  const set = usePrefsStore((s) => s.set);
  // Fetched with the button rather than on open, so the list reads right the
  // moment it opens. The engine bridge refetches it when a device comes or goes.
  const devices = useQuery({ queryKey: ["audio-devices"], queryFn: () => cmd("audio_list_devices") });
  const active = activeDeviceConfig(prefs);

  const activeName = active?.name ?? t("settings.systemDefault");
  // A config locked to its device stays active while the device is away, so
  // the button says playback is waiting on it.
  const activeMissing = active != null && deviceConfigSummary(active, devices.data, t).missing;
  const label = t("signal.output", { device: activeName });
  const title = activeMissing ? `${label} · ${t("settings.deviceNotConnected")}` : label;

  function manage() {
    // From the full-screen player too, which would otherwise cover Settings.
    useUiStore.getState().setNowPlayingOpen(false);
    navigate(AUDIO_PATH);
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          aria-label={title}
          title={title}
          className={`inline-flex cursor-pointer items-center justify-center rounded-full p-2 transition-colors hover:bg-surface-2 data-[state=open]:bg-surface-2 ${
            activeMissing ? "text-danger" : "text-dim hover:text-text"
          }`}
        >
          <Speaker className="size-4" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="top"
          align="end"
          sideOffset={8}
          collisionPadding={8}
          // Above the full-screen player (z-20), which renders this too.
          className="z-50 w-72 rounded-lg border border-edge bg-surface p-1 shadow-xl focus:outline-none"
        >
          <DropdownMenu.Label className="px-2.5 pt-1.5 pb-1 text-xs font-semibold text-dim">
            {t("player.outputHeading")}
          </DropdownMenu.Label>
          <DropdownMenu.RadioGroup
            value={active?.id ?? SYSTEM_DEFAULT}
            onValueChange={(id) => set({ activeDeviceConfig: id || null })}
          >
            <Choice
              value={SYSTEM_DEFAULT}
              name={t("settings.systemDefault")}
              summary={t("player.outputSystemDefaultHint")}
            />
            {prefs.deviceConfigs.map((config) => {
              const { text, missing } = deviceConfigSummary(config, devices.data, t);
              return (
                <Choice
                  key={config.id}
                  value={config.id}
                  name={config.name}
                  summary={text}
                  missing={missing}
                />
              );
            })}
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Separator className="my-1 h-px bg-edge" />
          <DropdownMenu.Item
            className={`${itemClass} text-dim data-highlighted:text-text`}
            onSelect={manage}
          >
            <Settings2 className="size-4" /> {t("player.manageDeviceConfigs")}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** The player bar's device config picker, when Settings has it shown. */
export function OutputPicker() {
  const show = usePrefsStore((s) => s.prefs.showOutputPicker);
  return show ? <Picker /> : null;
}
