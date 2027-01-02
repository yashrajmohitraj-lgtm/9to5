const allowed =
  /^(?:trending\/(?:movie|tv|all)\/(?:day|week)|(?:movie|tv)\/(?:popular|top_rated)|discover\/(?:movie|tv)|genre\/(?:movie|tv)\/list|search\/multi|(?:movie|tv)\/[1-9]\d{0,8}(?:\/(?:credits|similar|videos|external_ids))?|tv\/[1-9]\d{0,8}\/season\/[1-9]\d{0,3}|find\/tt\d{1,12})$/;
export const validPath = (p) => allowed.test(p);
export async function tmdb(env, path, opts = {}) {
  if (!validPath(path)) return null;
  const token = env.TMDB_KEY || env.TMDB_READ_TOKEN || env.TMDB_API_KEY;
  if (!token) throw Error("metadata unavailable");
  const url = new URL("https://api.themoviedb.org/3/" + path);
  const headers = { Accept: "application/json" };
  if (/^[a-f0-9]{32}$/i.test(token)) url.searchParams.set("api_key", token);
  else headers.Authorization = "Bearer " + token;
  const q = url.searchParams;
  q.set("language", "en-US");
  if (path.startsWith("find/")) q.set("external_source", "imdb_id");
  if (/^(movie|tv)\/\d+$/.test(path))
    q.set("append_to_response", "credits,similar,videos,external_ids");
  if (path === "search/multi")
    q.set(
      "query",
      String(opts.query || "")
        .trim()
        .slice(0, 100),
    );
  if (path.startsWith("discover/") || path === "search/multi")
    q.set("include_adult", "false");
  if (path.startsWith("discover/") && /^\d{1,6}$/.test(opts.with_genres))
    q.set("with_genres", opts.with_genres);
  if (/^[1-9]\d?$/.test(opts.page)) q.set("page", opts.page);
  const r = await fetch(url, {
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(7500),
    cf: {
      cacheEverything: true,
      cacheTtlByStatus: { "200-299": 3600, "400-599": 0 },
    },
  });
  if (r.status === 404) return null;
  if (!r.ok) throw Error("metadata unavailable");
  const d = await r.json();
  if (d.adult || d.genres?.some((g) => g.name === "Adult")) return null;
  for (const arr of [d, d.similar])
    if (arr?.results)
      arr.results = arr.results.filter(
        (x) => !x.adult && x.media_type !== "person",
      );
  return d;
}
