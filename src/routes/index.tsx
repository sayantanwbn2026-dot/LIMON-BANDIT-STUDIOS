import { createFileRoute } from "@tanstack/react-router";
import { Hero } from "@/components/sections/Hero";
import { Featured } from "@/components/sections/Featured";
import { ProofBand } from "@/components/sections/ProofBand";
import { Services } from "@/components/sections/Services";
import { Bento } from "@/components/sections/Bento";
import { Wall } from "@/components/sections/Wall";
import { Process } from "@/components/sections/Process";
import { Journal } from "@/components/sections/Journal";
import { Rooms } from "@/components/sections/Rooms";
import { TeeRail } from "@/components/sections/TeeRail";
import { RoomFilm } from "@/components/sections/RoomFilm";
import { Numbers } from "@/components/sections/Numbers";
import { Roster } from "@/components/sections/Roster";
import { DropRail } from "@/components/sections/DropRail";
import { Testimonials } from "@/components/sections/Testimonials";
import { Faq } from "@/components/sections/Faq";
import { JoinList } from "@/components/sections/JoinList";
import { FinalCta } from "@/components/sections/FinalCta";
import { BookingEstimator } from "@/components/sections/BookingEstimator";
import { ScrollDepth } from "@/components/lb/ScrollDepth";
import { Preloader } from "@/components/lb/Preloader";
import { useHomeOrder } from "@/cms/hooks";
import { HOME_SECTIONS, type HomeSectionKey } from "@/cms/home-sections";
import { GridColsProvider } from "@/components/lb/GridRules";
import { chapterHeadFrom, chapterSeoWith, homeJsonLd } from "@/lib/seo";
import { LaunchTeaser } from "@/components/launch/LaunchTeaser";

export const Route = createFileRoute("/")({
  loader: () => chapterSeoWith("home", homeJsonLd),
  head: ({ loaderData }) => chapterHeadFrom("home", loaderData),
  component: Index,
});

/**
 * The house, top to bottom — in whatever order the CMS says.
 *
 * WHY A REGISTRY RATHER THAN JSX IN ORDER
 * The page used to be a literal stack of components, so changing the order
 * meant changing this file. It is now a map from the key an editor picks to
 * the thing that renders, and the order comes from "Home page order" in the
 * admin. Nothing else about a section changes.
 *
 * WHICH ONES ARE WRAPPED
 * `ScrollDepth` transforms its subtree, and a transformed ancestor re-bases
 * `position: sticky` against the transform instead of the viewport. So every
 * section with a sticky part — the film's stage, the rooms' pinned column,
 * the drop rail — renders bare, and only the ones that are ordinary flow get
 * the arrive-from-depth treatment. Getting this wrong does not throw; it
 * quietly breaks the pinning, which is why it is a property of the registry
 * rather than a decision made per-render.
 */
const SECTIONS: Record<HomeSectionKey, { render: () => React.ReactNode; depth: boolean }> = {
  featured: { render: () => <Featured />, depth: true },
  proof: { render: () => <ProofBand />, depth: true },
  services: { render: () => <Services />, depth: false },
  bento: { render: () => <Bento />, depth: true },
  rooms: { render: () => <Rooms />, depth: false },
  /* No depth wrapper: the rail measures its own width with a ResizeObserver
   * and lays the hangers out in pixels from it, and ScrollDepth transforms
   * its subtree — which leaves the measurement correct and everything drawn
   * from it subtly out of register. */
  tees: { render: () => <TeeRail autoplay />, depth: false },
  film: { render: () => <RoomFilm />, depth: false },
  estimator: { render: () => <BookingEstimator />, depth: true },
  numbers: { render: () => <Numbers />, depth: true },
  roster: { render: () => <Roster />, depth: true },
  drops: { render: () => <DropRail />, depth: false },
  wall: { render: () => <Wall />, depth: true },
  process: { render: () => <Process />, depth: true },
  testimonials: { render: () => <Testimonials />, depth: true },
  journal: { render: () => <Journal />, depth: true },
  faq: { render: () => <Faq />, depth: true },
  join: { render: () => <JoinList />, depth: true },
  cta: { render: () => <FinalCta />, depth: true },
};

function Index() {
  const order = useHomeOrder();

  /* Resolve the stored order against what actually exists.
   *
   * Two failure modes this has to survive, because both WILL happen:
   *
   *   A row naming a section that no longer exists in the code — an old
   *   document, or a key removed in a deploy. Dropped silently; there is
   *   nothing to render and a crash on the front page is not a reasonable
   *   answer to a stale row.
   *
   *   A section that exists in the code but is in nobody's stored order —
   *   anything shipped since the document was last saved. It is appended,
   *   but at ITS OWN default rather than switched on.
   *
   *   That distinction matters and the first version of this got it wrong.
   *   The reasoning was "a new section should never be invisible", which is
   *   true of the admin — every section in HOME_SECTIONS is always listed
   *   and always toggleable there. It is not true of the page: appending at
   *   `on: true` meant that adding a section to the registry published it
   *   to the live front page the moment it was deployed, with nobody having
   *   asked for it. Five sections went into the registry in this very
   *   commit; shipping them switched on would have been exactly that bug. */
  const chosen = order.filter((r) => r.on !== false && r.section in SECTIONS);
  const named = new Set(order.map((r) => r.section));
  const missing = HOME_SECTIONS.filter((s) => s.on && !named.has(s.key)).map((s) => ({
    section: s.key,
    on: true,
    phone: s.phone,
  }));

  /* WHERE A NEW SECTION LANDS, AND WHY IT IS NOT THE END.
   *
   * Appending was the first version and it is wrong in a way that only
   * shows up in production: the order document was saved before the section
   * existed, so a section whose whole point is to sit after the rooms
   * arrives underneath the closing call to action — on the live site, while
   * a fresh database puts it exactly where it belongs. Two different pages
   * from the same code is the worst kind of difference.
   *
   * So a section nobody has ordered yet is inserted after the nearest
   * section ABOVE it in HOME_SECTIONS that the editor still has, which is
   * the position it ships in expressed in terms of their order rather than
   * ours. Dragging it somewhere else saves a row and this never runs again. */
  const rows = [...chosen];
  for (const row of missing) {
    const shipped = HOME_SECTIONS.findIndex((s) => s.key === row.section);
    let at = rows.length;
    for (let i = shipped - 1; i >= 0; i--) {
      const above = HOME_SECTIONS[i]?.key;
      const found = rows.findIndex((r) => r.section === above);
      if (found >= 0) {
        at = found + 1;
        break;
      }
    }
    rows.splice(at, 0, row);
  }

  return (
    <>
      <Preloader />
      {/* Nav, Footer, Noise, Cursor and Lenis live in __root — mounted once
          above the router so they survive navigation. */}
      <main id="main">
        {/* Always first, never in the list. The masthead is not a section
            an editor should be able to put in the middle of the page. */}
        <Hero />
        {/* until the store opens on 1 January; removes itself after */}
        <LaunchTeaser />

        {/* WHY THE SECTIONS BELOW THE HERO DRAW ONLY THE FRAME
         *
         * Every inner page already does this — PageShell wraps its children
         * in the same provider — on the reasoning that a quarter rule
         * running beside a divider the content drew for itself is two lines
         * where the eye expects one. The front page was the exception, and
         * the exception was never measured: at 1440 the quarter and centre
         * rules crossed type in thirty-eight places, including four of the
         * room blurbs and the heading over the releases.
         *
         * The hero stays outside the provider and keeps the full drafting
         * grid. That is the one screen laid out on the quarters, with the
         * wordmark fitted to them and nothing but structure to cross, so it
         * is also the one screen where the grid is the subject rather than
         * the paper. */}
        <GridColsProvider cols="edges">
          {rows.map((row) => {
            const entry = SECTIONS[row.section as HomeSectionKey];
            if (!entry) return null;

            /* HIDDEN ON A PHONE IN CSS, NOT IN JAVASCRIPT.
             *
             * The obvious version of this reads the viewport width and returns
             * null — and breaks the page, because the server has no viewport.
             * It would render the full set, the client would render the short
             * one, and React would find a different tree than the HTML it was
             * given. `max-md:hidden` is decided by the stylesheet at paint
             * time, so both sides render identically and the phone simply
             * never pays for the section's height. */
            const phone = row.phone !== false ? "" : "max-md:hidden";

            return entry.depth ? (
              <ScrollDepth key={row.section} className={phone}>
                {entry.render()}
              </ScrollDepth>
            ) : (
              <div key={row.section} className={phone}>
                {entry.render()}
              </div>
            );
          })}
        </GridColsProvider>
      </main>
    </>
  );
}
