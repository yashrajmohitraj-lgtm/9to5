import { embedded } from "./youtube.js";
import { BASE_URL } from "../js/config.js";
export { BASE_URL };
export const origin = BASE_URL;
export const sections = [
  "home",
  "movies",
  "discover",
  "tv",
  "shorts",
  "trending",
  "library",
  "list",
  "settings",
  "search",
  "studio",
  "admin",
  "free",
];
export function pathFor(m, episode) {
  if (m.type === "series" || m.seriesId === "superman-shorts") {
    const ep = episode || m;
    return (
      "/tv/" +
      encodeURIComponent(m.seriesId || m.id) +
      (ep.episode ? "/" + ep.season + "/" + ep.episode : "")
    );
  }
  return "/movie/" + encodeURIComponent(m.imdb || m.id);
}
export function readPath(path) {
  const found = path.match(
    /^\/(movie|tv)\/([\w-]{1,100})(?:\/([1-9]\d{0,3})\/([1-9]\d{0,4}))?\/?$/,
  );
  if (!found || (found[1] === "movie" && found[3])) return null;
  return {
    type: found[1] === "movie" ? "movie" : "series",
    id: found[2],
    season: +found[3] || 0,
    episode: +found[4] || 0,
  };
}
export function seo(m, ep) {
  const episode = ep?.episode ? ep : m.episode ? m : null;
  const series = m.type === "series";
  const label = episode
    ? (m.seriesName || m.name) +
      " · S" +
      episode.season +
      " E" +
      episode.episode +
      " · " +
      (episode.name || episode.title || "Episode")
    : m.name + (m.year ? " (" + m.year + ")" : "");
  const description = String(
    episode?.overview ||
      episode?.description ||
      m.description ||
      "Explore " + label + " on CineVerse.",
  ).slice(0, 180);
  const url = origin + pathFor(m, episode);
  const schema = {
    "@context": "https://schema.org",
    "@type": episode ? "TVEpisode" : series ? "TVSeries" : "Movie",
    name: episode?.name || m.name,
    description,
    url,
    genre: m.genre,
  };
  if (m.poster) schema.image = new URL(m.poster, origin).href;
  if (episode)
    Object.assign(schema, {
      episodeNumber: episode.episode,
      partOfSeason: { "@type": "TVSeason", seasonNumber: episode.season },
      partOfSeries: { "@type": "TVSeries", name: m.seriesName || m.name },
    });
  const year = String(m.year || "").match(/^\d{4}/)?.[0];
  if (year) schema.datePublished = year;
  const rating = Number(m.tmdbRating || m.imdbRating);
  const votes = m.tmdbRating ? m.tmdbVotes : m.imdbVotes;
  if (rating > 0 && rating <= 10)
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: rating,
      bestRating: 10,
      ...(Number(votes) > 0 ? { ratingCount: Number(votes) } : {}),
    };
  const clip = m.trailers?.find((t) => /^[\w-]{11}$/.test(t.source))?.source;
  const full = embedded(m) || (m.type === "Short" && !m.sources ? m.id : null);
  const embedUrl = m.origin?.startsWith("https://archive.org/details/")
    ? "https://archive.org/embed/" + encodeURIComponent(m.id)
    : full || clip
      ? "https://www.youtube-nocookie.com/embed/" + (full || clip)
      : null;
  if (embedUrl) {
    const preview = !full && !m.origin;
    schema[preview ? "trailer" : "video"] = {
      "@type": "VideoObject",
      name: label + (preview ? " trailer" : ""),
      description,
      thumbnailUrl: schema.image,
      embedUrl,
    };
  }
  const title =
    series || episode || m.type === "Short"
      ? label + " | CineVerse"
      : "Watch " + label + " Full Movie Free Online – CineVerse";
  return { title, label, description, url, schema };
}
export function sectionMeta(loc, missing = false) {
  const name = loc.pathname.split("/")[1];
  const term =
    name === "search" ? loc.searchParams.get("q")?.trim().slice(0, 120) : "";
  const label = missing
    ? "Page not found"
    : term
      ? "Search for " + term
      : name
        ? name[0].toUpperCase() + name.slice(1)
        : "Movies & TV";
  return {
    title: label + " | CineVerse",
    url: BASE_URL + loc.pathname.replace(/\/+$/, "").replace(/^$/, "/"),
    description: missing
      ? "This CineVerse page could not be found."
      : label +
        " on CineVerse. Explore movies, episodes, trailers and free classics.",
  };
}
export function og(fields) {
  return {
    "og:title": fields.title,
    "og:description": fields.description,
    "og:type":
      {
        Movie: "video.movie",
        TVSeries: "video.tv_show",
        TVEpisode: "video.episode",
      }[fields.schema?.["@type"]] || "website",
    "og:url": fields.url,
    "og:image": fields.schema?.image || BASE_URL + "/icon512.png",
    "og:site_name": "CineVerse",
  };
}
export function related(m, items) {
  const unique = new Map();
  for (const item of items) {
    if (
      item.id === m.id ||
      pathFor(item) === pathFor(m) ||
      item.id.startsWith("local-")
    )
      continue;
    if (item.genre?.some((g) => m.genre?.includes(g)))
      unique.set(pathFor(item), item);
    if (unique.size === 8) break;
  }
  return [...unique.values()];
}
export function pageMeta(m, episode) {
  const fields = m ? seo(m, episode) : sectionMeta(new URL(location.href));
  for (const [key, value] of Object.entries(og(fields))) {
    let tag = document.querySelector('meta[property="' + key + '"]');
    if (!tag) {
      tag = document.createElement("meta");
      tag.setAttribute("property", key);
      document.head.append(tag);
    }
    tag.content = value;
  }
  document.title = fields.title;
  document.querySelector('link[rel="canonical"]').href = fields.url;
  document.querySelector('meta[name="description"]').content =
    fields.description;
  document.querySelector("#cv-schema")?.remove();
  if (fields.schema) {
    const tag = document.createElement("script");
    tag.type = "application/ld+json";
    tag.id = "cv-schema";
    tag.textContent = JSON.stringify(fields.schema);
    document.head.append(tag);
  }
}
