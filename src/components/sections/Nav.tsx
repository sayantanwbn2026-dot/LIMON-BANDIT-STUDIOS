import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { useNavItems, useSite, useSocialLink, useWords } from "@/cms/hooks";
import { mailHref, mapsHref, telHref, waHref } from "@/lib/contact";
import { ensureGsap, prefersReducedMotion } from "@/lib/motion";
import { lockScroll, unlockScroll } from "@/lib/smooth";
import { useNavPole } from "@/lib/nav-pole";
import { HouseMascot } from "@/components/lb/HeroMascot";
import { ShopBar } from "@/components/shop/ShopBar";
import { fill } from "@/cms/words";

/** The studio name as set in Brand & contact, in the house's lettering. */
export function Logotype({ size = 18 }: { size?: number }) {
  const site = useSite();
  return (
    <span className="flex items-end">
      <span
        className="font-display font-extrabold uppercase leading-none tracking-[-0.04em]"
        style={{ fontSize: size }}
      >
        {site.name}
      </span>
    </span>
  );
}

/**
 * The hamburger is the navigation. The bar carries exactly three things:
 * logotype, theme toggle, menu button — the latter two 12px apart so they
 * read as one control cluster.
 */
export function Nav() {
  const site = useSite();
  const w = useWords("nav");
  const instagram = useSocialLink("Instagram");
  /* Home lives on the logotype, so the menu carries the rest. */
  const menuLinks = useNavItems().slice(1);
  const tel = telHref(site.phone);
  const wa = waHref(site.phone);
  const mail = mailHref(site.email);
  const maps = mapsHref(site.address);
  const actions = [
    tel ? { label: w.call, href: tel, icon: Phone, external: false } : null,
    wa ? { label: w.whatsapp, href: wa, icon: MessageCircle, external: true } : null,
    mail ? { label: w.email, href: mail, icon: Mail, external: false } : null,
  ].filter((a) => a !== null);
  const navRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  /* How far down the bar stays transparent.
   *
   * Over a hero it floats — that is the design, and the hero is built to be
   * read through it. A page with no hero starts its content immediately
   * under the bar, and floating there means the logotype sits on top of
   * whatever the page opens with (on a product page, the price). So: until
   * the hero starts passing under it (measured below) where there is a
   * hero, almost immediately where there is not.
   *
   * Read from the DOM after each navigation rather than from a list of
   * routes, because the question is "does this page open with a hero", and
   * the page itself is the only thing that knows. */
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const threshold = useRef(600);
  useEffect(() => {
    /* Not a fixed 600px. Floating is right only while nothing of the hero
     * is under the bar, and a fixed number got that wrong at both ends: on a
     * phone the whole hero is about 600px tall, so for the first screen of
     * scrolling the logotype and buttons slid across "L I M O N", the
     * wordmark and Limon — text on text — and on a desktop Limon, who rises
     * faster than the page, passed under the bar from about 170px on.
     *
     * So it is measured: where the first piece of the hero sits at rest,
     * and half of the gap between that and the bar, because Limon leaves
     * upward at up to ~1.3x the scroll. Roughly 35px on a phone, 95 on a
     * desktop. Re-measured on resize. */
    const measure = () => {
      const hero = document.querySelector("[data-hero]");
      if (!hero) {
        threshold.current = 24;
      } else {
        const bar = navRef.current?.offsetHeight ?? 64;
        const tops = [...hero.querySelectorAll("h1, [data-limon], p, a")]
          .map((e) => e.getBoundingClientRect().top + window.scrollY)
          .filter((t) => t > bar);
        const first = tops.length ? Math.min(...tops) : bar + 48;
        threshold.current = Math.max(24, Math.round((first - bar) * 0.5));
      }
      setScrolled(window.scrollY > threshold.current);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [pathname]);
  const navPole = useNavPole();

  useEffect(() => {
    const gsap = ensureGsap();
    if (!gsap || prefersReducedMotion() || !navRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        navRef.current,
        { yPercent: -100, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.8, delay: 0.2, ease: "expo.out" },
      );
    });
    return () => ctx.revert();
  }, []);

  /* The bar steps aside while you read downward and returns the moment you
   * scroll up — which is the moment you are looking for it. Never while it
   * holds focus (a keyboard user tabbing through it must not watch it leave)
   * and never in the first screen, where it is part of the hero's frame.
   * An 8px dead band stops a trackpad's jitter from flickering it. */
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > threshold.current);
      const dy = y - last;
      if (Math.abs(dy) < 8) return;
      const focusInside = navRef.current?.contains(document.activeElement) ?? false;
      setTucked(dy > 0 && y > window.innerHeight * 0.9 && !focusInside);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* On an inverted page the bar can never be transparent: the logotype and
   * burger are primary-pole, so they would sit bone-on-bone until the 600px
   * scroll threshold. Going solid immediately keeps them legible and reads
   * as a deliberate fixed bar over the chapter. */
  const solid = scrolled || navPole === "alt";

  useEffect(() => {
    if (!open) return;
    const el = menuRef.current;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (e.key !== "Tab" || !el) return;
      const items = el.querySelectorAll<HTMLElement>("a, button");
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    el?.querySelector<HTMLElement>("a")?.focus();
    lockScroll();
    return () => {
      document.removeEventListener("keydown", onKey);
      unlockScroll();
    };
  }, [open]);

  return (
    <>
      <header
        ref={navRef}
        onFocus={() => setTucked(false)}
        className="fixed inset-x-0 top-0 z-[9990] h-[var(--nav-h)]"
        style={{
          backgroundColor: solid ? "var(--nav-solid)" : "transparent",
          borderBottom: solid ? "1px solid var(--line)" : "1px solid transparent",
          backdropFilter: solid ? "blur(14px) saturate(1.2)" : "none",
          /* Inline, not from a stylesheet rule: GSAP's intro
           * tween writes `translate: none` inline on this element (it clears
           * the individual transform properties it does not own), and an
           * inline value beats any stylesheet. */
          translate: tucked && !open ? "0 -100%" : "0 0",
          transition:
            "translate 0.6s var(--ease-out-expo), background-color 0.4s var(--ease-out-expo), border-color 0.4s linear",
        }}
      >
        <div className="shell flex h-full items-center justify-between">
          <Link to="/" className="tap text-text" aria-label={fill(w.homeLink, { name: site.name })}>
            <Logotype />
          </Link>

          {/* No chapter links in the bar, at any width: the hamburger menu is
           * the navigation. The owner's call — the bar carries the logotype
           * and the three controls, and nothing else. (An inline desktop list
           * was tried and taken out.) */}

          {/* Four controls now, not two — the shop added a cart and an
              account button. Five 48px squares plus the logotype overflow a
              360pt phone (measured: the burger left the screen at 320), so
              below `sm` the controls drop to 44px and the theme toggle moves
              into the menu, where it is one tap away and nothing is lost. */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            <ShopBar />
            <button
              ref={triggerRef}
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-label={w.openMenu}
              className="group flex h-11 w-11 flex-col items-center justify-center gap-[4px] border border-line transition-colors duration-300 hover:border-acid-type sm:h-12 sm:w-12"
            >
              {/* On hover the short middle bar reaches full width and the
               * outer two draw in to meet it — the icon evening itself out
               * under the pointer, a small "yes, this opens". */}
              <span className="block h-[2px] w-[20px] bg-text transition-[width] duration-500 ease-[var(--ease-out-expo)] group-hover:w-[14px]" />
              <span className="block h-[2px] w-[14px] bg-text transition-[width] duration-500 ease-[var(--ease-out-expo)] group-hover:w-[20px]" />
              <span className="block h-[2px] w-[20px] bg-text transition-[width] duration-500 ease-[var(--ease-out-expo)] group-hover:w-[14px]" />
            </button>
          </div>
        </div>
      </header>

      <div
        ref={menuRef}
        role="dialog"
        aria-modal="true"
        aria-label={w.menuLabel}
        /* keeps the links out of the tab order while closed */
        inert={!open}
        className="lb-menu fixed inset-0 z-[9995] overflow-hidden bg-surface-deep"
        style={
          {
            /* The rows divide the viewport by this, so it has to be what is
             * actually rendered. It was a literal 6 in the stylesheet, true
             * until the About page made it 7 — at which point a seventh row
             * divided the screen by six and the menu scrolled, which is the
             * one thing that block exists to prevent. Passed from here so
             * adding a link can never silently break the fit again. */
            "--menu-count": menuLinks.length,
            clipPath: open ? "inset(0 0 0% 0)" : "inset(0 0 100% 0)",
            transition: "clip-path 0.7s var(--ease-in-out-quart)",
            pointerEvents: open ? "auto" : "none",
          } as React.CSSProperties
        }
      >
        <div className="flex h-[100svh] flex-col">
          <div className="lb-menu-header shell flex shrink-0 items-center justify-between">
            <Logotype />
            <div className="flex items-center gap-2">
              {/* The bar's toggle is hidden below `sm` to make room for the
                  cart and account controls, so it lives here on phones. */}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                aria-label={w.closeMenuLabel}
                className="t-label flex min-h-11 items-center border border-line px-4 text-mute transition-colors duration-300 hover:border-acid-type hover:text-text"
              >
                {w.closeMenu}
              </button>
            </div>
          </div>

          <nav aria-label={w.menuListLabel} className="shell flex min-h-0 flex-1 flex-col">
            {menuLinks.map((item, i) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="lb-menu-row group flex items-center justify-between border-t border-line"
                style={{
                  transitionDelay: `${i * 0.06}s`,
                  opacity: open ? 1 : 0,
                  transform: open ? "translateY(0)" : "translateY(24px)",
                  transition:
                    "opacity 0.5s var(--ease-out-expo), transform 0.5s var(--ease-out-expo)",
                }}
              >
                {/* The page you are on is set in acid. The router marks the
                 * active link itself (`data-status`, plus aria-current for
                 * screen readers), so a product page lights Shop and an
                 * article lights Journal without a list of paths here. */}
                <span className="lb-menu-link font-display font-extrabold uppercase tracking-[-0.04em] text-text transition-transform duration-300 group-hover:translate-x-4 group-data-[status=active]:text-acid-type">
                  {item.label}
                </span>
                <span className="t-label tnum text-acid-type transition-colors duration-300 group-hover:text-text">
                  <span className="hidden group-data-[status=active]:inline">{w.youAreHere} </span>
                  [0{i + 1}]
                </span>
              </Link>
            ))}
          </nav>

          <div className="lb-menu-footer shell relative flex shrink-0 items-center border-t border-line">
            <div className="lb-menu-stack flex w-full flex-wrap items-end justify-between gap-6">
              <div className="t-label space-y-1 text-mute">
                {site.address.map((l) => (
                  <div key={l}>{l}</div>
                ))}
              </div>
              {/* Links, not text. The number and the handle were printed
               * here as plain words — the one place a visitor is looking
               * for a way to reach the house, and none of it could be
               * pressed. */}
              <div className="t-label flex flex-col items-start gap-1 text-mute">
                {tel ? (
                  <a
                    href={tel}
                    className="tnum transition-colors duration-300 hover:text-acid-type"
                  >
                    {site.phone}
                  </a>
                ) : null}
                {mail ? (
                  <a href={mail} className="transition-colors duration-300 hover:text-acid-type">
                    {site.email}
                  </a>
                ) : null}
                {instagram ? (
                  <a
                    href={instagram.url}
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors duration-300 hover:text-acid-type"
                  >
                    {instagram.handle || instagram.platform}
                  </a>
                ) : null}
              </div>
            </div>

            <div className="lb-menu-compact t-label w-full items-center gap-3 text-mute">
              <span className="truncate">{site.address.join(", ")}</span>
              {tel ? (
                <>
                  <span aria-hidden="true">·</span>
                  <a
                    href={tel}
                    className="tnum shrink-0 transition-colors duration-300 hover:text-acid-type"
                  >
                    {site.phone}
                  </a>
                </>
              ) : null}
              {instagram ? (
                <>
                  <span aria-hidden="true">·</span>
                  <a
                    href={instagram.url}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 transition-colors duration-300 hover:text-acid-type"
                  >
                    {instagram.handle || instagram.platform}
                  </a>
                </>
              ) : null}
            </div>

            {/* Phones: the three ways to reach the house, as buttons a
             * thumb can hit — 48px tall, the nav's own hairline squares
             * stretched to thirds. Someone opening the menu on a phone is
             * as likely to want to call as to browse, and a number set in
             * 11px type was something to copy out by hand. */}
            {actions.length > 0 ? (
              <div className="lb-menu-actions w-full">
                <div
                  className="grid gap-2"
                  style={{ gridTemplateColumns: `repeat(${actions.length}, minmax(0, 1fr))` }}
                >
                  {actions.map((a) => (
                    <a
                      key={a.label}
                      href={a.href}
                      {...(a.external ? { target: "_blank", rel: "noreferrer" } : {})}
                      className="flex h-12 min-w-0 items-center justify-center gap-2 border border-line font-ui text-[10px] font-bold uppercase tracking-[0.12em] text-text transition-colors duration-300 active:border-acid-type active:text-acid-type"
                    >
                      <a.icon size={14} aria-hidden="true" className="shrink-0 text-acid-type" />
                      <span className="truncate">{a.label}</span>
                    </a>
                  ))}
                </div>
                {maps ? (
                  <a
                    href={maps}
                    target="_blank"
                    rel="noreferrer"
                    className="lb-menu-actions-addr tap t-label mt-3 flex items-center gap-2 text-mute transition-colors duration-300 active:text-acid-type"
                  >
                    <MapPin size={12} aria-hidden="true" className="shrink-0 text-acid-type" />
                    <span className="truncate">{site.address.slice(0, 2).join(", ")}</span>
                  </a>
                ) : null}
              </div>
            ) : null}

            <HouseMascot
              sizes="88px"
              className="lb-menu-mascot pointer-events-none absolute bottom-0 right-[var(--page-margin)] w-auto opacity-15"
            />
          </div>
        </div>
      </div>
    </>
  );
}
