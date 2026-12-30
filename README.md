# CineVerse

React web catalog with public-domain classics, selected theatrical episodes, Blender shorts, and external trailers. Cinemeta supplies discovery metadata. Internet Archive, W3C and YouTube host video. Playback and catalog availability depend on the host and territory.

Run npm ci and npm run build with Node 22 or later. Serve the root with python3 -m http.server 8080. Commit rebuilt app.js and app.css for the static Cloudflare Pages deployment. Bump the asset query version in index.html and sw.js on release.

Use #free for playable titles, #tv for episode guides, and #home for discovery. Settings stores preferences and history on this browser. Backups contain viewing data. Keep them private. The offline shell includes catalog text, not media.
