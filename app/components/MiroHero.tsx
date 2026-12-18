"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

/**
 * The hero demo, staged:
 *
 * 1. First paint is this lightweight static placeholder — same stage
 *    panel shape, wallpaper gradient and reserved controls height as
 *    the live demo, so the page looks settled immediately and nothing
 *    external shifts when the real demo mounts (CLS stays 0).
 * 2. The interactive demo (notch, springs, simulated state) is a separate
 *    chunk loaded with next/dynamic, mounted only when the browser is
 *    idle (requestIdleCallback, 300ms fallback) or the demo enters the
 *    viewport — whichever comes first. Its parse/eval and spring work
 *    stay out of the initial load path.
 */
const InteractiveDemo = dynamic(() => import("./MiroHeroInteractive"), {
  ssr: false,
  loading: () => <DemoPlaceholder />,
});

function DemoPlaceholder() {
  return (
    <>
      <div
        className="mi-shot grid w-full place-items-center rounded-[16px] ring-1 ring-white/10"
        style={{
          aspectRatio: "800 / 360",
          background:
            "radial-gradient(800px 500px at 80% 90%, rgba(43,108,196,.5), transparent 60%), linear-gradient(155deg,#0e3270,#040c26)",
        }}
        aria-hidden="true"
      >
        <span className="text-[13px] font-medium text-white/70">
          The demo is loading.
        </span>
      </div>
      {/* Reserve the controls row's height while the demo loads, so
          mounting the real chips below doesn't push the sections
          underneath down. The invisible chips wrap identically to
          the real ones. */}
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
            className="mi-chip mi-demo-chip inline-flex items-center rounded-full bg-[#262626] px-3.5 py-1.5 text-[13px]"
            style={{ color: "var(--text-primary)" }}
          >
            {label}
          </span>
        ))}
      </div>
    </>
  );
}

type IdleWindow = Window & {
  requestIdleCallback?: (
    callback: () => void,
    options?: { timeout: number },
  ) => number;
  cancelIdleCallback?: (id: number) => void;
};

export default function MiroHero() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [shouldMount, setShouldMount] = useState(false);

  useEffect(() => {
    if (shouldMount) return;
    const mount = () => setShouldMount(true);

    let observer: IntersectionObserver | undefined;
    const root = wrapRef.current;
    if (root && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) mount();
        },
        { rootMargin: "240px" },
      );
      observer.observe(root);
    }

    const idleWindow = window as IdleWindow;
    let idleId: number | undefined;
    let fallbackId: number | undefined;
    if (idleWindow.requestIdleCallback) {
      idleId = idleWindow.requestIdleCallback(mount, { timeout: 2000 });
    } else {
      fallbackId = window.setTimeout(mount, 300);
    }

    return () => {
      observer?.disconnect();
      if (idleId !== undefined) idleWindow.cancelIdleCallback?.(idleId);
      if (fallbackId !== undefined) window.clearTimeout(fallbackId);
    };
  }, [shouldMount]);

  return (
    <div ref={wrapRef} className="mx-auto w-full max-w-[800px]">
      {shouldMount ? <InteractiveDemo /> : <DemoPlaceholder />}
    </div>
  );
}
