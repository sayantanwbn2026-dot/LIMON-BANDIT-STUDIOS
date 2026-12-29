import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { CmsImage } from "@/components/lb/CmsImage";
import { useHeroMascot } from "@/cms/hooks";
import { resolveImage } from "@/cms/media";
import { useTickAudio } from "@/lib/tick-audio";
import type { Left } from "@/lib/launch";

/**
 * Limon is the bomb.
 *
 * The house mascot (whatever the shop hero uses in the CMS) is recast in
 * black iron: the sticker run through a grey-and-dark filter so its face and
 * bandana survive as raised casting, then a mask of its own outline carries
 * a cold highlight, a rim of light and cast-metal grain. An iron cap sits on
 * top with a rope fuse curling off it; the fuse burns shorter as midnight
 * nears (three days of fuse, shown to scale) and its end spits sparks,
 * embers and smoke. The countdown is a glowing panel strapped across his
 * front, and three wires hang under it — cut one and he has an opinion.
 *
 * Sound: a ticking clock, on by default the moment the browser allows it
 * (the first tap or key), with a mute button that is remembered.
 */
const FUSE_SPAN_MS = 3 * 24 * 60 * 60 * 1000;

const QUIPS = [
  "Not that one.",
  "Nice try.",
  "Bold. Wrong, but bold.",
  "That one was decorative.",
  "Still ticking.",
  "You don't have the key yet.",
  "Try midnight.",
];

const WIRES = [
  { id: "red", label: "Cut the red wire", color: "#e23b3b", d: "M18 0 C 14 38, -20 46, -28 92" },
  {
    id: "acid",
    label: "Cut the yellow wire",
    color: "var(--color-acid)",
    d: "M50 0 C 52 40, 40 58, 48 98",
  },
  { id: "grey", label: "Cut the grey wire", color: "#9a9a95", d: "M82 0 C 88 36, 120 48, 128 92" },
];

export function LaunchBomb({ left }: { left: Left | null }) {
  const mascot = useHeroMascot("shop");
  const maskUrl = (() => {
    const r = resolveImage(mascot.src);
    return r.kind === "url" ? r.url : null;
  })();
  const { state: sound, toggle, snip } = useTickAudio(left?.ms ?? null);

  /* the fuse: drawn to the fraction of time left, the spark at its end */
  const fuse = useRef<SVGPathElement>(null);
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);
  const fraction = left ? Math.min(1, Math.max(0.06, left.ms / FUSE_SPAN_MS)) : 1;
  const [len, setLen] = useState(0);
  useLayoutEffect(() => {
    const p = fuse.current;
    if (!p) return;
    const L = p.getTotalLength();
    setLen(L);
    const pt = p.getPointAtLength(L * fraction);
    setTip({ x: pt.x, y: pt.y });
  }, [fraction]);

  /* wire cutting */
  const [cut, setCut] = useState<string | null>(null);
  const [quip, setQuip] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const quipIndex = useRef(0);
  useEffect(() => {
    if (!cut) return;
    const t = window.setTimeout(() => {
      setCut(null);
      setQuip(null);
    }, 2600);
    return () => window.clearTimeout(t);
  }, [cut, shake]);

  const cutWire = (id: string) => {
    setCut(id);
    setQuip(QUIPS[quipIndex.current++ % QUIPS.length]);
    setShake((n) => n + 1);
    snip();
  };

  const two = (n: number | undefined) => (n === undefined ? "--" : String(n).padStart(2, "0"));
  const urgent = left !== null && left.ms <= 60_000;

  return (
    <div className="lb-bomb-stage relative">
      {/* sound */}
      <button
        type="button"
        onClick={toggle}
        aria-pressed={sound === "on"}
        aria-label={sound === "on" ? "Mute the ticking" : "Turn the ticking on"}
        className="absolute left-0 top-0 z-20 flex h-10 items-center gap-2 border border-line-strong bg-surface-deep/80 px-3 font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-mute backdrop-blur-sm transition-colors duration-300 hover:border-acid-type hover:text-text"
      >
        {sound === "on" ? <Volume2 size={14} className="text-acid-type" /> : <VolumeX size={14} />}
        {sound === "on" ? "Sound on" : sound === "muted" ? "Muted" : "Tap for sound"}
      </button>

      <div
        key={shake}
        className={`lb-bomb ${shake ? "lb-bomb-jolt" : ""} ${urgent ? "lb-bomb-urgent" : ""}`}
      >
        {/* fuse, cap, spark — drawn in the bomb's own coordinates */}
        <svg className="lb-bomb-fuse" viewBox="0 0 400 160" aria-hidden="true" overflow="visible">
          <defs>
            <radialGradient id="lb-spark-glow" r="50%">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.25" stopColor="#f6ffb0" />
              <stop offset="0.55" stopColor="rgba(233,255,0,0.45)" />
              <stop offset="1" stopColor="rgba(233,255,0,0)" />
            </radialGradient>
            <linearGradient id="lb-cap" x1="0" x2="1">
              <stop offset="0" stopColor="#1a1a1a" />
              <stop offset="0.45" stopColor="#5a5a58" />
              <stop offset="1" stopColor="#111" />
            </linearGradient>
          </defs>
          {/* the full fuse, faint where it has already burnt away */}
          <path
            d="M40 150 C 40 110, 110 112, 160 100 S 255 62, 300 80 S 366 80, 380 58"
            fill="none"
            stroke="#1b1b1b"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray="2 7"
            opacity="0.7"
          />
          {/* what is left of it: braided rope */}
          <path
            ref={fuse}
            d="M40 150 C 40 110, 110 112, 160 100 S 255 62, 300 80 S 366 80, 380 58"
            fill="none"
            stroke="#8a7650"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={len ? `${len * fraction} ${len}` : undefined}
          />
          <path
            d="M40 150 C 40 110, 110 112, 160 100 S 255 62, 300 80 S 366 80, 380 58"
            fill="none"
            stroke="#3e3424"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray="3 6"
            mask="url(#lb-fuse-left)"
          />
          <mask id="lb-fuse-left">
            <path
              d="M40 150 C 40 110, 110 112, 160 100 S 255 62, 300 80 S 366 80, 380 58"
              fill="none"
              stroke="#fff"
              strokeWidth="10"
              strokeDasharray={len ? `${len * fraction} ${len}` : undefined}
            />
          </mask>
          {/* the iron cap the fuse leaves from */}
          <rect
            x="14"
            y="142"
            width="52"
            height="26"
            rx="4"
            fill="url(#lb-cap)"
            stroke="#2c2c2c"
            strokeWidth="2"
          />
          <rect x="22" y="134" width="36" height="10" rx="2" fill="#2a2a2a" />

          {tip ? (
            <g transform={`translate(${tip.x} ${tip.y})`} className="lb-spark">
              <circle r="46" fill="url(#lb-spark-glow)" className="lb-spark-glow" />
              <g className="lb-spark-rays">
                {Array.from({ length: 10 }, (_, i) => (
                  <line
                    key={i}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2={i % 2 ? -26 : -38}
                    stroke={i % 3 ? "#e9ff00" : "#ffffff"}
                    strokeWidth={i % 2 ? 2 : 3}
                    strokeLinecap="round"
                    transform={`rotate(${i * 36})`}
                    style={{ ["--d" as string]: `${0.18 + (i % 4) * 0.07}s` }}
                  />
                ))}
              </g>
              {Array.from({ length: 14 }, (_, i) => {
                const a = (i / 14) * Math.PI * 2 + (i % 3) * 0.3;
                const r = 50 + (i % 5) * 16;
                return (
                  <circle
                    key={i}
                    r={i % 4 === 0 ? 2.6 : 1.7}
                    fill={i % 3 ? "#e9ff00" : "#fff"}
                    className="lb-ember"
                    style={{
                      ["--dx" as string]: `${Math.cos(a) * r}px`,
                      ["--dy" as string]: `${Math.sin(a) * r - 18}px`,
                      animationDelay: `${(i % 7) * 0.11}s`,
                      animationDuration: `${0.6 + (i % 4) * 0.18}s`,
                    }}
                  />
                );
              })}
              {[0, 1, 2].map((i) => (
                <circle
                  key={i}
                  r="10"
                  fill="#8a8a86"
                  className="lb-smoke"
                  style={{ animationDelay: `${i * 0.8}s` }}
                />
              ))}
            </g>
          ) : null}
        </svg>

        {/* Limon, in iron */}
        <div className="lb-iron">
          <CmsImage
            src={mascot.src}
            alt={`${mascot.alt}, as a bomb`}
            sizes="(max-width: 767px) 80vw, 560px"
            className="lb-iron-cast"
          />
          {maskUrl ? (
            <span
              aria-hidden="true"
              className="lb-iron-sheen"
              style={{
                WebkitMaskImage: `url("${maskUrl}")`,
                maskImage: `url("${maskUrl}")`,
              }}
            />
          ) : null}
        </div>

        {/* the timer strapped across his front */}
        <div
          className="lb-bomb-panel"
          role="timer"
          aria-label={
            left
              ? `${left.d} days, ${left.h} hours, ${left.m} minutes until the store opens`
              : undefined
          }
        >
          <span className="lb-bomb-strap" aria-hidden="true" />
          <div className="lb-bomb-screen">
            <span className="lb-lcd">
              {two(left?.d)}
              <i>:</i>
              {two(left?.h)}
              <i>:</i>
              {two(left?.m)}
              <i>:</i>
              {two(left?.s)}
            </span>
            <span className="lb-lcd-units" aria-hidden="true">
              <span>Days</span>
              <span>Hrs</span>
              <span>Min</span>
              <span>Sec</span>
            </span>
          </div>
          <span className={`lb-bomb-led ${urgent ? "lb-bomb-led-fast" : ""}`} aria-hidden="true" />

          {/* the wires: real buttons */}
          <svg className="lb-wires" viewBox="-40 0 180 104" overflow="visible">
            {WIRES.map((w) => (
              <g key={w.id}>
                <path
                  d={w.d}
                  fill="none"
                  stroke={w.color}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={cut === w.id ? "40 14 200" : undefined}
                  className={cut === w.id ? "lb-wire-cut" : ""}
                />
                {/* a wide invisible stroke to make the wire easy to hit */}
                <path
                  d={w.d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="22"
                  role="button"
                  tabIndex={0}
                  aria-label={w.label}
                  className="lb-wire-hit"
                  onClick={() => cutWire(w.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      cutWire(w.id);
                    }
                  }}
                />
              </g>
            ))}
          </svg>
        </div>

        {quip ? (
          <p key={quip + shake} role="status" className="lb-quip">
            {quip}
          </p>
        ) : null}
      </div>
    </div>
  );
}
