import type Lenis from "lenis";

let instance: Lenis | null = null;
let locks = 0;

export function registerLenis(l: Lenis | null) {
  instance = l;
}

export function getLenis() {
  return instance;
}

/**
 * Take the page to an element, through the smooth scroller when there is
 * one.
 *
 * Everything on this site that moves the page by itself has to go through
 * here. A native jump — an unhandled `href="#id"`, or
 * `scrollIntoView({ behavior: "smooth" })` — sets the scroll position
 * behind Lenis's back while Lenis is still writing its own position every
 * frame, and the two take turns: the page lurches, stalls, or snaps back
 * to where it was. It is the most common way a smooth-scrolled site
 * develops a stutter nobody can reproduce on demand.
 *
 * Reduced motion goes the short way, instantly, which is the whole point
 * of asking for it.
 *
 * `offset` is added to the target's top, so a negative number leaves room
 * for the fixed navigation above it.
 */
export function scrollToTarget(
  target: HTMLElement | number,
  { offset = 0, duration }: { offset?: number; duration?: number } = {},
) {
  if (typeof window === "undefined") return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (instance && !reduced) {
    instance.scrollTo(target, { offset, ...(duration === undefined ? {} : { duration }) });
    return;
  }

  const top =
    (typeof target === "number" ? target : target.getBoundingClientRect().top + window.scrollY) +
    offset;
  window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
}

/**
 * Reference-counted so overlapping owners can't unlock each other — the
 * preloader and the menu both lock, and whichever releases first must not
 * hand scrolling back while the other is still open.
 *
 * `overflow: hidden` is the fallback for reduced-motion and SSR-less
 * sessions where Lenis never mounts.
 */
export function lockScroll() {
  locks += 1;
  if (locks > 1) return;
  instance?.stop();
  document.body.style.overflow = "hidden";
}

export function unlockScroll() {
  if (locks === 0) return;
  locks -= 1;
  if (locks > 0) return;
  instance?.start();
  document.body.style.overflow = "";
}
