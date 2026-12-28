import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ExternalLink, RotateCw } from "lucide-react";
import { previewDrafts, previewUrl, subscribePreview, type PreviewMessage } from "@/cms/preview";

/**
 * The editor with the real page beside it.
 *
 * The page is the live site in a same-origin frame, loaded with
 * `?lb-preview=1`. Every open editor's draft is posted into it as it is typed
 * (see cms/preview.ts), so a heading, a price or a photo changes in the
 * preview the moment it changes in the form — saved or not. The frame is a
 * real page: links work, it scrolls, and it can be shown at a desktop width
 * (scaled to fit) or at a phone's.
 *
 * Below 1280px there is no room for both, so the pane steps aside and the
 * editor has the screen; "View live" still opens the page.
 */

type Mode = "off" | "desktop" | "phone";
const MODE_KEY = "lb-admin-preview";
const DESKTOP_W = 1440;
const PHONE_W = 390;
const PHONE_H = 844;

export function WithLivePreview({ path, children }: { path: string; children: ReactNode }) {
  const [mode, setMode] = useState<Mode>("desktop");

  useEffect(() => {
    const saved = localStorage.getItem(MODE_KEY);
    if (saved === "off" || saved === "desktop" || saved === "phone") setMode(saved);
  }, []);

  const choose = (m: Mode) => {
    setMode(m);
    localStorage.setItem(MODE_KEY, m);
  };

  return (
    <div
      className={
        mode === "off" ? "" : "xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] xl:gap-8"
      }
    >
      <div className="min-w-0">
        <div className="mb-6 hidden justify-end xl:flex">
          <ModeSwitch mode={mode} onChange={choose} />
        </div>
        {children}
      </div>
      {mode !== "off" ? (
        <div className="hidden xl:block">
          <div className="sticky top-6">
            <PreviewFrame path={path} mode={mode} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ModeSwitch({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const opts: { m: Mode; label: string }[] = [
    { m: "off", label: "No preview" },
    { m: "desktop", label: "Desktop" },
    { m: "phone", label: "Phone" },
  ];
  return (
    <div role="group" aria-label="Preview" className="flex border border-line-strong">
      {opts.map((o) => (
        <button
          key={o.m}
          type="button"
          aria-pressed={mode === o.m}
          onClick={() => onChange(o.m)}
          className="h-10 px-4 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-mute transition-colors duration-200 hover:text-text aria-pressed:bg-acid aria-pressed:text-accent-text"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function PreviewFrame({ path, mode }: { path: string; mode: "desktop" | "phone" }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [key, setKey] = useState(0);

  /* Fit the virtual screen into the pane. */
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const send = useCallback(() => {
    const win = frame.current?.contentWindow;
    if (!win) return;
    const msg: PreviewMessage = { type: "lb-preview:docs", docs: previewDrafts() };
    win.postMessage(msg, window.location.origin);
  }, []);

  /* Push drafts as they change (one post per frame at most) … */
  useEffect(() => {
    let raf = 0;
    const off = subscribePreview(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(send);
    });
    return () => {
      off();
      cancelAnimationFrame(raf);
    };
  }, [send]);

  /* … and whenever a page in the frame says it is ready for them. */
  useEffect(() => {
    const onMessage = (e: MessageEvent<PreviewMessage>) => {
      if (e.origin !== window.location.origin) return;
      if (e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "lb-preview:ready") send();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [send]);

  const vw = mode === "desktop" ? DESKTOP_W : PHONE_W;
  const scale =
    mode === "desktop" ? size.w / DESKTOP_W : Math.min(1, size.w / PHONE_W, (size.h - 8) / PHONE_H);
  const vh = mode === "desktop" ? (scale > 0 ? size.h / scale : 900) : PHONE_H;

  return (
    <div className="border border-line bg-surface-deep">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <p className="min-w-0 truncate font-ui text-[12px] text-mute">
          <span className="text-acid-type">Live preview</span> · updates as you type · not public
          until you save
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setKey((k) => k + 1)}
            aria-label="Reload preview"
            className="tap flex h-8 w-8 items-center justify-center text-mute transition-colors duration-200 hover:text-acid-type"
          >
            <RotateCw size={14} />
          </button>
          <a
            href={path}
            target="_blank"
            rel="noreferrer"
            aria-label="Open the live page in a new tab"
            className="tap flex h-8 w-8 items-center justify-center text-mute transition-colors duration-200 hover:text-acid-type"
          >
            <ExternalLink size={14} />
          </a>
        </div>
      </div>
      <div
        ref={box}
        className={`relative h-[calc(100svh-120px)] overflow-hidden ${mode === "phone" ? "flex justify-center pt-1" : ""}`}
      >
        {size.w > 0 ? (
          <div
            style={{
              width: vw * scale,
              height: vh * scale,
            }}
            className={
              mode === "phone" ? "overflow-hidden rounded-[22px] border border-line-strong" : ""
            }
          >
            <iframe
              key={`${key}-${mode}`}
              ref={frame}
              title={`Live preview of ${path}`}
              src={previewUrl(path)}
              style={{
                width: vw,
                height: vh,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
              className="block border-0 bg-surface-deep"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
