"use client";

import { useEffect, useRef } from "react";

import { NotchProvider, useModel, setDemoInView } from "../miro/app/model";
import WindowsDesktop from "../miro/desktop/WindowsDesktop";

/**
 * The interactive Windows 11 desktop Miro lives on, loaded as a separate
 * chunk by MiroHero only when the browser is idle or it scrolls into
 * view — so its parse/eval and spring work stay out of the initial load.
 * Everything inside is simulated browser state; nothing reads the
 * visitor's device. While this chunk is off-screen, its timers pause
 * (setDemoInView gates the model's simulation ticks).
 */
export default function MiroHeroInteractive() {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => setDemoInView(entries.some((e) => e.isIntersecting)),
      { rootMargin: "120px" },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      setDemoInView(true);
    };
  }, []);

  return (
    <div ref={wrapRef} className="mx-auto w-full max-w-[800px]">
      <NotchProvider>
        <WindowsDesktop />
        <DemoControls />
      </NotchProvider>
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
