const version = "cineverse-shell-v19";
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(version)
      .then((c) =>
        c.addAll([
          "./",
          "./app.js",
          "./app.css",
          "./logo.svg",
          "./manifest.json",
          ...[
            "catalog.json",
            "js/site.js",
            "js/config.js",
            "js/media.js",
            "fonts/fig.woff2",
            "fonts/serif.woff2",
            "fonts/symbol.woff2",
            "fonts/tmdb.svg",
            "src/mirrors.json",
            "src/streams.json",
            "src/collections.json",
            "src/navigation.js",
            "src/routes.js",
            "src/dom.js",
            "src/icons.js",
            "src/player.js",
            "src/progress.js",
            "src/watch.js",
            "src/studio.js",
            "src/preferences.js",
            "src/features.js",
            "src/films.js",
            "src/youtube.js",
            "src/serial.js",
          ].map((path) => "/" + path),
        ]),
      )
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      const old = (await caches.keys()).filter(
        (k) => k.startsWith("cineverse-shell-") && k !== version,
      );
      await Promise.all(old.map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const r = event.request,
    u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  event.respondWith(
    fetch(r).catch(
      async () =>
        (await caches.match(r.mode === "navigate" ? "./" : r, {
          ignoreSearch: true,
        })) || Response.error(),
    ),
  );
});
