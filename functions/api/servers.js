import { providerList, sourceUrl } from "../../src/providers.js";
import { listings } from "../../src/listings.js";
export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams;
  const id = q.get("id"),
    tv =
      q.get("type") === "tv" ||
      q.has("season") ||
      q.has("ep") ||
      q.has("episode");
  const episode = {
    season: Number(q.get("season")),
    episode: Number(q.get("ep") || q.get("episode")),
  };
  if (
    !/^tt\d{1,12}$/.test(id) ||
    (tv &&
      ![episode.season, episode.episode].every(
        (n) => Number.isInteger(n) && n > 0 && n < 100000,
      ))
  )
    return Response.json(
      {
        error: "Use an IMDb ID and positive season and episode numbers for TV.",
      },
      { status: 400 },
    );
  const type = tv ? "series" : "movie";
  const servers = providerList(
    (await env.STUDIO.get("servers", "json")) ??
      (await env.STUDIO.get("player-servers", "json")),
  );
  const official = listings.get("/movie/" + id);
  const preferred =
    !tv && official?.sources?.length
      ? [
          {
            name: official.origin ? "Internet Archive" : "Official",
            url: "/movie/" + id,
          },
        ]
      : [];
  let tmdb = q.get("tmdb");
  if (!/^[1-9]\d{0,11}$/.test(tmdb)) tmdb = null;
  if (!tmdb && servers.some((p) => p.enabled && p.idType === "tmdb")) {
    try {
      const r = await fetch(
        "https://v3-cinemeta.strem.io/meta/" + type + "/" + id + ".json",
        { signal: AbortSignal.timeout(5500), cf: { cacheTtl: 3600 } },
      );
      const { meta } = await r.json();
      if (meta?.id === id || meta?.imdb_id === id)
        tmdb = meta.moviedb_id || meta.tmdb_id;
    } catch {}
  }
  return Response.json(
    {
      id,
      type,
      tmdb,
      preferred,
      servers: servers.map((p) => ({
        ...p,
        url: sourceUrl(p, { id, type }, tmdb, episode),
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
