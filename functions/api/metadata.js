import { configured, details, trending } from "../../src/tmdb.js";
export async function onRequestGet({ request, env, waitUntil }) {
  const url = new URL(request.url),
    q = url.searchParams;
  const type = q.get("type"),
    id = q.get("id"),
    feed = type === "trending";
  if (
    !feed &&
    (!["movie", "series"].includes(type) || !/^tt\d{1,12}$/.test(id))
  )
    return Response.json({ error: "Invalid title" }, { status: 400 });
  const fallback = () =>
    Response.json(
      { source: "cinemeta", metas: [], meta: null },
      { headers: { "Cache-Control": "no-store" } },
    );
  if (!configured(env)) return fallback();
  const cache = globalThis.caches?.default;
  const key = new Request(
    url.origin + "/api/metadata?type=" + type + (feed ? "" : "&id=" + id),
  );
  const hit = await cache?.match(key);
  if (hit) return hit;
  const data = feed
    ? { metas: await trending(env) }
    : { meta: await details(env, id, type) };
  if (feed ? !data.metas.length : !data.meta) return fallback();
  const res = Response.json(
    { source: "tmdb", ...data },
    { headers: { "Cache-Control": "public, max-age=1800" } },
  );
  if (cache) waitUntil(cache.put(key, res.clone()).catch(() => {}));
  return res;
}
