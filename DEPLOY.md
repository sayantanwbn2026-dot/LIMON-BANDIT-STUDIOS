# Going live on limonbandit.store

The site and its SEO already point at `https://limonbandit.store`: canonical
links, share images, structured data, `sitemap.xml` and `robots.txt` all use
it (code default in `src/data/site.ts`, live value in the CMS row
`global.site`, editable in Admin → Brand & contact).

## 1. Vercel — connect the domain

1. Vercel → project **limon-bandit-studios** → Settings → Domains.
2. Add `limonbandit.store` and `www.limonbandit.store`.
   Set `www` to **redirect** to `limonbandit.store` (one address for Google).
3. At the registrar where you bought the domain, add the DNS records Vercel
   shows. Usually:
   - `A` record, name `@`, value `76.76.21.21`
   - `CNAME` record, name `www`, value `cname.vercel-dns.com`
4. Wait for Vercel to show both as **Valid** (minutes to a few hours). HTTPS
   is issued automatically.
5. Optional but recommended: redirect `limon-bandit-studios.vercel.app` to
   the domain so search engines see one site.

Build settings need no change: Vercel builds with `bun run build` as before.
Environment variables already set on Vercel stay as they are.

## 2. Supabase — sign-in links must come back to the new domain

Supabase → project **limon-bandit-shop** → Authentication → URL Configuration:

- **Site URL**: `https://limonbandit.store`
- **Redirect URLs**: add `https://limonbandit.store/**` and
  `https://www.limonbandit.store/**` (keep `http://localhost:8080/**` for local work)

Without this, the email sign-in link sends customers back to the old address.

## 3. Google

1. Search Console → add property `https://limonbandit.store` (DNS verification).
2. Submit `https://limonbandit.store/sitemap.xml`.

## 4. Still placeholders — replace in Admin → Brand & contact

- Email `room@limonbandit.com` — that domain is not yours. Once a mailbox
  exists on the new domain (e.g. `room@limonbandit.store`), put it here.
- Phone `+91 98300 00000`.

Both are kept out of Google's business card until they are real.
