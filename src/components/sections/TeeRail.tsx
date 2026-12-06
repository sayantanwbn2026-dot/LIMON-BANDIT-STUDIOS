import { useEffect, useMemo, useRef } from "react";
import { Eyebrow, MarginNotes } from "@/components/lb/Section";
import { BoundaryRule, GridRules } from "@/components/lb/GridRules";
import { GhostLink } from "@/components/lb/Buttons";
import { CtaRow } from "@/components/lb/CtaRow";
import { GarmentRail, type RailGarment } from "@/components/shop/GarmentRail";
import { resolveImage } from "@/cms/media";
import { images } from "@/generated/images";
import { ensureGsap, prefersReducedMotion } from "@/lib/motion";
import { useLook, useRail, useSection, useWords, type RailDoc } from "@/cms/hooks";
import type { PageKey } from "@/cms/schema";

/**
 * THE TEE RAIL — the house's shirts, hanging.
 *
 * The one section on this site where you handle the goods rather than read
 * about them. What hangs on it is chosen in the CMS, under Shop & pricing →
 * Featured merchandise, up to ten pieces with a front and a back; everything
 * else in the shop stays in the grid it always was.
 *
 * It appears twice — under the shop's masthead, and on the front page after
 * the rooms — and both are the same component reading the same document, so
 * the rail cannot drift between the two places it is seen.
 *
 * IT IS EXACTLY ONE SCREEN TALL, AND THAT IS THE WHOLE LAYOUT.
 *
 * Everything the section has to say — the heading, the rail, the
 * controls — fits inside one viewport at every size, because a
 * section whose job is "pick a shirt up and look at it" fails the moment
 * you have to scroll inside it to see the bottom of the shirt. So the
 * section is `100svh` (small viewport units: the phone toolbar is in and
 * out as you scroll, and `vh` would size the page to a chrome state that is
 * not on screen), the heading and the caption take what they need, and the
 * rail is handed the rest and sizes its garments to fit it.
 */

/** A stored image value as a URL an <img> or a CSS mask can load. */
function photoUrl(value: unknown): string | undefined {
  const r = resolveImage(value);
  if (r.kind === "url") return r.url;
  if (r.kind === "manifest") return images[r.key].fallback;
  return undefined;
}

function toGarment(piece: RailDoc): RailGarment {
  const front = photoUrl(piece.front);
  return {
    id: piece.id,
    name: piece.title,
    by: piece.by,
    price: piece.price,
    compareAt: piece.compareAt,
    blurb: piece.blurb,
    details: (piece.details ?? []).filter(Boolean),
    image: front,
    /* A piece printed on one side has no back photograph, and turning it
     * around should show the shirt again rather than a hole. */
    backImage: photoUrl(piece.back) ?? front,
    productId: piece.product?.trim() || undefined,
    gone: piece.gone,
  };
}

export function TeeRail({
  /** the front page turns them in sequence; the shop waits to be touched */
  autoplay = false,
  index = "11",
  /* Which page's section copy to read. The rail is on two pages and they
   * are not saying the same thing: the front page is introducing the shop,
   * the shop is introducing the run. Same component, two documents. */
  page = "home",
}: {
  autoplay?: boolean;
  index?: string;
  page?: PageKey;
}) {
  const pieces = useRail();
  /* Look & feel → "Sections can hold the page". */
  const holds = useLook().holds !== false;
  const copy = useSection(page, "tees");
  const w = useWords("home");
  const root = useRef<HTMLElement>(null);

  /* Ten is the ceiling the admin enforces; slicing here as well means a
   * document saved before that ceiling existed, or edited around it, still
   * renders a rail somebody can use. */
  const garments = useMemo(() => pieces.slice(0, 10).map(toGarment), [pieces]);
  const hanging = garments.length > 0;

  /**
   * THE RAIL HOLDS THE PAGE FOR ONE SCROLL.
   *
   * Pinned at the top of the viewport for most of a screen's worth of
   * scrolling, so the section arrives, stops, and is still there when your
   * hand comes back for the next flick. Without it the rail is something
   * you pass: at a laptop's scroll speed a 100svh section is a third of a
   * gesture, and a row of shirts you can handle is worth more than a third
   * of a gesture.
   *
   * A MOUSE ONLY, NOT A WIDTH. Pinning on a phone fights the browser's own
   * address-bar collapse and the inertia of a touch scroll, and the rail is
   * already one garment at a time there — the thing pinning buys on a
   * desktop is already true on a phone.
   *
   * `min-width` alone was not enough to say that. A phone held sideways is
   * 812 points wide, so it passed the test and got the hold, on a screen
   * 375 points tall where this section is 520. `hover` and `pointer`
   * describe the input rather than the glass, which is what the rule means.
   *
   * It pins and does nothing else on purpose. The section is not a
   * scroll-scrubbed animation; it is a rail that stays put long enough to
   * be used, and anything moving under a finger that is not moving is the
   * page taking the controls off the visitor.
   */
  useEffect(() => {
    const el = root.current;
    if (!el || !hanging || !holds) return;
    const gsap = ensureGsap();
    if (!gsap || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      void import("gsap/ScrollTrigger").then(({ ScrollTrigger }) => {
        ScrollTrigger.matchMedia({
          /* Not width alone — see the note on the hold, below. A phone in
           * landscape is 812 points wide and would otherwise pin. */
          "(min-width: 768px) and (hover: hover) and (pointer: fine)": () => {
            ScrollTrigger.create({
              trigger: el,
              start: "top top",
              /* 40% of a screen, not 70%.
               *
               * Nothing moves while the rail is held — that is the point,
               * it is a shelf you get a moment with — and a hold where
               * nothing moves is only tolerable while it is short. At 70%
               * it was 630px on a 900px screen, about six notches of a
               * wheel with the page refusing to answer any of them, and
               * the section after it then arrived all at once. 40% is
               * still unmistakably a stop, and it is one gesture to clear
               * rather than several. */
              end: "+=40%",
              pin: true,
              pinSpacing: true,
              invalidateOnRefresh: true,
            });
          },
        });
      });
    }, el);
    return () => ctx.revert();
  }, [hanging, holds]);

  /* Nothing to hang, nothing to draw. A rail with no shirts on it is a
   * horizontal line and forty vertical pixels of confusion. */
  if (!hanging) return null;

  return (
    <section
      id="tees"
      ref={root}
      /* h-svh, not min-h: the point is that it is exactly one screen, and a
       * min- would let a long garment name push it to one and a bit. */
      className="relative flex h-svh min-h-[520px] w-full flex-col overflow-hidden bg-surface"
    >
      <BoundaryRule tone="dark" className="top-0" />
      <GridRules tone="dark" />
      <MarginNotes index={index} name="The Rail" />

      {/* The room behind the rail: a pool of light above it, falling away to
          nothing at the floor. Same stage light as the rooms and the
          preloader, so the shirts hang in the same building. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            "radial-gradient(90% 55% at 50% 0%, color-mix(in oklab, var(--accent) 7%, transparent), transparent 70%)",
        }}
      />

      {/* THE NAVBAR IS FIXED AND THIS SECTION STARTS AT THE TOP OF THE
          VIEWPORT, so without --nav-h the heading sits directly under the
          logotype with nothing between them — and when the section is
          pinned it stays there, which turns a near-miss into a stare. The
          bar's own height is the right distance to clear, plus air on top
          of it so the heading reads as the start of something rather than
          as a line that just escaped the navigation. */}
      <div
        className="relative z-[2] flex min-h-0 flex-1 flex-col pb-[clamp(20px,4vh,56px)]"
        style={{ paddingTop: "calc(var(--nav-h) + clamp(20px, 4vh, 56px))" }}
      >
        <div className="shell flex shrink-0 flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <Eyebrow tone="dark">{copy.eyebrow}</Eyebrow>
            <h2 className="t-h2 mt-4 max-w-[16ch] text-text">{copy.heading}</h2>
          </div>
          <p className="hidden max-w-[38ch] font-ui text-[13px] leading-[1.6] text-mute md:block">
            {copy.standfirst}
          </p>
          {/* On the front page (autoplay) the rail is a door into the shop,
              so it gets the house button; on the shop page it already IS the
              shop, and a link to the page you are on stays a quiet one. */}
          {autoplay ? (
            <CtaRow
              className="w-full sm:w-auto"
              primary={{ label: w.teesCtaPrimary, to: "/shop" }}
            />
          ) : (
            <GhostLink label={w.dropsCatalogue} to="/shop" className="text-mute" />
          )}
        </div>

        {/* The rail runs the full measure of the page rather than the text
            column: it is furniture, and furniture meets the walls. `min-h-0`
            is what lets it shrink — without it a flex child refuses to go
            below its content height and the garments push the caption off
            the bottom of the screen, which is the bug this layout exists to
            prevent. */}
        <div className="mt-[clamp(14px,2.5vh,44px)] min-h-0 w-full flex-1">
          <GarmentRail items={garments} autoplay={autoplay} caption={copy.standfirst} />
        </div>
      </div>
    </section>
  );
}
