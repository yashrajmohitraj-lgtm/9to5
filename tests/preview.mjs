import { bundled } from "../scripts/modules.mjs";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
const { onRequest } = await bundled("functions/_middleware.js");
const handlers = {};
for (const name of ["tmdb", "servers", "contact"])
  handlers["/api/" + name] = await bundled("functions/api/" + name + ".js");
const data = new Map([
  ["servers", JSON.parse(readFileSync("worker/servers.json"))],
]);
export const env = {
  TMDB_KEY: "test-only",
  STUDIO: {
    async get(k) {
      return data.get(k);
    },
    async put(k, v) {
      data.set(k, v);
    },
  },
  ASSETS: { fetch: async () => new Response(readFileSync("index.html")) },
};
export const fixture = async (raw) => {
  const u = new URL(raw),
    tv = u.pathname.includes("/tv"),
    movie = {
      id: 27205,
      title: "Inception",
      release_date: "2010-07-16",
      vote_average: 8.4,
      overview: "A team of dream thieves.",
      external_ids: { imdb_id: "tt1375666" },
      videos: {
        results: [{ type: "Trailer", site: "YouTube", key: "abcdefghijk" }],
      },
    },
    show = {
      id: 1396,
      name: "Breaking Bad",
      seasons: [{ season_number: 1, episode_count: 2, name: "Season 1" }],
    };
  if (u.pathname.includes("/find/"))
    return Response.json({ movie_results: [movie] });
  if (u.pathname.includes("/season/"))
    return Response.json({
      episodes: [
        { episode_number: 1, name: "Pilot" },
        { episode_number: 2, name: "Episode two" },
      ],
    });
  if (/\/\d+$/.test(u.pathname))
    return Response.json({
      ...(tv ? show : movie),
      similar: { results: [tv ? show : movie] },
    });
  return Response.json({
    results: [{ ...(tv ? show : movie), media_type: tv ? "tv" : "movie" }],
  });
};
export const handle = async (request) => {
  const path = new URL(request.url).pathname,
    handler = handlers[path],
    ctx = { request, env };
  if (handler) return (handler.onRequestGet || handler.onRequestPost)(ctx);
  if (path === "/api/studio") return Response.json({ titles: [] });
  if (
    /^\/(?:js\/|src\/|fonts\/|posters\/|app\.|sw\.js|manifest\.json|logo\.svg)/.test(
      path,
    ) &&
    !path.includes("..")
  ) {
    const type = {
      js: "text/javascript",
      css: "text/css",
      woff2: "font/woff2",
      svg: "image/svg+xml",
      json: "application/json",
      jpg: "image/jpeg",
    }[path.split(".").pop()];
    try {
      return new Response(readFileSync("." + path), {
        headers: { "Content-Type": type },
      });
    } catch {
      return new Response(null, { status: 404 });
    }
  }
  return onRequest(ctx);
};
if (process.argv.includes("--serve")) {
  global.fetch = fixture;
  createServer(async (req, res) => {
    try {
      const r = await handle(new Request("http://127.0.0.1:4173" + req.url));
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(Buffer.from(await r.arrayBuffer()));
    } catch (e) {
      console.error(e.message);
      res.writeHead(500);
      res.end();
    }
  }).listen(4173, "127.0.0.1");
}
