"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

import { NotchProvider, useModel } from "../miro/app/model";
import WindowsDesktop from "../miro/desktop/WindowsDesktop";

/**
 * The interactive Windows 11 desktop Miro lives on. Everything inside the
 * frame is simulated browser state — the notch, the windows and the system
 * tray all run on local data; nothing is read from the visitor's device.
 */
export default function MiroHero() {
  // Client-only gate: the simulated provider reads browser state, so it
  // mounts after hydration (server snapshot renders the placeholder).
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  return (
    <div className="mx-auto w-full max-w-[1060px]">
      {mounted ? (
        <NotchProvider>
          <WindowsDesktop />
          <DemoControls />
        </NotchProvider>
      ) : (
        <div
          className="grid aspect-[1280/800] w-full place-items-center rounded-[16px] ring-1 ring-black/20"
          style={{
            background:
              "radial-gradient(800px 500px at 80% 90%, rgba(43,108,196,.5), transparent 60%), linear-gradient(155deg,#0e3270,#040c26)",
          }}
          aria-hidden="true"
        >
          <span className="text-[12px] font-medium text-white/60">
            Starting the interactive desktop…
          </span>
        </div>
      )}
    </div>
  );
}

function DemoControls() {
  const {
    phase,
    power,
    bluetooth,
    wifi,
    typingActive,
    toggleCharging,
    toggleBluetooth,
    toggleWifi,
    showDaySheetNow,
    expandNotch,
    collapseNotch,
  } = useModel();

  const btOn = (bluetooth?.devices ?? []).some((device) => device.connected);
  const wifiOn = !!wifi?.connected;

  const chip =
    "inline-flex items-center rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-opacity hover:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2";

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
          Simulated system events:
        </span>
        <button
          type="button"
          className={chip}
          style={{ background: "var(--surface-raised)", color: "var(--text-primary)", border: "1px solid var(--hairline)" }}
          onClick={() => (phase === "expanded" ? collapseNotch() : expandNotch())}
        >
          {phase === "hidden"
            ? "Restore Miro"
            : phase === "expanded"
              ? "Close Miro"
              : "Open Miro"}
        </button>
        <button
          type="button"
          className={chip}
          style={{ background: "var(--surface-raised)", color: "var(--text-primary)", border: "1px solid var(--hairline)" }}
          onClick={toggleCharging}
        >
          {power?.charging ? "Unplug charger" : "Plug in charger"}
        </button>
        <button
          type="button"
          className={chip}
          style={{ background: "var(--surface-raised)", color: "var(--text-primary)", border: "1px solid var(--hairline)" }}
          onClick={toggleBluetooth}
        >
          {btOn ? "Disconnect Pixel Buds" : "Connect Pixel Buds"}
        </button>
        <button
          type="button"
          className={chip}
          style={{ background: "var(--surface-raised)", color: "var(--text-primary)", border: "1px solid var(--hairline)" }}
          onClick={toggleWifi}
        >
          {wifiOn ? "Leave Wi-Fi" : "Join Wi-Fi"}
        </button>
        <button
          type="button"
          className={chip}
          style={{ background: "var(--surface-raised)", color: "var(--text-primary)", border: "1px solid var(--hairline)" }}
          onClick={showDaySheetNow}
        >
          Show Day Sheet
        </button>
      </div>
      <p className="mt-2.5 text-center text-[11px] leading-relaxed" style={{ color: "var(--text-tertiary)" }}>
        Fully interactive — hover the notch, drag the pages, try every control. System data is
        simulated in your browser; nothing leaves this page.
        <span className="mx-1.5" aria-hidden="true">·</span>
        {typingActive
          ? "Typing holds Miro open, just like the app."
          : "Ctrl+Alt+Shift+N hides or restores Miro."}
      </p>
    </div>
  );
}
