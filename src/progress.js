import { watchPath } from "../js/media.js";
import { pathFor } from "./routes.js";
export function continuing(items, store = localStorage) {
  const index = new Map(items.map((m) => [m.id, m]));
  for (const m of items) if (m.imdb) index.set(m.imdb, m);
  const latest = new Map();
  for (const key of Object.keys(store)) {
    if (!key.startsWith("resume:")) continue;
    const [, id, server, season, episode] = key.split(":");
    let mark;
    try {
      mark = server
        ? JSON.parse(store[key])
        : { seconds: +store[key], savedAt: +store["seen:" + id] || 0 };
    } catch {
      continue;
    }
    if (!(mark?.seconds > 0) || (!server && mark.seconds <= 4)) continue;
    const m = index.get(id) || mark.item;
    if (
      !m?.name ||
      !m.id ||
      (!index.has(id) && (!/^(tt)?\d+$/.test(id) || String(m.id) !== id))
    )
      continue;
    const ep = episode ? { season: +season, episode: +episode } : null;
    const path =
      /^\d+$/.test(id) && ["movie", "tv"].includes(m.type)
        ? watchPath({ ...m, ...ep })
        : pathFor(m, ep);
    const time = Number(mark.savedAt) || 0;
    if (latest.has(path) && latest.get(path).time >= time) continue;
    latest.set(path, {
      ...m,
      name: ep ? m.name + " · S" + season + " E" + episode : m.name,
      resumePath: path,
      seconds: mark.seconds,
      time,
      server,
    });
  }
  return [...latest.values()].sort((a, b) => b.time - a.time).slice(0, 12);
}
export function clearProgress(store = localStorage) {
  for (const k of Object.keys(store))
    if (/^(resume|seen):/.test(k)) store.removeItem(k);
}
