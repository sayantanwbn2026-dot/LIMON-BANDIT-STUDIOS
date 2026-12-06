import { CtaRow, type CtaLink } from "@/components/lb/CtaRow";
import { Eyebrow } from "@/components/lb/Section";

/**
 * A page's last word before the chapter navigation: one line, and the
 * house's call-to-action row under it.
 *
 * For the pages that otherwise end without one. About and the Journal each
 * ran to their last paragraph and stopped — the reader most persuaded by the
 * founder's story, or by an entry about Room A, was left with nothing to
 * press but "next chapter". This gives them the room.
 *
 * The heading is the display face at h2 size and the band sits on the
 * page's own ground, ruled off above; the acid is in the eyebrow and the
 * button, which is where the eye should land.
 */
export function CtaBand({
  eyebrow,
  heading,
  primary,
  secondary,
}: {
  eyebrow: string;
  heading: string;
  primary: CtaLink;
  secondary?: CtaLink;
}) {
  return (
    <section className="relative w-full border-t border-line bg-surface-deep">
      <div className="shell flex flex-col gap-8 py-[clamp(64px,10vh,112px)] md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <Eyebrow tone="dark">{eyebrow}</Eyebrow>
          <h2 className="t-h2 mt-5 max-w-[18ch] text-text">{heading}</h2>
        </div>
        <CtaRow primary={primary} secondary={secondary} className="shrink-0" />
      </div>
    </section>
  );
}
