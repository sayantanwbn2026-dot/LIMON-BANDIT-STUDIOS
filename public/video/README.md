# Drop the films here

## The label's music videos

The label page's "Three to watch" cards play files from this folder through
the theatre player (src/components/label/VideoTheater.tsx). Which films are
featured, and where each one's files live, is set in the admin under
**Label → Music videos** — tick "Feature" on up to three.

Each film can have up to three encodes of the same cut. The player offers
whichever exist and starts on the one the visitor's screen can use:

| Admin field       | Size      | Suggested name         |
| ----------------- | --------- | ---------------------- |
| 4K file (2160p)   | 3840×2160 | `rusted-gold-2160.mp4` |
| HD file (1080p)   | 1920×1080 | `rusted-gold-1080.mp4` |
| Light file (720p) | 1280×720  | `rusted-gold-720.mp4`  |

Encode H.264 (High profile, level 5.1 for 4K) with AAC audio in MP4 and
`-movflags +faststart`, so playback starts before the whole file arrives.
For anything longer than a minute or two, host the files elsewhere (a CDN,
a storage bucket) and put the links in the admin instead — or paste a
YouTube or Vimeo link, which plays in their own player at up to 4K.

`rusted-gold-2160.mp4`, `terminus-2160.mp4` and `park-circus-2160.mp4` are
**placeholders** — a slow camera move over each release's artwork, cut to
the placeholder audio — made by `bun run films` (scripts/films.mjs, needs
ffmpeg). Replace them with the real films under the same names, or point the
admin at the real ones, then delete the script.

## The home film — the house reel

`RoomFilm` (src/components/sections/RoomFilm.tsx) plays whatever the admin's
**Home → Home film** points at. It ships pointing at:

    public/video/limon-bandit-house.mp4   1920×1080, 60fps, H.264 + AAC
    public/video/limon-bandit-house.jpg   its still frame

38 beats at 78 BPM (29.2s) of motion graphics built from the house kit:
Sora, acid / mute / line on black, and Limon as a screen print. The last
frame is the first frame, so the section's loop is seamless, and the
soundtrack is on the same beat grid.

It is encoded for autoplay (muted, `+faststart`, a few MB). Replace it under
the same name to change the film everywhere, or upload another and point the
admin at it.

### Its words and numbers are editable

The reel is drawn from code, and its source ships with the site in
`public/reel/` (index.html, the Sora files, Limon's two prints). Every word
and number in it — the chapter names, the four rooms, the crew, the four
stats, the product card, the record's ring and badge, the closing line — is
set in the admin under **Home → House reel — words & numbers**, with a live
preview that plays the unsaved draft.

- While nothing there differs from the original, the home page plays
  `limon-bandit-house.mp4` (motion-blurred, frame-exact).
- Change anything and it plays `public/reel/` live in the page with those
  words, keeping time to `limon-bandit-house.m4a` — the MP4's own
  soundtrack, extracted (`ffmpeg -i limon-bandit-house.mp4 -vn -c:a copy`).
  **Reset** in the admin brings the MP4 back.
- The end title, LIMON BANDIT, is fixed: its O is the circle the film is
  built from.

`src/lib/reel.ts` holds the defaults and limits; `reel.test.ts` fails if they
drift from `DEFAULT_DATA` in the reel. To re-render the MP4 with new words,
use the source in `showreel.local/` (render.mjs) with the words written into
its defaults.
