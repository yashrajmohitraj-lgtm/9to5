import { tmdb } from "./catalog-api.js";
import { BASE_URL } from "../js/config.js";
import { media, watchPath, label } from "../js/media.js";
export async function sitemap(ctx) {
  const cache = globalThis.caches?.default,
    key = new Request(new URL("/sitemap.xml", ctx.request.url));
  const cached = await cache?.match(key);
  if (cached) return cached;
  const urls = new Set([
    "/",
    "/app/",
    "/movies",
    "/tv",
    "/about/",
    "/privacy/",
    "/terms/",
    "/content/",
    "/contact/",
  ]);
  const titles = new Set();
  const feeds = [
    "movie/popular",
    "tv/popular",
    "trending/movie/week",
    "trending/tv/week",
    "discover/movie",
    "discover/tv",
  ];
  for (let page = 1; page <= 4 && urls.size < 5000; page++) {
    const data = await Promise.allSettled(
      feeds.map((path) =>
        tmdb(ctx.env, path, {
          page,
          with_genres: path.endsWith("movie") ? 28 : 18,
        }),
      ),
    );
    let added = 0;
    for (const [i, r] of data.entries())
      for (const x of r.value?.results || []) {
        const m = media(x, feeds[i].includes("movie") ? "movie" : "tv");
        if (!m || titles.has(label(m)) || urls.size >= 5000) continue;
        urls.add(watchPath(m));
        titles.add(label(m));
        added++;
      }
    if (!added) break;
  }
  const res = new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      Array.from(
        urls,
        (u) => "<url><loc>" + BASE_URL + u + "</loc></url>",
      ).join("") +
      "</urlset>",
    {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    },
  );
  if (cache && urls.size > 10)
    ctx.waitUntil(cache.put(key, res.clone()).catch(() => {}));
  return res;
}
