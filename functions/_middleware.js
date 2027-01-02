import { tmdb } from "../src/catalog-api.js";
import { sitemap } from "../src/sitemap.js";
import { listings } from "../src/listings.js";
import { BASE_URL } from "../js/config.js";
import { media, label, watchPath } from "../js/media.js";
import { esc, shell, pages, legal, home, card } from "../js/site.js";
const json = (v) => JSON.stringify(v).replaceAll("<", "\\u003c");
const routes = {
  "/app/": "Discover",
  "/movies": "Movies",
  "/tv": "TV shows",
  "/settings": "Settings",
  "/search": "Search",
  "/studio": "Studio",
  "/list": "My list",
  "/shorts": "Short films",
};
const alias = {
  "/home": "/app/",
  "/app": "/app/",
  "/admin": "/studio",
  "/discover": "/app/",
  "/trending": "/app/",
  "/library": "/list",
  "/free": "/movies",
};
export async function onRequest(ctx) {
  const { request, env } = ctx,
    url = new URL(request.url),
    path = url.pathname;
  if (path.startsWith("/api/") || !["GET", "HEAD"].includes(request.method))
    return ctx.next();
  if (path === "/sitemap.xml") return sitemap(ctx);
  const go = (u) => Response.redirect(url.origin + u, 301);
  if (alias[path]) return go(alias[path] + url.search);
  const key = path.slice(1).replace(/\/$/, "");
  if (Object.hasOwn(pages, key) && !path.endsWith("/")) return go(path + "/");
  if (
    path.endsWith("/") &&
    path !== "/" &&
    !Object.hasOwn(pages, key) &&
    path !== "/app/"
  )
    return go(path.replace(/\/+$/, "") + url.search);
  const template = env.ASSETS.fetch(url.origin + "/").then((r) => r.text());
  let title = routes[path],
    body = "",
    desc = "",
    schema,
    poster = BASE_URL + "/logo.svg",
    status = 200,
    canonical = BASE_URL + path;
  const query = url.searchParams.get("q")?.slice(0, 100) || "";
  const watch = path.match(
    /^\/watch\/(?:movie\/([1-9]\d{0,8})|tv\/([1-9]\d{0,8})\/([1-9]\d{0,3})\/([1-9]\d{0,4}))$/,
  );
  const old = path.match(/^\/(movie|tv)\/(tt\d{1,12})(?:\/(\d+)\/(\d+))?$/);
  try {
    if (path === "/") {
      title = "Find your next watch";
      body = home();
      desc =
        "Explore movies, trailers and episode guides with CineVerse. Save a watchlist on your device.";
    } else if (Object.hasOwn(pages, key)) {
      title = pages[key];
      body = legal(key);
    } else if (title) {
      if (path === "/search" && query) {
        title += " · " + query;
        canonical += "?q=" + encodeURIComponent(query);
      }
      const genre = url.searchParams.get("genre");
      if (["/movies", "/tv"].includes(path) && /^\d{1,6}$/.test(genre)) {
        title += " · Genre " + genre;
        canonical += "?genre=" + genre;
      }
      body = `<section class="browse"><small>CineVerse</small><h1>${esc(title)}</h1>
${["/app/", "/movies", "/tv", "/search"].includes(path) ? `<form id="search" action="/search"><input name="q" aria-label="Search movies and TV shows" placeholder="Search movies and TV shows" autocomplete="off" maxlength="100" value="${esc(query)}"><button class="btn">Search</button><div id="matches" hidden></div></form>` : ""}
<div id="feed"><div class="skeleton" role="status" aria-label="Loading"></div></div></section>`;
    } else if (watch) {
      const type = watch[1] ? "movie" : "tv",
        id = watch[1] || watch[2],
        season = +watch[3],
        episode = +watch[4],
        base = type + "/" + id;
      const [d, s] = await Promise.all([
        tmdb(env, base),
        season ? tmdb(env, base + "/season/" + season) : null,
      ]);
      const m = d && media(d, type),
        eps = s?.episodes || [],
        ep = eps.find((e) => e.episode_number === episode);
      if (m && (!season || ep)) {
        const trailer = d.videos?.results?.find(
          (v) =>
            v.type === "Trailer" &&
            v.site === "YouTube" &&
            /^[\w-]{11}$/.test(v.key),
        );
        Object.assign(m, {
          imdb: d.external_ids?.imdb_id,
          trailer: trailer?.key,
          ...(season ? { season, episode } : {}),
        });
        title = label(m);
        desc = ep?.overview || m.description;
        poster = m.backdrop || m.poster || poster;
        const genres = d.genres || [],
          cast = (d.credits?.cast || [])
            .slice(0, 6)
            .map((c) => c.name)
            .join(", ");
        const date = ep?.air_date || d.release_date || d.first_air_date;
        const graph = [
          {
            "@type": season ? "TVEpisode" : "Movie",
            name: title,
            datePublished: date || undefined,
            image: m.poster || poster,
            description: desc,
            genre: genres.map((g) => g.name),
            aggregateRating:
              d.vote_count && d.vote_average
                ? {
                    "@type": "AggregateRating",
                    ratingValue: d.vote_average,
                    ratingCount: d.vote_count,
                    bestRating: 10,
                  }
                : undefined,
          },
        ];
        if (trailer)
          graph.push({
            "@type": "VideoObject",
            name: m.name + " trailer",
            description: m.description,
            thumbnailUrl: poster,
            uploadDate: trailer.published_at,
            embedUrl: "https://www.youtube-nocookie.com/embed/" + m.trailer,
          });
        schema = { "@context": "https://schema.org", "@graph": graph };
        const more = (d.similar?.results || [])
          .map((x) => media(x, type))
          .filter(Boolean)
          .slice(0, 12);
        const link = (sn, en, text) =>
          `<a class="pill" href="/watch/tv/${id}/${sn}/${en}">${esc(text)}</a>`;
        const seasons = (d.seasons || []).filter(
            (a) => a.season_number > 0 && a.episode_count > 0,
          ),
          prev = seasons.find((a) => a.season_number === season - 1),
          next = seasons.find((a) => a.season_number === season + 1);
        const runtime = ep?.runtime || d.runtime;
        body = `<article class="wrap watch"><script type="application/json" id="titleData">${json(m)}</script>
<div class="intro">${m.poster ? `<img src="${m.poster}" alt="">` : ""}<div><small>${season ? "Season " + season + " · Episode " + episode : "Movie"} · ${esc(m.year)} ${runtime ? " · " + runtime + " min" : ""} · ★ ${esc(m.rating)}</small><h1>${esc(m.name)}</h1>${ep ? "<h3>" + esc(ep.name) + "</h3>" : ""}
<div class="controls">${genres.map((g) => `<a href="/${season ? "tv" : "movies"}?genre=${g.id}">${esc(g.name)}</a>`).join("")}<button id="save">Save to list</button></div></div></div>
<div id="theater"><div class="line"><div id="bar"></div><button id="full">Fullscreen</button></div><div id="screen"><div class="skeleton"></div></div></div>
${
  season
    ? `<div class="controls">${episode > 1 ? link(season, episode - 1, "← Previous") : prev ? link(season - 1, prev.episode_count, "← Previous") : ""}${eps.some((e) => e.episode_number === episode + 1) ? link(season, episode + 1, "Next →") : next ? link(season + 1, 1, "Next →") : ""}</div>
<h2>Episodes</h2><div class="row">${seasons.map((a) => link(a.season_number, 1, a.name)).join("")}</div><div class="episodes">${eps.map((e) => link(season, e.episode_number, e.episode_number + ". " + e.name)).join("")}</div>`
    : ""
}
<p>${esc(desc)}</p><p><b>Cast</b> &nbsp; ${esc(cast)}</p>${more.length ? `<h2>More like this</h2><div class="row">${more.map(card).join("")}</div>` : ""}</article>`;
      }
    } else if (
      old &&
      (!old[3] || (old[1] === "tv" && +old[3] > 0 && +old[4] > 0))
    ) {
      const d = await tmdb(env, "find/" + old[2]),
        m = d?.[old[1] + "_results"]?.[0];
      if (m)
        return go(
          watchPath({
            id: m.id,
            type: old[1],
            season: +old[3],
            episode: +old[4],
          }),
        );
    }
    if (
      !body &&
      (/^\/tv\/(device|show)-[^/]+\/\d+\/\d+$/.test(path) ||
        listings.get(path)?.sources ||
        /^\/movie\/(pub|local)-[\w-]+$/.test(path))
    ) {
      title = listings.get(path)?.name || "Studio title";
      body = `<article class="wrap watch"><h1>${esc(title)}</h1><div id="native"></div></article>`;
    }
  } catch {
    status = 503;
    title = "Catalog temporarily unavailable";
    body =
      '<section><h1>We couldn’t load this title.</h1><a class="btn" href="">Retry</a></section>';
  }
  if (!body) {
    status = 404;
    title = "Page not found";
    body =
      '<section><small>404</small><h1>Page not found</h1><a class="btn" href="/app/">Browse titles</a></section>';
  }
  desc ||= title + " on CineVerse. Browse movies, shows and trailers.";
  title += " – CineVerse";
  const head = `<title>${esc(title)}</title><link rel="canonical" href="${esc(canonical)}"><meta name="description" content="${esc(desc)}">${Object.entries(
    {
      title,
      description: desc,
      url: canonical,
      image: poster,
      type: watch ? "video.other" : "website",
      site_name: "CineVerse",
    },
  )
    .map(([k, v]) => `<meta property="og:${k}" content="${esc(v)}">`)
    .join(
      "",
    )}${schema ? `<script type="application/ld+json">${json(schema)}</script>` : ""}`;
  return new Response(
    request.method === "HEAD"
      ? null
      : (await template)
          .replace("<!--head-->", () => head)
          .replace("<!--shell-->", () => shell(body, path)),
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": status === 200 ? "public, max-age=120" : "no-store",
        ...(url.origin !== BASE_URL ? { "X-Robots-Tag": "noindex" } : {}),
      },
    },
  );
}
