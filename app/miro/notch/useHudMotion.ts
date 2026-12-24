import { useCallback, useEffect, useRef, useState } from "react";

/** Shared reduced-motion flag for the notch HUD overlays. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

export interface SpringHandle {
  value: number;
  setTarget: (target: number) => void;
  /** Jump to a value with no motion, and stop any running frame loop. */
  reset: (value: number) => void;
  velocityRef: { current: number };
}

/** Damped spring driven by rAF, shared by the volume and Wi-Fi HUDs. */
export function useHudSpring(
  initial: number,
  k: number,
  c: number,
  reduced: boolean,
): SpringHandle {
  const [value, setValue] = useState(initial);
  const targetRef = useRef(initial);
  const xRef = useRef(initial);
  const vRef = useRef(0);
  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const velocityRef = useRef(0);

  const setTarget = useCallback(
    (target: number) => {
      targetRef.current = target;
      if (reduced) {
        xRef.current = target;
        vRef.current = 0;
        velocityRef.current = 0;
        setValue(target);
        return;
      }
      if (!rafRef.current) {
        lastRef.current = performance.now();
        const step = (now: number) => {
          const frameDt = Math.min(0.05, (now - lastRef.current) / 1000);
          lastRef.current = now;
          const subDt = frameDt / 4;
          let x = xRef.current;
          let v = vRef.current;
          const goal = targetRef.current;
          for (let i = 0; i < 4; i++) {
            const acc = k * (goal - x) - c * v;
            v += acc * subDt;
            x += v * subDt;
          }
          xRef.current = x;
          vRef.current = v;
          velocityRef.current = v;
          setValue(x);
          const settled =
            Math.abs(v) < 1e-4 && Math.abs(x - goal) < 1e-4;
          if (settled) {
            xRef.current = goal;
            vRef.current = 0;
            velocityRef.current = 0;
            setValue(goal);
            rafRef.current = 0;
          } else {
            rafRef.current = requestAnimationFrame(step);
          }
        };
        rafRef.current = requestAnimationFrame(step);
      }
    },
    [reduced, k, c],
  );

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, []);

  const reset = useCallback((value: number) => {
    targetRef.current = value;
    xRef.current = value;
    vRef.current = 0;
    velocityRef.current = 0;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    setValue(value);
  }, []);

  return { value, setTarget, reset, velocityRef };
}
