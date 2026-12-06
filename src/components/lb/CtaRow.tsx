import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

/**
 * The house's call to action, as a row: one acid button for the thing the
 * section exists to sell, and optionally one outlined button for the next
 * step.
 *
 * WHY THIS EXISTS. Mapped section by section, the home page carried an acid
 * button in its first screen and its last, and nothing in the ten thousand
 * pixels between them but small uppercase text links — the rooms, the tee
 * rail and the label's output each ended without a single thing to press.
 * About and Journal had none at all. This is the hero's button (same height,
 * same type, same arrow), so a call to action looks the same wherever it
 * turns up.
 *
 * One acid button per row, never two: the colour only means "this one" while
 * it is rare (Von Restorff). The outline is the second choice. Full width
 * on a phone, where it is a thumb target; side by side from sm up.
 */

export type CtaLink = { label: string; to: string };

const base =
  "group inline-flex h-[56px] w-full items-center justify-between transition-colors duration-300 sm:w-[240px] md:h-[54px]";

function Body({ label, solid }: { label: string; solid: boolean }) {
  const ink = solid ? "text-accent-text" : "text-text";
  return (
    <>
      <span className={`pl-6 font-ui text-[12px] font-bold uppercase tracking-[0.14em] ${ink}`}>
        {label}
      </span>
      <ArrowRight
        size={16}
        aria-hidden="true"
        className={`lb-arrow mr-6 ${solid ? ink : "text-acid-type"}`}
      />
    </>
  );
}

function One({ link, solid }: { link: CtaLink; solid: boolean }) {
  const cls = solid
    ? `${base} bg-acid hover:bg-acid-dim`
    : `${base} border border-line-strong hover:border-acid-type`;
  if (/^https?:\/\//i.test(link.to)) {
    return (
      <a href={link.to} target="_blank" rel="noreferrer" className={cls}>
        <Body label={link.label} solid={solid} />
      </a>
    );
  }
  /* "/contact?intent=booking" — the router takes the query separately */
  const [path, qs] = link.to.split("?");
  const search = qs ? Object.fromEntries(new URLSearchParams(qs)) : undefined;
  return (
    <Link to={path} search={search} className={cls}>
      <Body label={link.label} solid={solid} />
    </Link>
  );
}

export function CtaRow({
  primary,
  secondary,
  className = "",
}: {
  primary: CtaLink;
  secondary?: CtaLink;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-3 sm:flex-row ${className}`}>
      <One link={primary} solid />
      {secondary ? <One link={secondary} solid={false} /> : null}
    </div>
  );
}
