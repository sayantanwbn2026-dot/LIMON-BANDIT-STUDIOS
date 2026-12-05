import { CmsImage } from "./CmsImage";
import { useHeroMascot, useHouseMascot } from "@/cms/hooks";
import type { ChapterKey } from "@/data/routes";

/**
 * The mascot on a hero's poster stage — whichever one the CMS says stands
 * on this chapter (see `pickMascot`).
 *
 * Only the picture lives here. The box he stands in stays in each hero, so
 * the home hero's scroll scene can keep its refs on it, and so swapping the
 * artwork can never move him: the box decides where he is, and the artwork
 * is object-contain inside it, exactly as the committed mascot always was.
 *
 * `priority` because at 52–68vh he is the largest paint on the page, so he
 * is the LCP; `sizes` tracks the box, or the browser picks a source half
 * the width he needs and he arrives soft. width/height are the committed
 * artwork's, and only reach an uploaded replacement, which has no measured
 * size of its own — the box, not the ratio, decides the layout either way.
 */
export function HeroMascot({ chapter }: { chapter: ChapterKey }) {
  const { src, alt } = useHeroMascot(chapter);
  /* The shadow is a gradient behind him, not `filter: drop-shadow()`.
   * The filter (80px of blur on a ~600px image, plus a saturate) was
   * recomputed on every frame he moved — he leaves each hero at his own
   * speed as you scroll — and it was the whole of the chapter pages' scroll
   * lag: measured on the shop at 1440x900, 4.5% slow frames with it, 0.4%
   * without. Promoting the image to its own layer made it worse (8.1%).
   * A radial gradient is painted once and moves with him for free; on the
   * near-black ground the soft dark halo reads the same. */
  return (
    <span className="relative block h-full w-full">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 46% 42% at 50% 60%, var(--limon-shadow) 0%, transparent 72%)",
        }}
      />
      <CmsImage
        src={src}
        alt={alt}
        sizes="(max-width: 767px) 90vw, (max-width: 1023px) 360px, 660px"
        priority
        width={1024}
        height={1169}
        className="relative block h-full w-full object-contain"
      />
    </span>
  );
}

/**
 * The house mascot as a faint mark — the menu, the footer, the help card.
 * Decorative, so it carries no description: he is already named by the
 * hero above, and reading him out three more times is noise.
 */
export function HouseMascot({ sizes, className }: { sizes: string; className?: string }) {
  const { src } = useHouseMascot();
  return (
    <CmsImage src={src} alt="" sizes={sizes} width={1024} height={1169} className={className} />
  );
}
