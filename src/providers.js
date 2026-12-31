// These are templates, never page HTML. Validate both metadata and transport.
export function providerList(input) {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 4).map((entry, index) => {
    const valid = (pattern) => {
      if (typeof pattern !== "string" || !pattern.includes("{id}"))
        return false;
      try {
        const url = new URL(pattern);
        return (
          url.protocol === "https:" &&
          !url.username &&
          !url.password &&
          !url.port &&
          /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(url.hostname) &&
          pattern.startsWith(url.origin + "/")
        );
      } catch {
        return false;
      }
    };
    const movie = valid(entry?.movie) ? entry.movie : null;
    const tv =
      valid(entry?.tv) &&
      entry.tv.includes("{season}") &&
      entry.tv.includes("{episode}")
        ? entry.tv
        : null;
    return {
      name: "Server " + (index + 1),
      idType: entry?.idType === "imdb" ? "imdb" : "tmdb",
      movie,
      tv,
      enabled: entry?.enabled === true && !!(movie || tv),
    };
  });
}
export function sourceUrl(provider, m, tmdb, ep) {
  if (!provider?.enabled) return null;
  const id = provider.idType === "imdb" ? m.id : tmdb;
  if (!(provider.idType === "imdb" ? /^tt\d+$/ : /^[1-9]\d*$/).test(id))
    return null;
  if (m.type === "series") {
    if (
      !provider.tv ||
      ![ep?.season, ep?.episode].every((n) => Number.isSafeInteger(n) && n > 0)
    )
      return null;
    return provider.tv
      .replaceAll("{id}", id)
      .replaceAll("{season}", ep.season)
      .replaceAll("{episode}", ep.episode);
  }
  return m.type === "movie" && provider.movie
    ? provider.movie.replaceAll("{id}", id)
    : null;
}
