import type { NormRect } from "../layout/layouts";

/** Logical Windows 11 stage the hero renders (scaled to fit its frame):
 *  a full desktop — wallpaper, app windows, desktop icons and a 48px
 *  taskbar — with Miro's notch on top, mirroring the real app running
 *  on Windows. */
export const STAGE_W = 1280;
export const STAGE_H = 800;
export const TASKBAR_H = 48;
export const USABLE_W = STAGE_W;
export const USABLE_H = STAGE_H - TASKBAR_H;

export type SimAppId = "edge" | "code" | "explorer" | "terminal";

export interface SimWindowRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SimWindow extends SimWindowRect {
  id: string;
  app: SimAppId;
  process: string;
  title: string;
  z: number;
  minimized: boolean;
  closed: boolean;
  minW: number;
  minH: number;
  maximized?: boolean;
  restoreRect?: SimWindowRect;
}

export function initialSimWindows(): SimWindow[] {
  return [
    {
      id: "explorer",
      app: "explorer",
      process: "explorer.exe",
      title: "Documents",
      x: 150,
      y: 256,
      w: 540,
      h: 344,
      z: 1,
      minimized: false,
      closed: false,
      minW: 360,
      minH: 260,
    },
    {
      id: "terminal",
      app: "terminal",
      process: "WindowsTerminal.exe",
      title: "Windows Terminal",
      x: 730,
      y: 300,
      w: 520,
      h: 330,
      z: 2,
      minimized: false,
      closed: false,
      minW: 380,
      minH: 260,
    },
    {
      id: "code",
      app: "code",
      process: "Code.exe",
      title: "miro — Visual Studio Code",
      x: 610,
      y: 140,
      w: 600,
      h: 414,
      z: 3,
      minimized: false,
      closed: false,
      minW: 400,
      minH: 280,
    },
    {
      id: "edge",
      app: "edge",
      process: "msedge.exe",
      title: "Miro — A living notch for Windows",
      x: 340,
      y: 64,
      w: 680,
      h: 434,
      z: 4,
      minimized: false,
      closed: false,
      minW: 400,
      minH: 280,
    },
  ];
}

export function appNameOf(win: Pick<SimWindow, "process">): string {
  return win.process.replace(/\.exe$/i, "") || "App";
}

/**
 * Tile the open windows into normalized panes over the usable desktop area,
 * with the real engine's 8px gaps. A window whose minimum size exceeds its
 * pane stays overlapping (cascade) and is named as unfit, as in Miro2.
 */
export function tileWindows(
  windows: SimWindow[],
  rects: NormRect[],
  gap: number,
): { windows: SimWindow[]; moved: number; unfit: string[]; tiledIds: string[] } {
  const next = windows.map((win) => ({ ...win }));
  const byId = new Map(next.map((win) => [win.id, win]));
  const open = windows.filter((win) => !win.closed);
  const unfit: string[] = [];
  const tiledIds: string[] = [];
  let moved = 0;

  open.forEach((win, index) => {
    const rect = rects[index];
    const target = byId.get(win.id);
    if (!rect || !target) return;

    const left = rect.x * USABLE_W + (rect.x > 0 ? gap / 2 : 0);
    const right =
      (rect.x + rect.w) * USABLE_W - (rect.x + rect.w < 1 ? gap / 2 : 0);
    const top = rect.y * USABLE_H + (rect.y > 0 ? gap / 2 : 0);
    const bottom =
      (rect.y + rect.h) * USABLE_H - (rect.y + rect.h < 1 ? gap / 2 : 0);
    const w = right - left;
    const h = bottom - top;

    target.minimized = false;
    target.maximized = false;
    target.restoreRect = undefined;
    if (w < win.minW || h < win.minH) {
      unfit.push(appNameOf(win));
      target.x = 28 + index * 30;
      target.y = 28 + index * 30;
      return;
    }
    target.x = Math.round(left);
    target.y = Math.round(top);
    target.w = Math.round(w);
    target.h = Math.round(h);
    moved += 1;
    tiledIds.push(win.id);
  });

  return { windows: next, moved, unfit, tiledIds };
}
