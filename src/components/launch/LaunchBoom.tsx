import { useEffect, useState } from "react";
import { takeGateSeen } from "@/lib/launch";
import { playBoom } from "@/lib/tick-audio";

/**
 * Midnight. If this tab was watching the locked shop when the clock ran
 * out, the opening goes off: a white flash, a shockwave in acid, confetti
 * thrown across the screen and "The doors are open" — then it clears and
 * the shop is underneath. A visitor arriving after midnight never sees it.
 */
export function LaunchBoom() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (!takeGateSeen()) return;
    setOn(true);
    playBoom();
    const t = window.setTimeout(() => setOn(false), 2600);
    return () => window.clearTimeout(t);
  }, []);

  if (!on) return null;
  return (
    <div className="lb-boom" role="status" aria-live="assertive">
      <span className="lb-boom-flash" />
      <span className="lb-boom-ring" />
      <span className="lb-boom-ring lb-boom-ring-2" />
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2;
        const r = 38 + (i % 6) * 9;
        return (
          <i
            key={i}
            style={{
              ["--x" as string]: `${Math.cos(a) * r}vmax`,
              ["--y" as string]: `${Math.sin(a) * r}vmax`,
              ["--r" as string]: `${(i * 47) % 360}deg`,
              background: i % 3 ? "var(--color-acid)" : "#f4f4f0",
            }}
          />
        );
      })}
      <p className="lb-boom-text">The doors are open.</p>
    </div>
  );
}
