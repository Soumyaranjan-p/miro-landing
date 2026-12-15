import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";

import { useModel } from "../app/model";
import { ChargingIcon, HeadphonesIcon } from "../ui/icons";

interface TransientBase {
  id: number;
}

interface ChargingTransient extends TransientBase {
  kind: "charging";
  batteryPercent: number | null;
}

interface BluetoothTransient extends TransientBase {
  kind: "bt-connect" | "bt-disconnect";
  name: string;
  batteryPercent: number | null;
}

type Transient = ChargingTransient | BluetoothTransient;

/** Omit must distribute over the union or the kind-specific keys vanish. */
type TransientInput =
  | Omit<ChargingTransient, "id">
  | Omit<BluetoothTransient, "id">;

/** Long enough to read, short enough to never feel like an interruption. */
const CHARGING_MS = 2_600;
const BLUETOOTH_MS = 3_000;
const EXIT_MS = 200;

const ttl = (transient: Transient) =>
  transient.kind === "charging" ? CHARGING_MS : BLUETOOTH_MS;

/**
 * The level figure rolls from empty up to its real value over 700ms, the
 * focal point of the card. Reduced motion renders the final value at
 * once. (Landing-local stand-in for Miro2's kit Count.)
 */
function CountRoll({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reduced motion from the Miro2 Count pattern: render final value immediately.
      setDisplay(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 700);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(value * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <>{`${Math.round(display)}%`}</>;
}

/**
 * Transient states, not pages: the charger being plugged in and Bluetooth
 * audio devices coming and going play a short card inside the notch and
 * dismiss themselves. The layer is pointer-events: none, so it can never
 * block whatever the user is doing; events queue and play one at a time.
 * Enter and exit take the same vertical path (§7), exit is faster than
 * enter, and reduced motion swaps the movement for a cross-fade in CSS.
 *
 * While the notch rests as a 4px sliver the card has no window to live
 * in, so each show raises the pill (the flash hold itself lives in
 * Notch.tsx, as the Rust deadline does in Miro2). A connect also sends
 * one ring out of the well; a disconnect stays still, because it is
 * information, not a moment.
 */
export function TransientLayer() {
  const { power, bluetooth, phase, setPreviewPhase } = useModel();
  const [current, setCurrent] = useState<Transient | null>(null);
  const [leaving, setLeaving] = useState(false);

  const queueRef = useRef<Transient[]>([]);
  const idRef = useRef(0);
  const currentRef = useRef<Transient | null>(null);
  const busyRef = useRef(false);
  const timerRef = useRef(0);
  const dismissRef = useRef<() => void>(() => undefined);
  const prevChargingRef = useRef<boolean | null>(null);
  const prevDevicesRef = useRef<Map<string, string> | null>(null);
  const phaseRef = useRef(phase);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  /** Rise out of the resting sliver so this card has a window to live in. */
  const riseFromSliver = useCallback(() => {
    if (phaseRef.current === "sliver") setPreviewPhase("collapsed");
  }, [setPreviewPhase]);

  /** Put one card up and schedule its own dismissal. */
  const present = useCallback(
    (next: Transient | null) => {
      currentRef.current = next;
      setCurrent(next);
      if (next) {
        riseFromSliver();
        timerRef.current = window.setTimeout(() => dismissRef.current(), ttl(next));
      } else {
        busyRef.current = false;
      }
    },
    [riseFromSliver],
  );

  /** Exit the current card along its entry path, then show the next one.
   *  With nothing on screen there is nothing to exit: the first card enters
   *  straight away, otherwise it would mount in the exit pose and the notch
   *  would sit empty for 200ms first, a blink. */
  const dequeueAndShow = useCallback(() => {
    if (!currentRef.current) {
      present(queueRef.current.shift() ?? null);
      return;
    }
    setLeaving(true);
    window.setTimeout(() => {
      setLeaving(false);
      present(queueRef.current.shift() ?? null);
    }, EXIT_MS);
  }, [present]);

  const dismiss = useCallback(() => {
    window.clearTimeout(timerRef.current);
    dequeueAndShow();
  }, [dequeueAndShow]);

  useEffect(() => {
    dismissRef.current = dismiss;
  }, [dismiss]);

  const enqueue = useCallback(
    (transient: TransientInput) => {
      queueRef.current.push({ ...transient, id: ++idRef.current } as Transient);
      if (busyRef.current) return;
      busyRef.current = true;
      dequeueAndShow();
    },
    [dequeueAndShow],
  );

  // Charger transitions. The first read never animates: plugging in before
  // Miro starts is not an event, it is just the state of the machine.
  useEffect(() => {
    const charging = power?.charging ?? false;
    const prev = prevChargingRef.current;
    prevChargingRef.current = charging;
    if (prev === null || prev === charging || !charging) return;
    enqueue({ kind: "charging", batteryPercent: power?.batteryPercent ?? null });
  }, [power, enqueue]);

  // Bluetooth audio devices coming and going, diffed by endpoint id.
  useEffect(() => {
    const devices = bluetooth?.devices ?? [];
    const prev = prevDevicesRef.current;
    prevDevicesRef.current = new Map(
      devices.map((device) => [device.id, device.name]),
    );
    if (!prev) return;

    for (const device of devices) {
      if (!prev.has(device.id)) {
        enqueue({
          kind: "bt-connect",
          name: device.name,
          batteryPercent: device.batteryPercent,
        });
      }
    }
    for (const [id, name] of prev) {
      if (!prevDevicesRef.current.has(id)) {
        enqueue({ kind: "bt-disconnect", name, batteryPercent: null });
      }
    }
  }, [bluetooth, enqueue]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  if (!current) return null;

  const level =
    current.batteryPercent == null
      ? null
      : Math.min(100, Math.max(0, current.batteryPercent));
  const speakerCopy =
    current.kind === "charging"
      ? "Charging now"
      : current.kind === "bt-connect"
        ? "Connected"
        : "Disconnected";

  return (
    <div
      className="transient"
      data-phase={phase}
      data-leaving={leaving || undefined}
      role="status"
      aria-live="polite"
    >
      <div
        className="transient-card"
        data-kind={current.kind}
        data-muted={current.kind === "bt-disconnect" || undefined}
      >
        <span className="transient-well" aria-hidden="true">
          {current.kind === "bt-connect" && <span className="transient-ping" />}
          {current.kind === "charging" ? <ChargingIcon /> : <HeadphonesIcon />}
        </span>
        <span className="transient-copy">
          <span className="transient-head">
            <span className="t-body transient-title">
              {current.kind === "charging" ? "Charging" : current.name}
            </span>
            <span className="t-label transient-sub">{speakerCopy}</span>
          </span>
          {level != null && (
            <span className="transient-meter" aria-hidden="true">
              <span
                className="transient-meter-fill"
                style={{ "--level": `${level}%` } as CSSProperties}
              />
            </span>
          )}
        </span>
        {level != null && (
          <span className="transient-reading" aria-label={`${level} percent battery`}>
            <CountRoll key={current.id} value={level} />
          </span>
        )}
      </div>
    </div>
  );
}
