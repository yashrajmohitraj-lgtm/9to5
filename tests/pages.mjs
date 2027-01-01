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
const urls = [
  ...readFileSync("sitemap.xml", "utf8").matchAll(/<loc>(.*?)<\/loc>/g),
].map((m) => m[1]);
assert.equal(urls.length, new Set(urls).size);
for (const url of urls) {
  const path = new URL(url).pathname;
  if (!/^\/(tv|movie)\//.test(path)) continue;
  const res = await onRequest(context(path));
  assert.equal(res.status, 200, path);
  const text = await res.text();
  assert.ok(text.includes('rel="canonical" href="' + url + '"'), url);
  assert.equal(
    JSON.parse(text.match(/id="cv-schema">(.*?)<\/script>/)[1]).url,
    url,
  );
}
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
  ["/home", "/"],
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
const original = globalThis.fetch;
const pub = "pub-" + crypto.randomUUID();
globalThis.fetch = async (url) => {
  const type = url.includes("/movie/") ? "movie" : "series";
  const n = Number(url.match(/skip=(\d+)/)[1]);
  return Response.json({
    metas:
      n > 50
        ? []
        : [
            { id: "tt999999" + n, name: type + n, type },
            { id: "tt999998", name: "Excluded", type, genre: ["Adult"] },
          ],
  });
};
const map = await onRequest({
  request: new Request(site + "/sitemap.xml"),
  env: {
    STUDIO: {
      get: async () => ({
        titles: [{ id: pub, name: "Studio test", type: "movie" }],
      }),
    },
  },
});
globalThis.fetch = original;
const xml = await map.text();
assert.match(map.headers.get("Cache-Control"), /3600/);
for (const str of ["/movie/tt99999950", "/tv/tt99999950", pub, "<lastmod>"])
  assert.ok(xml.includes(str), str);
assert.ok(!xml.includes("tt999998"));
assert.ok((xml.match(/<loc>/g) || []).length <= 5000);
console.log(
  "PASS registry priority, TV substitutions, pagination, KV titles, exclusions and caching",
);
for (const path of ["/unknown/path", "/movie/invalid", "/missing.html"])
  assert.equal((await onRequest(context(path))).status, 404);
const page = await (await onRequest(context("/movie/tt0032599"))).text();
for (const part of [
  "Watch His Girl Friday (1940) Full Movie Free Online",
  "og:image",
  "<h1>",
  "More like this",
  "VideoObject",
  "embedUrl",
  "datePublished",
])
  assert.ok(page.includes(part), part);
console.log(
  "PASS initial watch content, Open Graph, related links, schema and 404s",
);
