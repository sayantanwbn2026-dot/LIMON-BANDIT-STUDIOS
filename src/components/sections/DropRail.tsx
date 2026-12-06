import { useEffect, useRef } from "react";
import { Eyebrow } from "@/components/lb/Section";
import { GridRules, BoundaryRule } from "@/components/lb/GridRules";
import { MarginNotes } from "@/components/lb/Section";
import { GhostLink } from "@/components/lb/Buttons";
import { CtaRow } from "@/components/lb/CtaRow";
import { CmsImage } from "@/components/lb/CmsImage";
import { useDrops, useSection, useWords } from "@/cms/hooks";

export function DropRail() {
  const copy = useSection("home", "drops");
  const w = useWords("home");
  const drops = useDrops();
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  /**
   * THE RAIL SCROLLS SIDEWAYS. THE PAGE DOES NOT STOP.
   *
   * This section used to pin: the page froze, and your scroll was borrowed
   * to slide the rail across instead. Measured, that hold ran 1,212px —
   * by far the longest on the site, and the stretch reported again and
   * again as the scroll being broken. It is not a bug in the pinning; the
   * pinning measured correct every way it was tested. It is that a page
   * which stops answering the scroll for one and a half screens reads as
   * broken, and no amount of it being technically right changes that.
   *
   * So the rail is what it already was on a phone: a horizontal scroller
   * you push with a trackpad, a wheel, or a finger. The page keeps moving
   * the whole time. Nothing is unreachable — every record is one swipe
   * away rather than hostage to a scroll budget — and the behaviour is now
   * identical on a phone and a desktop, which is one fewer thing that can
   * be wrong on one of them.
   *
   * The progress bar below is driven from the scroller itself (see the
   * effect under this one), so it tells the truth on every device instead
   * of only on the one that had the ScrollTrigger.
   */

  /* The rail is a native scroller everywhere now, so the progress bar is
   * driven from the scroller everywhere too — one owner, one code path, no
   * media query deciding which half of the component is in charge.
   *
   * Reads are coalesced into a rAF because scroll fires far faster than
   * paint. */
  useEffect(() => {
    const tr = track.current;
    const b = bar.current;
    if (!tr || !b) return;

    let raf = 0;

    const paint = () => {
      raf = 0;
      const max = tr.scrollWidth - tr.clientWidth;
      b.style.transform = `scaleX(${max > 0 ? tr.scrollLeft / max : 0})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    tr.addEventListener("scroll", onScroll, { passive: true });
    paint();

    /* The fill depends on the track's own scrollable width, which changes
     * when the window does and when the drops themselves load. */
    const onResize = () => paint();
    window.addEventListener("resize", onResize);

    return () => {
      tr.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={root} id="drops" className="relative w-full overflow-hidden bg-surface-deep">
      <BoundaryRule tone="dark" className="top-0" />
      <GridRules tone="dark" />
      <MarginNotes index="10" name="The Drop Rail" />

      <div className="relative z-[2] flex min-h-screen flex-col justify-center py-[96px]">
        <div className="shell flex flex-wrap items-end justify-between gap-6">
          <div>
            <Eyebrow tone="dark">{copy.eyebrow}</Eyebrow>
            <h2 className="t-h2 mt-6 max-w-[18ch] text-text">{copy.heading}</h2>
          </div>
          <GhostLink label={w.dropsCatalogue} to="/label" className="text-mute" />
        </div>

        <div className="mt-12 w-full overflow-hidden">
          <div
            ref={track}
            /* snap-mandatory, not the default proximity: a loose snap on a
             * 280px card leaves it parked half off-screen as often as not.
             * scroll-padding-inline matches the track's own padding so a
             * snapped card lands on the page margin rather than flush to
             * the viewport edge, off the grid everything else sits on. */
            className="lb-drop-track flex w-full snap-x snap-mandatory gap-6 overflow-x-auto scroll-px-[var(--page-margin)] px-[var(--page-margin)]"
          >
            {drops.map((d) => (
              <article
                key={d.id}
                className="group w-[280px] shrink-0 snap-start border border-line bg-surface md:w-[340px]"
              >
                <div className="relative overflow-hidden" style={{ aspectRatio: "1 / 1" }}>
                  <CmsImage
                    src={d.image}
                    sizes="(max-width: 767px) 280px, 340px"
                    alt={`${d.title} by ${d.artist} — cover art`}
                    className="h-full w-full object-cover transition-transform duration-[700ms] group-hover:scale-[1.05]"
                    style={{
                      filter: "brightness(var(--img-brightness)) contrast(1.03) saturate(1.06)",
                    }}
                  />
                  <span className="absolute left-0 top-0 bg-surface-deep px-3 py-1 font-ui text-[10px] font-bold uppercase tracking-[0.16em] tnum text-acid-type">
                    {d.index}
                  </span>
                  <span
                    className={`absolute bottom-0 right-0 px-3 py-1 font-ui text-[10px] font-bold uppercase tracking-[0.16em] ${
                      d.status === "Out now"
                        ? "bg-acid text-accent-text"
                        : "bg-surface-deep text-mute"
                    }`}
                  >
                    {d.status}
                  </span>
                </div>
                <div className="border-t border-line p-5">
                  <h3 className="font-display text-[20px] font-extrabold uppercase leading-[1] tracking-[-0.02em] text-text">
                    {d.title}
                  </h3>
                  <p className="mt-2 font-ui text-[13px] text-mute">{d.artist}</p>
                  <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                    <span className="font-ui text-[10px] font-bold uppercase tracking-[0.14em] text-mute">
                      {d.format}
                    </span>
                    <span className="font-ui text-[10px] font-bold uppercase tracking-[0.14em] tnum text-mute">
                      {d.date}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="shell mt-12 flex items-center gap-5">
          <span className="font-ui text-[10px] font-bold uppercase tracking-[0.18em] text-mute">
            {w.dropsDrag}
          </span>
          <span className="relative h-px flex-1 bg-line">
            <span
              ref={bar}
              className="absolute inset-0 origin-left bg-acid"
              style={{ transform: "scaleX(0)" }}
            />
          </span>
          <span className="font-ui text-[10px] font-bold uppercase tracking-[0.18em] tnum text-mute">
            {String(drops.length).padStart(2, "0")} releases
          </span>
        </div>

        {/* The rail ends on something to do: buy the record (acid), or go
            and hear the rest of the label. */}
        <div className="shell mt-10">
          <CtaRow
            primary={{ label: w.dropsCtaPrimary, to: "/shop" }}
            secondary={{ label: w.dropsCtaSecondary, to: "/label" }}
          />
        </div>
      </div>
    </section>
  );
}
