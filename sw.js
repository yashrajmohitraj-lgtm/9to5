const version = "cineverse-shell-v5";
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(version)
      .then((c) =>
        c.addAll([
          "./",
          "./app.js?v=5",
          "./app.css?v=5",
          "./logo.svg?v=5",
          "./manifest.json?v=5",
        ]),
      )
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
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
