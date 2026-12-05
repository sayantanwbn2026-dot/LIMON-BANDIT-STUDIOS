import { useMemo, useRef } from "react";
import { useDoc, useList } from "./content";
import { seeds } from "./seeds";
import type { PageKey } from "./schema";
import type { ImageKey } from "@/generated/images";
import { chapters as compiledChapters, type Chapter, type ChapterKey } from "@/data/routes";
import { isPlayable } from "@/lib/video";
import type { LookDoc } from "@/lib/look";
import type { PreloaderDoc } from "@/lib/preloader";
import type { ReelDoc } from "@/lib/reel";
import { pickMascot, type Mascot } from "./mascot";
import { WORDS, WORD_DOCS, type WordArea, type Words } from "./words";

/**
 * The site's read API.
 *
 * One hook per collection, each returning the same shape the old
 * `src/data/*` export returned — so wiring a component to the CMS is a change
 * of import and nothing else, and a component that has not been converted
 * still compiles and still renders.
 *
 * Every one falls back to committed seed data (see `content.tsx`), so none of
 * these can return empty and take a section down with it.
 */

/* ---------------- wording ---------------- */

/**
 * The wording for one area of the site (see words.ts), with the committed
 * default standing in for any string the stored document lacks or an
 * editor has cleared — per string, so one emptied field cannot blank a
 * button while the rest of the form is fine.
 */
export function useWords<A extends WordArea>(area: A): Words[A] {
  const doc = useDoc<Record<string, unknown> | null>(WORD_DOCS[area].key);
  return useMemo(() => {
    const base = WORDS[area] as Record<string, string>;
    const out: Record<string, string> = { ...base };
    if (doc && typeof doc === "object") {
      for (const k of Object.keys(base)) {
        const v = (doc as Record<string, unknown>)[k];
        if (typeof v === "string" && v.trim()) out[k] = v;
      }
    }
    return out as Words[A];
  }, [doc, area]);
}

/**
 * The same wording, through a ref — for an effect that runs once (open the
 * sign-in popup on arrival, seed a message box) and must read the current
 * words without re-running every time the CMS document arrives.
 */
export function useWordsRef<A extends WordArea>(area: A): { readonly current: Words[A] } {
  const w = useWords(area);
  const ref = useRef(w);
  ref.current = w;
  return ref;
}

/* ---------------- global ---------------- */

export type SiteDoc = {
  name: string;
  tagline: string;
  description: string;
  address: string[];
  phone: string;
  email: string;
  rating: string;
  url: string;
  ogImage: string;
  /** the house mascot — see `pickMascot` */
  mascot?: ImageKey | string;
  mascotAlt?: string;
};

export const useSite = () => useDoc<SiteDoc>("global.site");

export type MarketingDoc = { gtm?: string };
export const useMarketing = () => useDoc<MarketingDoc>("global.marketing");

export type SocialLink = { platform: string; handle: string; url: string };
export const useSocial = () => useList<SocialLink>("global.social");

/**
 * One social account by platform.
 *
 * Several places print the Instagram handle inline rather than as a link, and
 * before the CMS that came from a `site.instagram` string. Social accounts
 * are a managed list now — you can add YouTube without a code change — so
 * those places look the platform up instead. Returns `null` when the editor
 * has removed it, and every caller renders nothing rather than an empty
 * bracket.
 */
export function useSocialLink(platform: string): SocialLink | null {
  const all = useSocial();
  return useMemo(
    () => all.find((s) => s.platform?.toLowerCase() === platform.toLowerCase()) ?? null,
    [all, platform],
  );
}

/* Look & feel. The accent is read in the root head rather than here —
 * a custom property has to be set before the first paint — but the three
 * effects are mounts, and a mount is a React question. */
export type { LookDoc };
export type { PreloaderDoc };
export const usePreloader = () => useDoc<PreloaderDoc>("global.preloader");
export const useLook = () => useDoc<LookDoc>("global.look");

export type NavItem = { label: string; to: string };
export const useNavItems = () => useList<NavItem>("global.nav");

export type PageDoc = {
  key: string;
  index: string;
  name: string;
  to: string;
  heading: string;
  poster: { spread: string; word: string };
  standfirst: string;
  /** this page's own hero mascot; empty means the house one */
  mascot?: ImageKey | string;
  mascotAlt?: string;
  title: string;
  description: string;
};

export const usePages = () => useList<PageDoc>("global.pages");

/** One chapter by key. Falls back to the first page rather than undefined. */
export function usePage(key: string): PageDoc {
  const pages = usePages();
  return useMemo(() => pages.find((p) => p.key === key) ?? pages[0], [pages, key]);
}

/** The chapter before and after, wrapping at both ends. */
export function useNeighbours(key: string): { prev: PageDoc; next: PageDoc } {
  const pages = usePages();
  return useMemo(() => {
    const i = Math.max(
      0,
      pages.findIndex((p) => p.key === key),
    );
    const n = pages.length;
    return { prev: pages[(i - 1 + n) % n], next: pages[(i + 1) % n] };
  }, [pages, key]);
}

/* ---------------- chapters: compiled route table + CMS copy ----------------
 *
 * The page heroes, breadcrumbs, next/previous doors and the route-change
 * announcement all read the compiled chapter table in src/data/routes. The
 * CMS's "Page titles & SEO" collection has a heading, poster wordmark and
 * standfirst for every chapter — and until these hooks, only its title and
 * description were read anywhere (by seo.ts). Editing a page heading saved,
 * and changed nothing on the page.
 *
 * Each field falls back to the compiled chapter on its own, so a half-filled
 * row never renders an empty H1. `key` and `to` always come from the
 * compiled table: they are routing, not copy, and an editor retyping a path
 * would otherwise send every "next chapter" door to a 404. */
export function mergeChapter(c: Chapter, doc?: Partial<PageDoc>): Chapter {
  if (!doc) return c;
  const pick = (v: string | undefined, fb: string) => (v && v.trim() ? v : fb);
  return {
    ...c,
    index: pick(doc.index, c.index),
    name: pick(doc.name, c.name),
    heading: pick(doc.heading, c.heading),
    poster: {
      spread: pick(doc.poster?.spread, c.poster.spread),
      word: pick(doc.poster?.word, c.poster.word),
    },
    standfirst: pick(doc.standfirst, c.standfirst),
    title: pick(doc.title, c.title),
    description: pick(doc.description, c.description),
  };
}

/** Every chapter, in house order, with the editor's copy applied. */
export function useChapters(): Chapter[] {
  const pages = useDoc<unknown>("global.pages");
  return useMemo(() => {
    const rows = Array.isArray(pages) ? (pages as PageDoc[]) : [];
    return compiledChapters.map((c) =>
      mergeChapter(
        c,
        rows.find((r) => r?.key === c.key),
      ),
    );
  }, [pages]);
}

/**
 * The mascot on a chapter's hero: the page's own if it has one, the house
 * mascot otherwise. Read from the raw page rows rather than `usePage`,
 * which falls back to the first page for an unknown key — and the first
 * page's mascot standing on another page's hero would be a quiet wrong
 * answer rather than the house default.
 */
export function useHeroMascot(key: ChapterKey): Mascot {
  const site = useSite();
  const pages = useDoc<unknown>("global.pages");
  return useMemo(() => {
    const rows = Array.isArray(pages) ? (pages as PageDoc[]) : [];
    return pickMascot(
      rows.find((r) => r?.key === key),
      site,
    );
  }, [site, pages, key]);
}

/** The house mascot alone — the menu, the footer, the help card. */
export function useHouseMascot(): Mascot {
  const site = useSite();
  return useMemo(() => pickMascot(undefined, site), [site]);
}

export function useChapter(key: ChapterKey): Chapter {
  const all = useChapters();
  return useMemo(() => all.find((c) => c.key === key) ?? all[0], [all, key]);
}

/** The chapter before and after, wrapping at both ends. */
export function useChapterNeighbours(key: ChapterKey): { prev: Chapter; next: Chapter } {
  const all = useChapters();
  return useMemo(() => {
    const i = Math.max(
      0,
      all.findIndex((c) => c.key === key),
    );
    const n = all.length;
    return { prev: all[(i - 1 + n) % n], next: all[(i + 1) % n] };
  }, [all, key]);
}

export type LegalDoc = {
  slug: string;
  title: string;
  updated: string;
  standfirst: string;
  body: BodyBlock[];
};
export const useLegal = () => useList<LegalDoc>("global.legal");

export type TickerDoc = {
  proofTicker: string[];
  partners: string[];
  testimonialTicker: string[];
  ctaChecklist: string[];
  metaChips: string[];
};

export const useTickers = () => useDoc<TickerDoc>("global.tickers");

/* ---------------- section copy ---------------- */

/**
 * The eyebrow / heading / standfirst above a section.
 *
 * These were literals in the JSX of twenty-odd components, which meant the
 * one thing a client most reliably wants to reword — the words at the top
 * of a section — was the one thing the CMS could not touch.
 */
export type SectionCopy = { id: string; eyebrow: string; heading: string; standfirst: string };

const NO_COPY: SectionCopy = { id: "", eyebrow: "", heading: "", standfirst: "" };

/**
 * One section's copy, by page and id.
 *
 * Falls back **per row**, not per document. `useList` already returns the
 * whole seed array when the stored document is missing or malformed, but
 * that does not cover the likelier accident: an editor deleting one row out
 * of a list that is otherwise fine. Looking the id up in the seed as well
 * means a deleted row reverts to committed copy instead of rendering a
 * section with no heading on it.
 */
export function useSection(page: PageKey, id: string): SectionCopy {
  const rows = useList<SectionCopy>(`page.${page}.sections`);
  return useMemo(() => {
    const stored = rows.find((r) => r?.id === id);
    if (stored) return stored;
    const seeded = (seeds[`page.${page}.sections`] as SectionCopy[] | undefined)?.find(
      (r) => r?.id === id,
    );
    return seeded ?? NO_COPY;
  }, [rows, page, id]);
}

export type FaqItem = { question: string; answer: string; topic: string; home?: boolean };
export const useFaq = () => useList<FaqItem>("global.faq");

/**
 * The few questions the front page answers.
 *
 * Falls back to the top of the list when nothing is ticked, so an older
 * document with no `home` flag on any row still shows four questions rather
 * than an empty section. `HOME_FAQ_LIMIT` lives beside the hook because both
 * the section and the "and the rest are over there" line need the same number.
 */
export const HOME_FAQ_LIMIT = 4;
export function useHomeFaq(): FaqItem[] {
  const all = useFaq();
  return useMemo(() => {
    const picked = all.filter((f) => f.home);
    return (picked.length > 0 ? picked : all).slice(0, HOME_FAQ_LIMIT);
  }, [all]);
}

export function useFaqByTopic(topic: string): FaqItem[] {
  const all = useFaq();
  return useMemo(() => all.filter((f) => f.topic === topic), [all, topic]);
}

/* ---------------- about ---------------- */

export type FounderDoc = {
  quote: string;
  body1: string;
  body2: string;
  name: string;
  role: string;
  statValue: string;
  statLabel: string;
  image: ImageKey | string;
  alt: string;
};
export const useFounder = () => useDoc<FounderDoc>("page.about.founder");

export type TeamDoc = { name: string; role: string; note: string; since: string };
export const useTeam = () => useList<TeamDoc>("page.about.team");

/* ---------------- home ---------------- */

export type ServiceDoc = {
  index: string;
  title: string;
  word: string;
  description: string;
  tags: string[];
  image: ImageKey | string;
  alt: string;
  to: string;
};
export const useServices = () => useList<ServiceDoc>("page.home.services");

export type FeaturedDoc = {
  eyebrow: string;
  title: string;
  blurb: string;
  meta: string;
  image: ImageKey | string;
  /** an in-app path like /shop/p01, or a full https:// address */
  to: string;
  cta: string;
};
export const useFeatured = () => useList<FeaturedDoc>("page.home.featured");

/** One row per home-page section, in the order the page renders them. */
export type HomeOrderDoc = { section: string; on: boolean; phone?: boolean };
export const useHomeOrder = () => useList<HomeOrderDoc>("page.home.order");

/** The hero's one button. The wordmark above it is the logo, not content. */
export type HomeHeroDoc = { standfirst?: string; cta: string; to: string };
export const useHomeHero = () => useDoc<HomeHeroDoc>("page.home.hero");

export type MetricDoc = {
  label: string;
  value: number;
  decimals: number;
  unit: string;
  sentence: string;
};
export const useMetrics = () => useList<MetricDoc>("page.home.metrics");

export type WallDoc = { src: ImageKey | string; alt: string; caption: string; span?: boolean };
export const useWall = () => useList<WallDoc>("page.home.wall");

export type FilmDoc = { video: string; poster: ImageKey | string };
export const useFilm = () => useDoc<FilmDoc>("page.home.film");
/** The house reel's words and numbers — see lib/reel. */
export const useReel = () => useDoc<Partial<ReelDoc>>("page.home.reel");

export type TestimonialDoc = {
  quote: string;
  name: string;
  role: string;
  photo: ImageKey | string;
  rooms: string[];
  resultValue: string;
  resultLabel: string;
};
export const useTestimonials = () => useList<TestimonialDoc>("page.home.testimonials");

export type ProcessDoc = {
  index: string;
  title: string;
  description: string;
  thumb: ImageKey | string;
  alt: string;
};
export const useProcess = () => useList<ProcessDoc>("page.home.process");

/* ---------------- rooms ---------------- */

export type RoomDoc = {
  id: string;
  index: string;
  name: string;
  kind: string;
  image: ImageKey | string;
  blurb: string;
  specs: { k: string; v: string }[];
  rate: string;
  capacity: string;
  engineer: boolean;
  bestFor: string;
};
export const useRooms = () => useList<RoomDoc>("page.rooms.rooms");

/**
 * A numbered step — booking a room, hiring the crew, printing a run.
 * Three sections use the same shape, so they share the type rather than
 * declaring three identical ones.
 */
export type StepDoc = { k: string; t: string; d: string };

/** Label / big value / explanation. The splits block's shape, reused. */
export type TermDoc = { k: string; v: string; d: string };

export const useRoomSteps = () => useList<StepDoc>("page.rooms.steps");

export type RateDoc = {
  plan: string;
  hourly: { price: string; unit: string };
  packagePrice: { price: string; unit: string };
  qualifier: string;
  features: string[];
  note: string;
  featured: boolean;
};
export const useRates = () => useList<RateDoc>("page.rooms.rates");

/* ---------------- label ---------------- */

export type ReleaseDoc = {
  artist: string;
  title: string;
  genre: string;
  runtime: string;
  year: string;
  cover: ImageKey | string;
  alt: string;
  span: string;
  height: string;
};
export const useReleases = () => useList<ReleaseDoc>("page.label.releases");

export type TrackDoc = {
  id: string;
  title: string;
  artist: string;
  year: string;
  genre: string;
  cover: ImageKey | string;
  src: string;
};
export const useTracks = () => useList<TrackDoc>("page.label.tracks");

export type SplitDoc = TermDoc;
export const useSplits = () => useList<SplitDoc>("page.label.splits");

export type VideoDoc = {
  feature?: boolean;
  title: string;
  artist: string;
  director?: string;
  year?: string;
  runtime?: string;
  note?: string;
  cover: ImageKey | string;
  still?: ImageKey | string;
  src2160?: string;
  src1080?: string;
  src720?: string;
  embed?: string;
};
export const useVideos = () => useList<VideoDoc>("page.label.videos");

/**
 * The films on the label page: the first three ticked, in list order.
 *
 * A film with nothing to play is skipped even when ticked — a card that
 * opens onto a black screen is worse than one card fewer. And unlike the
 * home FAQ there is no fall back to "the top of the list" when nothing is
 * ticked: unticking every film is how an editor takes the section down,
 * so that has to work.
 */
export const FEATURED_VIDEO_LIMIT = 3;
export function useFeaturedVideos(): VideoDoc[] {
  const all = useVideos();
  return useMemo(
    () => all.filter((v) => v?.feature && isPlayable(v)).slice(0, FEATURED_VIDEO_LIMIT),
    [all],
  );
}

/* ---------------- shop ---------------- */

export type DropDoc = {
  id: string;
  index: string;
  title: string;
  artist: string;
  format: string;
  date: string;
  status: string;
  image: ImageKey | string;
  price: string;
  run: string;
};
export const useDrops = () => useList<DropDoc>("page.shop.drops");

export const useShopRun = () => useList<TermDoc>("page.shop.run");
export const useShopStages = () => useList<StepDoc>("page.shop.stages");

export type ProductDoc = {
  id: string;
  /** extra shots for the product page; the main `image` is always first.
   * Rows come from the CMS as `{ url }`; a bare string is accepted too, so
   * a hand-edited document does not break the page. */
  gallery?: ({ url?: string } | string)[];
  index: string;
  title: string;
  by: string;
  kind: string;
  department: string;
  price: number;
  compareAt?: number;
  image: ImageKey | string;
  blurb: string;
  sizes?: string[];
  run: string;
  stock: number;
  digital?: boolean;
};
export const useProducts = () => useList<ProductDoc>("commerce.products");

/** One piece on the featured rail. Front and back are its own photographs. */
export type RailDoc = {
  id: string;
  title: string;
  by?: string;
  front?: ImageKey | string;
  back?: ImageKey | string;
  price?: number;
  compareAt?: number;
  blurb?: string;
  details?: string[];
  product?: string;
  gone?: boolean;
};
export const useRail = () => useList<RailDoc>("commerce.rail");

export type OfferDoc = { code: string; percent: number; label: string; expires: string };
export const useOffers = () => useList<OfferDoc>("commerce.offers");

export type ShippingDoc = {
  kolkata: number;
  india: number;
  notes: { k: string; v: string; d: string }[];
};
export const useShipping = () => useDoc<ShippingDoc>("commerce.shipping");

/* ---------------- crew ---------------- */

export type CrewDoc = {
  id: string;
  name: string;
  discipline: string;
  focus: string;
  credits: string[];
  rate: string;
  status: string;
};
export const useCrew = () => useList<CrewDoc>("page.crew.crew");

export const useCrewSteps = () => useList<StepDoc>("page.crew.steps");
export const useCrewTerms = () => useList<TermDoc>("page.crew.terms");

/* ---------------- journal ---------------- */

export type BodyBlock = { kind: string; text: string; who?: string };
export type PostDoc = {
  slug: string;
  category: string;
  readTime: string;
  date: string;
  title: string;
  standfirst: string;
  image: ImageKey | string;
  alt: string;
  body: BodyBlock[];
};
export const usePosts = () => useList<PostDoc>("page.journal.posts");

export function usePost(slug: string): PostDoc | undefined {
  const posts = usePosts();
  return useMemo(() => posts.find((p) => p.slug === slug), [posts, slug]);
}

export type BeatDoc = { category: string; blurb: string };
export const useBeats = () => useList<BeatDoc>("page.journal.beats");

/* ---------------- contact ---------------- */

export type IntentDoc = { id: string; label: string };
export const useIntents = () => useList<IntentDoc>("page.contact.form");

export type HoursDoc = { k: string; v: string };
export const useHours = () => useList<HoursDoc>("page.contact.hours");

export type TravelDoc = { k: string; d: string };
export const useTravel = () => useList<TravelDoc>("page.contact.travel");
