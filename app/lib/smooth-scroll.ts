import Lenis from "lenis";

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
 * Usage (see app/page.tsx):
 *   useEffect(() => {
 *     const cleanups = [
 *       initSmoothScroll(),
 *       initReveal(),
 *       initScrollProgress(barRef.current),
 *     ];
 *     return () => cleanups.forEach((cleanup) => cleanup());
 *   }, []);
 *   scrollToSection("install");   // slash-route anchor jumps
 *   pauseSmoothScroll();          // while a modal/drawer is open
 *   resumeSmoothScroll();         // …and resume when it closes
 */

const LERP = 0.08;
const WHEEL_MULTIPLIER = 0.9;

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

let lenis: Lenis | null = null;
let rafId = 0;

function raf(time: number) {
  lenis?.raf(time);
  rafId = requestAnimationFrame(raf);
}

/** No scroll work at all while the tab is hidden: stop Lenis and its
 *  rAF loop; resume both when the tab becomes visible again. */
function onVisibilityChange() {
  if (document.hidden) {
    cancelAnimationFrame(rafId);
    rafId = 0;
    lenis?.stop();
  } else {
    lenis?.start();
    if (!rafId) rafId = requestAnimationFrame(raf);
  }
}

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
  });
  rafId = requestAnimationFrame(raf);
  document.addEventListener("visibilitychange", onVisibilityChange);

  return destroySmoothScroll;
}

export function destroySmoothScroll(): void {
  document.removeEventListener("visibilitychange", onVisibilityChange);
  cancelAnimationFrame(rafId);
  rafId = 0;
  lenis?.destroy();
  lenis = null;
}

export function getLenis(): Lenis | null {
  return lenis;
}

/** Pause for a modal/menu/drawer; resume when it closes. */
export function pauseSmoothScroll(): void {
  lenis?.stop();
}

export function resumeSmoothScroll(): void {
  lenis?.start();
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

  // Anything already above or inside the viewport reveals right away:
  // reloads with restored scroll position and fast anchor jumps can
  // leave elements above the viewport, and the observer (which only
  // fires on entry) would never see them again until scrolled back to.
  elements.forEach((element) => {
    const delay = element.dataset.revealDelay;
    if (delay) element.style.setProperty("--reveal-delay", `${delay}ms`);
    if (element.getBoundingClientRect().top < window.innerHeight) {
      element.classList.add("is-revealed");
    }
  });

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.15 },
  );
  elements.forEach((element) => {
    if (!element.classList.contains("is-revealed")) observer.observe(element);
  });

  return () => observer.disconnect();
}

/* ── scroll progress bar ───────────────────────────────────────────────── */

/**
 * Drive a 2px progress line from the scroll position:
 * `transform: scaleX(progress)`, origin-left. Uses Lenis's scroll
 * event when Lenis is running, a passive native scroll listener
 * otherwise (e.g. reduced motion, where Lenis is off but the bar
 * can still track position without any smoothing).
 */
export function initScrollProgress(
  element: HTMLElement | null,
): () => void {
  if (typeof window === "undefined" || !element) return () => undefined;

  let lastProgress = -1;
  const update = () => {
    const instance = getLenis();
    const progress = instance
      ? instance.progress
      : (() => {
          const limit =
            document.documentElement.scrollHeight - window.innerHeight;
          return limit > 0 ? window.scrollY / limit : 0;
        })();
    const clamped = Math.min(1, Math.max(0, progress));
    if (clamped === lastProgress) return;
    lastProgress = clamped;
    element.style.transform = `scaleX(${clamped})`;
  };

  update();

  if (lenis) {
    const unsubscribe = lenis.on("scroll", update);
    return unsubscribe;
  }
  window.addEventListener("scroll", update, { passive: true });
  return () => window.removeEventListener("scroll", update);
}

/* ── subtle parallax ───────────────────────────────────────────────────── */

/**
 * Optional parallax for decorative elements only:
 * `data-parallax="0.06"` shifts the element vertically by 6% of its
 * distance from the viewport centre, updated on Lenis scroll events
 * (rAF-throttled). Values are clamped to ±0.1 so it can never become
 * a swoop. Disabled under reduced motion and on small screens.
 * Elements get `will-change: transform` from CSS ([data-parallax]).
 */
export function initParallax(): () => void {
  if (typeof window === "undefined") return () => undefined;
  if (prefersReducedMotion()) return () => undefined;
  if (window.matchMedia("(max-width: 767px)").matches) return () => undefined;

  // Geometry is measured once per (re)layout change and cached in
  // document coordinates, so scroll frames do pure arithmetic — no
  // getBoundingClientRect, no forced reflows while scrolling. Targets
  // can mount after this effect runs (the hero demo renders behind a
  // hydration gate), so a MutationObserver re-measures only when a
  // newly added node actually contains a [data-parallax] element.
  interface ParallaxEntry {
    element: HTMLElement;
    speed: number;
    /** Element centre in document px, parallax-independent. */
    docCenter: number;
    /** Ancestor scale factor (the demo stage scales its subtree). */
    scale: number;
    /** Current applied translate, in local (unscaled) px. */
    translate: number;
  }
  let entries: ParallaxEntry[] = [];
  let lastScrollY = -1;

  const measure = (element: HTMLElement): ParallaxEntry | null => {
    const raw = Number.parseFloat(element.dataset.parallax ?? "0");
    if (Number.isNaN(raw)) return null;
    const speed = Math.min(0.1, Math.max(-0.1, raw));
    if (!speed) return null;
    const rect = element.getBoundingClientRect();
    const scale = element.offsetHeight > 0 ? rect.height / element.offsetHeight : 0;
    if (!scale) return null;
    const previous = entries.find((entry) => entry.element === element);
    const translate = previous?.translate ?? 0;
    return {
      element,
      speed,
      docCenter:
        rect.top + window.scrollY + rect.height / 2 - translate * scale,
      scale,
      translate,
    };
  };

  const refreshEntries = () => {
    entries = Array.from(
      document.querySelectorAll<HTMLElement>("[data-parallax]"),
    )
      .map(measure)
      .filter((entry): entry is ParallaxEntry => entry !== null);
  };
  refreshEntries();

  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    if (y === lastScrollY) return;
    lastScrollY = y;
    const viewportCenter = y + window.innerHeight / 2;
    for (const entry of entries) {
      const offset = entry.docCenter - viewportCenter;
      entry.translate = (offset * entry.speed) / entry.scale;
      entry.element.style.transform = `translate3d(0, ${entry.translate}px, 0)`;
    }
  };

  const mutationObserver = new MutationObserver((records) => {
    let found = false;
    for (const record of records) {
      for (const node of Array.from(record.addedNodes)) {
        if (!(node instanceof Element)) continue;
        if (
          node.hasAttribute("data-parallax") ||
          node.querySelector("[data-parallax]")
        ) {
          found = true;
          break;
        }
      }
      if (found) break;
    }
    if (!found) return;
    const before = entries.map((entry) => entry.element);
    refreshEntries();
    const changed =
      entries.length !== before.length ||
      entries.some((entry) => !before.includes(entry.element));
    if (changed) {
      lastScrollY = -1;
      update();
    }
  });
  mutationObserver.observe(document.body, { childList: true, subtree: true });

  // Layout changes (resize) invalidate cached geometry.
  const onResize = () => {
    refreshEntries();
    lastScrollY = -1;
    update();
  };
  window.addEventListener("resize", onResize, { passive: true });

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  update();

  const clearTransforms = () => {
    entries.forEach((entry) => {
      entry.element.style.transform = "";
    });
  };

  if (lenis) {
    const unsubscribe = lenis.on("scroll", onScroll);
    return () => {
      unsubscribe();
      mutationObserver.disconnect();
      window.removeEventListener("resize", onResize);
      clearTransforms();
    };
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    window.removeEventListener("scroll", onScroll);
    mutationObserver.disconnect();
    window.removeEventListener("resize", onResize);
    clearTransforms();
  };
}
