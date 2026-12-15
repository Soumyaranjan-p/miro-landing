/**
 * Procedural UI sounds via the Web Audio API — no audio files, no <audio>
 * tags. Every sound is a short soft blip (under 80ms) synthesized with an
 * OscillatorNode + GainNode: fast attack, quick exponential decay.
 *
 * Sound is OFF by default. The nav speaker toggle turns it on and the
 * choice persists in localStorage. Nothing plays until the AudioContext
 * is created/resumed inside a user gesture (pointerdown), per autoplay
 * rules. Hover sounds are throttled to one per ~80ms, skipped on touch
 * devices, and skipped under prefers-reduced-motion — explicit click and
 * toggle sounds still play when the user has turned sound on.
 *
 * Tuning knobs worth tweaking:
 * - MASTER_VOLUME (0.3): overall loudness ceiling, 0–1.
 * - PITCH_VARIATION (±5%): random detune per play so repeats don't
 *   sound robotic.
 * - HOVER_THROTTLE_MS (80): minimum gap between hover blips.
 * - The FREQUENCIES/durations in SOUNDS below: lower = softer/rounder,
 *   higher = brighter/tickier. Keep durations under 80ms.
 *
 * Usage:
 *   const cleanup = initSoundEffects();  // delegated pointer handlers
 *   setSoundEnabled(true);               // from the speaker toggle
 *   playSound("click");                  // or trigger manually
 *
 * Elements opt in with attributes, e.g.:
 *   <button data-sound="click">…</button>
 *   <a data-sound="hover" class="mi-btn">…</a>
 *   <summary data-sound="toggle">…</summary>
 * Plain links/buttons/summaries already get sensible defaults (click for
 * links+buttons, toggle for summaries and switches) without attributes.
 */

export const MASTER_VOLUME = 0.3;
const PITCH_VARIATION = 0.05;
const HOVER_THROTTLE_MS = 80;
const STORAGE_KEY = "miro.sound.enabled";
/** Exported so the toggle UI can subscribe to the same stored choice. */
export const SOUND_STORAGE_KEY = STORAGE_KEY;

export type SoundKind = "click" | "hover" | "toggle";

const SOUNDS: Record<
  SoundKind,
  { type: OscillatorType; frequency: number; endFrequency: number; duration: number; gain: number }
> = {
  // Short, soft tick — the workhorse for buttons and links.
  click: { type: "sine", frequency: 1450, endFrequency: 980, duration: 0.055, gain: 1 },
  // Barely-there presence on primary controls only.
  hover: { type: "sine", frequency: 2350, endFrequency: 2100, duration: 0.03, gain: 0.35 },
  // A touch lower and rounder for switches, menus, disclosures.
  toggle: { type: "triangle", frequency: 840, endFrequency: 590, duration: 0.07, gain: 0.9 },
};

function loadEnabled(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

let enabled = false;
let context: AudioContext | null = null;
let masterGain: GainNode | null = null;
let lastHoverAt = 0;

export function isSoundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(on: boolean): void {
  enabled = on;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(on));
  } catch {
    // Storage can be unavailable; the in-memory choice still applies.
  }
  if (on) ensureContext();
}

/** The saved choice, read once the client has mounted (no SSR flash). */
export function loadSoundEnabled(): boolean {
  enabled = loadEnabled();
  return enabled;
}

function ensureContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!context) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
    masterGain = context.createGain();
    masterGain.gain.value = MASTER_VOLUME;
    masterGain.connect(context.destination);
  }
  if (context.state === "suspended") void context.resume();
  return context;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Play one blip. Hover is throttled, touch-free, and reduced-motion-safe. */
export function playSound(kind: SoundKind): void {
  if (!enabled) return;

  if (kind === "hover") {
    if (prefersReducedMotion()) return;
    if (window.matchMedia("(hover: none)").matches) return; // touch devices
    const now = performance.now();
    if (now - lastHoverAt < HOVER_THROTTLE_MS) return;
    lastHoverAt = now;
  }

  const audio = ensureContext();
  if (!audio || !masterGain) return;

  const sound = SOUNDS[kind];
  const detune = 1 + (Math.random() * 2 - 1) * PITCH_VARIATION;
  const start = audio.currentTime;

  const oscillator = audio.createOscillator();
  oscillator.type = sound.type;
  oscillator.frequency.setValueAtTime(sound.frequency * detune, start);
  oscillator.frequency.exponentialRampToValueAtTime(
    Math.max(1, sound.endFrequency * detune),
    start + sound.duration,
  );

  const gain = audio.createGain();
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(sound.gain, start + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + sound.duration);

  oscillator.connect(gain);
  gain.connect(masterGain);
  oscillator.start(start);
  oscillator.stop(start + sound.duration + 0.02);
}

function soundKindFor(element: Element): SoundKind {
  const declared = element.getAttribute("data-sound");
  if (declared === "click" || declared === "hover" || declared === "toggle") {
    return declared;
  }
  if (element.matches('summary, [role="switch"]')) return "toggle";
  return "click";
}

/**
 * Delegated handlers for the whole page. Returns a cleanup function.
 * pointerdown (not click) keeps feedback snappy and inside the gesture
 * window that autoplay rules require.
 */
export function initSoundEffects(): () => void {
  loadSoundEnabled();

  const onPointerDown = (event: PointerEvent) => {
    if (!enabled) return;
    const target = event.target as Element | null;
    const element = target?.closest?.('[data-sound], a, button, summary, [role="switch"]');
    if (!element) return;
    playSound(soundKindFor(element));
  };

  const onPointerOver = (event: PointerEvent) => {
    if (!enabled || event.pointerType === "touch") return;
    const target = event.target as Element | null;
    // Hover blips are only for primary interactive elements.
    if (!target?.closest?.('[data-sound="hover"], .mi-btn')) return;
    playSound("hover");
  };

  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("pointerover", onPointerOver, { passive: true });
  return () => {
    window.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointerover", onPointerOver);
  };
}
