"use client";

import PixelShatterButton from "./components/PixelShatterButton";
import MiroHero from "./components/MiroHero";

export default function Home() {
  return (
    <div id="top" className="min-h-screen flex flex-col">
      {/* Navigation */}
      <header className="sticky top-0 z-50 bg-white" style={{ borderBottom: "1px solid rgba(9, 10, 12, 0.08)" }}>
        <nav
          className="relative flex items-center justify-between h-14 w-full max-w-[800px] mx-auto px-6 min-[848px]:px-0"
          aria-label="Main"
        >
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:ring-offset-2 rounded-md"
            aria-label="Miro home"
          >
            <img src="/pfp.png" alt="" className="w-8 h-8 rounded-lg" width={32} height={32} />
            <span className="text-[17px] font-bold tracking-[-0.01em] leading-none text-neutral-950">
              Miro
            </span>
          </a>
          <div className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
            <a
              href="#features"
              className="text-[15px] font-medium text-neutral-900 transition-opacity hover:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:ring-offset-2 rounded"
            >
              Features
            </a>
            <a
              href="#install"
              className="text-[15px] font-medium text-neutral-900 transition-opacity hover:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:ring-offset-2 rounded"
            >
              How to install
            </a>
            <a
              href="#faq"
              className="text-[15px] font-medium text-neutral-900 transition-opacity hover:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:ring-offset-2 rounded"
            >
              FAQ
            </a>
          </div>
          <div className="flex items-center shrink-0">
            <a
              href="https://github.com/Soumyaranjan-p/Miro2/releases"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 h-9 px-4 sm:px-5 rounded-full bg-black text-white text-[14px] font-medium transition-colors hover:bg-neutral-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:ring-offset-2"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M3 5h8.4v6.4H3V5zm9.6 0H21v6.4h-8.4V5zM3 12.6h8.4V19H3v-6.4zm9.6 0H21V19h-8.4v-6.4z" />
              </svg>
              Get Miro
            </a>
          </div>
        </nav>
      </header>

      {/* Hero — a live Windows 11 desktop running Miro in the browser */}
      <section className="flex flex-col items-center px-6 py-12 max-w-[1200px] mx-auto w-full gap-10">
        <h1 className="text-center max-w-[700px] text-[clamp(28px,5vw,48px)] font-semibold" style={{ color: "var(--text-primary)", letterSpacing: "-0.02em", lineHeight: "1.1" }}>
          A living notch for Windows.
        </h1>

        <MiroHero />

        <div className="text-center max-w-[600px]">
          <p className="text-[12px] mb-6 leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Music, focus timer, tasks, and AI usage in one notch at the top of your screen.
          </p>
          <div className="flex gap-3 justify-center mb-4 flex-wrap">
            <PixelShatterButton
              href="https://github.com/Soumyaranjan-p/Miro2/releases"
              label="Download for Windows"
              external
            />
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
            <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>Hide-in-fullscreen, auto-hide speed, which AI-usage providers appear, and the end-of-day Day Sheet card.</p>
          </div>
        </div>
      </section>

      {/* Behavior Section */}
      <section className="px-6 py-16 max-w-[800px] mx-auto w-full" style={{ borderTop: "1px solid var(--hairline)" }}>
        <h2 className="text-[clamp(20px,3vw,28px)] font-semibold mb-3" style={{ color: "var(--text-primary)", letterSpacing: "-0.015em" }}>
          Behavior
        </h2>
        <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          The notch hides in fullscreen, stays open while you type, and shows short charger, Bluetooth, Wi-Fi, and volume cards as events happen. Once a day it raises a Day Sheet card summarizing focus time, water, tasks, Claude tokens, and tracks played against their 7-day averages. Press Ctrl+Alt+Shift+N to hide or restore it.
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
    </div>
  );
}
