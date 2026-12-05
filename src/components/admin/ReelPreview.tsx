import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { REEL_URL, reelEdited, reelHash, type ReelDoc } from "@/lib/reel";

/**
 * The house reel, playing the words being typed — above the "House reel"
 * form, before anything is saved.
 *
 * It is the real reel (public/reel), not a mock-up: the same file the home
 * page plays, fed the draft through its URL hash. Typing reloads it half a
 * second after the last keystroke, at the scene that was showing, so an
 * editor working on the price stays on the price.
 */

const B = 60 / 78;
/** Where each thing being edited is on screen, in beats. */
const SCENES: [string, number][] = [
  ["Record", 3.2],
  ["Rooms", 10.6],
  ["Crew", 14.6],
  ["Tee", 17.5],
  ["Numbers", 23.9],
  ["Shop", 26.6],
  ["House", 33.6],
  ["End", 37.2],
];

export function ReelPreview({ draft }: { draft: unknown }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const at = useRef<number | undefined>(undefined);
  const [hash, setHash] = useState(() => reelHash(draft as Partial<ReelDoc>));
  const [paused, setPaused] = useState(false);
  const [scene, setScene] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(
      () => setHash(reelHash(draft as Partial<ReelDoc>, at.current)),
      500,
    );
    return () => window.clearTimeout(id);
  }, [draft]);

  const send = (msg: Record<string, unknown>) =>
    frame.current?.contentWindow?.postMessage({ reel: 1, ...msg }, window.location.origin);

  const jump = (name: string, beat: number) => {
    at.current = beat * B;
    setScene(name);
    send({ seek: beat * B });
  };

  const togglePause = () => {
    send({ pause: !paused });
    setPaused((p) => !p);
  };

  const edited = reelEdited(draft as Partial<ReelDoc>);

  return (
    <div className="mb-10 max-w-[960px]">
      <div className="relative aspect-video w-full overflow-hidden border border-line bg-[#050505]">
        <iframe
          ref={frame}
          /* the src changes only in its hash, which the reel answers by
           * reloading itself with the new words */
          src={`${REEL_URL}?live=1&auto=1${hash}`}
          title="House reel preview"
          className="absolute inset-0 h-full w-full border-0"
          onLoad={() => {
            if (paused) send({ pause: true });
          }}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={togglePause}
          aria-label={paused ? "Play the preview" : "Pause the preview"}
          className="flex h-9 w-9 items-center justify-center border border-line text-text transition-colors duration-300 hover:border-acid-type"
        >
          {paused ? <Play size={14} /> : <Pause size={14} />}
        </button>
        {SCENES.map(([name, beat]) => (
          <button
            key={name}
            type="button"
            onClick={() => jump(name, beat)}
            aria-pressed={scene === name}
            className="h-9 border border-line px-3 font-ui text-[11px] font-bold uppercase tracking-[0.1em] text-mute transition-colors duration-300 hover:border-acid-type hover:text-text aria-pressed:border-acid-type aria-pressed:text-acid-type"
          >
            {name}
          </button>
        ))}
      </div>

      <p className="mt-3 font-ui text-[13px] leading-[1.5] text-mute">
        {edited
          ? "Your words differ from the original, so once saved the home page plays this reel live — drawn in the visitor's browser, with the same soundtrack."
          : "Everything matches the original, so the home page plays the rendered film."}
      </p>
    </div>
  );
}
