import { describe, expect, it } from "vitest";
import { resolvePlayButton, themePlayButton } from "./playButton";

describe("themePlayButton", () => {
  it("gives the Genshin themes the orb and MuseFM the record", () => {
    expect(themePlayButton("genshin-furina")).toBe("orb");
    expect(themePlayButton("musefm")).toBe("record");
  });

  it("falls back to the plain circle for every other theme", () => {
    expect(themePlayButton("dark")).toBe("circle");
    expect(themePlayButton("system")).toBe("circle");
    expect(themePlayButton("catppuccin-mocha")).toBe("circle");
  });
});

describe("resolvePlayButton", () => {
  it("follows the theme when the preference says so", () => {
    expect(resolvePlayButton("theme", "musefm")).toBe("record");
    expect(resolvePlayButton("theme", "nord")).toBe("circle");
  });

  it("uses a chosen design whatever the theme", () => {
    expect(resolvePlayButton("square", "genshin-hu-tao")).toBe("square");
    expect(resolvePlayButton("circle", "musefm")).toBe("circle");
  });
});
