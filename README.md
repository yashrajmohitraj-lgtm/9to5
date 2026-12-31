# CineVerse

CineVerse is a mobile-first React catalog with an in-page player. The Movies tab and `#free` contain full-length classics only. `#shorts`, `#tv` and `#discover` separate shorts, TV episodes and trailer listings. Cinemeta supplies discovery metadata. A trailer ID never supplies a full movie.

## Run locally

Use Node 22 or later. Run `npm ci`, then `npm run build` and `python3 -m http.server 8080`. The static Cloudflare Pages deployment uses the committed app.js and app.css bundles. Update asset versions in index.html, src/index.tsx and sw.js together on release.

## Playback

Each entry in src/features.js identifies a public-domain Internet Archive item and its full MP4 editions. Check rights, runtime, decoded picture and seeking for each edition. Alternate editions share the same provider. For an unsupported or failed video the player tries the next available edition, then offers Retry. Playback depends on the browser, network and territory.

Run `python3 tests/playback.py` with Python Playwright and Chromium installed to check actual video frames at the start and after seeking to the midpoint of every listed feature. This test streams from external hosts. The optional argument is the site URL. Set CHROMIUM to a system Chromium executable to use that browser.

Animated shorts use W3C or YouTube. Settings, bookmarks and progress stay in the current browser. Backups contain viewing data. Keep them private. The offline shell caches catalog text and app resources only.

## Additional authorized streams

The Auto route uses Archive redirects. Mirror 1 and Mirror 2 use distinct Archive hosts from item metadata in src/mirrors.json. They share the same provider. Recheck byte ranges and refresh the list when storage nodes change. Recovery prefers the same edition and audio, then other editions in that language.

Edit src/streams.json at build time. Put movie sources under movies, keyed by a classic ID or a movie ID from catalog.json. Each value is an array of objects like `{"src":"https://media.example.org/film-hi.mp4","server":"Studio","label":"720p","audio":"Hindi"}`. Use a complete, synchronized edition with its own audio. Use type "hls" for playlists without a .m3u8 extension. A master playlist can declare its own levels and alternate audio tracks. HLS.js loads on demand with an integrity check. Native-only HLS browsers manage track selection in system controls.

Add each playable episode to the episodes array with a unique id, seriesId matching the TV guide, seriesName, positive numeric season and episode, name, type "Episode", year, genre array, poster, runtime and sources array. Only add media cleared for embedding and streaming. HTTPS endpoints must support seeking, and HLS requires CORS for the manifest and segments. Never put credentials, private tokens, or short-lived signed links into the public bundle. Run npm run build and update shell versions after edits.
