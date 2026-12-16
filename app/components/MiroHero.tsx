"use client";

import { useRef, useSyncExternalStore } from "react";

export const emptySubscribe = () => () => {};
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
    <div className="mx-auto w-full max-w-[800px]">
      {mounted ? (
        <NotchProvider>
          <WindowsDesktop />
          <DemoControls />
        </NotchProvider>
      ) : (
        <>
          <div
            className="mi-shot grid aspect-[800/280] w-full place-items-center rounded-[16px] ring-1 ring-black/20"
            style={{
              background:
                "radial-gradient(800px 500px at 80% 90%, rgba(43,108,196,.5), transparent 60%), linear-gradient(155deg,#0e3270,#040c26)",
            }}
            aria-hidden="true"
          >
            <span className="text-[13px] font-medium text-white/70">
              The demo is loading.
            </span>
          </div>
          {/* Reserve the controls row's height while the demo hydrates,
              so mounting the real chips below doesn't push the sections
              underneath down (that shift was the page's main CLS). The
              invisible chips wrap identically to the real ones. */}
          <div
            aria-hidden="true"
            className="pointer-events-none mt-5 flex flex-wrap justify-center gap-2 opacity-0"
          >
            {[
              "Open Miro",
              "Plug in charger",
              "Connect Pixel Buds",
              "Join Wi-Fi",
              "Play next track",
              "Volume up",
              "Pour water",
              "Add task",
              "Use AI tokens",
              "Show Day Sheet",
            ].map((label) => (
              <span
                key={label}
                className="mi-chip inline-flex items-center rounded-full bg-white px-3.5 py-1.5 text-[13px] font-medium"
              >
                {label}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Simulated OS events for the demo row: one per Miro feature, so every
 *  page and card can be triggered from here without hunting tabs. */
const DEMO_TASKS = [
  "Review the pull request",
  "Water the plants",
  "Book the dentist",
  "Reply to Sam",
];

function DemoControls() {
  const {
    phase,
    power,
    bluetooth,
    wifi,
    toggleCharging,
    toggleBluetooth,
    toggleWifi,
    cycleMusic,
    useAITokens: spendAITokens,
    snapshot,
    showDaySheetNow,
    expandNotch,
    collapseNotch,
    setVolume,
    drink,
    addTodo,
  } = useModel();
  const taskIndexRef = useRef(0);

  const btOn = (bluetooth?.devices ?? []).some((device) => device.connected);
  const wifiOn = !!wifi?.connected;
  const playing = !!snapshot.media?.playing;
  const trackTitle = snapshot.media?.title ?? "Nothing playing";

  const chip =
    "mi-chip mi-btn inline-flex items-center rounded-full px-3.5 py-1.5 text-[13px] font-medium bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:ring-offset-2";
  const chipStyle = {
    color: "var(--text-primary)",
  } as const;

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          className={chip}
          style={chipStyle}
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
          style={chipStyle}
          onClick={toggleCharging}
        >
          {power?.charging ? "Unplug charger" : "Plug in charger"}
        </button>
        <button
          type="button"
          className={chip}
          style={chipStyle}
          onClick={toggleBluetooth}
        >
          {btOn ? "Disconnect Pixel Buds" : "Connect Pixel Buds"}
        </button>
        <button
          type="button"
          className={chip}
          style={chipStyle}
          onClick={toggleWifi}
        >
          {wifiOn ? "Leave Wi-Fi" : "Join Wi-Fi"}
        </button>
        <button
          type="button"
          className={chip}
          style={chipStyle}
          onClick={cycleMusic}
        >
          {playing ? `Pause music · ${trackTitle}` : "Play next track"}
        </button>
        <button
          type="button"
          className={chip}
          style={chipStyle}
          onClick={() =>
            setVolume(Math.min(100, snapshot.volume.volume + 10))
          }
          aria-label="Simulated volume up"
        >
          Volume up
        </button>
        <button
          type="button"
          className={chip}
          style={chipStyle}
          onClick={() => {
            drink(250);
            expandNotch("water");
          }}
        >
          Pour water
        </button>
        <button
          type="button"
          className={chip}
          style={chipStyle}
          onClick={() => {
            const task =
              DEMO_TASKS[taskIndexRef.current % DEMO_TASKS.length];
            taskIndexRef.current += 1;
            addTodo(task);
            expandNotch("todo");
          }}
        >
          Add task
        </button>
        <button
          type="button"
          className={chip}
          style={chipStyle}
          onClick={() => {
            spendAITokens();
            expandNotch("usage");
          }}
        >
          Use AI tokens
        </button>
        <button
          type="button"
          className={chip}
          style={chipStyle}
          onClick={showDaySheetNow}
        >
          Show Day Sheet
        </button>
      </div>
    </div>
  );
}
