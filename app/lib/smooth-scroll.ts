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

  return destroySmoothScroll;
}

export function destroySmoothScroll(): void {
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

  const update = () => {
    const instance = getLenis();
    const progress = instance
      ? instance.progress
      : (() => {
          const limit =
            document.documentElement.scrollHeight - window.innerHeight;
          return limit > 0 ? window.scrollY / limit : 0;
        })();
    element.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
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

  // The element list is cached after hydration. Targets can mount
  // after this effect runs (the hero demo renders behind a hydration
  // gate), so a MutationObserver refreshes the cache only when a newly
  // added node actually contains a [data-parallax] element — scroll
  // frames never re-query the document.
  let elements = Array.from(
    document.querySelectorAll<HTMLElement>("[data-parallax]"),
  );

  let ticking = false;
  const update = () => {
    ticking = false;
    const viewportCenter = window.innerHeight / 2;
    elements.forEach((element) => {
      const raw = Number.parseFloat(element.dataset.parallax ?? "0");
      if (Number.isNaN(raw)) return;
      const speed = Math.min(0.1, Math.max(-0.1, raw));
      if (!speed) return;
      const rect = element.getBoundingClientRect();
      const offset = rect.top + rect.height / 2 - viewportCenter;
      element.style.transform = `translate3d(0, ${offset * speed}px, 0)`;
    });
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
    const next = Array.from(
      document.querySelectorAll<HTMLElement>("[data-parallax]"),
    );
    const changed =
      next.length !== elements.length ||
      next.some((element) => !elements.includes(element));
    elements = next;
    if (changed) update();
  });
  mutationObserver.observe(document.body, { childList: true, subtree: true });

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  update();

  if (lenis) {
    const unsubscribe = lenis.on("scroll", onScroll);
    return () => {
      unsubscribe();
      mutationObserver.disconnect();
      elements.forEach((element) => {
        element.style.transform = "";
      });
    };
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    window.removeEventListener("scroll", onScroll);
    mutationObserver.disconnect();
    elements.forEach((element) => {
      element.style.transform = "";
    });
  };
}
