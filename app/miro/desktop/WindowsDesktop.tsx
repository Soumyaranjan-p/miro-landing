"use client";

import { useLayoutEffect, useRef, useState } from "react";

import { useModel } from "../app/model";
import Notch from "../notch/Notch";
import { STAGE_H, STAGE_W } from "./simwindows";

const FONT =
  '"Segoe UI Variable Text","Segoe UI",-apple-system,BlinkMacSystemFont,system-ui,sans-serif';

/**
 * The hero desktop, reduced to the essential: a quiet Windows 11 wallpaper
 * with Miro's notch at the top-center of the primary display. No taskbar,
 * no desktop icons, no app windows — everything interactive lives in the
 * notch itself (and the labelled simulated-event controls beneath it).
 * The stage is a fixed 800×280 logical surface scaled to its frame:
   just tall enough for the expanded notch (and the Day Sheet card
   that replaces it), with no empty wallpaper strip underneath.
 */
export default function WindowsDesktop() {
  const { collapseNotch } = useModel();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useLayoutEffect(() => {
    const el = wrapRef.current;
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

  return (
    <div
      ref={wrapRef}
      className="mi-shot relative w-full overflow-hidden rounded-[16px] select-none"
      style={{
        aspectRatio: `${STAGE_W}/${STAGE_H}`,
        fontFamily: FONT,
        outline: "1px solid oklch(0 0 0 / 0.1)",
        outlineOffset: -1,
      }}
      aria-label="Interactive Windows desktop wallpaper with the Miro notch. Simulated system data."
    >
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{
          width: STAGE_W,
          height: STAGE_H,
          transform: `scale(${scale})`,
        }}
      >
        {/* ── wallpaper ── */}
        <div
          className="absolute inset-0"
          onPointerDown={() => collapseNotch()}
          style={{
            background:
              "radial-gradient(1100px 620px at 80% 100%, rgba(43,108,196,.5) 0%, rgba(43,108,196,0) 55%), radial-gradient(850px 520px at 12% 0%, rgba(28,78,160,.45) 0%, rgba(28,78,160,0) 60%), linear-gradient(155deg,#0e3270 0%, #081c44 52%, #040c26 100%)",
          }}
          aria-hidden="true"
        >
          <div
            data-parallax="0.06"
            className="pointer-events-none absolute -right-[70px] -bottom-[120px] h-[400px] w-[580px] rounded-[50%] opacity-60 blur-[64px]"
            style={{
              rotate: "-24deg",
              background:
                "radial-gradient(circle at 35% 40%, rgba(110,190,255,.95), rgba(29,95,196,.4) 55%, transparent 75%)",
            }}
          />
          <div
            className="pointer-events-none absolute right-[180px] bottom-[10px] h-[240px] w-[340px] rounded-[50%] opacity-50 blur-[56px]"
            style={{
              transform: "rotate(18deg)",
              background:
                "radial-gradient(circle at 50% 45%, rgba(64,160,255,.9), transparent 72%)",
            }}
          />
          <div
            className="pointer-events-none absolute -left-[120px] -top-[120px] h-[300px] w-[420px] rounded-[50%] opacity-35 blur-[70px]"
            style={{
              background:
                "radial-gradient(circle at 50% 50%, rgba(70,140,230,.8), transparent 72%)",
            }}
          />
          <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_220px_rgba(0,0,0,0.55)]" />
        </div>

        {/* ── Miro notch, top-center of the primary display ── */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex h-[320px] justify-center">
          <Notch />
        </div>
      </div>
    </div>
  );
}
