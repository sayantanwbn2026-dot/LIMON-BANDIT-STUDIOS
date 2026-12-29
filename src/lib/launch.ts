import { useEffect, useState } from "react";

/**
 * The store opens at midnight on 1 January 2027, Kolkata time.
 *
 * Until then the shop, every product page and checkout show the launch
 * case file instead (components/launch), the home page carries a teaser and
 * every other page a small countdown pill. At 00:00 IST it all flips by
 * itself — the server answers by its own clock, and an open tab flips the
 * second the countdown reaches zero. No deploy is needed on the night.
 *
 * The owner can look at the real shop early with `?store-preview=1` on any
 * address (remembered on that browser; `?store-preview=0` forgets it). The
 * admin's live preview always shows the real shop. This only hides pages:
 * it is a launch, not a lock on the database.
 */
export const LAUNCH_AT = Date.parse("2027-01-01T00:00:00+05:30");

const PEEK_KEY = "lb-store-preview";

export function storeOpenAt(now: number): boolean {
  return now >= LAUNCH_AT;
}

export type Left = { d: number; h: number; m: number; s: number; ms: number };

export function timeLeft(now: number): Left {
  const ms = Math.max(0, LAUNCH_AT - now);
  const t = Math.floor(ms / 1000);
  return {
    d: Math.floor(t / 86400),
    h: Math.floor((t % 86400) / 3600),
    m: Math.floor((t % 3600) / 60),
    s: t % 60,
    ms,
  };
}

function readPeek(): boolean {
  try {
    const q = new URLSearchParams(window.location.search);
    const flag = q.get("store-preview");
    if (flag === "1") localStorage.setItem(PEEK_KEY, "1");
    if (flag === "0") localStorage.removeItem(PEEK_KEY);
    if (q.get("lb-preview") === "1") return true;
    return localStorage.getItem(PEEK_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Whether the store is open, and how long is left.
 *
 * The first render (server and hydration alike) decides by the clock alone,
 * so both sides agree; the owner's preview flag and the ticking seconds
 * arrive after mount. `left` is null until then, so no seconds are rendered
 * on the server that the browser would immediately disagree with.
 */
export function useLaunch(): { open: boolean; left: Left | null; peek: boolean } {
  const [now, setNow] = useState<number | null>(null);
  const [peek, setPeek] = useState(false);

  useEffect(() => {
    setPeek(readPeek());
    setNow(Date.now());
    if (storeOpenAt(Date.now())) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (storeOpenAt(t)) window.clearInterval(id);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const clock = now ?? Date.now();
  return {
    open: peek || storeOpenAt(clock),
    left: now === null ? null : timeLeft(now),
    peek,
  };
}

/* When this tab last stopped showing the locked shop — so the moment it
 * opens can go off with a bang (LaunchBoom). Only a gate that closed in the
 * last few seconds, by the real clock, counts: not one left hours ago, and
 * not the owner's ?store-preview opening the shop early. */
let gateClosedAt = 0;
export function markGateClosed() {
  gateClosedAt = Date.now();
}
export function takeGateSeen(): boolean {
  /* read-only: an effect that runs twice (React's dev check) must get the
   * same answer both times; the four-second window is what expires it */
  return gateClosedAt > 0 && Date.now() - gateClosedAt < 4000 && storeOpenAt(Date.now());
}
