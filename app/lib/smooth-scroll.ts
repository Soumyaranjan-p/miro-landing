import Lenis from "lenis";
import { prefersReducedMotion } from "./prefers-reduced-motion";

/**
 * Inertial smooth scrolling, kept calm and unobtrusive.
 *
 * Tuning knobs worth tweaking:
 * - LERP (0.08): smoothing factor for wheel scrolling. Lower = floatier
 *   and slower to settle; higher = tighter and snappier. (Lerp and
 *   duration are alternatives in Lenis — we use lerp only.)
 * - WHEEL_MULTIPLIER (0.9): how far one wheel notch travels. Below 1
 *   slightly softens trackpad/wheel input.
 * - Anchor landing spot: anchored sections carry scroll-margin-top:
 *   80px (56px nav + 24px breathing; see scroll-mt-[80px] in page.tsx),
 *   which Lenis accounts for — so scrollTo needs no offset of its own.
 *   Keep the two in sync if the nav height changes.
 *
 * Touch scrolling stays native (syncTouch off): phones keep their own
 * momentum physics instead of Lenis smoothing them. Everything here
 * disables itself under prefers-reduced-motion.
 *
 * Frame scheduling is demand-driven: Lenis runs with `autoRaf`, so it
 * requests animation frames only while an animation is in flight and
 * costs nothing per frame while the page is idle.
 *
 * Usage (see app/components/PageEffects.tsx):
 *   const cleanup = initSmoothScroll();
 *   scrollToSection("install");   // slash-route anchor jumps
 */

const LERP = 0.08;
const WHEEL_MULTIPLIER = 0.9;

let lenis: Lenis | null = null;

/** Start Lenis once. Returns a cleanup function for React effects. */
export function initSmoothScroll(): () => void {
  if (typeof window === "undefined") return () => undefined;
  if (prefersReducedMotion()) return () => undefined;
  if (lenis) return destroySmoothScroll;

  lenis = new Lenis({
    lerp: LERP,
    wheelMultiplier: WHEEL_MULTIPLIER,
    smoothWheel: true,
    // Native touch scrolling: Lenis only takes over the wheel.
    syncTouch: false,
    // Ticks rAF only while animating; idle pages pay no frame cost.
    autoRaf: true,
  });

  return destroySmoothScroll;
}

export function destroySmoothScroll(): void {
  lenis?.destroy();
  lenis = null;
}

/**
 * Scroll to a section by id. The 80px landing offset comes from each
 * section's scroll-margin-top (which Lenis accounts for), so no offset
 * option is passed here. Falls back to native scrolling when Lenis is
 * off (reduced motion).
 */
export function scrollToSection(id: string, immediate = false): void {
  const target = `#${id}`;
  if (lenis) {
    lenis.scrollTo(target, { immediate });
    return;
  }
  document
    .querySelector(target)
    ?.scrollIntoView({ behavior: immediate ? "auto" : "smooth", block: "start" });
}

/** Scroll back to the very top (the "/" home route). */
export function scrollToTop(immediate = false): void {
  if (lenis) {
    lenis.scrollTo(0, { immediate });
    return;
  }
  window.scrollTo({ top: 0, behavior: immediate ? "auto" : "smooth" });
}

/* ── scroll reveals ────────────────────────────────────────────────────── */

/**
 * Reveal-on-scroll for `[data-reveal]` elements: they start faded and
 * shifted (see the [data-reveal] rules in globals.css) and gain
 * `.is-revealed` once 15% is in view, one time only. Optional
 * `data-reveal-delay="100"` (ms) staggers siblings lightly via a CSS
 * variable. Only transform and opacity animate, so nothing shifts
 * layout. Under reduced motion everything is shown immediately
 * (CSS forces the end state; this observer is skipped entirely).
 */
export function initReveal(): () => void {
  if (typeof window === "undefined") return () => undefined;

  const elements = Array.from(
    document.querySelectorAll<HTMLElement>("[data-reveal]"),
  );
  if (elements.length === 0) return () => undefined;

  if (prefersReducedMotion()) {
    elements.forEach((element) => element.classList.add("is-revealed"));
    return () => undefined;
  }

  elements.forEach((element) => {
    const delay = element.dataset.revealDelay;
    if (delay) element.style.setProperty("--reveal-delay", `${delay}ms`);
  });

  let observer: IntersectionObserver | null = null;
  const reveal = (element: HTMLElement) => {
    if (element.classList.contains("is-revealed")) return;
    element.classList.add("is-revealed");
    observer?.unobserve(element);
  };

  /* Reveal every element that has reached or passed the viewport fold.
     The observer alone misses elements skipped between two samples: a
     fast jump (anchor link, End key, restored scroll position) can carry
     a row past the viewport so it never intersects, and it would stay
     hidden above the fold until scrolled back to. This sweep runs on load
     and on each scroll frame, and stops finding work once all elements
     have revealed. */
  const sweep = () => {
    const fold = window.innerHeight;
    for (const element of elements) {
      if (element.classList.contains("is-revealed")) continue;
      if (element.getBoundingClientRect().top < fold) reveal(element);
    }
  };

  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) reveal(entry.target as HTMLElement);
      }
    },
    { threshold: 0.05 },
  );
  elements.forEach((element) => {
    if (!element.classList.contains("is-revealed")) observer?.observe(element);
  });
  sweep();

  let frame = 0;
  const onScroll = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      sweep();
    });
  };
  // Scroll frames can be throttled while the tab is hidden, so the sweep
  // also runs when the page becomes visible again or returns from the
  // back/forward cache.
  const onVisibility = () => {
    if (document.visibilityState === "visible") sweep();
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  window.addEventListener("pageshow", onScroll);
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    observer?.disconnect();
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    window.removeEventListener("pageshow", onScroll);
    document.removeEventListener("visibilitychange", onVisibility);
    if (frame) window.cancelAnimationFrame(frame);
  };
}
