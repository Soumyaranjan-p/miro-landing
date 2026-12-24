/**
 * Browser shim for Miro2's services/updater (the Tauri plugin owner).
 *
 * Same state shape and preview semantics as Miro2 — `?update=…` deep
 * links open the prompt on one state — but nothing downloads or checks
 * a release server: the landing page has no native shell to install
 * with. Everything resolves as a no-op outside Tauri there, and here.
 */

export type UpdaterStatus =
  | "idle"
  | "checking"
  | "available"
  | "downloading"
  | "installing"
  | "error"
  | "installed";

export interface UpdaterState {
  status: UpdaterStatus;
  currentVersion: string | null;
  pendingVersion: string | null;
  downloadedBytes: number;
  contentLength: number | null;
  error: string | null;
  errorIsSignature: boolean;
}

/* Preview only, copied from Miro2: `?update=available|downloading|
   installing|error|installed` reviews one prompt state in a browser tab. */
function previewState(): UpdaterState | null {
  let kind: string | null = null;
  try {
    kind = new URLSearchParams(window.location.search).get("update");
  } catch {
    return null;
  }
  const base: UpdaterState = {
    status: "idle",
    currentVersion: "0.1.0",
    pendingVersion: "0.2.0",
    downloadedBytes: 0,
    contentLength: 42 * 1024 * 1024,
    error: null,
    errorIsSignature: false,
  };
  if (kind === "available") return { ...base, status: "available" };
  if (kind === "downloading")
    return { ...base, status: "downloading", downloadedBytes: 26_000_000 };
  if (kind === "installing")
    return { ...base, status: "installing", downloadedBytes: 42 * 1024 * 1024 };
  if (kind === "error")
    return { ...base, status: "error", error: "Network request failed", downloadedBytes: 12_000_000 };
  if (kind === "installed")
    return { ...base, status: "installed", downloadedBytes: 42 * 1024 * 1024 };
  return null;
}

let state: UpdaterState = previewState() ?? {
  status: "idle",
  currentVersion: null,
  pendingVersion: null,
  downloadedBytes: 0,
  contentLength: null,
  error: null,
  errorIsSignature: false,
};

const listeners = new Set<(state: UpdaterState) => void>();

function setState(patch: Partial<UpdaterState>): void {
  state = { ...state, ...patch };
  for (const listener of listeners) listener(state);
}

export function getUpdaterState(): UpdaterState {
  return state;
}

export function subscribeUpdater(
  listener: (state: UpdaterState) => void,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Nothing to install without the native shell; resolves immediately. */
export function downloadAndInstallUpdate(
  onProgress?: (event: unknown) => void,
): Promise<void> {
  void onProgress;
  return Promise.resolve();
}

/** Drop the pending prompt state, exactly as Miro2's dismiss clears it. */
export async function dismissPendingUpdate(): Promise<void> {
  setState({
    status: "idle",
    pendingVersion: null,
    downloadedBytes: 0,
    contentLength: null,
    error: null,
    errorIsSignature: false,
  });
}
