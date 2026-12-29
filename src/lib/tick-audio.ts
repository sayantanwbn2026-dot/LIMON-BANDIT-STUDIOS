import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The bomb's ticking, synthesised — no audio file to download.
 *
 * A tick and a lower tock on alternate seconds, made from a few
 * milliseconds of filtered noise and a short tone. In the last ten seconds
 * it ticks twice a second. `snip()` and `boom()` are the wire and the
 * midnight blast.
 *
 * ON BY DEFAULT, AS FAR AS A BROWSER ALLOWS. Every browser refuses sound
 * until the visitor has touched the page, so the clock starts muted-by-the-
 * browser and begins ticking at the first tap, click or key — unless the
 * visitor has pressed mute, which is remembered on this device.
 */
type State = "waiting" | "on" | "muted";
const MUTE_KEY = "lb-launch-muted";

export function useTickAudio(msLeft: number | null) {
  const ctx = useRef<AudioContext | null>(null);
  const [state, setState] = useState<State>("waiting");
  const stateRef = useRef<State>("waiting");
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const ensure = useCallback(() => {
    if (ctx.current) return ctx.current;
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx.current = new AC();
    return ctx.current;
  }, []);

  /* remembered mute; otherwise wait for the first touch of the page */
  useEffect(() => {
    let muted = false;
    try {
      muted = localStorage.getItem(MUTE_KEY) === "1";
    } catch {
      /* private mode */
    }
    if (muted) {
      setState("muted");
      return;
    }
    const start = () => {
      if (stateRef.current === "muted") return;
      const c = ensure();
      if (!c) return;
      void c.resume().then(() => setState("on"));
    };
    /* try at once: a visitor who already interacted with the site this
     * visit may be allowed straight away */
    const c = ensure();
    if (c && c.state === "running") setState("on");
    window.addEventListener("pointerdown", start, { once: true });
    window.addEventListener("keydown", start, { once: true });
    window.addEventListener("touchend", start, { once: true });
    return () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
      window.removeEventListener("touchend", start);
    };
  }, [ensure]);

  useEffect(
    () => () => {
      void ctx.current?.close();
    },
    [],
  );

  const toggle = useCallback(() => {
    if (stateRef.current === "on") {
      setState("muted");
      void ctx.current?.suspend();
      try {
        localStorage.setItem(MUTE_KEY, "1");
      } catch {
        /* private mode */
      }
      return;
    }
    try {
      localStorage.removeItem(MUTE_KEY);
    } catch {
      /* private mode */
    }
    const c = ensure();
    if (!c) return;
    void c.resume().then(() => setState("on"));
  }, [ensure]);

  /* one tick per second, two in the final ten */
  const second = msLeft === null ? null : Math.ceil(msLeft / 1000);
  useEffect(() => {
    if (state !== "on" || second === null || second <= 0) return;
    const c = ctx.current;
    if (!c) return;
    click(c, second % 2 === 0 ? 1900 : 1300, second <= 10 ? 0.5 : 0.32);
    if (second <= 10) {
      const t = window.setTimeout(() => click(c, 2300, 0.45), 500);
      return () => window.clearTimeout(t);
    }
  }, [second, state]);

  const snip = useCallback(() => {
    const c = ctx.current;
    if (stateRef.current !== "on" || !c) return;
    click(c, 4200, 0.4, 0.03);
    tone(c, 880, 0.12, 0.08, 0.06);
    tone(c, 660, 0.12, 0.08, 0.2);
  }, []);

  const boom = useCallback(() => {
    const c = ctx.current;
    if (stateRef.current !== "on" || !c) return;
    noise(c, 1.6, 900, 0.9);
    tone(c, 55, 0.9, 1.2, 0, "sine");
  }, []);

  return { state, toggle, snip, boom };
}

/** The midnight blast, from anywhere — silent if the visitor muted the clock. */
export function playBoom() {
  try {
    if (localStorage.getItem(MUTE_KEY) === "1") return;
  } catch {
    /* private mode */
  }
  const AC =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  const c = new AC();
  void c.resume().then(() => {
    noise(c, 1.8, 900, 0.9);
    tone(c, 55, 0.9, 1.4, 0, "sine");
    window.setTimeout(() => void c.close(), 2500);
  });
}

function click(c: AudioContext, freq: number, gain: number, len = 0.018) {
  noise(c, len, freq, gain, "bandpass");
  tone(c, freq / 2, gain * 0.5, 0.03);
}

function noise(
  c: AudioContext,
  len: number,
  freq: number,
  gain: number,
  type: BiquadFilterType = "lowpass",
) {
  const n = Math.max(1, Math.floor(c.sampleRate * len));
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = type === "bandpass" ? 6 : 0.7;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination);
  src.start();
}

function tone(
  c: AudioContext,
  freq: number,
  gain: number,
  len: number,
  delay = 0,
  type: OscillatorType = "square",
) {
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (type === "sine") o.frequency.exponentialRampToValueAtTime(30, t + len);
  const g = c.createGain();
  g.gain.setValueAtTime(gain * 0.25, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + len + 0.02);
}
