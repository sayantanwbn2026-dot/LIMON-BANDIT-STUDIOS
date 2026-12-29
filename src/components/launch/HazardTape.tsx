/**
 * Two quiet case-file labels in the launch hero's opposite corners, so the
 * sides of the bomb are not empty. Decoration (aria-hidden), laptop width
 * and up; tablets and phones have no spare side space.
 */
export function HazardTape() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block"
    >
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
