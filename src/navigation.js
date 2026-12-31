import { sections, pathFor, readPath } from "./routes.js";
const aliases = new Map([
  ["home", ""],
  ["admin", "studio"],
  ["free", "movies"],
  ["library", "list"],
]);
export function legacyPath(hash, items) {
  const fragment = hash.replace(/^#\/?/, "");
  const [page, query] = fragment.split("?", 2);
  if (sections.includes(page))
    return "/" + (aliases.get(page) ?? page) + (query ? "?" + query : "");
  const match = page.match(/^(title|movie|tv)\/([\w-]+)$/);
  if (match) {
    const item = items.find((m) => m.id === match[2]);
    if (item) return pathFor(item);
    if (match[1] === "title" && /^tt\d+$/.test(match[2]))
      return "/movie/" + match[2];
  }
  return readPath("/" + page) ? "/" + page : null;
}
export function router(render, items) {
  let previous, active;
  const key = () => location.pathname + location.search;
  function sync(force = false) {
    const migrated = legacyPath(location.hash, items);
    if (migrated) history.replaceState(null, "", migrated);
    if (previous === key() && !force) return;
    previous = key();
    active?.abort();
    active = new AbortController();
    render(new URL(location.href), history.state || {}, active.signal);
  }
  function go(path, state = {}) {
    if (key() === path)
      history.replaceState({ ...history.state, ...state }, "", path);
    else history.pushState({ ...state, from: key() }, "", path);
    sync(true);
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (
      !a ||
      e.defaultPrevented ||
      e.button ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      e.altKey ||
      a.target ||
      a.hasAttribute("download") ||
      a.origin !== location.origin ||
      a.hash ||
      a.getAttribute("href").startsWith("#")
    )
      return;
    if (
      !sections.includes(a.pathname.slice(1)) &&
      a.pathname !== "/" &&
      !readPath(a.pathname)
    )
      return;
    e.preventDefault();
    go(a.pathname + a.search, { play: a.hasAttribute("data-play") });
  });
  window.addEventListener("popstate", () => sync());
  window.addEventListener("hashchange", () => sync());
  return {
    go,
    replace(path) {
      history.replaceState(null, "", path);
      sync(true);
    },
    start: () => sync(),
  };
}
