import { useEffect, useRef, type ReactNode } from "react";
import { ensureGsap, prefersReducedMotion, ScrollTrigger } from "@/lib/motion";
import { useLook } from "@/cms/hooks";

/**
 * ScrollDepth — the camera moves, not the page.
 *
 * A section arrives from depth (0.94 → 1) and, once its work is done, the
 * camera pushes through it (1 → 1.06, dimming) to reveal the one behind.
 * Scrubbed against scroll, so it is Lenis driving the lens rather than a
 * timed animation playing at you.
 *
 * ---------------------------------------------------------------------
 * WHY THE PHASES ARE HALF A VIEWPORT, AND NOT A FRACTION OF THE PASS
 *
 * This used to be one timeline over `top bottom` → `bottom top`, with the
 * arrival taking the first fifth of that pass and the departure the last
 * fifth. The pass is the section's height PLUS a viewport, so those fifths
 * were a different number of pixels for every section on the page — and on
 * a short one they were most of the time it spent on screen. A 345px band
 * in a 690px window began fading out before it had finished arriving.
 *
 * Both phases are now anchored to the window instead:
 *
 *   arrival   top bottom → top center      (exactly half a viewport)
 *   departure bottom center → bottom top   (exactly half a viewport)
 *
 * The same distance for every section, tall or short. And they cannot
 * overlap: the arrival ends when the section's TOP reaches the middle of
 * the screen, the departure starts when its BOTTOM reaches the middle, and
 * the bottom is never above the top. That is what lets them be two
 * triggers — the single timeline existed to stop them fighting, and with
 * ranges that cannot meet there is nothing to fight about.
 *
 * WHY NOTHING FADES FROM NEARLY NOTHING ANY MORE
 *
 * The arrival used to start at 0.35 opacity. On a page this dark, a
 * section at 0.35 is a black rectangle — so the section below the one you
 * were reading was an empty void for the first few hundred pixels of
 * scroll and then, at the end of its arrival, it was suddenly there. That
 * is the "next section appears out of nowhere" the rest of this file was
 * blamed for. It starts at 0.7 now, which reads as depth rather than as
 * absence, and the departure stops at 0.4 instead of 0 for the same reason
 * at the other end: what leaves should dim, not punch a hole in the page.
 *
 * And the scrub is shorter. Scrub lag is a feature at reading speed and a
 * bug at flinging speed — the longer the catch-up, the further behind the
 * opacity is during a fast scroll, which is exactly when a visitor is most
 * likely to meet a section mid-fade.
 * ---------------------------------------------------------------------
 *
 * WHAT MUST NEVER BE WRAPPED IN THIS
 * A transformed ancestor makes `position: fixed` descendants resolve
 * against the transform instead of the viewport, which silently destroys
 * any pinned ScrollTrigger inside, and it re-bases `position: sticky` too.
 * Hero, the tee rail and DropRail are pinned; Rooms has a sticky visual.
 * All of them are deliberately left bare in the route — see index.tsx.
 *
 * Only transform and opacity are touched, so the whole thing composites on
 * the GPU and never reflows. `will-change` is toggled on the active
 * section only: leaving it on fifteen full-viewport layers costs more than
 * it saves.
 *
 * Runs at every width, with less travel on phones — see the note by the
 * matchMedia branches. An earlier version disabled it below 768px on the
 * assumption the cue would be invisible there; the opposite is true,
 * because a phone shows one section at a time and the arrival is the whole
 * frame.
 */

/** How far behind your finger the lens is allowed to run, in seconds. */
const SCRUB = 0.4;
/** Where a section comes in from, and how far it dims on the way out. */
const ARRIVE_OPACITY = 0.7;
const DEPART_OPACITY = 0.4;

export function ScrollDepth({
  children,
  className,
}: {
  children: ReactNode;
  /** Goes on the OUTER wrapper. The home page uses it to drop a section on
   * phones with `max-md:hidden`, which must land on the element that owns
   * the height — putting it on the inner, transformed child would leave
   * this wrapper standing with a collapsed box inside it. */
  className?: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const inRef = useRef<HTMLDivElement>(null);
  const outRef = useRef<HTMLDivElement>(null);
  /* Look & feel → "Sections arrive from depth". OPT IN — see the note at
   * the top of this file. Off leaves the wrappers in place and untouched,
   * so the page is an ordinary scroll with no scale and no dimming. */
  const on = useLook().depth === true;

  useEffect(() => {
    const box = boxRef.current;
    const arrive = inRef.current;
    const depart = outRef.current;
    if (!box || !arrive || !depart || !on) return;
    const gsap = ensureGsap();
    if (!gsap || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      /* Same scene at both sizes, different travel. On a phone a section
       * fills the screen, so the depth cue is MORE legible than on desktop
       * and needs less of it — 4% reads on a 390px column the way 6% reads
       * on a 1440px one. Nothing is pinned here, so unlike the hero and
       * the door flip this is safe on mobile Safari, where a pinned
       * trigger fights the URL bar resizing the viewport mid-scroll. */
      const build = (arriveScale: number, departScale: number) => () => {
        const mark = (el: Element, on: boolean) =>
          gsap.set(el, { willChange: on ? "transform, opacity" : "auto" });

        /* TWO ELEMENTS, NOT ONE. The arrival owns the outer transform and
         * the departure the inner one, so neither can ever overwrite the
         * other's scale or opacity — not on a refresh, not when the page
         * loads already scrolled past a section, not when two triggers
         * update in the same frame. They compose, which is what a camera
         * does anyway. */
        const inTl = gsap.timeline({ paused: true });
        inTl.fromTo(
          arrive,
          { scale: arriveScale, opacity: ARRIVE_OPACITY },
          { scale: 1, opacity: 1, duration: 1, ease: "power2.out" },
        );

        const outTl = gsap.timeline({ paused: true });
        outTl.to(depart, {
          scale: departScale,
          opacity: DEPART_OPACITY,
          duration: 1,
          ease: "power2.in",
        });

        /* The TRIGGER is the untransformed wrapper, never the elements
         * being scaled: a trigger that moves itself as its own animation
         * runs is a trigger measuring its own output. */
        const inSt = ScrollTrigger.create({
          animation: inTl,
          trigger: box,
          start: "top bottom",
          end: "top center",
          scrub: SCRUB,
          invalidateOnRefresh: true,
          onToggle: (self) => mark(arrive, self.isActive),
        });

        const outSt = ScrollTrigger.create({
          animation: outTl,
          trigger: box,
          start: "bottom center",
          end: "bottom top",
          scrub: SCRUB,
          invalidateOnRefresh: true,
          onToggle: (self) => mark(depart, self.isActive),
        });

        return () => {
          inSt.kill();
          outSt.kill();
          inTl.kill();
          outTl.kill();
          gsap.set([arrive, depart], { clearProps: "transform,opacity,willChange" });
        };
      };

      mm.add("(max-width: 767px) and (prefers-reduced-motion: no-preference)", build(0.96, 1.04));
      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", build(0.94, 1.06));

      return () => mm.revert();
    }, box);

    return () => ctx.revert();
  }, [on]);

  return (
    /* The clip lives on a parent that never transforms, and the scale on
     * the children inside it.
     *
     * They used to be the same element, with a comment saying the clip
     * contained the 1.06 push-through. It could not: overflow clips an
     * element's descendants, never its own transformed box. Measured at
     * 1440px, six wrappers were 1510px wide in a 1425px viewport and the
     * document was 42px wider than the screen — hidden by the page-level
     * overflow guard, but real, and inherited by every width measurement.
     * One level up, the parent clips the child's transform, which is the
     * thing the original comment meant.
     *
     * `clip` rather than `hidden` so it creates no scroll container: it is
     * the one value allowed to pair with a visible cross axis, so the
     * section still paints freely above and below while it scales. */
    <div ref={boxRef} className={className} style={{ overflowX: "clip", overflowY: "visible" }}>
      <div ref={inRef} data-depth style={{ transformOrigin: "50% 50%" }}>
        <div ref={outRef} data-depth-out style={{ transformOrigin: "50% 50%" }}>
          {children}
        </div>
      </div>
    </div>
  );
}
