import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Link2, Music, Upload, X } from "lucide-react";
import {
  AUDIO_ACCEPT_ATTR,
  AUDIO_BUDGET_BYTES,
  humanBytes,
  probeAudio,
  uploadAudio,
} from "@/cms/media";

/**
 * Choosing a track's audio file.
 *
 * The same two ways in as a picture or a video — upload the file, or paste a
 * link — plus the paths under /audio that the seeded tracks already use, so
 * nothing an editor has not touched stops playing.
 *
 * It plays what is set, right here, so an editor can hear that the right
 * file is attached before the visitors do. Length and size are measured and
 * shown; a heavy file is warned about, never refused, because the file the
 * editor has is the one that gets used.
 */
export function AudioPicker({
  value,
  onChange,
  note,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  note?: string;
  label: string;
}) {
  const [mode, setMode] = useState<"idle" | "url">("idle");
  const [urlDraft, setUrlDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [bytes, setBytes] = useState<number | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const src = value.trim();

  useEffect(() => {
    let alive = true;
    setDuration(null);
    if (!src) return;
    void probeAudio(src).then((d) => {
      if (alive) setDuration(d);
    });
    return () => {
      alive = false;
    };
  }, [src]);

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    const res = await uploadAudio(file);
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setBytes(file.size);
    setFileName(file.name);
    onChange(res.row.url);
  };

  const shownName = fileName ?? decodeURIComponent(src.split("/").pop() ?? "");
  const heavy = bytes !== null && bytes > AUDIO_BUDGET_BYTES;

  return (
    <div className="border border-line bg-surface-deep p-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="t-label text-acid-type">Up to 40 MB</span>
        <span className="t-label text-mute">MP3 · WAV · M4A · AAC · OGG · FLAC</span>
      </div>
      {note ? <p className="mt-1 font-ui text-[13px] leading-[1.5] text-mute">{note}</p> : null}

      {src ? (
        <div className="mt-4 border border-line bg-surface">
          <div className="flex items-center gap-3 px-3 pt-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-acid text-accent-text">
              <Music size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-ui text-[14px] font-semibold text-text">
                {shownName || "Audio file"}
              </p>
              <p className="t-label mt-0.5 text-mute">
                {duration != null ? clock(duration) : "Reading the file…"}
                {bytes !== null ? ` · ${humanBytes(bytes)}` : ""}
              </p>
            </div>
          </div>
          <audio src={src} controls preload="metadata" className="mt-3 block w-full px-3" />
          <div className="mt-2 flex justify-end border-t border-line px-3">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setBytes(null);
                setFileName(null);
              }}
              className="flex h-11 items-center gap-2 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-mute transition-colors duration-300 hover:text-danger"
            >
              <X size={12} />
              Remove
            </button>
          </div>
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input
          ref={fileRef}
          type="file"
          accept={AUDIO_ACCEPT_ATTR}
          className="hidden"
          onChange={(e) => void choose(e.target.files?.[0])}
          aria-label={`Upload ${label}`}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          className="flex h-11 items-center gap-2 border border-line-strong px-4 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-text transition-colors duration-300 hover:border-acid-type disabled:opacity-40"
        >
          <Upload size={13} />
          {busy ? "Uploading…" : src ? "Replace" : "Upload audio"}
        </button>
        <button
          type="button"
          onClick={() => setMode(mode === "url" ? "idle" : "url")}
          className="flex h-11 items-center gap-2 border border-line-strong px-4 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-text transition-colors duration-300 hover:border-acid-type"
        >
          <Link2 size={13} />
          Use a link
        </button>
      </div>

      {busy ? (
        <p className="mt-2 font-ui text-[13px] text-mute">
          Uploading — a big file can take a minute. Keep this page open.
        </p>
      ) : null}

      {mode === "url" ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://…/track.mp3 or /audio/track.mp3"
            className="h-11 min-w-0 flex-1 border border-line bg-surface px-3 font-ui text-[14px] text-text"
          />
          <button
            type="button"
            onClick={() => {
              const v = urlDraft.trim();
              if (!/^(https?:\/\/.+|\/.+)/i.test(v)) {
                setError("That should start with https:// or /audio/");
                return;
              }
              setError(null);
              setBytes(null);
              setFileName(null);
              onChange(v);
              setUrlDraft("");
              setMode("idle");
            }}
            className="h-11 shrink-0 border border-line-strong px-4 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-text transition-colors duration-300 hover:border-acid-type"
          >
            Use it
          </button>
        </div>
      ) : null}

      {error ? <Note level="bad">{error}</Note> : null}
      {heavy ? (
        <Note level="warn">
          {humanBytes(bytes)} is heavy: the track takes a while to start and to draw its waveform on
          a phone. An MP3 at 256–320 kbps sounds the same and is a third of the size.
        </Note>
      ) : null}
    </div>
  );
}

function clock(s: number) {
  const m = Math.floor(s / 60);
  const r = Math.round(s % 60);
  return `${m}:${String(r).padStart(2, "0")}`;
}

function Note({ level, children }: { level: "ok" | "warn" | "bad"; children: React.ReactNode }) {
  const tone = level === "bad" ? "text-danger" : level === "warn" ? "text-acid-type" : "text-mute";
  return (
    <p className={`mt-2 flex items-start gap-2 font-ui text-[13px] leading-[1.5] ${tone}`}>
      <span className="mt-[3px] shrink-0">
        {level === "ok" ? <Check size={13} /> : <AlertTriangle size={13} />}
      </span>
      <span>{children}</span>
    </p>
  );
}
