import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bundled } from "../scripts/modules.mjs";
const { onRequest } = await bundled("functions/_middleware.js");
const { onRequestGet } = await bundled("functions/api/servers.js");
const site = "https://cineversehd.pages.dev";
const html = readFileSync("index.html", "utf8");
const env = {
  ASSETS: { fetch: async () => new Response(html) },
  STUDIO: {
    get: async () => [
      {
        url: "https://example.com/movie/{id}",
        tv: "https://example.com/tv/{id}/{season}/{ep}",
      },
    ],
  },
};
const context = (path) => ({ request: new Request(site + path), env });
import { handle, fixture } from "./preview.mjs";
const original = globalThis.fetch;
globalThis.fetch = fixture;
const get = (path) => handle(new Request(site + path));
const map = await get("/sitemap.xml");
assert.match(map.headers.get("cache-control"), /3600/);
const urls = Array.from(
  (await map.text()).matchAll(/<loc>(.*?)<\/loc>/g),
  (m) => m[1],
);
assert(urls.length >= 11 && urls.length <= 5000);
assert.equal(urls.length, new Set(urls).size);
const titles = new Set();
for (const url of urls) {
  const r = await handle(new Request(url));
  assert.equal(r.status, 200, url);
  const html = await r.text();
  assert(html.includes('rel="canonical" href="' + url + '"'));
  titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
  assert(!html.includes("test-only"));
  assert(html.includes('href="/contact/"'));
}
assert.equal(titles.size, urls.length);
const out = await (
  await onRequestGet(context("/api/servers?id=tt123&season=1&ep=2"))
).json();
assert.equal(out.servers[0].url, "https://example.com/tv/tt123/1/2");
assert.equal((await onRequestGet(context("/api/servers?id=oops"))).status, 400);
assert.equal((await onRequest(context("/tv/tt112/0/0"))).status, 404);
console.log(
  "PASS sitemap, metadata, episode resolution, invalid IDs:",
  urls.length,
);

const { legacyPath } = await import("../src/navigation.js");
for (const [hash, target] of Object.entries({
  "#home": "/",
  "#movies": "/movies",
  "#library": "/list",
  "#settings": "/settings",
  "#movie/tt0111161": "/movie/tt0111161",
  "#tv/tt0903747/1/2": "/tv/tt0903747/1/2",
  "#search?q=movie": "/search?q=movie",
  "#ask": null,
  "#//external.invalid": null,
}))
  assert.equal(legacyPath(hash, []), target);
for (const path of ["/movies", "/tv", "/search?q=test", "/list", "/settings"]) {
  const res = await onRequest(context(path));
  assert.equal(res.status, 200);
  assert.ok((await res.text()).includes('type="module"'));
}
for (const [path, target] of [
  ["/home", "/app/"],
  ["/library", "/list"],
  ["/free", "/movies"],
]) {
  const res = await onRequest(context(path));
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("Location"), site + target);
}
console.log(
  "PASS history routes, legacy fragments, section redirects, anchors and fallback",
);
const entries = [
  {
    id: "standard",
    name: "Standard",
    kind: "embed",
    enabled: true,
    movie: "https://video.example/{imdb}",
    tv: "https://video.example/{imdb}/{season}/{episode}",
  },
  {
    id: "off",
    name: "Disabled",
    kind: "embed",
    enabled: false,
    movie: "https://disabled.example/{imdb}",
  },
  ...["youtube", "archive"].map((id) => ({
    id,
    name: id,
    kind: "legal",
    enabled: true,
  })),
];
const lookup = async (query) =>
  onRequestGet({
    request: new Request(site + "/api/servers?" + query),
    env: { STUDIO: { get: async () => entries } },
  });
const classic = await lookup("id=tt0032599&type=movie");
assert.match(classic.headers.get("Cache-Control"), /max-age=300/);
assert.deepEqual(
  (await classic.json()).servers.map((s) => s.id),
  ["archive", "standard"],
);
assert.equal(
  (await (await lookup("id=tt0146645")).json()).servers[0].url,
  "https://www.youtube-nocookie.com/embed/ACUscDq-s_w",
);
assert.deepEqual(
  (await (await lookup("id=tt0903747&type=tv&season=1&episode=2")).json())
    .servers,
  [
    {
      id: "standard",
      name: "Standard",
      url: "https://video.example/tt0903747/1/2",
    },
  ],
);
for (const q of [
  "id=tt1&type=tv",
  "id=tt1&type=tv&season=-1&episode=1",
  "id=tt1&type=bad",
])
  assert.equal((await lookup(q)).status, 400);
for (const p of ["/missing", "/movie/invalid", "/unknown/path"])
  assert.equal((await get(p)).status, 404);
const page = await (await get("/watch/movie/27205")).text();
for (const part of [
  "Inception",
  "og:image",
  "More like this",
  "VideoObject",
  "embedUrl",
  "<h1>",
])
  assert(page.includes(part));
assert.equal((await get("/movie/tt1375666")).status, 301);
assert.equal((await get("/api/tmdb?path=https://example.org")).status, 400);
const { env: previewEnv } = await import("./preview.mjs");
const six = await (
  await get("/api/servers?id=27205&imdb=tt1375666&type=movie")
).json();
assert.equal(six.servers.length, 6);
assert(six.servers[3].url.endsWith("tt1375666"));
const { check } = await import("../worker/health.js");
global.fetch = async (u) =>
  new Response(u.includes("vidlink") ? "404" : "x".repeat(2049));
await check(previewEnv);
const health = JSON.parse(await previewEnv.STUDIO.get("server_health"));
assert.equal(health.servers.vidlink, "down");
assert.equal(health.servers.vidfast, "up");
await previewEnv.STUDIO.put("server_health", health);
assert.equal(
  (await (await get("/api/servers?id=27205")).json()).servers[0].id,
  "vidfast",
);
const originalServers = await previewEnv.STUDIO.get("servers");
const down = Object.fromEntries(originalServers.map(s => [s.id, "down"]));
down.archive = "up"; // Not applicable to this title
await previewEnv.STUDIO.put("server_health", { servers: down });
for (const query of [
  "id=27205&imdb=tt1375666&type=movie",
  "id=1396&imdb=tt0903747&type=tv&season=1&episode=2",
]) {
  const response = await get("/api/servers?" + query);
  const data = await response.json();
  assert.equal(data.healthFallback, true);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(data.servers.map(s => s.id), six.servers.map(s => s.id));
}
await previewEnv.STUDIO.put("servers", originalServers.map(s => ({ ...s, enabled: false })));
assert.deepEqual((await (await get("/api/servers?id=27205")).json()).servers, []);
await previewEnv.STUDIO.put("servers", originalServers);
const post = () =>
  handle(
    new Request(site + "/api/contact", {
      method: "POST",
      headers: { Origin: site, "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@example.org", message: "Hello" }),
    }),
  );
assert.equal((await post()).status, 201);
assert.equal((await post()).status, 429);
globalThis.fetch = original;
console.log(
  "PASS SEO, registry, health checks, contact rate limit and watch routes",
);
