import { chapter, type ChapterKey } from "@/data/routes";
import { site, stillDefault, SHIPPED_DEFAULTS } from "@/data/site";
import { docFrom, lastDocs, listFrom, liveDocs } from "@/cms/live";
import { HOME_FAQ_LIMIT } from "@/cms/hooks";
import { images } from "@/generated/images";

export type PageSeo = {
  title: string;
  description: string;
  /** absolute path, e.g. "/rooms" — canonicalised against site.url */
  path: string;
  /**
   * An absolute URL to treat as this page's real address, overriding the
   * one built from `path`. Set from the CMS, and only for the rare page
   * whose content also lives somewhere else; every other page is better
   * off with the derived link, which cannot drift.
   */
  canonical?: string;
  ogType?: "website" | "article" | "product";
  image?: string;
  /**
   * Keep the page out of search results. For the transactional pages —
   * checkout, order history — which are per-person, useless to a stranger,
   * and would leak a shape of the shop nobody asked to publish.
   */
  noindex?: boolean;
  /**
   * Structured data for this page — one object or several. Emitted as
   * `application/ld+json` in the head, which is what lets Google show the
   * studio's address and hours, a product's price and stock, or an article
   * as an article rather than as a blue link.
   */
  jsonLd?: object | object[];
};

/* The brand document as the editor last saved it, synchronously: `head`
 * cannot await, but every route's loader has already awaited `liveDocs()`
 * by the time its head runs (the root loader does it for all of them). */
const LEGACY_OG_IMAGE =
  "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/b1cedbea-3211-4616-a001-76f4d66bb912/id-preview-7ec2de84--81d10571-0622-4cc6-87cb-939b87a35638.lovable.app-1785234511091.png";

type SiteDoc = { name?: string; url?: string; ogImage?: string };
function liveSite() {
  const doc = docFrom<SiteDoc>(lastDocs(), "global.site");
  const url = doc.url?.trim();
  const og = doc.ogImage?.trim();
  return {
    name: doc.name?.trim() || site.name,
    url: url && /^https?:\/\//.test(url) ? url : site.url,
    /* The old seed value was a Lovable preview screenshot on a third-party
     * bucket, and the stored document still carries it because it was seeded
     * before the site had its own share image. That exact URL is treated as
     * "never chosen" so the committed image is used; anything an editor
     * actually picks still wins. */
    ogImage: og && og !== LEGACY_OG_IMAGE ? og : site.ogImage,
  };
}

/* The share image can be an absolute URL, a site path, or a key from the
 * image manifest (what the admin's image picker stores for built-in art).
 * Scrapers need an absolute URL, so all three end up as one. */
function absoluteImage(value: string, origin: string): string {
  if (/^https?:\/\//.test(value)) return value;
  const entry = (images as Record<string, { fallback: string } | undefined>)[value];
  const path = entry ? entry.fallback : value;
  return new URL(path, origin).href;
}

/* The chapters a breadcrumb may name. Only real pages: `/legal` has no page
 * of its own, so a crumb pointing at it would send a crawler to a 404. */
const CRUMBS: Record<string, string> = {
  rooms: "Rooms",
  label: "Label",
  shop: "Shop",
  crew: "Crew",
  journal: "Journal",
  about: "About",
  contact: "Contact",
};

/**
 * Home › Shop › Bandit Tee — the trail Google shows in place of a bare URL.
 * Derived from the path, so every page below the front one gets it without
 * a route having to remember to: the chapter names come from CRUMBS and the
 * page itself is named by its title less the site-name suffix.
 */
/* "Bandit Tee — Run 04 — Limon Bandit, Kolkata" → "Bandit Tee — Run 04":
 * only the trailing site-name parts go, so a name with its own dash keeps it. */
function pageName(title: string): string {
  const parts = title.split(/ — | \| /);
  while (parts.length > 1 && /limon bandit/i.test(parts[parts.length - 1])) parts.pop();
  return parts.join(" — ").trim();
}

export function breadcrumbJsonLd(path: string, title: string, origin: string) {
  const segs = path.split("?")[0].split("/").filter(Boolean);
  if (!segs.length) return undefined;
  const items: { name: string; item: string }[] = [
    { name: "Home", item: new URL("/", origin).href },
  ];
  segs.forEach((seg, i) => {
    const last = i === segs.length - 1;
    const href = new URL(`/${segs.slice(0, i + 1).join("/")}`, origin).href;
    if (!last) {
      if (CRUMBS[seg]) items.push({ name: CRUMBS[seg], item: href });
      return;
    }
    const name = i === 0 && CRUMBS[seg] ? CRUMBS[seg] : pageName(title);
    items.push({ name: name || seg, item: href });
  });
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.item,
    })),
  };
}

/** The production origin, for anything that needs absolute links. */
export function siteOrigin(): string {
  return liveSite().url;
}

/**
 * The only way a route should build its <head>.
 *
 * Every field is required, so a new page cannot quietly inherit the landing
 * page's title and description — which is what six routes were doing before
 * this existed. Canonical and og:url are derived from the path rather than
 * hand-written, so they cannot point at the wrong page.
 */
export function pageHead({
  title,
  description,
  path,
  canonical,
  ogType = "website",
  image,
  noindex,
  jsonLd,
}: PageSeo) {
  const live = liveSite();
  const url = new URL(path, live.url).href;
  /* An override only counts when it is a real absolute URL. A relative or
   * half-typed value here would point every crawler at a page that does
   * not exist — worse than the derived link it replaced — so anything
   * unparseable is ignored rather than emitted. */
  const canonicalUrl = canonical && /^https?:\/\//.test(canonical.trim()) ? canonical.trim() : url;
  const img = absoluteImage(image ?? live.ogImage, live.url);
  const crumbs = noindex ? undefined : breadcrumbJsonLd(path, title, live.url);
  const blocks = [
    ...(jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : []),
    ...(crumbs ? [crumbs] : []),
  ];
  jsonLd = blocks.length ? blocks : undefined;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      ...(noindex ? [{ name: "robots", content: "noindex, nofollow" }] : []),
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: ogType },
      { property: "og:url", content: canonicalUrl },
      { property: "og:image", content: img },
      { property: "og:site_name", content: live.name },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: img },
    ],
    links: [{ rel: "canonical", href: canonicalUrl }],
    scripts: jsonLd
      ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]).map((block) => ({
          type: "application/ld+json",
          /* JSON.stringify escapes nothing dangerous on its own: a "</script>"
           * inside any CMS string would close this tag early and the rest of
           * the document would be parsed as markup. */
          children: JSON.stringify(block).replaceAll("<", "\\u003c"),
        }))
      : undefined,
  };
}

/** Head for one of the seven house chapters, straight from src/data/routes. */
export function chapterHead(key: ChapterKey) {
  const c = chapter(key);
  return pageHead({ title: c.title, description: c.description, path: c.to });
}

/* ------------------------------------------------------------------ *
 * Making the CMS's SEO panel actually do something
 *
 * The admin has a "Page titles & SEO" collection with a search-engine
 * title and description for each of the seven chapters, and until now
 * editing them changed nothing whatsoever: every route called
 * `chapterHead()`, which reads the compiled `src/data/routes`. An editor
 * could rewrite every title, save, reload, and view-source would still
 * show the shipped text. A field that silently does nothing is worse
 * than no field, because it spends someone's afternoon.
 *
 * It has to be resolved in a `loader` rather than a hook, because `head`
 * is a static route function that runs outside React and, for a crawler,
 * has to be right in the server-rendered HTML — a `useEffect` that
 * retitles the page after hydration is invisible to every social scraper
 * and unreliable for search.
 *
 * `getSupabase()` refuses to build a client during SSR on purpose (it
 * would reach for localStorage), so the server reads over plain REST
 * instead. `cms_documents` is world-readable, so the publishable key is
 * the right credential and no service role is involved.
 *
 * The read goes through cms/live.ts — the same cached, time-limited fetch
 * that feeds the rest of the site — and every failure path returns the
 * compiled chapter. An unreachable or unseeded database must degrade to
 * the shipped copy, never to a page with no title.
 * ------------------------------------------------------------------ */

type SeoRow = {
  key: string;
  title: string;
  description: string;
  to: string;
  ogImage?: string;
  canonical?: string;
  noindex?: boolean;
  priority?: string;
  changefreq?: string;
};

/* Reads the same cached store as the rest of the site (cms/live.ts), which
 * carries the timeout, the cache and the offline fallback this used to
 * implement for itself. */
async function pageSeoRows(): Promise<SeoRow[]> {
  const docs = await liveDocs();
  const rows = docs["global.pages"];
  return Array.isArray(rows) ? (rows as SeoRow[]) : [];
}

/**
 * The loader behind every chapter route's `head`.
 *
 * Returns the CMS row for this chapter when there is one, and the
 * compiled chapter otherwise — so the shape handed to `head` is the same
 * either way and `head` never has to branch.
 */
export async function chapterSeo(key: ChapterKey): Promise<PageSeo> {
  const compiled = chapter(key);
  const fallback: PageSeo = {
    title: compiled.title,
    description: compiled.description,
    path: compiled.to,
  };

  const rows = await pageSeoRows();
  const row = rows.find((r) => r?.key === key);
  if (!row) return fallback;

  /* A half-filled row is worse than no row: an empty <title> is a real
   * ranking problem, where a stale-but-correct one is not. Each field
   * falls back on its own. */
  return {
    title: row.title?.trim() || fallback.title,
    description: row.description?.trim() || fallback.description,
    path: row.to?.trim() || fallback.path,
    /* The editor's three switches. Each is left undefined when empty so
     * `pageHead` falls through to the house answer — the share image to
     * the one in Brand & contact, the canonical to the derived URL. */
    ...(row.ogImage?.trim() ? { image: row.ogImage.trim() } : {}),
    ...(row.canonical?.trim() ? { canonical: row.canonical.trim() } : {}),
    ...(row.noindex ? { noindex: true } : {}),
  };
}

/**
 * A chapter's SEO *and* its structured data, both resolved in the loader.
 *
 * The comment on `liveSite` above claims `head` can read `lastDocs()`
 * because the loader has already awaited `liveDocs()`. That holds on the
 * server. It does not hold in the browser on the first pass after
 * hydration, where `head` is handed the server's *serialized* loaderData
 * and nothing in the client has fetched a document yet — so a JSON-LD
 * block built inside `head` was in the server's HTML and missing from the
 * client's tree. React reported a head mismatch, declined to patch it, and
 * the page quietly lost the structured data it exists to emit.
 *
 * Building it here fixes both halves: the block travels with the rest of
 * the loader's answer, so the two sides render the identical object. The
 * call is safe because `chapterSeo` has just awaited `liveDocs()` — the
 * cache `build()` reads is warm on whichever side is running.
 *
 * Routes whose structured data comes from their own `loaderData` (a
 * product, a journal entry) never had this problem and do not need this.
 */
export async function chapterSeoWith(
  key: ChapterKey,
  build: () => object | object[] | undefined,
): Promise<PageSeo> {
  const seo = await chapterSeo(key);
  const jsonLd = build();
  return jsonLd ? { ...seo, jsonLd } : seo;
}

/**
 * What a chapter route's `head` should call.
 *
 * `loaderData` is optional in the router's types — `head` also runs for
 * the pending and error states, where the loader has not resolved — and
 * a page that rendered with no title at all in those moments would be a
 * worse bug than the one this whole mechanism exists to fix. So the
 * compiled chapter answers whenever the CMS row is not there yet.
 */
export function chapterHeadFrom(key: ChapterKey, data?: PageSeo) {
  return data ? pageHead(data) : chapterHead(key);
}

/* ------------------------------------------------------------------ *
 * Search & sharing — the site-wide document
 *
 * Verification codes, the share-card handle, and the three facts that turn
 * a LocalBusiness result into a place somebody can decide to visit: what
 * it costs, when it is open, where it is. Every field is optional and
 * every field is omitted rather than emitted empty — a blank verification
 * tag fails verification, and a blank price range reads worse than none.
 * ------------------------------------------------------------------ */

export type SearchDoc = {
  verifyGoogle?: string;
  verifyBing?: string;
  twitterSite?: string;
  priceRange?: string;
  geo?: { lat?: string; lng?: string };
  hours?: { day?: string; opens?: string; closes?: string }[];
  faqRich?: boolean;
};

function liveSearch(): SearchDoc {
  return docFrom<SearchDoc>(lastDocs(), "global.search");
}

/** "@limonbandit", however the editor typed it — with or without the @. */
function handle(raw: string | undefined): string | undefined {
  const v = raw?.trim().replace(/^@+/, "");
  return v ? `@${v}` : undefined;
}

/**
 * The meta tags that belong to the site rather than to a page: the two
 * search-console verification codes, and the account a share card credits.
 *
 * Emitted once, from the root head. A verification tag repeated on every
 * page would still verify; it would also be an extra tag on every response
 * for no gain.
 */
export function searchMeta(docs: Record<string, unknown>) {
  const doc = docFrom<SearchDoc>(docs, "global.search");
  const google = doc.verifyGoogle?.trim();
  const bing = doc.verifyBing?.trim();
  const account = handle(doc.twitterSite);
  return [
    ...(google ? [{ name: "google-site-verification", content: google }] : []),
    ...(bing ? [{ name: "msvalidate.01", content: bing }] : []),
    ...(account ? [{ name: "twitter:site", content: account }] : []),
  ];
}

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

/* schema.org wants 24-hour "HH:MM". An editor typing "11am" or "11.00" is
 * being helpful in the wrong format, so the common shapes are read; what
 * is still unparseable is dropped, because a day published as midnight is
 * a wrong answer and a day left out is only a missing one. */
function clockTime(raw: string | undefined): string | undefined {
  const v = raw?.trim().toLowerCase();
  if (!v) return undefined;
  const m = v.match(/^(\d{1,2})\s*[:.]?\s*(\d{2})?\s*(am|pm)?$/);
  if (!m) return undefined;
  let hour = Number(m[1]);
  const minute = m[2] ?? "00";
  if (hour > 23 || Number(minute) > 59) return undefined;
  if (m[3] === "pm" && hour < 12) hour += 12;
  if (m[3] === "am" && hour === 12) hour = 0;
  return `${String(hour).padStart(2, "0")}:${minute}`;
}

function openingHours(doc: SearchDoc) {
  const rows = (doc.hours ?? [])
    .map((r) => ({
      day: DAYS.find((d) => d.toLowerCase() === r.day?.trim().toLowerCase()),
      opens: clockTime(r.opens),
      closes: clockTime(r.closes),
    }))
    .filter((r) => r.day && r.opens && r.closes);
  if (rows.length === 0) return undefined;
  return rows.map((r) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: `https://schema.org/${r.day}`,
    opens: r.opens,
    closes: r.closes,
  }));
}

function geoPoint(doc: SearchDoc) {
  const lat = Number(doc.geo?.lat);
  const lng = Number(doc.geo?.lng);
  /* An empty field parses to NaN and a half-filled pair would put the
   * studio in the Atlantic, so both have to be real numbers in range
   * before either is published. */
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  if (lat === 0 && lng === 0) return undefined;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return undefined;
  return { "@type": "GeoCoordinates", latitude: lat, longitude: lng };
}

/**
 * The front page's questions, as a FAQPage block.
 *
 * Only the questions the page actually renders. Google's own rule is that
 * the markup has to match what a visitor sees, and publishing the whole
 * list while the section shows four is how a site loses the rich result
 * altogether. Returns nothing when the editor has turned it off, or when
 * there is nothing worth publishing.
 */
export function faqJsonLd(): object | undefined {
  if (liveSearch().faqRich === false) return undefined;
  const all = listFrom<{ question?: string; answer?: string; home?: boolean }>(
    lastDocs(),
    "global.faq",
  );
  const picked = all.filter((f) => f.home);
  const shown = (picked.length > 0 ? picked : all)
    .slice(0, HOME_FAQ_LIMIT)
    .filter((f) => f.question?.trim() && f.answer?.trim());
  if (shown.length === 0) return undefined;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: shown.map((f) => ({
      "@type": "Question",
      name: f.question!.trim(),
      acceptedAnswer: { "@type": "Answer", text: f.answer!.trim() },
    })),
  };
}

/** The house, plus the FAQ when there is one — what the front page emits. */
export function homeJsonLd(): object[] {
  const faq = faqJsonLd();
  return faq ? [houseJsonLd(), faq] : [houseJsonLd()];
}

/* ------------------------------------------------------------------ *
 * Structured data
 *
 * Built from the CMS documents the loaders already fetched (lastDocs), so
 * an editor changing the phone number changes what Google shows, and there
 * is no second copy of the address to drift.
 * ------------------------------------------------------------------ */

type AddressDoc = { address?: string[]; phone?: string; email?: string; rating?: string };

/** Split the CMS's free-text address lines into the parts schema.org wants. */
function postalAddress(lines: string[] | undefined) {
  const rows = (lines ?? []).map((l) => l.trim()).filter(Boolean);
  if (rows.length === 0) return undefined;
  const joined = rows.join(", ");
  const postal = joined.match(/\b[1-9][0-9]{5}\b/)?.[0];
  /* Second line is "Hatibagan, Kolkata 700006" in the shipped content;
   * the city is the last word before the PIN. Anything unparseable falls
   * back to the raw lines, which is still valid — only less specific. */
  const locality = rows[1]
    ?.replace(/\b[1-9][0-9]{5}\b/, "")
    .split(",")
    .pop()
    ?.trim();
  const region = rows[2]?.split(",")[0]?.trim();
  return {
    "@type": "PostalAddress",
    streetAddress: rows[0],
    ...(locality ? { addressLocality: locality } : {}),
    ...(region ? { addressRegion: region } : {}),
    ...(postal ? { postalCode: postal } : {}),
    addressCountry: "IN",
  };
}

/**
 * Say once, in development, which contact details are still stand-ins.
 *
 * The REPLACE comments in data/site.ts are easy to read past, and two of
 * these values are invisible from the front end — the canonical URL and
 * the telephone in the structured data — so the only moment they announce
 * themselves is after launch, when a link preview points at the wrong
 * domain or a caller gets nothing. This is the warning that arrives while
 * there is still time to act on it.
 */
let warned = false;
function warnAboutDefaults(doc: { phone?: string; email?: string }, url: string) {
  if (warned || !import.meta.env?.DEV) return;
  warned = true;
  const left = [
    stillDefault("phone", doc.phone) ? `phone (${SHIPPED_DEFAULTS.phone})` : null,
    stillDefault("email", doc.email) ? `email (${SHIPPED_DEFAULTS.email})` : null,
    stillDefault("url", url) ? `url (${SHIPPED_DEFAULTS.url})` : null,
  ].filter(Boolean);
  if (left.length === 0) return;
  console.warn(
    `[limon] Still the shipped placeholder: ${left.join(", ")}. ` +
      `The phone is left out of the LocalBusiness structured data until it is real; ` +
      `the url is used for every canonical tag and og:url.`,
  );
}

/** The house itself — name, where it is, how to reach it, what it is. */
export function houseJsonLd() {
  const docs = lastDocs();
  const site = docFrom<SiteDoc & AddressDoc & { description?: string; tagline?: string }>(
    docs,
    "global.site",
  );
  const social = docs["global.social"];
  const search = liveSearch();
  const live = liveSite();
  warnAboutDefaults(site, live.url);

  return {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "MusicGroup"],
    "@id": `${live.url}#house`,
    name: live.name,
    url: live.url,
    image: absoluteImage(live.ogImage, live.url),
    ...(site.description ? { description: site.description } : {}),
    /* A number nobody answers is worse in a Google card than no number
     * at all: the card is where people tap to call, and a dead line there
     * reads as a studio that has closed. Omitted while it is still the
     * value this repo ships with — see SHIPPED_DEFAULTS. */
    ...(site.phone && !stillDefault("phone", site.phone) ? { telephone: site.phone } : {}),
    ...(site.email ? { email: site.email } : {}),
    ...(postalAddress(site.address) ? { address: postalAddress(site.address) } : {}),
    ...(search.priceRange?.trim() ? { priceRange: search.priceRange.trim() } : {}),
    ...(geoPoint(search) ? { geo: geoPoint(search) } : {}),
    ...(openingHours(search) ? { openingHoursSpecification: openingHours(search) } : {}),
    ...(Array.isArray(social) && social.length
      ? { sameAs: (social as { url?: string }[]).map((s) => s.url).filter(Boolean) }
      : {}),
  };
}

/** One journal entry, as an article rather than a page. */
export function articleJsonLd(entry: {
  title: string;
  standfirst?: string;
  date?: string;
  slug: string;
  image?: string;
}) {
  const live = liveSite();
  const url = new URL(`/journal/${entry.slug}`, live.url).href;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: entry.title,
    ...(entry.standfirst ? { description: entry.standfirst } : {}),
    ...(entry.date && /^\d{4}-\d{2}-\d{2}/.test(entry.date) ? { datePublished: entry.date } : {}),
    ...(entry.image ? { image: absoluteImage(entry.image, live.url) } : {}),
    mainEntityOfPage: url,
    url,
    publisher: { "@type": "Organization", name: live.name, url: live.url },
  };
}

/** The catalogue, so prices and "in stock" can show in search results. */
export function shopJsonLd() {
  const docs = lastDocs();
  const products = docs["commerce.products"];
  if (!Array.isArray(products) || products.length === 0) return undefined;
  const live = liveSite();

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${live.name} — the shop`,
    itemListElement: (products as Record<string, unknown>[]).slice(0, 40).map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name: String(p.title ?? ""),
        ...(p.blurb ? { description: String(p.blurb) } : {}),
        ...(p.image ? { image: absoluteImage(String(p.image), live.url) } : {}),
        ...(p.by ? { brand: { "@type": "Brand", name: String(p.by) } } : {}),
        offers: {
          "@type": "Offer",
          price: Number(p.price ?? 0),
          priceCurrency: "INR",
          availability:
            Number(p.stock ?? 0) > 0 || p.digital
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          url: new URL(`/shop/${String(p.id ?? "")}`, live.url).href,
        },
      },
    })),
  };
}

/** One product, for its own page: price, stock and what it is. */
export function productJsonLd(p: {
  id: string;
  title: string;
  blurb?: string;
  by?: string;
  image?: string;
  price: number;
  stock: number;
  digital?: boolean;
}) {
  const live = liveSite();
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    ...(p.blurb ? { description: p.blurb } : {}),
    ...(p.image ? { image: absoluteImage(p.image, live.url) } : {}),
    ...(p.by ? { brand: { "@type": "Brand", name: p.by } } : {}),
    sku: p.id,
    offers: {
      "@type": "Offer",
      price: p.price,
      priceCurrency: "INR",
      availability:
        p.stock > 0 || p.digital ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: new URL(`/shop/${p.id}`, live.url).href,
      seller: { "@type": "Organization", name: live.name },
    },
  };
}

/**
 * The studio's name as it should read in a page title, a feed or an email.
 *
 * Brand & contact stores it in capitals because the logotype is set in
 * capitals — but the logotype uppercases with CSS anyway, and in a browser
 * tab or a search result "LIMON BANDIT" shouts. An all-caps name is title-
 * cased here; anything an editor typed in mixed case is used as they typed
 * it. Reads through `docFrom`, so an empty store gives the committed name
 * rather than nothing.
 */
export function siteNameFrom(docs: Record<string, unknown>): string {
  const raw = docFrom<{ name?: string }>(docs, "global.site").name?.trim() || "Limon Bandit";
  if (raw !== raw.toUpperCase() || !/[A-Z]/.test(raw)) return raw;
  return raw
    .toLowerCase()
    .replace(/(^|[\s\-—/])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}
