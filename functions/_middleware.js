import { configured, details } from "../src/tmdb.js";
import { hindiFilms } from "../src/youtube.js";
import { features } from "../src/features.js";
import { sitemap } from "../src/sitemap.js";
import { listings } from "../src/listings.js";
import {
  sections,
  readPath,
  seo,
  sectionMeta,
  og,
  related,
  pathFor,
} from "../src/routes.js";
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const json = (v) => JSON.stringify(v).replaceAll("<", "\\u003c");
function initialShell(home) {
  const skeleton =
    '<div class="cvSkeleton" role="status" aria-label="Loading CineVerse"></div>';
  if (!home) return "<main>" + skeleton + "</main>";
  const film = features[0];
  return `<header><a class="brand" href="/"><img width="38" src="/logo.svg" alt="">Cine<i>Verse</i></a></header>
 <main><div class="quick"><a href="/movies">Full movies</a><a href="/trending">Trending</a><a href="/studio">+ Studio</a><a href="/list">My library</a></div>
 <section class="spot"><div><small>NOW SHOWING · 1 / 5</small><h2>${esc(film.name)}</h2><span>${esc([film.year, film.genre[0], film.runtime].join(" · "))}</span><p>${esc(film.description)}</p><a class="btn" href="${pathFor(film)}">▶ Play movie</a><div class="dots" aria-hidden="true"><button aria-pressed="true" disabled></button></div></div><img fetchpriority="high" src="${esc(film.poster)}" alt=""></section>${skeleton}</main>`;
}
export async function onRequest(ctx) {
  const url = new URL(ctx.request.url);
  if (
    url.pathname === "/sitemap.xml" &&
    ["GET", "HEAD"].includes(ctx.request.method)
  )
    return sitemap(ctx);
  if (
    !["GET", "HEAD"].includes(ctx.request.method) ||
    url.pathname.startsWith("/api/") ||
    url.pathname === "/index.html"
  )
    return ctx.next();
  const clean = url.pathname.replace(/\/+$/, "");
  const alias = new Map([
    ["/home", "/"],
    ["/free", "/movies"],
    ["/library", "/list"],
    ["/admin", "/studio"],
  ]);
  if (alias.has(clean)) {
    url.pathname = alias.get(clean);
    return Response.redirect(url.href, clean === "/admin" ? 302 : 301);
  }
  const shell = () => ctx.env.ASSETS.fetch(new URL("/", url).href);
  async function render(m, ep, status = 200) {
    const fields = m ? seo(m, ep) : sectionMeta(url, status === 404);
    const head =
      (configured(ctx.env) ? '<meta name="cv-metadata" content="tmdb">' : "") +
      Object.entries(og(fields))
        .map(([k, v]) => '<meta property="' + k + '" content="' + esc(v) + '">')
        .join("") +
      (m
        ? '<script type="application/ld+json" id="cv-schema">' +
          json(fields.schema) +
          '</script><script type="application/json" id="cv-title">' +
          json({ m, ep }) +
          "</script>"
        : "");
    const more = m ? related(m, listings.values()) : [];
    const body = m
      ? '<main class="cvShell"><h1>' +
        esc(fields.label) +
        "</h1>" +
        (m.poster
          ? '<img width="160" alt="" src="' + esc(fields.schema.image) + '">'
          : "") +
        "<p>" +
        esc(fields.description) +
        "</p>" +
        (m.genre || [])
          .map(
            (g) =>
              '<a href="/search?q=' +
              encodeURIComponent(g) +
              '">' +
              esc(g) +
              "</a>",
          )
          .join(" · ") +
        (more.length
          ? "<h2>More like this</h2>" +
            more
              .map(
                (v) =>
                  '<a href="' + esc(pathFor(v)) + '">' + esc(v.name) + "</a>",
              )
              .join(" · ")
          : "") +
        "</main>"
      : initialShell(!clean);
    const html = (await (await shell()).text())
      .replace("<head>", () =>
        !clean
          ? "<head>" +
            [features[0], ...hindiFilms]
              .map(
                (m) =>
                  '<link rel="preload" as="image" fetchpriority="high" href="' +
                  esc(m.poster) +
                  '">',
              )
              .join("")
          : "<head>",
      )
      .replace(
        /<title>.*?<\/title>/,
        () => "<title>" + esc(fields.title) + "</title>",
      )
      .replace(
        /<link rel="canonical"[^>]+>/,
        () => '<link rel="canonical" href="' + esc(fields.url) + '">',
      )
      .replace(
        /<meta name="description"[^>]+>/,
        () =>
          '<meta name="description" content="' + esc(fields.description) + '">',
      )
      .replace("</head>", () => head + "</head>")
      .replace(
        '<div id="root"></div>',
        () => '<div id="root">' + body + "</div>",
      );
    return new Response(
      status === 404
        ? html.replace(
            /<body>[\s\S]*<\/body>/,
            '<body><main class="cvShell"><h1>404 · Page not found</h1><p>This link is unavailable.</p><a class="btn" href="/">Back to CineVerse</a></main></body>',
          )
        : html,
      {
        status,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "public, max-age=0, must-revalidate",
        },
      },
    );
  }
  const missing = () => render(null, null, 404);
  if (!clean || sections.includes(clean.slice(1))) return render();
  const route = readPath(url.pathname);
  if (!route) return missing();
  const { id, type, season, episode } = route;
  const path = url.pathname.replace(/\/$/, "");
  let m = listings.get(path),
    ep;
  if (/^local-[a-f0-9-]{36}$/.test(id)) {
    const template = await shell();
    return new Response(template.body, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "X-Robots-Tag": "noindex",
      },
    });
  }
  if (!m && /^pub-[a-f0-9-]+$/.test(id)) {
    const catalog = await ctx.env.STUDIO.get("titles", "json");
    m = catalog?.titles?.find((t) => t.id === id);
  }
  const remote =
    /^tt\d+$/.test(id) && !m?.sources?.length
      ? await details(ctx.env, id, type)
      : null;
  if (remote && !episode) m = { ...m, ...remote };
  if (!m && /^tt\d{1,12}$/.test(id)) {
    m = listings.get("/" + (type === "movie" ? "movie" : "tv") + "/" + id);
    if (!m || episode) {
      try {
        const r = await fetch(
          "https://v3-cinemeta.strem.io/meta/" + type + "/" + id + ".json",
          { signal: AbortSignal.timeout(10000), cf: { cacheTtl: 3600 } },
        );
        if (r.status === 404) return missing();
        if (!r.ok) throw Error("Catalog unavailable");
        const { meta } = await r.json();
        if (!meta?.name || meta.id !== id || meta.genre?.includes("Adult"))
          return missing();
        if (episode) {
          ep = meta.videos?.find(
            (e) => e.episode === episode && e.season === season,
          );
          if (!ep) return missing();
        }
        m = {
          id,
          type,
          name: meta.name,
          poster: meta.poster,
          description: meta.description,
          genre: meta.genre,
          year: meta.year,
          trailers: meta.trailers,
          runtime: meta.runtime,
          cast: meta.cast,
          imdbRating: meta.imdbRating,
          awards: meta.awards,
          moviedb_id: meta.moviedb_id,
        };
      } catch {
        return shell();
      }
    }
  }
  if (!m) return missing();
  return render(remote ? { ...m, ...remote } : m, ep);
}
