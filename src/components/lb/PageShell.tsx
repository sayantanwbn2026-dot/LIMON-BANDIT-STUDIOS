import { useEffect, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { setNavPole, type NavPole } from "@/lib/nav-pole";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BoundaryRule, GridColsProvider, GridRules } from "./GridRules";
import { MarginNotes } from "./Section";
import { type Chapter, type ChapterKey } from "@/data/routes";
import { useChapter, useChapterNeighbours, useWords } from "@/cms/hooks";

/**
 * The frame every inner route sits in: header band, breadcrumb, and the
 * prev/next chapter footer that makes six documents read as one building.
 *
 * Built once, here, rather than six times slightly differently.
 */
export function PageShell({
  chapter: key,
  hero,
  pole = "primary",
  children,
}: {
  chapter: ChapterKey;
  /** Page-specific hero. Falls back to the plain band when omitted. */
  hero?: ReactNode;
  /**
   * Which pole the page's surfaces sit on. An inverted page has to declare
   * it so the fixed navbar stops being transparent over it — see nav-pole.
   */
  pole?: NavPole;
  children?: ReactNode;
}) {
  useEffect(() => {
    setNavPole(pole);
    return () => setNavPole("primary");
  }, [pole]);

  return (
    <main id="main" className="relative w-full bg-surface-deep">
      {hero ?? <DefaultHero chapter={key} />}

      {/* Below the hero an inner page is ledgers and tables with rules of
       * their own, so the drafting grid keeps only its frame there (see
       * GridCols). The hero above and the doors below keep the full grid. */}
      <GridColsProvider cols="edges">{children}</GridColsProvider>

      <ChapterNav current={key} />
    </main>
  );
}

/**
 * The original band, kept as the fallback for any page that has not been
 * given a hero of its own. Every interior page now supplies one; this exists
 * so adding a route never lands on a broken header.
 */
function DefaultHero({ chapter: key }: { chapter: ChapterKey }) {
  const c = useChapter(key);
  const w = useWords("common");

  return (
    <header className="relative w-full overflow-hidden">
      <GridRules tone="dark" />
      <MarginNotes index={c.index} name={c.name} />

      {/* 160px top: the band follows the fixed navbar, which is a chapter
          change in its own right. */}
      <div className="shell relative z-[2] pb-[96px] pt-[120px]">
        <nav aria-label={w.breadcrumb}>
          <ol className="flex flex-wrap items-center gap-2 font-ui text-[12px] font-semibold uppercase tracking-[0.16em] text-mute md:text-[10px]">
            <li>
              <Link to="/" className="tap transition-colors duration-300 hover:text-text">
                {w.breadcrumbHome}
              </Link>
            </li>
            <li aria-hidden="true" className="opacity-50">
              /
            </li>
            <li aria-current="page" className="text-text">
              {c.name}
            </li>
          </ol>
        </nav>

        {/* focus lands here on navigation — see RouteTransition */}
        <h1 data-page-h1 tabIndex={-1} className="t-h2 mt-8 max-w-[18ch] text-text outline-none">
          {c.heading}
        </h1>
        <p className="t-lead mt-6 max-w-[54ch] text-mute">{c.standfirst}</p>
      </div>

      <BoundaryRule tone="dark" ticks className="bottom-0" />
    </header>
  );
}

/** Two half-width doors: the room you came from, and the next one along. */
function ChapterNav({ current }: { current: ChapterKey }) {
  const { prev, next } = useChapterNeighbours(current);
  const w = useWords("common");

  return (
    <nav aria-label={w.chapters} className="relative w-full border-t border-line bg-surface">
      <GridRules tone="dark" />
      <div className="shell relative z-[2] grid grid-cols-1 md:grid-cols-2">
        <ChapterPanel chapter={prev} direction="prev" />
        <ChapterPanel chapter={next} direction="next" />
      </div>
    </nav>
  );
}

function ChapterPanel({ chapter: c, direction }: { chapter: Chapter; direction: "prev" | "next" }) {
  const isNext = direction === "next";
  const w = useWords("common");
  return (
    <Link
      to={c.to}
      className={`group flex flex-col gap-6 border-line py-[64px] transition-colors duration-300 hover:bg-surface-raised ${
        isNext ? "md:items-end md:border-l md:pl-10" : "md:pr-10"
      } border-t md:border-t-0`}
    >
      <span className="t-label flex items-center gap-3 text-mute">
        {!isNext && (
          <ArrowLeft
            size={14}
            className="transition-transform duration-300 group-hover:-translate-x-1"
          />
        )}
        {isNext ? w.next : w.previous}
        {isNext && <ArrowRight size={14} className="lb-arrow" />}
      </span>

      <span className={`flex items-baseline gap-4 ${isNext ? "md:flex-row-reverse" : ""}`}>
        <span className="tnum font-ui text-[11px] font-bold uppercase tracking-[0.18em] text-acid-type">
          {c.index}
        </span>
        <span
          className={`font-display text-[28px] font-extrabold uppercase leading-[1] tracking-[-0.02em] text-text transition-transform duration-300 md:text-[34px] ${
            isNext ? "group-hover:-translate-x-2" : "group-hover:translate-x-2"
          }`}
        >
          {c.name}
        </span>
      </span>
    </Link>
  );
}
