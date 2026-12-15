import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, Pause, Play, Maximize } from "lucide-react";
import { GridRules } from "@/components/lb/GridRules";
import { MarginNotes, Eyebrow } from "@/components/lb/Section";
import { images, type ImageEntry } from "@/generated/images";
import { ensureGsap, prefersReducedMotion, ScrollTrigger } from "@/lib/motion";
import { useFilm, useReel, useSection, useWords } from "@/cms/hooks";
import {
  REEL_POSTER_SECONDS,
  REEL_SECONDS,
  REEL_SOUNDTRACK,
  REEL_URL,
  reelEdited,
  reelHash,
} from "@/lib/reel";

/** Play and pause, the same whether the film is a <video> or the live reel. */
type Player = { play: () => Promise<boolean>; pause: () => void; paused: () => boolean };

/**
 * The home film — the house reel, opening to full screen as you scroll.
 *
 * The frame starts as a window in the page and is pulled open to the full
 * viewport by scroll position, then closes again on the way out. It plays
 * itself when it arrives and stops the moment it leaves, so nothing is
 * decoding video off-screen.
 *
 * HOW IT FITS THE SCREEN
 * Open, the frame IS the film: exactly 16:9, as large as the viewport
 * allows — the full width on a 16:9 screen, the full height on anything
 * wider (a laptop with its browser bars is usually ~16:7.5), the full
 * width again on anything squarer — and centred, with the page's own grid
 * around it. Nothing is cropped (the reel sets its chapter names right at
 * its edges) and there is no band of empty black inside the frame, which
 * is what the old full-viewport stage showed on every screen that was not
 * exactly 16:9, with the controls floating in it.
 *
 * HOW THE OPENING IS DONE
 * `scale`, on the GPU. It used to animate `clip-path: inset()`, which keeps
 * the picture still but makes the browser repaint the whole clipped area —
 * a playing 1080p60 video — on every frame of the scroll; measured, the
 * film dropped one frame in five while you scrolled past it. A transform
 * is composited: the video layer is just drawn at a new size. It does not
 * re-fit object-fit the way resizing the box would, so the picture does
 * not breathe.
 *
 * WHY IT IS NOT WRAPPED IN ScrollDepth
 * The stage is `position: sticky`, and a transformed ancestor re-bases
 * sticky against the transform instead of the viewport — see the note in
 * index.tsx alongside Hero, ThreeWaysIn, DropRail and Services.
 *
 * WHEN THE CMS HAS NO FILM
 * The video and its still come from the CMS ("Home film" on the home
 * page). An empty video field means the house reel, which ships with the
 * site in /video — not a still photograph in a frame built to play film.
 * The live "Home film" document was saved before the reel existed, with
 * the video blank, and that saved row outranks the seed; without this
 * fallback the landing page showed Room A's photo where the reel belongs.
 * An editor who sets a video still gets theirs, with their own still.
 */
const HOUSE_REEL = "/video/limon-bandit-house.mp4";
/* The phone cut: 1280x720 at 30fps, 2.6 MB against 5.6 — half the pixels
 * and half the frames to decode on the device least able to spare them,
 * at a size a phone's 390px-wide player cannot tell from 1080p. Chosen by
 * <source media>, which every current browser honours; an old one ignores
 * the media query and simply plays this, which still works. */
const HOUSE_REEL_PHONE = "/video/limon-bandit-house-720.mp4";
const HOUSE_REEL_POSTER = "/video/limon-bandit-house.jpg";

/* A still can be a manifest key (built-in art, served at its largest AVIF)
 * or an uploaded URL. */
function posterUrl(value: string): string {
  const entry = (images as Record<string, ImageEntry | undefined>)[value];
  if (entry) return entry.avif.at(-1)?.url ?? entry.fallback;
  return value || (images["room-a"].avif.at(-1)?.url ?? images["room-a"].fallback);
}

/* The window it opens from: the film at 62% of its open size. The same
 * number is the stage's server-rendered md:scale, so nothing jumps when
 * the script arrives. */
const CLOSED_SCALE = 0.62;

export function RoomFilm() {
  const copy = useSection("home", "film");
  const w = useWords("home");
  const film = useFilm();
  const reelDoc = useReel();
  const chosen = film.video?.trim() ?? "";
  /* "The house reel" is the default and also what the live CMS names
   * explicitly; either way it is the reel, not an editor's own film. */
  const isHouse = !chosen || chosen === HOUSE_REEL;
  const src = isHouse ? HOUSE_REEL : chosen;
  /* The editor's still belongs to the editor's film; the reel has its own. */
  const poster = isHouse ? HOUSE_REEL_POSTER : posterUrl(film.poster ?? "");
  /* LIVE: the house reel with words an editor has changed (Home → "House
   * reel — words & numbers"). A rendered MP4 cannot know them, so the reel
   * is drawn in the page from its source instead — see lib/reel. Unchanged,
   * the MP4 plays: motion-blurred, frame-exact, the same on every device. */
  const live = isHouse && reelEdited(reelDoc);
  const reelSrc = `${REEL_URL}?live=1${reelHash(reelDoc)}`;
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const reelFrame = useRef<HTMLIFrameElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const livePlayer = useRef<Player | null>(null);
  /* SOUND ON BY DEFAULT. The film tries to play with its soundtrack; a
   * browser only allows that once the visitor has interacted with the site
   * (a click, a tap, a key — scrolling does not count), so if it is
   * refused the film plays muted rather than not at all, and the sound
   * comes on at the visitor's next click or key anywhere on the page.
   * `autoMuted` marks "muted by the browser, not by the visitor": a
   * visitor's own mute is never undone. */
  const [muted, setMuted] = useState(false);
  const autoMuted = useRef(false);
  const openedOnce = useRef(false);
  const [playing, setPlaying] = useState(false);
  /* an iPhone cannot put an iframe full screen; only learnable after mount */
  const [canFullscreen, setCanFullscreen] = useState(true);
  useEffect(() => {
    setCanFullscreen(!live || Boolean(document.fullscreenEnabled));
  }, [live]);

  /* One interface over both kinds of film, for the scroll trigger and the
   * buttons. Read through a ref so the trigger (set up once) always reaches
   * the film that is mounted now. */
  const player = (): Player | null => {
    if (live) return livePlayer.current;
    const v = video.current;
    if (!v || !v.currentSrc) return null;
    return {
      play: async () => {
        /* The house reel opens on its strongest frame. Its first second and
         * a half is a black field with one acid dot — the hook, in a loop —
         * so on a first play the window opened onto a black screen for most
         * of a scroll. The first play starts at the frame the poster is
         * taken from (the mascot print); every loop after that runs whole. */
        if (isHouse && !openedOnce.current && v.currentTime < REEL_POSTER_SECONDS) {
          openedOnce.current = true;
          try {
            v.currentTime = REEL_POSTER_SECONDS;
          } catch {
            /* before metadata: it starts at 0, which is still the reel */
          }
        }
        try {
          await v.play();
          return true;
        } catch {
          if (v.muted) return false;
          /* sound refused: play muted, unmute on the next interaction */
          v.muted = true;
          autoMuted.current = true;
          setMuted(true);
          try {
            await v.play();
            return true;
          } catch {
            return false;
          }
        }
      },
      pause: () => v.pause(),
      paused: () => v.paused,
    };
  };
  const playerRef = useRef(player);
  playerRef.current = player;

  /* ---- the live reel: the page owns the clock and the sound ----
   * The soundtrack is an <audio> here, in the page, because unmuting is
   * only allowed from a click in the same document as the sound; the
   * iframe just draws whatever moment it is told. When the audio plays it
   * is the clock (picture and kick drum stay locked); if it cannot, the
   * picture keeps time from performance.now. */
  useEffect(() => {
    if (!live) return;
    const f = reelFrame.current;
    const a = audio.current;
    if (!f) return;
    type ReelWindow = Window & { seek?: (t: number) => void; ready?: Promise<unknown> };
    const win = () => f.contentWindow as ReelWindow | null;
    let ready = false;
    let raf = 0;
    let running = false;
    let start = 0;
    let offset = 0;
    const now = () =>
      a && !a.paused && a.readyState >= 2
        ? a.currentTime % REEL_SECONDS
        : (offset + (performance.now() - start) / 1000) % REEL_SECONDS;
    const onLoad = () => {
      const w = win();
      void w?.ready?.then(() => {
        ready = true;
        if (!running) w.seek?.(REEL_POSTER_SECONDS);
      });
    };
    f.addEventListener("load", onLoad);
    if (win()?.ready) onLoad();
    const tick = () => {
      if (ready) win()?.seek?.(now());
      raf = requestAnimationFrame(tick);
    };
    livePlayer.current = {
      play: async () => {
        if (running) return true;
        running = true;
        start = performance.now();
        if (a) {
          try {
            if (a.readyState >= 1) a.currentTime = offset;
            try {
              await a.play();
            } catch {
              /* sound refused: play muted, unmute on the next interaction */
              a.muted = true;
              autoMuted.current = true;
              setMuted(true);
              await a.play();
            }
          } catch {
            /* the picture keeps its own time */
          }
        }
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(tick);
        return true;
      },
      pause: () => {
        if (!running) return;
        offset = now();
        running = false;
        a?.pause();
        cancelAnimationFrame(raf);
      },
      paused: () => !running,
    };
    return () => {
      f.removeEventListener("load", onLoad);
      cancelAnimationFrame(raf);
      a?.pause();
      livePlayer.current = null;
      setPlaying(false);
    };
  }, [live, reelSrc]);

  useEffect(() => {
    if (audio.current) audio.current.muted = muted;
  }, [muted, live]);

  /* The first click, tap or key anywhere on the page counts as the
   * permission the browser was waiting for: if the film was muted for want
   * of it, the sound comes on. Presses on the film's own controls are left
   * to those controls, so pressing "mute" means mute. */
  useEffect(() => {
    const onActivate = (e: Event) => {
      if (!autoMuted.current) return;
      const t = e.target as Element | null;
      if (t?.closest?.("[data-film-controls]")) return;
      autoMuted.current = false;
      const el = live ? audio.current : video.current;
      if (el) el.muted = false;
      setMuted(false);
    };
    const kinds = ["pointerdown", "keydown", "touchend"] as const;
    for (const k of kinds) document.addEventListener(k, onActivate, true);
    return () => {
      for (const k of kinds) document.removeEventListener(k, onActivate, true);
    };
  }, [live]);

  useEffect(() => {
    const el = root.current;
    const frame = stage.current;
    if (!el || !frame) return;

    const gsap = ensureGsap();
    if (!gsap) return;

    const reduced = prefersReducedMotion();

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      /* The window-opening is a desktop move. Reduced motion gets the frame
       * open and still — the film is the content, the opening is not — and
       * so does a phone: a 16:9 film on a portrait screen is a 211px strip,
       * and opening a window onto it across a screen and a half of black
       * was mostly black. On a phone it is an ordinary 16:9 player in the
       * page (see the stage's classes), open from the start. */
      mm.add({ wide: "(min-width: 768px)", calm: "(prefers-reduced-motion: reduce)" }, (c) => {
        const { wide, calm } = c.conditions as { wide: boolean; calm: boolean };
        if (!wide || calm) {
          gsap.set(frame, { scale: 1 });
          return;
        }
        gsap.fromTo(
          frame,
          { scale: CLOSED_SCALE, transformOrigin: "50% 50%", force3D: true },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top top",
              /* opens over the first half of the container and holds wide
               * for the rest, so it is full screen while you watch rather
               * than only at one exact scroll position */
              end: "50% top",
              scrub: 0.5,
              invalidateOnRefresh: true,
            },
          },
        );
      });

      /* No film grain over the film. The grain (lb/Noise) is a fixed,
       * full-screen layer with a blend mode, and a blended layer over a
       * playing video makes the browser re-blend every video frame while
       * the page scrolls: measured at 1440x900, it cost 35 of ~220 frames
       * of the film and every slow frame of the scroll; with the grain away
       * it was 3 and none. The reel has its own surface anyway. The class
       * is on <html> so the rule lives with the grain's own CSS. */
      ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => document.documentElement.classList.toggle("lb-film-on", self.isActive),
      });

      /* Play only while it is on screen. A muted, looping video left
       * decoding above the fold is the kind of thing that quietly costs a
       * laptop its battery on a long page. */
      ScrollTrigger.create({
        trigger: el,
        start: "top 70%",
        end: "bottom 30%",
        onToggle: (self) => {
          /* Whichever film is mounted now; skip when there is none. */
          const p = playerRef.current();
          if (!p) return;
          if (self.isActive && !reduced) {
            /* Autoplay can still be refused; the poster stays up and the
             * play control is there, which is the correct outcome. */
            void p.play().then((ok) => setPlaying(ok));
          } else {
            p.pause();
            setPlaying(false);
          }
        },
      });
    }, el);

    return () => {
      document.documentElement.classList.remove("lb-film-on");
      mm.revert();
      ctx.revert();
    };
  }, []);

  /* The CMS can supply (or change) the film after the element mounted; a
   * swapped <source> is ignored until the element is told to reload. */
  useEffect(() => {
    video.current?.load();
  }, [src]);

  const toggle = () => {
    const p = player();
    if (!p) return;
    if (p.paused()) {
      void p.play().then((ok) => setPlaying(ok));
    } else {
      p.pause();
      setPlaying(false);
    }
  };

  /* Full screen. The stage, not the <video>, where the browser allows it, so
   * the house's own play and sound controls come along; a phone turned
   * sideways then gets the whole film. An iPhone only lets a <video> itself
   * go full screen, into its native player, which carries its own controls.
   * On Android the screen is asked to turn landscape as well — a request a
   * browser is free to refuse. */
  const fullscreen = () => {
    const frame = stage.current;
    const v = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!frame) return;
    const landscape = () => {
      const o = screen.orientation as ScreenOrientation & {
        lock?: (o: string) => Promise<void>;
      };
      o?.lock?.("landscape").catch(() => {});
    };
    if (frame.requestFullscreen) {
      frame
        .requestFullscreen()
        .then(landscape)
        .catch(() => v?.webkitEnterFullscreen?.());
    } else {
      v?.webkitEnterFullscreen?.();
    }
    if (player()?.paused()) toggle();
  };

  return (
    <section className="relative w-full bg-surface-deep">
      <MarginNotes index="08" name="House Reel" />

      {/* The header sits on the page, above the film — not on it.
       *
       * It is in normal flow, so it scrolls away before the stage pins and
       * the picture is never carrying type. That is the distinction: the
       * film plays clean, and the section still announces itself the way
       * every other section on this page does. */}
      <div className="shell relative z-[2] pb-14 pt-[96px]">
        <div className="section-head">
          <div className="md:col-span-1">
            <Eyebrow surface="bg-surface-deep">{copy.eyebrow}</Eyebrow>
          </div>
          <div className="md:col-span-2">
            <h2 className="t-h2 text-text">{copy.heading}</h2>
          </div>
          <div className="flex items-end md:col-span-1">
            <p className="section-lede font-ui text-[15px] leading-[1.5] text-mute">
              {copy.standfirst}
            </p>
          </div>
        </div>
      </div>

      <div
        ref={root}
        aria-label={w.filmLabel}
        /* 1.7 viewports on a desktop: one to open in, and most of one to watch
         * through (it was two; the hold read as a stall).
         * On a phone it is only as tall as the film — a full-width 16:9
         * player in the page, no pin and no hold. It used to be 140svh of
         * scroll with a 211px strip of film in the middle of a black
         * screen; the reel letterboxes on a portrait phone however it is
         * framed, so the frame might as well be the film's own shape. */
        className="relative w-full md:h-[170vh]"
      >
        <div className="relative aspect-video w-full overflow-hidden md:sticky md:top-0 md:flex md:aspect-auto md:h-[100svh] md:items-center md:justify-center">
          <GridRules tone="dark" />

          {/* The film's own 16:9 box: the whole player on a phone; from md
           * up the largest 16:9 that fits the viewport, centred by the
           * flex parent. Scaled (the window) only from md up and only until
           * the scrub runs, so a phone's first paint is already open. The
           * ground is the stage's colour so a film of another shape
           * letterboxes invisibly, here and in full screen. */}
          <div
            ref={stage}
            className="absolute inset-0 bg-surface-deep will-change-transform md:relative md:inset-auto md:aspect-video md:w-[min(100%,calc(100svh*16/9))] md:scale-[0.62]"
          >
            {live ? (
              <>
                {/* The reel itself, drawn with the CMS's words. Not a
                 * focus stop and not clickable: the house's own controls
                 * below drive it, as they drive the <video>. It fits
                 * itself 16:9 inside the frame on #050505, like the MP4's
                 * object-contain. Lazy, because it sits far down the page. */}
                <iframe
                  ref={reelFrame}
                  src={reelSrc}
                  title={w.filmLabel}
                  tabIndex={-1}
                  aria-hidden="true"
                  loading="lazy"
                  className="pointer-events-none absolute inset-0 h-full w-full border-0"
                />
                <audio ref={audio} src={REEL_SOUNDTRACK} loop muted preload="none" />
              </>
            ) : (
              <video
                ref={video}
                /* contain, not cover: the house reel sets type and UI right out to
                 * the 16:9 edges, and cover would crop them on anything narrower —
                 * a portrait phone kept only the middle third. The film's ground is
                 * the same #050505 as this stage, so the bars are invisible, and a
                 * 16:9 screen is still filled edge to edge. */
                className="h-full w-full object-contain"
                poster={poster}
                muted={muted}
                loop
                playsInline
                preload="metadata"
                /* No `controls`: the page supplies its own, so the film keeps
                 * the house's chrome instead of the browser's. */
              >
                {isHouse ? (
                  <source src={HOUSE_REEL_PHONE} type="video/mp4" media="(max-width: 767px)" />
                ) : null}
                {src ? <source src={src} type="video/mp4" /> : null}
              </video>
            )}

            {/* Nothing is laid over the picture — no scrim, no CRT ruling, no
             * slate, no title. The film is the content and it plays clean.
             *
             * The section keeps its aria-label, so it is still announced as
             * "The Limon Bandit house reel" even though nothing says so on screen; the
             * name was never carrying information the picture did not. */}

            {/* Controls only. An autoplaying film has to be stoppable, so
             * these stay — icon buttons with labels for assistive tech, no
             * visible type on the picture. */}
            <div
              hidden={!src}
              data-film-controls
              className="absolute inset-x-0 bottom-0 flex justify-end p-3 md:p-8 [:fullscreen_&]:p-[max(1.5rem,env(safe-area-inset-bottom))]"
            >
              <div className="flex shrink-0 items-center gap-2 md:gap-3">
                <button
                  type="button"
                  onClick={toggle}
                  aria-label={playing ? w.filmPause : w.filmPlay}
                  className="flex h-11 w-11 items-center justify-center border border-line bg-surface-deep/70 md:h-12 md:w-12 text-text transition-colors duration-300 hover:border-acid-type"
                >
                  {playing ? <Pause size={16} /> : <Play size={16} />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    /* the visitor's own choice — never undone automatically */
                    autoMuted.current = false;
                    setMuted((m) => !m);
                  }}
                  aria-label={muted ? w.filmUnmute : w.filmMute}
                  aria-pressed={!muted}
                  className="flex h-11 w-11 items-center justify-center border border-line bg-surface-deep/70 md:h-12 md:w-12 text-text transition-colors duration-300 hover:border-acid-type"
                >
                  {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
                <button
                  type="button"
                  onClick={fullscreen}
                  hidden={!canFullscreen}
                  aria-label={w.filmFullscreen}
                  className="flex h-11 w-11 items-center justify-center border border-line bg-surface-deep/70 md:h-12 md:w-12 text-text transition-colors duration-300 hover:border-acid-type [:fullscreen_&]:hidden"
                >
                  <Maximize size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
