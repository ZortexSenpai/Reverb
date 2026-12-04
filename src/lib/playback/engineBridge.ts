// Registered once at boot (before React renders): translates Tauri events
// from the Rust engine into store mutations. Living outside React sidesteps
// StrictMode double-mount listener races.

import { afterDeviceLost } from "../deviceConfigs";
import { cmd } from "../ipc/commands";
import { getT } from "../i18n";
import { on } from "../ipc/events";
import { queryClient } from "../queryClient";
import { SERVICE_NAMES, SERVICES_QUERY_KEY } from "../scrobbleServices";
import { qk } from "../subsonic/keys";
import type { ServiceId } from "../subsonic/types";
import { useEqStore } from "../../stores/eqStore";
import { advanceToPendingNext, usePlayerStore } from "../../stores/playerStore";
import { usePrefsStore } from "../../stores/prefsStore";
import { useUiStore } from "../../stores/uiStore";
import { recordPlay } from "./playRecorder";
import { positionClock } from "./positionClock";

let initialized = false;

export function initEngineBridge() {
  if (initialized) return;
  initialized = true;

  void on("player:state", ({ state }) => {
    usePlayerStore.setState({ state });
    positionClock.setPlaying(state === "playing");
    if (state === "stopped") {
      usePlayerStore.setState({ currentTrackId: null, signalPath: null });
      positionClock.reset();
    }
  });

  void on("player:position", ({ positionMs, durationMs }) => {
    positionClock.onEngineTick(positionMs, durationMs);
    usePlayerStore.setState({ durationMs });
  });

  void on("player:track-changed", ({ trackId, reason }) => {
    if (reason === "natural") {
      positionClock.reset();
      advanceToPendingNext();
    }
    usePlayerStore.setState({ currentTrackId: trackId });
  });

  void on("player:track-ended", () => {
    positionClock.reset();
  });

  // Counted at "Mark as played after", the moment a Scrobble would be sent,
  // whether or not scrobbling is on.
  void on("player:play-counted", (counted) => {
    recordPlay(counted).catch((e) => console.warn("could not record a Play:", e));
  });

  void on("player:error", ({ message, recoverable }) => {
    useUiStore.getState().showToast(message, "error");
    if (!recoverable) {
      usePlayerStore.setState({ state: "stopped", currentTrackId: null });
    }
  });

  void on("player:format", ({ sampleRate }) => {
    usePlayerStore.setState({ sampleRate });
  });

  // A disconnected output device: the engine reopened on the system default and
  // the backend already made that the active setup, so this mirrors it into the
  // store *without* persisting — going through `set` would send the engine a
  // redundant output change and rebuild the stream a second time.
  void on("player:device-lost", ({ device }) => {
    usePrefsStore.setState((s) => ({ prefs: { ...s.prefs, ...afterDeviceLost(s.prefs, device) } }));
    void queryClient.invalidateQueries({ queryKey: ["audio-devices"] });
    useUiStore.getState().showToast(getT()("toast.outputDeviceLost"));
  });

  // The active config is locked to its device: the engine paused to wait for
  // it, and the config stays the active one, so there is nothing to mirror —
  // only the news, and a device list that changed.
  void on("player:device-missing", () => {
    void queryClient.invalidateQueries({ queryKey: ["audio-devices"] });
    useUiStore.getState().showToast(getT()("toast.outputDeviceMissing"));
  });

  void on("player:device-returned", () => {
    void queryClient.invalidateQueries({ queryKey: ["audio-devices"] });
    useUiStore.getState().showToast(getT()("toast.outputDeviceReturned"));
  });

  // HQPlayer's volume, turned in HQPlayer or read on connecting. Only mirrored:
  // setting it through the store would send it straight back.
  void on("player:volume", ({ volume }) => {
    usePlayerStore.setState({ volume });
  });

  void on("player:signal-path", (signalPath) => {
    usePlayerStore.setState({ signalPath });
  });

  void on("eq:state", (state) => {
    useEqStore.getState().applyRemote(state);
  });

  // Hardware media keys / MPRIS route Next/Previous through the queue brain.
  void on("player:media-key", (action) => {
    const player = usePlayerStore.getState();
    if (action === "next") player.next();
    else if (action === "previous") player.previous();
  });

  // Mixes are rebuilt at startup for a new day, or once a first import gives
  // them a listening history to work from.
  void on("mixes:updated", () => {
    void queryClient.invalidateQueries({ queryKey: qk.mixes() });
  });

  // Stats imports run in the backend regardless of which view is mounted:
  // mirror their progress into the UI store and refresh cached data (and
  // announce the outcome) when they finish.
  void on("stats:import", (progress) => {
    if (progress.state === "running") {
      useUiStore.setState({
        statsImport: {
          source: progress.source,
          imported: progress.imported,
          total: progress.total ?? null,
        },
      });
    } else {
      useUiStore.setState({ statsImport: null });
      void queryClient.invalidateQueries({ queryKey: SERVICES_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ["stats"] });
      const toast = useUiStore.getState().showToast;
      const t = getT();
      if (progress.state === "done") {
        const service = SERVICE_NAMES[progress.source];
        toast(
          progress.imported > 0
            ? t("toast.imported", { n: progress.imported, service })
            : t("toast.statsUpToDate", { service }),
        );
      } else if (progress.message) {
        toast(progress.message, "error");
      }
    }
  });
}

/** Optimistic marker so the UI reacts before the first progress event. */
export function markStatsImportStarted(source: ServiceId) {
  useUiStore.setState({ statsImport: { source, imported: 0, total: null } });
}

/** Pull the engine's snapshot after a (re)load so the UI matches reality. */
export async function hydrateFromEngine() {
  try {
    const snapshot = await cmd("player_get_state");
    usePlayerStore.setState({
      state: snapshot.state,
      currentTrackId: snapshot.trackId ?? null,
      durationMs: snapshot.durationMs,
      volume: snapshot.volume,
      sampleRate: snapshot.sampleRate,
    });
    positionClock.reset(snapshot.durationMs);
    positionClock.onEngineTick(snapshot.positionMs, snapshot.durationMs);
    positionClock.setPlaying(snapshot.state === "playing");
  } catch {
    // Engine not up yet — defaults are fine.
  }
}
