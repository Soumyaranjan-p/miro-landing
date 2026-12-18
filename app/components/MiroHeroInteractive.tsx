"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { NotchProvider, useModel, setDemoInView } from "../miro/app/model";
import Notch from "../miro/notch/Notch";

/** Logical stage size; the frame scales it down on narrow screens. */
const STAGE_W = 800;
const STAGE_H = 360;

/**
 * The interactive notch demo: Miro's notch alone on a quiet stage,
 * loaded as a separate chunk by MiroHero only when the browser is idle
 * or it scrolls into view — so its parse/eval and spring work stay out
 * of the initial load. Everything inside is simulated browser state;
 * nothing reads the visitor's device. While this chunk is off-screen,
 * its timers pause (setDemoInView gates the model's simulation ticks).
 */
export default function MiroHeroInteractive() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const width = el.clientWidth;
      if (width > 10) setScale(width / STAGE_W);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
        <div
          ref={stageRef}
          className="mi-shot relative w-full overflow-hidden rounded-[16px] ring-1 ring-white/10"
          style={{
            aspectRatio: `${STAGE_W} / ${STAGE_H}`,
            background:
              "radial-gradient(800px 500px at 80% 90%, rgba(43,108,196,.5), transparent 60%), linear-gradient(155deg,#0e3270,#040c26)",
          }}
          aria-label="Interactive Miro notch demo. Simulated system data."
        >
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{
              width: STAGE_W,
              height: STAGE_H,
              transform: `scale(${scale})`,
            }}
          >
            <Notch />
          </div>
        </div>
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
    "mi-chip mi-btn mi-demo-chip inline-flex items-center rounded-full px-3.5 py-1.5 text-[13px] bg-[#262626] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2";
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
