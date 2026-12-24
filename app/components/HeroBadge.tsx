"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import { BorderBeam } from "border-beam";

/* The Windows badge beam: one clean arc in the Windows blue ramp
   (deep #005A9E -> #0078D4 -> #00A4EF -> #60CDFF), not the library's
   speckled ice preset. It writes against the library's own layers: the
   rotating mask on ::after opens the arc, this gradient gives the arc its
   tail-to-head colour (deep at the tail, azure at the head, one thin Fluent
   glint), [data-beam-bloom] is the soft halo, and ::before (the inner wash)
   is switched off because its light palette ships invalid rgba() stops.
   {id} is the library's per-instance placeholder. */
const WINDOWS_BEAM_CSS = `
[data-beam="{id}"][data-active]::after,
[data-beam="{id}"][data-fading]::after {
  background: conic-gradient(
    from var(--beam-angle-{id}),
    transparent 28%,
    color-mix(in oklab, var(--color-win-deep) 45%, transparent) 40%,
    color-mix(in oklab, var(--color-win-deep) 80%, transparent) 52%,
    var(--color-win) 62%,
    var(--color-win-bright) 70.5%,
    var(--color-win-glow) 72%,
    var(--color-win-bright) 73.5%,
    var(--color-win) 78%,
    color-mix(in oklab, var(--color-win) 55%, transparent) 84%,
    transparent 92%, transparent 100%
  );
}
[data-beam="{id}"][data-active]::before,
[data-beam="{id}"][data-fading]::before {
  background: none;
  box-shadow: none;
  opacity: 0;
}
[data-beam="{id}"][data-active] [data-beam-bloom],
[data-beam="{id}"][data-fading] [data-beam-bloom] {
  background: conic-gradient(
    from var(--beam-angle-{id}),
    transparent 30%,
    color-mix(in oklab, var(--color-win) 35%, transparent) 48%,
    color-mix(in oklab, var(--color-win-bright) 65%, transparent) 66%,
    color-mix(in oklab, var(--color-win-glow) 80%, transparent) 72%,
    color-mix(in oklab, var(--color-win-bright) 60%, transparent) 80%,
    transparent 93%, transparent 100%
  );
}
`;

function WindowsBadge() {
  return (
    <span
      className="inline-flex rounded-full text-[12px] font-semibold tracking-[0.04em] text-ink"
      role="note"
      aria-label="For Windows 10 and Windows 11"
    >
      <span className="mi-beam-badge-inner">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0">
          <path d="M3 5h8.4v6.4H3V5zm9.6 0H21v6.4h-8.4V5zM3 12.6h8.4V19H3v-6.4zm9.6 0H21V19h-8.4v-6.4z" />
        </svg>
        For Windows 10 &amp; 11
      </span>
    </span>
  );
}

/**
 * The Windows badge with its travelling beam. BorderBeam renders a generated
 * <style> whose animation duration diverged between server (4s) and client
 * (library default 1.96s), failing hydration, so the beam is mounted only
 * after hydration. The plain badge is pixel-identical minus the beam ring,
 * so nothing shifts when the beam appears.
 */
const emptySubscribe = () => () => {};

/** True after hydration, false on the server: no effect-driven state. */
function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

export default function HeroBadge() {
  const beamMounted = useHydrated();

  if (!beamMounted) {
    return (
      <div className="mb-5">
        <WindowsBadge />
      </div>
    );
  }

  return (
    <BorderBeam
      size="sm"
      theme="light"
      colorVariant="ice"
      staticColors
      brightness={1}
      saturation={1}
      glowSize={0.75}
      duration={4}
      css={WINDOWS_BEAM_CSS}
      style={
        {
          "--beam-stroke-opacity": "8",
          "--beam-inner-opacity": "0",
          "--beam-bloom-opacity": "2",
        } as CSSProperties
      }
      className="mb-5"
    >
      <WindowsBadge />
    </BorderBeam>
  );
}
