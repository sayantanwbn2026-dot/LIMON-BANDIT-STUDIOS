/**
 * Live preview: the admin shows the real site in a frame beside the editor,
 * and every unsaved change appears in it as it is typed.
 *
 * Two halves, one message:
 *
 *   ADMIN  — every open `DocEditor` mirrors its draft into `drafts` below.
 *            `LivePreview` subscribes and posts the whole set into the frame
 *            whenever it changes, and again when the frame says it is ready
 *            (a new page in the frame starts with nothing).
 *   SITE   — `ContentProvider`, only when the page was loaded as the
 *            preview frame (`?lb-preview=1`, inside a same-origin parent),
 *            lays those drafts over the stored documents. Nothing is saved
 *            and no visitor ever sees a draft: a normal page load never
 *            listens, and the parent must be the site's own admin.
 */

export const PREVIEW_PARAM = "lb-preview";

export type PreviewMessage =
  | { type: "lb-preview:docs"; docs: Record<string, unknown> }
  | { type: "lb-preview:ready" };

/** True inside the admin's preview frame. Safe on the server (false). */
export function isPreviewFrame(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (window.parent === window) return false;
    if (window.parent.location.origin !== window.location.origin) return false;
  } catch {
    return false; // cross-origin parent
  }
  return new URLSearchParams(window.location.search).get(PREVIEW_PARAM) === "1";
}

/** A path with the preview flag added, keeping any query it already has. */
export function previewUrl(path: string): string {
  const [base, query = ""] = path.split("?");
  const q = new URLSearchParams(query);
  q.set(PREVIEW_PARAM, "1");
  return `${base}?${q.toString()}`;
}

/* ---------------- admin side: the drafts being edited ---------------- */

const drafts = new Map<string, unknown>();
const listeners = new Set<() => void>();
let version = 0;

function emit() {
  version++;
  for (const l of listeners) l();
}

export function setPreviewDraft(key: string, value: unknown) {
  drafts.set(key, value);
  emit();
}

export function clearPreviewDraft(key: string) {
  if (drafts.delete(key)) emit();
}

export function previewDrafts(): Record<string, unknown> {
  return Object.fromEntries(drafts);
}

export function subscribePreview(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function previewVersion(): number {
  return version;
}
