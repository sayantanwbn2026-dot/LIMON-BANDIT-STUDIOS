# The emails the house sends

Five files, one per email Supabase sends on the site's behalf. Open any of
them in a browser to see exactly what lands in somebody's inbox.

| File | Supabase slot | Subject |
| --- | --- | --- |
| `magic-link.html` | Authentication → Emails → **Magic link or OTP** | Your Limon Bandit sign-in link |
| `confirm-signup.html` | → **Confirm signup** | Confirm your email — Limon Bandit |
| `reset-password.html` | → **Reset password** | Set a new password — Limon Bandit |
| `change-email.html` | → **Change email address** | Confirm your new address — Limon Bandit |
| `invite.html` | → **Invite user** | You have been invited — Limon Bandit |

---

## Before any of this works

**Supabase will not accept a custom template while the project is on the free
tier using the built-in mail provider.** Its own words:

> Email template modification is not available for free tier projects using
> the default email provider

So the order is fixed, and it is not the order it looks like:

1. **Connect real SMTP first** — Step 5 in `../AUTH-SETUP.md`. Until then every
   email goes out from `noreply@mail.app.supabase.io`, unbranded, signed
   "powered by Supabase", with an opt-out link underneath.
2. **Then** apply these templates.

Connecting SMTP fixes three things at once, which is why it is the whole job:

- **The sender.** `hello@limonbandit.com` instead of a Supabase subdomain.
- **The rate limit.** The built-in sender is capped at a handful of messages
  per hour **for the entire project**. On a launch day that is not a limit,
  it is an outage — and it looks identical to the site being broken.
- **The templates.** They unlock.

---

## Applying them

```bash
node scripts/auth-config.mjs          # shows what differs, changes nothing
node scripts/auth-config.mjs --apply  # writes it
```

The script needs `SUPABASE_ACCESS_TOKEN` in `.env` — a personal token from
**supabase.com/dashboard/account/tokens**. It applies all five templates, all
five subject lines, the redirect allow list and the OTP lifetime in one pass,
and prints every change before making it.

Pasting them into the dashboard by hand works just as well. The file is the
template body; there is no wrapper to strip.

---

## Editing them

Plain HTML. Open one in a browser, change it, apply.

Two rules the format imposes, both of which look like bad practice and are
not:

- **Tables, not divs.** Outlook on Windows renders with Word, which has no
  flexbox, no reliable `max-width`, and no `border-radius`. The buttons carry
  a VML rectangle behind an `<!--[if mso]>` comment because that is the only
  thing Word draws as a button; every other client ignores it.
- **Every colour stated inline, on the element that uses it.** Some clients
  strip the `<style>` block entirely. A template that keeps its palette in
  one needs only one Gmail update to become black text on a black card.

### The variables Supabase fills in

| Variable | What it becomes |
| --- | --- |
| `{{ .Token }}` | the six-digit code |
| `{{ .ConfirmationURL }}` | the one-time link |
| `{{ .Email }}` | the address it was sent to |
| `{{ .NewEmail }}` | on an address change, the address being moved to |
| `{{ .SiteURL }}` | the site's configured origin |

`magic-link.html` carries only `{{ .ConfirmationURL }}`, as one button: the
site runs in link mode (`VITE_AUTH_EMAIL_MODE` unset), so its sign-in screen
says "check your email for a link". To switch to six-digit codes, add
`{{ .Token }}` here and set `VITE_AUTH_EMAIL_MODE=code` together — see
`src/lib/auth-mode.ts`; moving one without the other breaks sign-in.

---

## Why these are not newsletters

They are single-purpose on purpose. An email somebody is waiting on, in the
middle of buying something, with a code in it, is the wrong place for a
lookbook or a mailing-list signup:

- Every extra link, image and tracking pixel is another thing a spam filter
  weighs — and this is the one email that must never land in spam.
- Mixing marketing into transactional mail is what gets a sending domain
  classed as bulk, which costs deliverability on every email after it.
- The reader came for six digits. Anything above them is in the way.

Branded, official, unmistakably from the house — and then it gets out of the
way. The newsletter is a separate send to a separate list, and that is the
one to make beautiful.
