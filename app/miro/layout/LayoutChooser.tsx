"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useModel } from "../app/model";
import { appNameOf, type SimWindow } from "../desktop/simwindows";
import { GAP, LAYOUTS, type Layout } from "./layouts";
import "./LayoutChooser.css";

/** Last-used layout id, kept across panel opens (same key as Miro2). */
const STORAGE_KEY = "miro.layout.last";

type Status = { tone: "ok" | "warn" | "error" | "busy"; text: string };

/** Emoji stand-ins for a window icon, copied from Miro2's LayoutChooser:
 *  the real .exe icon is not exposed to a webview, so known apps get a
 *  recognisable glyph and everything else gets its initial. */
const GLYPHS: [RegExp, string][] = [
  [/chrome|msedge|firefox|brave|opera|vivaldi/, "🌐"],
  [/code|devenv|webstorm|idea|sublime|notepad/, "📝"],
  [/terminal|powershell|cmd|windowsterminal|\bwt\b/, "＞_"],
  [/vlc|mpv|wmplayer|spotify|music/, "🎵"],
  [/explorer/, "📁"],
  [/discord|slack|telegram|whatsapp/, "💬"],
  [/figma|photoshop|illustrator|paint|gimp/, "🎨"],
  [/steam|game/, "🎮"],
];

function appGlyph(win: SimWindow): string {
  const process = win.process.toLowerCase();
  for (const [pattern, glyph] of GLYPHS) {
    if (pattern.test(process)) return glyph;
  }
  const initial = appNameOf(win).charAt(0).toUpperCase();
  return initial || "▣";
}

/**
 * Landing adaptation of Miro2's LayoutChooser (embedded in the notch).
 * The shelf, thumbnails and restore flow are the original surface; the
 * windows are the simulated desktop windows, so a layout visibly tiles
 * them behind the notch and Restore puts them back.
 */
export function LayoutChooser({ embed = false }: { embed?: boolean }) {
  const {
    simWindows,
    focusSimWindow,
    moveSimWindow,
    applySimLayout,
    restoreSimLayout,
  } = useModel();

  const windows = simWindows.filter((win) => !win.closed);
  const [selected, setSelected] = useState<string | null>(null);
  const [lastApplied, setLastApplied] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [status, setStatus] = useState<Status | null>(null);
  const dragFrom = useRef<number | null>(null);
  const timers = useRef<Set<number>>(new Set());

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  }, []);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const id of pending) window.clearTimeout(id);
      pending.clear();
    };
  }, []);

  // A closed window must not stay selected — derived, not synced by effect.
  const selectedId = windows.some((win) => win.id === selected) ? selected : null;

  const apply = (layout: Layout) => {
    setStatus({ tone: "busy", text: "Moving windows…" });
    setLastApplied(layout.id);
    try {
      localStorage.setItem(STORAGE_KEY, layout.id);
    } catch {
      // Storage can be unavailable; the highlight still works this session.
    }
    schedule(() => {
      if (windows.length === 0) {
        setStatus({ tone: "error", text: "No windows found to tile." });
        return;
      }
      const outcome = applySimLayout(
        layout.rects.map((rect) => ({ ...rect })),
        GAP,
      );
      const expected = Math.min(layout.rects.length, windows.length);
      if (outcome.moved === 0 && expected > 0) {
        setStatus({
          tone: "error",
          text:
            outcome.found === 0
              ? "No windows found to tile."
              : "No windows could be moved.",
        });
        return;
      }
      if (outcome.moved < expected) {
        const missing = windows
          .slice(outcome.moved, expected)
          .map((win) => appNameOf(win));
        setStatus({
          tone: "warn",
          text: `${missing.join(", ")}: could not be placed.`,
        });
        return;
      }
      if (outcome.unfit.length > 0) {
        setStatus({
          tone: "warn",
          text: `${outcome.unfit.join(", ")}: too big for its tile — grid adjusted as far as it can go.`,
        });
        return;
      }
      setStatus({
        tone: "ok",
        text: `${outcome.moved} window${outcome.moved === 1 ? "" : "s"} tiled.`,
      });
    }, 180);
  };

  const selectWindow = useCallback(
    (win: SimWindow) => {
      setSelected(win.id);
      focusSimWindow(win.id);
    },
    [focusSimWindow],
  );

  const onRestore = useCallback(() => {
    setStatus({ tone: "busy", text: "Restoring windows…" });
    schedule(() => {
      const count = restoreSimLayout();
      setStatus(
        count === 0
          ? { tone: "warn", text: "Nothing to restore — no layout has been applied." }
          : {
              tone: "ok",
              text: `${count} window${count === 1 ? "" : "s"} restored.`,
            },
      );
    }, 180);
  }, [restoreSimLayout, schedule]);

  return (
    <div className={embed ? "lc-root lc-embed" : "lc-root"}>
      <div className="lc-panel">
        <section className="lc-shelf" aria-label="Open windows">
          {windows.length === 0 ? (
            <p className="lc-empty">No windows found</p>
          ) : (
            windows.map((win, index) => (
              <button
                key={win.id}
                type="button"
                className="lc-app"
                draggable
                data-selected={selectedId === win.id || undefined}
                title={win.title || appNameOf(win)}
                aria-label={`${appNameOf(win)}: ${win.title || appNameOf(win)}`}
                onClick={() => selectWindow(win)}
                onDragStart={(event) => {
                  dragFrom.current = index;
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", win.id);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const from = dragFrom.current;
                  dragFrom.current = null;
                  if (from !== null && from !== index) {
                    moveSimWindow(from, index);
                    // Re-tile in the new order with the same status
                    // feedback as the Apply buttons, as Miro2 does.
                    const layout = LAYOUTS.find(
                      (entry) => entry.id === lastApplied,
                    );
                    if (layout) apply(layout);
                  }
                }}
                onDragEnd={() => {
                  dragFrom.current = null;
                }}
              >
                <span className="lc-app-glyph" aria-hidden="true">
                  {appGlyph(win)}
                </span>
              </button>
            ))
          )}
        </section>

        <div className="lc-head">
          <h2 className="lc-title">Layouts</h2>
        </div>

        <div className="lc-body">
          <div className="lc-grid">
            {LAYOUTS.map((layout) => (
              <button
                key={layout.id}
                type="button"
                className="lc-thumb"
                title={layout.name}
                aria-label={layout.name}
                data-active={lastApplied === layout.id || undefined}
                onClick={() => apply(layout)}
              >
                <span className="lc-canvas">
                  {layout.rects.map((rect, index) => {
                    const win = windows[index];
                    return (
                      <span
                        key={index}
                        className="lc-cell"
                        style={{
                          left: `${rect.x * 100}%`,
                          top: `${rect.y * 100}%`,
                          width: `${rect.w * 100}%`,
                          height: `${rect.h * 100}%`,
                        }}
                      >
                        {win && (
                          <span className="lc-cell-glyph" aria-hidden="true">
                            {appGlyph(win)}
                          </span>
                        )}
                      </span>
                    );
                  })}
                </span>
              </button>
            ))}
          </div>

          <button type="button" className="lc-restore" onClick={onRestore}>
            Restore
          </button>
        </div>

        {status && (
          <p className="lc-status" data-tone={status.tone} role="status">
            {status.text}
          </p>
        )}
      </div>
    </div>
  );
}

export default LayoutChooser;
