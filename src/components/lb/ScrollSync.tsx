import { useEffect } from "react";
import { ensureGsap, ScrollTrigger } from "@/lib/motion";

/**
 * Keeps every scroll trigger on the site in step with the page.
 *
 * A ScrollTrigger measures where its element is ONCE — when it is created
 * — and then trusts that number until something tells it otherwise. It
 * listens for a window resize and nothing else. Every other way a page
 * changes height is invisible to it:
 *
 *   The fonts swap. Display faces here are heavier than the fallback and
 *   headings re-wrap, which moves everything below them.
 *
 *   Images and video decode. A poster frame landing moves a section.
 *
 *   The preloader releases. It holds the page with `overflow: hidden` on
 *   the body, so every trigger created while it is up measured against a
 *   document one screen tall. That is not a small error: it is all of
 *   them, wrong, on the first page a visitor sees.
 *
 *   The CMS answers. Sections render from the committed seed first and
 *   re-render when the live document arrives, and live copy is not the
 *   same number of lines as the seed.
 *
 *   A pinned section creates its spacer, which inserts a screen or so of
 *   height into the middle of the document.
 *
 * A stale trigger is not a crash, which is why this is easy to miss: the
 * page simply starts doing its arrivals and departures at the wrong
 * moment — a section fading out while you are still reading it, a row
 * revealing itself three hundred pixels after you got there — and it
 * reads as the scrolling being broken rather than as a measurement being
 * out of date.
 *
 * So: refresh on each of those, and on anything else that changes the
 * height of the document, via one observer on the body.
 *
 * It is mounted unconditionally, beside the reveal and the rules rather
 * than inside the smooth-scroll component where this logic used to live.
 * Smooth scrolling is a CMS switch an editor can turn off; the triggers
 * are not, and they need re-measuring either way.
 */

/** Below this a height change is a scrollbar or a rounding artefact. */
const SLOP = 4;
/** Long enough for a burst of changes to finish, short enough to be unseen. */
const SETTLE_MS = 150;
/** How still the page has to be before a refresh is allowed to happen. */
const QUIET_MS = 250;

export function ScrollSync() {
  useEffect(() => {
    if (!ensureGsap()) return;

    let timer = 0;
    let height = document.documentElement.scrollHeight;
    let lastScroll = 0;

    /**
     * NEVER UNDER A MOVING FINGER.
     *
     * A refresh re-measures every trigger on the page and re-seats every
     * pin. Done while the page is still, nobody sees it. Done mid-scroll,
     * the pinned section is re-anchored between one frame and the next and
     * the page visibly jumps — and the things that trigger a refresh are
     * exactly the things that happen mid-scroll: an image decoding as it
     * comes into view, a video's poster landing, a section re-rendering
     * when its live copy arrives.
     *
     * So a refresh that comes due during a scroll waits, and keeps waiting,
     * until the page has been still for a moment. Nothing is lost by being
     * late: the measurements it is correcting only matter to triggers the
     * visitor has not reached yet.
     */
    const run = () => {
      if (performance.now() - lastScroll < QUIET_MS) {
        timer = window.setTimeout(run, QUIET_MS);
        return;
      }
      height = document.documentElement.scrollHeight;
      ScrollTrigger.refresh();
    };

    const refresh = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(run, SETTLE_MS);
    };

    const onScroll = () => {
      lastScroll = performance.now();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    window.addEventListener("load", refresh);
    window.addEventListener("lb:loaded", refresh);
    if ("fonts" in document) void document.fonts.ready.then(refresh).catch(() => {});

    /* The height is compared rather than the observer trusted, because a
     * refresh can itself change the document's height — pin spacers are
     * re-measured by the very call this would be reacting to — and two
     * sides of that feedback with no threshold between them is a loop. */
    const observer = new ResizeObserver(() => {
      if (Math.abs(document.documentElement.scrollHeight - height) < SLOP) return;
      refresh();
    });
    observer.observe(document.body);

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("load", refresh);
      window.removeEventListener("lb:loaded", refresh);
    };
  }, []);

  return null;
}
