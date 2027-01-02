import { providerList } from "./providers.js";

// Built-ins resolve a curated media ID. An IMDb ID is never a YouTube video ID.
export function normalize(entry) {
  const { id, name, kind, movie = null, tv = null, enabled } = entry;
  if (
    typeof id !== "string" ||
    !/^[a-z0-9][a-z0-9_-]{0,47}$/.test(id) ||
    typeof name !== "string" ||
    !name.trim() ||
    name.length > 64 ||
    !["embed", "legal"].includes(kind) ||
    typeof enabled !== "boolean"
  )
    throw Error("Invalid server");
  const builtIn = ["youtube", "archive"].includes(id);
  if (
    builtIn ? kind !== "legal" || movie !== null || tv !== null : !movie && !tv
  )
    throw Error("Invalid source");
  for (const pattern of [movie, tv]) {
    if (pattern === null) continue;
    if (
      typeof pattern !== "string" ||
      pattern.length > 2048 ||
      /[\s\\]/.test(pattern)
    )
      throw Error("Invalid URL");
    const url = new URL(pattern);
    const token = pattern.includes("{tmdb}") ? "{tmdb}" : "{imdb}";
    const tags =
      pattern === tv && tv !== movie
        ? [token, "{season}", "{episode}"]
        : [token];
    let rest = pattern;
    for (const tag of tags) {
      if (!rest.includes(tag)) throw Error("Missing token");
      rest = rest.replaceAll(tag, "");
    }
    if (
      /[{}]/.test(rest) ||
      url.protocol !== "https:" ||
      !pattern.startsWith(url.origin + "/") ||
      url.port ||
      url.username ||
      url.password ||
      !/^([\w-]+\.)+[a-z]{2,}$/.test(url.hostname)
    )
      throw Error("Unsafe URL");
  }
  if (tv && tv === movie) throw Error("Missing episode");
  return { id, name: name.trim(), kind, movie, tv, enabled };
}
export async function registry(db) {
  const raw =
    (await db.get("servers", "json")) ??
    (await db.get("player-servers", "json")) ??
    [];
  if (!Array.isArray(raw)) throw Error("Invalid registry");
  return raw
    .map((s, i) => {
      if (s?.kind) return normalize(s);
      const [old] = providerList([s]);
      if (!old?.movie && !old?.tv) return null;
      const convert = (t) => t?.replaceAll("{id}", "{imdb}") || null;
      return normalize({
        id: "legacy-" + i,
        name: "Server " + (i + 1),
        kind: "embed",
        movie: convert(old.movie),
        tv: convert(old.tv),
        enabled: old.enabled && old.idType === "imdb",
      });
    })
    .filter(Boolean);
}
export async function editServer(db, patch) {
  const list = await registry(db);
  const index = list.findIndex((s) => s.id === patch.id);
  const next = normalize({ ...list[index], ...patch });
  if (index < 0) list.push(next);
  else list[index] = next;
  if (list.length > 32) throw Error("Too many servers");
  await db.put("servers", JSON.stringify(list));
  return list;
}
