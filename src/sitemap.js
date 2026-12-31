import { listings } from "./listings.js";
import { origin, pathFor, seo } from "./routes.js";
const limit = 5000;
const base = "https://cinemeta-catalogs.strem.io/top/catalog/";
const revision = "2026-12-31"; // Date of the published static catalog revision.
const sections = ["/", "/movies", "/discover", "/tv", "/shorts", "/trending"];

async function page(type, skip, signal) {
  const r = await fetch(base + type + "/top/skip=" + skip + ".json", {
    signal,
    cf: { cacheTtl: 3600 },
  });
  if (!r.ok) throw Error("Catalog unavailable");
  const { metas } = await r.json();
  return metas
    .filter(
      (m) =>
        m?.name &&
        m.type === type &&
        /^tt\d{1,12}$/.test(m.id) &&
        !m.genre?.includes("Adult") &&
        !m.genres?.includes("Adult"),
    )
    .map(({ id, name, year, updatedAt }) => ({
      type,
      id,
      name,
      year,
      updatedAt,
    }));
}

export async function generate(env) {
  const paths = new Map(sections.map((p) => [p, revision]));
  const titles = new Set();
  function add(m) {
    if (paths.size >= limit) return;
    const path = pathFor(m);
    if (paths.has(path)) return;
    const title = seo(m).title;
    if (titles.has(title)) return;
    titles.add(title);
    const date = Date.parse(m.updatedAt);
    paths.set(
      path,
      Number.isFinite(date) && date <= Date.now()
        ? new Date(date).toISOString().slice(0, 10)
        : revision,
    );
  }
  const catalog = await env.STUDIO?.get("titles", "json").catch(() => null);
  for (const m of catalog?.titles || [])
    if (/^pub-[a-f0-9-]{36}$/.test(m.id) && m.name) add(m);
  for (const m of listings.values()) add(m);
  // Read equal blocks of movies and series. Keep room for KV and cache calls
  // within the Pages subrequest budget and stop on duplicate or empty pages.
  const signal = AbortSignal.timeout(8000);
  const types = new Set(["movie", "series"]);
  for (
    let skip = 0;
    skip < 1000 && types.size && paths.size < limit && !signal.aborted;
    skip += 100
  ) {
    const jobs = [...types].flatMap((type) =>
      [skip, skip + 50].map((offset) => ({ type, offset })),
    );
    const results = await Promise.allSettled(
      jobs.map(({ type, offset }) => page(type, offset, signal)),
    );
    const advanced = new Set();
    for (const [i, r] of results.entries()) {
      if (r.status !== "fulfilled") continue;
      const before = paths.size;
      for (const m of r.value) add(m);
      if (r.value.length && (skip === 0 || paths.size > before))
        advanced.add(jobs[i].type);
    }
    for (const type of types) if (!advanced.has(type)) types.delete(type);
  }
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    [...paths]
      .map(
        ([path, date]) =>
          "<url><loc>" +
          origin +
          path +
          "</loc><lastmod>" +
          date +
          "</lastmod></url>",
      )
      .join("\n") +
    "\n</urlset>\n"
  );
}
export async function sitemap(ctx) {
  const cache = globalThis.caches?.default;
  const key = new Request(new URL("/sitemap.xml", ctx.request.url));
  const hit = await cache?.match(key);
  if (hit) return hit;
  const res = new Response(await generate(ctx.env), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
  if (cache) ctx.waitUntil(cache.put(key, res.clone()).catch(() => {}));
  return res;
}
