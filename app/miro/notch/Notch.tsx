"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
} from "react";

import { useModel } from "../app/model";
import { ISLAND_CONFIG } from "./islandConfig";
import { prefersReducedMotion, springPresets } from "../motion/spring";
import { useSpringDriver } from "../motion/useSpring";
import { notchExpand, notchShellSettled } from "../ipc/client";
import { DaySheetCard } from "./DaySheetCard";
import { Island } from "./Island";
import { TransientLayer } from "./TransientLayer";
import { UpdatePrompt } from "./UpdatePrompt";
import { VolumeHudFill } from "./VolumeHudFill";
import { WifiHudPulse } from "./WifiHudPulse";

/**
 * Miro2's Notch shell, run in its browser-preview path: the spring
 * geometry (two springs writing width/height), the `.notch-shape`
 * silhouette and the hover walk are verbatim from Miro2. What the Rust
 * machine owns in the app — the typing hold, the transient/volume/Wi-Fi
 * flash holds and the OS drag-and-drop stream — is replicated here for
 * the landing demo, because a browser tab has no native shell doing it.
 * The invisible `.miro-hit` wrapper (globals.css) stands in for the
 * native window's hover padding so the 4px sliver is findable.
 */
export default function Notch() {
  const {
    phase,
    isPreview,
    setPreviewPhase,
    snapshot,
    wifi,
    wifiAnnounce,
    autoHideDelayMs,
    daySheet,
    power,
    bluetooth,
    typingActive,
    expandNotch,
    setDragActive,
    shelfAdd,
  } = useModel();
  const hoverTimer = useRef(0);
  const leaveTimer = useRef(0);
  const sinkTimerRef = useRef(0);
  const pointerInsideRef = useRef(false);
  const flashUntilRef = useRef(0);
  const dragCounterRef = useRef(0);
  const autoHideRef = useRef(autoHideDelayMs);

  const phaseRef = useRef(phase);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const typingRef = useRef(typingActive);
  useEffect(() => {
    typingRef.current = typingActive;
  }, [typingActive]);

  useEffect(() => {
    autoHideRef.current = autoHideDelayMs;
  }, [autoHideDelayMs]);

  // §3/§4 — two springs own the shell: the rise spring grows it out of the
  // sliver and the expand spring grows it to the full island. Their values
  // are written straight to the shell's width and height, so every transition
  // is one continuous animation and interruption is automatic: the springs
  // keep their live values when the phase flips mid-flight.
  const risen = phase === "collapsed" || phase === "expanded";
  const riseTarget = risen ? 1 : 0;
  const expandTarget = phase === "expanded" ? 1 : 0;
  const riseTargetRef = useRef(riseTarget);
  const expandTargetRef = useRef(expandTarget);
  riseTargetRef.current = riseTarget;
  expandTargetRef.current = expandTarget;
  const lastSettledRef = useRef("");
  const riseValueRef = useRef(0);
  const expandValueRef = useRef(0);
  const [hiddenGone, setHiddenGone] = useState(false);

  const reportSettled = useCallback((element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    const key = `${width}x${height}`;
    if (lastSettledRef.current === key) return;
    lastSettledRef.current = key;
    void notchShellSettled(width, height);
  }, []);

  const applyRise = useCallback(
    (element: HTMLElement, r: number) => {
      riseValueRef.current = r;
      element.style.height = `${(4 + 26 * r + 160 * expandValueRef.current).toFixed(2)}px`;
      const riseRest = Math.abs(r - riseTargetRef.current) <= 0.0015;
      const expandRest =
        Math.abs(expandValueRef.current - expandTargetRef.current) <= 0.0015;
      if (riseRest && expandRest) reportSettled(element);
    },
    [reportSettled],
  );
  const applyExpand = useCallback(
    (element: HTMLElement, e: number) => {
      element.style.width = `${(150 + 270 * e).toFixed(2)}px`;
      element.style.height = `${(4 + 26 * riseValueRef.current + 160 * e).toFixed(2)}px`;
      expandValueRef.current = e;
      const expandRest = Math.abs(e - expandTargetRef.current) <= 0.0015;
      const riseRest = Math.abs(riseValueRef.current - riseTargetRef.current) <= 0.0015;
      if (expandRest && riseRest) reportSettled(element);
    },
    [reportSettled],
  );
  const bindRise = useSpringDriver(
    riseTarget,
    springPresets.island,
    applyRise,
    0,
  );
  const bindExpand = useSpringDriver(
    expandTarget,
    springPresets.island,
    applyExpand,
    0,
  );
  // One stable ref drives both springs; an inline arrow would re-bind — and
  // restart the springs from zero — on every render.
  const bindShell = useMemo(
    () => (node: HTMLElement | null) => {
      bindRise(node);
      bindExpand(node);
    },
    [bindRise, bindExpand],
  );

  const clearTimers = useCallback(() => {
    window.clearTimeout(hoverTimer.current);
    window.clearTimeout(leaveTimer.current);
  }, []);

  /* Sink from the pill back to the sliver once nothing is holding the
     notch up: not hovering, not typing, not expanded, flash deadline
     passed. Anything still holding it reschedules the check. The
     self-reference goes through a ref so the reschedule always calls
     the latest callback. */
  const sinkRef = useRef<() => void>(() => undefined);
  const sinkIfIdle = useCallback(() => {
    if (typingRef.current || pointerInsideRef.current) return;
    if (phaseRef.current === "expanded") return;
    const remaining = flashUntilRef.current - Date.now();
    if (remaining > 0) {
      sinkTimerRef.current = window.setTimeout(() => sinkRef.current(), remaining);
      return;
    }
    if (phaseRef.current === "collapsed") setPreviewPhase("sliver");
  }, [setPreviewPhase]);

  useEffect(() => {
    sinkRef.current = sinkIfIdle;
  }, [sinkIfIdle]);

  /** Pin the pill risen until the deadline (volume, Wi-Fi, transients). */
  const raiseFlash = useCallback(
    (ms: number) => {
      flashUntilRef.current = Math.max(flashUntilRef.current, Date.now() + ms);
      if (phaseRef.current === "sliver") setPreviewPhase("collapsed");
      window.clearTimeout(sinkTimerRef.current);
      sinkTimerRef.current = window.setTimeout(sinkIfIdle, ms);
    },
    [setPreviewPhase, sinkIfIdle],
  );

  /** The staged walk down: expanded → collapsed → sliver, unless a flash
   *  hold, the pointer, or typing is keeping the notch up. The last step
   *  uses the Settings auto-hide delay, as the Rust machine does. */
  const walkDown = useCallback(() => {
    if (typingRef.current || pointerInsideRef.current) return;
    const remaining = flashUntilRef.current - Date.now();
    if (remaining > 0) {
      window.clearTimeout(sinkTimerRef.current);
      sinkTimerRef.current = window.setTimeout(sinkIfIdle, remaining);
      return;
    }
    leaveTimer.current = window.setTimeout(() => {
      if (typingRef.current || pointerInsideRef.current) return;
      if (Date.now() < flashUntilRef.current) {
        window.clearTimeout(sinkTimerRef.current);
        sinkTimerRef.current = window.setTimeout(
          sinkIfIdle,
          flashUntilRef.current - Date.now(),
        );
        return;
      }
      setPreviewPhase("collapsed");
      leaveTimer.current = window.setTimeout(() => {
        if (typingRef.current || pointerInsideRef.current) return;
        if (Date.now() < flashUntilRef.current) {
          window.clearTimeout(sinkTimerRef.current);
          sinkTimerRef.current = window.setTimeout(
            sinkIfIdle,
            flashUntilRef.current - Date.now(),
          );
          return;
        }
        setPreviewPhase("sliver");
      }, autoHideRef.current);
    }, ISLAND_CONFIG.collapseDelay);
  }, [setPreviewPhase, sinkIfIdle]);

  useEffect(
    () => () => {
      window.clearTimeout(hoverTimer.current);
      window.clearTimeout(leaveTimer.current);
      window.clearTimeout(sinkTimerRef.current);
    },
    [],
  );

  // Leaving a typing hold while the pointer is already gone walks the
  // island down on its own, as the native machine resumes its walk.
  useEffect(() => {
    if (!typingActive && phaseRef.current === "expanded" && !pointerInsideRef.current) {
      walkDown();
    }
  }, [typingActive, walkDown]);

  // Losing window focus while a field is focused (alt-tab, clicking another
  // app) does not always fire blur on the field. Blur it here so the typing
  // hold is released and the notch can collapse again.
  useEffect(() => {
    const onBlur = () => {
      const active = document.activeElement;
      if (active instanceof HTMLElement && active.closest(".notch-shell")) {
        active.blur();
      }
    };
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, []);

  // A due Day Sheet card rises the notch once per day. Collapsing it by
  // hand does not re-raise it: the same card date is never auto-shown
  // twice. A hidden notch (fullscreen, hotkey) is never forced open;
  // the card waits for the next natural expansion or launch.
  const autoShownRef = useRef<string | null>(null);
  const cardDate = daySheet.card?.date ?? null;
  const cardIsCurrent = daySheet.card?.isCurrentDay ?? false;
  useEffect(() => {
    if (!cardDate) return;
    if (cardDate === autoShownRef.current) return;
    if (phase !== "sliver" && phase !== "collapsed") return;
    autoShownRef.current = cardDate;
    if (isPreview) setPreviewPhase("expanded");
    else void notchExpand("daysheet-auto");
  }, [cardDate, cardIsCurrent, phase, isPreview, setPreviewPhase]);

  // Flash holds (Rust deadlines mirrored): charger/BT cards hold the pill
  // for their card plus slack; a volume change holds it 2600ms; a Wi-Fi
  // flip holds it 3400ms. The first read never counts as an event.
  const prevChargingRef = useRef<boolean | null>(null);
  useEffect(() => {
    const charging = power?.charging ?? false;
    const prev = prevChargingRef.current;
    prevChargingRef.current = charging;
    if (prev === null || prev === charging || !charging) return;
    raiseFlash(3_400);
  }, [power, raiseFlash]);

  const prevBtRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    const ids = new Set((bluetooth?.devices ?? []).map((d) => d.id));
    const prev = prevBtRef.current;
    prevBtRef.current = ids;
    if (!prev) return;
    const changed =
      [...ids].some((id) => !prev.has(id)) || [...prev].some((id) => !ids.has(id));
    if (changed) raiseFlash(3_800);
  }, [bluetooth, raiseFlash]);

  const prevVolumeRef = useRef<{ level: number; muted: boolean } | null>(null);
  useEffect(() => {
    const current = { level: snapshot.volume.volume, muted: snapshot.volume.muted };
    const prev = prevVolumeRef.current;
    prevVolumeRef.current = current;
    if (!prev) return;
    if (prev.level === current.level && prev.muted === current.muted) return;
    raiseFlash(2_600);
  }, [snapshot.volume.volume, snapshot.volume.muted, raiseFlash]);

  const prevWifiRef = useRef<{ connected: boolean; ssid: string | null } | null>(null);
  useEffect(() => {
    const current = wifi
      ? { connected: wifi.connected, ssid: wifi.ssid }
      : null;
    const prev = prevWifiRef.current;
    prevWifiRef.current = current;
    if (!prev || !current) return;
    if (prev.connected === current.connected && prev.ssid === current.ssid) return;
    raiseFlash(3_400);
  }, [wifi, raiseFlash]);

  useEffect(() => {
    if (phase !== "hidden") {
      setHiddenGone(false);
      return;
    }
    if (hiddenGone) return;
    const delay = prefersReducedMotion() ? 1 : 120;
    const timer = window.setTimeout(() => setHiddenGone(true), delay);
    return () => window.clearTimeout(timer);
  }, [phase, hiddenGone]);

  if (phase === "hidden" && hiddenGone) return null;

  const rise = () => setPreviewPhase("collapsed");

  const onEnter = () => {
    pointerInsideRef.current = true;
    if (!isPreview) return;
    clearTimers();
    // Re-entering during the leave grace keeps the island expanded;
    // forcing it through collapsed first reads as a visible dip.
    if (phaseRef.current === "expanded") return;
    hoverTimer.current = window.setTimeout(() => {
      rise();
      hoverTimer.current = window.setTimeout(() => {
        setPreviewPhase("expanded");
      }, ISLAND_CONFIG.hoverIntentDelay);
    }, ISLAND_CONFIG.hoverIntentDelay);
  };

  const onLeave = () => {
    pointerInsideRef.current = false;
    if (!isPreview) return;
    // Typing hold: an active input keeps the notch up mid-sentence.
    if (typingActive) return;
    clearTimers();
    walkDown();
  };

  const onPointerDown = () => {
    pointerInsideRef.current = true;
    if (!isPreview) {
      // Click-to-expand goes through the Rust machine so the window and the
      // phase move together. The sliver counts too: a click there is the
      // deliberate gesture the README promises ("a click opens it directly"),
      // and waiting for the hover to reach the collapsed pill first meant a
      // click-and-move-down did nothing at all.
      if (phase === "collapsed" || phase === "sliver") void notchExpand("notch-click");
      return;
    }
    clearTimers();
    if (phase === "collapsed" || phase === "sliver") setPreviewPhase("expanded");
  };

  // Browser drag-and-drop stands in for the OS stream: entering the notch
  // expands it onto the shelf page and lights the drop target; the drop
  // lands its files/text on the shelf.
  const onDragEnter = (event: ReactDragEvent) => {
    event.preventDefault();
    dragCounterRef.current += 1;
    setDragActive(true);
    expandNotch("shelf");
  };

  const onDragOver = (event: ReactDragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  };

  const onDragLeave = () => {
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) setDragActive(false);
  };

  const onDrop = (event: ReactDragEvent) => {
    event.preventDefault();
    dragCounterRef.current = 0;
    setDragActive(false);
    const files = [...event.dataTransfer.files].map((file) => ({
      name: file.name,
      path: file.name,
      kind: "file" as const,
      sizeBytes: file.size,
    }));
    if (files.length > 0) {
      shelfAdd(files);
      return;
    }
    const uri = event.dataTransfer
      .getData("text/uri-list")
      .trim()
      .split("\n")
      .filter(Boolean)[0];
    const text = (uri || event.dataTransfer.getData("text/plain")).trim();
    if (!text) return;
    const isLink = /^https?:\/\//i.test(text);
    shelfAdd([
      {
        name: isLink ? new URL(text).hostname : text.slice(0, 48),
        path: text,
        kind: isLink ? "link" : "text",
        note: text,
      },
    ]);
  };

  return (
    <div
      className="notch-root"
      data-phase={phase}
      data-daysheet={daySheet.card && phase === "expanded" ? "true" : undefined}
    >
      <div
        className="miro-hit"
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
        onPointerDown={onPointerDown}
        onDragEnter={onDragEnter}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        <div className="notch-shell" ref={bindShell}>
          <div className="notch-shape" aria-hidden="true" />
          <Island />
          {daySheet.card && phase === "expanded" && <DaySheetCard />}
          <TransientLayer />
          <UpdatePrompt />
          <VolumeHudFill
            level={snapshot?.volume.volume ?? 0}
            muted={snapshot?.volume.muted ?? false}
          />
          {wifi && wifiAnnounce && (
            <WifiHudPulse
              connected={wifi.connected}
              networkName={wifi.ssid ?? ""}
            />
          )}
        </div>
      </div>
    </div>
  );
}
