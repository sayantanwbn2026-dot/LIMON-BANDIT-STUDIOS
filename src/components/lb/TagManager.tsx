import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useMarketing } from "@/cms/hooks";

/**
 * Google Tag Manager, switched on by pasting a container id into the admin.
 *
 * GTM is a container, not a tag: once this is live, everything else a
 * marketer wants — GA4, a Meta pixel, conversion events, a remarketing tag —
 * is added inside GTM's own interface and needs no further deploy. That is
 * the whole reason to install it rather than wiring each tool in by hand.
 *
 * WHY THIS LOADS FROM THE CLIENT RATHER THAN THE DOCUMENT HEAD
 *
 * The usual snippet goes in <head> so tags fire as early as possible. Here
 * it runs after hydration instead, for two reasons that matter more than
 * those milliseconds:
 *
 *   The admin is excluded. Staff editing the site are not visitors, and a
 *   fortnight of someone rearranging the shop would land in the same
 *   funnels and conversion numbers the marketing is being judged on. The
 *   existing page-view counter excludes /admin for exactly this reason and
 *   this follows it.
 *
 *   It is off until somebody asks for it. No id in the CMS, no script, no
 *   request to Google, no cookie. A site that ships with an empty container
 *   id is a site that loads a third party for nothing.
 *
 * The <noscript> iframe from Google's standard snippet is deliberately not
 * here: it only does anything when scripts are off, and with scripts off
 * this component never runs either way.
 *
 * ONE THING TO KNOW BEFORE SWITCHING IT ON: the page-view counter in the
 * admin is cookie-free by design — a session id that dies with the tab and
 * a referrer reduced to a host. GTM is not. Whatever is loaded through it
 * will usually set cookies and will usually need consent from visitors in
 * the UK and EU. That is a decision for the business, which is why it is a
 * field somebody has to fill in rather than something that ships on.
 */

/** A container id looks like GTM-XXXXXX — anything else is a typo. */
const SHAPE = /^GTM-[A-Z0-9]{4,10}$/i;

export function TagManager() {
  const marketing = useMarketing();
  const id = marketing.gtm?.trim();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const admin = path.startsWith("/admin");

  useEffect(() => {
    if (!id || admin) return;
    if (!SHAPE.test(id)) {
      if (import.meta.env?.DEV) {
        console.warn(
          `[limon] Tag Manager id "${id}" does not look like a container id (GTM-XXXXXX). Not loading it.`,
        );
      }
      return;
    }
    /* Already installed — a client-side navigation re-runs this effect and
     * a second container would double every event it reports. */
    if (document.getElementById("lb-gtm")) return;

    const w = window as unknown as { dataLayer?: unknown[] };
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });

    const s = document.createElement("script");
    s.id = "lb-gtm";
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(s);
  }, [id, admin]);

  return null;
}
