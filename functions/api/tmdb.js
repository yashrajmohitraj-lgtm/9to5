import { tmdb, validPath } from "../../src/catalog-api.js";
export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams,
    path = (q.get("path") || "").replace(/^\//, "");
  if (!validPath(path) || (path === "search/multi" && !q.get("query")?.trim()))
    return Response.json({ error: "Invalid path or query" }, { status: 400 });
  try {
    const data = await tmdb(env, path, Object.fromEntries(q));
    return data
      ? Response.json(data, {
          headers: { "Cache-Control": "public, max-age=3600" },
        })
      : Response.json({ error: "Not found" }, { status: 404 });
  } catch {
    return Response.json(
      { error: "Catalog temporarily unavailable" },
      { status: 503 },
    );
  }
}
