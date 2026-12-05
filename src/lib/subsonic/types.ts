// Wire types matching the Rust serde models (camelCase on the wire).

/** One credited artist. */
export interface ArtistRef {
  id: string;
  name: string;
}

/** One genre. Servers wrap genre names in objects rather than sending strings. */
export interface GenreRef {
  name: string;
}

export interface Song {
  id: string;
  title: string;
  album?: string;
  albumId?: string;
  /** Formatted credit for every artist, e.g. "A feat. B". */
  artist?: string;
  /** Only the *first* credited artist — use `artists` to link them all. */
  artistId?: string;
  /** OpenSubsonic: every credited artist, in tag order. */
  artists?: ArtistRef[];
  /** OpenSubsonic's own spelling of `artist`. */
  displayArtist?: string;
  track?: number;
  discNumber?: number;
  year?: number;
  /** Only the first genre — use `genres` for all of them. */
  genre?: string;
  /** OpenSubsonic: every genre the track is tagged with. */
  genres?: GenreRef[];
  coverArt?: string;
  size?: number;
  contentType?: string;
  suffix?: string;
  /** Seconds. */
  duration?: number;
  bitRate?: number;
  samplingRate?: number;
  bitDepth?: number;
  /** ISO date when starred; present only if starred. */
  starred?: string;
  /** This user's 1–5 rating; absent or 0 when unrated. */
  userRating?: number;
  playCount?: number;
  /** ISO date of the last play. */
  played?: string;
  /** ISO date the file was added to the library. */
  created?: string;
  /** OpenSubsonic loudness data (for ReplayGain). */
  replayGain?: ReplayGainData;
  /** Folder browsing: true when this entry is a subdirectory, not a song. */
  isDir?: boolean;
  /** Id of the containing directory, in folder listings. */
  parent?: string;
  path?: string;
}

export interface ReplayGainData {
  trackGain?: number;
  albumGain?: number;
  trackPeak?: number;
  albumPeak?: number;
}

export interface Album {
  id: string;
  name: string;
  /** Formatted credit for every album artist. */
  artist?: string;
  /** Only the *first* album artist — use `artists` to link them all. */
  artistId?: string;
  /** OpenSubsonic: every credited album artist, in tag order. */
  artists?: ArtistRef[];
  /** OpenSubsonic's own spelling of `artist`. */
  displayArtist?: string;
  coverArt?: string;
  songCount: number;
  /** Seconds. */
  duration: number;
  created?: string;
  year?: number;
  /** Only the first genre — use `genres` for all of them. */
  genre?: string;
  /** OpenSubsonic: every genre the album is tagged with. */
  genres?: GenreRef[];
  starred?: string;
  /** This user's 1–5 rating; absent or 0 when unrated. */
  userRating?: number;
  played?: string;
}

export type AlbumWithSongs = Album & { song: Song[] };

export interface Artist {
  id: string;
  name: string;
  coverArt?: string;
  albumCount?: number;
  artistImageUrl?: string;
  starred?: string;
}

export type ArtistWithAlbums = Artist & { album: Album[] };

export interface ArtistIndexGroup {
  name: string;
  artist: Artist[];
}

export interface ArtistsIndexes {
  ignoredArticles?: string;
  index: ArtistIndexGroup[];
}

/** A configured library root on the server (`getMusicFolders`). */
export interface MusicFolder {
  id: string;
  name?: string;
}

/** Top of the folder tree: artist-level dirs by initial, plus loose files. */
export interface Indexes {
  ignoredArticles?: string;
  index: ArtistIndexGroup[];
  child: Song[];
}

/** One directory listing; `child` interleaves subdirectories and songs. */
export interface Directory {
  id: string;
  name?: string;
  parent?: string;
  child: Song[];
}

export interface Playlist {
  id: string;
  name: string;
  comment?: string;
  owner?: string;
  songCount: number;
  /** Seconds. */
  duration: number;
  created?: string;
  changed?: string;
  coverArt?: string;
}

export type PlaylistWithSongs = Playlist & { entry: Song[] };

/** The queue the server keeps per user, shared between clients. */
export interface PlayQueue {
  entry: Song[];
  /** Id of the song that was playing. */
  current?: string | null;
  /** Position within it, ms. */
  position?: number | null;
  /** ISO time of the last save. */
  changed?: string | null;
  /** Client that saved it. */
  changedBy?: string | null;
}

export type MixKind = "daily" | "discover" | "onRepeat" | "deepCuts" | "forgotten";

/** A "Made for you" mix, picked by the backend from the library and the
 *  user's listening. Rebuilt daily (Discover weekly). */
export interface Mix {
  /** Route id, e.g. "daily-2". */
  id: string;
  kind: MixKind;
  /** Daily mixes are numbered from 1. */
  number?: number | null;
  /** What a daily mix is built around, most played first. */
  artists: string[];
  /** The genre a daily mix's artists share, when the library tags one. */
  genre?: string | null;
  songs: Song[];
}

export interface Starred {
  song: Song[];
  album: Album[];
  artist: Artist[];
}

export interface SearchResult {
  song: Song[];
  album: Album[];
  artist: Artist[];
}

export interface ServerInfo {
  version?: string;
  serverType?: string;
  serverVersion?: string;
  openSubsonic: boolean;
}

export type AlbumListType =
  | "newest"
  | "recent"
  | "frequent"
  | "random"
  | "alphabeticalByName"
  | "alphabeticalByArtist"
  | "starred"
  | "byGenre"
  | "byYear";

export interface Genre {
  value: string;
  songCount: number;
  albumCount: number;
}

export interface SongPage {
  songs: Song[];
  /** Total matching songs, when the server reports it (Navidrome native API). */
  total?: number | null;
  /** False when the unsorted Subsonic fallback was used. */
  serverSorted: boolean;
}

export interface LyricsLine {
  /** Start time in ms (synced lyrics only). */
  start?: number | null;
  value: string;
}

export interface StructuredLyrics {
  lang?: string | null;
  synced: boolean;
  /** Global timing offset in ms. */
  offset?: number | null;
  displayArtist?: string | null;
  displayTitle?: string | null;
  line: LyricsLine[];
}

export interface LyricsList {
  structuredLyrics: StructuredLyrics[];
}

export interface SignalPath {
  codec?: string | null;
  sourceSampleRate: number;
  bitRate?: number | null;
  losslessSource: boolean;
  replayGainDb?: number | null;
  resampleTo?: number | null;
  eqBands: number;
  outputSampleRate: number;
  /** Device the stream is open on; null for the system default. */
  outputDevice?: string | null;
  /** Rate the hardware actually runs at; null when it couldn't be confirmed. */
  deviceRate?: number | null;
  /** The OS is resampling below us — bit-perfect is impossible while true. */
  osResampling: boolean;
  quality: "lossless" | "high" | "enhanced";
  /** HQPlayer's processing, when HQPlayer is the output. */
  hqplayer?: HqPlayerPath | null;
}

/** What HQPlayer does to the Song; each part is null until HQPlayer has said. */
export interface HqPlayerPath {
  /** The address Reverb reaches it at. */
  address: string;
  /** "PCM", or "SDM" for DSD output. */
  mode?: string | null;
  filter?: string | null;
  /** Noise shaper (PCM) or modulator (SDM). */
  shaper?: string | null;
  /** The rate HQPlayer sends to the DAC, Hz (DSD rates included). */
  outputRate?: number | null;
}

/** A selectable audio output. `id` is the stable device id we persist. */
export interface OutputDevice {
  id: string;
  label: string;
  /** Bypasses the sound server — bit-perfect, but takes the card exclusively. */
  direct: boolean;
}

export type StarKind = "song" | "album" | "artist";

// ---- player / engine ----

export type PlaybackState = "playing" | "paused" | "stopped" | "buffering";

export interface PlayerSnapshot {
  state: PlaybackState;
  trackId?: string | null;
  positionMs: number;
  durationMs: number;
  volume: number;
  sampleRate: number;
}

export interface PlayableTrack {
  trackId: string;
  suffix?: string;
  durationMs?: number;
  title?: string;
  /** The full credit, as the OS media session and the server's scrobble see it. */
  artist?: string;
  /** First credited artist alone, for the Last.fm first-artist-only preference. */
  firstArtist?: string;
  album?: string;
  replayGain?: ReplayGainData;
}

/** One listening of a Song in Reverb on this computer, as the Play History
 *  ("Recently played") keeps it. */
export interface Play {
  /** Unix ms of when the Song started. */
  playedAt: number;
  song: Song;
}

// ---- EQ ----

export type EqFilterType = "peaking" | "lowshelf" | "highshelf" | "lowpass" | "highpass";

export interface EqBand {
  enabled: boolean;
  type: EqFilterType;
  /** Hz, 20..20000 (log scale in the UI). */
  frequency: number;
  /** dB, UI range -18..+18. Ignored for lowpass/highpass. */
  gainDb: number;
  q: number;
}

export type PreampMode = { mode: "auto" } | { mode: "manual"; db: number };

export interface EqState {
  enabled: boolean;
  bands: EqBand[];
  preamp: PreampMode;
}

export interface EqPresetMeta {
  id: string;
  name: string;
}

// ---- auth/settings ----

export interface AuthStatus {
  configured: boolean;
  serverUrl?: string | null;
  username?: string | null;
  insecureStorage: boolean;
}

export type ReplayGainMode = "off" | "track" | "album";

export interface ReplayGainSettings {
  mode: ReplayGainMode;
  preampDb: number;
  clipProtection: boolean;
  /** Gain in dB for tracks without usable ReplayGain tags. */
  fallbackDb: number;
}

export type StreamingFormat = "raw" | "mp3-320" | "mp3-192" | "mp3-128";
export type GridSize = "small" | "medium" | "large";

/** How the playlists view renders: compact rows, or cover-art cards. */
export type PlaylistLayout = "list" | "grid";

/** Shell layout: solid docked panels, or floating translucent glass ones. */
export type LayoutMode = "classic" | "liquid";

/** Full-screen player backdrop: from heavy album-art blur to none at all. */
export type NowPlayingBackdrop = "blurred" | "soft" | "clear" | "solid";

/** Cover size in the full-screen player, as a fraction of viewport height. */
export type NowPlayingArtSize = "small" | "medium" | "large";

/** Whether full-screen player text is centred under the art or ranged left. */
export type NowPlayingAlign = "center" | "left";

export type SeekBarStyle = "line" | "wave" | "bars";
export type SeekBarThickness = "thin" | "medium" | "thick";

/**
 * The player's big play button: one of the designs, or "theme" for the one
 * the current theme brings (see lib/playButton.ts).
 */
export type PlayButtonStyle = "theme" | "circle" | "orb" | "record" | "square" | "sticker";

export interface Preferences {
  theme: string;
  /**
   * UI language: a locale we ship ("en", "fr", "es", "de"), or "system" to
   * follow the OS. Anything unrecognised resolves the same way as "system",
   * so a value written by a later release degrades instead of breaking.
   */
  language: string;
  accent: string;
  layout: LayoutMode;
  /** Liquid layout glass strength, 0–100 (0 = solid panels, effect off). */
  glassIntensity: number;
  /** How see-through the panels are, 0–100 (0 = as designed). Both layouts. */
  panelTransparency: number;
  /** How album art shows behind the full-screen player. */
  nowPlayingBackdrop: NowPlayingBackdrop;
  nowPlayingArtSize: NowPlayingArtSize;
  nowPlayingAlign: NowPlayingAlign;
  /**
   * Metadata fields shown under the title in the full-screen player, by
   * canonical id (see `nowPlayingFields.ts`). An allowlist rather than a
   * denylist: the row is meant to stay short, so fields added in a later
   * release stay hidden until the user asks for them.
   */
  nowPlayingFields: string[];
  /** Show the track's genres as chips under the album line. */
  nowPlayingGenres: boolean;
  startupView: string;
  gridSize: GridSize;
  playlistLayout: PlaylistLayout;
  /** The listener's device configs, in the order they were made. */
  deviceConfigs: DeviceConfig[];
  /**
   * The device config playing now, by id. `null` — or an id no config has —
   * plays on the system default, shared, at the device's own rate.
   */
  activeDeviceConfig: string | null;
  /**
   * The device config every launch starts on, by id, whatever was active when
   * Reverb closed — or `STARTUP_SYSTEM_DEFAULT` for none. `null` — or an id no
   * config has — starts on the one last active. The backend switches at
   * launch, before the engine opens.
   */
  startupDeviceConfig: string | null;
  /** Show a device config picker in the player bar, beside the volume. */
  showOutputPicker: boolean;
  /** Show the button that opens the parametric EQ in the player bar. */
  showEqButton: boolean;
  /** Design of the play button in the player and full-screen player. */
  playButtonStyle: PlayButtonStyle;
  streamingFormat: StreamingFormat;
  replayGain: ReplayGainSettings;
  /** Crossfade between tracks in seconds (0 = gapless). */
  crossfadeSecs: number;
  /** How the playback position is drawn: flat line, wave, or bars. */
  seekBarStyle: SeekBarStyle;
  /** Animate the wave/bars while playing (ignored by the flat line). */
  seekBarAnimated: boolean;
  seekBarThickness: SeekBarThickness;
  scrobbleEnabled: boolean;
  /** Percentage of a song to play before it counts as played (10–100). */
  scrobbleAtPercent: number;
  /**
   * Send plays straight to the scrobbling account (Last.fm or ListenBrainz)
   * and leave the Subsonic server out of it — no scrobble, no now-playing
   * entry. Ignored by the backend while there is no scrobbling account, so it
   * can never silently stop plays being recorded anywhere.
   */
  directScrobble: boolean;
  /** Clear `directScrobble` on the next launch. */
  directScrobbleResetOnStart: boolean;
  /** Show a `directScrobble` toggle in the sidebar. */
  directScrobblePinned: boolean;
  /**
   * Submit only the first credited artist to the service instead of the whole
   * credit string. Needs the server to enumerate a song's artists; where it
   * doesn't, the credit is one opaque string and goes as-is.
   */
  scrobbleFirstArtistOnly: boolean;
  /** Visible columns in the songs table. */
  songColumns: string[];
  /** Playlist ids pinned by the user, in pin order. */
  pinnedPlaylists: string[];
  showPinnedInSidebar: boolean;
  /**
   * Sidebar navigation the user has hidden, by route path. A denylist, so
   * navigation added later is visible by default (see `visibleNavItems`).
   */
  hiddenNavItems: string[];
  /** Radio: keep playing similar songs when the queue ends. */
  radioMode: boolean;
  /** Persist the queue and restore it on the next launch. */
  saveQueue: boolean;
  /** Keep the queue on the server too, and pick up one another client saved. */
  syncQueue: boolean;
  /** Look for a new release at launch and every 6 hours. */
  checkForUpdates: boolean;
  /** Show the playing song on the listener's Discord profile. */
  discordPresence: boolean;
}

/** A named output setup: a device, and how Reverb plays through it. */
export interface DeviceConfig {
  id: string;
  name: string;
  /** Output device id; `null` = system default. Kept while unplugged. */
  device: string | null;
  /** Switch the device to each track's native sample rate (bit-perfect). */
  matchSourceRate: boolean;
  /**
   * The sample rates, in Hz, the device can run at: rate matching picks the
   * nearest of them for a track whose own rate is not one. Empty = any. Means
   * nothing without `matchSourceRate`.
   */
  supportedRates: number[];
  /** Take the output device exclusively (macOS hog mode / WASAPI exclusive). */
  exclusiveOutput: boolean;
  /**
   * Play on `device` or nowhere: when it is not plugged in, playback pauses
   * and waits for it, with this config staying the active one, instead of
   * moving to the system default. Means nothing without a device.
   */
  lockDevice: boolean;
  /**
   * Play through this HQPlayer instead of a device here; `null` for a device
   * config. When set, the fields above mean nothing.
   */
  hqplayer: HqPlayerEndpoint | null;
}

/** Where an HQPlayer listens for control: its computer, and the port (4321). */
export interface HqPlayerEndpoint {
  host: string;
  port: number;
}

/** What an HQPlayer says it is when asked. */
export interface HqPlayerInfo {
  /** The product: "Signalyst HQPlayer Desktop". */
  name: string;
  /** The major version only: "5". */
  version?: string | null;
  /** The name of the computer it runs on. */
  computer?: string | null;
}

/** An HQPlayer that answered a search of the local network. */
export interface DiscoveredHqPlayer extends HqPlayerEndpoint {
  /** The name of the computer it runs on. */
  name?: string | null;
  /** Product and major version: "Signalyst HQPlayer Desktop 5". */
  version?: string | null;
}

export type FrontendSettings = Preferences & { volume: number };

export interface ScanStatus {
  scanning: boolean;
  count?: number | null;
}

export interface ReverbErrorPayload {
  code: string;
  message: string;
}

// ---- stats ----

export type StatsRange = "day" | "week" | "month" | "year" | "all" | "custom";

export interface TopEntry {
  name: string;
  artist?: string | null;
  count: number;
}

export interface TimelinePoint {
  label: string;
  count: number;
}

export interface RecentPlay {
  ts: number;
  artist: string;
  track: string;
  album?: string | null;
}

/** A run of plays with no long gap between them. */
export interface ListeningSession {
  startTs: number;
  tracks: number;
  spanMinutes: number;
  topArtist: string;
}

export interface SessionStats {
  count: number;
  medianTracks: number;
  /** Biggest first. */
  longest: ListeningSession[];
}

export interface FirstHeard {
  name: string;
  ts: number;
  plays: number;
}

export interface Discovery {
  newArtists: number;
  newTracks: number;
  firstArtists: FirstHeard[];
}

export interface OnThisDay {
  year: number;
  plays: number;
  tracks: TopEntry[];
}

export interface StatsSummary {
  totalPlays: number;
  uniqueArtists: number;
  uniqueTracks: number;
  uniqueAlbums: number;
  firstTs?: number | null;
  lastTs?: number | null;
  playsPerDay: number;
  topArtists: TopEntry[];
  topTracks: TopEntry[];
  topAlbums: TopEntry[];
  byHour: number[];
  byWeekday: number[];
  timeline: TimelinePoint[];
  recent: RecentPlay[];
  busiestDay?: TimelinePoint | null;
  longestStreakDays: number;
  /** One entry per day for the calendar; empty for short ranges. */
  daily: TimelinePoint[];
  sessions: SessionStats;
  /** Absent for the all-time range, where everything is "new". */
  discovery?: Discovery | null;
  onThisDay: OnThisDay[];
}

/** A listening service Reverb scrobbles to and imports stats from. */
export type ServiceId = "lastfm" | "listenbrainz";

/**
 * What an account is connected for: taking plays (direct scrobbling), or
 * supplying the Stats page's history.
 */
export type AccountRole = "scrobble" | "stats";

export interface AccountStatus {
  service: ServiceId;
  /** Empty when a ListenBrainz-compatible server did not name the account. */
  username: string;
  /** The server's API root when it is not listenbrainz.org. */
  apiUrl?: string | null;
  /**
   * The Stats page can import from it. Always so for Last.fm; ListenBrainz-
   * compatible servers that only accept submissions have no history to give.
   */
  history: boolean;
}

export interface ServicesStatus {
  /** Where direct scrobbling sends plays. */
  scrobble?: AccountStatus | null;
  /** The Stats page reads the scrobbling account rather than `statsAccount`. */
  statsSameAsScrobble: boolean;
  /** The Stats page's own account, used while `statsSameAsScrobble` is off. */
  statsAccount?: AccountStatus | null;
  /** The service the Stats page reads; null while no account can supply history. */
  statsSource?: ServiceId | null;
  /** Scrobbles imported from it so far. */
  trackCount: number;
  lastSyncAt?: string | null;
  importing: boolean;
}

export interface ArtistInfo {
  biography?: string | null;
  lastFmUrl?: string | null;
  similarArtists: Artist[];
}
