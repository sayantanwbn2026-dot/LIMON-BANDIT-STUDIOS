-- Let the media bucket hold the label's audio tracks.
--
-- Applied to the live project (limon-bandit-shop) on 2026-12-25. Safe to
-- re-run.
--
-- The admin's AudioPicker (Label → Player tracks → Audio file) uploads MP3,
-- WAV, M4A/AAC, OGG and FLAC files of up to 40 MB into the public `media`
-- bucket — see AUDIO_ACCEPTED and AUDIO_MAX_BYTES in src/cms/media.ts.
--
-- The bucket ceiling rises from 24 MB to 40 MB because a bucket has one
-- limit for every file. Pictures (20 MB) and videos (24 MB) keep their own
-- tighter limits, checked in the browser before the upload starts.
--
-- Writes stay admin-only (media_insert_admin); this changes what the bucket
-- accepts, not who may write to it.

update storage.buckets
   set allowed_mime_types = array[
         'image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/svg+xml',
         'video/mp4', 'video/webm', 'video/quicktime',
         'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave',
         'audio/mp4', 'audio/x-m4a', 'audio/m4a', 'audio/aac',
         'audio/ogg', 'audio/flac', 'audio/x-flac'
       ],
       file_size_limit = 41943040 -- 40 MB, AUDIO_MAX_BYTES
 where id = 'media';
