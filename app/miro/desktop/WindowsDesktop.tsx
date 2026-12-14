"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  Bell,
  Bluetooth,
  ChevronUp,
  Layers,
  Moon,
  Plane,
  Power,
  Search,
  Sun,
  SunDim,
  Volume1,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  type LucideIcon,
} from "lucide-react";

import { useModel } from "../app/model";
import Notch from "../notch/Notch";
import { STAGE_H, STAGE_W, type SimAppId, type SimWindow } from "./simwindows";
import { AppIcon, DesktopGlyph, SimWindowFrame, WindowContent } from "./WindowFrames";
import "./desktop.css";

const FONT =
  '"Segoe UI Variable Text","Segoe UI",-apple-system,BlinkMacSystemFont,system-ui,sans-serif';

function StartLogo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="8.6" height="8.6" fill="#00adef" />
      <rect x="12.4" y="3" width="8.6" height="8.6" fill="#00adef" opacity=".85" />
      <rect x="3" y="12.4" width="8.6" height="8.6" fill="#0078d4" opacity=".9" />
      <rect x="12.4" y="12.4" width="8.6" height="8.6" fill="#0078d4" opacity=".7" />
    </svg>
  );
}

const DESKTOP_ICONS: Array<{ kind: string; label: string; app?: SimAppId }> = [
  { kind: "pc", label: "This PC", app: "explorer" },
  { kind: "recycle", label: "Recycle Bin", app: "explorer" },
  { kind: "edge", label: "Microsoft Edge", app: "edge" },
  { kind: "code", label: "Visual Studio Code", app: "code" },
  { kind: "folder", label: "Projects", app: "explorer" },
];

type Panel = "start" | "qs" | "taskview" | null;

export default function WindowsDesktop() {
  const model = useModel();
  const {
    simWindows,
    activeWindowId,
    focusSimWindow,
    openSimWindow,
    closeSimWindow,
    minimizeSimWindow,
    toggleMaximizeSimWindow,
    collapseNotch,
    expandNotch,
    snapshot,
    power,
    bluetooth,
    wifi,
    airplaneMode,
    toggleWifi,
    toggleBluetooth,
    toggleAirplane,
    setVolume,
  } = model;

  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [panel, setPanel] = useState<Panel>(null);
  const [bright, setBright] = useState(100);
  const [night, setNight] = useState(false);
  const [selectedIcon, setSelectedIcon] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [clockNow, setClockNow] = useState(() => new Date());

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const width = el.clientWidth;
      if (width > 10) setScale(width / STAGE_W);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPanel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const focusWin = (id: string) => {
    focusSimWindow(id);
    setPanel(null);
  };

  const toggleApp = (win: SimWindow) => {
    setPanel(null);
    if (win.closed || win.minimized) {
      openSimWindow(win.id);
      return;
    }
    if (activeWindowId === win.id) {
      minimizeSimWindow(win.id);
      return;
    }
    focusSimWindow(win.id);
  };

  const byApp = (app: SimAppId) => simWindows.find((win) => win.app === app);

  const timeLabel = clockNow.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const dateLabel = `${String(clockNow.getDate()).padStart(2, "0")}/${String(
    clockNow.getMonth() + 1,
  ).padStart(2, "0")}/${clockNow.getFullYear()}`;

  const volumeLevel = snapshot.volume.muted ? 0 : snapshot.volume.volume;
  const VolumeGlyph = snapshot.volume.muted || volumeLevel === 0
    ? VolumeX
    : volumeLevel <= 33
      ? Volume1
      : Volume2;
  const batteryPercent = power?.batteryPercent ?? null;
  const BatteryGlyph = power?.charging
    ? BatteryCharging
    : batteryPercent === null || batteryPercent > 66
      ? BatteryFull
      : batteryPercent >= 33
        ? BatteryMedium
        : BatteryLow;
  const btConnected = bluetooth?.devices.find((device) => device.connected) ?? null;
  const wifiOn = !!wifi?.connected;

  const pinned: Array<{ name: string; app?: SimAppId; action: () => void; glyph: ReactNode }> = [
    { name: "Microsoft Edge", app: "edge", action: () => byApp("edge") && focusWin("edge"), glyph: <AppIcon app="edge" size={30} /> },
    { name: "File Explorer", app: "explorer", action: () => focusWin("explorer"), glyph: <AppIcon app="explorer" size={30} /> },
    { name: "Visual Studio Code", app: "code", action: () => focusWin("code"), glyph: <AppIcon app="code" size={30} /> },
    { name: "Windows Terminal", app: "terminal", action: () => focusWin("terminal"), glyph: <AppIcon app="terminal" size={30} /> },
    {
      name: "Miro",
      action: () => {
        setPanel(null);
        expandNotch("focus");
      },
      glyph: (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/pfp.png" alt="" width={30} height={30} className="rounded-[8px]" />
      ),
    },
    {
      name: "Miro Settings",
      action: () => {
        setPanel(null);
        expandNotch("settings");
      },
      glyph: <span className="grid h-[30px] w-[30px] place-items-center rounded-[8px] bg-white/10 text-white/85"><GearGlyph /></span>,
    },
  ];
  const pinnedShown = pinned.filter((item) =>
    item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div
      ref={wrapRef}
      className="relative w-full overflow-hidden rounded-[16px] shadow-[0_30px_80px_rgba(9,10,12,0.28)] ring-1 ring-black/25 select-none"
      style={{ aspectRatio: `${STAGE_W}/${STAGE_H}`, fontFamily: FONT }}
      aria-label="Interactive Windows 11 desktop with Miro. Simulated system data."
    >
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{
          width: STAGE_W,
          height: STAGE_H,
          transform: `scale(${scale})`,
          filter: `brightness(${bright / 100})`,
        }}
        onPointerDownCapture={(event) => {
          if (panel && !(event.target as HTMLElement).closest("[data-flyout]")) {
            setPanel(null);
          }
        }}
      >
        {/* ── wallpaper ── */}
        <div
          className="absolute inset-0"
          onPointerDown={() => {
            setSelectedIcon(null);
            collapseNotch();
          }}
          style={{
            background:
              "radial-gradient(1100px 750px at 80% 94%, rgba(43,108,196,.5) 0%, rgba(43,108,196,0) 55%), radial-gradient(850px 650px at 12% 8%, rgba(28,78,160,.45) 0%, rgba(28,78,160,0) 60%), linear-gradient(155deg,#0e3270 0%, #081c44 52%, #040c26 100%)",
          }}
          aria-hidden="true"
        >
          <div
            className="pointer-events-none absolute -right-[70px] -bottom-[70px] h-[400px] w-[580px] rounded-[50%] opacity-60 blur-[64px]"
            style={{
              transform: "rotate(-24deg)",
              background:
                "radial-gradient(circle at 35% 40%, rgba(110,190,255,.95), rgba(29,95,196,.4) 55%, transparent 75%)",
            }}
          />
          <div
            className="pointer-events-none absolute right-[180px] bottom-[60px] h-[240px] w-[340px] rounded-[50%] opacity-50 blur-[56px]"
            style={{
              transform: "rotate(18deg)",
              background:
                "radial-gradient(circle at 50% 45%, rgba(64,160,255,.9), transparent 72%)",
            }}
          />
          <div
            className="pointer-events-none absolute -left-[120px] -top-[90px] h-[300px] w-[420px] rounded-[50%] opacity-35 blur-[70px]"
            style={{
              background:
                "radial-gradient(circle at 50% 50%, rgba(70,140,230,.8), transparent 72%)",
            }}
          />
          <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_220px_rgba(0,0,0,0.55)]" />
        </div>

        {/* ── desktop icons ── */}
        <div className="absolute left-3 top-3 flex w-[96px] flex-col gap-1">
          {DESKTOP_ICONS.map((icon) => (
            <button
              key={icon.label}
              type="button"
              className={`flex flex-col items-center gap-1.5 rounded-md px-1 py-2 transition-colors ${
                selectedIcon === icon.label
                  ? "bg-white/15 ring-1 ring-white/35"
                  : "hover:bg-white/10"
              }`}
              onClick={() => setSelectedIcon(icon.label)}
              onDoubleClick={() => {
                if (icon.kind === "edge") focusWin("edge");
                else if (icon.kind === "code") focusWin("code");
                else focusWin("explorer");
              }}
            >
              {icon.kind === "edge" || icon.kind === "code" ? (
                <AppIcon app={icon.kind} size={34} />
              ) : (
                <DesktopGlyph kind={icon.kind} size={34} />
              )}
              <span
                className="text-center text-[11px] leading-tight text-white"
                style={{ textShadow: "0 1px 5px rgba(0,0,0,.85)" }}
              >
                {icon.label}
              </span>
            </button>
          ))}
        </div>

        {/* ── simulated windows ── */}
        {simWindows
          .filter((win) => !win.closed && !win.minimized)
          .map((win) => (
            <SimWindowFrame
              key={win.id}
              win={win}
              active={activeWindowId === win.id}
              onFocus={focusWin}
              onClose={closeSimWindow}
              onMinimize={minimizeSimWindow}
              onToggleMaximize={toggleMaximizeSimWindow}
            >
              <WindowContent win={win} />
            </SimWindowFrame>
          ))}

        {/* ── Miro notch, top-center of the primary display ── */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex h-[480px] justify-center">
          <Notch />
        </div>

        {/* ── task view overview ── */}
        {panel === "taskview" && (
          <div
            data-flyout
            className="win-pop absolute inset-x-[190px] top-[72px] bottom-[76px] z-50 rounded-[12px] border border-white/12 bg-[#1b1b1b]/85 p-5 shadow-2xl backdrop-blur-xl"
            role="dialog"
            aria-label="Task view — simulated open windows"
          >
            <p className="text-[13px] font-medium text-white/90">Task view</p>
            <p className="mt-0.5 text-[11px] text-white/45">Simulated open windows — pick one to bring it forward.</p>
            <div className="mt-4 grid grid-cols-2 gap-4">
              {simWindows
                .filter((win) => !win.closed)
                .map((win) => (
                  <button
                    key={win.id}
                    type="button"
                    className="flex h-[150px] flex-col rounded-[8px] border border-white/10 bg-white/6 p-3 text-left transition-colors hover:bg-white/10"
                    onClick={() => focusWin(win.id)}
                  >
                    <span className="flex items-center gap-2 text-[12px] text-white/85">
                      <AppIcon app={win.app} size={16} />
                      <span className="truncate">{win.title}</span>
                      {win.minimized && (
                        <span className="ml-auto text-[10px] text-white/40">Minimized</span>
                      )}
                    </span>
                    <span className="mt-3 space-y-1.5 opacity-45">
                      <span className="block h-2 w-3/4 rounded bg-white/25" />
                      <span className="block h-2 w-1/2 rounded bg-white/25" />
                      <span className="block h-2 w-2/3 rounded bg-white/25" />
                    </span>
                  </button>
                ))}
            </div>
          </div>
        )}

        {/* ── Start flyout ── */}
        {panel === "start" && (
          <div
            data-flyout
            className="win-pop absolute bottom-[60px] left-[calc(50%-280px)] z-50 w-[560px] rounded-[10px] border border-white/10 bg-[#242424]/95 shadow-2xl backdrop-blur-xl"
            role="dialog"
            aria-label="Start menu (simulated)"
          >
            <div className="p-6 pb-4">
              <label className="flex h-9 items-center gap-2 rounded-full bg-white/8 px-3.5 text-white/60 ring-1 ring-white/10 focus-within:ring-[#4cc2ff]">
                <Search size={15} />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Type here to search"
                  aria-label="Search pinned apps (simulated)"
                  className="w-full bg-transparent text-[13px] text-white placeholder:text-white/40 focus:outline-none"
                />
              </label>
              <p className="mt-5 text-[12px] font-semibold text-white/85">Pinned</p>
              <div className="mt-2 grid grid-cols-6 gap-1">
                {pinnedShown.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    className="flex flex-col items-center gap-1.5 rounded-md px-1 py-3 transition-colors hover:bg-white/10"
                    onClick={item.action}
                  >
                    {item.glyph}
                    <span className="w-full truncate text-center text-[11px] text-white/80">
                      {item.name}
                    </span>
                  </button>
                ))}
                {pinnedShown.length === 0 && (
                  <p className="col-span-6 py-4 text-center text-[12px] text-white/40">
                    No apps match “{query}”.
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between rounded-b-[10px] border-t border-white/10 bg-white/5 px-6 py-3">
              <span className="flex items-center gap-2.5 text-[12px] text-white/85">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/pfp.png" alt="" width={26} height={26} className="rounded-full" />
                Demo User
              </span>
              <span className="flex items-center gap-2 text-[10px] text-white/40">
                Simulated device
                <Power size={16} className="text-white/70" aria-label="Power (simulated)" />
              </span>
            </div>
          </div>
        )}

        {/* ── Quick Settings flyout ── */}
        {panel === "qs" && (
          <div
            data-flyout
            className="win-pop absolute bottom-[60px] right-3 z-50 w-[372px] rounded-[10px] border border-white/10 bg-[#242424]/95 p-4 shadow-2xl backdrop-blur-xl"
            role="dialog"
            aria-label="Quick settings (simulated)"
          >
            <div className="grid grid-cols-2 gap-3">
              <QsTile
                icon={wifiOn ? Wifi : WifiOff}
                title="Wi-Fi"
                sub={wifiOn ? (wifi?.ssid ?? "Connected") : airplaneMode ? "Airplane mode on" : "Not connected"}
                on={wifiOn}
                onClick={toggleWifi}
                label="Toggle Wi-Fi (simulated)"
              />
              <QsTile
                icon={Bluetooth}
                title="Bluetooth"
                sub={btConnected ? btConnected.name : "Not connected"}
                on={!!btConnected}
                onClick={toggleBluetooth}
                label="Toggle Bluetooth (simulated)"
              />
              <QsTile
                icon={Plane}
                title="Airplane mode"
                sub={airplaneMode ? "On" : "Off"}
                on={airplaneMode}
                onClick={toggleAirplane}
                label="Toggle airplane mode (simulated)"
              />
              <QsTile
                icon={Moon}
                title="Night light"
                sub={night ? "On" : "Off"}
                on={night}
                onClick={() => setNight((value) => !value)}
                label="Toggle night light (simulated display warmth)"
              />
            </div>
            <div className="mt-4 space-y-3.5">
              <div className="flex items-center gap-3">
                <SunDim size={17} className="shrink-0 text-white/75" />
                <input
                  type="range"
                  min={35}
                  max={100}
                  value={bright}
                  onChange={(event) => setBright(Number(event.target.value))}
                  className="win-slider"
                  style={{ "--fill": `${((bright - 35) / 65) * 100}%` } as CSSProperties}
                  aria-label="Brightness (simulated)"
                />
              </div>
              <div className="flex items-center gap-3">
                <VolumeGlyph size={17} className="shrink-0 text-white/75" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={volumeLevel}
                  onChange={(event) => setVolume(Number(event.target.value))}
                  className="win-slider"
                  style={{ "--fill": `${volumeLevel}%` } as CSSProperties}
                  aria-label="Volume (simulated — drives Miro's volume HUD)"
                />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-[10px] text-white/45">
              <span>Simulated system — not your device</span>
              <span>
                Battery {batteryPercent ?? "—"}%{power?.charging ? " · Charging" : ""}
              </span>
            </div>
          </div>
        )}

        {/* ── taskbar ── */}
        <div
          data-flyout
          className="absolute inset-x-0 bottom-0 z-50 flex h-12 items-center border-t border-white/10 bg-[#202020]/80 backdrop-blur-xl"
        >
          <div className="flex w-[220px] items-center gap-2 pl-4" aria-hidden="true">
            <Sun size={20} className="text-[#ffb84d]" />
            <span className="leading-tight">
              <span className="block text-[12px] font-medium text-white">24°C</span>
              <span className="block text-[10px] text-white/60">Sunny · Simulated weather</span>
            </span>
          </div>

          <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-1">
            <TaskbarButton
              label="Start (simulated)"
              active={panel === "start"}
              onClick={() => setPanel(panel === "start" ? null : "start")}
            >
              <StartLogo />
            </TaskbarButton>
            <TaskbarButton
              label="Search (simulated)"
              active={panel === "start"}
              onClick={() => setPanel(panel === "start" ? null : "start")}
            >
              <Search size={19} className="text-white/90" />
            </TaskbarButton>
            <TaskbarButton
              label="Task view (simulated windows)"
              active={panel === "taskview"}
              onClick={() => setPanel(panel === "taskview" ? null : "taskview")}
            >
              <Layers size={18} className="text-white/90" />
            </TaskbarButton>
            {simWindows.map((win) => {
              const open = !win.closed;
              const active = open && !win.minimized && activeWindowId === win.id;
              return (
                <TaskbarButton
                  key={win.id}
                  label={`${win.title}${open ? "" : " (closed — click to reopen)"}`}
                  active={active}
                  indicator={open ? (active ? "full" : "dim") : undefined}
                  onClick={() => toggleApp(win)}
                >
                  <AppIcon app={win.app} size={22} />
                </TaskbarButton>
              );
            })}
          </div>

          <div className="ml-auto flex items-center gap-0.5 pr-2">
            <button
              type="button"
              className={`flex items-center gap-1.5 rounded-md px-2 py-1.5 transition-colors hover:bg-white/10 ${
                panel === "qs" ? "bg-white/12" : ""
              }`}
              aria-label="Quick settings — Wi-Fi, Bluetooth, volume (simulated)"
              aria-expanded={panel === "qs"}
              onClick={() => setPanel(panel === "qs" ? null : "qs")}
            >
              <ChevronUp size={13} className="text-white/70" />
              {wifiOn ? (
                <Wifi size={16} className="text-white" />
              ) : (
                <WifiOff size={16} className="text-white/60" />
              )}
              <VolumeGlyph size={16} className="text-white" />
              <BatteryGlyph size={17} className="text-white" />
            </button>
            <span className="px-1.5 text-right leading-tight" aria-label={`Simulated clock ${timeLabel}`}>
              <span className="block text-[11px] text-white">{timeLabel}</span>
              <span className="block text-[11px] text-white/85">{dateLabel}</span>
            </span>
            <span className="relative grid h-10 w-9 place-items-center text-white/85" aria-hidden="true">
              <Bell size={16} />
              <span className="absolute right-1.5 top-2 h-1.5 w-1.5 rounded-full bg-[#ff8a80]" />
            </span>
          </div>
        </div>

        {/* night-light warmth over the whole simulated display */}
        {night && (
          <div className="pointer-events-none absolute inset-0 z-[70] bg-[#ff9a3c] opacity-20 mix-blend-overlay" aria-hidden="true" />
        )}
      </div>
    </div>
  );
}

function GearGlyph() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.01a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55h.01a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.01a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1Z" />
    </svg>
  );
}

function TaskbarButton({
  label,
  active,
  indicator,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  indicator?: "full" | "dim";
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`relative grid h-10 w-10 place-items-center rounded-md transition-all hover:bg-white/10 active:scale-95 ${
        active ? "bg-white/12" : ""
      }`}
    >
      {children}
      {indicator && (
        <span
          className={`absolute bottom-[3px] left-1/2 h-[3px] -translate-x-1/2 rounded-full ${
            indicator === "full" ? "w-[18px] bg-white" : "w-[6px] bg-white/60"
          }`}
        />
      )}
    </button>
  );
}

function QsTile({
  icon: Icon,
  title,
  sub,
  on,
  onClick,
  label,
}: {
  icon: LucideIcon;
  title: string;
  sub: string;
  on: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-[6px] p-3 text-left transition-colors ${
        on
          ? "bg-[#0067c0] text-white hover:bg-[#0a74d1]"
          : "bg-white/8 text-white/85 hover:bg-white/12"
      }`}
    >
      <Icon size={18} />
      <span className="mt-2 block text-[13px] font-medium leading-tight">{title}</span>
      <span className="mt-0.5 block truncate text-[11px] opacity-75">{sub}</span>
    </button>
  );
}
