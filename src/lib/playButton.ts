import type { PlayButtonStyle } from "./subsonic/types";

/** A play button design, as globals.css draws it: `.play-button[data-design]`. */
export type PlayButtonDesign = Exclude<PlayButtonStyle, "theme">;

export const PLAY_BUTTON_DESIGNS: PlayButtonDesign[] = [
  "circle",
  "orb",
  "record",
  "square",
  "sticker",
];

/**
 * The design a theme brings of its own: the Genshin themes' elemental orb,
 * MuseFM's record, and Reverb's plain circle everywhere else.
 */
export function themePlayButton(theme: string): PlayButtonDesign {
  if (theme.startsWith("genshin-")) return "orb";
  if (theme === "musefm") return "record";
  return "circle";
}

/** The design to draw for a play button style preference under a theme. */
export function resolvePlayButton(style: PlayButtonStyle, theme: string): PlayButtonDesign {
  return style === "theme" ? themePlayButton(theme) : style;
}
