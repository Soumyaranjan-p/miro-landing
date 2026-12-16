"use client";



import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type MouseEvent as ReactMouseEvent,
} from "react";
import Link from "next/link";
import Image from "next/image";
import { Volume2, VolumeX } from "lucide-react";
import MiroHero from "./components/MiroHero";
import {
  initParallax,
  initReveal,
  initScrollProgress,
  initSmoothScroll,
  scrollToSection,
  scrollToTop,
} from "./lib/smooth-scroll";
import {
  initSoundEffects,
  playSound,
  setSoundEnabled,
  SOUND_STORAGE_KEY,
} from "./lib/sound";

const RELEASES = "https://github.com/Soumyaranjan-p/Miro2/releases";

/* Slash routes, no hashtag: /install, /faq and /how are real paths
   (rewritten to / in next.config.ts). Clicking one scrolls to its
   section here and pushes the path, so the address bar reads /install. */
function goSection(event: ReactMouseEvent, id: string, path: string) {
  event.preventDefault();
  scrollToSection(id);
  window.history.pushState(null, "", path);
}

function goHome(event: ReactMouseEvent) {
  event.preventDefault();
  scrollToTop();
  window.history.pushState(null, "", "/");
}

const SECTION_ROUTES: Record<string, string> = {
  "/install": "install",
  "/faq": "faq",
  "/how": "how",
};

/** Every page in the strip, drifting by in the marquee under the hero. */
const MARQUEE_ITEMS = [
  "Now Playing",
  "Widgets",
  "AI Usage",
  "Focus",
  "Water",
  "Layouts",
  "To-do",
  "System",
  "Settings",
  "Day Sheet",
];

const BEHAVIOUR: Array<[string, string]> = [
  ["Hover", "Hold the mouse on the strip for 120 milliseconds. The strip grows to a pill. Hold it for another 120 milliseconds and the strip opens."],
  ["Move away", "The open strip closes to a pill after 300 milliseconds. It then rests at 4 pixels tall after a further 800 milliseconds by default. You can change that wait in Settings."],
  ["Typing", "If you type in a box inside Miro, the strip stays open. It does not close in the middle of a sentence."],
  ["Full screen", "Miro hides while a game or a full screen app runs. A normal window that fills the screen does not hide Miro."],
  ["Charger and Bluetooth", "Plug in the charger and a small card shows the battery level. Connect or disconnect a Bluetooth audio device and a card shows that change. Each card leaves on its own. No card takes your keyboard focus."],
  ["Day Sheet", "Once a day the strip opens with a summary of your day. It shows focus time, water, finished tasks, Claude tokens and songs played. Each number sits next to your average over the previous 7 days."],
];

const INSTALL_STEPS: Array<{ title: string; detail: string; note?: string }> = [
  {
    title: "Download the installer",
    detail:
      "Open the releases page on GitHub and download the installer for Windows. There is no account step. There is no sign in screen to skip.",
  },
  {
    title: "Run it",
    detail:
      "Run the installer. Miro sits at the top center of your main screen. At rest it is 160 pixels wide and 4 pixels tall. It adds no taskbar button. It adds no tray icon. It does not start with Windows unless you set that choice yourself in Settings.",
    note: "Windows might ask if you trust the installer. Miro is not code signed yet. Choose More info, then Run anyway, if Windows blocks the first run.",
  },
  {
    title: "Hover the top edge",
    detail:
      "Move the mouse to the 4 pixel strip at the top center. Hold it for 120 milliseconds and the strip grows to a pill. Hold it for another 120 milliseconds and the strip opens. Drag sideways to move between pages. Click an icon at the bottom of the strip to jump to a page. Your music, focus timer, water count and tasks are already there. Nothing asks for an account.",
  },
  {
    title: "Hide it when you want",
    detail:
      "Press Ctrl+Alt+Shift+N to hide the strip. Press the same keys again to bring it back. Move away and the strip closes to a pill after 300 milliseconds, then rests after a further 800 milliseconds by default. To stop Miro for good, end it in Task Manager.",
  },
];

const FAQ: Array<[string, string]> = [
  [
    "Which versions of Windows does Miro support?",
    "Windows 10 and Windows 11. Your PC also needs WebView2. Windows installs WebView2 on most PCs by itself. The music controls act on the song that Windows is playing. If the controls do nothing, open a media app and play a song first.",
  ],
  [
    "Do I need an account?",
    "No. There is no sign in and no cloud copy of your data. Your tasks, water log, focus timer and Day Sheet stay in files on your PC. AI usage stays on your PC too. The one request that leaves your PC is a song title and artist sent to LRCLIB to fetch lyrics.",
  ],
  [
    "How do I hide or bring back the strip?",
    "Press Ctrl+Alt+Shift+N. The same keys hide the strip and bring it back. Miro also hides itself while a game or a full screen app runs. A large normal window does not hide it. To stop Miro, end it in Task Manager.",
  ],
  [
    "Why is my AI usage page empty?",
    "Miro reads the files that Claude Code, Codex, Devin, OpenCode and Zcode save on your PC. A tool with no local file yet shows nothing. Run the tool once and check that you switched it on in Settings. Miro refreshes the numbers every 60 seconds. For Claude Code, OpenCode and Zcode, the limit is a guess from your largest past day or week. It is not a quota from the company. Codex and Devin report their own percentage.",
  ],
  [
    "Will the strip get in the way?",
    "At rest the strip is 4 pixels tall at the very top edge. It grows only while your mouse is on it. It closes in stages when you move away. It stays open while you type inside it. Cards for the charger and Bluetooth appear and leave on their own. They never take your keyboard.",
  ],
  [
    "What is the Day Sheet?",
    "The Day Sheet is one card at the end of the day. By default a day ends at 04:00 and the card shows at 22:00. The card lists your focus time and rounds, your water, your finished tasks, your Claude tokens and the songs you played. Each number sits next to your 7 day average for that number. A song counts only after 30 seconds of play. Skips never count. You can dismiss the card once and it will not return that day. You can turn it off in Settings.",
  ],
  [
    "Is the demo on this page real?",
    "No. The strip above runs in your browser on sample data. The buttons under it fake charger, Bluetooth, Wi-Fi, music, volume, water, task and AI usage events. Nothing leaves this page. Install Miro and it reads your real music, your real AI tool files and your real timer.",
  ],
];

function SectionHead({ index, title, lead }: { index: string; title: string; lead?: string }) {
  return (
    <div className="mb-4" data-reveal="">
      {/* Real heading for the outline (fixes h1 → h3 skips at Install
          steps); the visible eyebrow below is decorative text. */}
      <h2 className="sr-only">{title}</h2>
      <p aria-hidden="true" className="text-[12px] font-medium tracking-[0.08em] uppercase" style={{ color: "var(--text-tertiary)" }}>
        <span style={{ color: "var(--text-primary)" }}>{index}</span>
        <span aria-hidden="true" className="mx-2">/</span>
        {title}
      </p>
      {lead ? (
        <p className="mt-4 text-[19px] leading-[1.45]" style={{ color: "var(--text-primary)" }}>
          {lead}
        </p>
      ) : null}
    </div>
  );
}

/* Sound preference as an external store: off by default (and on the
   server), synced from localStorage on the client after hydration. */
function subscribeSoundPreference(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener("miro-sound-preference", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("miro-sound-preference", callback);
  };
}

function getSoundSnapshot(): boolean {
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function getSoundServerSnapshot(): boolean {
  return false;
}

export default function Home() {
  const soundOn = useSyncExternalStore(
    subscribeSoundPreference,
    getSoundSnapshot,
    getSoundServerSnapshot,
  );

  const toggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    window.dispatchEvent(new Event("miro-sound-preference"));
    if (next) playSound("toggle");
  };

  // Lenis smooth scrolling + delegated UI sounds + scroll reveals,
  // progress bar and parallax, all cleaned up on unmount. No
  // modal/menu/drawer exists on this page yet; when one is added,
  // call pauseSmoothScroll()/resumeSmoothScroll() around it.
  const progressRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const cleanupScroll = initSmoothScroll();
    const cleanupSound = initSoundEffects();
    const cleanupReveal = initReveal();
    const cleanupProgress = initScrollProgress(progressRef.current);
    const cleanupParallax = initParallax();
    return () => {
      cleanupScroll();
      cleanupSound();
      cleanupReveal();
      cleanupProgress();
      cleanupParallax();
    };
  }, []);

  // Landing directly on a slash route (or Back/Forward to one) jumps
  // to that section; "/" goes to the top. Legacy #section URLs from
  // before the slash routes are cleaned up to their / equivalent.
  useEffect(() => {
    const jump = () => {
      const hash = window.location.hash;
      if (hash === "#top") {
        window.history.replaceState(null, "", "/");
      } else if (SECTION_ROUTES[`/${hash.slice(1)}`]) {
        window.history.replaceState(null, "", `/${hash.slice(1)}`);
      }
      const id = SECTION_ROUTES[window.location.pathname];
      if (id) scrollToSection(id, true);
      else scrollToTop(true);
    };
    jump();
    window.addEventListener("popstate", jump);
    return () => window.removeEventListener("popstate", jump);
  }, []);

  return (
    <div id="top" className="flex min-h-screen flex-col">
      {/* Scroll progress: 2px line at the very top, scaleX driven by
          Lenis (see initScrollProgress). Sits above the sticky header
          visually, below any future modal/dropdown layer (z-100+). */}
      <div
        ref={progressRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-[var(--text-primary)]"
        style={{ transform: "scaleX(0)" }}
      />
      {/* Navigation */}
      <header
        className="sticky top-0 z-50 backdrop-blur-md"
        style={{ background: "rgba(247, 247, 245, 0.88)", borderBottom: "1px solid var(--hairline)" }}
      >
        <nav
          className="relative mx-auto flex h-14 w-full max-w-[848px] items-center justify-between px-6"
          aria-label="Main"
        >
          <Link
            href="/"
            onClick={goHome}
            className="inline-flex shrink-0 items-center gap-2.5 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:ring-offset-2"
            aria-label="Miro home"
          >
            <Image src="/pfp.png" alt="" className="mi-footer-img h-8 w-8 rounded-lg" width={32} height={32} />
            <span className="text-[17px] leading-none font-bold tracking-[-0.01em] text-neutral-950">Miro</span>
          </Link>
          <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 md:flex">
            <a href="/install" onClick={(event) => goSection(event, "install", "/install")} className="rounded text-[14px] font-medium text-neutral-900 transition-opacity hover:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:ring-offset-2">
              Install
            </a>
            <a href="/faq" onClick={(event) => goSection(event, "faq", "/faq")} className="rounded text-[14px] font-medium text-neutral-900 transition-opacity hover:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:ring-offset-2">
              FAQ
            </a>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              data-sound="toggle"
              onClick={toggleSound}
              aria-pressed={soundOn}
              aria-label={soundOn ? "Turn sound off" : "Turn sound on"}
              title={soundOn ? "Sound on" : "Sound off"}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-neutral-700 transition-colors hover:bg-black/5 hover:text-neutral-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:ring-offset-2"
            >
              {soundOn ? (
                <Volume2 size={16} aria-hidden="true" />
              ) : (
                <VolumeX size={16} aria-hidden="true" />
              )}
            </button>
            <a
              href={RELEASES}
              target="_blank"
              rel="noopener noreferrer"
              data-sound="click"
              className="mi-btn mi-icon-start inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-full bg-black text-[14px] font-medium text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:ring-offset-2 sm:mi-icon-start"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0">
                <path d="M3 5h8.4v6.4H3V5zm9.6 0H21v6.4h-8.4V5zM3 12.6h8.4V19H3v-6.4zm9.6 0H21V19h-8.4v-6.4z" />
              </svg>
              Get Miro
            </a>
          </div>
        </nav>
      </header>

      <main>
      {/* Hero */}
      <section className="mx-auto flex w-full max-w-[848px] flex-col items-center px-6 pt-10 pb-4">
        <span
          className="mi-beam-badge mb-5 text-[12px] font-semibold tracking-[0.04em]"
          role="note"
          aria-label="For Windows 10 and Windows 11"
          style={{ color: "var(--text-primary)" }}
        >
          <span className="mi-beam-badge-inner">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0">
              <path d="M3 5h8.4v6.4H3V5zm9.6 0H21v6.4h-8.4V5zM3 12.6h8.4V19H3v-6.4zm9.6 0H21V19h-8.4v-6.4z" />
            </svg>
            For Windows 10 &amp; 11
          </span>
        </span>

        <h1
          className="w-full max-w-[800px] text-center text-[clamp(20px,3.4vw,30px)] leading-[1.15] font-semibold text-balance sm:whitespace-nowrap"
          style={{ color: "var(--text-primary)", letterSpacing: "-0.02em" }}
        >
          Your music, timer, water, tasks and AI use. One strip.
        </h1>
        <p className="mt-4 w-full max-w-[800px] text-center text-[16px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          Miro sits at the top of your Windows screen.<br className="hidden sm:block" /> Touch the top edge and it opens. Move away and it closes.
        </p>

        <div id="demo" className="mt-8 w-full">
          <div className="mi-shots"><MiroHero /></div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
          <a
            href={RELEASES}
            target="_blank"
            rel="noopener noreferrer"
            data-sound="click"
            className="mi-btn group inline-flex items-center justify-center gap-2.5 rounded-[12px] bg-black py-3 ps-[22px] pe-6 text-[15px] leading-5 font-semibold text-white shadow-[0_10px_28px_rgba(9,10,12,0.28)] hover:shadow-[0_14px_34px_rgba(9,10,12,0.34)] focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:ring-offset-2"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" className="shrink-0 transition-transform duration-200 group-hover:-translate-y-px">
              <path d="M3 5h8.4v6.4H3V5zm9.6 0H21v6.4h-8.4V5zM3 12.6h8.4V19H3v-6.4zm9.6 0H21V19h-8.4v-6.4z" />
            </svg>
            Download for Windows
          </a>
          <a
            href="/how"
            data-sound="click"
            onClick={(event) => goSection(event, "how", "/how")}
            className="mi-surface mi-btn group inline-flex items-center justify-center gap-2.5 rounded-[12px] bg-white py-[9px] ps-5 pe-1.5 text-[15px] leading-5 font-medium hover:bg-[rgba(9,10,12,0.03)] focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:ring-offset-2"
            style={{ color: "var(--text-primary)" }}
          >
            How it works
            <span
              aria-hidden="true"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/5 transition-colors duration-300 group-hover:bg-black group-hover:text-white"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="transition-transform duration-300 group-hover:translate-y-0.5">
                <path d="M12 4v16m0 0 6-6m-6 6-6-6" />
              </svg>
            </span>
          </a>
        </div>
      

      </section>

      {/* Marquee: every page in the strip, drifting past. The track
          holds two identical halves; the CSS animation slides it by
          exactly one half for a seamless loop (pauses on hover). */}
      <div
        data-reveal=""
        className="mi-marquee overflow-hidden border-t py-4"
        style={{ borderColor: "var(--hairline)" }}
      >
        <span className="sr-only">Pages: {MARQUEE_ITEMS.join(", ")}</span>
        <div
          aria-hidden="true"
          className="mi-marquee-track flex w-max items-center gap-8 pr-8"
        >
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, index) => (
            <span
              key={index}
              className="flex items-center gap-8 text-[13px] font-medium tracking-[0.08em] whitespace-nowrap uppercase"
              style={{ color: "var(--text-secondary)" }}
            >
              {item}
              <span
                aria-hidden="true"
                className="h-1 w-1 rounded-full"
                style={{ background: "var(--text-tertiary)" }}
              />
            </span>
          ))}
        </div>
      </div>

      {/* How it works */}
      <section id="how" className="mx-auto w-full max-w-[848px] scroll-mt-[80px] px-6 py-6" style={{ borderTop: "1px solid var(--hairline)" }}>
        <SectionHead index="01" title="How it works" lead="The strip opens on hover and closes on its own. You rarely need to touch it." />
        <dl>
          {BEHAVIOUR.map(([term, detail], index) => (
            <div key={term} data-reveal="" data-reveal-delay={Math.min(index * 60, 300)} className="grid gap-1 py-5 sm:grid-cols-[180px_1fr] sm:gap-6" style={{ borderTop: "1px solid var(--hairline)" }}>
              <dt className="text-[15px] font-semibold" style={{ color: "var(--text-primary)" }}>{term}</dt>
              <dd className="max-w-[560px] text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Install */}
      <section id="install" className="mx-auto w-full max-w-[848px] scroll-mt-[80px] px-6 py-6" style={{ borderTop: "1px solid var(--hairline)" }}>
        <SectionHead index="02" title="Install" lead="Four steps. No account at any of them." />
        <ol>
          {INSTALL_STEPS.map((step, i) => (
            <li key={step.title} data-reveal="" data-reveal-delay={i * 60} className="grid gap-1 py-5 sm:grid-cols-[56px_180px_1fr] sm:gap-4" style={{ borderTop: "1px solid var(--hairline)" }}>
              <span className="text-[22px] leading-none font-semibold" style={{ color: "var(--text-tertiary)" }} aria-hidden="true">
                {i + 1}
              </span>
              <h3 className="text-[15px] font-semibold" style={{ color: "var(--text-primary)" }}>{step.title}</h3>
              <div className="max-w-[520px]">
                <p className="text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>{step.detail}</p>
                {step.note ? (
                  <p className="mi-surface mt-3 rounded-[14px] bg-white px-4 py-2.5 text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    {step.note}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Privacy */}
      <section className="mx-auto w-full max-w-[848px] scroll-mt-[80px] px-6 py-6" style={{ borderTop: "1px solid var(--hairline)" }}>
        <SectionHead index="03" title="Privacy" lead="Your data stays in files on your PC. Miro has no server for it." />
        <div className="space-y-4 text-[15px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          <p data-reveal="">
            There is no account, no cloud copy and no tracking. Your tasks, your water log, your
            focus timer and your Day Sheet log sit in files on your PC.
          </p>
          <p data-reveal="" data-reveal-delay={80}>
            AI usage comes from files that Claude Code, Codex, Devin, OpenCode and Zcode already
            save on your PC. Miro keeps token totals only. It never reads or keeps your prompts.
          </p>
          <p data-reveal="" data-reveal-delay={160}>
            Lyrics are the one feature that uses the network. Miro sends the song title and artist
            to LRCLIB and caches the result for that run. If you never press the captions button,
            Miro sends nothing.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto w-full max-w-[848px] scroll-mt-[80px] px-6 py-6" style={{ borderTop: "1px solid var(--hairline)" }}>
        <SectionHead index="04" title="FAQ" />
        <div>
          {FAQ.map(([question, answer], i) => (
            <details key={question} data-reveal="" data-reveal-delay={Math.min(i * 50, 250)} className="group mi-faq-row" style={{ borderTop: "1px solid var(--hairline)" }} open={i === 0 ? true : undefined}>
              <summary
                data-sound="toggle"
                className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[16px] font-semibold tracking-[-0.01em] focus:outline-none focus-visible:ring-2 focus-visible:ring-black/70 focus-visible:ring-offset-2"
                style={{ color: "var(--text-primary)" }}
              >
                {question}
                <span aria-hidden="true" className="faq-plus shrink-0 text-[20px] leading-none font-normal transition-transform duration-200 group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="max-w-[620px] pb-6 text-[14px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {answer}
              </p>
            </details>
          ))}
        </div>
      </section>
      </main>

      {/* Footer */}
      <footer className="mt-auto px-6" style={{ borderTop: "1px solid var(--hairline)" }}>
        <div className="mx-auto w-full max-w-[800px] py-6">
          <div data-reveal="" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <p className="text-[12px] leading-snug" style={{ color: "var(--text-tertiary)" }}>
              © 2026 Miro. All rights reserved.
            </p>
            <p className="text-[13px] leading-snug" style={{ color: "var(--text-tertiary)" }}>
              Created by{" "}
              <a
                href="https://x.com/saroz_ai"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Created by Jinn on X"
                className="mi-x rounded-[4px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-black/50 focus-visible:ring-offset-2"
              >
                Jinn
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
