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
assert.equal((await onRequest(context("/tv/tt112/0/0"))).status, 200);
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
for (const path of [
  "/movies",
  "/tv",
  "/search?q=test",
  "/list",
  "/settings",
  "/unknown/path",
]) {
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
