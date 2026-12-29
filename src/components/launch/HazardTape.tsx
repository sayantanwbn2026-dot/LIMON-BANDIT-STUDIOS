/**
 * Caution tape across the launch hero's corners.
 *
 * Two strips over the top-left corner and two over the bottom-right, the
 * way a scene gets taped off: yellow-and-black hazard stripes with a black
 * band down the middle whose words crawl along the tape. Opposite corners
 * carry two quiet case-file labels, so neither side of the bomb is empty.
 *
 * Pure decoration (aria-hidden), drawn behind the content. From lg up only:
 * on a tablet or phone the bomb fills the width and tape would crowd it.
 * Reduced motion stops the crawl and keeps the tape.
 */
const TAPES = [
  { corner: "tl", n: 1, text: "Do not cross · Store opens 01.01" },
  { corner: "tl", n: 2, text: "Danger · Live drop" },
  { corner: "br", n: 1, text: "Do not cut · 00:00 IST" },
  { corner: "br", n: 2, text: "Handle with care · Limon Bandit" },
] as const;

export function HazardTape() {
  return (
    <div
      aria-hidden="true"
      className="lb-tape-layer pointer-events-none absolute inset-0 hidden overflow-hidden lg:block"
    >
      {TAPES.map((t) => (
        <div key={`${t.corner}${t.n}`} className={`lb-tape lb-tape-${t.corner}${t.n}`}>
          <div className="lb-tape-band">
            <div className="lb-tape-crawl">
              {Array.from({ length: 6 }, (_, i) => (
                <span key={i}>{t.text}</span>
              ))}
            </div>
          </div>
        </div>
      ))}

      <div className="absolute right-[6vw] top-[calc(var(--nav-h)+5svh)] hidden text-right lg:block">
        <p className="t-label text-mute">Payload</p>
        <p className="mt-2 font-display text-[clamp(18px,1.5vw,26px)] font-extrabold tracking-[-0.02em] text-text">
          Run 01 · <span className="text-acid-type">classified</span>
        </p>
      </div>
      <div className="absolute bottom-[6svh] left-[6vw] hidden text-left lg:block">
        <p className="t-label text-mute">Blast radius</p>
        <p className="mt-2 font-display text-[clamp(18px,1.5vw,26px)] font-extrabold tracking-[-0.02em] text-text">
          Kolkata <span className="text-acid-type">+</span> everywhere
        </p>
      </div>
    </div>
  );
}
