"use client";

import { useEffect, useRef, useState } from "react";
import { fetchReleaseDownloads } from "../lib/download-stats";

const COUNT_DURATION = 1400;

/**
 * Real download count: sums the installer assets' download counts from the
 * project's public GitHub releases. The request starts only when the row
 * nears the viewport, and the number appears only when a positive count
 * arrives. The space is always reserved, so the sections below never shift
 * when the number arrives (or when the request fails).
 */
export default function DownloadCounter() {
  const ref = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [total, setTotal] = useState<number | null>(null);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || started) return;
    if (typeof IntersectionObserver === "undefined") {
      const fallback = window.setTimeout(() => setStarted(true), 0);
      return () => window.clearTimeout(fallback);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setStarted(true);
      },
      { rootMargin: "300px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [started]);

  useEffect(() => {
    if (!started) return;
    const controller = new AbortController();
    let alive = true;
    fetchReleaseDownloads(controller.signal)
      .then((value) => {
        if (alive && value > 0) setTotal(value);
      })
      .catch(() => {
        // Keep the row blank; the page never shows a fake number.
      });
    return () => {
      alive = false;
      controller.abort();
    };
  }, [started]);

  useEffect(() => {
    if (total === null) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const duration = reduced ? 0 : COUNT_DURATION;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const progress = duration === 0 ? 1 : Math.min((now - start) / duration, 1);
      setShown(Math.round(total * progress));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [total]);

  const loaded = total !== null;

  return (
    <div
      ref={ref}
      className="flex flex-col items-center justify-center gap-2 py-12 text-center"
    >
      <div
        aria-hidden={loaded ? undefined : true}
        style={{ visibility: loaded ? undefined : "hidden" }}
        className="text-[48px] font-semibold tracking-tight text-ink"
      >
        {loaded ? shown.toLocaleString() : 0}
      </div>
      <div
        aria-hidden={loaded ? undefined : true}
        style={{ visibility: loaded ? undefined : "hidden" }}
        className="text-[14px] text-ink-2"
      >
        people have downloaded Miro
      </div>
    </div>
  );
}
