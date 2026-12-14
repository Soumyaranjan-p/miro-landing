"use client";

import type { ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Folder,
  FolderOpen,
  GitBranch,
  Image as ImageIcon,
  Lock,
  Minus,
  Play,
  RotateCw,
  Search,
  Settings as SettingsIcon,
  Square,
  Star,
  X,
} from "lucide-react";

import type { SimAppId, SimWindow } from "./simwindows";

/* ── app glyphs (compact originals in the spirit of the Win11 icons) ──── */

export function AppIcon({ app, size = 20 }: { app: SimAppId; size?: number }) {
  if (app === "edge") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <defs>
          <linearGradient id="edge-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#37c6f4" />
            <stop offset=".55" stopColor="#0c88c7" />
            <stop offset="1" stopColor="#12b76a" />
          </linearGradient>
        </defs>
        <path
          fill="url(#edge-g)"
          d="M21.5 12.6c-.9 4.9-4.8 8.4-9.4 8.4-2.9 0-5.6-1.4-7.4-3.7-.5-.6-.1-1.5.7-1.6l6.2-.7c3-.3 5.4-2.6 6-5.5l.1-.5c.1-.7 1-1 1.5-.5 1.6 1.6 2.7 3.9 2.3 6.1Z"
        />
        <path
          fill="#0c88c7"
          d="M12.4 3.1c4.6-.4 8.6 3 9.5 7.4.2.9-.6 1.7-1.5 1.6l-8.2-.9c-2.9-.3-5.2-2.6-5.3-5.4 0-.7.5-1.3 1.2-1.5 1.3-.5 2.8-1 4.3-1.2Z"
          opacity=".85"
        />
      </svg>
    );
  }
  if (app === "code") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#0065a9" d="M4.2 7.4 2.6 8.6c-.8.6-.8 1.8 0 2.4l1.6 1.2c.5.4 1.2.3 1.6-.2l2-2.8-2-1.6c-.4-.4-1.1-.5-1.6-.2Z" />
        <path fill="#007acc" d="M10.6 3.4 7.9 6.1c-.4.4-.3 1 .1 1.4l4.6 4.5-4.6 4.5c-.4.4-.5 1-.1 1.4l2.7 2.7c.4.4 1.1.4 1.5-.1l7.6-7.1c.4-.4.4-1 0-1.4l-7.6-7.1c-.4-.5-1.1-.5-1.5 0Z" />
        <path fill="#1f9bd8" d="m19.7 7.4-2.1-1.6c-.5-.4-1.2-.3-1.6.2l-2.3 3.2 2.3 3.2c.4.5 1.1.6 1.6.2l2.1-1.6c.6-.5.6-1.3 0-1.8l-1.2-1-1.1 1 1.1 1-1-.8-1.4 1.2 2.1 1.6c.5.4 1.2.3 1.5-.2.4-.5.4-1.3 0-1.8Z" />
      </svg>
    );
  }
  if (app === "explorer") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#ffc83d" d="M3 5.5A1.5 1.5 0 0 1 4.5 4h5l2 2.5h8A1.5 1.5 0 0 1 21 8v10.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-13Z" />
        <path fill="#ffe08a" d="M3 8h18v1.6H3z" opacity=".7" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="#0c0c0c" stroke="#4d4d4d" />
      <path d="M6.5 8.5 9 11l-2.5 2.5M11 15.5h6" stroke="#f2f2f2" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function DesktopGlyph({ kind, size = 34 }: { kind: string; size?: number }) {
  if (kind === "pc") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="4" width="18" height="12" rx="1.5" fill="#2b7cd3" />
        <rect x="4.5" y="5.5" width="15" height="9" rx=".5" fill="#bfe3ff" />
        <path d="M9 19.5h6M12 16v3.5" stroke="#d7e9fa" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "recycle") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#cfe8ff" d="M6 21 4.4 8.5h15.2L18 21H6Z" />
        <path fill="#7ab8f5" d="M4 8.5h16l-.4-2H4.4l-.4 2Z" />
        <path d="M9.5 6.5h5l.8-2.3h-6.6l.8 2.3Z" fill="#cfe8ff" />
        <path d="M12 11v6M9.6 12.2l2.4 2.4 2.4-2.4" stroke="#2b7cd3" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity=".0" />
      </svg>
    );
  }
  if (kind === "folder") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#ffc83d" d="M3 5.5A1.5 1.5 0 0 1 4.5 4h5l2 2.5h8A1.5 1.5 0 0 1 21 8v10.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-13Z" />
      </svg>
    );
  }
  return null;
}

/* ── window frame ──────────────────────────────────────────────────────── */

interface FrameProps {
  win: SimWindow;
  active: boolean;
  onFocus: (id: string) => void;
  onClose: (id: string) => void;
  onMinimize: (id: string) => void;
  onToggleMaximize: (id: string) => void;
  children: ReactNode;
}

export function SimWindowFrame({
  win,
  active,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  children,
}: FrameProps) {
  return (
    <section
      aria-label={win.title}
      onPointerDown={() => onFocus(win.id)}
      className="win-tile absolute overflow-hidden bg-[#202020] text-white shadow-[0_18px_50px_rgba(0,0,0,0.5)] ring-1 ring-white/10"
      style={{
        left: win.x,
        top: win.y,
        width: win.w,
        height: win.h,
        zIndex: win.z,
        borderRadius: win.maximized ? 0 : 8,
        transition:
          "left 650ms cubic-bezier(0.22,1,0.36,1), top 650ms cubic-bezier(0.22,1,0.36,1), width 650ms cubic-bezier(0.22,1,0.36,1), height 650ms cubic-bezier(0.22,1,0.36,1)",
        fontFamily: '"Segoe UI Variable Text","Segoe UI",system-ui,sans-serif',
      }}
    >
      <div
        className="flex h-9 items-center gap-2 pl-3 pr-0 select-none"
        style={{ background: active ? "#2c2c2c" : "#262626" }}
      >
        <AppIcon app={win.app} size={16} />
        <span
          className="min-w-0 flex-1 truncate text-[12px]"
          style={{ color: active ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.62)" }}
        >
          {win.title}
        </span>
        <button
          type="button"
          aria-label={`Minimize ${win.title}`}
          className="grid h-9 w-[46px] place-items-center text-white/80 transition-colors hover:bg-white/10"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onMinimize(win.id)}
        >
          <Minus size={14} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          aria-label={`${win.maximized ? "Restore" : "Maximize"} ${win.title}`}
          className="grid h-9 w-[46px] place-items-center text-white/80 transition-colors hover:bg-white/10"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onToggleMaximize(win.id)}
        >
          <Square size={11} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          aria-label={`Close ${win.title}`}
          className="grid h-9 w-[46px] place-items-center text-white/80 transition-colors hover:bg-[#e81123] hover:text-white"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onClose(win.id)}
        >
          <X size={15} strokeWidth={1.5} />
        </button>
      </div>
      <div style={{ height: win.h - 36 }}>{children}</div>
    </section>
  );
}

/* ── app contents ──────────────────────────────────────────────────────── */

export function WindowContent({ win }: { win: SimWindow }) {
  switch (win.app) {
    case "edge":
      return <EdgeContent />;
    case "code":
      return <CodeContent />;
    case "explorer":
      return <ExplorerContent />;
    case "terminal":
      return <TerminalContent />;
  }
}

function EdgeContent() {
  return (
    <div className="flex h-full flex-col bg-[#f6f4ef] text-neutral-900">
      <div className="flex items-center gap-2 border-b border-neutral-200 bg-[#eceae4] px-3 py-2">
        <span className="flex items-center gap-2 rounded-t-md bg-white px-3 py-1.5 text-[11px] shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/pfp.png" alt="" width={14} height={14} className="rounded-[4px]" />
          Miro — A living notch for Windows
          <X size={11} className="text-neutral-400" />
        </span>
      </div>
      <div className="flex items-center gap-2 border-b border-neutral-200 bg-white px-3 py-2">
        <ArrowLeft size={15} className="text-neutral-500" />
        <ArrowRight size={15} className="text-neutral-300" />
        <RotateCw size={13} className="text-neutral-500" />
        <span className="mx-1 flex h-7 flex-1 items-center gap-2 rounded-full bg-neutral-100 px-3 text-[12px] text-neutral-600">
          <Lock size={11} className="text-neutral-400" />
          miro.app
          <Star size={12} className="ml-auto text-neutral-400" />
        </span>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-10 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/pfp.png" alt="" width={52} height={52} className="rounded-[14px] shadow-md" />
        <p className="text-[24px] font-semibold tracking-[-0.02em]">A living notch for Windows.</p>
        <p className="max-w-[360px] text-[12.5px] leading-relaxed text-neutral-500">
          Music, focus timer, tasks and AI usage in one notch at the top of your screen.
        </p>
        <span className="mt-1 inline-flex items-center rounded-full bg-neutral-900 px-4 py-2 text-[12px] font-medium text-white">
          Download for Windows
        </span>
      </div>
    </div>
  );
}

const CODE_LINES: Array<Array<[string, string]>> = [
  [["export ", "#c586c0"], ["function ", "#569cd6"], ["Notch", "#dcdcaa"], ["() {", "#d4d4d4"]],
  [["  ", "#d4d4d4"], ["const ", "#569cd6"], ["rising", "#9cdcfe"], [" = ", "#d4d4d4"], ["phase", "#9cdcfe"], [" !== ", "#d4d4d4"], ["\"sliver\"", "#ce9178"]],
  [["  ", "#d4d4d4"], ["return ", "#c586c0"], ["<IslandShell", "#4ec9b0"], [" rising", "#9cdcfe"], ["={rising} ", "#9cdcfe"], ["/>", "#4ec9b0"]],
  [["}", "#d4d4d4"]],
  [[" ", "#d4d4d4"]],
  [["// The notch rests as a sliver. Hover raises it, staged.", "#6a9955"]],
  [["// Leaving walks it back down — 300ms, then 800ms.", "#6a9955"]],
  [["export ", "#c586c0"], ["const ", "#569cd6"], ["TIMING", "#9cdcfe"], [" = { intent: ", "#d4d4d4"], ["120", "#b5cea8"], [", hide: ", "#d4d4d4"], ["800", "#b5cea8"], [" }", "#d4d4d4"]],
];

function CodeContent() {
  return (
    <div className="flex h-full bg-[#1e1e1e] text-[12px]">
      <div className="flex w-11 flex-col items-center gap-5 border-r border-white/10 bg-[#181818] py-4 text-white/55">
        <FolderOpen size={17} className="text-white" />
        <Search size={17} />
        <GitBranch size={17} />
        <Play size={16} />
        <SettingsIcon size={17} className="mt-auto" />
      </div>
      <div className="w-[168px] shrink-0 border-r border-white/10 bg-[#1e1e1e] px-2.5 py-3">
        <p className="px-1 text-[10px] font-semibold tracking-[0.08em] text-white/50">MIRO</p>
        <div className="mt-2 space-y-1 text-white/75">
          <p className="flex items-center gap-1.5 px-1"><Folder size={13} className="text-[#dcb15a]" /> src</p>
          <p className="flex items-center gap-1.5 px-1 pl-5"><Folder size={13} className="text-[#dcb15a]" /> notch</p>
          <p className="rounded bg-white/10 px-1 pl-9 py-0.5 text-white">Island.tsx</p>
          <p className="px-1 pl-9">Notch.tsx</p>
          <p className="px-1 pl-5">pages.ts</p>
          <p className="flex items-center gap-1.5 px-1 pl-5"><Folder size={13} className="text-[#dcb15a]" /> motion</p>
          <p className="px-1 pl-9">spring.ts</p>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 border-b border-white/10 bg-[#252526] px-3 py-1.5">
          <span className="rounded bg-[#1e1e1e] px-2.5 py-1 text-[11px] text-white/85">Island.tsx</span>
          <span className="px-2 py-1 text-[11px] text-white/45">Notch.tsx</span>
        </div>
        <pre className="overflow-hidden p-4 font-mono text-[11.5px] leading-[1.6]">
          {CODE_LINES.map((line, i) => (
            <div key={i} className="flex">
              <span className="w-7 shrink-0 select-none pr-3 text-right text-white/25">{i + 1}</span>
              <span>
                {line.map(([text, color], j) => (
                  <span key={j} style={{ color }}>{text}</span>
                ))}
              </span>
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}

function ExplorerContent() {
  const places = ["Home", "Desktop", "Downloads", "Documents", "Pictures", "Music"];
  const folders = ["Projects", "Portfolio", "Screenshots", "Notes"];
  const files = ["brief.pdf", "coastline.jpg", "miro-notes.txt", "budget.xlsx"];
  return (
    <div className="flex h-full bg-[#2b2b2b] text-[12px]">
      <div className="w-[152px] shrink-0 border-r border-white/10 px-2 py-3">
        {places.map((place) => (
          <p
            key={place}
            className={`flex items-center gap-2 rounded px-2 py-1.5 ${
              place === "Documents" ? "bg-white/12 text-white" : "text-white/65"
            }`}
          >
            <Folder size={14} className={place === "Documents" ? "text-[#dcb15a]" : "text-white/45"} />
            {place}
          </p>
        ))}
      </div>
      <div className="min-w-0 flex-1 p-3">
        <div className="mb-3 flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded bg-white/8 px-2.5 py-1.5 text-white/80">
            <ArrowLeft size={13} /> Documents
          </span>
          <span className="ml-auto flex items-center gap-1.5 rounded-full bg-white/8 px-3 py-1.5 text-white/45">
            <Search size={12} /> Search Documents
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {folders.map((name) => (
            <div key={name} className="flex flex-col items-center gap-1.5 rounded-md px-2 py-3 hover:bg-white/6">
              <Folder size={36} className="fill-[#e8b93e] text-[#e8b93e]" strokeWidth={1} />
              <span className="text-[11px] text-white/80">{name}</span>
            </div>
          ))}
          {files.map((name) => (
            <div key={name} className="flex flex-col items-center gap-1.5 rounded-md px-2 py-3 hover:bg-white/6">
              {name.endsWith(".jpg") ? (
                <ImageIcon size={32} className="text-[#7ab8f5]" strokeWidth={1.2} />
              ) : (
                <FileText size={32} className="text-white/70" strokeWidth={1.2} />
              )}
              <span className="max-w-full truncate text-[11px] text-white/80">{name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TerminalContent() {
  return (
    <div className="h-full overflow-hidden bg-[#0c0c0c] p-3.5 font-mono text-[12px] leading-[1.65]">
      <p className="text-white/45">Microsoft Windows [Version 10.0.26100.4484]</p>
      <p className="text-white/45">(c) Microsoft Corporation. All rights reserved.</p>
      <p>&nbsp;</p>
      <p>
        <span className="text-white/90">PS C:\Users\demo&gt;</span>{" "}
        <span className="text-[#e9c46a]">npm run dev</span>
      </p>
      <p className="text-white/65">
        <span className="text-[#4cc2ff]">VITE</span> v8.3.8 ready in 412 ms
      </p>
      <p className="text-white/65">
        <span className="text-[#4cc2ff]">➜</span> Local:{" "}
        <span className="text-[#4cc2ff] underline underline-offset-2">http://localhost:1420/</span>
      </p>
      <p>&nbsp;</p>
      <p>
        <span className="text-white/90">PS C:\Users\demo&gt;</span> miro{" "}
        <span className="win-blink inline-block h-[13px] w-[7px] translate-y-[2px] bg-white/85" />
      </p>
    </div>
  );
}
