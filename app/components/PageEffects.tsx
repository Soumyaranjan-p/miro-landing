"use client";

import { useEffect } from "react";
import {
  initReveal,
  initSmoothScroll,
  scrollToSection,
  scrollToTop,
} from "../lib/smooth-scroll";
import { initSoundEffects } from "../lib/sound";

const SECTION_ROUTES: Record<string, string> = {
  "/install": "install",
  "/faq": "faq",
  "/how": "how",
};

/**
 * Page-wide client behaviour with no visual output: Lenis smooth scrolling,
 * delegated UI sounds, scroll reveals, and slash-route restoration on load
 * and Back/Forward. All of it is cleaned up on unmount.
 */
export default function PageEffects() {
  useEffect(() => {
    const cleanupScroll = initSmoothScroll();
    const cleanupSound = initSoundEffects();
    const cleanupReveal = initReveal();
    return () => {
      cleanupScroll();
      cleanupSound();
      cleanupReveal();
    };
  }, []);

  // Landing directly on a slash route (or Back/Forward to one) jumps
  // to that section; "/" goes to the top. Legacy #section URLs from
  // before the slash routes are cleaned up to their / equivalent.
  useEffect(() => {
    const jump = () => {
      const hash = window.location.hash;
      if (hash === "#top") {
        window.history.replaceState(null, "", "/");
      } else if (SECTION_ROUTES[`/${hash.slice(1)}`]) {
        window.history.replaceState(null, "", `/${hash.slice(1)}`);
      }
      const id = SECTION_ROUTES[window.location.pathname];
      if (id) scrollToSection(id, true);
      else scrollToTop(true);
    };
    jump();
    window.addEventListener("popstate", jump);
    return () => window.removeEventListener("popstate", jump);
  }, []);

  return null;
}
