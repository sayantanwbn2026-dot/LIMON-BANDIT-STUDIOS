import { useEffect, useRef, useState } from "react";
import type { Left } from "@/lib/launch";

/**
 * The countdown as a split-flap board, in 3D.
 *
 * Each unit is a card cut across the middle. When its number changes the
 * old top half folds down over the hinge while the new bottom half folds up
 * to meet it — the departure-board flip, done with two rotateX animations
 * (see .lb-flip in styles.css). The whole board sits in perspective and
 * leans towards the pointer (or the finger on a phone), easing back to a
 * slow idle sway when left alone, so it reads as an object on a table
 * rather than numbers on a page.
 *
 * Sizes come from the viewport — the smaller of a width and a height share —
 * so the board fits a laptop's short screen and a phone's narrow one alike.
 * Reduced motion keeps the board flat and the numbers changing in place.
 */
export function FlipClock({ left }: { left: Left | null }) {
  const stage = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    const b = board.current;
    if (!el || !b) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let active = false;
    let raf = 0;
    const t0 = performance.now();

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      active = true;
    };
    const onLeave = () => {
      active = false;
    };

    const loop = (now: number) => {
      const idle = (now - t0) / 1000;
      const gx = active ? tx : Math.sin(idle * 0.6) * 0.35;
      const gy = active ? ty : Math.cos(idle * 0.45) * 0.25;
      x += (gx - x) * 0.08;
      y += (gy - y) * 0.08;
      b.style.transform = `rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 11).toFixed(2)}deg)`;
      b.style.setProperty("--sheen-x", `${(50 + x * 40).toFixed(1)}%`);
      raf = requestAnimationFrame(loop);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  const units: [string, number | null][] = [
    ["Days", left?.d ?? null],
    ["Hours", left?.h ?? null],
    ["Minutes", left?.m ?? null],
    ["Seconds", left?.s ?? null],
  ];

  return (
    <div
      ref={stage}
      role="timer"
      aria-label={
        left
          ? `${left.d} days, ${left.h} hours, ${left.m} minutes until the store opens`
          : "Counting down to the store opening"
      }
      className="lb-flip-stage"
    >
      <div ref={board} className="lb-flip-board">
        {units.map(([label, v], i) => (
          <div key={label} className="flex items-start">
            {i > 0 ? (
              <span aria-hidden="true" className="lb-flip-colon">
                <i />
                <i />
              </span>
            ) : null}
            <div className="flex flex-col items-center">
              <Flap value={v === null ? "--" : String(v).padStart(2, "0")} />
              <span className="t-label mt-3 text-mute md:mt-4">{label}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** One split-flap card: folds from the previous value to the new one. */
function Flap({ value }: { value: string }) {
  const [shown, setShown] = useState(value);
  const [prev, setPrev] = useState(value);
  const [flip, setFlip] = useState(0);

  useEffect(() => {
    if (value === shown) return;
    setPrev(shown);
    setShown(value);
    setFlip((n) => n + 1);
  }, [value, shown]);

  /* once both folds have landed (600ms), the resting halves catch up — and
   * with reduced motion, where the folds never show, that is the change */
  useEffect(() => {
    if (prev === shown) return;
    const t = window.setTimeout(() => setPrev(shown), 620);
    return () => window.clearTimeout(t);
  }, [prev, shown]);

  return (
    <div aria-hidden="true" className="lb-flip">
      {/* the new top waits behind; the old bottom stays until covered */}
      <span className="lb-flip-half lb-flip-top">
        <span>{shown}</span>
      </span>
      <span className="lb-flip-half lb-flip-bottom">
        <span>{prev}</span>
      </span>
      {flip ? (
        <>
          <span key={`t${flip}`} className="lb-flip-half lb-flip-top lb-flip-fold-down">
            <span>{prev}</span>
          </span>
          <span key={`b${flip}`} className="lb-flip-half lb-flip-bottom lb-flip-fold-up">
            <span>{shown}</span>
          </span>
        </>
      ) : null}
      <span className="lb-flip-hinge" />
    </div>
  );
}
