import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bundled } from "../scripts/modules.mjs";
import { onRequestGet } from "../functions/api/metadata.js";
const { onRequest } = await bundled("functions/_middleware.js");
const token = crypto.randomUUID();
const env = {
  TMDB_READ_TOKEN: token,
  ASSETS: {
    fetch: async () => new Response(readFileSync("index.html", "utf8")),
  },
};
const site = "https://cineversehd.pages.dev";
const lookup = (q, config = env) =>
  onRequestGet({
    request: new Request(site + "/api/metadata?" + q),
    env: config,
  });
const q = "type=movie&id=tt0111161";
const orig = globalThis.fetch;
const sample = {
  id: 278,
  media_type: "movie",
  title: "Example",
  release_date: "1994-04-01",
  vote_average: 8.4,
  vote_count: 104,
  overview: "Example description",
  genres: [{ name: "Drama" }],
  poster_path: "/image.jpg",
  backdrop_path: "/background.jpg",
  external_ids: { imdb_id: "tt0111161" },
  videos: {
    results: [
      { site: "YouTube", official: true, type: "Trailer", key: "PLl99DlL6b4" },
    ],
  },
  credits: { cast: [{ name: "Example actor" }] },
};
let calls = 0;
globalThis.fetch = async (url, opts) => {
  calls++;
  assert.equal(url.origin, "https://api.themoviedb.org");
  assert.equal(opts.headers.Authorization, "Bearer " + token);
  assert(!url.href.includes(token));
  if (url.pathname.includes("/find/"))
    return Response.json({
      movie_results: [sample],
      tv_results: [{ id: 1396 }],
    });
  if (url.pathname.includes("trending"))
    return Response.json({
      results: [sample, { ...sample, id: 9, adult: true }],
    });
  if (url.pathname.includes("external_ids"))
    return Response.json(sample.external_ids);
  if (url.pathname.includes("/tv/"))
    return Response.json({
      id: 1396,
      name: "Show",
      external_ids: { imdb_id: "tt0903747" },
    });
  return Response.json(sample);
};
assert.equal((await (await lookup(q, {})).json()).source, "cinemeta");
assert.equal((await lookup("type=movie&id=../")).status, 400);
assert.equal(calls, 0);
const result = await (await lookup(q)).json();
assert.equal(result.meta.tmdbRating, "8.4");
assert.equal(result.meta.cast[0], "Example actor");
assert.equal(result.meta.trailers[0].source, "PLl99DlL6b4");
assert.equal(
  (await (await lookup("type=series&id=tt0903747")).json()).meta.name,
  "Show",
);
assert.equal((await (await lookup("type=trending")).json()).metas.length, 1);
const html = await (
  await onRequest({ request: new Request(site + "/movie/tt0111161"), env })
).text();
assert(
  html.includes("Example description") &&
    html.includes("cv-metadata") &&
    !html.includes(token),
);
globalThis.fetch = async () =>
  Response.json({
    movie_results: [sample],
    ...sample,
    external_ids: { imdb_id: "tt123" },
  });
assert.equal((await (await lookup(q)).json()).source, "cinemeta");
globalThis.fetch = async () => new Response("", { status: 429 });
assert.equal((await (await lookup(q)).json()).source, "cinemeta");
globalThis.fetch = async () => {
  throw Error("timeout");
};
assert.equal((await (await lookup(q)).json()).source, "cinemeta");
globalThis.fetch = orig;
console.log(
  "PASS TMDB fixtures, identity checks, private authorization, SSR, rate limits and fallback",
);
