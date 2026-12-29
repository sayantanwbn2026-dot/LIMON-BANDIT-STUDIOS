import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Lock } from "lucide-react";
import { FlipClock } from "./FlipClock";
import { CmsImage } from "@/components/lb/CmsImage";
import { useProducts } from "@/cms/hooks";
import { getSupabase } from "@/lib/supabase";
import type { Left } from "@/lib/launch";

/**
 * The shop before it opens: a case file, not a "coming soon" page.
 *
 * Read top to bottom it is a small story. A countdown to midnight on
 * 1 January. A log of what someone noticed in the building over the last
 * few nights, typed out line by line as it scrolls into view. Three
 * exhibits — the real pieces, photographed, but blurred and stamped
 * classified. And one way in early: leave an address and get the key at
 * midnight, before anyone else.
 *
 * Every animation answers either the clock or the scroll, and all of it
 * stops for prefers-reduced-motion (see the lb-launch rules in styles.css).
 */

const LOG: [string, string][] = [
  ["23:14", "The print room light is still on. Third night running."],
  ["01:52", "A delivery came in. Black ink — more than a studio needs."],
  ["03:07", "Something on the rack in Room B is under a sheet."],
  ["04:40", "Nobody will say what it is. Only when."],
  ["00:00", "1 January. The doors open."],
];

export function LaunchGate({ left }: { left: Left | null }) {
  const products = useProducts().slice(0, 3);
  const log = useInView<HTMLOListElement>();
  const files = useInView<HTMLDivElement>();

  return (
    <main id="main" className="lb-launch relative w-full overflow-hidden bg-surface-deep text-text">
      {/* ---------------- the clock ----------------
       * One screen, centred: the case-file line, a headline sized to leave
       * room, the 3D board, and the way in. Sized off svh so it fits a
       * 768px laptop and a phone without scrolling to find the clock. */}
      <section className="relative flex min-h-[100svh] flex-col items-center justify-center px-5 pb-[clamp(24px,5svh,56px)] pt-[calc(var(--nav-h)+clamp(16px,4svh,40px))] text-center">
        <div aria-hidden="true" className="lb-launch-glow lb-launch-glow-centre" />
        <div aria-hidden="true" className="lb-launch-scan" />
        <div className="relative flex w-full max-w-[1200px] flex-col items-center">
          <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <span className="flex items-center gap-2">
              <span className="pulse-dot h-[7px] w-[7px] bg-acid" />
              <span className="t-label text-acid-type">Case file LB-0101</span>
            </span>
            <span className="t-label text-mute">Status: sealed</span>
          </p>

          <h1 className="lb-launch-title mt-[clamp(14px,2.6svh,28px)] font-display text-[clamp(30px,min(5.2vw,7.4svh),76px)] font-extrabold uppercase leading-[0.92] tracking-[-0.04em]">
            Something big
            <br />
            is <span className="lb-redact">coming</span>.
          </h1>

          <p className="mt-[clamp(10px,2svh,20px)] max-w-[46ch] font-ui text-[15px] leading-[1.55] text-mute md:text-[16px]">
            The store opens at midnight on 1 January. Until then, what is inside stays under the
            sheet.
          </p>

          <p className="t-label mb-[clamp(10px,2svh,18px)] mt-[clamp(22px,4.4svh,48px)] text-mute">
            The doors open in
          </p>
          <FlipClock left={left} />

          <div className="mt-[clamp(22px,4.4svh,48px)] flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
            <a
              href="#first-in"
              className="group flex h-[52px] items-center gap-3 bg-acid px-7 font-ui text-[12px] font-bold uppercase tracking-[0.14em] text-accent-text transition-colors duration-300 hover:bg-acid-dim"
            >
              Get the key at midnight
              <ArrowRight size={15} className="lb-arrow" />
            </a>
            <span className="flex items-center gap-2 font-ui text-[13px] text-mute">
              <Lock size={13} />
              01.01.2027 · 00:00 IST
            </span>
          </div>
        </div>
      </section>

      {/* ---------------- the log ---------------- */}
      <section className="relative border-t border-line py-20 md:py-28">
        <div className="shell grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="t-label text-acid-type">Intercepted · last four nights</p>
            <h2 className="t-h2 mt-5 max-w-[14ch]">What the building isn&apos;t saying</h2>
          </div>
          <ol
            ref={log.ref}
            data-on={log.seen ? "" : undefined}
            className="lb-log space-y-5 border-l border-line pl-6 md:pl-10"
          >
            {LOG.map(([t, line], i) => (
              <li key={t} className="lb-log-line flex gap-5" style={{ ["--i" as string]: i }}>
                <span
                  className={`tnum shrink-0 font-ui text-[13px] font-bold ${i === LOG.length - 1 ? "text-acid-type" : "text-mute"}`}
                >
                  {t}
                </span>
                <span
                  className={`lb-type font-ui text-[16px] leading-[1.5] md:text-[19px] ${i === LOG.length - 1 ? "font-semibold text-text" : "text-text"}`}
                >
                  {line}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------------- the exhibits ---------------- */}
      <section className="relative border-t border-line py-20 md:py-28">
        <div className="shell">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="t-label text-acid-type">Evidence</p>
              <h2 className="t-h2 mt-5 max-w-[16ch]">Three things under the sheet</h2>
            </div>
            <p className="max-w-[36ch] font-ui text-[14px] leading-[1.6] text-mute">
              Photographed for the file. Released at midnight, not a minute before.
            </p>
          </div>

          <div
            ref={files.ref}
            data-on={files.seen ? "" : undefined}
            className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-3"
          >
            {products.map((p, i) => (
              <figure
                key={p.id}
                className="lb-exhibit group relative aspect-[4/5] overflow-hidden border border-line bg-surface"
                style={{ ["--i" as string]: i }}
              >
                <CmsImage
                  src={String(p.image)}
                  alt=""
                  sizes="(max-width: 639px) 100vw, 33vw"
                  className="lb-exhibit-img absolute inset-0 h-full w-full object-cover"
                />
                <span aria-hidden="true" className="lb-exhibit-scan" />
                <span aria-hidden="true" className="lb-stamp">
                  Classified
                </span>
                <figcaption className="absolute inset-x-0 bottom-0 border-t border-line bg-surface-deep/90 p-4">
                  <span className="t-label text-acid-type">
                    Exhibit {String.fromCharCode(65 + i)}
                  </span>
                  <span className="mt-2 flex items-center gap-2">
                    <span aria-hidden="true" className="lb-bar h-[14px] w-[46%]" />
                    <span aria-hidden="true" className="lb-bar h-[14px] w-[22%]" />
                  </span>
                  <span className="sr-only">A piece from the first drop, not yet revealed.</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- first in ---------------- */}
      <FirstIn />

      <section className="border-t border-line py-14">
        <div className="shell flex flex-wrap items-center justify-between gap-6">
          <p className="max-w-[48ch] font-ui text-[14px] leading-[1.6] text-mute">
            Until then the rooms are open and the label is playing.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/rooms"
              className="flex h-12 items-center gap-3 border border-line-strong px-6 font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-text transition-colors duration-300 hover:border-acid-type"
            >
              Book a room <ArrowRight size={14} className="text-acid-type" />
            </Link>
            <Link
              to="/label"
              className="flex h-12 items-center gap-3 border border-line-strong px-6 font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-text transition-colors duration-300 hover:border-acid-type"
            >
              Hear the label <ArrowRight size={14} className="text-acid-type" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

/** Leave an address, get the key at midnight. Same insert-only list as the newsletter. */
function FirstIn() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "bad">("idle");
  const [msg, setMsg] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setState("bad");
      setMsg("That address will not reach you — check it.");
      return;
    }
    setState("busy");
    setMsg(null);
    const supabase = await getSupabase();
    if (!supabase) {
      setState("bad");
      setMsg("The list is offline for a moment. Try again shortly.");
      return;
    }
    const { error } = await supabase
      .from("offer_signups")
      .insert({ email: email.trim().toLowerCase(), source: "list", code: "LAUNCH" });
    if (error && error.code !== "23505") {
      setState("bad");
      setMsg("That did not go through. Try again in a moment.");
      return;
    }
    setState("done");
  };

  return (
    <section
      id="first-in"
      className="relative scroll-mt-[var(--nav-h)] border-t border-line bg-surface py-20 md:py-28"
    >
      <div className="shell grid gap-12 lg:grid-cols-2">
        <div>
          <p className="t-label text-acid-type">First through the door</p>
          <h2 className="t-h2 mt-5 max-w-[14ch]">Get the key at midnight</h2>
          <p className="mt-6 max-w-[42ch] font-ui text-[15px] leading-[1.6] text-mute">
            Leave an address. At 00:00 on 1 January we write to you first, before the doors open to
            everyone. Runs are small and do not come back.
          </p>
        </div>
        <div className="flex flex-col justify-end">
          {state === "done" ? (
            <div className="border border-acid-type bg-surface-raised p-8">
              <span className="t-label text-acid-type">You&apos;re on the list</span>
              <p className="mt-3 font-ui text-[15px] text-text">
                Watch your inbox at midnight on 1 January.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <label htmlFor="launch-email" className="t-label text-mute">
                Your email
              </label>
              <div
                className={`mt-3 flex items-center border-b transition-colors duration-300 focus-within:border-line-strong ${state === "bad" ? "border-acid-type" : "border-line"}`}
              >
                <input
                  id="launch-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (state === "bad") setState("idle");
                  }}
                  aria-invalid={state === "bad"}
                  aria-describedby={msg ? "launch-email-msg" : undefined}
                  placeholder="you@somewhere.in"
                  disabled={state === "busy"}
                  className="h-[56px] w-full bg-transparent font-display text-[20px] font-bold uppercase tracking-[-0.01em] text-text outline-none placeholder:text-[color:var(--placeholder)] md:text-[28px]"
                />
                <button
                  type="submit"
                  disabled={state === "busy"}
                  aria-label="Notify me at midnight"
                  className="flex h-[46px] w-[46px] shrink-0 items-center justify-center bg-acid transition-transform duration-300 hover:scale-[1.06] disabled:opacity-60"
                >
                  <ArrowRight size={18} className="text-accent-text" />
                </button>
              </div>
              {msg ? (
                <p
                  id="launch-email-msg"
                  role="alert"
                  className="mt-3 font-ui text-[13px] text-acid-type"
                >
                  {msg}
                </p>
              ) : null}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

/** True once the element has come into view — then stays true. */
function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return { ref, seen };
}
