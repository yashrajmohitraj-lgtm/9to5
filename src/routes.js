export const origin = "https://cineversehd.pages.dev";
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
  return { title: label + " | CineVerse", description, url, schema };
}
export function pageMeta(m, episode) {
  const page = location.pathname.split("/")[1] || "";
  const name = sections.includes(page) ? page : "";
  const fields = m
    ? seo(m, episode)
    : {
        title: name
          ? name[0].toUpperCase() + name.slice(1) + " | CineVerse"
          : "CineVerse · Movies & TV",
        url: origin + "/" + name,
        description:
          "Explore movies, TV episodes, trailers and free classics on CineVerse.",
      };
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
