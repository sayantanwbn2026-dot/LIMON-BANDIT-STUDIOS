// REPLACE — brand + contact details
/**
 * THE VALUES THIS FILE SHIPS WITH.
 *
 * Every one of them is a stand-in, and the two REPLACE comments below say
 * so — but a comment only warns the person reading the file, and the phone
 * number in here does not stay in the file. It goes into the
 * `LocalBusiness` structured data on every page, which is what Google
 * reads for the card it shows when somebody searches for the studio. A
 * placeholder there is a number the public taps and nobody answers, and
 * nothing on the screen ever reveals it.
 *
 * So the defaults are written down once, here, where code can recognise
 * them: the structured data leaves out anything still sitting at its
 * default (see `houseJsonLd`), and a development build says which ones
 * they are.
 *
 * Delete an entry from this list when the real value is in place and the
 * default could never be mistaken for it again.
 */
export const SHIPPED_DEFAULTS = {
  phone: "+91 98300 00000",
  email: "room@limonbandit.com",
  url: "https://limonbandit.com",
} as const;

/** True while `value` is still the stand-in this repo shipped. */
export function stillDefault(field: keyof typeof SHIPPED_DEFAULTS, value: string | undefined) {
  if (!value) return false;
  return value.trim() === SHIPPED_DEFAULTS[field];
}

export const site = {
  name: "LIMON BANDIT",
  tagline: "Kolkata music house",
  description: "Four rooms, one label, and a merch line. Run out of a building in Kolkata.",
  address: ["14B Sisir Bhaduri Sarani", "Hatibagan, Kolkata 700006", "West Bengal, India"],
  phone: "+91 98300 00000",
  email: "room@limonbandit.com",
  instagram: "@limonbandit",
  rating: "4.9/5 ACROSS 230+ SESSIONS",
  /* The production origin, for canonical links, og:url, share images, the
   * sitemap and robots.txt. The live Vercel address until a domain of the
   * house's own is connected: limonbandit.com, the stand-in that was here,
   * resolves to someone else's server, so every canonical and share image
   * pointed search engines and WhatsApp at a site that does not answer.
   * Change it in the admin (Brand & contact) when a domain is connected. */
  url: "https://limon-bandit-studios.vercel.app",
  /* 1200x630, generated from src/assets (room-a + the mascot) and committed
   * at public/share.jpg. Was a Lovable preview screenshot on a third-party
   * bucket, which can disappear without notice. */
  ogImage: "/share.jpg",
} as const;

export type NavItem = { label: string; to: string };

// REPLACE — navigation
export const navItems: NavItem[] = [
  { label: "Home", to: "/" },
  { label: "Rooms", to: "/rooms" },
  { label: "Label", to: "/label" },
  { label: "Shop", to: "/shop" },
  { label: "Crew", to: "/crew" },
  { label: "Journal", to: "/journal" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
];
