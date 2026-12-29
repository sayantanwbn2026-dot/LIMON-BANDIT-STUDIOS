/**
 * Fit a one-word wordmark to a measure by the ink, not by the box.
 *
 * The poster lockups size their big word so it spans the measure exactly,
 * and they used to measure the word's layout box to do it. A box starts at
 * the first glyph's origin, and every glyph carries a side bearing — the
 * space the face leaves before the stroke begins. So the box sat flush and
 * the letter did not: the stem of the B in BANDIT stood 5px inside the
 * logo and the acid square above it on a phone, and the bearing grows with
 * the type, ~20px at desktop size, exactly where it is most visible.
 *
 * This measures the first and last glyphs' bearings with canvas text
 * metrics, sizes the word so the visible strokes span the measure, and
 * returns the shift that moves the first stroke onto the left rule.
 *
 * `clipped` is for a word whose letters each sit in an overflow-hidden box
 * (the home hero masks each letter for its rise-in). With negative
 * tracking a glyph is wider than its box, so what shows on the right is
 * the box edge rather than the ink, and the fit has to land that on the
 * rule instead.
 */

/**
 * Sora 800 advance widths, in em — measured once in the browser with the
 * display face loaded (canvas, 1000px, no tracking).
 *
 * WHY THIS EXISTS: the hero words are fitted by measurement after
 * hydration, so the server could only render them at a guessed size —
 * 120px in the chapter lockups, 220px on the home poster — and the real
 * size arrived a frame later. That jump was the page's layout shift:
 * 0.085–0.114 on the home page and 0.10 on the journal, against a "good"
 * threshold of 0.1. Dividing the container's width (`100cqw`) by the
 * word's width in em lands within a few per cent of the measured fit
 * before any script runs, so the refit nudges instead of jumping.
 */
const SORA_800_EM: Record<string, number> = {
  A: 0.79,
  B: 0.696,
  C: 0.802,
  D: 0.778,
  E: 0.592,
  F: 0.56,
  G: 0.833,
  H: 0.798,
  I: 0.338,
  J: 0.644,
  K: 0.777,
  L: 0.562,
  M: 0.988,
  N: 0.885,
  O: 0.864,
  P: 0.676,
  Q: 0.864,
  R: 0.74,
  S: 0.659,
  T: 0.626,
  U: 0.771,
  V: 0.75,
  W: 1.08,
  X: 0.73,
  Y: 0.658,
  Z: 0.645,
  "0": 0.769,
  "1": 0.43,
  "2": 0.636,
  "3": 0.638,
  "4": 0.682,
  "5": 0.651,
  "6": 0.696,
  "7": 0.618,
  "8": 0.677,
  "9": 0.696,
  " ": 0.204,
  "&": 0.745,
  "·": 0.276,
  "-": 0.51,
};

/** CSS font-size that makes `text` span its container before measurement. */
export function prefitFontSize(text: string, trackingEm = -0.045): string {
  let em = 0;
  for (const ch of text.toUpperCase()) em += (SORA_800_EM[ch] ?? 0.7) + trackingEm;
  /* the last glyph's tracking is not visible ink; and the measured fit
   * spans the ink, which sits slightly inside the advances */
  em = Math.max(0.5, em - trackingEm - 0.04);
  return `calc(100cqw / ${em.toFixed(3)})`;
}

export type WordFit = {
  /** font size in px */
  size: number;
  /** horizontal shift in em, applied as margin-left */
  shift: number;
};

let ctx: CanvasRenderingContext2D | null | undefined;

/* Canvas reports ink bounds in whole pixels, so they are read at 1000px and
 * scaled down: at 100px the B's bearing came back as 7 for a true ~6.2,
 * an error the fit then multiplied by 3.5 at desktop size. */
const PROBE = 1000;

/** The first and last glyphs' side bearings, in px at a 100px font size. */
function bearings(cs: CSSStyleDeclaration, text: string) {
  ctx ??= document.createElement("canvas").getContext("2d");
  if (!ctx) return { left: 0, right: 0 };
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${PROBE}px ${cs.fontFamily}`;
  const first = ctx.measureText(text[0]);
  const last = ctx.measureText(text[text.length - 1]);
  const k = 100 / PROBE;
  return {
    /* positive when the stroke starts right of the origin, as it does on B */
    left: -first.actualBoundingBoxLeft * k,
    /* positive when the stroke stops short of the advance */
    right: (last.width - last.actualBoundingBoxRight) * k,
  };
}

export function fitWordToMeasure(
  el: HTMLElement,
  text: string,
  target: number,
  { clipped = false }: { clipped?: boolean } = {},
): WordFit | null {
  if (!target || !text) return null;
  el.style.marginLeft = "0px";
  el.style.fontSize = "100px";
  const box = el.getBoundingClientRect().width;
  if (!box) return null;

  const cs = getComputedStyle(el);
  /* A painted bleed (see hero-wall) is padding on the word's own box: not
   * part of the glyphs' run, so it comes off the width, and the left one
   * moves the origin. */
  const padL = parseFloat(cs.paddingLeft) || 0;
  const padR = parseFloat(cs.paddingRight) || 0;
  /* px at 100px; applied after every glyph, the last one included */
  const spacing = parseFloat(cs.letterSpacing) || 0;
  const { left, right } = bearings(cs, text);

  /* What is visible at each end. Clipped, a stroke cannot reach past its
   * own box: not left of the first glyph's origin, not right of the last
   * box, which negative tracking pulls in from the advance. */
  const visibleLeft = clipped ? Math.max(left, 0) : left;
  const advanceEnd = box - padL - padR - spacing;
  const visibleRight = advanceEnd - (clipped ? Math.max(right, -spacing) : right);
  const ink = visibleRight - visibleLeft;
  if (ink <= 0) return null;

  const size = (target / ink) * 100;
  const shift = -(visibleLeft + padL) / 100;
  el.style.fontSize = `${size}px`;
  el.style.marginLeft = `${shift}em`;
  return { size, shift };
}
