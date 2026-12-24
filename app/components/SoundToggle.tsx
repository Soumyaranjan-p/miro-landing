"use client";

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { playSound, setSoundEnabled, SOUND_STORAGE_KEY } from "../lib/sound";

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

export default function SoundToggle() {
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

  return (
    <button
      type="button"
      data-sound="toggle"
      onClick={toggleSound}
      aria-pressed={soundOn}
      aria-label={soundOn ? "Turn sound off" : "Turn sound on"}
      title={soundOn ? "Sound on" : "Sound off"}
      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-paper-2"
    >
      {soundOn ? (
        <Volume2 size={16} aria-hidden="true" />
      ) : (
        <VolumeX size={16} aria-hidden="true" />
      )}
    </button>
  );
}
