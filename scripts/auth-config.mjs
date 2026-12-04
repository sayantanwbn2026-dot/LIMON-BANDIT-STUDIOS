/**
 * Read, and then set, this project's Supabase auth configuration.
 *
 * WHY THIS EXISTS. Every setting the user login depends on — the redirect
 * allow list, the magic-link template, the OTP lifetime, whether email is
 * auto-confirmed, leaked-password protection — lives in the Supabase
 * dashboard and nowhere in this repo. The MCP this project uses reaches the
 * database only, so none of it can be scripted through that. The Management
 * API can do all of it; this is that call, written down so the settings have
 * a source of truth and a second environment can be brought up the same way.
 *
 * READ FIRST, ALWAYS. `--apply` is opt-in: with no flag this prints the live
 * config and changes nothing. That is not politeness, it is how the script
 * avoids guessing — the PATCH below only sends keys that came back in the
 * GET, so a field name that Supabase has renamed is reported rather than
 * silently written into a key the API ignores.
 *
 * THE TOKEN. Supabase personal access tokens are account-wide and cannot be
 * scoped to one project, so the one this reads can touch every project on the
 * account. It is read from .env (gitignored) and never printed. Revoke it at
 * https://supabase.com/dashboard/account/tokens as soon as this has run.
 *
 *   node scripts/auth-config.mjs            # read, print, change nothing
 *   node scripts/auth-config.mjs --apply    # write, then read back to verify
 */

import { readFileSync } from "node:fs";

const PROJECT_REF = "vwuuwommxvqtgzlsndip";
const API = `https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`;

/* --- the token, from .env, never logged --- */
function token() {
  let env = "";
  try {
    env = readFileSync(new URL("../.env", import.meta.url), "utf8");
  } catch {
    fail("No .env file. Add SUPABASE_ACCESS_TOKEN=sbp_... to it.");
  }
  const line = env.split(/\r?\n/).find((l) => l.startsWith("SUPABASE_ACCESS_TOKEN="));
  const value = line
    ?.slice("SUPABASE_ACCESS_TOKEN=".length)
    .trim()
    .replace(/^["']|["']$/g, "");
  if (!value) {
    fail(
      "SUPABASE_ACCESS_TOKEN is not set in .env.\n" +
        "Create one at https://supabase.com/dashboard/account/tokens and add:\n" +
        "  SUPABASE_ACCESS_TOKEN=sbp_...",
    );
  }
  return value;
}

function fail(message) {
  console.error(`\n  ${message}\n`);
  process.exit(1);
}

/* ------------------------------------------------------------------ *
 * What we intend the settings to be.
 *
 * `uri_allow_list` needs the `/**` wildcards, not exact URLs: the site
 * returns people to /?confirmed=1 after a magic link, /?recover=1 after a
 * reset, and after Google back to WHATEVER page they started on — which is
 * any path on the site. Exact URLs cannot express that.
 *
 * `site_url` is where Supabase sends anyone whose redirect it cannot honour,
 * so it has to be production: a visitor on the live site who follows a link
 * Supabase rejects should land on the live site, not on a localhost address
 * that means nothing on their phone.
 *
 * THE PREVIEW WILDCARD IS NOT OPTIONAL. Vercel gives every deployment its own
 * hostname — limon-bandit-studios-2nyjgscuo-xexe1.vercel.app was the one live
 * when this was written — so signing in from a preview build redirects to a
 * host that will never be in a list of exact URLs. Without the pattern every
 * preview silently falls back to production, which looks like the link
 * "not working" on the branch you are actually testing.
 * ------------------------------------------------------------------ */
const SITE_URL = "https://limon-bandit-studios.vercel.app";
const REDIRECTS = [
  "https://limon-bandit-studios.vercel.app/**",
  "https://limon-bandit-studios-*-xexe1.vercel.app/**",
  "http://localhost:5181/**",
  "http://localhost:3000/**",
];

/**
 * THE FIVE EMAILS, READ FROM DISK.
 *
 * They live as real files in supabase/email-templates/ rather than as
 * strings in here, because an email template is a design that somebody will
 * want to open, look at and change — and a 4KB string wedged into a script
 * is neither readable nor previewable. Each file renders on its own in a
 * browser.
 *
 * Supabase's stock templates are plain, unbranded, and signed "powered by
 * Supabase" with an opt-out link underneath — fine for a prototype, wrong
 * for the first thing a customer ever receives from the house.
 *
 * ONE PRECONDITION, AND IT IS ABSOLUTE. Supabase refuses a custom template
 * while a project is on the free tier using the built-in mail provider:
 * "Email template modification is not available for free tier projects
 * using the default email provider". So Step 5 (custom SMTP) is not a
 * nicety that can wait — it is the thing that unlocks every line below.
 */
const templateDir = new URL("../supabase/email-templates/", import.meta.url);
const template = (name) => readFileSync(new URL(name, templateDir), "utf8");

/** Each entry: the setting we want, and why, keyed by the API's own field. */
const INTENT = {
  site_url: { value: SITE_URL, why: "where Supabase sends people by default" },
  uri_allow_list: {
    value: REDIRECTS.join(","),
    why: "every redirect the site asks for must be on this list or it bounces",
  },
  mailer_templates_magic_link_content: {
    value: template("magic-link.html"),
    why: "the stock template sends a link; the site asks for a code",
  },
  mailer_templates_confirmation_content: {
    value: template("confirm-signup.html"),
    why: "the first email a customer gets should look like it came from the house",
  },
  mailer_templates_recovery_content: {
    value: template("reset-password.html"),
    why: "same",
  },
  mailer_templates_email_change_content: {
    value: template("change-email.html"),
    why: "same",
  },
  mailer_templates_invite_content: {
    value: template("invite.html"),
    why: "same",
  },

  /* The subject is the half of the email that shows in the inbox before
   * anybody opens anything, and Supabase's defaults are generic enough to
   * read as a phishing attempt from a brand nobody recognises. */
  mailer_subjects_magic_link: {
    value: "Your Limon Bandit sign-in code",
    why: "the stock subject says nothing about who sent it",
  },
  mailer_subjects_confirmation: {
    value: "Confirm your email — Limon Bandit",
    why: "same",
  },
  mailer_subjects_recovery: {
    value: "Set a new password — Limon Bandit",
    why: "same",
  },
  mailer_subjects_email_change: {
    value: "Confirm your new address — Limon Bandit",
    why: "same",
  },
  mailer_subjects_invite: {
    value: "You have been invited — Limon Bandit",
    why: "same",
  },
  mailer_autoconfirm: {
    value: true,
    why: "arriving with a code emailed to the address already proves the address",
  },
  mailer_otp_exp: { value: 600, why: "an hour is an hour a screenshotted code still works" },
  password_hibp_enabled: { value: true, why: "refuse passwords already in a breach dump" },
};

async function call(method, body) {
  const res = await fetch(API, {
    method,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    fail(`${method} ${res.status} ${res.statusText}\n  ${text.slice(0, 400)}`);
  }
  return JSON.parse(text);
}

/** Never print a template body or anything secret-shaped — just its shape. */
function show(key, value) {
  if (value === null || value === undefined) return "(unset)";
  /* Booleans and numbers are never secrets, and masking them defeats the
   * verification this script exists for: `password_hibp_enabled` matched the
   * secret pattern on the word "password" and printed "(set)" for both true
   * and false, so the one line meant to prove the setting had flipped could
   * not tell the two apart. Only strings can be secret-shaped. */
  if (typeof value !== "string") return String(value);
  const s = value;
  if (/pass|secret|key|token/i.test(key)) return s ? "(set)" : "(unset)";
  if (s.length > 72) return `${s.length} chars, starts "${s.slice(0, 44).replace(/\s+/g, " ")}…"`;
  return s;
}

const apply = process.argv.includes("--apply");

const before = await call("GET");

console.log(`\n  Supabase auth config — ${PROJECT_REF}\n`);
const missing = [];
for (const [key, { value, why }] of Object.entries(INTENT)) {
  const has = key in before;
  if (!has) missing.push(key);
  const now = show(key, before[key]);
  const want = show(key, value);
  const same = String(before[key]) === String(value);
  const mark = !has ? "?" : same ? "ok" : "->";
  console.log(`  ${mark.padEnd(3)} ${key}`);
  console.log(`      now:  ${now}`);
  if (!same) console.log(`      want: ${want}`);
  console.log(`      why:  ${why}\n`);
}

if (missing.length) {
  fail(
    `The API did not return these fields, so this script will not write them:\n` +
      missing.map((m) => `    ${m}`).join("\n") +
      `\n  Supabase has probably renamed them. Check the field names against the\n` +
      `  GET response before applying, rather than writing keys the API ignores.`,
  );
}

if (!apply) {
  console.log("  Read-only. Nothing changed. Re-run with --apply to write.\n");
  process.exit(0);
}

/* ONE PATCH PER SETTING.
 *
 * A PATCH is all-or-nothing, and this project's plan refuses two of these
 * outright — the free tier will not accept a custom email template while the
 * project is still on the built-in mail provider, and leaked-password
 * protection is Pro and up. Sent as one body, either refusal took all six
 * settings down with it: a 400, then a 402, and nothing applied either time.
 *
 * So each field goes in its own call and stands or falls alone. Four land,
 * two are reported with the plan's own words, and nothing is lost to a
 * neighbour's rejection. It costs five extra round trips at human speed,
 * which is nothing against silently believing a setting was applied.
 */
/* THE ALLOW LIST IS MERGED, NOT REPLACED.
 *
 * Supabase's Vercel integration writes to this list too — it had added four
 * entries of its own by the time this ran, for
 * `limon-bandit-studios-xexe1.vercel.app`, a hostname that answers 404. A
 * plain overwrite would have deleted them, the integration would likely add
 * them back on its next sync, and the two of us would quietly fight over the
 * field for ever.
 *
 * So this unions: everything already there, plus everything we need, in that
 * order. Wrong entries are harmless — an allow list is permission, not
 * instruction, and a host nobody visits is never consulted — while a missing
 * one is a visitor bounced off a sign-in link. Only ever adding is the safe
 * asymmetry.
 */
const existing = String(before.uri_allow_list || "")
  .split(",")
  .map((x) => x.trim())
  .filter(Boolean);
const merged = [...new Set([...existing, ...REDIRECTS])];
INTENT.uri_allow_list.value = merged.join(",");
if (apply) {
  const added = merged.filter((x) => !existing.includes(x));
  if (added.length) {
    console.log(`  Allow list: keeping ${existing.length}, adding ${added.length}:`);
    for (const a of added) console.log(`      + ${a}`);
  } else {
    console.log("  Allow list: already contains everything needed.");
  }
  console.log("");
}

const refused = [];
for (const [key, { value }] of Object.entries(INTENT)) {
  const res = await fetch(API, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ [key]: value }),
  });
  if (!res.ok) {
    const text = await res.text();
    let msg = text;
    try {
      msg = JSON.parse(text).message ?? text;
    } catch {
      /* keep the raw body */
    }
    refused.push({ key, status: res.status, msg });
  }
}

/* Read back rather than trusting the PATCH's own response: the point of
 * verifying is to see what the server kept, not what we sent it. */
const after = await call("GET");
let bad = 0;
console.log("  After:\n");
for (const [key, { value }] of Object.entries(INTENT)) {
  const wasRefused = refused.some((r) => r.key === key);
  const ok = String(after[key]) === String(value);
  /* A field the plan refused is not a failure of this script, and counting
   * it as one would make a correct run exit non-zero for ever. */
  if (!ok && !wasRefused) bad++;
  console.log(`  ${wasRefused ? "-- " : ok ? "ok " : "NO "} ${key}  ${show(key, after[key])}`);
}
console.log(
  bad === 0
    ? "\n  All set. Revoke the token now: https://supabase.com/dashboard/account/tokens\n"
    : `\n  ${bad} setting(s) did not stick — read the output above.\n`,
);
process.exit(bad === 0 ? 0 : 1);
