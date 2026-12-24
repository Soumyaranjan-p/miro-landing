"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { DEMO_CHIP_LABELS } from "./demoChips";

/**
 * The hero demo, staged:
 *
 * 1. First paint is this lightweight static placeholder — same stage
 *    panel shape, wallpaper gradient and reserved controls height as
 *    the live demo, so the page looks settled immediately and nothing
 *    external shifts when the real demo mounts (CLS stays 0).
 * 2. The interactive demo (notch, springs, simulated state) is a separate
 *    chunk loaded with next/dynamic. Its CSS and JS mount on the first
 *    hover, tap, click or keyboard activation of the stage, so initial
 *    load, LCP and TBT stay free of demo work while the demo stays one
 *    interaction away.
 */
const InteractiveDemo = dynamic(() => import("./MiroHeroInteractive"), {
  ssr: false,
  loading: () => <DemoPlaceholder />,
});

/** The controls row's reserved height, so mounting the real chips below
 *  does not push the sections underneath down. The invisible chips wrap
 *  identically to the real ones. */
function ChipPlaceholder() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none mt-5 flex flex-wrap justify-center gap-2 opacity-0"
    >
      {DEMO_CHIP_LABELS.map((label) => (
        <span
          key={label}
          className="mi-chip mi-demo-chip inline-flex items-center rounded-full bg-paper-2 px-3.5 py-1.5 text-[13px]"
          style={{ color: "var(--text-primary)" }}
        >
          {label}
        </span>
      ))}
    </div>
  );
}

function DemoPlaceholder() {
  return (
    <>
      <div
        className="mi-shot mi-stage grid w-full place-items-center rounded-[16px] ring-1 ring-rule"
        style={{ aspectRatio: "800 / 360" }}
        aria-hidden="true"
      >
        <span className="text-[13px] font-medium text-paper">
          The demo is loading.
        </span>
      </div>
      <ChipPlaceholder />
    </>
  );
}

/**
 * Shown before the demo loads. A real button, so keyboard users can start
 * the demo with Enter or Space, and the stage stays the same size as the
 * live one.
 */
function DemoStarter() {
  return (
    <>
      <button
        type="button"
        className="mi-shot mi-stage grid w-full cursor-pointer appearance-none place-items-center rounded-[16px] border-0 p-0 ring-1 ring-rule"
        style={{ aspectRatio: "800 / 360" }}
        aria-label="Start the interactive Miro demo"
      >
        <span className="text-[13px] font-medium text-paper">
          Hover or tap to start the demo.
        </span>
      </button>
      <ChipPlaceholder />
    </>
  );
}

export default function MiroHero() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [shouldMount, setShouldMount] = useState(false);

  useEffect(() => {
    if (shouldMount) return;
    const root = wrapRef.current;
    if (!root) return;

    const start = () => {
      root.removeEventListener("pointerenter", start);
      root.removeEventListener("touchstart", start);
      root.removeEventListener("click", start);
      setShouldMount(true);
    };

    root.addEventListener("pointerenter", start, { passive: true });
    root.addEventListener("touchstart", start, { passive: true });
    root.addEventListener("click", start);

    return () => {
      root.removeEventListener("pointerenter", start);
      root.removeEventListener("touchstart", start);
      root.removeEventListener("click", start);
    };
  }, [shouldMount]);

  return (
    <div ref={wrapRef} className="mx-auto w-full max-w-[800px]">
      {shouldMount ? <InteractiveDemo /> : <DemoStarter />}
    </div>
  );
}
