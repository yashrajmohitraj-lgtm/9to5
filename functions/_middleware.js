import { sitemap } from "../src/sitemap.js";
import { listings } from "../src/listings.js";
import { sections, readPath, seo } from "../src/routes.js";
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const json = (v) => JSON.stringify(v).replaceAll("<", "\\u003c");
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
    url.pathname === "/" ||
    /\.[^/]+$/.test(url.pathname)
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
  if (!/^\/(movie|tv)\//.test(url.pathname)) {
    const name = clean.slice(1);
    if (!sections.includes(name)) return shell();
    const template = await shell();
    const html = (await template.text())
      .replace(
        /<title>.*?<\/title>/,
        "<title>" +
          esc(name[0].toUpperCase() + name.slice(1)) +
          " | CineVerse</title>",
      )
      .replace(
        'rel="canonical" href="https://cineversehd.pages.dev/"',
        'rel="canonical" href="https://cineversehd.pages.dev/' +
          esc(name) +
          '"',
      );
    return new Response(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
  const missing = shell;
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
  if (!m && /^tt\d{1,12}$/.test(id)) {
    m = listings.get("/" + (type === "movie" ? "movie" : "tv") + "/" + id);
    if (!m || episode) {
      try {
        const r = await fetch(
          "https://v3-cinemeta.strem.io/meta/" + type + "/" + id + ".json",
          { signal: AbortSignal.timeout(10000), cf: { cacheTtl: 3600 } },
        );
        if (r.status === 404) return missing();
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
  const fields = seo(m, ep);
  const template = await shell();
  const html = (await template.text())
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
    .replace(
      "</head>",
      () =>
        '<script type="application/ld+json" id="cv-schema">' +
        json(fields.schema) +
        '</script><script type="application/json" id="cv-title">' +
        json({ m, ep }) +
        "</script></head>",
    )
    .replace(
      '<div id="root"></div>',
      () =>
        '<div id="root"><h1>' +
        esc(fields.title) +
        "</h1><p>" +
        esc(fields.description) +
        "</p></div>",
    );
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
