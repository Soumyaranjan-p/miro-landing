"use client";

import { useState, useEffect, useRef, type CSSProperties } from "react";

export default function Home() {
  const [notchState, setNotchState] = useState<"sliver" | "pill" | "island">("sliver");
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const hoverTimeoutRef = useRef<number | null>(null);
  const leaveTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    setIsReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setIsTouch("ontouchstart" in window);
  }, []);

  const handleMouseEnter = () => {
    if (isTouch || isReducedMotion) return;

    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    if (leaveTimeoutRef.current) clearTimeout(leaveTimeoutRef.current);

    // First stage: sliver to pill (120ms)
    hoverTimeoutRef.current = window.setTimeout(() => {
      setNotchState("pill");

      // Second stage: pill to island (another 120ms)
      hoverTimeoutRef.current = window.setTimeout(() => {
        setNotchState("island");
      }, 120);
    }, 120);
  };

  const handleMouseLeave = () => {
    if (isTouch || isReducedMotion) return;

    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);

    // First stage: island to pill (300ms)
    if (notchState === "island") {
      leaveTimeoutRef.current = window.setTimeout(() => {
        setNotchState("pill");

        // Second stage: pill to sliver (800ms grace period)
        leaveTimeoutRef.current = window.setTimeout(() => {
          setNotchState("sliver");
        }, 800);
      }, 300);
    } else if (notchState === "pill") {
      leaveTimeoutRef.current = window.setTimeout(() => {
        setNotchState("sliver");
      }, 800);
    }
  };

  const handleClick = () => {
    setNotchState("island");
  };

  const handleTouch = () => {
    if (!isTouch) return;
    // Cycle states on touch
    const states: Array<"sliver" | "pill" | "island"> = ["sliver", "pill", "island"];
    const currentIndex = states.indexOf(notchState);
    const nextIndex = (currentIndex + 1) % states.length;
    setNotchState(states[nextIndex]);
  };

  const handleStateClick = (state: "sliver" | "pill" | "island") => {
    setNotchState(state);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col">
      {/* Navigation */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-[1200px] mx-auto w-full" aria-label="Main">
        <a
          href="#top"
          className="focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 rounded-md"
          aria-label="Miro home"
        >
          <img src="/pfp.png" alt="Miro logo" className="w-8 h-8 rounded-md" width={32} height={32} />
        </a>
        <div className="flex items-center gap-6 sm:gap-8">
          <a
            href="#faq"
            className="text-[13px] font-[450] transition-colors hover:text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 rounded"
            style={{ color: "var(--text-secondary)" }}
          >
            FAQ
          </a>
          <a
            href="#features"
            className="text-[13px] font-[450] transition-colors hover:text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 rounded"
            style={{ color: "var(--text-secondary)" }}
          >
            Features
          </a>
          <a
            href="https://github.com/Soumyaranjan-p/Miro2/releases"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-[12px] font-[560] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2"
            style={{ background: "var(--accent)", color: "var(--text-on-light)" }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M3 3h8.4v8.4H3V3zm9.6 0H21v8.4h-8.4V3zM3 12.6h8.4V21H3v-8.4zm9.6 0H21V21h-8.4v-8.4z" />
            </svg>
            Download
          </a>
        </div>
      </nav>

      {/* Hero */}
      <section className="flex flex-col items-center px-6 py-12 max-w-[1200px] mx-auto w-full gap-12">
        <div className="w-full max-w-[800px] rounded-[22px] overflow-hidden min-h-[250px] flex flex-col" style={{ background: "rgba(255, 255, 255, 0.45)", border: "1px solid var(--hairline)" }}>
          <div className="px-3 py-3" style={{ borderBottom: "1px solid var(--hairline)" }}>
            <div className="flex gap-2">
              <span className="w-3 h-3 rounded-full bg-[#ff5f57]"></span>
              <span className="w-3 h-3 rounded-full bg-[#febc2e]"></span>
              <span className="w-3 h-3 rounded-full bg-[#28c840]"></span>
            </div>
          </div>
          <div className="flex-1 flex justify-center px-4 py-8 min-h-[200px] items-start">
            <div
              className={`transition-all duration-[120ms] ease-out flex items-center justify-center cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-4 rounded-lg ${notchState === "sliver" ? "w-[160px] h-[4px]" : notchState === "pill" ? "w-[160px] h-[38px]" : "w-[420px] h-[190px]"}`}
              style={{
                background: "var(--ink)",
                borderRadius: notchState === "sliver" ? "6px" : notchState === "pill" ? "15px" : "22px",
                border: notchState !== "sliver" ? "1px solid var(--hairline)" : "none",
                // The notch itself stays dark on the light page, so its
                // content keeps the original light-on-dark tokens.
                "--text-primary": "rgba(244, 242, 236, 0.96)",
                "--text-secondary": "rgba(244, 242, 236, 0.7)",
                "--text-tertiary": "rgba(244, 242, 236, 0.48)",
                "--surface-raised": "rgba(244, 242, 236, 0.06)",
                "--hairline": "rgba(244, 242, 236, 0.12)",
              } as CSSProperties}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              onClick={handleClick}
              onTouchStart={handleTouch}
              role="button"
              tabIndex={0}
              aria-label="Notch demo"
            >
              {notchState === "sliver" && (
                <div className="w-full h-full rounded-[6px]" style={{ background: "var(--ink)" }}></div>
              )}

              {notchState === "pill" && (
                <div className="flex items-center gap-2 w-full justify-around">
                  <div style={{ color: "var(--text-secondary)" }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <rect x="2" y="7" width="18" height="10" rx="2" />
                      <path d="M22 10v4" />
                    </svg>
                  </div>
                  <div className="text-[10px] font-[560] tabular-nums" style={{ color: "var(--text-primary)" }}>12:00</div>
                  <div className="flex gap-[2px] items-center">
                    <span className="w-[2px] rounded-sm" style={{ background: "var(--accent)", height: "8px", animation: "audio 0.5s ease-in-out infinite alternate" }}></span>
                    <span className="w-[2px] rounded-sm" style={{ background: "var(--accent)", height: "12px", animation: "audio 0.5s ease-in-out infinite alternate", animationDelay: "0.1s" }}></span>
                    <span className="w-[2px] rounded-sm" style={{ background: "var(--accent)", height: "6px", animation: "audio 0.5s ease-in-out infinite alternate", animationDelay: "0.2s" }}></span>
                    <span className="w-[2px] rounded-sm" style={{ background: "var(--accent)", height: "10px", animation: "audio 0.5s ease-in-out infinite alternate", animationDelay: "0.3s" }}></span>
                  </div>
                </div>
              )}

              {notchState === "island" && (
                <div className="flex flex-col w-full">
                  <div className="px-3 py-3" style={{ borderBottom: "1px solid var(--hairline)" }}>
                    <div className="flex gap-2">
                      <span className="text-[10px] font-[560] px-2 py-1 rounded-md cursor-pointer transition-colors" style={{ color: "var(--text-primary)", background: "var(--surface-raised)" }}>Focus</span>
                      <span className="text-[10px] font-[560] px-2 py-1 rounded-md cursor-pointer transition-colors" style={{ color: "var(--text-tertiary)" }}>Music</span>
                      <span className="text-[10px] font-[560] px-2 py-1 rounded-md cursor-pointer transition-colors" style={{ color: "var(--text-tertiary)" }}>Widgets</span>
                    </div>
                  </div>
                  <div className="flex-1 flex flex-col items-center justify-center px-6 py-6">
                    <div className="text-[40px] font-[300] tabular-nums" style={{ color: "var(--text-primary)", letterSpacing: "-0.03em", marginBottom: "16px" }}>25:00</div>
                    <div className="flex gap-2">
                      <button className="text-[10px] font-[560] px-4 py-2 rounded-md cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2" style={{ color: "var(--text-primary)", background: "var(--surface-raised)" }}>Start</button>
                      <button className="text-[10px] font-[560] px-4 py-2 rounded-md cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2" style={{ color: "var(--text-primary)", background: "var(--surface-raised)" }}>End</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="text-center max-w-[600px]">
          <h1 className="text-[clamp(28px,5vw,48px)] font-semibold mb-4" style={{ color: "var(--text-primary)", letterSpacing: "-0.02em", lineHeight: "1.1" }}>
            A living notch for Windows.
          </h1>
          <p className="text-[12px] mb-6 leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Music, focus timer, tasks, and AI usage in one notch at the top of your screen.
          </p>
          <div className="flex gap-3 justify-center mb-4 flex-wrap">
            <a
              href="https://github.com/Soumyaranjan-p/Miro2/releases"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-6 py-3 rounded-md text-[12px] font-[450] transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2"
              style={{ background: "var(--accent)", color: "var(--text-on-light)" }}
            >
              Download for Windows
            </a>
            <a
              href="https://github.com/Soumyaranjan-p/Miro2/blob/main/README.md"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-6 py-3 rounded-md text-[12px] font-[450] transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2"
              style={{ background: "var(--surface-raised)", color: "var(--text-primary)", border: "1px solid var(--hairline)" }}
            >
              Read the docs
            </a>
          </div>
          <p className="text-[10px]" style={{ color: "var(--text-tertiary)" }}>
            Windows 10 and 11. No account.
          </p>
        </div>

        {!isTouch && !isReducedMotion && (
          <p className="text-[10px]" style={{ color: "var(--text-tertiary)" }}>
            Hover the notch
          </p>
        )}

        {isReducedMotion && (
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => handleStateClick("sliver")}
              className={`text-[10px] font-[560] px-3 py-2 rounded-md cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 ${notchState === "sliver" ? "border" : ""}`}
              style={{ color: notchState === "sliver" ? "var(--text-primary)" : "var(--text-tertiary)", background: "var(--surface-raised)", borderColor: notchState === "sliver" ? "var(--hairline)" : "none" }}
            >
              Sliver
            </button>
            <button
              onClick={() => handleStateClick("pill")}
              className={`text-[10px] font-[560] px-3 py-2 rounded-md cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 ${notchState === "pill" ? "border" : ""}`}
              style={{ color: notchState === "pill" ? "var(--text-primary)" : "var(--text-tertiary)", background: "var(--surface-raised)", borderColor: notchState === "pill" ? "var(--hairline)" : "none" }}
            >
              Pill
            </button>
            <button
              onClick={() => handleStateClick("island")}
              className={`text-[10px] font-[560] px-3 py-2 rounded-md cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 ${notchState === "island" ? "border" : ""}`}
              style={{ color: notchState === "island" ? "var(--text-primary)" : "var(--text-tertiary)", background: "var(--surface-raised)", borderColor: notchState === "island" ? "var(--hairline)" : "none" }}
            >
              Island
            </button>
          </div>
        )}
      </section>

      {/* Why Section */}
      <section className="px-6 py-16 max-w-[800px] mx-auto w-full" style={{ borderTop: "1px solid var(--hairline)" }}>
        <h2 className="text-[clamp(20px,3vw,28px)] font-semibold mb-3" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>
          Why Miro
        </h2>
        <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          Your music, timer, and tasks sit in different windows. Miro puts them in one place.
        </p>
      </section>

      {/* Pages Section */}
      <section id="features" className="px-6 py-16 max-w-[800px] mx-auto w-full" style={{ borderTop: "1px solid var(--hairline)" }}>
        <h2 className="text-[clamp(20px,3vw,28px)] font-semibold mb-3" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>
          Pages
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
          <div className="rounded-[10px] px-4 py-4" style={{ background: "var(--surface-raised)", border: "1px solid var(--hairline)" }}>
            <h3 className="text-[15px] font-semibold mb-2" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>Now Playing</h3>
            <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>System media with artwork, transport controls, synced lyrics from LRCLIB, and a scrubber.</p>
          </div>
          <div className="rounded-[10px] px-4 py-4" style={{ background: "var(--surface-raised)", border: "1px solid var(--hairline)" }}>
            <h3 className="text-[15px] font-semibold mb-2" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>Widgets</h3>
            <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>Focus timer state, water progress, next task, and a month calendar at a glance.</p>
          </div>
          <div className="rounded-[10px] px-4 py-4" style={{ background: "var(--surface-raised)", border: "1px solid var(--hairline)" }}>
            <h3 className="text-[15px] font-semibold mb-2" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>AI Usage</h3>
            <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>Local token usage for Claude Code, Codex, Devin, opencode, and Zcode as fuel gauges.</p>
          </div>
          <div className="rounded-[10px] px-4 py-4" style={{ background: "var(--surface-raised)", border: "1px solid var(--hairline)" }}>
            <h3 className="text-[15px] font-semibold mb-2" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>Focus</h3>
            <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>Pomodoro-style timer with presets, auto-breaks, and completion notifications.</p>
          </div>
          <div className="rounded-[10px] px-4 py-4" style={{ background: "var(--surface-raised)", border: "1px solid var(--hairline)" }}>
            <h3 className="text-[15px] font-semibold mb-2" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>Water</h3>
            <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>Set a daily goal, tap glasses to pour, and track your intake through the day.</p>
          </div>
          <div className="rounded-[10px] px-4 py-4" style={{ background: "var(--surface-raised)", border: "1px solid var(--hairline)" }}>
            <h3 className="text-[15px] font-semibold mb-2" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>Layouts</h3>
            <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>Arrange open windows with eight tiling layouts and restore original positions.</p>
          </div>
          <div className="rounded-[10px] px-4 py-4" style={{ background: "var(--surface-raised)", border: "1px solid var(--hairline)" }}>
            <h3 className="text-[15px] font-semibold mb-2" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>To-do</h3>
            <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>One-line tasks with add, complete, delete, and rename in place.</p>
          </div>
          <div className="rounded-[10px] px-4 py-4" style={{ background: "var(--surface-raised)", border: "1px solid var(--hairline)" }}>
            <h3 className="text-[15px] font-semibold mb-2" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>Settings</h3>
            <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>Hide-in-fullscreen, auto-hide speed, and which AI-usage providers appear.</p>
          </div>
        </div>
      </section>

      {/* Behavior Section */}
      <section className="px-6 py-16 max-w-[800px] mx-auto w-full" style={{ borderTop: "1px solid var(--hairline)" }}>
        <h2 className="text-[clamp(20px,3vw,28px)] font-semibold mb-3" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>
          Behavior
        </h2>
        <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          The notch hides in fullscreen, stays open while you type, and shows short charger and Bluetooth cards. Press Ctrl+Alt+Shift+N to hide or restore it.
        </p>
      </section>

      {/* Privacy Section */}
      <section className="px-6 py-16 max-w-[800px] mx-auto w-full" style={{ borderTop: "1px solid var(--hairline)" }}>
        <h2 className="text-[clamp(20px,3vw,28px)] font-semibold mb-3" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>
          Privacy
        </h2>
        <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          No account, no cloud, no tracking. Your data stays on your PC. Lyrics come from LRCLIB over the network.
        </p>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="px-6 py-16 max-w-[800px] mx-auto w-full" style={{ borderTop: "1px solid var(--hairline)" }}>
        <h2 className="text-[clamp(20px,3vw,28px)] font-semibold mb-3" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>
          FAQ
        </h2>
        <div className="mt-6 flex flex-col gap-6">
          <div>
            <h3 className="text-[15px] font-semibold mb-2" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>Which versions of Windows does Miro support?</h3>
            <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>Windows 10 and 11. No account needed.</p>
          </div>
          <div>
            <h3 className="text-[15px] font-semibold mb-2" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>Do I need an account?</h3>
            <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>No account, no cloud, no tracking. Your data stays on your PC. Lyrics come from LRCLIB over the network.</p>
          </div>
          <div>
            <h3 className="text-[15px] font-semibold mb-2" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>How do I hide or bring back the notch?</h3>
            <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>Press Ctrl+Alt+Shift+N to hide or restore it. The notch also hides in fullscreen and stays open while you type.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto px-6 py-6" style={{ borderTop: "1px solid var(--hairline)" }}>
        <div className="max-w-[1200px] mx-auto flex justify-between items-center flex-col sm:flex-row gap-4">
          <div className="flex items-center gap-2">
            <img src="/pfp.png" alt="Miro logo" className="w-6 h-6 rounded-md" width={24} height={24} />
            <span className="text-[15px] font-semibold" style={{ color: "var(--text-primary)" }}>Miro</span>
          </div>
          <div className="flex gap-4">
            <a
              href="https://x.com/Soumyaranjan_p"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[12px] transition-colors hover:text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 rounded"
              style={{ color: "var(--text-secondary)" }}
            >
              X
            </a>
            <a
              href="https://github.com/Soumyaranjan-p/Miro2"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[12px] transition-colors hover:text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 rounded"
              style={{ color: "var(--text-secondary)" }}
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>

      <style jsx>{`
        @keyframes audio {
          from { transform: scaleY(0.5); }
          to { transform: scaleY(1); }
        }
      `}</style>
    </div>
  );
}
