import { useEffect } from "react";
import Lenis from "lenis";
import { ensureGsap, prefersReducedMotion, ScrollTrigger } from "@/lib/motion";
import { registerLenis } from "@/lib/smooth";
import { SCROLL_LERP } from "@/lib/look";

export function SmoothScroll({ lerp = SCROLL_LERP.standard }: { lerp?: number }) {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const gsap = ensureGsap();
    if (!gsap) return;

    /* The weight is an editor's choice now — Look & feel → Scroll weight —
     * because how heavy this should be is a judgement about the room the
     * site is in, not a constant. It was 0.085, below Lenis's own default
     * and far enough behind the hand to read as lag rather than weight on
     * a trackpad. Standard is 0.1. */
    const lenis = new Lenis({ lerp, wheelMultiplier: 1, smoothWheel: true });
    registerLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      registerLenis(null);
      lenis.destroy();
    };
  }, [lerp]);

  return null;
}
