# CineVerse

CineVerse is a mobile-first vanilla JavaScript catalog with an in-page player. Use /movies, /shorts, /tv and /discover for the main collections. Cinemeta supplies discovery metadata. A trailer ID never supplies a full movie.

## Run locally

Deploy the repository root directly with Cloudflare Pages and an empty build command. The entry point is `app.js`. For local testing use a Pages-compatible server supporting Functions. Node 22+ and `npm ci` are only needed for the optional test utilities. Run `npm test` for the API and router checks.

## Playback

Each entry in src/features.js identifies a public-domain Internet Archive item and its full MP4 editions. Check rights, runtime, decoded picture and seeking for each edition. Alternate editions share the same provider. For an unsupported or failed video the player tries the next available edition, then offers Retry. Playback depends on the browser, network and territory.

Run `python3 tests/playback.py` with Python Playwright and Chromium installed to check actual video frames at the start and after seeking to the midpoint of every listed feature. This test streams from external hosts. The optional argument is the site URL. Set CHROMIUM to a system Chromium executable to use that browser.

Animated shorts use W3C or YouTube. Settings, bookmarks and progress stay in the current browser. Backups contain viewing data. Keep them private. The offline shell caches catalog text and app resources only.

## Additional authorized streams

The Auto route uses Archive redirects. Mirror 1 and Mirror 2 use distinct Archive hosts from item metadata in src/mirrors.json. They share the same provider. Recheck byte ranges and refresh the list when storage nodes change. Recovery prefers the same edition and audio, then other editions in that language.

Edit src/streams.json directly. Put movie sources under movies, keyed by a classic ID or a movie ID from catalog.json. Each value is an array of objects like `{"src":"https://media.example.org/film-hi.mp4","server":"Studio","label":"720p","audio":"Hindi"}`. Use a complete, synchronized edition with its own audio. Use type "hls" for playlists without a .m3u8 extension. A master playlist can declare its own levels and alternate audio tracks. HLS.js loads on demand with an integrity check. Native-only HLS browsers manage track selection in system controls.

Add each playable episode to the episodes array with a unique id, seriesId matching the TV guide, seriesName, positive numeric season and episode, name, type "Episode", year, genre array, poster, runtime and sources array. Only add media cleared for embedding and streaming. HTTPS endpoints must support seeking, and HLS requires CORS for the manifest and segments. Never put credentials, private tokens, or short-lived signed links into the public bundle. Update shell versions after edits.

## CineVerse Studio

Open /studio from Home or Settings. The device tab keeps private videos in IndexedDB until removed or browser storage is cleared. These files never enter the settings backup. Posters and link-based streams still require network access.

The owner tab publishes authorized HTTPS streams, including alternate MP4 editions and HLS playlists. Set different server, quality or audio names for each synchronized file. Labels describe the provided files and do not transcode or dub them. The public catalog exposes the URLs. Do not add private tokens. Allow time for KV replication before making another edit.

Production Pages Functions use the STUDIO binding to the CineVerse-Studio KV namespace. The titles and servers lists are public. OWNER_KEY is a private administrator credential made from two UUIDs joined without spaces. Read or rotate it in Cloudflare KV, keep it out of version control, and paste it only into the production owner form. Run node tests/studio.mjs with Node 22+ for the local API tests.

## YouTube embeds

Studio accepts one HTTPS YouTube video per movie or episode. Paste a watch, share or embed link. Use authorized uploads with embedding enabled. CineVerse strips share parameters, opens the official YouTube privacy-enhanced player inside the site and supplies no separate YouTube exit link. YouTube controls availability, branding, ads, quality and audio. The iframe requires no Data API key. Direct file and HLS sources remain separate.

## Catalog player

The original full-film, YouTube, Studio and local sources keep their existing playback routes. Additional catalog titles open a server picker. Opening details does not contact a player. The trailer uses the official YouTube embed. Where to watch opens JustWatch.

The STUDIO binding reads the public `servers` array. GET `/api/servers?id=tt0111161&type=movie` or `/api/servers?id=tt0903747&type=tv&season=1&episode=2` returns resolved URLs with a five-minute cache. The built-in youtube and archive entries use title-specific matches and null templates. External movie templates require {imdb}. TV templates also require {season} and {episode}. Provider frames can show third-party ads. Verify availability and permissions before enabling providers.

To manage the list, read `GET /api/studio?servers=1`. Use a private administrator client to POST JSON to `/api/studio` with Bearer authorization. Never put credentials in the public files. Add an entry with `{"server":{"id":"example","name":"Example","kind":"embed","movie":"https://player.example/movie/{imdb}","tv":null,"enabled":false}}`. Update a matching ID with a partial object such as `{"server":{"id":"example","enabled":false}}`. Changes take effect after cache expiry and KV propagation.

After 20 seconds with no iframe load event, CineVerse tries the next untried server. A load event alone does not establish playback. If the frame loaded, CineVerse instead offers a manual switch to avoid interrupting a working stream. Run node tests/providers.mjs to check routing.

## Clean URLs and search

Use /movie/{id}, /tv/{id} and /tv/{id}/{season}/{episode}. Pages middleware renders title metadata in initial HTML. The Pages middleware generates /sitemap.xml from published titles, bundled collections and paginated Cinemeta feeds with a 5,000 URL ceiling and one-hour edge cache. The static sitemap is a local fallback generated with `node scripts/sitemap.mjs`. Commit generated files because Pages publishes the repository root. Run node tests/pages.mjs for metadata and sitemap checks. Test Functions with a Pages-compatible runtime. A plain static file server cannot run the API.

Use the URL prefix property for the production hostname. Only paste the HTML verification tag generated for that property into the homepage head. Submit /sitemap.xml after verification. Before a domain migration, verify the target and update the origin in src/routes.js, functions/_middleware.js and index.html, then rebuild and test redirects.

### Embedded playback

The server bar uses the registry on each title or episode. Use Server slow if a loaded player is stuck. After all servers fail, direct links, JustWatch and available trailers remain accessible. The site cannot read arbitrary cross-origin playback times. The estimate counts visible time after the frame loads. Use Save time to pin a manual bookmark in minutes and seconds. On resume, seek manually if the provider lacks a supported timestamp parameter. Bookmarks include the provider and, for TV, season and episode. Native Archive playback keeps its separate 25-second stall handling.

Run Python Playwright with `python tests/watch.py` against a local static server at port 8080 to exercise the timeout and recovery flow using simulated sources.

### Search and watch history

The mobile bottom bar links to Home, Movies, TV, Search and List. Trending remains accessible on Home. Search updates after 220 ms. Press Enter for a shareable search URL or use arrow keys to focus results. Settings can clear the 12-item Continue Watching row without removing saved titles. The Cloudflare Web Analytics beacon uses its public site identifier. No Studio credential is part of analytics.

The Pages middleware serves route-specific HTML and 404 responses. Set BASE_URL in src/routes.js for the canonical origin. Run tests/mobile.py and tests/watch.py against a static server on port 8080 for the mobile interaction checks.

### TMDB metadata

Set the encrypted Production secret `TMDB_READ_TOKEN` on the cineversehd Pages project to a TMDB API Read Access Token. Redeploy after adding the secret. A v3 `TMDB_API_KEY` secret is also supported. Never store credentials in the repository or browser. The account settings are at https://www.themoviedb.org/settings/api.

With credentials, /api/metadata?type=trending returns daily movie and TV entries mapped to IMDb IDs. /api/metadata?type=movie&id=tt0111161 and type=series look up individual titles. A successful response includes source=tmdb. If credentials or upstream results are unavailable, source=cinemeta tells the client to use the existing fallback. Existing playable files, episode guides, sitemap feeds and server registry remain separate. Test with npm test using synthetic data.

This product uses the TMDB API but is not endorsed or certified by TMDB. The logo in src/tmdb-logo.svg is the unmodified blue_short.svg from TMDB's official developer documentation.
