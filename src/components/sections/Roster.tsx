import { RailMeter } from "@/components/lb/RailMeter";
import { useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { Section, Eyebrow } from "@/components/lb/Section";
import { WordReveal } from "@/components/lb/Reveal";
import { ensureGsap, prefersReducedMotion } from "@/lib/motion";
import { CmsImage } from "@/components/lb/CmsImage";
import { useReleases, useSection, useWords } from "@/cms/hooks";

export function Roster() {
  const copy = useSection("home", "roster");
  const w = useWords("home");
  const releases = useReleases();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const gsap = ensureGsap();
    if (!gsap || prefersReducedMotion()) return;
    /* Tablet and up only. The scrub lifts each card as it rises up the
     * screen, which is an effect about a vertical stack — and on a phone
     * this is a sideways rail, where every card sits at the same height
     * and would all lift at once, off-rail cards included. */
    const mm = gsap.matchMedia(el);
    mm.add("(min-width: 768px)", () => {
      el.querySelectorAll<HTMLElement>("[data-release]").forEach((card, i) => {
        gsap.fromTo(
          card,
          { y: 70, scale: 0.94, opacity: 0.4, filter: "blur(4px)" },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            filter: "blur(0px)",
            ease: "none",
            scrollTrigger: {
              trigger: card,
              start: "top bottom",
              end: `top ${62 + (i % 2) * 6}%`,
              scrub: 0.8,
            },
          },
        );
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <Section tone="dark" className="py-[96px]">
      <div className="section-head">
        <div className="md:col-span-1">
          <Eyebrow>{copy.eyebrow}</Eyebrow>
        </div>
        <div className="md:col-span-2">
          <WordReveal as="h2" className="t-h2 text-text" text={copy.heading} />
        </div>
        <div className="flex items-end md:col-span-1 md:justify-end">
          <Link
            to="/label"
            className="group flex items-center gap-3 border border-line px-6 py-4 transition-colors duration-300 hover:border-acid-type"
          >
            <span className="t-eyebrow text-text">{w.rosterCta}</span>
            <ArrowRight size={15} className="text-acid-type lb-arrow" />
          </Link>
        </div>
      </div>

      {/* A swipe rail on phones (see .rail-mobile): six cards at 420–560px
       * each stacked to over 3,000px, the tallest section on the page.
       * One uniform height in the rail, because mixed heights side by side
       * read as a layout fault rather than a rhythm. */}
      <div
        ref={ref}
        className="rail-mobile mt-16 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
        style={{ ["--rail-h" as string]: "400px" }}
      >
        {releases.map((r) => (
          <Link
            key={r.title}
            to="/label"
            data-release
            data-cursor="play"
            /* The card's height is a minimum, not a fixed size: cards that
             * share a row stretch to the tallest, so their captions sit on
             * one line. Two side by side at 460 and 420 ended 40px apart.
             * Phones keep the rail's uniform height (.rail-mobile). */
            className={`ui-card group relative block overflow-hidden sm:min-h-[var(--card-h)] ${r.span}`}
            style={{ ["--card-h" as string]: cardHeight(r.height) }}
          >
            <CmsImage
              src={r.cover}
              sizes="(max-width: 767px) 100vw, 33vw"
              alt={r.alt}
              className="chroma absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
              style={{ transitionTimingFunction: "cubic-bezier(0.16,1,0.3,1)" }}
            />
            <span
              aria-hidden="true"
              className="absolute left-0 top-0 h-[20px] w-[20px] border-l border-t border-acid-type"
            />
            <div
              className="absolute inset-x-0 bottom-0 border-t border-line p-5"
              style={{ background: "var(--scrim)" }}
            >
              <div className="t-label text-mute">
                {r.genre} · {r.runtime} · {r.year}
              </div>
              <div className="mt-3 flex items-center justify-between gap-4">
                <span className="font-display text-[18px] font-bold uppercase leading-none tracking-[-0.02em] text-text">
                  {r.artist}
                </span>
                <ArrowUpRight size={18} className="shrink-0 text-acid-type" />
              </div>
              <div className="mt-1 font-ui text-[12px] text-mute">{r.title}</div>
            </div>
          </Link>
        ))}
      </div>
      <RailMeter />
    </Section>
  );
}

/** "h-[460px]" (the CMS's layout hint) as a length, 440px if unreadable. */
function cardHeight(hint: string | undefined): string {
  const m = /(\d+)px/.exec(hint ?? "");
  return m ? `${m[1]}px` : "440px";
}
