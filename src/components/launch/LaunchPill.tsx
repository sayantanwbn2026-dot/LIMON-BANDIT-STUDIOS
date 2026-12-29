import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useLaunch } from "@/lib/launch";
import { usePlayer } from "@/lib/player";

/**
 * A small countdown that follows the visitor round the site until the store
 * opens: bottom left, out of the way of the cart and the toasts, lifted above
 * the docked player when a track is playing. Not on the shop (the case file
 * is the countdown), the home page (the teaser is), checkout or the admin.
 * Dismissed for the rest of the visit with its ×.
 */
const HIDE_KEY = "lb-launch-pill";

export function LaunchPill() {
  const { open, left } = useLaunch();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { track } = usePlayer();
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    try {
      setHidden(sessionStorage.getItem(HIDE_KEY) === "1");
    } catch {
      setHidden(false);
    }
  }, []);

  const away =
    path === "/" ||
    path.startsWith("/shop") ||
    path.startsWith("/checkout") ||
    path.startsWith("/admin");
  if (open || hidden || away || !left) return null;

  const two = (n: number) => String(n).padStart(2, "0");

  return (
    <div
      className="lb-pill fixed left-4 z-[9988] flex items-stretch border border-line-strong bg-surface-deep/95 shadow-[0_10px_40px_rgba(0,0,0,0.45)] md:left-6"
      style={{
        bottom: `calc(${track ? "76px" : "16px"} + env(safe-area-inset-bottom, 0px))`,
        backdropFilter: "blur(8px)",
      }}
    >
      <Link
        to="/shop"
        className="flex items-center gap-3 py-2.5 pl-4 pr-3 transition-colors duration-300 hover:bg-surface-raised"
        aria-label={`The store opens in ${left.d} days ${left.h} hours ${left.m} minutes — open the case file`}
      >
        <span className="pulse-dot h-[7px] w-[7px] shrink-0 bg-acid" />
        <span className="font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-mute">
          Store opens in
        </span>
        <span className="tnum font-display text-[15px] font-extrabold tracking-[-0.01em] text-text">
          {left.d}d {two(left.h)}:{two(left.m)}:{two(left.s)}
        </span>
      </Link>
      <button
        type="button"
        onClick={() => {
          setHidden(true);
          try {
            sessionStorage.setItem(HIDE_KEY, "1");
          } catch {
            /* private mode: hidden for this page view only */
          }
        }}
        aria-label="Hide the countdown"
        className="tap flex w-10 items-center justify-center border-l border-line text-mute transition-colors duration-300 hover:text-text"
      >
        <X size={13} />
      </button>
    </div>
  );
}
