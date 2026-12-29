import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Countdown } from "./Countdown";
import { useLaunch } from "@/lib/launch";

/**
 * The home page's word about the launch: a band straight under the hero,
 * with the countdown and one line of mystery, pointing at the case file on
 * /shop. It removes itself the moment the store opens.
 */
export function LaunchTeaser() {
  const { open, left } = useLaunch();
  if (open) return null;

  return (
    <section
      aria-label="The store opens on 1 January"
      className="lb-launch relative overflow-hidden border-y border-line bg-surface-deep"
    >
      <div aria-hidden="true" className="lb-launch-glow" />
      <div className="shell relative grid gap-10 py-16 md:py-20 lg:grid-cols-[1.1fr_1fr] lg:items-end">
        <div>
          <p className="flex items-center gap-2">
            <span className="pulse-dot h-[7px] w-[7px] bg-acid" />
            <span className="t-label text-acid-type">Incoming · 01.01</span>
          </p>
          <h2 className="mt-6 max-w-[14ch] font-display text-[clamp(34px,5.4vw,80px)] font-extrabold uppercase leading-[0.92] tracking-[-0.04em] text-text">
            Something big is <span className="lb-redact">coming</span>.
          </h2>
          <p className="mt-6 max-w-[44ch] font-ui text-[15px] leading-[1.6] text-mute md:text-[16px]">
            The store opens at midnight on 1 January. What is inside stays under the sheet until
            then.
          </p>
          <Link
            to="/shop"
            className="group mt-8 inline-flex h-14 items-center gap-3 bg-acid px-7 font-ui text-[12px] font-bold uppercase tracking-[0.14em] text-accent-text transition-colors duration-300 hover:bg-acid-dim"
          >
            Open the case file
            <ArrowRight size={15} className="lb-arrow" />
          </Link>
        </div>
        <div className="lg:justify-self-end">
          <p className="t-label mb-4 text-mute">The doors open in</p>
          <Countdown
            left={left}
            className="[&_.tnum]:!text-[clamp(40px,6.4vw,96px)] [&_.lb-colon]:!text-[clamp(26px,4vw,64px)]"
          />
        </div>
      </div>
    </section>
  );
}
