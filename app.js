import { card, esc } from "./js/site.js";
import { media, watchPath } from "./js/media.js";
import { json, stored, el } from "./src/dom.js";
import { watchServers } from "./src/watch.js";
import { continuing } from "./src/progress.js";
import { pathFor } from "./src/routes.js";
import { features } from "./src/features.js";
import { serial } from "./src/serial.js";
import { films } from "./src/films.js";
import { hindiFilms } from "./src/youtube.js";
const $ = (s) => document.querySelector(s),
  path = location.pathname,
  q = new URLSearchParams(location.search);
import { legacyPath } from "./src/navigation.js";
const legacy = legacyPath(location.hash, [
  ...features,
  ...films,
  ...serial,
  ...hindiFilms,
]);
if (path === "/" && legacy) location.replace(legacy === "/" ? "/app/" : legacy);
$("#theme").onclick = () =>
  (localStorage["cv5:theme"] = document.documentElement.dataset.theme =
    document.documentElement.dataset.theme === "dark" ? "light" : "dark");
if (
  "IntersectionObserver" in window &&
  !matchMedia("(prefers-reduced-motion: reduce)").matches
) {
  const observer = new IntersectionObserver((entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        observer.unobserve(e.target);
      }
    }),
  );
  document.querySelectorAll(".rv").forEach((s) => {
    s.classList.add("animate");
    observer.observe(s);
  });
}
const api = (path, opts = {}) =>
  json("/api/tmdb?" + new URLSearchParams({ path, ...opts }));
async function results(url, type, opts) {
  return (await api(url, opts)).results
    .map((x) => media(x, type || x.media_type))
    .filter(Boolean);
}
async function movieGenres(...genres) {
  const responses = await Promise.allSettled(
    genres.map((with_genres) => results("discover/movie", "movie", { with_genres })),
  );
  const lists = responses.flatMap((r) => r.status === "fulfilled" ? [r.value] : []);
  if (!lists.length) throw responses[0].reason;
  // Alternate genres while keeping each movie only once per row.
  const movies = new Map();
  for (let i = 0; i < Math.max(...lists.map((list) => list.length)); i++) {
    for (const list of lists) {
      if (list[i]) movies.set(list[i].id, list[i]);
    }
  }
  return [...movies.values()].slice(0, 20);
}
const search = $("#search");
if (search) {
  const input = search.elements.q,
    panel = $("#matches");
  let seq = 0,
    timer;
  input.oninput = () => {
    const n = ++seq,
      query = input.value.trim();
    clearTimeout(timer);
    panel.hidden = true;
    if (query.length < 2) return;
    timer = setTimeout(async () => {
      try {
        const rows = await results("search/multi", null, { query });
        if (n !== seq) return;
        panel.innerHTML = rows.slice(0, 6).map(card).join("") || "No matches";
      } catch {
        if (n !== seq) return;
        panel.textContent = "Search unavailable. Try again.";
      }
      panel.hidden = false;
    }, 280);
  };
  search.onkeydown = (e) => {
    if (e.key === "Escape") {
      panel.hidden = true;
      seq++;
      input.focus();
      return;
    }
    if (panel.hidden || !["ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const items = [input, ...panel.querySelectorAll("a")];
    items[
      (items.indexOf(document.activeElement) +
        (e.key === "ArrowDown" ? 1 : -1) +
        items.length) %
        items.length
    ].focus();
  };
  document.addEventListener("click", (e) => {
    if (!search.contains(e.target)) {
      panel.hidden = true;
      seq++;
    }
  });
}
const catalog = [...features, ...serial, ...films, ...hindiFilms];
const local = (m) => ({ ...m, href: pathFor(m) });
const feed = $("#feed");
function row(name, items, grid = false) {
  return `<h2>${esc(name)}</h2><div class="${grid ? "grid" : "row"}">${items.map(card).join("") || "<p>No titles here yet.</p>"}</div>`;
}
const bookmarks = () => {
  try {
    return JSON.parse(localStorage["cv5:saved"] || "{}");
  } catch {
    return {};
  }
};
async function browse() {
  if (path === "/settings")
    return feed.replaceChildren(
      (await import("./src/preferences.js")).preferences(),
    );
  if (["/list", "/studio", "/app/"].includes(path)) {
    const { additions, loadStudio, studio } = await import("./src/studio.js");
    await loadStudio();
    catalog.push(...additions);
    if (path === "/studio") return feed.replaceChildren(studio());
    if (path === "/list") {
      const saved = stored("cineverse");
      const previous = catalog.filter((x) => saved.includes(x.id)).map(local);
      for (const id of saved.filter(
        (i) => /^tt\d+$/.test(i) && !previous.some((m) => m.imdb === i),
      )) {
        previous.push({ name: id, href: "/movie/" + id });
      }
      feed.innerHTML =
        row(
          "Saved titles",
          [...Object.values(bookmarks()), ...previous],
          true,
        ) +
        row("Studio", additions.map(local)) +
        '<a class="btn" href="/studio">Open Studio</a>';
      return;
    }
  }
  if (path === "/shorts") {
    feed.innerHTML = row("Shorts", [...films, ...serial].map(local), true);
    return;
  }
  if (path === "/search") {
    const query = q.get("q")?.trim();
    feed.innerHTML = query
      ? row(
          "Search results",
          await results("search/multi", null, { query }),
          true,
        )
      : "<p>Type a title above to start searching.</p>";
    return;
  }
  const genre = q.get("genre"),
    type = path === "/tv" ? "tv" : "movie";
  if (genre && /^\d{1,6}$/.test(genre)) {
    const [items, g] = await Promise.all([
      results("discover/" + type, type, { with_genres: genre }),
      api("genre/" + type + "/list"),
    ]);
    feed.innerHTML = row(
      g.genres.find((x) => String(x.id) === genre)?.name || "Discover",
      items,
      true,
    );
    return;
  }
  const both = path === "/app/";
  const recent = continuing(catalog).map((m) => ({ ...m, href: m.resumePath }));
  const feeds = both
    ? [
        ["Trending now", results("trending/all/week")],
        ["Popular movies", results("movie/popular", "movie")],
        ["Popular shows", results("tv/popular", "tv")],
      ]
    : [
        ["Trending now", results("trending/" + type + "/week", type)],
        ["Popular", results(type + "/popular", type)],
        ["Top rated", results(type + "/top_rated", type)],
      ];
  if (type === "movie") {
    feeds.push(
      ["Action & Adventure", movieGenres(28, 12)],
      ["Mystery & Thriller", movieGenres(9648, 53)],
      ["Animation", movieGenres(16)],
    );
  }
  const blocks = await Promise.allSettled(feeds.map(([, request]) => request));
  const hero = blocks[0].value?.find((m) => m.backdrop);
  feed.innerHTML =
    (hero
      ? `<a class="spot" href="${watchPath(hero)}"><img src="${hero.backdrop}" fetchpriority="high" alt=""><span><small>Trending now</small>${esc(hero.name)}<b>Watch →</b></span></a>`
      : "") +
    (recent.length ? row("Continue Watching", recent) : "") +
    blocks
      .map((r, i) =>
        r.value
          ? row(feeds[i][0], r.value)
          : "<p>Could not load " + feeds[i][0] + '. <a href="">Retry</a></p>',
      )
      .join("") +
    (type === "tv" ? row("Classic episodes", serial.map(local)) : "");
}
if (feed)
  browse().catch(
    () =>
      (feed.innerHTML =
        '<p>Could not load this page. <a href="">Try again</a></p>'),
  );
const ctl = new AbortController();
async function direct(box, m) {
  const { player, mediaReady } = await import("./src/player.js");
  await mediaReady;
  const next = serial[serial.indexOf(m) + 1];
  player(
    box,
    m,
    null,
    ctl.signal,
    serial.includes(m) && next ? () => location.assign(pathFor(next)) : null,
  );
}
if ($("#native")) {
  const { loadStudio, additions } = await import("./src/studio.js");
  await loadStudio();
  const m = [...catalog, ...additions].find((m) => pathFor(m) === path);
  if (m) {
    $("h1").textContent = m.name;
    await direct($("#native"), m);
  } else $("#native").textContent = "This title is unavailable on this device.";
}
if ($("#titleData")) {
  const m = JSON.parse($("#titleData").textContent),
    screen = $("#screen"),
    save = $("#save"),
    key = m.type + ":" + m.id,
    ep = m.season ? { season: m.season, episode: m.episode } : null;
  const refresh = () =>
    (save.textContent = bookmarks()[key] ? "Remove from list" : "Save to list");
  refresh();
  save.onclick = () => {
    const saved = bookmarks();
    if (saved[key]) delete saved[key];
    else saved[key] = m;
    localStorage["cv5:saved"] = JSON.stringify(saved);
    refresh();
  };
  let native;
  const remote = watchServers({
    m,
    id: m.id,
    ep,
    screen,
    bar: $("#bar"),
    signal: ctl.signal,
    stopNative: () => native?.abort(),
    playTrailer: m.trailer
      ? () =>
          screen.replaceChildren(
            el("iframe", {
              title: m.name + " trailer",
              src:
                "https://www.youtube-nocookie.com/embed/" +
                m.trailer +
                "?autoplay=1",
              allowfullscreen: true,
              allow:
                "autoplay; fullscreen; encrypted-media; picture-in-picture",
              referrerpolicy: "origin",
            }),
          )
      : null,
  });
  remote.play();
  const classic = m.imdb && features.find((x) => x.imdb === m.imdb);
  if (classic) {
    const b = el("button", {}, "Archive player");
    $("#theater").append(b);
    b.onclick = async () => {
      const { mediaReady, player } = await import("./src/player.js");
      await mediaReady;
      remote.stop();
      native?.abort();
      native = new AbortController();
      player(screen, classic, null, native.signal);
    };
  }
  const box = $("#theater");
  $("#full").onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await box.requestFullscreen();
    } catch {
      box.classList.toggle("wide");
    }
  };
}
const form = $("#contact");
if (form)
  form.onsubmit = async (e) => {
    e.preventDefault();
    const button = form.querySelector("button"),
      status = form.querySelector("output");
    button.disabled = true;
    try {
      const r = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (!r.ok) throw Error();
      form.reset();
      status.textContent = "Message received.";
    } catch {
      status.textContent =
        "Unable to send. Check your details and retry in a minute.";
    } finally {
      button.disabled = false;
    }
  };
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
