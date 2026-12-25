import {
  type Collection,
  type PageKey,
  text,
  area,
  num,
  image,
  video,
  audio,
  choice,
  strings,
} from "./schema";
import { HOME_SECTIONS } from "./home-sections";
import { seeds } from "./seeds";
import { WORDS, WORD_DOCS, wordLabel, type WordArea } from "./words";
import { REEL_MAX } from "@/lib/reel";

/**
 * Everything on this site that a person is allowed to change.
 *
 * One entry per stored document. The admin builds its navigation, its forms
 * and its validation from this file alone, so a new editable section is an
 * entry here and nothing else — no migration, no form component, no query.
 *
 * The image resolutions are the real intrinsic sizes of what is on the site
 * today, read out of the generated manifest. They are shown to the editor as
 * the size to supply, which is the difference between a merch photo that
 * lands crisp and one that ships soft because someone had a 400px crop to
 * hand and no way of knowing it was wrong.
 */

/* ------------------------------------------------------------------ *
 * GLOBAL — appears on every page
 * ------------------------------------------------------------------ */

const site: Collection = {
  key: "global.site",
  title: "Brand & contact",
  description:
    "The name, the address, the phone number. Used across the whole site and in search results.",
  group: "global",
  shape: "object",
  fields: [
    text("name", "Studio name", { required: true, help: "Shown in the logotype and page titles." }),
    text("tagline", "Tagline", { help: "One short line. Appears under the name." }),
    area("description", "Description", {
      rows: 2,
      required: true,
      help: "Used as the default search-engine description when a page has none of its own.",
    }),
    strings("address", "Address", {
      itemLabel: "Line",
      placeholder: "14B Sisir Bhaduri Sarani",
      help: "One line per row, in the order it should be read.",
    }),
    { kind: "tel", name: "phone", label: "Phone", required: true },
    { kind: "email", name: "email", label: "Email", required: true },
    text("rating", "Rating line", { help: 'Free text, e.g. "4.9/5 across 230+ sessions".' }),
    {
      kind: "url",
      name: "url",
      label: "Live website address",
      required: true,
      placeholder: "https://limonbandit.store",
      help: "The production domain. Used to build canonical links — get this wrong and search engines index the wrong URL.",
    },
    image(
      "ogImage",
      "Social share image",
      1200,
      630,
      "Shown when the site is linked on WhatsApp, Instagram or X.",
    ),
    image(
      "mascot",
      "Mascot",
      1024,
      1169,
      "Stands in front of the big wordmark on every page's opening screen, and appears faintly in the menu and the footer. Use a cut-out on a transparent background (PNG or WebP), about this shape — taller than it is wide, with the figure's feet at the bottom edge. Every mascot on the site, with a preview of how each one stands, is under Hero Mascot.",
    ),
    text("mascotAlt", "Mascot description", {
      help: "What the mascot looks like, in one line, for screen readers.",
    }),
  ],
};

const social: Collection = {
  key: "global.social",
  title: "Social links",
  description: "Every profile the site links out to. Leave a field empty to hide that link.",
  group: "global",
  shape: "list",
  titleField: "platform",
  itemNoun: "link",
  fields: [
    choice("platform", "Platform", [
      "Instagram",
      "YouTube",
      "Spotify",
      "Apple Music",
      "Bandcamp",
      "SoundCloud",
      "Facebook",
      "X",
      "TikTok",
      "WhatsApp",
      "Other",
    ]),
    text("handle", "Handle", { placeholder: "@limonbandit", help: "Shown as the label." }),
    {
      kind: "url",
      name: "url",
      label: "Link",
      required: true,
      placeholder: "https://instagram.com/limonbandit",
    },
  ],
};

const nav: Collection = {
  key: "global.nav",
  title: "Navigation",
  description: "The menu. Order here is the order in the menu.",
  group: "global",
  shape: "list",
  titleField: "label",
  itemNoun: "menu item",
  fields: [
    text("label", "Label", { required: true }),
    text("to", "Links to", { required: true, mono: true, placeholder: "/rooms" }),
  ],
};

const tickers: Collection = {
  key: "global.tickers",
  title: "Ticker lines",
  description: "The scrolling strips of text. Each row is one line in the loop.",
  group: "global",
  shape: "object",
  fields: [
    strings("proofTicker", "Facts strip", { itemLabel: "Line", help: "Runs under the hero." }),
    strings("partners", "Partner names", { itemLabel: "Partner" }),
    strings("testimonialTicker", "Testimonials strip", { itemLabel: "Line" }),
    strings("ctaChecklist", "Closing checklist", { itemLabel: "Item" }),
    strings("metaChips", "Meta chips", {
      itemLabel: "Chip",
      help: 'Small bracketed facts, e.g. "Est. 2021".',
    }),
  ],
};

const seo: Collection = {
  key: "global.pages",
  title: "Page titles & SEO",
  description:
    "The heading, standfirst, mascot and search-engine text for each page. The search-engine text is what shows in Google.",
  group: "global",
  shape: "list",
  titleField: "name",
  itemNoun: "page",
  fields: [
    text("key", "Page id", {
      required: true,
      mono: true,
      help: "Do not change — the site matches on this.",
    }),
    text("index", "Chapter number", { mono: true, placeholder: "01" }),
    text("name", "Short name", { required: true, help: "Breadcrumb and menu label." }),
    text("to", "Path", { required: true, mono: true }),
    text("heading", "Page heading (H1)", { required: true }),
    {
      kind: "group",
      name: "poster",
      label: "Hero poster wordmark",
      fields: [
        text("spread", "Spread word", {
          help: "Letter-spaced across the measure. Five or six letters works best.",
        }),
        text("word", "Big word", { help: "Fitted to the same width underneath." }),
      ],
    },
    area("standfirst", "Standfirst", { rows: 2, help: "The line under the heading." }),
    image(
      "mascot",
      "Mascot on this page",
      1024,
      1169,
      "Leave empty to use the house mascot. Same rules: a transparent cut-out, taller than wide, feet at the bottom edge — he is placed exactly where the house mascot stands. Easier to set under Hero Mascot, which shows how he will stand.",
    ),
    text("mascotAlt", "Mascot description", {
      help: "Only needed when this page has its own mascot.",
    }),
    text("title", "Search-engine title", {
      required: true,
      max: 65,
      help: "Aim under 60 characters.",
    }),
    area("description", "Search-engine description", {
      rows: 2,
      required: true,
      max: 165,
      help: "Aim under 155 characters.",
    }),
    image(
      "ogImage",
      "Share image for this page",
      1200,
      630,
      "Shown when this page is linked on WhatsApp, Instagram or X. Empty uses the house image from Brand & contact — which is the right answer unless this page deserves its own card.",
    ),
    {
      kind: "url",
      name: "canonical",
      label: "Canonical address",
      placeholder: "https://limonbandit.store/rooms",
      help: "Only when the same content also lives at another address and that one should win. Empty is correct for every page here — the site builds its own canonical link.",
    },
    {
      kind: "boolean",
      name: "noindex",
      label: "Keep out of search engines",
      help: "Hides the page from Google and drops it from the sitemap. The page still works for anyone with the link.",
    },
    choice("priority", "Sitemap priority", [
      { value: "", label: "Leave to the site" },
      { value: "1.0", label: "Highest — 1.0" },
      { value: "0.8", label: "High — 0.8" },
      { value: "0.6", label: "Normal — 0.6" },
      { value: "0.4", label: "Low — 0.4" },
      { value: "0.2", label: "Lowest — 0.2" },
    ]),
    choice("changefreq", "How often it changes", [
      { value: "", label: "Leave to the site" },
      { value: "daily", label: "Daily" },
      { value: "weekly", label: "Weekly" },
      { value: "monthly", label: "Monthly" },
      { value: "yearly", label: "Yearly" },
    ]),
  ],
};

/* ------------------------------------------------------------------ *
 * OPENING SEQUENCE
 *
 * What plays before the site. The level meter is the house's own and the
 * default; a video is the alternative, and it is three videos rather than
 * one because a 16:9 film on a phone is a letterboxed strip with the
 * subject cropped out of it.
 *
 * THE DEVICE IS CHOSEN BY THE BROWSER, NOT BY US. Each slot is published
 * as a <source> with a media query on it, so the preload scanner picks the
 * right file and starts downloading it before any JavaScript runs — and
 * the other two are never requested. See lib/preloader.ts.
 *
 * TEN SECONDS IS A CEILING, NOT A LENGTH. A shorter film ends when it
 * ends. A longer one is cut off, and the admin says so when it is chosen
 * rather than leaving it to be discovered on the live site.
 * ------------------------------------------------------------------ */

const SEQ_SECONDS = 10;

const preloader: Collection = {
  key: "global.preloader",
  title: "Opening sequence",
  description:
    "What plays before the site on a first visit: the built-in level meter, or a video of your own at up to ten seconds.",
  group: "global",
  shape: "object",
  fields: [
    choice("mode", "What plays", [
      { value: "meter", label: "The level meter (built in)" },
      { value: "video", label: "A video" },
      { value: "off", label: "Nothing — go straight to the site" },
    ]),
    video(
      "desktop",
      "Desktop",
      1920,
      1080,
      SEQ_SECONDS,
      "16:9 landscape, 1920×1080. Shown from 1024px wide up — laptops, desktops and a tablet held sideways. This is also the fallback: a device with no file of its own gets this one.",
    ),
    video(
      "tablet",
      "Tablet",
      1536,
      2048,
      SEQ_SECONDS,
      "3:4 portrait, 1536×2048. Shown from 768px to 1023px. Leave it empty to use the desktop film here.",
    ),
    video(
      "mobile",
      "Phone",
      1080,
      1920,
      SEQ_SECONDS,
      "9:16 portrait, 1080×1920. Shown below 768px. This is the one worth cutting separately — a landscape film on a phone crops to a letterbox with the subject outside it.",
    ),
    image(
      "poster",
      "First frame",
      1920,
      1080,
      "A still shown the instant the page opens, while the video is still arriving. A few KB against a few MB, so the screen is composed rather than black for the first moment. Use a frame from the film itself.",
    ),
    choice("fit", "How it fills the screen", [
      { value: "cover", label: "Fill the screen — crops the edges" },
      { value: "contain", label: "Fit the whole frame — bars at the sides" },
    ]),
  ],
};

/* ------------------------------------------------------------------ *
 * LOOK & FEEL
 *
 * The house colour and the three effects that sit over the whole site.
 *
 * The colour is one field, not four: the ink that goes ON the accent and
 * the dimmed shade of it are computed from whatever is chosen (see
 * lib/look.ts), because the editor picking a navy accent is looking at
 * the swatch, not at the black type that would land on it.
 *
 * The three switches are all for things a visitor might reasonably not
 * want and an owner might reasonably turn off for a shoot or a demo. Each
 * is honoured at the mount, so turning one off does not leave the work
 * running invisibly.
 * ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ *
 * MARKETING
 *
 * One field, on purpose. Tag Manager is a container: once its id is here,
 * every other tool a campaign needs — analytics, a pixel, conversion
 * events, remarketing — is added inside Google's own interface by whoever
 * runs the marketing, with no developer and no deploy. Putting GA4 and a
 * pixel in here as separate fields would be building a worse version of
 * the thing the container already is.
 * ------------------------------------------------------------------ */

const marketing: Collection = {
  key: "global.marketing",
  title: "Marketing & tracking",
  description:
    "Google Tag Manager, for campaigns. Leave it empty and the site loads nothing from Google and sets no tracking cookies — which is how it ships.",
  group: "global",
  shape: "object",
  fields: [
    text("gtm", "Tag Manager container ID", {
      mono: true,
      max: 20,
      placeholder: "GTM-XXXXXXX",
      help: "From tagmanager.google.com — the code at the top of the workspace, shaped GTM- then six or seven characters. Everything else (Analytics, a Meta pixel, conversion tracking) is then added inside Tag Manager itself and needs no change here. Worth knowing: the visitor counter in this admin is cookie-free by design, and tags loaded through Tag Manager usually are not — in the UK and EU that normally means you need a consent banner.",
    }),
  ],
};

const look: Collection = {
  key: "global.look",
  title: "Look & feel",
  description: "The house colour, and the grain, cursor and scrolling that sit over every page.",
  group: "global",
  shape: "object",
  fields: [
    text("accent", "House colour", {
      mono: true,
      placeholder: "#E9FF00",
      help: "Every acid surface on the site: the lockup, the buttons, the dots, the focus ring. A hex value — #E9FF00 is the one it ships with, and an empty field means exactly that. The type that sits on top of it is worked out from whatever you pick, so a dark colour gets white type without you having to think about it.",
    }),
    {
      kind: "boolean",
      name: "grain",
      label: "Film grain",
      help: "The tooth over the dark planes. Off makes the site flatter and very slightly faster.",
    },
    {
      kind: "boolean",
      name: "cursor",
      label: "Custom cursor",
      help: "The drawn cursor on a mouse. Never shown on a touch screen either way.",
    },
    {
      kind: "boolean",
      name: "smooth",
      label: "Smooth scrolling",
      help: "On by default: the wheel and trackpad glide to a stop instead of halting dead, which is the house feel. Phones and tablets keep their own native momentum either way, and anyone whose system asks for reduced motion gets the browser's plain scroll. Off gives everyone the browser's plain scroll.",
    },
    {
      kind: "select",
      name: "weight",
      label: "Scroll weight",
      help: "How long the page glides after your hand stops. Standard is the house feel. Light stops closer to the hand; Heavy coasts longest, and is the first thing to turn down if the page ever feels disconnected. Only applies while smooth scrolling is on.",
      options: [
        { value: "light", label: "Light — the original, shorter glide" },
        { value: "standard", label: "Standard — the house glide" },
        { value: "heavy", label: "Heavy — long cinematic coast" },
      ],
    },
    {
      kind: "boolean",
      name: "depth",
      label: "Sections arrive from depth",
      help: "Off by default. On, each section eases up to full size as you reach it and dims as it leaves — which looks good in a demo and, measured on this page, finished dimming a section while it still filled two fifths of the screen. Leave it off unless you have looked at every section with it on.",
    },
    {
      kind: "boolean",
      name: "holds",
      label: "Sections can hold the page",
      help: "The shirt rail and the record rail each stop the page for a moment so you can use them. Off lets everything scroll straight past, which is the fix if the page ever feels stuck.",
    },
  ],
};

/* ------------------------------------------------------------------ *
 * SEARCH & SHARING
 *
 * The site-wide half of SEO: the codes that prove the domain to a search
 * engine, the handle that shows on a share card, and the three facts —
 * price range, hours, where it is on a map — that turn a LocalBusiness
 * result from a name into a place somebody can decide to visit.
 *
 * None of it is decoration and none of it is guessable from the page, so
 * it has to be asked for. All of it is optional: every field is left out
 * of the markup when empty rather than emitted blank, because an empty
 * verification tag is worse than none at all.
 * ------------------------------------------------------------------ */

const searchSharing: Collection = {
  key: "global.search",
  title: "Search & sharing",
  description:
    "Verification codes, the handle on share cards, and the facts Google needs to show the studio as a place with hours and a price.",
  group: "global",
  shape: "object",
  fields: [
    text("verifyGoogle", "Google Search Console code", {
      mono: true,
      placeholder: "vXyZ1234abcd…",
      help: "From Search Console → Settings → Ownership verification → HTML tag. Paste only the content value, not the whole <meta> tag.",
    }),
    text("verifyBing", "Bing Webmaster code", {
      mono: true,
      help: "From Bing Webmaster Tools → the meta-tag option. The content value only.",
    }),
    text("twitterSite", "X / Twitter handle", {
      placeholder: "@limonbandit",
      help: "Named on every share card as the account that published the page.",
    }),
    text("priceRange", "Price range", {
      placeholder: "₹₹",
      help: 'What a session costs, roughly — "₹₹" or "₹1,200–₹3,000". Google shows it beside the studio in a local result.',
    }),
    {
      kind: "group",
      name: "geo",
      label: "Map position",
      fields: [
        text("lat", "Latitude", { mono: true, placeholder: "22.5958" }),
        text("lng", "Longitude", { mono: true, placeholder: "88.3698" }),
      ],
    },
    {
      kind: "list",
      name: "hours",
      label: "Opening hours",
      titleField: "day",
      itemNoun: "day",
      fields: [
        choice("day", "Day", [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ]),
        text("opens", "Opens", { mono: true, placeholder: "11:00" }),
        text("closes", "Closes", { mono: true, placeholder: "23:00" }),
      ],
      help: "The machine-readable twin of the Contact page's opening hours. Those stay free text so a row can read “By arrangement”; these have to be real 24-hour times, because Google will print them. A day left out is a day the house is shut — and leaving the whole list empty says nothing rather than something wrong.",
    },
    {
      kind: "boolean",
      name: "faqRich",
      label: "Offer the FAQ to Google as rich results",
      help: "Publishes the questions under Global → FAQ as structured data, so they can appear expandable under the search result.",
    },
  ],
};

/* ------------------------------------------------------------------ *
 * HOME
 * ------------------------------------------------------------------ */

const services: Collection = {
  key: "page.home.services",
  title: "What we run",
  description: "The four operations block.",
  group: "page",
  page: "home",
  shape: "list",
  titleField: "title",
  itemNoun: "service",
  fields: [
    text("index", "Number", { mono: true, placeholder: "01" }),
    text("title", "Title", { required: true }),
    text("word", "Cover word", { help: "The single word shown over the image." }),
    area("description", "Description", { rows: 2 }),
    strings("tags", "Covers", { itemLabel: "Tag", help: 'Short items, e.g. "Live room".' }),
    image("image", "Image", 1600, 900, "Wide. Sits behind the title."),
    text("alt", "Image description", {
      help: "For screen readers and when the image fails to load.",
    }),
    text("to", "Links to", { mono: true }),
  ],
};

const featured: Collection = {
  key: "page.home.featured",
  title: "Featured — the three cards",
  description:
    "The first thing anyone sees under the hero. Put whatever you most want booked or bought at the top; the order of the rows here is the order on the page. Three works best — two looks thin, four stops being a choice.",
  group: "page",
  page: "home",
  shape: "list",
  titleField: "title",
  itemNoun: "feature",
  fields: [
    text("eyebrow", "Small label", {
      placeholder: "Studio time",
      help: "Two or three words above the title, saying what kind of thing this is.",
    }),
    text("title", "Title", { required: true, placeholder: "Room A" }),
    area("blurb", "One line under the title", {
      rows: 2,
      help: "One sentence. The card is a door, not a page — say just enough to make someone open it.",
    }),
    text("meta", "Figure on the right", {
      placeholder: "₹2,400 / hr",
      help: "A price, a rate, a run size. Leave empty if there is no number worth showing.",
    }),
    image("image", "Photo", 1024, 1280, "Portrait. The card crops to 4:5."),
    text("to", "Where it opens", {
      mono: true,
      required: true,
      placeholder: "/shop/p01",
      help: "Open the page you want this card to go to, then copy everything in the address bar after the domain. /rooms for the rooms, /shop/p01 for one product, /label for the label. An address from another site (https://…) also works and opens in a new tab.",
    }),
    text("cta", "Button label", { placeholder: "See the room" }),
  ],
};

/* ------------------------------------------------------------------ *
 * The hero
 *
 * Only the button. The wordmark is deliberately not editable: LIMON and
 * BANDIT are measured letter by letter at run time to fit the column
 * exactly, and each letter is staggered off its own index — a logotype,
 * not a line of copy, and a text field over it would let someone break
 * the masthead by typing in it. The one thing that genuinely changes is
 * where the house wants people to go, which was hardcoded until now:
 * the loudest call to action on the site and the only part of the front
 * page an editor could not touch.
 * ------------------------------------------------------------------ */

const homeHero: Collection = {
  key: "page.home.hero",
  title: "Opening screen",
  description:
    "The line and the button along the bottom of the opening screen. The big LIMON BANDIT lettering is the logo and is not editable here.",
  group: "page",
  page: "home",
  shape: "object",
  fields: [
    area("standfirst", "The line under the logo", {
      rows: 2,
      max: 130,
      placeholder: "Four recording rooms, an independent label, a Kolkata-printed merch line.",
      help: "One sentence saying what the house is, for somebody who has just arrived and only knows the name. It sits bottom-left on a desktop and above the button on a phone. Leave it empty and the opening screen is the logo and the button alone.",
    }),
    text("cta", "Button label", {
      required: true,
      max: 24,
      placeholder: "Book the room",
      help: "Three or four words. It is set in capitals on the page, so type it normally.",
    }),
    text("to", "Where it opens", {
      required: true,
      mono: true,
      placeholder: "/contact",
      help: "Open the page you want, then copy everything in the address bar after the domain — /contact, /rooms, /shop. An address from another site (https://…) also works.",
    }),
  ],
};

/* ------------------------------------------------------------------ *
 * The order of the home page itself
 *
 * A list rather than a number on each section: the admin's list editor
 * already moves rows up and down, so "the order of these rows is the
 * order of the page" needs no new interface and no arithmetic from the
 * editor. Switching a row off hides that section without losing the
 * settings behind it.
 * ------------------------------------------------------------------ */

const homeOrder: Collection = {
  key: "page.home.order",
  title: "Home page order",
  description:
    "Every section of the home page, top to bottom. Move a row to move the section; switch one off to hide it without losing anything. “Also show on phones” keeps a section on a desktop while dropping it from the phone, which reads the same page one swipe at a time. The hero is always first and is not listed.",
  group: "page",
  page: "home",
  shape: "list",
  titleField: "section",
  itemNoun: "section",
  fields: [
    choice(
      "section",
      "Section",
      HOME_SECTIONS.map((s) => ({ value: s.key, label: s.label })),
    ),
    { kind: "boolean", name: "on", label: "Show this section" },
    {
      kind: "boolean",
      name: "phone",
      label: "Also show on phones",
      help: "Switch off for sections a phone does not need. The page is read one thumb-swipe at a time there, so a section that earns its place on a desktop can still be the one worth losing on a 375px screen.",
    },
  ],
};

const metrics: Collection = {
  key: "page.home.metrics",
  title: "Headline numbers",
  description: "The counting numbers. These animate up from zero as they scroll into view.",
  group: "page",
  page: "home",
  shape: "list",
  titleField: "label",
  itemNoun: "number",
  fields: [
    text("label", "Label", { required: true }),
    num("value", "Value", { required: true, step: 0.1 }),
    num("decimals", "Decimal places", { min: 0, max: 2, help: "0 for whole numbers, 1 for 4.9." }),
    text("unit", "Unit", { help: 'Appended after the number, e.g. "+" or "%".' }),
    area("sentence", "Sentence", { rows: 2, help: "The line under the number." }),
  ],
};

const wall: Collection = {
  key: "page.home.wall",
  title: "The wall",
  description: "The photo grid. A wide shot spans two columns.",
  group: "page",
  page: "home",
  shape: "list",
  titleField: "caption",
  itemNoun: "photo",
  fields: [
    image(
      "src",
      "Photo",
      1024,
      1280,
      "Portrait. Wide shots are fine if you tick 'spans two columns'.",
    ),
    text("alt", "Image description", { required: true }),
    text("caption", "Caption"),
    { kind: "boolean", name: "span", label: "Spans two columns" },
  ],
};

const film: Collection = {
  key: "page.home.film",
  title: "Home film",
  description:
    "The full-screen film on the home page — the house reel ships here. Until a video is set, the still frame shows on its own and the play controls stay hidden.",
  group: "page",
  page: "home",
  shape: "object",
  fields: [
    {
      kind: "url",
      name: "video",
      label: "Video file (MP4)",
      placeholder: "https://… or /video/room-a.mp4",
      help: "A link to an MP4, or a file placed in public/video. Keep it short, muted-friendly and under ~15 MB — it loops as ambient footage. Leave empty to show the still only.",
    },
    image(
      "poster",
      "Still frame",
      1600,
      900,
      "Landscape 16:9. Shown before the film plays, and instead of it when there is no video.",
    ),
  ],
};

/* The reel's own words and numbers. Lengths come from lib/reel, which the
 * reel caps at too; past them a word would not fit the space it was
 * designed for, so the field stops taking letters instead. */
const R = REEL_MAX;
const reel: Collection = {
  key: "page.home.reel",
  title: "House reel — words & numbers",
  description:
    "Every word and number inside the home page film. The reel shows them in capitals and fits each one to its space. While nothing here differs from the original, the home page plays the rendered film; change anything and it plays the reel live with your words (Reset brings the rendered film back). The preview plays your edits before you save. The end title, LIMON BANDIT, stays: its O is the circle the whole film is built from.",
  group: "page",
  page: "home",
  shape: "object",
  preview: "reel",
  fields: [
    {
      kind: "group",
      name: "chapters",
      label: "Chapter names",
      help: "Top-left of each scene, with its number top-right.",
      fields: [
        text("label", "01 — the record", { max: R.chapter, required: true }),
        text("rooms", "02 — the rooms", { max: R.chapter, required: true }),
        text("crew", "03 — the crew", { max: R.chapter, required: true }),
        text("merch", "04 — the tee", { max: R.chapter, required: true }),
        text("print", "04 — the print", { max: R.chapter, required: true }),
        text("numbers", "05 — the numbers", { max: R.chapter, required: true }),
        text("shop", "06 — the shop", { max: R.chapter, required: true }),
        text("house", "07 — the house", { max: R.chapter, required: true }),
      ],
    },
    {
      kind: "group",
      name: "rooms",
      label: "The four rooms",
      help: "Typed out in acid in scene 2, and on the side of the house in the last scene.",
      fields: [
        text("one", "Room 1", { max: R.room, required: true }),
        text("two", "Room 2", { max: R.room, required: true }),
        text("three", "Room 3", { max: R.room, required: true }),
        text("four", "Room 4", { max: R.room, required: true }),
      ],
    },
    {
      kind: "group",
      name: "crew",
      label: "The crew",
      help: "Roll up over the rooms in scene 3, and fill the left side of the house.",
      fields: [
        text("one", "Crew 1", { max: R.crew, required: true }),
        text("two", "Crew 2", { max: R.crew, required: true }),
        text("three", "Crew 3", { max: R.crew, required: true }),
        text("four", "Crew 4", { max: R.crew, required: true }),
      ],
    },
    {
      kind: "list",
      name: "stats",
      label: "The numbers",
      help: "Scene 5: four pillars rise and each number counts up from zero. Up to 99,999; decimals 0–2 (4.2 with one decimal reads 4.2).",
      titleField: "label",
      itemNoun: "number",
      min: 4,
      max: 4,
      fields: [
        num("value", "Number", { min: 0, max: 99999, step: 0.01, required: true }),
        num("decimals", "Decimal places", { min: 0, max: 2, step: 1 }),
        text("unit", "After the number", {
          max: R.unit,
          placeholder: "K+",
          help: "K+, M+, +, HRS — or leave empty.",
        }),
        text("label", "Label", { max: R.statLabel, required: true }),
      ],
    },
    {
      kind: "group",
      name: "product",
      label: "The product card",
      help: "Scene 6: the card that lands, the size that is picked and the button that is pressed.",
      fields: [
        text("title", "Product name", { max: R.title, required: true }),
        text("price", "Price", { max: R.price, required: true, placeholder: "₹1,400" }),
        text("line", "Line under the name", { max: R.line, required: true }),
        text("add", "Button", { max: R.add, required: true }),
        text("added", "Button once pressed", { max: R.added, required: true }),
      ],
    },
    {
      kind: "group",
      name: "record",
      label: "The record",
      fields: [
        text("ring", "Words around the label", {
          max: R.ring,
          required: true,
          help: "Set around the acid centre of the record, and repeated round the circle.",
        }),
        text("badge", "Under the record, on the house", { max: R.badge, required: true }),
      ],
    },
    text("subtitle", "Line under LIMON BANDIT at the end", { max: R.subtitle, required: true }),
  ],
};

const testimonials: Collection = {
  key: "page.home.testimonials",
  title: "Testimonials",
  description: "What clients said, and the result they got.",
  group: "page",
  page: "home",
  shape: "list",
  titleField: "name",
  itemNoun: "testimonial",
  fields: [
    area("quote", "Quote", { rows: 3, required: true }),
    text("name", "Name", { required: true }),
    text("role", "Role", { help: 'e.g. "Vocalist, Kobra Blue".' }),
    image("photo", "Photo", 1000, 1250, "Portrait headshot."),
    strings("rooms", "Rooms used", { itemLabel: "Room" }),
    text("resultValue", "Result figure", { help: 'e.g. "3 weeks".' }),
    text("resultLabel", "Result label", { help: 'e.g. "demo to release".' }),
  ],
};

const processSteps: Collection = {
  key: "page.home.process",
  title: "How a record gets made",
  description: "The numbered steps.",
  group: "page",
  page: "home",
  shape: "list",
  titleField: "title",
  itemNoun: "step",
  fields: [
    text("index", "Number", { mono: true }),
    text("title", "Title", { required: true }),
    area("description", "Description", { rows: 3 }),
    image("thumb", "Thumbnail", 1024, 1280, "Small — shown at about 120px wide."),
    text("alt", "Image description"),
  ],
};

const faq: Collection = {
  key: "global.faq",
  title: "FAQ",
  description:
    "Every question on the site. The topic decides which page it appears on — booking questions show on Rooms, shop questions on Shop, and so on. Tick “also on the home page” for the few you want answered on the front page as well.",
  group: "global",
  shape: "list",
  titleField: "question",
  itemNoun: "question",
  fields: [
    text("question", "Question", { required: true }),
    area("answer", "Answer", { rows: 3, required: true }),
    choice("topic", "Shows on", [
      { value: "booking", label: "Rooms / booking" },
      { value: "label", label: "Label" },
      { value: "shop", label: "Shop" },
      { value: "crew", label: "Crew" },
    ]),
    {
      kind: "boolean",
      name: "home",
      label: "Also show on the home page",
      help: "The front page has room for about four. Tick more and it shows the first four of them, in this list’s order.",
    },
  ],
};

/* ------------------------------------------------------------------ *
 * ROOMS
 * ------------------------------------------------------------------ */

const rooms: Collection = {
  key: "page.rooms.rooms",
  title: "The rooms",
  description: "Each bookable room, its rate and what it holds.",
  group: "page",
  page: "rooms",
  shape: "list",
  titleField: "name",
  itemNoun: "room",
  fields: [
    text("id", "Room id", {
      required: true,
      mono: true,
      help: "Used in booking links. Avoid changing once live.",
    }),
    text("index", "Number", { mono: true }),
    text("name", "Name", { required: true }),
    text("kind", "Kind", { help: 'e.g. "Live tracking".' }),
    image("image", "Main photo", 1600, 900, "Wide hero shot of the room."),
    text("blurb", "Blurb"),
    {
      kind: "list",
      name: "specs",
      label: "Specifications",
      titleField: "k",
      itemNoun: "spec",
      fields: [text("k", "Label", { required: true }), text("v", "Value", { required: true })],
    },
    text("rate", "Rate", { required: true, help: 'Shown as written, e.g. "₹2,400 / hr".' }),
    text("capacity", "Capacity", { help: 'e.g. "6 players".' }),
    { kind: "boolean", name: "engineer", label: "Engineer included" },
    text("bestFor", "Best for"),
  ],
};

const rates: Collection = {
  key: "page.rooms.rates",
  title: "Rate cards",
  description: "The pricing plans. One can be marked as featured.",
  group: "page",
  page: "rooms",
  shape: "list",
  titleField: "plan",
  itemNoun: "plan",
  fields: [
    text("plan", "Plan name", { required: true }),
    {
      kind: "group",
      name: "hourly",
      label: "Hourly price",
      fields: [
        text("price", "Price", { required: true }),
        text("unit", "Unit", { placeholder: "/ hr" }),
      ],
    },
    {
      kind: "group",
      name: "packagePrice",
      label: "Package price",
      fields: [text("price", "Price"), text("unit", "Unit", { placeholder: "/ day" })],
    },
    text("qualifier", "Qualifier", { help: "Small print under the price." }),
    strings("features", "What's included", { itemLabel: "Feature" }),
    text("note", "Note"),
    { kind: "boolean", name: "featured", label: "Highlight this plan" },
  ],
};

/* ------------------------------------------------------------------ *
 * LABEL
 * ------------------------------------------------------------------ */

const releases: Collection = {
  key: "page.label.releases",
  title: "Releases",
  description: "The roster grid.",
  group: "page",
  page: "label",
  shape: "list",
  titleField: "title",
  itemNoun: "release",
  fields: [
    text("artist", "Artist", { required: true }),
    text("title", "Title", { required: true }),
    text("genre", "Genre"),
    text("runtime", "Runtime", { placeholder: "38 min" }),
    text("year", "Year", { placeholder: "2026" }),
    image("cover", "Cover art", 900, 900, "Square."),
    text("alt", "Image description"),
    text("span", "Grid span", {
      mono: true,
      help: "Layout hint. Leave alone unless rebuilding the grid.",
    }),
    text("height", "Grid height", { mono: true, help: "Layout hint." }),
  ],
};

const tracks: Collection = {
  key: "page.label.tracks",
  title: "Player tracks",
  description:
    "What the audio player can play. Upload each track's audio file here (MP3, WAV, M4A, AAC, OGG or FLAC, up to 40 MB).",
  group: "page",
  page: "label",
  shape: "list",
  titleField: "title",
  itemNoun: "track",
  fields: [
    text("id", "Track id", { required: true, mono: true }),
    text("title", "Title", { required: true }),
    text("artist", "Artist", { required: true }),
    text("year", "Year"),
    text("genre", "Genre"),
    image("cover", "Cover art", 900, 900, "Square."),
    audio("src", "Audio file", {
      required: true,
      note: "MP3 is best: it starts fast and draws its waveform quickly. Up to 40 MB.",
    }),
  ],
};

const videos: Collection = {
  key: "page.label.videos",
  title: "Music videos",
  description:
    "The films on the label page. Tick 'Feature' on the ones to show — the first three ticked, in this order, become the cards. Drag rows to change the order. A film needs a file or a YouTube/Vimeo link before it can be featured.",
  group: "page",
  page: "label",
  shape: "list",
  titleField: "title",
  itemNoun: "video",
  fields: [
    {
      kind: "boolean",
      name: "feature",
      label: "Feature on the label page",
      help: "Top three ticked are shown.",
    },
    text("title", "Title", { required: true }),
    text("artist", "Artist", { required: true }),
    text("director", "Director", { placeholder: "Ishaan Roy" }),
    text("year", "Year", { placeholder: "2026" }),
    text("runtime", "Runtime", {
      placeholder: "4:12",
      help: "Shown on the card. Optional — the player reads the real length from the file.",
    }),
    area("note", "One line", {
      rows: 2,
      max: 120,
      help: "Under the title in the player. Who shot it, where, how.",
    }),
    image("cover", "Card image", 1000, 1250, "Portrait 4:5. The card on the label page."),
    image(
      "still",
      "Still frame",
      1920,
      1080,
      "Landscape 16:9. Shown in the player before the film starts. Leave empty to use the card image.",
    ),
    text("src2160", "4K file (2160p)", {
      mono: true,
      placeholder: "/video/rusted-gold-2160.mp4",
      help: "3840×2160 MP4 (H.264) or WebM — a link, or a file a developer placed in public/video.",
    }),
    text("src1080", "HD file (1080p)", {
      mono: true,
      placeholder: "/video/rusted-gold-1080.mp4",
      help: "1920×1080. Optional, but it is what most phones and laptops will play.",
    }),
    text("src720", "Light file (720p)", {
      mono: true,
      placeholder: "/video/rusted-gold-720.mp4",
      help: "1280×720. Optional — for slow connections.",
    }),
    {
      kind: "url",
      name: "embed",
      label: "YouTube or Vimeo link",
      placeholder: "https://www.youtube.com/watch?v=…",
      help: "Used only when no files are set above. Both stream up to 4K in their own player.",
    },
  ],
};

const splits: Collection = {
  key: "page.label.splits",
  title: "The deal",
  description: "The 70/30 block on the label page.",
  group: "page",
  page: "label",
  shape: "list",
  titleField: "k",
  itemNoun: "term",
  fields: [
    text("k", "Label", { required: true, help: 'e.g. "Artist keeps".' }),
    text("v", "Value", { required: true, help: 'The big number, e.g. "70%".' }),
    area("d", "Description", { rows: 3 }),
  ],
};

/* ------------------------------------------------------------------ *
 * Section copy — the words above every section
 *
 * The eyebrow, the heading and the line under it were literals in the
 * JSX of twenty-odd components. That made the single thing a client most
 * reliably wants to change — "can we reword that heading" — the one
 * thing the CMS could not do.
 *
 * The shape is identical on all seven pages, so it is built once here.
 * `id` is what the component looks itself up by and must not be edited;
 * the row editor shows it read-only-ish with that said plainly, and a
 * deleted row falls back to the committed copy rather than rendering an
 * empty heading (see useSection).
 *
 * The headings carry real line breaks. Several are set with WordReveal,
 * which splits on newline, and the layouts around them are measured in
 * `ch` — so the help text says where the break lands rather than leaving
 * an editor to discover it by breaking the page.
 * ------------------------------------------------------------------ */

const sectionsFor = (page: PageKey, title: string, description: string): Collection => ({
  key: `page.${page}.sections`,
  title,
  description,
  group: "page",
  page,
  shape: "list",
  titleField: "heading",
  itemNoun: "section",
  fields: [
    text("id", "Section id", {
      required: true,
      mono: true,
      help: "Do not change — the page matches its sections on this.",
    }),
    text("eyebrow", "Eyebrow", { max: 40, help: "The small label above the heading." }),
    area("heading", "Heading", {
      rows: 2,
      max: 90,
      help: "Press Enter to force a line break. These are set to a measure — keep them short.",
    }),
    area("standfirst", "Standfirst", {
      rows: 3,
      max: 220,
      help: "The supporting line beside or under the heading. Leave empty if the section has none.",
    }),
  ],
});

const homeSections = sectionsFor(
  "home",
  "Section headings",
  "The eyebrow, heading and supporting line above each block on the home page.",
);
const roomsSections = sectionsFor(
  "rooms",
  "Section headings",
  "The eyebrow, heading and supporting line above each block on the Rooms page.",
);
const labelSections = sectionsFor(
  "label",
  "Section headings",
  "The eyebrow, heading and supporting line above each block on the Label page.",
);
const shopSections = sectionsFor(
  "shop",
  "Section headings",
  "The eyebrow, heading and supporting line above each block on the Shop page.",
);
const crewSections = sectionsFor(
  "crew",
  "Section headings",
  "The eyebrow, heading and supporting line above each block on the Crew page.",
);
/* ------------------------------------------------------------------ *
 * ABOUT
 * ------------------------------------------------------------------ */

const founder: Collection = {
  key: "page.about.founder",
  title: "The founder",
  description:
    "The statement at the top of the About page. It is set as a quote at display scale, so write it as something a person said rather than as a paragraph about them.",
  group: "page",
  page: "about",
  shape: "object",
  fields: [
    area("quote", "The quote", {
      rows: 3,
      max: 180,
      required: true,
      help: "Set very large. One sentence — two at the absolute most.",
    }),
    area("body1", "Supporting line 1", { rows: 3, max: 240 }),
    area("body2", "Supporting line 2", { rows: 3, max: 240 }),
    text("name", "Name", { required: true }),
    text("role", "Role", { placeholder: "Founder & head engineer" }),
    text("statValue", "Figure", { placeholder: "4.9", help: "A rating or a count. Optional." }),
    text("statLabel", "What the figure counts", { placeholder: "230+ sessions" }),
    image("image", "Portrait", 920, 1150, "Portrait. Crops to 4:5."),
    text("alt", "Photo description", { help: "For screen readers and when the image fails." }),
  ],
};

const team: Collection = {
  key: "page.about.team",
  title: "The team",
  description:
    "The people who run the building — not the freelance crew, who set their own rates and are listed on the Crew page. Keep this to people who answer the phone.",
  group: "page",
  page: "about",
  shape: "list",
  titleField: "name",
  itemNoun: "person",
  fields: [
    text("name", "Name", { required: true }),
    text("role", "Role", { required: true, placeholder: "Studio manager" }),
    area("note", "One line", {
      rows: 2,
      max: 120,
      help: "What they actually do here, not a job description.",
    }),
    text("since", "Since", { mono: true, placeholder: "2023", help: "Year they started." }),
  ],
};

const aboutSections = sectionsFor(
  "about",
  "Section headings",
  "The eyebrow, heading and supporting line above each block on the About page.",
);
const journalSections = sectionsFor(
  "journal",
  "Section headings",
  "The eyebrow, heading and supporting line above each block on the Journal page.",
);
const contactSections = sectionsFor(
  "contact",
  "Section headings",
  "The eyebrow, heading and supporting line above each block on the Contact page.",
);

/* ------------------------------------------------------------------ *
 * Copy that used to be locked inside a component
 *
 * Eight blocks of editorial copy — the booking steps, the hiring terms,
 * the journal beats, the print-run argument, the opening hours, the
 * directions — were module-level consts in the sections that rendered
 * them. They read as chrome but they are the argument each of those
 * pages makes, and an editor could not touch a word of any of it.
 * ------------------------------------------------------------------ */

const roomsSteps: Collection = {
  key: "page.rooms.steps",
  title: "How booking works",
  description: "The three numbered steps in the Booking block on the Rooms page.",
  group: "page",
  page: "rooms",
  shape: "list",
  titleField: "t",
  itemNoun: "step",
  fields: [
    text("k", "Number", { required: true, help: 'Two digits, e.g. "01".' }),
    text("t", "Title", { required: true }),
    area("d", "Description", { rows: 2 }),
  ],
};

const crewSteps: Collection = {
  key: "page.crew.steps",
  title: "How hiring works",
  description: "The three numbered steps in the Hiring block on the Crew page.",
  group: "page",
  page: "crew",
  shape: "list",
  titleField: "t",
  itemNoun: "step",
  fields: [
    text("k", "Number", { required: true, help: 'Two digits, e.g. "01".' }),
    text("t", "Title", { required: true }),
    area("d", "Description", { rows: 2 }),
  ],
};

const crewTerms: Collection = {
  key: "page.crew.terms",
  title: "Hiring terms",
  description: "House cut, vetting and turnaround — the three-up block on the Crew page.",
  group: "page",
  page: "crew",
  shape: "list",
  titleField: "k",
  itemNoun: "term",
  fields: [
    text("k", "Label", { required: true, help: 'e.g. "House cut".' }),
    text("v", "Value", { required: true, help: 'The big number, e.g. "0%".' }),
    area("d", "Description", { rows: 3 }),
  ],
};

const journalBeats: Collection = {
  key: "page.journal.beats",
  title: "The beats",
  description:
    "The subjects the journal covers. The count beside each one is worked out from the entries themselves, so it cannot claim a column you have not written.",
  group: "page",
  page: "journal",
  shape: "list",
  titleField: "category",
  itemNoun: "beat",
  fields: [
    text("category", "Category", {
      required: true,
      help: "Must match the category on the entries exactly, or the count reads zero.",
    }),
    area("blurb", "Blurb", { rows: 2 }),
  ],
};

const shopRun: Collection = {
  key: "page.shop.run",
  title: "The run",
  description: "Run size, where it is printed, and the restock policy — the three-up on the Shop.",
  group: "page",
  page: "shop",
  shape: "list",
  titleField: "k",
  itemNoun: "fact",
  fields: [
    text("k", "Label", { required: true, help: 'e.g. "Run size".' }),
    text("v", "Value", { required: true, help: 'The big number, e.g. "150".' }),
    area("d", "Description", { rows: 3 }),
  ],
};

const shopStages: Collection = {
  key: "page.shop.stages",
  title: "How it gets made",
  description: "The numbered print stages under The run on the Shop page.",
  group: "page",
  page: "shop",
  shape: "list",
  titleField: "t",
  itemNoun: "stage",
  fields: [
    text("k", "Number", { required: true, help: 'Two digits, e.g. "01".' }),
    text("t", "Title", { required: true }),
    area("d", "Description", { rows: 2 }),
  ],
};

const contactHours: Collection = {
  key: "page.contact.hours",
  title: "Opening hours",
  description:
    "When the building is awake. Free text on both sides, so you can write 'By arrangement' where a time would be wrong.",
  group: "page",
  page: "contact",
  shape: "list",
  titleField: "k",
  itemNoun: "row",
  fields: [
    text("k", "Days", { required: true, help: 'e.g. "Mon — Thu".' }),
    text("v", "Hours", { required: true, help: 'e.g. "10:00 — 22:00".' }),
  ],
};

const contactTravel: Collection = {
  key: "page.contact.travel",
  title: "Getting there",
  description: "Metro, tram and parking directions on the Contact page.",
  group: "page",
  page: "contact",
  shape: "list",
  titleField: "k",
  itemNoun: "route",
  fields: [
    text("k", "Mode", { required: true, help: 'e.g. "Metro".' }),
    area("d", "Directions", { rows: 2 }),
  ],
};

/* ------------------------------------------------------------------ *
 * SHOP
 * ------------------------------------------------------------------ */

const products: Collection = {
  key: "commerce.products",
  title: "Products",
  description:
    "Everything for sale. Price is in whole rupees — type 1400, not ₹1,400. Stock is enforced at checkout, so a product at zero cannot be bought.",
  group: "commerce",
  shape: "list",
  titleField: "title",
  itemNoun: "product",
  fields: [
    text("id", "Product id", {
      required: true,
      mono: true,
      help: "Used in carts and past orders. Never reuse or change a live one.",
    }),
    text("index", "Catalogue number", { mono: true, placeholder: "01" }),
    text("title", "Title", { required: true }),
    text("by", "By", { required: true, help: 'Artist, or "House Merch".' }),
    choice("kind", "Kind", [
      { value: "tee", label: "Tee" },
      { value: "outerwear", label: "Outerwear" },
      { value: "cd", label: "CD" },
      { value: "vinyl", label: "Vinyl" },
      { value: "digital", label: "Digital" },
      { value: "poster", label: "Poster" },
      { value: "accessory", label: "Accessory" },
    ]),
    choice("department", "Cut for", [
      { value: "unisex", label: "Everyone" },
      { value: "men", label: "Men" },
      { value: "women", label: "Women" },
    ]),
    num("price", "Price", { required: true, min: 0, step: 1, prefix: "₹", help: "Whole rupees." }),
    num("compareAt", "Was price", {
      min: 0,
      step: 1,
      prefix: "₹",
      help: "Optional. Shown struck through beside the price.",
    }),
    image("image", "Photo", 1000, 1250, "Portrait 4:5. Shown in a two-column grid on phones."),
    {
      kind: "list",
      name: "gallery",
      label: "More photos",
      itemNoun: "photo",
      titleField: "url",
      help: "Extra shots, shown as thumbnails on the product page. The photo above is always the first one.",
      fields: [image("url", "Photo", 1000, 1250, "Portrait 4:5, like the main photo.")],
    },
    area("blurb", "Blurb", { rows: 2, required: true }),
    strings("sizes", "Sizes", {
      itemLabel: "Size",
      help: "Leave empty for anything without a size run.",
    }),
    text("run", "Run size", { help: 'e.g. "150 printed".' }),
    num("stock", "Stock", {
      required: true,
      min: 0,
      step: 1,
      help: "Checkout will not sell more than this.",
    }),
    { kind: "boolean", name: "digital", label: "Digital — no shipping" },
  ],
};

/* ------------------------------------------------------------------ *
 * THE RAIL
 *
 * The featured merchandise, and the only part of the shop that is not a
 * grid. It hangs on the home page after the rooms and under the shop's
 * masthead, and what goes on it is chosen here rather than worked out from
 * the catalogue.
 *
 * WHY IT IS ITS OWN LIST AND NOT A FLAG ON A PRODUCT. The rail shows a
 * garment front and back, turning, at the size of a small poster. That
 * wants two photographs taken for it — the print on the chest and the
 * print on the back — and most products in the catalogue have neither.
 * Deriving the rail from "every product of kind tee" gave it whatever
 * photograph the grid happened to use, which is a 4:5 crop of a tee on a
 * table. A separate list is the admission that this section needs its own
 * pictures.
 *
 * TEN IS THE CEILING and the admin enforces it. Past ten the hangers are
 * narrower than a thumb on a phone and the rail stops being something you
 * can handle, which is the only reason it exists.
 *
 * The product link is what ties a piece back to the catalogue: fill it in and
 * "See the piece" opens that product; leave it empty and the rail is a
 * display case rather than a way in.
 * ------------------------------------------------------------------ */

const rail: Collection = {
  key: "commerce.rail",
  title: "Featured merchandise — the rail",
  description:
    "The shirts that hang on the rail, front and back. Up to ten. Everything else in the shop stays in the grid.",
  group: "commerce",
  shape: "list",
  titleField: "title",
  itemNoun: "piece",
  max: 10,
  fields: [
    text("id", "Rail id", {
      required: true,
      mono: true,
      placeholder: "r01",
      help: "Any short, unique word. Only used to tell the rows apart.",
    }),
    text("title", "Title", { required: true, help: "Shown under the rail when it is turned." }),
    text("by", "By", { help: 'Artist, or "House Merch".' }),
    image(
      "front",
      "Front design",
      1000,
      1250,
      "Portrait 4:5. The print as it is seen on the chest. It is cut to the shape of the shirt, so a flat-on photograph of the garment, or the artwork itself on a plain ground, both work — a shot at an angle does not.",
    ),
    image(
      "back",
      "Back design",
      1000,
      1250,
      "The same, for the back. Leave it empty and turning the shirt around shows the front again, which is right for a piece printed on one side only.",
    ),
    num("price", "Price", {
      min: 0,
      step: 1,
      prefix: "₹",
      help: "Whole rupees. Shown on the hang tag.",
    }),
    num("compareAt", "Was price", {
      min: 0,
      step: 1,
      prefix: "₹",
      help: "Optional. Struck through under the price.",
    }),
    area("blurb", "Blurb", { rows: 2, max: 140, help: "One line, shown under the name." }),
    strings("details", "Facts", {
      itemLabel: "Fact",
      max: 4,
      help: 'Short, on the tag in the full view: "240 gsm", "S–XXL", "Screen printed".',
    }),
    text("product", "Links to product id", {
      mono: true,
      placeholder: "p01",
      help: 'The product this is, so "See the piece" opens its page. Must match a Product id above.',
    }),
    {
      kind: "boolean",
      name: "gone",
      label: "Sold out",
      help: "The cloth goes grey and the tag says so. It stays on the rail.",
    },
  ],
};

const offers: Collection = {
  key: "commerce.offers",
  title: "Discount codes",
  description:
    "Codes shoppers can enter at checkout. The first one is what the flash popup hands out.",
  group: "commerce",
  shape: "list",
  titleField: "code",
  itemNoun: "code",
  fields: [
    text("code", "Code", { required: true, mono: true, placeholder: "BANDIT10" }),
    num("percent", "Percent off", { required: true, min: 1, max: 100, step: 1 }),
    text("label", "Description", { required: true, help: "Shown in the popup and on the cart." }),
    text("expires", "Expires", {
      mono: true,
      placeholder: "2026-12-31",
      help: "YYYY-MM-DD. Leave empty for no expiry.",
    }),
  ],
};

const shipping: Collection = {
  key: "commerce.shipping",
  title: "Shipping & ordering",
  description: "Delivery costs and the copy that explains them.",
  group: "commerce",
  shape: "object",
  fields: [
    num("kolkata", "Kolkata cost", { min: 0, step: 1, prefix: "₹", help: "0 for free." }),
    num("india", "Rest of India cost", { min: 0, step: 1, prefix: "₹" }),
    {
      kind: "list",
      name: "notes",
      label: "Shipping notes",
      titleField: "k",
      itemNoun: "row",
      fields: [
        text("k", "Region", { required: true }),
        text("v", "Cost label", { required: true, help: 'Free text, e.g. "Free" or "By ask".' }),
        area("d", "Explanation", { rows: 2 }),
      ],
    },
  ],
};

const drops: Collection = {
  key: "page.shop.drops",
  title: "Release rail",
  description: "The horizontal rail of releases on the home page.",
  group: "page",
  page: "shop",
  shape: "list",
  titleField: "title",
  itemNoun: "drop",
  fields: [
    text("id", "Id", { required: true, mono: true }),
    text("index", "Number", { mono: true }),
    text("title", "Title", { required: true }),
    text("artist", "Artist", { required: true }),
    text("format", "Format", { placeholder: '12" + digital' }),
    text("date", "Date", { placeholder: "Mar 2026" }),
    choice("status", "Status", ["Out now", "Pre-order", "Sold out"]),
    image("image", "Cover", 900, 900, "Square."),
    text("price", "Price", { help: "Free text — this rail is display only." }),
    text("run", "Run"),
  ],
};

/* ------------------------------------------------------------------ *
 * CREW
 * ------------------------------------------------------------------ */

const crew: Collection = {
  key: "page.crew.crew",
  title: "The crew",
  description: "Directors, engineers, artists and photographers for hire.",
  group: "page",
  page: "crew",
  shape: "list",
  titleField: "name",
  itemNoun: "person",
  fields: [
    text("id", "Id", { required: true, mono: true }),
    text("name", "Name", { required: true }),
    choice("discipline", "Discipline", ["Director", "Engineer", "Cover artist", "Photographer"]),
    text("focus", "Focus", { help: "One line on what they do." }),
    strings("credits", "Credits", { itemLabel: "Credit" }),
    text("rate", "Rate", { help: 'Free text, e.g. "₹18,000 / day".' }),
    choice("status", "Availability", ["Open", "Limited", "Booked"]),
  ],
};

/* ------------------------------------------------------------------ *
 * LEGAL — terms, privacy, shipping & returns (/legal/<slug>)
 * ------------------------------------------------------------------ */

const legal: Collection = {
  key: "global.legal",
  title: "Legal pages",
  description:
    "Terms, privacy, and shipping & returns. Linked from the footer and from checkout. The committed text is a working draft written from how the site behaves — have it reviewed before relying on it.",
  group: "global",
  shape: "list",
  titleField: "title",
  itemNoun: "page",
  fields: [
    text("slug", "Web address", {
      required: true,
      mono: true,
      help: "The page lives at /legal/<this>. The footer links to terms, privacy and shipping-returns — keep those three.",
    }),
    text("title", "Title", { required: true }),
    text("updated", "Last updated", {
      mono: true,
      placeholder: "2026-09-18",
      help: "Change this whenever the policy changes. YYYY-MM-DD.",
    }),
    area("standfirst", "Summary", { rows: 2, help: "One or two lines under the title." }),
    {
      kind: "list",
      name: "body",
      label: "Body",
      titleField: "text",
      itemNoun: "block",
      fields: [
        choice("kind", "Block type", [
          { value: "p", label: "Paragraph" },
          { value: "h2", label: "Heading" },
          { value: "list", label: "Bullet list" },
        ]),
        area("text", "Text", { rows: 4, help: "For a bullet list, put one item per line." }),
      ],
    },
  ],
};

/* ------------------------------------------------------------------ *
 * JOURNAL
 * ------------------------------------------------------------------ */

const posts: Collection = {
  key: "page.journal.posts",
  title: "Journal entries",
  description:
    "Articles. The body is built from blocks — each block is a paragraph, a heading, a quote or a list.",
  group: "page",
  page: "journal",
  shape: "list",
  titleField: "title",
  itemNoun: "entry",
  fields: [
    text("slug", "Web address", {
      required: true,
      mono: true,
      help: "Lowercase with hyphens. Changing this breaks existing links.",
    }),
    text("category", "Category", { required: true, help: 'e.g. "Gear", "Label", "City".' }),
    text("readTime", "Read time", { placeholder: "7 min read" }),
    text("date", "Date", { placeholder: "Feb 2026" }),
    text("title", "Title", { required: true }),
    area("standfirst", "Standfirst", { rows: 2, help: "The line under the title." }),
    image("image", "Header image", 1000, 750, "Landscape 4:3."),
    text("alt", "Image description"),
    {
      kind: "list",
      name: "body",
      label: "Body",
      titleField: "text",
      itemNoun: "block",
      fields: [
        choice("kind", "Block type", [
          { value: "p", label: "Paragraph" },
          { value: "h2", label: "Heading" },
          { value: "quote", label: "Pull quote" },
          { value: "list", label: "Bullet list" },
        ]),
        area("text", "Text", { rows: 4, help: "For a bullet list, put one item per line." }),
        text("who", "Quote attribution", { help: "Only used by pull quotes — who said it." }),
      ],
    },
  ],
};

/* ------------------------------------------------------------------ *
 * CONTACT
 * ------------------------------------------------------------------ */

const contact: Collection = {
  key: "page.contact.form",
  title: "Enquiry form",
  description: "The reasons someone can pick from on the contact form.",
  group: "page",
  page: "contact",
  shape: "list",
  titleField: "label",
  itemNoun: "reason",
  fields: [
    text("id", "Id", {
      required: true,
      mono: true,
      help: "Used in deep links from around the site.",
    }),
    text("label", "Label", { required: true }),
  ],
};

/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ *
 * WORDING — generated from src/cms/words.ts
 *
 * One object document per area, one text field per string. The field list
 * is read off the defaults rather than written out a second time, so a
 * string added to words.ts is editable the moment it exists, and there is
 * no way for the form and the site to disagree about which strings there
 * are. The default goes in the help line, so an editor can always see what
 * a field said before they changed it.
 * ------------------------------------------------------------------ */

function wordCollections(): Collection[] {
  return (Object.keys(WORD_DOCS) as WordArea[]).map((a) => {
    const d = WORD_DOCS[a];
    return {
      key: d.key,
      title: d.title,
      description: d.description,
      group: d.group,
      page: d.page,
      shape: "object",
      fields: Object.entries(WORDS[a] as Record<string, string>).map(([name, def]) =>
        /* a key ending in "Image" holds a picture: a library key or an
         * uploaded address, which the image picker understands */
        name.endsWith("Image")
          ? image(name, wordLabel(name), 1600, 2000, "Leave empty to use the committed picture.")
          : def.length > 72
            ? area(name, wordLabel(name), {
                rows: 2,
                help: `Default: “${def}”. Leave empty to use it.`,
              })
            : text(name, wordLabel(name), { help: `Default: “${def}”. Leave empty to use it.` }),
      ),
    } satisfies Collection;
  });
}

export const collections: Collection[] = [
  // global
  site,
  social,
  nav,
  seo,
  searchSharing,
  marketing,
  look,
  preloader,
  tickers,
  faq,
  legal,
  // home
  homeSections,
  homeOrder,
  homeHero,
  featured,
  services,
  metrics,
  wall,
  film,
  reel,
  testimonials,
  processSteps,
  // rooms
  roomsSections,
  rooms,
  rates,
  roomsSteps,
  // label
  labelSections,
  releases,
  tracks,
  videos,
  splits,
  // shop
  shopSections,
  drops,
  shopRun,
  shopStages,
  // crew
  crewSections,
  crew,
  crewTerms,
  crewSteps,
  // journal
  journalSections,
  // about
  aboutSections,
  founder,
  team,
  posts,
  journalBeats,
  // contact
  contactSections,
  contact,
  contactHours,
  contactTravel,
  // commerce
  products,
  rail,
  offers,
  shipping,
  // the wording around all of it, one document per area
  ...wordCollections(),
];

export const byKey = new Map(collections.map((c) => [c.key, c]));

export function collection(key: string): Collection | undefined {
  return byKey.get(key);
}

export const globalCollections = collections.filter((c) => c.group === "global");
export const commerceCollections = collections.filter((c) => c.group === "commerce");
export const pageCollections = (page: string) =>
  collections.filter((c) => c.group === "page" && c.page === page);

/* ------------------------------------------------------------------ *
 * The invariant this file and seeds.ts have to keep between them
 *
 * Every collection needs a seed and every seed needs a collection, and
 * the two failures are quiet in opposite directions:
 *
 *   - a collection with no seed opens as an empty form, and an editor
 *     who saves it writes emptiness over a section that was rendering
 *     fine from committed copy;
 *   - a seed with no collection is content the site reads and the admin
 *     cannot reach, which is the exact bug this whole pass was fixing.
 *
 * Neither shows up in a typecheck, because both files are keyed by
 * string. Checking it by hand works right up until the day nobody does,
 * so it runs on import in development and says which key is wrong.
 * Development only — it must never cost a production page anything, and
 * by then the answer is already in the repository.
 * ------------------------------------------------------------------ */
if (import.meta.env.DEV) {
  const missingSeed = collections.filter((c) => seeds[c.key] === undefined).map((c) => c.key);
  const orphanSeed = Object.keys(seeds).filter((k) => !byKey.has(k));
  if (missingSeed.length) {
    console.error(
      "cms: these collections have no seed in seeds.ts — they will open as empty forms:",
      missingSeed,
    );
  }
  if (orphanSeed.length) {
    console.error(
      "cms: these seeds have no collection in collections.ts — the site reads them and the admin cannot edit them:",
      orphanSeed,
    );
  }
}
