"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  createMockSnapshot,
  driftSystemState,
  mockBluetoothState,
  mockPowerState,
  mockSystemState,
} from "../ipc/mock";
import type {
  AppSnapshot,
  BluetoothState,
  DaySheetCard,
  DaySheetSettings,
  DaySheetState,
  FocusState,
  LyricsState,
  MediaState,
  NotchPhase,
  PageId,
  PowerState,
  ShelfItem,
  SystemState,
  WifiState,
} from "../ipc/types";
import { simulateAIUsage, subscribeNotchPrefs } from "../ipc/client";
import { chime } from "./chime";
import {
  initialSimWindows,
  tileWindows,
  type SimWindow,
} from "../desktop/simwindows";
import type { NormRect } from "../layout/layouts";

/* Simulation ticks (media clock, focus beat, drifts) only run while
   the tab is visible and the demo is on screen. Off-screen or hidden,
   ticks are skipped entirely — no renders, no spring writes. The hero
   wrapper reports visibility via setDemoInView. */
let demoInView = true;

export function setDemoInView(inView: boolean): void {
  demoInView = inView;
}

function demoActive(): boolean {
  return (
    demoInView &&
    (typeof document === "undefined" ||
      document.visibilityState !== "hidden")
  );
}

/** Remaining ms on the timer, from timestamps — never a stored counter. */
export function focusRemaining(focus: FocusState): number {
  if (focus.running) {
    return Math.max(0, focus.endAtMs - Date.now());
  }
  return Math.max(0, focus.pausedMs);
}

/* ── simulated playlist (stands in for the Windows SMTC session) ──────── */

interface SimTrack {
  title: string;
  artist: string;
  album: string;
  durationMs: number;
  startMs: number;
  /** Artwork gradient hue for the simulated cover. */
  hue: number;
  lines: Array<{ atMs: number; text: string }>;
}

const TRACKS: SimTrack[] = [
  {
    title: "Slow Arc",
    artist: "Lumen Fields",
    album: "Soft Static",
    durationMs: 228_000,
    startMs: 72_400,
    hue: 212,
    lines: [
      { atMs: 0, text: "Hold the door, the light is low" },
      { atMs: 14_000, text: "Every window learns the cold" },
      { atMs: 28_000, text: "I keep the map folded small" },
      { atMs: 44_000, text: "A slow arc back to the start" },
      { atMs: 58_000, text: "You said the quiet has a shape" },
      { atMs: 74_000, text: "I drew it once and let it go" },
      { atMs: 90_000, text: "Now the street is full of rain" },
      { atMs: 106_000, text: "And the lights come up again" },
    ],
  },
  {
    title: "Paper Weather",
    artist: "Mara Ellison",
    album: "Low Season",
    durationMs: 196_000,
    startMs: 0,
    hue: 158,
    lines: [
      { atMs: 0, text: "Fold the cold into a square" },
      { atMs: 18_000, text: "Paper weather, thin air" },
      { atMs: 36_000, text: "You read the forecast off my sleeve" },
      { atMs: 54_000, text: "Every front moves through the room" },
      { atMs: 72_000, text: "We keep dry in the telling" },
      { atMs: 90_000, text: "And the sun spends all it has" },
      { atMs: 108_000, text: "On one bright afternoon" },
      { atMs: 126_000, text: "Then folds itself away" },
    ],
  },
  {
    title: "Low Orbit",
    artist: "Fern Coast",
    album: "Signal Bloom",
    durationMs: 243_000,
    startMs: 0,
    hue: 282,
    lines: [
      { atMs: 0, text: "Low orbit over the harbour" },
      { atMs: 22_000, text: "The water keeps our hours" },
      { atMs: 44_000, text: "Every light a small promise" },
      { atMs: 66_000, text: "Coming round again by morning" },
      { atMs: 88_000, text: "We trace the same slow circle" },
      { atMs: 110_000, text: "Careful not to wake the tide" },
      { atMs: 132_000, text: "Low orbit, holding steady" },
      { atMs: 154_000, text: "Until the sky lets go" },
    ],
  },
  {
    // A live stream: no duration, so the player shows its Live pill
    // instead of a scrubber, and lyrics have nothing to sync to.
    title: "Night Air Radio",
    artist: "Miro FM",
    album: "Live",
    durationMs: 0,
    startMs: 0,
    hue: 24,
    lines: [],
  },
];

/** Simulated cover art: a gradient tile with the title's initial. */
function artworkFor(track: SimTrack): string {
  const initial = track.title.charAt(0).toUpperCase();
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="hsl(${track.hue} 72% 58%)"/>` +
    `<stop offset="1" stop-color="hsl(${track.hue + 45} 72% 36%)"/>` +
    `</linearGradient></defs>` +
    `<rect width="160" height="160" fill="url(#g)"/>` +
    `<text x="80" y="104" font-size="76" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="700">${initial}</text>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function trackMedia(index: number, positionMs: number, playing: boolean): MediaState {
  const track = TRACKS[index];
  return {
    sessionId: `sim:${track.artist.toLowerCase().replaceAll(" ", "-")}`,
    title: track.title,
    artist: track.artist,
    album: track.album,
    durationMs: track.durationMs,
    positionMs,
    playing,
    artworkUrl: artworkFor(track),
  };
}

/** The active lyric line for a playback position (last line started). */
function lyricsIndex(lines: SimTrack["lines"], positionMs: number): number {
  let index = 0;
  lines.forEach((line, i) => {
    if (positionMs >= line.atMs) index = i;
  });
  return index;
}

function lyricsFor(track: SimTrack, positionMs = 0): LyricsState {
  return {
    trackKey: `${track.artist.toLowerCase()}:${track.title.toLowerCase()}`,
    // A live stream has no synced lyrics to fetch.
    status: track.durationMs <= 0 ? "error" : "ready",
    activeIndex: lyricsIndex(track.lines, positionMs),
    lines: track.lines,
  };
}

/* ── Day Sheet sample history (mirrors the Miro2 browser preview) ─────── */

function averageOf(values: Array<number | null>): number | null {
  const known = values.filter((value): value is number => value !== null).slice(0, 7);
  if (known.length < 3) return null;
  return known.reduce((sum, value) => sum + value, 0) / known.length;
}

const HISTORY = {
  focusMinutes: [110, 60, 90, 125, 0, 75, 100, 50],
  focusRounds: [4, 2, 4, 5, 0, 3, 4, 2],
  waterMl: [1400, 2000, 0, 1500, 900, null, 1800, 1200] as Array<number | null>,
  tasksDone: [3, 2, 3, 4, 0, 1, 3, 2],
  tokenTotals: [980_000, 640_000, 1_100_000, 1_450_000, 0, 420_000, 860_000, 720_000],
  tracks: [13, 9, 12, 17, 0, 11, 14, 8],
};

function localDayString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/* ── context ───────────────────────────────────────────────────────────── */

interface NotchModel {
  snapshot: AppSnapshot;
  phase: NotchPhase;
  page: PageId;
  clock: Date;
  isPreview: boolean;
  system: SystemState | null;
  power: PowerState | null;
  bluetooth: BluetoothState | null;
  wifi: WifiState | null;
  now: number;
  dragActive: boolean;
  daySheet: DaySheetState;
  dismissDaySheetCard: () => void;
  saveDaySheetSettings: (settings: DaySheetSettings) => void;
  setPage: (page: PageId) => void;
  setPreviewPhase: (phase: NotchPhase | null) => void;
  togglePlay: () => void;
  seek: (ms: number) => void;
  nextTrack: () => void;
  previousTrack: () => void;
  setVolume: (percent: number) => void;
  toggleMute: () => void;
  startFocus: (minutes: number) => void;
  pauseFocus: () => void;
  resumeFocus: () => void;
  stopFocus: () => void;
  rememberFocusMinutes: (minutes: number) => void;
  addTodo: (title: string) => void;
  toggleTodo: (id: string) => void;
  deleteTodo: (id: string) => void;
  renameTodo: (id: string, title: string) => void;
  setWaterGoal: (litres: number) => void;
  drink: (ml: number) => void;
  undoDrink: () => void;
  removeShelfItem: (id: string) => void;
  clearShelf: () => void;
  openShelfItem: (path: string, reveal?: boolean) => void;
  setTyping: (active: boolean, source?: string) => void;
  /** Landing-only: files dropped on the demo notch land on the shelf. */
  shelfAdd: (
    items: Array<{
      name: string;
      path: string;
      kind: ShelfItem["kind"];
      sizeBytes?: number | null;
      note?: string | null;
    }>,
  ) => void;
  setDragActive: (active: boolean) => void;
}

/** Landing-only simulation surface: desktop windows + simulated OS events. */
export interface SimExtras {
  typingActive: boolean;
  expandNotch: (page?: PageId) => void;
  collapseNotch: () => void;
  simWindows: SimWindow[];
  activeWindowId: string | null;
  focusSimWindow: (id: string) => void;
  closeSimWindow: (id: string) => void;
  openSimWindow: (id: string) => void;
  minimizeSimWindow: (id: string) => void;
  toggleMaximizeSimWindow: (id: string) => void;
  moveSimWindow: (from: number, to: number) => void;
  applySimLayout: (
    rects: NormRect[],
    gap: number,
  ) => { moved: number; unfit: string[]; found: number };
  restoreSimLayout: () => number;
  toggleCharging: () => void;
  toggleBluetooth: () => void;
  toggleWifi: () => void;
  /** Landing-only: cycle the simulated player (pause / next track) and spend AI tokens. */
  cycleMusic: () => void;
  useAITokens: () => void;
  wifiAnnounce: boolean;
  /** Live Settings → Auto-hide delay, read by the notch leave machine. */
  autoHideDelayMs: number;
  airplaneMode: boolean;
  toggleAirplane: () => void;
  showDaySheetNow: () => void;
}

export type SimModel = NotchModel & SimExtras;

const ModelContext = createContext<SimModel | null>(null);

function useMinuteClock(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer = 0;
    const schedule = () => {
      const current = new Date();
      const elapsed = current.getSeconds() * 1000 + current.getMilliseconds();
      timer = window.setTimeout(() => {
        setNow(new Date());
        schedule();
      }, Math.max(250, 60_000 - elapsed));
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, []);
  return now;
}

function useCountdownBeat(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      if (!demoActive()) return;
      setNow(Date.now());
    }, 250);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}

function patchSnapshot(
  update: (snapshot: AppSnapshot) => AppSnapshot,
): (snapshot: AppSnapshot | null) => AppSnapshot | null {
  return (snapshot) => (snapshot ? update(snapshot) : snapshot);
}

const SHEET_SETTINGS: DaySheetSettings = { enabled: true, cutoffHour: 4, showTime: "22:00" };

export function NotchProvider({ children }: { children: ReactNode }) {
  // Lazy init is safe here: MiroHero only mounts this subtree after
  // hydration, so the mock snapshot's Date.now() base is client-only.
  const [snapshot, setSnapshot] = useState<AppSnapshot | null>(() => {
    const mock = createMockSnapshot();
    // Landing demo only: the real app's default order excludes System,
    // but the demo enables it (before Settings) so every page is
    // reachable and visible here.
    const pagesOrder = [...mock.notch.pagesOrder];
    pagesOrder.splice(pagesOrder.indexOf("settings"), 0, "system");
    // Landing demo only: Miro2's preview snapshot starts a focus
    // session running, which pins its countdown chip beside the
    // collapsed clock — two times at once in the pill. Rest the
    // timer like a fresh real install (clock alone); the chip still
    // appears here once a session is started in the demo.
    const focus = { ...mock.focus, running: false, endAtMs: 0, pausedMs: 0 };
    return { ...mock, notch: { ...mock.notch, pagesOrder }, focus };
  });
  const [phase, setPhase] = useState<NotchPhase>("sliver");
  const [typingActive, setTypingActive] = useState(false);
  const [power, setPower] = useState<PowerState>(() => mockPowerState());
  const [bluetooth, setBluetooth] = useState<BluetoothState>(() => mockBluetoothState());
  const [wifi, setWifi] = useState<WifiState | null>({
    connected: true,
    ssid: "Miro Home 5G",
  });
  const [wifiAnnounce, setWifiAnnounce] = useState(false);
  const [airplaneMode, setAirplaneMode] = useState(false);
  const [daySheetState, setDaySheetState] = useState<DaySheetState>({
    settings: { ...SHEET_SETTINGS },
    card: null,
  });
  // The simulated desktop's windows, so the Layouts page tiles real
  // (simulated) windows instead of opening on "No windows found".
  const [simWindows, setSimWindows] = useState<SimWindow[]>(() =>
    initialSimWindows(),
  );
  const [dragActive, setDragActive] = useState(false);
  const [systemState, setSystemState] = useState<SystemState>(() =>
    mockSystemState(),
  );
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  const [autoHideDelayMs, setAutoHideDelayMs] = useState(800);

  const clock = useMinuteClock();
  const preMuteVolumeRef = useRef<number | null>(null);
  const trackIndexRef = useRef(0);
  const trackInstanceRef = useRef(0);
  const countedInstancesRef = useRef<Set<number>>(new Set());
  const [tracksPlayed, setTracksPlayed] = useState(12);
  const zCounterRef = useRef(10);
  const savedPositionsRef = useRef<Map<string, { x: number; y: number; w: number; h: number }> | null>(null);
  const lastRectsRef = useRef<{ rects: NormRect[]; gap: number } | null>(null);

  useEffect(
    () =>
      subscribeNotchPrefs((prefs) => {
        setAutoHideDelayMs(prefs.autoHideDelayMs);
      }),
    [],
  );

  /* Simulated battery drift: charging climbs, discharging falls, slowly. */
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!demoActive()) return;
      setPower((current) =>
        current.batteryPercent === null
          ? current
          : {
              charging: current.charging,
              batteryPercent: Math.min(
                100,
                Math.max(5, current.batteryPercent + (current.charging ? 1 : -1)),
              ),
            },
      );
    }, 20_000);
    return () => window.clearInterval(timer);
  }, []);

  /* System stats drift every 2s, like the real machine's sampler. */
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!demoActive()) return;
      setSystemState((current) => driftSystemState(current));
    }, 2_000);
    return () => window.clearInterval(timer);
  }, []);

  const focusRunning = snapshot?.focus.running ?? false;
  const now = useCountdownBeat(focusRunning);

  /* ── media clock: advance the simulated session once a second ── */
  const mediaPlaying = snapshot?.media?.playing ?? false;
  useEffect(() => {
    if (!mediaPlaying) return;
    const timer = window.setInterval(() => {
      if (!demoActive()) return;
      setSnapshot(
        patchSnapshot((current) => {
          const media = current.media;
          if (!media || !media.playing || media.durationMs <= 0) return current;
          const positionMs = media.positionMs + 1000;
          const threshold = Math.min(30_000, media.durationMs / 2);
          if (
            positionMs >= threshold &&
            !countedInstancesRef.current.has(trackInstanceRef.current)
          ) {
            countedInstancesRef.current.add(trackInstanceRef.current);
            setTracksPlayed((count) => count + 1);
          }
          if (positionMs >= media.durationMs) {
            trackIndexRef.current =
              (trackIndexRef.current + 1) % TRACKS.length;
            trackInstanceRef.current += 1;
            const track = TRACKS[trackIndexRef.current];
            return {
              ...current,
              media: trackMedia(trackIndexRef.current, 0, true),
              lyrics: lyricsFor(track, 0),
            };
          }
          return {
            ...current,
            media: { ...media, positionMs },
            // The synced line follows the playhead every second.
            lyrics: current.lyrics
              ? {
                  ...current.lyrics,
                  activeIndex: lyricsIndex(current.lyrics.lines, positionMs),
                }
              : current.lyrics,
          };
        }),
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mediaPlaying]);

  /* ── focus completion: chime, count the round, auto-start the break ── */
  useEffect(() => {
    if (!snapshot?.focus.running) return;
    const focus = snapshot.focus;
    if (focus.endAtMs > Date.now()) return;
    const at = Date.now();
    const wasFocus = focus.kind === "focus";
    // Timestamp completion lands as a state transition when the beat
    // observes it — the one place a synchronous setState belongs here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSnapshot(
      patchSnapshot((current) => {
        const f = current.focus;
        if (f.kind === "focus") {
          const wasFourth = f.round >= f.roundsTotal;
          const breakMs = (wasFourth ? 15 : 5) * 60_000;
          return {
            ...current,
            focus: {
              ...f,
              running: true,
              kind: wasFourth ? "long" : "short",
              endAtMs: at + breakMs,
              pausedMs: 0,
              totalMs: breakMs,
              completedToday: f.completedToday + 1,
            },
          };
        }
        return {
          ...current,
          focus: {
            ...f,
            running: false,
            kind: "focus",
            endAtMs: 0,
            pausedMs: 0,
            totalMs: f.minutes * 60_000,
            round: f.kind === "long" ? 1 : Math.min(f.roundsTotal, f.round + 1),
          },
        };
      }),
    );
    if (snapshot.settings.focusSound !== false) chime(wasFocus);
  }, [now, snapshot?.focus, snapshot?.settings.focusSound, snapshot]);

  const setPage = useCallback((page: PageId) => {
    setSnapshot(
      patchSnapshot((current) => ({
        ...current,
        notch: { ...current.notch, page },
      })),
    );
  }, []);

  const setPreviewPhase = useCallback((next: NotchPhase | null) => {
    if (next) setPhase(next);
  }, []);

  const pendingPageRef = useRef<PageId | null>(null);
  const expandNotch = useCallback(
    (page?: PageId) => {
      pendingPageRef.current = page ?? null;
      if (page) setPage(page);
      setPhase("expanded");
    },
    [setPage],
  );

  const collapseNotch = useCallback(() => {
    if (typingActive) return;
    setPhase("sliver");
  }, [typingActive]);

  /* Ctrl+Alt+Shift+N hides or restores the strip. The landing page also
     listens for "miro:try-page" (the Try it buttons under the demo), which
     opens the strip on the requested page. */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.ctrlKey &&
        event.altKey &&
        event.shiftKey &&
        (event.key === "N" || event.key === "n")
      ) {
        event.preventDefault();
        setPhase((current) => (current === "hidden" ? "sliver" : "hidden"));
      }
    };
    const onTryPage = (event: Event) => {
      const page = (event as CustomEvent<PageId>).detail;
      if (page) expandNotch(page);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("miro:try-page", onTryPage);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("miro:try-page", onTryPage);
    };
  }, [expandNotch]);

  /* A fresh expansion always opens on Music, first in the page order,
     unless the caller asked for a specific page or Music is hidden —
     matching Miro2's current model. */
  const prevPhaseRef = useRef<NotchPhase | null>(null);
  useEffect(() => {
    const prev = prevPhaseRef.current;
    prevPhaseRef.current = phase;
    if (!snapshot) return;
    if (prev !== null && prev !== "expanded" && phase === "expanded") {
      const musicHidden = snapshot.notch.pagesHidden.includes("music");
      const target =
        pendingPageRef.current ?? (musicHidden ? "focus" : "music");
      pendingPageRef.current = null;
      setPage(target);
    }
  }, [phase, snapshot, setPage]);

  const switchTrack = useCallback((index: number) => {
    trackIndexRef.current = index;
    trackInstanceRef.current += 1;
    const track = TRACKS[index];
    setSnapshot(
      patchSnapshot((current) => ({
        ...current,
        media: trackMedia(index, 0, current.media?.playing ?? false),
        lyrics: lyricsFor(track, 0),
      })),
    );
  }, []);

  const togglePlay = useCallback(() => {
    setSnapshot(
      patchSnapshot((current) => {
        const media = current.media;
        if (!media) return current;
        return { ...current, media: { ...media, playing: !media.playing } };
      }),
    );
  }, []);

  const seek = useCallback((ms: number) => {
    const targetMs = Math.round(ms);
    setSnapshot(
      patchSnapshot((current) => {
        const media = current.media;
        if (!media) return current;
        const positionMs = Math.min(
          media.durationMs,
          Math.max(0, targetMs),
        );
        return {
          ...current,
          media: { ...media, positionMs },
          lyrics: current.lyrics
            ? {
                ...current.lyrics,
                activeIndex: lyricsIndex(current.lyrics.lines, positionMs),
              }
            : current.lyrics,
        };
      }),
    );
  }, []);

  const nextTrack = useCallback(() => {
    switchTrack((trackIndexRef.current + 1) % TRACKS.length);
  }, [switchTrack]);

  const previousTrack = useCallback(() => {
    switchTrack(
      (trackIndexRef.current - 1 + TRACKS.length) % TRACKS.length,
    );
  }, [switchTrack]);

  const setVolume = useCallback((percent: number) => {
    const clamped = Math.min(100, Math.max(0, Math.round(percent)));
    setSnapshot(
      patchSnapshot((current) => ({
        ...current,
        volume: { volume: clamped, muted: false },
      })),
    );
    preMuteVolumeRef.current = clamped;
  }, []);

  const toggleMute = useCallback(() => {
    setSnapshot(
      patchSnapshot((current) => {
        const muted = !current.volume.muted;
        if (muted && current.volume.volume > 0) {
          preMuteVolumeRef.current = current.volume.volume;
        }
        return {
          ...current,
          volume: {
            volume: muted
              ? 0
              : (preMuteVolumeRef.current ?? Math.max(current.volume.volume, 15)),
            muted,
          },
        };
      }),
    );
  }, []);

  const startFocus = useCallback((minutes: number) => {
    const totalMs = minutes * 60_000;
    setSnapshot(
      patchSnapshot((current) => ({
        ...current,
        focus: {
          ...current.focus,
          running: true,
          kind: "focus",
          endAtMs: Date.now() + totalMs,
          pausedMs: 0,
          totalMs,
          minutes,
        },
      })),
    );
  }, []);

  const pauseFocus = useCallback(() => {
    setSnapshot(
      patchSnapshot((current) => {
        const focus = current.focus;
        if (!focus.running) return current;
        return {
          ...current,
          focus: {
            ...focus,
            running: false,
            pausedMs: Math.max(0, focus.endAtMs - Date.now()),
            endAtMs: 0,
          },
        };
      }),
    );
  }, []);

  const resumeFocus = useCallback(() => {
    setSnapshot(
      patchSnapshot((current) => {
        const focus = current.focus;
        if (focus.running || focus.pausedMs <= 0) return current;
        return {
          ...current,
          focus: { ...focus, running: true, endAtMs: Date.now() + focus.pausedMs, pausedMs: 0 },
        };
      }),
    );
  }, []);

  const stopFocus = useCallback(() => {
    setSnapshot(
      patchSnapshot((current) => ({
        ...current,
        focus: {
          ...current.focus,
          running: false,
          kind: "focus",
          endAtMs: 0,
          pausedMs: 0,
          totalMs: current.focus.minutes * 60_000,
        },
      })),
    );
  }, []);

  const rememberFocusMinutes = useCallback((minutes: number) => {
    setSnapshot(
      patchSnapshot((current) => ({
        ...current,
        focus: {
          ...current.focus,
          minutes,
          totalMs:
            !current.focus.running && current.focus.pausedMs === 0
              ? minutes * 60_000
              : current.focus.totalMs,
        },
      })),
    );
  }, []);

  const addTodo = useCallback((title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setSnapshot(
      patchSnapshot((current) => ({
        ...current,
        todo: [
          ...current.todo,
          {
            id: `todo-${Date.now()}`,
            title: clean,
            done: false,
            dueAt: null,
            completedSheetDay: null,
          },
        ],
      })),
    );
  }, []);

  const toggleTodo = useCallback((id: string) => {
    setSnapshot(
      patchSnapshot((current) => ({
        ...current,
        todo: current.todo.map((item) => {
          if (item.id !== id) return item;
          const done = !item.done;
          return {
            ...item,
            done,
            completedSheetDay: done ? localDayString(new Date()) : null,
          };
        }),
      })),
    );
  }, []);

  const deleteTodo = useCallback((id: string) => {
    setSnapshot(
      patchSnapshot((current) => ({
        ...current,
        todo: current.todo.filter((item) => item.id !== id),
      })),
    );
  }, []);

  const renameTodo = useCallback((id: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setSnapshot(
      patchSnapshot((current) => ({
        ...current,
        todo: current.todo.map((item) =>
          item.id === id ? { ...item, title: clean } : item,
        ),
      })),
    );
  }, []);

  const setWaterGoal = useCallback((litres: number) => {
    const goalMl = Math.round(litres * 1000);
    if (goalMl < 500 || goalMl > 10_000) return;
    setSnapshot(
      patchSnapshot((current) => ({
        ...current,
        water: { ...current.water, goalMl },
      })),
    );
  }, []);

  const drink = useCallback((ml: number) => {
    const amount = Math.round(ml);
    if (amount <= 0) return;
    setSnapshot(
      patchSnapshot((current) => {
        const water = current.water;
        const goal = water.goalMl ?? Infinity;
        const room = goal === Infinity ? amount : goal + 1_000 - water.todayMl;
        const added = Math.min(amount, room);
        if (added <= 0) return current;
        return {
          ...current,
          water: {
            ...water,
            todayMl: water.todayMl + added,
            entries: [...water.entries, { atMs: Date.now(), ml: added }],
          },
        };
      }),
    );
  }, []);

  const undoDrink = useCallback(() => {
    setSnapshot(
      patchSnapshot((current) => {
        const entries = [...current.water.entries];
        const last = entries.pop();
        if (!last) return current;
        return {
          ...current,
          water: {
            ...current.water,
            entries,
            todayMl: Math.max(0, current.water.todayMl - last.ml),
          },
        };
      }),
    );
  }, []);

  const removeShelfItem = useCallback((id: string) => {
    setSnapshot(
      patchSnapshot((current) => ({
        ...current,
        shelf: current.shelf.filter((item) => item.id !== id),
      })),
    );
  }, []);

  const clearShelf = useCallback(() => {
    setSnapshot(patchSnapshot((current) => ({ ...current, shelf: [] })));
  }, []);

  /** Landing demo: files dropped on the notch land on the shelf. */
  const shelfAdd = useCallback(
    (
      items: Array<{
        name: string;
        path: string;
        kind: ShelfItem["kind"];
        sizeBytes?: number | null;
        note?: string | null;
      }>,
    ) => {
      if (items.length === 0) return;
      const stamp = Date.now();
      const added: ShelfItem[] = items.map((item, index) => ({
        id: `drop-${stamp}-${index}`,
        path: item.path,
        name: item.name,
        isDir: item.kind === "dir",
        sizeBytes: item.sizeBytes ?? null,
        addedAt: stamp,
        exists: true,
        kind: item.kind,
        note: item.note ?? null,
      }));
      setSnapshot(
        patchSnapshot((current) => ({
          ...current,
          shelf: [...current.shelf, ...added],
        })),
      );
    },
    [],
  );

  // A browser tab cannot open local paths; mirror the Miro2 preview stub.
  const openShelfItem = useCallback((path: string, reveal?: boolean) => {
    console.info(reveal ? "Reveal in Explorer:" : "Open:", path);
  }, []);

  // The source label is Miro2's Rust-machine key; the browser hold only
  // needs the boolean, so the label is accepted and ignored.
  const setTyping = useCallback((active: boolean, _source?: string) => {
    void _source;
    setTypingActive(active);
  }, []);

  /* ── simulated OS events ────────────────────────────────────────────── */

  const toggleCharging = useCallback(() => {
    setPower((current) => ({ ...current, charging: !current.charging }));
  }, []);

  const toggleBluetooth = useCallback(() => {
    setBluetooth((current) =>
      current.devices.some((device) => device.connected)
        ? { devices: [] }
        : mockBluetoothState(),
    );
  }, []);

  const toggleWifi = useCallback(() => {
    setWifiAnnounce(true);
    setWifi((current) =>
      current?.connected
        ? { connected: false, ssid: null }
        : { connected: true, ssid: "Miro Home 5G" },
    );
  }, []);

  const cycleMusic = useCallback(() => {
    setSnapshot(
      patchSnapshot((current) => {
        const media = current.media;
        if (!media) return current;
        if (media.playing) return { ...current, media: { ...media, playing: false } };
        trackIndexRef.current = (trackIndexRef.current + 1) % TRACKS.length;
        trackInstanceRef.current += 1;
        const track = TRACKS[trackIndexRef.current];
        return {
          ...current,
          media: trackMedia(trackIndexRef.current, 0, true),
          lyrics: lyricsFor(track, 0),
        };
      }),
    );
  }, []);

  const useAITokens = useCallback(() => {
    simulateAIUsage();
  }, []);

  const toggleAirplane = useCallback(() => {
    setWifiAnnounce(true);
    setAirplaneMode((on) => {
      if (!on) {
        setWifi({ connected: false, ssid: null });
        setBluetooth({ devices: [] });
      } else {
        setWifi({ connected: true, ssid: "Miro Home 5G" });
        setBluetooth(mockBluetoothState());
      }
      return !on;
    });
  }, []);

  const dismissDaySheetCard = useCallback(() => {
    setDaySheetState((current) => ({ ...current, card: null }));
    // Preview parity with Miro2's model: dismissing sinks an expanded
    // notch back to the sliver (the Rust machine collapses it there).
    setPhase((current) => (current === "expanded" ? "sliver" : current));
  }, []);

  const saveDaySheetSettings = useCallback((settings: DaySheetSettings) => {
    setDaySheetState((current) => ({
      settings,
      card: settings.enabled ? current.card : null,
    }));
  }, []);

  const showDaySheetNow = useCallback(() => {
    setDaySheetState((current) => {
      if (!current.settings.enabled) return current;
      const snap = snapshot;
      const focusMs = snap ? snap.focus.completedToday * snap.focus.minutes * 60_000 : null;
      const tasksDone = snap ? snap.todo.filter((item) => item.done).length : null;
      const consistencyDays = [true, true, false, true, true, true, true];
      const currentActive = (snap?.focus.completedToday ?? 0) > 0 || (tasksDone ?? 0) > 0;
      consistencyDays[consistencyDays.length - 1] = currentActive;
      const card: DaySheetCard = {
        date: localDayString(new Date()),
        isCurrentDay: true,
        focusMs,
        focusRounds: snap ? snap.focus.completedToday : null,
        waterMl: snap ? snap.water.todayMl : null,
        tasksDone,
        tasksTotal: snap ? snap.todo.length : null,
        tokens: [
          {
            user: "you",
            agent: "Claude Code",
            model: "claude-sonnet-4-5",
            input: 328_000,
            output: 164_000,
            cached: 328_000,
            total: 820_000,
          },
          {
            user: "you",
            agent: "Codex",
            model: "gpt-5-codex",
            input: 168_000,
            output: 84_000,
            cached: 168_000,
            total: 420_000,
          },
        ],
        tokenTotal: 1_240_000,
        tokensUnavailable: ["Cursor"],
        tracksPlayed,
        averages: {
          focusMs: averageOf(HISTORY.focusMinutes.map((m) => m * 60_000)),
          focusRounds: averageOf(HISTORY.focusRounds),
          waterMl: averageOf(HISTORY.waterMl),
          tasksDone: averageOf(HISTORY.tasksDone),
          tokenTotal: averageOf(HISTORY.tokenTotals),
          tracksPlayed: averageOf(HISTORY.tracks),
        },
        consistencyActive: consistencyDays.filter(Boolean).length,
        consistencyTotal: 7,
        consistencyDays,
      };
      return { settings: current.settings, card };
    });
    setPhase("expanded");
  }, [snapshot, tracksPlayed]);

  /* ── simulated desktop windows ──────────────────────────────────────── */

  const focusSimWindow = useCallback((id: string) => {
    zCounterRef.current += 1;
    const z = zCounterRef.current;
    setSimWindows((current) =>
      current.map((win) =>
        win.id === id ? { ...win, z, minimized: false, closed: false } : win,
      ),
    );
    setActiveWindowId(id);
  }, []);

  const closeSimWindow = useCallback(
    (id: string) => {
      setSimWindows((current) =>
        current.map((win) => (win.id === id ? { ...win, closed: true } : win)),
      );
      setActiveWindowId((active) => (active === id ? null : active));
    },
    [],
  );

  const openSimWindow = useCallback(
    (id: string) => {
      focusSimWindow(id);
    },
    [focusSimWindow],
  );

  const minimizeSimWindow = useCallback((id: string) => {
    setSimWindows((current) =>
      current.map((win) => (win.id === id ? { ...win, minimized: true } : win)),
    );
    setActiveWindowId((active) => (active === id ? null : active));
  }, []);

  const toggleMaximizeSimWindow = useCallback((id: string) => {
    focusSimWindow(id);
    setSimWindows((current) =>
      current.map((win) => {
        if (win.id !== id) return win;
        if (win.maximized) {
          const prev = win.restoreRect;
          return prev
            ? { ...win, ...prev, maximized: false, restoreRect: undefined }
            : { ...win, maximized: false };
        }
        return {
          ...win,
          restoreRect: { x: win.x, y: win.y, w: win.w, h: win.h },
          x: 8,
          y: 8,
          w: 1264,
          h: 736,
          maximized: true,
        };
      }),
    );
  }, [focusSimWindow]);

  const applySimLayout = useCallback(
    (rects: NormRect[], gap: number) => {
      if (!savedPositionsRef.current) {
        savedPositionsRef.current = new Map(
          simWindows
            .filter((win) => !win.closed)
            .map((win) => [win.id, { x: win.x, y: win.y, w: win.w, h: win.h }]),
        );
      }
      lastRectsRef.current = { rects, gap };
      const result = tileWindows(simWindows, rects, gap);
      // Raise the tiled windows above the rest (pane one front-most), as the
      // real engine raises the shelf before tiling.
      const raised = new Map<string, number>();
      for (let i = result.tiledIds.length - 1; i >= 0; i -= 1) {
        zCounterRef.current += 1;
        raised.set(result.tiledIds[i], zCounterRef.current);
      }
      setSimWindows(
        result.windows.map((win) => {
          const z = raised.get(win.id);
          return z === undefined ? win : { ...win, z };
        }),
      );
      if (result.tiledIds[0]) setActiveWindowId(result.tiledIds[0]);
      return {
        moved: result.moved,
        unfit: result.unfit,
        found: simWindows.filter((win) => !win.closed).length,
      };
    },
    [simWindows],
  );

  const restoreSimLayout = useCallback(() => {
    const saved = savedPositionsRef.current;
    if (!saved) return 0;
    let count = 0;
    const next = simWindows.map((win) => {
      const rect = saved.get(win.id);
      if (!rect || win.closed) return win;
      count += 1;
      return { ...win, ...rect, maximized: false, restoreRect: undefined };
    });
    setSimWindows(next);
    savedPositionsRef.current = null;
    lastRectsRef.current = null;
    return count;
  }, [simWindows]);

  const moveSimWindow = useCallback(
    (from: number, to: number) => {
      setSimWindows((current) => {
        const open = current.filter((win) => !win.closed);
        if (from < 0 || from >= open.length || to < 0 || to >= open.length) {
          return current;
        }
        const next = [...current];
        const fromWin = open[from];
        const toWin = open[to];
        const fromIndex = next.findIndex((win) => win.id === fromWin.id);
        const toIndex = next.findIndex((win) => win.id === toWin.id);
        next.splice(fromIndex, 1);
        next.splice(toIndex, 0, fromWin);
        return next;
      });
      const last = lastRectsRef.current;
      if (last) {
        // Re-tile in the new shelf order, as the real app does on reorder.
        window.setTimeout(() => {
          setSimWindows((current) => tileWindows(current, last.rects, last.gap).windows);
        }, 0);
      }
    },
    [],
  );

  const value = useMemo<SimModel | null>(() => {
    if (!snapshot) return null;
    return {
      snapshot,
      phase,
      page: snapshot.notch.page,
      clock,
      isPreview: true,
      system: systemState,
      power,
      bluetooth,
      wifi,
      now,
      dragActive,
      daySheet: daySheetState,
      dismissDaySheetCard,
      saveDaySheetSettings,
      setPage,
      setPreviewPhase,
      togglePlay,
      seek,
      nextTrack,
      previousTrack,
      setVolume,
      toggleMute,
      startFocus,
      pauseFocus,
      resumeFocus,
      stopFocus,
      rememberFocusMinutes,
      addTodo,
      toggleTodo,
      deleteTodo,
      renameTodo,
      setWaterGoal,
      drink,
      undoDrink,
      removeShelfItem,
      clearShelf,
      openShelfItem,
      shelfAdd,
      setDragActive,
      setTyping,
      typingActive,
      expandNotch,
      collapseNotch,
      simWindows,
      activeWindowId,
      focusSimWindow,
      closeSimWindow,
      openSimWindow,
      minimizeSimWindow,
      toggleMaximizeSimWindow,
      moveSimWindow,
      applySimLayout,
      restoreSimLayout,
      toggleCharging,
      toggleBluetooth,
      toggleWifi,
      cycleMusic,
      useAITokens,
      wifiAnnounce,
      autoHideDelayMs,
      airplaneMode,
      toggleAirplane,
      showDaySheetNow,
    };
  }, [
    snapshot,
    phase,
    clock,
    now,
    systemState,
    dragActive,
    power,
    bluetooth,
    wifi,
    daySheetState,
    dismissDaySheetCard,
    saveDaySheetSettings,
    setPage,
    setPreviewPhase,
    togglePlay,
    seek,
    nextTrack,
    previousTrack,
    setVolume,
    toggleMute,
    startFocus,
    pauseFocus,
    resumeFocus,
    stopFocus,
    rememberFocusMinutes,
    addTodo,
    toggleTodo,
    deleteTodo,
    renameTodo,
    setWaterGoal,
    drink,
    undoDrink,
    removeShelfItem,
    clearShelf,
    openShelfItem,
    shelfAdd,
    setDragActive,
    setTyping,
    typingActive,
    expandNotch,
    collapseNotch,
    simWindows,
    activeWindowId,
    focusSimWindow,
    closeSimWindow,
    openSimWindow,
    minimizeSimWindow,
    toggleMaximizeSimWindow,
    moveSimWindow,
    applySimLayout,
    restoreSimLayout,
    toggleCharging,
    toggleBluetooth,
    toggleWifi,
    cycleMusic,
    useAITokens,
    wifiAnnounce,
    autoHideDelayMs,
    airplaneMode,
    toggleAirplane,
    showDaySheetNow,
  ]);

  // The memo closes over callbacks that read refs in event handlers only;
  // no ref is read during render itself.
  // eslint-disable-next-line react-hooks/refs
  if (!value) return null;
  return <ModelContext.Provider value={value}>{children}</ModelContext.Provider>;
}

export function useModel(): SimModel {
  const model = useContext(ModelContext);
  if (!model) throw new Error("useModel must be used inside NotchProvider");
  return model;
}
