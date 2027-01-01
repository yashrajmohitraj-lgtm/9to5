// Imported by Pages Functions only. The credential is a Cloudflare secret.
const validId = (id) => /^tt\d{1,12}$/.test(id);
export const configured = (env) =>
  Boolean(env.TMDB_READ_TOKEN?.trim() || env.TMDB_API_KEY?.trim());
async function request(env, path, signal, params = {}) {
  const url = new URL("https://api.themoviedb.org/3/" + path);
  const headers = { Accept: "application/json" };
  if (env.TMDB_READ_TOKEN?.trim())
    headers.Authorization = "Bearer " + env.TMDB_READ_TOKEN.trim();
  else if (env.TMDB_API_KEY?.trim())
    url.searchParams.set("api_key", env.TMDB_API_KEY.trim());
  else throw Error("Unavailable");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const r = await fetch(url, {
    headers,
    signal,
    redirect: "error",
    cf: {
      cacheEverything: true,
      cacheTtlByStatus: { "200-299": 3600, "400-599": 0 },
    },
  });
  if (!r.ok) throw Error("Unavailable");
  return r.json();
}
const image = (path, size) =>
  /^\/[a-z0-9_-]+\.(jpg|png|webp)$/i.test(path)
    ? "https://image.tmdb.org/t/p/" + size + path
    : undefined;
function convert(d, type, id) {
  const name = d.title || d.name;
  if (!validId(id) || !name || d.adult || !Number.isSafeInteger(d.id))
    return null;
  const meta = { id, type, name, source: "tmdb", moviedb_id: d.id };
  const genres = d.genres?.map((g) => g.name);
  if (genres?.includes("Adult")) return null;
  if (genres?.length) meta.genre = genres;
  const date = d.release_date || d.first_air_date;
  if (date) meta.year = date.slice(0, 4);
  if (d.overview) meta.description = d.overview;
  if (image(d.poster_path, "w342")) meta.poster = image(d.poster_path, "w342");
  if (image(d.backdrop_path, "w780"))
    meta.backdrop = image(d.backdrop_path, "w780");
  if (d.vote_average > 0) {
    meta.tmdbRating = Number(d.vote_average).toFixed(1);
    meta.tmdbVotes = d.vote_count;
  }
  const minutes = d.runtime || d.episode_run_time?.[0];
  if (minutes) meta.runtime = minutes + " min";
  if (d.credits?.cast?.length)
    meta.cast = d.credits.cast.slice(0, 8).map((c) => c.name);
  const clips = d.videos?.results?.filter(
    (v) =>
      v.official &&
      v.type === "Trailer" &&
      v.site === "YouTube" &&
      /^[\w-]{11}$/.test(v.key),
  );
  if (clips?.length)
    meta.trailers = clips.map((v) => ({ source: v.key, type: "Trailer" }));
  return meta;
}
export async function details(env, id, type) {
  if (!configured(env) || !validId(id) || !["movie", "series"].includes(type))
    return null;
  try {
    const signal = AbortSignal.timeout(4000),
      kind = type === "movie" ? "movie" : "tv";
    const matches = await request(env, "find/" + id, signal, {
      external_source: "imdb_id",
    });
    const hit = matches[kind + "_results"]?.[0];
    if (!Number.isSafeInteger(hit?.id) || hit.adult) return null;
    const d = await request(env, kind + "/" + hit.id, signal, {
      append_to_response: "external_ids,credits,videos",
      language: "en-US",
    });
    if (
      d.id !== hit.id ||
      (d.external_ids?.imdb_id && d.external_ids.imdb_id !== id)
    )
      return null;
    return convert(d, type, id);
  } catch {
    return null;
  }
}
export async function trending(env) {
  if (!configured(env)) return [];
  try {
    const signal = AbortSignal.timeout(5500);
    const feed = await request(env, "trending/all/day", signal, {
      language: "en-US",
    });
    const items = feed.results
      .filter(
        (x) =>
          !x.adult &&
          Number.isSafeInteger(x.id) &&
          ["movie", "tv"].includes(x.media_type),
      )
      .slice(0, 12);
    const result = [];
    for (let i = 0; i < items.length && !signal.aborted; i += 4) {
      result.push(
        ...(await Promise.all(
          items.slice(i, i + 4).map(async (x) => {
            try {
              const ids = await request(
                env,
                x.media_type + "/" + x.id + "/external_ids",
                signal,
              );
              return convert(
                x,
                x.media_type === "tv" ? "series" : "movie",
                ids.imdb_id,
              );
            } catch {
              return null;
            }
          }),
        )),
      );
    }
    return result.filter(Boolean);
  } catch {
    return [];
  }
}
