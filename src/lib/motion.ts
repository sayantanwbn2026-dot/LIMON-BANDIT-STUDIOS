import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let registered = false;

export function ensureGsap() {
  if (typeof window === "undefined") return null;
  if (!registered) {
    gsap.registerPlugin(ScrollTrigger);

    /**
     * EVERY PIN ON THIS SITE HOLDS WITH `position: fixed`.
     *
     * ScrollTrigger picks between two ways of pinning. With
     * `pinType: "fixed"` the browser holds the element against the
     * viewport and there is nothing to re-apply as you scroll. With
     * `pinType: "transform"` it fakes it: on every update it translates
     * the element down by exactly as far as you have scrolled, so it only
     * LOOKS pinned if that translate lands in the same frame as the scroll
     * that caused it.
     *
     * It chooses transform whenever the scrolling container has an
     * overflow other than `visible` — and this site's body carries
     * `overflow-x: hidden` as its horizontal-overflow guard, which is
     * enough to trip that test. So every pinned section was being faked.
     *
     * With Lenis moving the scroll position from its own loop, that fake
     * cannot keep up: measured on the drop rail, the section slid 445px
     * off the top of the screen over three hundred pixels of scroll and
     * then snapped 1212px back down in one step. Pinned, by the
     * arithmetic; visibly broken, on the screen. It is the single worst
     * thing the scrolling on this page does.
     *
     * The test that made it choose transform is about scrollers that are
     * elements, where a fixed child would not move with the scroller. The
     * scroller here is the document — `document.scrollingElement` is
     * `html`, whose overflow is `visible` — and nothing above any pinned
     * section carries a transform, filter or containment that would
     * re-base a fixed child (checked, at the time of writing, for all
     * four of them; ScrollDepth's note says why pinned sections are kept
     * out of its wrappers). So fixed is both correct and the only one
     * that holds.
     *
     * Set here rather than per trigger because a pin that silently falls
     * back to the broken mode is exactly the bug this is fixing, and the
     * next pinned section anybody adds should not have to know.
     */
    ScrollTrigger.defaults({ pinType: "fixed" });

    registered = true;
  }
  return gsap;
}

export function prefersReducedMotion() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

let navigated = false;

/** Called by RouteTransition as a client-side navigation begins. */
export function markNavigated() {
  navigated = true;
}

/** True once the visitor has moved between pages without a reload. */
export function hasNavigated() {
  return navigated;
}

/**
 * Whether an element that is mounting now may play an entrance.
 *
 * Yes after a client-side navigation, and yes under the preloader. No on a
 * hard load of any page the preloader does not cover: the server-rendered
 * page has already been painted by the time this runs, so hiding something
 * to play it in again is a flicker, not an entrance.
 */
export function mayPlayEntrance(): boolean {
  if (typeof window === "undefined") return false;
  return navigated || Boolean(document.querySelector("[data-preloader]"));
}

/**
 * Run an entrance once the preloader has lifted.
 *
 * On a hard load the preloader covers the page for its first couple of
 * seconds, and an entrance that starts on mount plays out underneath it —
 * the visitor arrives on a page that has already finished arriving. On a
 * client-side navigation there is no preloader and it runs on the next
 * frame. The preloader's own six-second safety net is matched here, so an
 * entrance can never be stranded waiting for an event that will not come.
 *
 * Returns a cleanup for the effect that called it.
 */
export function afterPreloader(run: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    run();
  };
  if (!document.querySelector("[data-preloader]")) {
    const raf = requestAnimationFrame(go);
    return () => {
      done = true;
      cancelAnimationFrame(raf);
    };
  }
  window.addEventListener("lb:loaded", go, { once: true });
  const safety = window.setTimeout(go, 6500);
  return () => {
    done = true;
    window.removeEventListener("lb:loaded", go);
    window.clearTimeout(safety);
  };
}

export { gsap, ScrollTrigger };
