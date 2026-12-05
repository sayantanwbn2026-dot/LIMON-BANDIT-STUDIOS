/**
 * The house reel's words and numbers, as the CMS stores them.
 *
 * The reel (public/reel/index.html) draws every frame from code, so its text
 * is data: the site hands it a JSON blob in the URL hash and the reel fits
 * each string to the space it was designed for. This module is the one place
 * that knows the shape on both sides — the CMS document an editor fills in,
 * and the arrays the reel reads (`DEFAULT_DATA` in the reel must match
 * `REEL_DEFAULTS` here; reel.test.ts holds them together).
 *
 * WHY THE MP4 STILL EXISTS. While nothing differs from the original, the home
 * page plays the rendered film: motion-blurred, frame-exact, identical on
 * every device. The moment an editor changes a word the page switches to the
 * reel drawn live with their words, because a rendered file cannot know them.
 * `reelEdited` is that switch, and it compares what the reel would actually
 * show (trimmed, upper-cased, capped) so typing "Room A" for "ROOM A" is not
 * an edit and does not cost anyone the rendered film.
 */

export type ReelStat = { value: number; decimals: number; unit: string; label: string };

export type ReelDoc = {
  chapters: {
    label: string;
    rooms: string;
    crew: string;
    merch: string;
    print: string;
    numbers: string;
    shop: string;
    house: string;
  };
  rooms: { one: string; two: string; three: string; four: string };
  crew: { one: string; two: string; three: string; four: string };
  stats: ReelStat[];
  product: { title: string; price: string; line: string; add: string; added: string };
  record: { ring: string; badge: string };
  subtitle: string;
};

/** The film exactly as it was rendered to /video/limon-bandit-house.mp4. */
export const REEL_DEFAULTS: ReelDoc = {
  chapters: {
    label: "The label",
    rooms: "The rooms",
    crew: "The crew",
    merch: "The merch",
    print: "Printed in Kolkata",
    numbers: "The numbers",
    shop: "The shop",
    house: "The house",
  },
  rooms: { one: "Room A", two: "Room B", three: "The booth", four: "The lockout" },
  crew: { one: "Directors", two: "Engineers", three: "Cover artists", four: "Photographers" },
  stats: [
    { value: 12, decimals: 0, unit: "K+", label: "Studio hours" },
    { value: 180, decimals: 0, unit: "+", label: "Releases" },
    { value: 4.2, decimals: 1, unit: "M+", label: "Streams" },
    { value: 72, decimals: 0, unit: "HRS", label: "To master" },
  ],
  product: {
    title: "Bandit Tee — Run 04",
    price: "₹1,400",
    line: "Printed in Kolkata",
    add: "Add to basket",
    added: "Added to basket",
  },
  record: { ring: "Limon Bandit Records · LB-180 · Kolkata", badge: "180+ releases" },
  subtitle: "Studios · Label · Merch · Kolkata",
};

/** The longest each string may be — the reel caps at the same numbers. */
export const REEL_MAX = {
  chapter: 22,
  room: 16,
  crew: 16,
  unit: 4,
  statLabel: 16,
  title: 28,
  price: 10,
  line: 28,
  add: 18,
  added: 20,
  ring: 60,
  badge: 18,
  subtitle: 40,
} as const;

export const REEL_URL = "/reel/index.html";
export const REEL_SOUNDTRACK = "/video/limon-bandit-house.m4a";
/** 38 beats at 78 BPM */
export const REEL_SECONDS = (38 * 60) / 78;
/** The frame the MP4's poster was taken from (beat 1.95). */
export const REEL_POSTER_SECONDS = (1.95 * 60) / 78;

/** What the reel reads: arrays, upper-case, capped, falling back per field. */
export type ReelData = {
  ring: string;
  rooms: string[];
  crew: string[];
  stats: { v: number; d: number; u: string; l: string }[];
  product: { title: string; price: string; line: string; add: string; added: string };
  badge: string;
  chapters: string[];
  subtitle: string;
};

const clean = (v: unknown, fallback: string, max: number, allowEmpty = false): string => {
  if (typeof v !== "string") return fallback;
  const s = v.replace(/\s+/g, " ").trim().toUpperCase().slice(0, max);
  return s || (allowEmpty ? "" : fallback);
};

const number = (v: unknown, fallback: number, lo: number, hi: number): number => {
  if (v === "" || v === null || v === undefined) return fallback;
  const n = Number(v);
  return Number.isFinite(n) && n >= lo && n <= hi ? n : fallback;
};

const FOUR = ["one", "two", "three", "four"] as const;
const CHAPTERS = ["label", "rooms", "crew", "merch", "print", "numbers", "shop", "house"] as const;

export function toReelData(input: Partial<ReelDoc> | null | undefined): ReelData {
  const doc = (input ?? {}) as Partial<ReelDoc>;
  const D = REEL_DEFAULTS;
  const ringRaw = clean(doc.record?.ring, D.record.ring.toUpperCase(), REEL_MAX.ring).replace(
    /[\s·•|-]+$/,
    "",
  );
  return {
    ring: `${ringRaw || D.record.ring.toUpperCase()} · `,
    rooms: FOUR.map((k) => clean(doc.rooms?.[k], D.rooms[k].toUpperCase(), REEL_MAX.room)),
    crew: FOUR.map((k) => clean(doc.crew?.[k], D.crew[k].toUpperCase(), REEL_MAX.crew)),
    stats: D.stats.map((d, i) => {
      const s = Array.isArray(doc.stats) ? doc.stats[i] : undefined;
      return {
        v: number(s?.value, d.value, 0, 99999),
        d: Math.round(number(s?.decimals, d.decimals, 0, 2)),
        u: clean(s?.unit, d.unit.toUpperCase(), REEL_MAX.unit, s?.unit !== undefined),
        l: clean(s?.label, d.label.toUpperCase(), REEL_MAX.statLabel),
      };
    }),
    product: {
      title: clean(doc.product?.title, D.product.title.toUpperCase(), REEL_MAX.title),
      price: clean(doc.product?.price, D.product.price.toUpperCase(), REEL_MAX.price),
      line: clean(doc.product?.line, D.product.line.toUpperCase(), REEL_MAX.line),
      add: clean(doc.product?.add, D.product.add.toUpperCase(), REEL_MAX.add),
      added: clean(doc.product?.added, D.product.added.toUpperCase(), REEL_MAX.added),
    },
    badge: clean(doc.record?.badge, D.record.badge.toUpperCase(), REEL_MAX.badge),
    chapters: CHAPTERS.map((k) =>
      clean(doc.chapters?.[k], D.chapters[k].toUpperCase(), REEL_MAX.chapter),
    ),
    subtitle: clean(doc.subtitle, D.subtitle.toUpperCase(), REEL_MAX.subtitle),
  };
}

const DEFAULT_JSON = JSON.stringify(toReelData(REEL_DEFAULTS));

/** True when the reel would show anything other than the rendered film. */
export function reelEdited(doc: Partial<ReelDoc> | null | undefined): boolean {
  return JSON.stringify(toReelData(doc)) !== DEFAULT_JSON;
}

/** base64url of UTF-8 — the reel decodes it with atob + escape. */
function encode(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** "#d=…" for the reel's URL; `at` starts the admin preview at a scene. */
export function reelHash(doc: Partial<ReelDoc> | null | undefined, at?: number): string {
  const d = `#d=${encode(JSON.stringify(toReelData(doc)))}`;
  return at === undefined ? d : `${d}&at=${at.toFixed(2)}`;
}
