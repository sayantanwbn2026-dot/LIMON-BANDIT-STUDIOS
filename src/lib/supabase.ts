import type { SupabaseClient } from "@supabase/supabase-js";
import { markArrivedFromLink, takeAuthHandoff } from "./auth-capture";

/**
 * The browser Supabase client.
 *
 * Both values are public by design: the publishable key can only ever act
 * through Row Level Security, which is enabled on every table in the schema
 * and denies by default. The key that must never appear here is the service
 * role — it lives in `SUPABASE_SERVICE_ROLE_KEY` and is read only inside
 * server functions.
 *
 * **Imported dynamically, and that is the point.** `supabase-js` is ~100KB
 * gzipped and pulls in `realtime-js` and `storage-js`, neither of which this
 * site uses. Imported at module scope it landed in the entry chunk — because
 * `AuthProvider` sits in `__root` — and pushed the first-paint bundle from
 * 206KB to 248KB against a 180KB budget. Behind `import()` it is a separate
 * chunk fetched after hydration: still fetched on every page, since the
 * provider checks the session on mount, but no longer blocking the render.
 *
 * The promise is memoised, so twenty callers produce one module fetch and one
 * client. Returns `null` rather than a broken object when the env vars are
 * missing, so `isSupabaseConfigured` can make the UI say so plainly instead
 * of failing at the first click.
 *
 * Every caller must `await` this. They all sit inside an async function or an
 * effect already, so that costs nothing.
 */

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && key);

/* ------------------------------------------------------------------ *
 * STAY SIGNED IN
 *
 * Supabase keeps the session wherever its storage adapter puts it, and
 * refreshes the token for as long as it can find one. So "remember me" is
 * not a flag Supabase has — it is a choice of cupboard:
 *
 *   localStorage   survives the browser closing. The visitor comes back
 *                  tomorrow already signed in. This is the default,
 *                  because on a shop the alternative is making somebody
 *                  prove who they are before every single basket.
 *
 *   sessionStorage dies with the tab. For a shared or borrowed machine,
 *                  which is the entire reason the box exists.
 *
 * The flag itself always lives in localStorage — it has to outlive the
 * tab to mean anything, and it is a preference, not a credential.
 *
 * Every access is wrapped: in a private window, with site data blocked,
 * or inside a thumbnail capture, touching either store throws, and an
 * auth client that throws on read is an unusable site rather than a
 * signed-out one.
 * ------------------------------------------------------------------ */

const REMEMBER_KEY = "lb.auth.remember";

/** Supabase names its session key `sb-<project-ref>-auth-token`. */
const isAuthKey = (k: string) => k.startsWith("sb-") && k.includes("auth-token");

function safe<T>(run: () => T, fallback: T): T {
  try {
    return run();
  } catch {
    return fallback;
  }
}

/** Should this browser keep the session after the tab closes? Default yes. */
export function isRemembered(): boolean {
  if (typeof window === "undefined") return true;
  return safe(() => window.localStorage.getItem(REMEMBER_KEY) !== "0", true);
}

/**
 * Set the preference, and move any session that already exists into the
 * store it now belongs in.
 *
 * Without the move, unticking the box after signing in would leave the old
 * copy sitting in localStorage: the next write would go to sessionStorage
 * while the browser went on finding the stale one at the next visit, and
 * the visitor would stay signed in on a machine where they had explicitly
 * asked not to be. That is the one failure of this control that actually
 * matters.
 */
export function setRemembered(on: boolean): void {
  if (typeof window === "undefined") return;
  if (isRemembered() === on) {
    safe(() => window.localStorage.setItem(REMEMBER_KEY, on ? "1" : "0"), undefined);
    return;
  }
  safe(() => {
    const from = on ? window.sessionStorage : window.localStorage;
    const to = on ? window.localStorage : window.sessionStorage;
    const moving: [string, string][] = [];
    for (let i = 0; i < from.length; i++) {
      const k = from.key(i);
      if (!k || !isAuthKey(k)) continue;
      const v = from.getItem(k);
      if (v !== null) moving.push([k, v]);
    }
    for (const [k, v] of moving) {
      to.setItem(k, v);
      from.removeItem(k);
    }
    window.localStorage.setItem(REMEMBER_KEY, on ? "1" : "0");
  }, undefined);
}

/**
 * One adapter, asked fresh on every call which cupboard is in use — so a
 * visitor who changes their mind mid-session is obeyed from the next write
 * onward rather than at the next page load.
 *
 * `removeItem` clears BOTH, always: signing out has to mean signed out
 * wherever the token happens to be.
 */
const authStorage = {
  getItem(k: string) {
    return safe(
      () => (isRemembered() ? window.localStorage : window.sessionStorage).getItem(k),
      null,
    );
  },
  setItem(k: string, v: string) {
    safe(
      () => (isRemembered() ? window.localStorage : window.sessionStorage).setItem(k, v),
      undefined,
    );
  },
  removeItem(k: string) {
    safe(() => window.localStorage.removeItem(k), undefined);
    safe(() => window.sessionStorage.removeItem(k), undefined);
  },
};

let clientPromise: Promise<SupabaseClient | null> | null = null;

export function getSupabase(): Promise<SupabaseClient | null> {
  /* Never during SSR: building an auth client on the server would either read
   * a session belonging to nobody or reach for localStorage and throw. */
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!url || !key) return Promise.resolve(null);

  if (!clientPromise) {
    clientPromise = import("@supabase/supabase-js")
      .then(async ({ createClient }) => {
        const client = createClient(url, key, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            /* See STAY SIGNED IN above: localStorage or sessionStorage,
             * decided per call by the visitor's own choice. */
            storage: authStorage,
            /* Left on, but it can no longer be what saves us: this module is
             * imported dynamically, so by the time the client exists the
             * router has already stripped the URL it would have read. The
             * handoff below is the load-bearing half. */
            detectSessionInUrl: true,
          },
        });

        /* The session a sign-in email handed back, rescued from the address
         * bar by the blocking script in <head> before anything could drop
         * it. Applied here rather than in a component so that EVERY caller
         * of getSupabase() — the auth provider, a loader, a stray effect —
         * gets a client that is already signed in, instead of a race over
         * who installs the session first. */
        const handoff = takeAuthHandoff();
        if (handoff?.access_token && handoff.refresh_token) {
          const { error } = await client.auth.setSession({
            access_token: handoff.access_token,
            refresh_token: handoff.refresh_token,
          });
          if (error) console.error("sign-in link could not be completed", error.message);
          else markArrivedFromLink();
        } else if (handoff?.code) {
          /* PKCE: the query carried a code instead of tokens. Only works in
           * the browser that asked for the link, because the verifier lives
           * in its storage — which is the flow's design, not a fault here. */
          const { error } = await client.auth.exchangeCodeForSession(handoff.code);
          if (error) console.error("sign-in link could not be completed", error.message);
          else markArrivedFromLink();
        } else if (handoff?.error) {
          console.error("sign-in link rejected:", handoff.error);
        }

        return client;
      })
      .catch((e) => {
        /* A failed chunk fetch must not poison the memo — the next caller
         * should be able to try again rather than inherit a rejected promise
         * for the life of the page. */
        console.error("could not load supabase-js", e);
        clientPromise = null;
        return null;
      });
  }

  return clientPromise;
}
