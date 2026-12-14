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

let usageSettings: UsageSettings = { providers: {} };
const usageSubs = new Set<(state: UsageState) => void>();

function buildUsageState(): UsageState {
  const base = mockUsageState();
  return {
    providers: base.providers.map((provider) => ({
      ...provider,
      enabled: usageSettings.providers[provider.id]?.enabled ?? true,
    })),
  };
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

let notchPrefs: NotchPrefs = { hideOnFullscreen: true, autoHideDelayMs: 800 };
const prefsSubs = new Set<(prefs: NotchPrefs) => void>();

export async function notchPrefsGet(): Promise<NotchPrefs> {
  return { ...notchPrefs };
}

export async function notchPrefsSet(
  hideOnFullscreen: boolean,
  autoHideDelayMs: number,
): Promise<void> {
  notchPrefs = { hideOnFullscreen, autoHideDelayMs };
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

export async function notchCardHeight(height: number | null): Promise<void> {
  void height;
}
