"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

type Tile = {
  sx: number;
  sy: number;
  w: number;
  h: number;
  hx: number;
  hy: number;
  dx: number;
  dy: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  scale: number;
  vscale: number;
};

const EXTRA = 44; // canvas padding (logical px) so tiles can fly outside the pill
const TILE = 8; // tile size (logical px)
const RADIUS = 42; // pointer influence radius (logical px)
const BLUE = "#3da9fc";

// Spring constants — tuned so tiles settle in roughly half a second.
const K = 260;
const C = 28;
const K_ROT = 180;
const C_ROT = 22;
const K_SCALE = 220;
const C_SCALE = 26;
const PUSH_ACCEL = 6500;
const MAX_VEL = 1200;

function WindowsIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={BLUE}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 5h8.4v6.4H3V5zm9.6 0H21v6.4h-8.4V5zM3 12.6h8.4V19H3v-6.4zm9.6 0H21V19h-8.4v-6.4z" />
    </svg>
  );
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

function drawWindowsIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
) {
  const gap = size * 0.13;
  const pane = (size - gap) / 2;
  ctx.fillStyle = BLUE;
  ctx.fillRect(x, y, pane, pane);
  ctx.fillRect(x + pane + gap, y, pane, pane);
  ctx.fillRect(x, y + pane + gap, pane, pane);
  ctx.fillRect(x + pane + gap, y + pane + gap, pane, pane);
}

type Props = {
  href: string;
  label: string;
  external?: boolean;
};

export default function PixelShatterButton({ href, label, external }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLAnchorElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const sourceRef = useRef<HTMLCanvasElement | null>(null);
  const tilesRef = useRef<Tile[]>([]);
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  const pointerRef = useRef({
    x: 0,
    y: 0,
    inside: false,
    active: false,
    lastX: 0,
    lastY: 0,
    hasLast: false,
  });
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);

  const [fxEnabled, setFxEnabled] = useState(false);

  const drawStatic = useCallback(() => {
    const ctx = ctxRef.current;
    const source = sourceRef.current;
    const { w, h, dpr } = sizeRef.current;
    if (!ctx || !source || w === 0) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w + EXTRA * 2, h + EXTRA * 2);
    ctx.drawImage(source, EXTRA, EXTRA, w, h);
  }, []);

  const drawTiles = useCallback(() => {
    const ctx = ctxRef.current;
    const source = sourceRef.current;
    const { w, h, dpr } = sizeRef.current;
    if (!ctx || !source || w === 0) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w + EXTRA * 2, h + EXTRA * 2);
    for (const t of tilesRef.current) {
      const sw = t.w * dpr;
      const sh = t.h * dpr;
      const sx = t.sx * dpr;
      const sy = t.sy * dpr;
      if (
        Math.abs(t.rot) < 0.001 &&
        Math.abs(t.scale - 1) < 0.001
      ) {
        ctx.drawImage(source, sx, sy, sw, sh, t.hx + t.dx, t.hy + t.dy, t.w, t.h);
      } else {
        const cx = t.hx + t.dx + t.w / 2;
        const cy = t.hy + t.dy + t.h / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t.rot);
        ctx.scale(t.scale, t.scale);
        ctx.drawImage(source, sx, sy, sw, sh, -t.w / 2, -t.h / 2, t.w, t.h);
        ctx.restore();
      }
    }
  }, []);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastTimeRef.current = 0;
  }, []);

  // Plain functions (not hooks): the loop mutates tile state held in refs
  // every frame by design — that state is imperative animation state, never
  // render-derived, so the immutability rule is a false positive here.
  /* eslint-disable react-hooks/immutability -- ref-held canvas tiles are mutated per frame */
  function tick(now: number) {
      const dt = lastTimeRef.current
        ? Math.min((now - lastTimeRef.current) / 1000, 1 / 30)
        : 1 / 60;
      lastTimeRef.current = now;

      const p = pointerRef.current;
      let moving = false;

      for (const t of tilesRef.current) {
        let ax = -K * t.dx - C * t.vx;
        let ay = -K * t.dy - C * t.vy;

        if (p.active && p.inside) {
          const cx = t.hx + t.dx + t.w / 2;
          const cy = t.hy + t.dy + t.h / 2;
          const ox = cx - p.x;
          const oy = cy - p.y;
          const distSq = ox * ox + oy * oy;
          if (distSq < RADIUS * RADIUS) {
            const dist = Math.sqrt(distSq) || 0.001;
            const push = 1 - dist / RADIUS;
            const accel = PUSH_ACCEL * push * push;
            ax += (ox / dist) * accel;
            ay += (oy / dist) * accel;
          }
        }

        t.vx += ax * dt;
        t.vy += ay * dt;
        if (t.vx > MAX_VEL) t.vx = MAX_VEL;
        else if (t.vx < -MAX_VEL) t.vx = -MAX_VEL;
        if (t.vy > MAX_VEL) t.vy = MAX_VEL;
        else if (t.vy < -MAX_VEL) t.vy = -MAX_VEL;
        t.dx += t.vx * dt;
        t.dy += t.vy * dt;

        t.vrot += (-K_ROT * t.rot - C_ROT * t.vrot) * dt;
        t.rot += t.vrot * dt;
        t.vscale += (-K_SCALE * (t.scale - 1) - C_SCALE * t.vscale) * dt;
        t.scale += t.vscale * dt;
        if (t.scale < 0.55) t.scale = 0.55;
        else if (t.scale > 1.5) t.scale = 1.5;

        if (
          Math.abs(t.dx) > 0.15 ||
          Math.abs(t.dy) > 0.15 ||
          Math.abs(t.vx) > 6 ||
          Math.abs(t.vy) > 6 ||
          Math.abs(t.rot) > 0.003 ||
          Math.abs(t.vrot) > 0.05 ||
          Math.abs(t.scale - 1) > 0.003
        ) {
          moving = true;
        }
      }

      if (!moving && !(p.active && p.inside)) {
        for (const t of tilesRef.current) {
          t.dx = 0;
          t.dy = 0;
          t.vx = 0;
          t.vy = 0;
          t.rot = 0;
          t.vrot = 0;
          t.scale = 1;
          t.vscale = 0;
        }
        drawStatic();
        rafRef.current = null;
        lastTimeRef.current = 0;
        return;
      }

      drawTiles();
      rafRef.current = requestAnimationFrame(tick);
  }
  /* eslint-enable react-hooks/immutability */

  function startLoop() {
    if (rafRef.current === null) {
      lastTimeRef.current = 0;
      rafRef.current = requestAnimationFrame(tick);
    }
  }

  /* eslint-disable react-hooks/immutability -- ref-held canvas tiles are mutated per frame */
  function applyImpulse(px: number, py: number, strength: number) {
    for (const t of tilesRef.current) {
      const cx = t.hx + t.dx + t.w / 2;
      const cy = t.hy + t.dy + t.h / 2;
      const ox = cx - px;
      const oy = cy - py;
      const distSq = ox * ox + oy * oy;
      if (distSq >= RADIUS * RADIUS || distSq === 0) continue;
      const dist = Math.sqrt(distSq);
      const push = 1 - dist / RADIUS;
      const dirX = ox / dist;
      const dirY = oy / dist;
      const speed = push * 260 * strength * (0.6 + Math.random() * 0.8);
      t.vx += dirX * speed + -dirY * push * 90 * strength * (Math.random() * 2 - 1);
      t.vy += dirY * speed + dirX * push * 90 * strength * (Math.random() * 2 - 1);
      t.vrot += (Math.random() - 0.5) * push * 7 * strength;
      t.vscale += (Math.random() - 0.35) * push * 4 * strength;
    }
  }
  /* eslint-enable react-hooks/immutability */

  const rebuild = useCallback(() => {
    const anchor = anchorRef.current;
    const canvas = canvasRef.current;
    if (!anchor || !canvas) return;
    const w = anchor.offsetWidth;
    const h = anchor.offsetHeight;
    if (w === 0 || h === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    sizeRef.current = { w, h, dpr };

    canvas.width = Math.round((w + EXTRA * 2) * dpr);
    canvas.height = Math.round((h + EXTRA * 2) * dpr);
    ctxRef.current = canvas.getContext("2d");

    // Render the whole button (pill, icon, text) once, then slice it up.
    const source = document.createElement("canvas");
    source.width = Math.round(w * dpr);
    source.height = Math.round(h * dpr);
    const sctx = source.getContext("2d");
    if (!sctx) return;
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sctx.clearRect(0, 0, w, h);

    const radius = h / 2;
    roundedRect(sctx, 0, 0, w, h, radius);
    const gradient = sctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, "#2b2b30");
    gradient.addColorStop(0.5, "#161619");
    gradient.addColorStop(1, "#08080a");
    sctx.fillStyle = gradient;
    sctx.fill();
    roundedRect(sctx, 0.5, 0.5, w - 1, h - 1, radius);
    sctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    sctx.lineWidth = 1;
    sctx.stroke();

    const family = getComputedStyle(anchor).fontFamily || "Inter, system-ui, sans-serif";
    sctx.font = `700 15px ${family}`;
    sctx.fillStyle = "#ffffff";
    sctx.textBaseline = "middle";
    const textWidth = sctx.measureText(label).width;
    const iconSize = 16;
    const iconGap = 9;
    const total = iconSize + iconGap + textWidth;
    const startX = (w - total) / 2;
    drawWindowsIcon(sctx, startX, (h - iconSize) / 2, iconSize);
    sctx.fillStyle = "#ffffff";
    sctx.fillText(label, startX + iconSize + iconGap, h / 2 + 0.5);

    sourceRef.current = source;

    const tiles: Tile[] = [];
    for (let y = 0; y < h; y += TILE) {
      const th = Math.min(TILE, h - y);
      for (let x = 0; x < w; x += TILE) {
        const tw = Math.min(TILE, w - x);
        tiles.push({
          sx: x,
          sy: y,
          w: tw,
          h: th,
          hx: x + EXTRA,
          hy: y + EXTRA,
          dx: 0,
          dy: 0,
          vx: 0,
          vy: 0,
          rot: 0,
          vrot: 0,
          scale: 1,
          vscale: 0,
        });
      }
    }
    tilesRef.current = tiles;
    drawStatic();
  }, [drawStatic, label]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let observer: ResizeObserver | null = null;

    const enable = () => {
      rebuild();
      if (disposed) return;
      setFxEnabled(true);
    };

    const onMqChange = () => {
      if (mq.matches) {
        pointerRef.current.active = false;
        pointerRef.current.inside = false;
        stopLoop();
        setFxEnabled(false);
      } else {
        enable();
      }
    };

    if (!mq.matches) enable();
    mq.addEventListener("change", onMqChange);

    if (anchorRef.current && typeof ResizeObserver !== "undefined") {
      let lastW = sizeRef.current.w;
      let lastH = sizeRef.current.h;
      observer = new ResizeObserver(() => {
        if (mq.matches || disposed) return;
        const el = anchorRef.current;
        if (!el) return;
        if (Math.abs(el.offsetWidth - lastW) < 1 && Math.abs(el.offsetHeight - lastH) < 1) {
          return;
        }
        lastW = el.offsetWidth;
        lastH = el.offsetHeight;
        stopLoop();
        rebuild();
      });
      observer.observe(anchorRef.current);
    }

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!disposed && !mq.matches) rebuild();
      });
    }

    return () => {
      disposed = true;
      mq.removeEventListener("change", onMqChange);
      observer?.disconnect();
      stopLoop();
    };
  }, [rebuild, stopLoop]);

  const updatePointer = (e: ReactPointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    return { x, y };
  };

  const handlePointerEnter = (e: ReactPointerEvent) => {
    const pos = updatePointer(e);
    if (!pos) return;
    const p = pointerRef.current;
    p.x = pos.x;
    p.y = pos.y;
    p.lastX = pos.x;
    p.lastY = pos.y;
    p.hasLast = true;
    p.inside = true;
    p.active = true;
    applyImpulse(pos.x, pos.y, 0.7);
    startLoop();
  };

  const handlePointerMove = (e: ReactPointerEvent) => {
    const pos = updatePointer(e);
    if (!pos) return;
    const p = pointerRef.current;
    p.x = pos.x;
    p.y = pos.y;
    p.inside = true;
    p.active = true;
    if (p.hasLast) {
      const moved = Math.hypot(pos.x - p.lastX, pos.y - p.lastY);
      if (moved > 2) {
        applyImpulse(pos.x, pos.y, 1);
        p.lastX = pos.x;
        p.lastY = pos.y;
      }
    } else {
      p.lastX = pos.x;
      p.lastY = pos.y;
      p.hasLast = true;
    }
    startLoop();
  };

  const handlePointerDown = (e: ReactPointerEvent) => {
    const pos = updatePointer(e);
    if (!pos) return;
    const p = pointerRef.current;
    p.x = pos.x;
    p.y = pos.y;
    p.lastX = pos.x;
    p.lastY = pos.y;
    p.hasLast = true;
    p.inside = true;
    p.active = true;
    applyImpulse(pos.x, pos.y, 1.4);
    startLoop();
  };

  const endPointer = (e: ReactPointerEvent) => {
    const p = pointerRef.current;
    if (e.type === "pointerleave") {
      p.inside = false;
      p.hasLast = false;
      if (e.pointerType !== "mouse") p.active = false;
    } else {
      // pointerup / pointercancel: touch & pen are no longer pressing,
      // the mouse is still hovering so keep pushing while inside.
      if (e.pointerType !== "mouse") {
        p.active = false;
        p.inside = false;
        p.hasLast = false;
      }
    }
    if (fxEnabled) startLoop();
  };

  return (
    <div
      ref={wrapRef}
      className="relative -m-[44px] shrink-0 p-[44px]"
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerLeave={endPointer}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
    >
      <a
        ref={anchorRef}
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="touch-none inline-flex items-center justify-center gap-[9px] rounded-full px-7 py-[13px] text-[15px] font-bold text-white shadow-[0_10px_30px_rgba(9,10,12,0.25)] transition-shadow hover:shadow-[0_12px_34px_rgba(9,10,12,0.32)] focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:ring-offset-2"
        style={{
          // With the canvas effect on, the canvas alone paints the pill and
          // this link stays transparent — so tiles pushed away reveal the
          // real page background behind the button, not a solid fill.
          // The gradient below is only the no-JS / reduced-motion fallback.
          backgroundImage: fxEnabled
            ? "none"
            : "linear-gradient(180deg, #2b2b30 0%, #161619 50%, #08080a 100%)",
        }}
      >
        <span
          aria-hidden={fxEnabled || undefined}
          className={`inline-flex items-center gap-[9px] transition-opacity duration-150 ${
            fxEnabled ? "opacity-0" : "opacity-100"
          }`}
        >
          <WindowsIcon size={16} />
          <span>{label}</span>
        </span>
        {fxEnabled ? <span className="sr-only">{label}</span> : null}
      </a>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{ opacity: fxEnabled ? 1 : 0 }}
      />
    </div>
  );
}
