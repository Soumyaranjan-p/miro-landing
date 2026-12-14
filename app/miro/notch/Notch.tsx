"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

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
 * hold and transient-event raise. The invisible hover wrapper stands in for
 * the native window's hover padding so the 4px sliver is findable.
 */
export default function Notch() {
  const { phase, setPreviewPhase, snapshot, wifi, wifiAnnounce, autoHideDelayMs, daySheet, power, bluetooth, typingActive } =
    useModel();
  const hoverTimer = useRef(0);
  const leaveTimer = useRef(0);
  // The liquid volume HUD must not play its entrance for the first level it
  // reads (the real app mounts it after the snapshot lands; the landing
  // mounts the shell a beat later through hydration).
  const [hudReady, setHudReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setHudReady(true), 700);
    return () => window.clearTimeout(timer);
  }, []);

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

  useEffect(
    () => () => {
      window.clearTimeout(hoverTimer.current);
      window.clearTimeout(leaveTimer.current);
    },
    [],
  );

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

  // A charger/BT event raises the resting sliver to the pill so its card has
  // a window to live in (the Wi-Fi join does the same in the real app).
  const prevChargingRef = useRef<boolean | null>(null);
  useEffect(() => {
    const charging = power?.charging ?? false;
    const prev = prevChargingRef.current;
    prevChargingRef.current = charging;
    if (prev === null || prev === charging || !charging) return;
    if (phase === "sliver") setPreviewPhase("collapsed");
  }, [power, phase, setPreviewPhase]);

  const prevBtRef = useRef<Set<string> | null>(null);
  useEffect(() => {
    const ids = new Set((bluetooth?.devices ?? []).map((d) => d.id));
    const prev = prevBtRef.current;
    prevBtRef.current = ids;
    if (!prev) return;
    const changed =
      [...ids].some((id) => !prev.has(id)) || [...prev].some((id) => !ids.has(id));
    if (changed && phase === "sliver") setPreviewPhase("collapsed");
  }, [bluetooth, phase, setPreviewPhase]);

  if (phase === "hidden") return null;

  const clearTimers = () => {
    window.clearTimeout(hoverTimer.current);
    window.clearTimeout(leaveTimer.current);
  };

  const rise = () => setPreviewPhase("collapsed");

  const onEnter = () => {
    clearTimers();
    hoverTimer.current = window.setTimeout(() => {
      rise();
      hoverTimer.current = window.setTimeout(() => {
        setPreviewPhase("expanded");
      }, ISLAND_CONFIG.hoverIntentDelay);
    }, ISLAND_CONFIG.hoverIntentDelay);
  };

  const onLeave = () => {
    // Typing hold: an active input keeps the notch up mid-sentence.
    if (typingActive) return;
    clearTimers();
    leaveTimer.current = window.setTimeout(() => {
      rise();
      leaveTimer.current = window.setTimeout(
        () => setPreviewPhase("sliver"),
        // Settings → Auto-hide (Fast 300 · Normal 800 · Slow 1500), live.
        autoHideDelayMs,
      );
    }, ISLAND_CONFIG.collapseDelay);
  };

  const onPointerDown = () => {
    clearTimers();
    if (phase === "collapsed" || phase === "sliver") setPreviewPhase("expanded");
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
      >
        <div className="notch-shell" ref={bindShell}>
          <Island />
          {daySheet.card && phase === "expanded" && <DaySheetCard />}
          <TransientLayer />
        </div>
      </div>
      {hudReady && (
        <VolumeHudFill
          level={snapshot.volume.volume}
          muted={snapshot.volume.muted}
        />
      )}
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
