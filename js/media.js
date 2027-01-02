export function media(x, type = x.media_type) {
  if (
    !x ||
    x.adult ||
    !Number.isSafeInteger(x.id) ||
    !["movie", "tv"].includes(type) ||
    !(x.title || x.name)
  )
    return null;
  return {
    id: x.id,
    type,
    name: x.title || x.name,
    year: (x.release_date || x.first_air_date || "").slice(0, 4),
    rating: x.vote_average?.toFixed(1),
    poster: image(x.poster_path),
    backdrop: image(x.backdrop_path, "w780"),
    description: x.overview || "",
  };
}
export function image(path, size = "w342") {
  return /^\/[\w-]+\.(jpg|png|webp)$/i.test(path)
    ? "https://image.tmdb.org/t/p/" + size + path
    : "";
}
export function watchPath(m) {
  return (
    "/watch/" +
    m.type +
    "/" +
    m.id +
    (m.type === "tv" ? "/" + (m.season || 1) + "/" + (m.episode || 1) : "")
  );
}
export const label = (m) =>
  m.name +
  (m.year ? " (" + m.year + ")" : "") +
  (m.type === "tv" ? " · S" + (m.season || 1) + " E" + (m.episode || 1) : "");
