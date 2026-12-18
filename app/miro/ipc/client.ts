import { mockUsageState } from "./mock";
import type {
  NotchPrefs,
  UsageSettings,
  UsageState,
} from "./types";

/**
 * Browser shim for Miro2's Tauri IPC client.
 *
 * The landing page runs the real Miro components with no native shell, so
 * every command that would talk to Rust is either backed by the in-memory
 * store below (usage settings, notch prefs) or a no-op. System data shown
 * through the demo (battery, Wi-Fi, Bluetooth, media) is simulated state in
 * `app/model.tsx`, clearly labelled as simulated outside the notch UI.
 */
export const isTauri = false;

type UnlistenFn = () => void;

/* ── simulated usage settings + usage ──────────────────────────────────── */

/* The real app persists these in app-data files; the demo shim keeps the
   same contract in localStorage so Settings choices survive a reload. */
const USAGE_SETTINGS_KEY = "miro.usageSettings";
const NOTCH_PREFS_KEY = "miro.notchPrefs";

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function storeValue(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable; the in-memory copy still works.
  }
}

let usageSettings: UsageSettings = loadStored(USAGE_SETTINGS_KEY, {
  providers: {},
});
const usageSubs = new Set<(state: UsageState) => void>();

// Landing-only mutable copy: the demo's "Use AI tokens" button spends from
// it, so the AI Usage page moves like a working machine would.
let simulatedUsage: UsageState | null = null;

function buildUsageState(): UsageState {
  const base = simulatedUsage ?? mockUsageState();
  return {
    providers: base.providers.map((provider) => {
      const saved = usageSettings.providers[provider.id];
      const override = saved?.limitOverride ?? null;
      return {
        ...provider,
        enabled: saved?.enabled ?? true,
        // A stored limit override re-bases every window's percent, as
        // the Rust usage engine does with usage_settings_set.
        windows:
          override !== null && override > 0
            ? provider.windows.map((window) => ({
                ...window,
                limit: override,
                percent: (window.used / override) * 100,
              }))
            : provider.windows,
      };
    }),
  };
}

/** Landing-only demo event: spend a chunk of every shown provider's allowance. */
export function simulateAIUsage(): void {
  const base = simulatedUsage ?? mockUsageState();
  simulatedUsage = {
    providers: base.providers.map((provider) => ({
      ...provider,
      present: true,
      windows:
        provider.windows.length > 0
          ? provider.windows.map((window) => {
              const limit = window.limit > 0 ? window.limit : window.used + 10_000_000;
              const used = Math.min(limit, window.used + Math.round(limit * 0.08));
              return { ...window, used, limit, percent: (used / limit) * 100 };
            })
          : [
              {
                label: "Today",
                used: 4_200_000,
                limit: 20_000_000,
                percent: 21,
                resetsAt: new Date(Date.now() + 3 * 3_600_000).toISOString(),
              },
            ],
    })),
  };
  emitUsage();
}

function emitUsage(): void {
  const state = buildUsageState();
  usageSubs.forEach((cb) => cb(state));
}

export async function getUsageSettings(): Promise<UsageSettings> {
  return {
    providers: Object.fromEntries(
      Object.entries(usageSettings.providers).map(([id, value]) => [id, { ...value }]),
    ),
  };
}

export async function setUsageSettings(settings: UsageSettings): Promise<void> {
  usageSettings = {
    providers: Object.fromEntries(
      Object.entries(settings.providers).map(([id, value]) => [id, { ...value }]),
    ),
  };
  storeValue(USAGE_SETTINGS_KEY, usageSettings);
  emitUsage();
}

export function onUsageUpdate(
  handler: (state: UsageState) => void,
): Promise<UnlistenFn> {
  usageSubs.add(handler);
  handler(buildUsageState());
  return Promise.resolve(() => {
    usageSubs.delete(handler);
  });
}

/* ── simulated notch prefs (Settings page) ─────────────────────────────── */

let notchPrefs: NotchPrefs = loadStored(NOTCH_PREFS_KEY, {
  hideOnFullscreen: true,
  autoHideDelayMs: 800,
});
const prefsSubs = new Set<(prefs: NotchPrefs) => void>();

export async function notchPrefsGet(): Promise<NotchPrefs> {
  return { ...notchPrefs };
}

export async function notchPrefsSet(
  hideOnFullscreen: boolean,
  autoHideDelayMs: number,
): Promise<void> {
  notchPrefs = { hideOnFullscreen, autoHideDelayMs };
  storeValue(NOTCH_PREFS_KEY, notchPrefs);
  prefsSubs.forEach((cb) => cb({ ...notchPrefs }));
}

/** Landing-only: lets the simulated notch machine follow the Settings page. */
export function subscribeNotchPrefs(
  handler: (prefs: NotchPrefs) => void,
): UnlistenFn {
  prefsSubs.add(handler);
  handler({ ...notchPrefs });
  return () => {
    prefsSubs.delete(handler);
  };
}

/* ── no-ops: in the real app these size/invoke through the Rust shell ──── */
/* Signatures mirror Miro2's ipc/client so its UI files run verbatim; the
   preview phase machine in model.tsx/Notch.tsx does the work instead. */

export async function notchCardHeight(height: number | null): Promise<void> {
  void height;
}

export async function notchExpand(source = "unknown"): Promise<void> {
  void source;
}

export async function notchCollapse(source = "unknown"): Promise<void> {
  void source;
}

export async function notchFlash(holdMs: number): Promise<void> {
  void holdMs;
}

export async function notchShellSettled(
  widthPx: number,
  heightPx: number,
): Promise<void> {
  void widthPx;
  void heightPx;
}

export async function notchTyping(
  active: boolean,
  source = "unknown",
): Promise<void> {
  void active;
  void source;
}
