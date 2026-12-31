const version = "cineverse-shell-v8";
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(version)
      .then((c) =>
        c.addAll([
          "./",
          "./app.js?v=8",
          "./app.css?v=8",
          "./logo.svg?v=8",
          "./manifest.json?v=8",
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
