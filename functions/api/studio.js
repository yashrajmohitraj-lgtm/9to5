import { registry, editServer } from "../../src/registry.js";
import { youtubeId } from "../../src/youtube.js";
const response = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
function secureUrl(value) {
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.href.length > 2048
  )
    throw Error();
  return url.href;
}
function clean(item) {
  const title = String(item.name || "")
    .trim()
    .slice(0, 140);
  const id = item.id;
  if (
    !/^pub-[a-f0-9-]{36}$/.test(id) ||
    !title ||
    !Array.isArray(item.sources) ||
    !item.sources.length ||
    item.sources.length > 24
  )
    throw Error();
  const sources = item.sources.map((s) => ({
    src: secureUrl(s.src),
    server: String(s.server || "Main")
      .trim()
      .slice(0, 32),
    label: String(s.label || "Standard")
      .trim()
      .slice(0, 32),
    audio: String(s.audio || "Original")
      .trim()
      .slice(0, 32),
    type: s.type === "hls" ? "hls" : "mp4",
  }));
  if (item.sources.some((s) => s.type === "youtube" || youtubeId(s.src))) {
    const video = youtubeId(sources[0].src);
    if (!video || sources.length !== 1) throw Error();
    sources[0] = {
      src: "https://www.youtube.com/watch?v=" + video,
      type: "youtube",
    };
  }
  const movie = {
    id,
    name: title,
    poster:
      item.poster && item.poster !== "./logo.svg"
        ? secureUrl(item.poster)
        : "./logo.svg",
    genre: ["Streaming"],
    type: "movie",
    year: String(item.year || "").slice(0, 4),
    runtime: String(item.runtime || "Full movie").slice(0, 24),
    sources,
  };
  if (item.episode) {
    const { season, episode } = item;
    const seriesName = String(item.seriesName || "")
      .trim()
      .slice(0, 100);
    if (
      !seriesName ||
      ![season, episode].every((n) => Number.isInteger(n) && n > 0 && n <= 9999)
    )
      throw Error();
    Object.assign(movie, {
      type: "Episode",
      season,
      episode,
      seriesName,
      seriesId: "show-" + encodeURIComponent(seriesName.toLowerCase()),
    });
  }
  return movie;
}
export async function onRequest({ request, env }) {
  const db = env.STUDIO;
  if (!db) return response({ error: "Publishing is unavailable." }, 503);
  if (
    request.method === "GET" &&
    new URL(request.url).searchParams.get("servers") === "1"
  )
    return response({
      servers: await registry(db),
    });
  const read = async () =>
    (await db.get("titles", "json")) || { version: "0", titles: [] };
  if (request.method === "GET") return response(await read());
  if (request.method !== "POST") return response({}, 405);
  if (
    request.headers.has("Origin") &&
    request.headers.get("Origin") !== new URL(request.url).origin
  )
    return response({}, 403);
  const token = request.headers.get("Authorization") || "";
  if (!/^Bearer [a-f0-9-]{72}$/.test(token))
    return response({ error: "Check your owner key." }, 401);
  const secret = await db.get("OWNER_KEY");
  const enc = new TextEncoder();
  if (
    !secret ||
    secret.length !== 72 ||
    !crypto.subtle.timingSafeEqual(
      enc.encode(token.slice(7)),
      enc.encode(secret),
    )
  )
    return response({ error: "Check your owner key." }, 401);
  if (Number(request.headers.get("content-length")) > 100000)
    return response({}, 413);

  try {
    const body = await request.json();
    if (body.server)
      return response({ servers: await editServer(db, body.server) });
    const current = await read();
    if (body.version !== current.version)
      return response({ error: "Catalog changed. Reload and try again." }, 409);
    const id = body.remove || body.item?.id;
    const titles = current.titles.filter((t) => t.id !== id);
    if (!body.remove) {
      const item = { ...clean(body.item), updatedAt: new Date().toISOString() };
      if (
        item.episode &&
        titles.some(
          (t) =>
            t.seriesId === item.seriesId &&
            t.season === item.season &&
            t.episode === item.episode,
        )
      )
        return response({ error: "This episode already exists." }, 409);
      titles.unshift(item);
    }
    const result = { version: crypto.randomUUID(), titles };
    await db.put("titles", JSON.stringify(result));
    return response(result);
  } catch {
    return response(
      { error: "Could not save. Check the fields and retry." },
      400,
    );
  }
}
