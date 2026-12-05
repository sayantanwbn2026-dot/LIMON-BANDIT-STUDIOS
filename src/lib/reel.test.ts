import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { REEL_DEFAULTS, REEL_MAX, reelEdited, reelHash, toReelData } from "./reel";

/* The reel's own defaults, read out of public/reel/index.html. If these and
 * REEL_DEFAULTS ever disagree, an untouched CMS would count as "edited" and
 * the home page would stop playing the rendered film. */
function reelDefaults(): unknown {
  const html = readFileSync(new URL("../../public/reel/index.html", import.meta.url), "utf8");
  const m = /const DEFAULT_DATA=(\{[\s\S]*?\n\});/.exec(html);
  if (!m) throw new Error("DEFAULT_DATA not found in the reel");
  return new Function(`return (${m[1]});`)();
}

function decode(hash: string): unknown {
  const b64 = /#d=([^&]+)/.exec(hash)![1].replace(/-/g, "+").replace(/_/g, "/");
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))));
}

describe("house reel data", () => {
  test("the site's defaults are the reel's defaults", () => {
    expect(toReelData(REEL_DEFAULTS)).toEqual(reelDefaults() as ReturnType<typeof toReelData>);
  });

  test("an untouched or empty document plays the rendered film", () => {
    expect(reelEdited(REEL_DEFAULTS)).toBe(false);
    expect(reelEdited(undefined)).toBe(false);
    expect(reelEdited({})).toBe(false);
  });

  test("case and spacing alone are not an edit", () => {
    expect(
      reelEdited({ ...REEL_DEFAULTS, rooms: { ...REEL_DEFAULTS.rooms, one: "  room   a " } }),
    ).toBe(false);
  });

  test("a changed word or number is", () => {
    expect(
      reelEdited({ ...REEL_DEFAULTS, rooms: { ...REEL_DEFAULTS.rooms, one: "Studio One" } }),
    ).toBe(true);
    const stats = REEL_DEFAULTS.stats.map((s, i) => (i === 1 ? { ...s, value: 260 } : s));
    expect(reelEdited({ ...REEL_DEFAULTS, stats })).toBe(true);
  });

  test("strings are capped at the reel's limits and bad numbers fall back", () => {
    const d = toReelData({
      ...REEL_DEFAULTS,
      rooms: { ...REEL_DEFAULTS.rooms, one: "x".repeat(40) },
      stats: [{ value: Number.NaN, decimals: 9, unit: "", label: "" }],
    });
    expect(d.rooms[0]).toHaveLength(REEL_MAX.room);
    expect(d.stats[0]).toEqual({ v: 12, d: 0, u: "", l: "STUDIO HOURS" });
  });

  test("the hash round-trips non-ASCII (₹, —) intact", () => {
    const doc = { ...REEL_DEFAULTS, product: { ...REEL_DEFAULTS.product, price: "₹3,499" } };
    expect(decode(reelHash(doc))).toEqual(toReelData(doc));
    expect(reelHash(doc, 12.3456)).toMatch(/&at=12\.35$/);
  });
});
