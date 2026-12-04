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

    /* The weight is an editor's choice — Look & feel → Scroll weight — and
     * Standard is the house glide, 0.06 (see SCROLL_LERP). Touch input is
     * left to the device's own momentum (Lenis's default, syncTouch off),
     * which is already as smooth as a phone gets. The stylesheet Lenis
     * depends on lives in styles.css, under "Lenis". */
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
