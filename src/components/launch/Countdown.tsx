import type { Left } from "@/lib/launch";

/**
 * Days, hours, minutes, seconds to the launch, in the display face.
 *
 * Each digit is keyed by its value, so only the digits that change replay
 * the tick (a short drop with a blur, see .lb-tick in styles.css): the
 * seconds move every second, the hours once an hour, which is how a real
 * departure board feels. Before the browser has its own clock the digits
 * show as dashes, so the server never renders a time the page then rewrites.
 */
export function Countdown({
  left,
  size = "lg",
  className = "",
}: {
  left: Left | null;
  size?: "lg" | "sm";
  className?: string;
}) {
  const units: [string, number | null][] = [
    ["Days", left?.d ?? null],
    ["Hours", left?.h ?? null],
    ["Min", left?.m ?? null],
    ["Sec", left?.s ?? null],
  ];
  const big = size === "lg";

  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={
        left
          ? `${left.d} days, ${left.h} hours, ${left.m} minutes until the store opens`
          : undefined
      }
      className={`flex items-start ${big ? "gap-2 sm:gap-4 md:gap-6" : "gap-2"} ${className}`}
    >
      {units.map(([label, v], i) => (
        <div key={label} className="flex items-start">
          {i > 0 ? (
            <span
              aria-hidden="true"
              className={`lb-colon font-display font-extrabold text-acid-type ${big ? "mr-2 text-[clamp(28px,7vw,104px)] leading-[0.9] sm:mr-4 md:mr-6" : "mr-2 text-[22px] leading-none"}`}
            >
              :
            </span>
          ) : null}
          <div className="flex flex-col items-start">
            <span
              aria-hidden="true"
              className={`tnum flex overflow-hidden font-display font-extrabold text-text ${big ? "text-[clamp(44px,11vw,156px)] leading-[0.9] tracking-[-0.04em]" : "text-[22px] leading-none tracking-[-0.02em]"}`}
            >
              {(v === null ? "--" : String(v).padStart(2, "0")).split("").map((ch, j) => (
                <span key={`${j}-${ch}`} className="lb-tick inline-block">
                  {ch}
                </span>
              ))}
            </span>
            {big ? <span className="t-label mt-2 text-mute md:mt-3">{label}</span> : null}
          </div>
        </div>
      ))}
    </div>
  );
}
