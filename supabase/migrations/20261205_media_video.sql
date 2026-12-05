-- Let the media bucket hold the videos the admin already uploads into it.
--
-- Applied to the live project (limon-bandit-shop) on 2026-12-05. Safe to
-- re-run.
--
-- The admin's VideoPicker (Home film, opening sequence) uploads MP4, WebM
-- and MOV files of up to 24 MB into the public `media` bucket — see
-- VIDEO_ACCEPTED and VIDEO_MAX_BYTES in src/cms/media.ts. The bucket was
-- created for pictures only: image types and a 20 MB ceiling. Storage
-- checks both before the upload policy is even consulted, so every video
-- an editor picked was refused with a mime-type error and the slot stayed
-- empty.
--
-- Writes stay admin-only (media_insert_admin); this changes what the
-- bucket accepts, not who may write to it. The image types are unchanged,
-- and the per-image 20 MB check still runs in the browser (MAX_BYTES).

update storage.buckets
   set allowed_mime_types = array[
         'image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/svg+xml',
         'video/mp4', 'video/webm', 'video/quicktime'
       ],
       file_size_limit = 25165824 -- 24 MB, VIDEO_MAX_BYTES
 where id = 'media';
