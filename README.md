# CineVerse

CineVerse is a mobile-first React catalog with an in-page player. The Movies tab and `#free` contain full-length classics only. `#shorts`, `#tv` and `#discover` separate shorts, TV episodes and trailer listings. Cinemeta supplies discovery metadata. A trailer ID never supplies a full movie.

## Run locally

Use Node 22 or later. Run `npm ci`, then `npm run build` and `python3 -m http.server 8080`. The static Cloudflare Pages deployment uses the committed app.js and app.css bundles. Update asset versions in index.html, src/index.tsx and sw.js together on release.

## Playback

Each entry in src/features.js identifies a public-domain Internet Archive item and its full MP4 editions. Check rights, runtime, decoded picture and seeking for each edition. Alternate editions share the same host, so a provider outage can affect both. For an unsupported or failed video the player tries the next available edition, then offers Retry. Playback depends on the browser, network and territory.

Run `python3 tests/playback.py` with Python Playwright and Chromium installed to check actual video frames at the start and after seeking to the midpoint of every listed feature. This test streams from external hosts. The optional argument is the site URL. Set CHROMIUM to a system Chromium executable to use that browser.

Animated shorts use W3C or YouTube. Settings, bookmarks and progress stay in the current browser. Backups contain viewing data. Keep them private. The offline shell caches catalog text and app resources only.
