import { registry } from "../../src/registry.js";
import { listings } from "../../src/listings.js";
import { hindiFilms, embedded } from "../../src/youtube.js";

const youtube = new Map([
  ["tt2330927", embedded(hindiFilms[0])],
  ["tt0146645", embedded(hindiFilms[1])],
]);
function resolve(s, id, tv, season, episode, tmdb) {
  if (s.id === "youtube") {
    const video = !tv && youtube.get(id);
    return video ? "https://www.youtube-nocookie.com/embed/" + video : null;
  }
  if (s.id === "archive") {
    const item = listings.get(
      tv ? "/tv/" + id + "/" + season + "/" + episode : "/movie/" + id,
    );
    return item?.origin?.startsWith("https://archive.org/details/")
      ? "https://archive.org/embed/" + encodeURIComponent(item.id)
      : null;
  }
  const tpl = tv ? s.tv : s.movie;
  if (
    !tpl ||
    (!id && tpl.includes("{imdb}")) ||
    (!tmdb && tpl.includes("{tmdb}"))
  )
    return null;
  return tpl
    .replaceAll("{tmdb}", tmdb)
    ?.replaceAll("{imdb}", id)
    .replaceAll("{season}", season)
    .replaceAll("{episode}", episode);
}
export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams;
  const raw = q.get("id"),
    tmdb = /^[1-9]\d{0,8}$/.test(raw) ? raw : null,
    id = tmdb ? q.get("imdb") : raw,
    type =
      q.get("type") ??
      (q.has("season") || q.has("episode") || q.has("ep") ? "tv" : "movie");
  const tv = type === "tv",
    season = q.get("season"),
    episode = q.get("episode") ?? q.get("ep");
  if (
    ((!tmdb || id) && !/^tt\d{1,12}$/.test(id)) ||
    !["movie", "tv"].includes(type) ||
    (tv && (!/^[1-9]\d{0,3}$/.test(season) || !/^[1-9]\d{0,4}$/.test(episode)))
  ) {
    return Response.json(
      { error: "Invalid TMDB or IMDb ID, type or episode." },
      { status: 400 },
    );
  }
  let list;
  try {
    list = await registry(env.STUDIO);
  } catch {
    return Response.json(
      { servers: [] },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  const health = await env.STUDIO.get("server_health", "json").catch(
    () => null,
  );
  const servers = [], unverified = [];
  const seen = new Set();
  for (const s of list.sort(
    (a, b) => Number(b.kind === "legal") - Number(a.kind === "legal"),
  )) {
    if (!s.enabled) continue;
    const url = resolve(s, id, tv, season, episode, tmdb);
    if (!url || !url.startsWith("https://")) continue;
    const entry = { id: s.id, name: s.name, url };
    if (health?.servers?.[s.id] === "down") {
      if (!unverified.some((s) => s.url === url)) unverified.push(entry);
      continue;
    }
    if (seen.has(url)) continue;
    seen.add(url);
    servers.push(entry);
  }
  // A single test title can fail for every provider from the Worker.
  // Fall back only after resolving this title and respecting owner disables.
  if (!servers.length && unverified.length) {
    return Response.json(
      { servers: unverified, healthFallback: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  return Response.json(
    { servers },
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
