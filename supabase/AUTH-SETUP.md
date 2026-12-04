# User login — what to do, in order

Everything here is a **Supabase dashboard** setting. None of it lives in the
repo, so a restored project, a second environment or a new account loses all of
it silently: the site keeps building and sign-in simply stops working.

**How the login works**, so the steps below make sense. Someone types their
email, the site asks Supabase for a six-digit code (`signInWithOtp`), they type
the code back (`verifyOtp`), and they are in. First visit or tenth, same form —
arriving with a code emailed to the address _is_ the proof the address is real,
so there is no separate confirmation step. Google sits above it when enabled.
A password is kept behind a link for accounts made before codes existed.

Verified against the live project on **2026-10-04**: 7 accounts, all confirmed,
all signed in within 30 days.

## Status — applied 2026-10-04

**Sign-in works.** Confirmed by the account holder following a real link from
a real email, after the fix in `src/lib/auth-capture.ts`. What the site sends
today is a sign-in _link_, not a code, and the screen asks for a link to match
— see `src/lib/auth-mode.ts` for how to switch that round once step 5 is done.

Steps 1, 3 and 4 are **done**, set through the Management API by
`scripts/auth-config.mjs` and verified by reading the config back:

| Setting              | Was                     | Now                                                 |
| -------------------- | ----------------------- | --------------------------------------------------- |
| `site_url`           | `http://localhost:3000` | `http://localhost:5181`                             |
| `uri_allow_list`     | **empty**               | `http://localhost:5181/**,http://localhost:3000/**` |
| `mailer_autoconfirm` | `false`                 | `true` (confirm-email off)                          |
| `mailer_otp_exp`     | `3600`                  | `600`                                               |

The allow list being _empty_ is worth noting: until this ran, Supabase had no
permitted redirect at all, so every magic link and every Google return would
have bounced regardless of anything else being right.

**Two are blocked by the plan, not by configuration**, and the API says so in
its own words:

- **The magic-link template (step 2)** — `400`: _"Email template modification
  is not available for free tier projects using the default email provider.
  Please upgrade your plan or configure a custom SMTP provider."_

  **This reorders the work.** Resend is not an optimisation to get to later;
  it is the prerequisite for the one change that unblocks the code box. Do
  step 5, then re-run `node scripts/auth-config.mjs --apply` and the template
  will go in.

- **Leaked-password protection (step 6)** — `402`: _"Configuring leaked
  password protection via HaveIBeenPwned.org is available on Pro Plans and
  up."_ Not available on the free tier at any price short of upgrading.

Re-running the script is safe at any time: with no flag it only reads, and
`--apply` patches each field separately so a refusal costs nothing but itself.

---

## Step 1 — URL configuration

**Authentication → URL Configuration**

Do this one first. Supabase refuses to send anyone to a URL that is not on this
list, so until it is right, every email link and every Google return bounces —
and it fails the same way whether the rest of the setup is perfect or not.

- **Site URL**: the real domain, e.g. `https://limonbandit.com`
- **Redirect URLs**: add each of these, one per line

  ```
  http://localhost:5181/**
  https://limonbandit.com/**
  ```

  Replace the domain with the real one, and add the Lovable preview domain too
  if you use it.

The `/**` wildcard is needed, not optional. The site sends people back to
`/?confirmed=1` after a magic link, `/?recover=1` after a password reset, and
**back to whatever page they were on** after Google — that last one is any path
on the site, so an exact-URL list cannot cover it.

**How to check:** click a sign-in link in an email and land back on the site
signed in, rather than on a Supabase error page saying the redirect is not
allowed.

---

## Step 2 — the email templates

**Authentication → Emails**

All five templates live as real files in
[`email-templates/`](email-templates/README.md) — open any of them in a
browser to see what lands in the inbox. That README has the dashboard slot
each one maps to, the variables Supabase fills in, and the rules Outlook
imposes on the markup.

Two things are wrong with the stock templates, and the second is the one
people notice:

1. **The Magic Link template sends a link.** The site can ask for a
   six-digit code instead, and a code box with nothing to type into it is a
   dead end. `{{ .Token }}` _is_ that code. See `src/lib/auth-mode.ts` —
   template and site move together or sign-in breaks.
2. **They are not from you.** Plain type, no house, and a footer reading
   "powered by Supabase" with an opt-out link under it. That is the first
   thing a customer ever receives from the studio.

Apply all five, with their subject lines, in one pass:

```bash
node scripts/auth-config.mjs --apply
```

**This step is blocked until Step 5 is done.** Supabase refuses a custom
template while the project is on the free tier using the built-in mail
provider — "Email template modification is not available for free tier
projects using the default email provider", verbatim from the API. Connect
SMTP first; the templates unlock with it.

---

## Step 3 — turn "Confirm email" off

**Authentication → Providers → Email → Confirm email** → **off**

This is not a shortcut. Arriving with a code that was emailed to the address
already proves the address is real — that is the entire mechanism. Leaving
confirmation on adds a second email, a second trip and a second way to get
stuck, to prove a thing already proven.

It still matters for the password path, where the sign-in popup offers to
resend the confirmation when a sign-in fails for that specific reason.

**How to check:** sign in with an email that has never been used before. You
should land signed in from the code alone, with no "confirm your email" step.

---

## Step 4 — shorten the code's life

**Authentication → Providers → Email → Email OTP Expiration** → **600**

The default is 3600 seconds. For a sign-in code that is a full hour in which a
forwarded or screenshotted email still works. Ten minutes is long enough for a
slow inbox and short enough that a stale email in somebody's history is worth
nothing.

Supabase's own linter flags anything over an hour. Nothing in the site depends
on the longer window, and the popup deliberately quotes no duration, so this
can change without making the copy wrong.

---

## Step 5 — send through a real mail service

**Authentication → SMTP Settings**

Supabase's built-in sender is capped at **a handful of messages per hour for
the entire project**, and it sends from a shared domain that spam filters
already distrust. Both failures look identical from the outside: the code never
arrives and the site looks broken.

This is the step that bites the moment more than one person tries to sign in.

1. Create a [Resend](https://resend.com) account and verify the real domain.
2. Create an API key.
3. In Supabase SMTP Settings, enable custom SMTP:
   - Host `smtp.resend.com`, port `465`
   - Username `resend`
   - Password: the API key
   - Sender: an address on the verified domain, e.g. `hello@limonbandit.com`
4. Put the same key in the deploy environment as `RESEND_API_KEY`.

### Verifying the domain is the half that matters

Creating the account takes a minute. Proving the domain is what stops the
mail landing in spam, and it is three DNS records at whoever hosts
`limonbandit.com`. Resend prints the exact values; these are what they are
for:

| Record | What it does |
| --- | --- |
| **SPF** (TXT) | Names Resend as allowed to send as your domain. Without it, anyone can. |
| **DKIM** (TXT) | Signs every message, so a receiver can prove it was not altered or forged. |
| **DMARC** (TXT) | Tells receivers what to do with mail that fails the other two. Start at `p=none`, watch for a week, then tighten. |

Allow up to an hour for propagation, and do not send to real customers until
Resend shows the domain verified. Gmail and Outlook both weigh an unverified
domain heavily, and a sign-in email in the spam folder is a sign-in that
never happens.

Use a real mailbox as the sender — `hello@limonbandit.com` — not
`noreply@`. A no-reply address on a transactional email is a small,
constant message that replies are unwelcome, and somebody who cannot sign in
will try to reply.

**Not currently in `.env`** — checked on 2026-10-04. `VITE_SUPABASE_URL`,
`VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
`SHEETS_WEBHOOK_URL` and `SHEETS_WEBHOOK_SECRET` are all set; `RESEND_API_KEY`
is absent.

**How to check:** request two codes a minute apart. Both should arrive, from
the real domain, and not in spam.

---

## Step 6 — leaked-password protection

**Authentication → Policies → Leaked password protection** → **on**

Supabase checks new passwords against HaveIBeenPwned so nobody can set one that
is already in a public breach dump. The security advisor flags this as off
today.

Only the password path is affected, and only when setting or changing one — but
that path still exists for older accounts and for the admin, which makes it
exactly the path worth protecting.

---

## Step 7 — Google (do this one)

**Authentication → Providers → Google**

This is the door the shop is meant to be entered by: one tap, nothing typed,
nothing waited for. The email link still works and is still there under the
divider, but it costs a visitor a trip to their inbox in the middle of buying
something, and a good share of them do not come back from it.

The button is hidden entirely until this provider is enabled — the site asks
Supabase which providers are on and only draws what works — so until you
finish this step, email is the only way in and nothing looks broken.

### In Google Cloud Console

1. **APIs & Services → Credentials → Create credentials → OAuth client ID**,
   type **Web application**.
2. **Authorised redirect URI** — Supabase's callback, not your own site:
   `https://vwuuwommxvqtgzlsndip.supabase.co/auth/v1/callback`
3. **OAuth consent screen**: app name, support email, logo. While the project
   is in Testing mode only the accounts you list can sign in, so publish it
   before launch.
4. Copy the **client ID** and the **client secret**.

### In Supabase

5. **Authentication → Providers → Google** — paste both, enable, save.
6. **Authentication → URL Configuration** — the live origin must be in the
   redirect allow list or every Google return bounces. See Step 3 above.

Nothing in this repository changes for any of it. No key goes in `.env` and no
code is touched: the client secret lives in Supabase, and the site discovers
the provider at runtime.

### What happens on the way back

Google returns to Supabase, Supabase returns to the site with a `code` in the
query string, and the blocking script in `<head>` lifts it out of the address
bar before the router can strip it. `getSupabase()` then exchanges it for a
session before any component renders. That path already existed for the email
links and needed nothing added for Google.

---

## Staying signed in

The sign-in form has a **Keep me signed in** box, ticked by default.

It chooses which store the session is kept in, which is the only thing
"remember me" can mean when the library refreshes tokens for as long as it can
find one:

| Box | Where the session lives | What the visitor gets |
| --- | --- | --- |
| Ticked (default) | `localStorage` | Comes back tomorrow already signed in |
| Unticked | `sessionStorage` | Signed out when the tab closes |

Ticked is the default deliberately: this is a shop, and the alternative is
asking somebody to prove who they are before every basket. The box exists for
the case it is actually for — a shared or borrowed machine.

Unticking it **after** signing in moves the existing session across rather than
leaving a copy behind, so the choice takes effect immediately instead of at the
next visit. Signing out clears both stores.

The preference itself lives in `localStorage` under `lb.auth.remember`: it has
to outlive the tab to mean anything, and it is a preference, not a credential.
Every read and write is wrapped, because in a private window touching either
store throws.

It governs the Google button as well as the email form — one control, one
promise, whichever way somebody came in.

---

## What is already right

Checked against the live project, so none of this needs doing:

- Every account is confirmed and every admin resolves — the `admins` table and
  `auth.users` agree.
- Signup does not leak who is registered. Supabase deliberately returns a
  normal-looking user with an empty `identities` array for an address that
  already has an account, and the code handles that case rather than reporting
  "already registered" to a stranger.
- Supabase's throttle wording is translated before anyone sees it — "For
  security purposes, you can only request this after 46 seconds" reads as a
  refusal rather than a wait.
- The resend button counts down 60 seconds, matching Supabase's own minimum
  interval, so it cannot invite a press the server will refuse.
- The code box takes focus on arrival, submits itself on the sixth digit, and
  clears and re-focuses on a wrong code.
- `.env` is gitignored, and no secret is compiled into the client bundle except
  the two `VITE_` values, which are public by design.

---

## Still open, unrelated to login

`reserve_stock` and `release_stock` are `SECURITY DEFINER` and executable by
any signed-in user, so a shopper can inflate or drain stock over REST. That is
the checkout path, not the login path. `SUPABASE_SERVICE_ROLE_KEY` is now set,
which is what fixing it needs — it wants the stock mutation moved behind the
service role or into one atomic `place_order` function, plus a test account to
verify against before it ships.
