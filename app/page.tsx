import Image from "next/image";
import MiroHero from "./components/MiroHero";
import GetMiroButton from "./components/GetMiroButton";
import HeroBadge from "./components/HeroBadge";
import SoundToggle from "./components/SoundToggle";
import PageEffects from "./components/PageEffects";
import { HomeLink, SectionLink, SectionButton } from "./components/SectionLink";

const DOWNLOAD_URL = "/miro.exe";

const BEHAVIOUR: Array<[string, string]> = [
  ["Hover", "Hold the mouse on the strip for 120 milliseconds. The strip grows to a pill. Hold it for another 120 milliseconds and the strip opens."],
  ["Move away", "The open strip closes to a pill after 300 milliseconds. It then rests at 4 pixels tall after a further 800 milliseconds by default. You can change that wait in Settings."],
  ["Typing", "If you type in a box inside Miro, the strip stays open. It does not close in the middle of a sentence."],
  ["Full screen", "Miro hides while a game or a full screen app runs. A normal window that fills the screen does not hide Miro."],
  ["Day Sheet", "Once a day the strip opens with a summary of your day. It shows focus time, water, finished tasks, Claude tokens and songs played. Each number sits next to your average over the previous 7 days."],
];

const INSTALL_STEPS: Array<{ title: string; detail: string; note?: string }> = [
  {
    title: "Download the installer",
    detail:
      "Click Download for Windows. The installer saves to your PC. You do not need an account.",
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
    "At rest the strip is 4 pixels tall at the very top edge. It grows only while your mouse is on it. It closes in stages when you move away. It stays open while you type inside it. They never take your keyboard.",
  ],
  [
    "What is the Day Sheet?",
    "The Day Sheet is one card at the end of the day. By default a day ends at 04:00 and the card shows at 22:00. The card lists your focus time and rounds, your water, your finished tasks, your Claude tokens and the songs you played. Each number sits next to your 7 day average for that number. A song counts only after 30 seconds of play. Skips never count. You can dismiss the card once and it will not return that day. You can turn it off in Settings.",
  ],
  [
    "Is the demo on this page real?",
    "No. The strip above runs in your browser on sample data. The buttons under it fake Wi-Fi, music, volume, water, task and AI usage events. Nothing leaves this page. Install Miro and it reads your real music, your real AI tool files and your real timer.",
  ],
];

function SectionHead({ index, title, lead }: { index: string; title: string; lead?: string }) {
  return (
    <div className="mb-4" data-reveal="">
      {/* Real heading for the outline (fixes h1 → h3 skips at Install
          steps); the visible eyebrow below is decorative text. */}
      <h2 className="sr-only">{title}</h2>
      <p aria-hidden="true" className="text-[12px] font-medium tracking-[0.08em] uppercase text-muted">
        <span className="text-ink">{index}</span>
        <span aria-hidden="true" className="mx-2">/</span>
        {title}
      </p>
      {lead ? (
        <p className="mt-4 text-[19px] leading-[1.45] text-ink">
          {lead}
        </p>
      ) : null}
    </div>
  );
}

export default function Home() {
  return (
    <div id="top" className="flex min-h-screen flex-col">
      <PageEffects />
      {/* Navigation */}
      <header className="mi-header sticky top-0 z-50 backdrop-blur-md">
        <nav
          className="relative mx-auto flex h-14 w-full max-w-[848px] items-center justify-between px-6"
          aria-label="Main"
        >
          <HomeLink
            className="inline-flex shrink-0 items-center gap-2.5 rounded-md"
            ariaLabel="Miro home"
          >
            <Image src="/pfp.png" alt="" className="mi-footer-img h-8 w-8 rounded-lg" width={32} height={32} />
            <span className="text-[17px] leading-none font-bold tracking-[-0.01em]">Miro</span>
          </HomeLink>
          <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 md:flex">
            <SectionLink
              id="install"
              className="rounded text-[14px] font-medium text-ink-2 transition-opacity hover:opacity-60"
            >
              Install
            </SectionLink>
            <SectionLink
              id="faq"
              className="rounded text-[14px] font-medium text-ink-2 transition-opacity hover:opacity-60"
            >
              FAQ
            </SectionLink>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {/* Compact nav for small screens, where the centred links are hidden */}
            <div className="hidden items-center gap-3 min-[360px]:flex md:hidden">
              <SectionLink
                id="install"
                className="rounded text-[13px] font-medium text-ink-2 transition-opacity hover:opacity-60"
              >
                Install
              </SectionLink>
              <SectionLink
                id="faq"
                className="rounded text-[13px] font-medium text-ink-2 transition-opacity hover:opacity-60"
              >
                FAQ
              </SectionLink>
            </div>
            <SoundToggle />
            <GetMiroButton
              href={DOWNLOAD_URL}
              download="miro.exe"
              data-sound="click"
              className="miro-download shrink-0"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0">
                <path d="M3 5h8.4v6.4H3V5zm9.6 0H21v6.4h-8.4V5zM3 12.6h8.4V19H3v-6.4zm9.6 0H21V19h-8.4v-6.4z" />
              </svg>
              Get Miro
            </GetMiroButton>
          </div>
        </nav>
      </header>

      <main>
      {/* Hero */}
      <section className="mx-auto flex w-full max-w-[848px] flex-col items-center px-6 pt-10 pb-4">
        {/* Windows badge beam: one clean Windows-blue comet instead of the
            preset's cyan speckle. The colour comes from the --color-win-*
            ramp in tokens.css; pink stays on the primary action only. */}
        <HeroBadge />

        <h1
          className="mi-display w-full max-w-[800px] text-center text-[clamp(26px,4vw,38px)] leading-[1.12] font-medium text-balance text-ink tracking-[-0.015em]"
        >
          Your music, timer, water, tasks and AI use. <em>One strip.</em>
        </h1>
        <p className="mt-4 w-full max-w-[800px] text-center text-[16px] leading-relaxed text-ink-2">
          Miro is a Dynamic Island for Windows. Touch the top edge and it opens. Move away and it closes.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
          <GetMiroButton
            href={DOWNLOAD_URL}
            download="miro.exe"
            data-sound="click"
            size="lg"
            className="miro-download mi-download-cta"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" className="shrink-0">
              <path d="M3 5h8.4v6.4H3V5zm9.6 0H21v6.4h-8.4V5zM3 12.6h8.4V19H3v-6.4zm9.6 0H21V19h-8.4v-6.4z" />
            </svg>
            Download for Windows
          </GetMiroButton>
          <SectionButton id="how" variant="secondary" size="lg">
            See how it works
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
              <path d="M12 4v16m0 0 6-6m6 6-6-6" />
            </svg>
          </SectionButton>
        </div>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-[13px] leading-none text-muted">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="shrink-0">
            <path d="M12 4v11m0 0 4-4m-4 4-4-4M5 19h14" />
          </svg>
          <span className="text-ink-2">
            <span id="dl-count" className="font-medium tabular-nums text-ink">…</span> downloads
          </span>
        </p>

        <div id="demo" className="mt-8 w-full">
          <div className="mi-shots"><MiroHero /></div>
        </div>

      </section>

      {/* How it works */}
      <section id="how" className="mx-auto w-full max-w-[848px] scroll-mt-[80px] px-6 py-6 border-t border-rule">
        <SectionHead index="01" title="How it works" lead="The strip opens on hover and closes on its own. You rarely need to touch it." />
        <dl>
          {BEHAVIOUR.map(([term, detail], index) => (
            <div key={term} data-reveal="" data-reveal-delay={Math.min(index * 60, 300)} className="grid gap-1 py-5 sm:grid-cols-[180px_1fr] sm:gap-6 border-t border-rule">
              <dt className="text-[15px] font-semibold text-ink">{term}</dt>
              <dd className="max-w-[560px] text-[14px] leading-relaxed text-ink-2">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Install */}
      <section id="install" className="mx-auto w-full max-w-[848px] scroll-mt-[80px] px-6 py-6 border-t border-rule">
        <SectionHead index="02" title="Install" lead="Four steps. No account at any of them." />
        <ol>
          {INSTALL_STEPS.map((step, i) => (
            <li key={step.title} data-reveal="" data-reveal-delay={i * 60} className="grid gap-1 py-5 sm:grid-cols-[56px_180px_1fr] sm:gap-4 border-t border-rule">
              <span className="text-[22px] leading-none font-semibold text-muted" aria-hidden="true">
                {i + 1}
              </span>
              <h3 className="text-[15px] font-semibold text-ink">{step.title}</h3>
              <div className="max-w-[520px]">
                <p className="text-[14px] leading-relaxed text-ink-2">{step.detail}</p>
                {step.note ? (
                  <p className="mi-surface mt-3 rounded-[14px] bg-paper-2 px-4 py-2.5 text-[13px] leading-relaxed text-ink-2">
                    {step.note}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Privacy */}
      <section className="mx-auto w-full max-w-[848px] scroll-mt-[80px] px-6 py-6 border-t border-rule">
        <SectionHead index="03" title="Privacy" lead="Your data stays in files on your PC. Miro has no server for it." />
        <div className="space-y-4 text-[15px] leading-relaxed text-ink-2">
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
      <section id="faq" className="mx-auto w-full max-w-[848px] scroll-mt-[80px] px-6 py-6 border-t border-rule">
        <SectionHead index="04" title="FAQ" />
        <div>
          {FAQ.map(([question, answer], i) => (
            <details key={question} data-reveal="" data-reveal-delay={Math.min(i * 50, 250)} className="group mi-faq-row border-t border-rule" open={i === 0 ? true : undefined}>
              <summary
                data-sound="toggle"
                className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[16px] font-semibold tracking-[-0.01em] text-ink"
              >
                {question}
                <span aria-hidden="true" className="faq-plus shrink-0 text-[20px] leading-none font-normal transition-transform duration-200 group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="max-w-[620px] pb-6 text-[14px] leading-relaxed text-ink-2">
                {answer}
              </p>
            </details>
          ))}
        </div>
      </section>
      </main>

      {/* Footer */}
      <footer className="mt-auto px-6 border-t border-rule">
        <div className="mx-auto w-full max-w-[800px] py-6">
          <div data-reveal="" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <p className="text-[12px] leading-snug text-muted">
              © 2026 Miro. All rights reserved.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] leading-snug text-muted">
              <a
                href="https://github.com/Soumyaranjan-p"
                target="_blank"
                rel="noopener noreferrer"
                className="mi-x rounded-[4px] font-medium"
              >
                GitHub
              </a>
              <p>
                Created by{" "}
                <a
                  href="https://x.com/saroz_ai"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Created by Jinn on X"
                  className="mi-x rounded-[4px] font-medium"
                >
                  Jinn
                </a>
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
