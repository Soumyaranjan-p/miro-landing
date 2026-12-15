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
import { springPresets } from "../motion/spring";
import { useSpringDriver } from "../motion/useSpring";
import { DaySheetCard } from "./DaySheetCard";
import { Island } from "./Island";
import { TransientLayer } from "./TransientLayer";
import { VolumeHudFill } from "./VolumeHudFill";
import { WifiHudPulse } from "./WifiHudPulse";

/**
 * Landing adaptation of Miro2's Notch shell. The spring geometry and hover
 * machine are the original preview path (120ms intent rises in two stages;
 * leaving walks expanded → collapsed → sliver), plus the documented typing
 * hold, transient-event raise, and flash holds: a volume change, Wi-Fi
 * flip, or transient card raises the sliver to the pill and pins it past
 * the hide delay for a deadline, exactly as the Rust machine does. The
 * invisible hover wrapper stands in for the native window's hover padding
 * so the 4px sliver is findable.
 */
export default function Notch() {
  const {
    phase,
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

  const applyRise = useCallback((element: HTMLElement, r: number) => {
    element.style.setProperty("--r", r.toFixed(4));
  }, []);
  const applyExpand = useCallback((element: HTMLElement, e: number) => {
    element.style.setProperty("--e", e.toFixed(4));
  }, []);

  const risen = phase === "collapsed" || phase === "expanded";
  const bindRise = useSpringDriver(risen ? 1 : 0, springPresets.island, applyRise, 0);
  const bindExpand = useSpringDriver(
    phase === "expanded" ? 1 : 0,
    springPresets.island,
    applyExpand,
    0,
  );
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
   *  hold, the pointer, or typing is keeping the notch up. */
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

  // A due Day Sheet card rises the notch once per day, exactly as in the app.
  const autoShownRef = useRef<string | null>(null);
  const cardDate = daySheet.card?.date ?? null;
  useEffect(() => {
    if (!cardDate) return;
    if (cardDate === autoShownRef.current) return;
    if (phase !== "sliver" && phase !== "collapsed") return;
    autoShownRef.current = cardDate;
    setPreviewPhase("expanded");
  }, [cardDate, phase, setPreviewPhase]);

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

  // Hidden keeps the shell mounted for one beat while the springs shrink
  // it away (120ms, 1ms reduced-motion), instead of cutting straight to
  // nothing — the same settle Miro2's shell does before returning null.
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (phase !== "hidden") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- shell unmounts one beat after hide; reappearing clears the latch.
      setGone(false);
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setGone(true), reduced ? 1 : 120);
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (phase === "hidden" && gone) return null;

  const rise = () => setPreviewPhase("collapsed");

  const onEnter = () => {
    pointerInsideRef.current = true;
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
    // Typing hold: an active input keeps the notch up mid-sentence.
    if (typingActive) return;
    clearTimers();
    walkDown();
  };

  const onPointerDown = () => {
    pointerInsideRef.current = true;
    clearTimers();
    if (phase === "collapsed" || phase === "sliver") setPreviewPhase("expanded");
  };

  // OS drag-and-drop (simulated with real browser drag events): entering
  // the notch expands it onto the shelf page and lights the drop target;
  // the drop lands its files/text on the shelf.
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
          <Island />
          {daySheet.card && phase === "expanded" && <DaySheetCard />}
          <TransientLayer />
        </div>
      </div>
      <VolumeHudFill
        level={snapshot.volume.volume}
        muted={snapshot.volume.muted}
      />
      {wifi && wifiAnnounce && (
        <WifiHudPulse connected={wifi.connected} networkName={wifi.ssid ?? ""} />
      )}
      <style>{`
        .miro-hit {
          width: 420px;
          max-width: 100%;
          align-self: flex-start;
          padding-top: ${ISLAND_CONFIG.hoverZoneHeight}px;
          display: flex;
          justify-content: center;
          cursor: pointer;
          pointer-events: auto;
        }
      `}</style>
    </div>
  );
}
