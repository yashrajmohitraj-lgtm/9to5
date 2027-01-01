import { continuing } from "./src/progress.js";
import { watchServers } from "./src/watch.js";
import { router } from "./src/navigation.js";
import { el, link, button, menu, stored, remember, json } from "./src/dom.js";
import { icon } from "./src/icons.js";
import { pathFor, readPath, pageMeta, seo, related } from "./src/routes.js";
import { features } from "./src/features.js";
import { films } from "./src/films.js";
import { hindiFilms, embedded } from "./src/youtube.js";
import { serial } from "./src/serial.js";
import {
  player,
  mediaReady,
  licensed,
  trailer,
  variants,
} from "./src/player.js";
import { studio, loadStudio, additions } from "./src/studio.js";
import { preferences } from "./src/preferences.js";
const info = {
  About:
    "Watch full-length classics and shorts on CineVerse. Explore trailers and TV episode guides in the catalog.",
  "Privacy Policy":
    "Bookmarks, quality preferences and built-in player progress are stored in your browser. Cloudflare Web Analytics measures page visits and loading performance. Catalog details and images may come from TMDB, Cinemeta and MetaHub. Playback can use YouTube, W3C, Internet Archive or a selected third-party server. Embedded providers may set cookies or show advertising. These services receive connection information such as your IP address.",
  "Terms of Use":
    "Use this guide for personal discovery. Playback depends on the availability and terms of the original provider.",
  "Content & Copyright":
    "Catalog data and images from Cinemeta, MetaHub and TMDB. Artwork and trailers belong to their rights holders. Short films by Blender Studio. Classic films hosted by Internet Archive. External streams are served by third-party providers. CineVerse does not host these videos. Availability and rights vary by title and region. Contact us about corrections or rights concerns.",
  Contact: "Send feedback through our GitHub project.",
};
const root = document.querySelector("#root"),
  boot = JSON.parse(document.querySelector("#cv-title")?.textContent || "null");
const tmdbEnabled = !!document.querySelector(
  'meta[name="cv-metadata"][content="tmdb"]',
);
let trendingItems = [];
const api = "https://v3-cinemeta.strem.io/";
document.documentElement.dataset.theme = localStorage["cv5:theme"] || "light";
document.addEventListener(
  "error",
  (e) => {
    if (
      e.target instanceof HTMLImageElement &&
      !e.target.src.endsWith("/logo.svg")
    )
      e.target.src = "/logo.svg";
  },
  true,
);
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js?v=16").catch(() => {});
const studioReady = loadStudio().catch(() => {});
const [data, collections] = await Promise.all([
  json("/catalog.json").catch(() => []),
  json("/src/collections.json").catch(() => []),
  mediaReady,
]);
const all = [
  ...features,
  ...hindiFilms,
  ...films,
  ...serial,
  ...licensed(),
  ...collections,
  ...data,
];
const byId = (id) => all.find((m) => m.id === id);
const full = (m) =>
  m.type === "Classic" ||
  m.type === "Short" ||
  m.sources?.length ||
  variants(m).length;
const brand = () =>
  link(
    "/",
    [
      el("img", { src: "/logo.svg", width: 38, alt: "" }),
      "Cine",
      el("i", {}, "Verse"),
    ],
    "brand",
  );
const header = el(
  "header",
  {},
  brand(),
  ...[
    ["search", "Find", "search"],
    ["list", "Library", "bookmark"],
    ["settings", "Settings", "settings"],
  ].map(([path, label, id]) =>
    link("/" + path, icon(id), "", { "aria-label": label }),
  ),
);
const main = el("main"),
  nav = el("nav");
const footer = el(
  "footer",
  {},
  brand(),
  el(
    "div",
    {},
    Object.entries(info).map(([title, copy]) =>
      button(title, () => {
        const dialog = el(
          "dialog",
          {},
          el("h2", {}, title),
          el("p", {}, copy),
          title === "About" &&
            tmdbEnabled &&
            el(
              "section",
              {},
              link(
                "https://www.themoviedb.org",
                el("img", {
                  src: "/src/tmdb-logo.svg",
                  width: 122,
                  alt: "TMDB",
                }),
              ),
              el(
                "p",
                {},
                "This product uses the TMDB API but is not endorsed or certified by TMDB.",
              ),
            ),
          title === "Contact" &&
            link(
              "https://github.com/yashrajmohitraj-lgtm/9to5/issues",
              "GitHub",
            ),
          button("Close", () => dialog.close(), "btn"),
        );
        dialog.onclose = () => dialog.remove();
        root.append(dialog);
        dialog.showModal();
      }),
    ),
    button("Surprise me", () =>
      routes.go(pathFor(features[Math.floor(Math.random() * features.length)])),
    ),
  ),
  tmdbEnabled ? "CineVerse · TMDB & Cinemeta" : "CineVerse · Cinemeta",
  button("↑", () => scrollTo(0, 0), "", { "aria-label": "Back to top" }),
);
function bookmark(m) {
  return button(
    icon("bookmark", 17),
    () => {
      const saved = stored("cineverse"),
        on = !saved.includes(m.id);
      localStorage.cineverse = JSON.stringify(
        on ? [...saved, m.id] : saved.filter((id) => id !== m.id),
      );
      for (const b of document.querySelectorAll("[data-save]"))
        if (b.dataset.save === m.id) b.setAttribute("aria-pressed", on);
      if (location.pathname === "/list" && !readPath(location.pathname))
        browse("list");
    },
    "save",
    {
      "aria-label": "Save " + m.name,
      "aria-pressed": String(stored("cineverse").includes(m.id)),
      "data-save": m.id,
    },
  );
}
const rating = (m) => Number(m.tmdbRating || m.imdbRating) || 0;
function card(m) {
  const direct = full(m),
    tv = m.type === "series",
    t = m.seconds || +localStorage["resume:" + m.id];
  const open = () => {
    if (m.server) localStorage["cv5:server." + (m.imdb || m.id)] = m.server;
    routes.go(m.resumePath || pathFor(m), {
      play: !!m.resumePath || !tv,
      resumeServer: m.server,
    });
  };
  return el(
    "div",
    { class: "card", "data-youtube": embedded(m) ? "yes" : null },
    link(m.resumePath || pathFor(m), [
      el("img", {
        loading: "lazy",
        decoding: "async",
        width: 200,
        height: 300,
        src: m.poster && m.poster !== "./logo.svg" ? m.poster : "/logo.svg",
        alt: "",
      }),
      el("strong", {}, localStorage["done:" + m.id] ? "✓ " : "", m.name),
      [m.year, direct ? m.runtime : tv ? "TV" : "Movie"]
        .filter(Boolean)
        .join(" · "),
      !direct &&
        el("b", { class: "kind" }, tv ? "Episode guide" : "Server options"),
      el(
        "label",
        {},
        "★ ",
        m.tmdbRating || m.imdbRating || (direct ? "Free" : "—"),
      ),
    ]),
    button(
      tv && !m.resumePath
        ? "Episodes"
        : t > 4
          ? "▶ Resume " +
            Math.floor(t / 60) +
            ":" +
            String(Math.floor(t % 60)).padStart(2, "0")
          : "▶ Play",
      open,
      "available",
    ),
    bookmark(m),
  );
}
function row(title, items, grid = false) {
  const section = el("section"),
    year = (m) => String(m.year).slice(0, 4);
  let expanded = grid;
  function draw() {
    const list = el("div", { class: expanded ? "grid" : "row" });
    section.replaceChildren(
      el(
        "h2",
        {},
        el("u", {}, title),
        !grid &&
          items.length > 3 &&
          button(
            expanded ? "Collapse" : "View all",
            () => {
              expanded = !expanded;
              draw();
            },
            "more",
          ),
      ),
    );
    if (!expanded) {
      list.append(...items.slice(0, 16).map(card));
      section.append(list);
      return;
    }
    const sort = menu(
      "Sort",
      ["Featured", "Newest", "Rating", "A–Z"],
      "",
      update,
    );
    const years = menu(
      "Year",
      [
        "All years",
        ...[...new Set(items.map(year).filter((x) => /^\d{4}$/.test(x)))]
          .sort()
          .reverse(),
      ],
      "",
      update,
    );
    const genres = menu(
      "Genre",
      [
        "All genres",
        ...[...new Set(items.flatMap((m) => m.genre || []))].sort(),
      ],
      "",
      update,
    );
    const only = el("input", { type: "checkbox", onchange: update });
    function update() {
      const matches = items.filter(
        (m) =>
          (!years.selectedIndex || year(m) === years.value) &&
          (!genres.selectedIndex || m.genre?.includes(genres.value)) &&
          (!only.checked || (full(m) && !m.episode && m.type !== "Short")),
      );
      if (sort.selectedIndex)
        matches.sort(
          [
            null,
            (a, b) => +year(b) - year(a),
            (a, b) => rating(b) - rating(a),
            (a, b) => a.name.localeCompare(b.name),
          ][sort.selectedIndex],
        );
      list.replaceChildren(...matches.map(card));
      if (!matches.length)
        list.append(
          el(
            "p",
            {},
            title === "My library"
              ? "Tap a bookmark to save a title."
              : "No matches. Try a different search.",
          ),
        );
    }
    section.append(
      el(
        "div",
        { class: "controls" },
        sort,
        years,
        genres,
        ["My library", "Search results"].includes(title) &&
          el("label", {}, only, " Full movies only"),
      ),
      list,
    );
    update();
  }
  draw();
  return section;
}
function spotlight() {
  const box = el("section", { class: "spot" }),
    picks = features.slice(0, 5);
  function slide(i) {
    const m = picks[i];
    box.replaceChildren(
      el(
        "div",
        {},
        el("small", {}, "NOW SHOWING · " + (i + 1) + " / 5"),
        el("h2", {}, m.name),
        el("span", {}, [m.year, m.genre[0], m.runtime].join(" · ")),
        el("p", {}, m.description),
        button(
          "▶ Play movie",
          () => routes.go(pathFor(m), { play: true }),
          "btn",
        ),
        el(
          "div",
          { class: "dots" },
          picks.map((x, j) =>
            button("", () => slide(j), "", {
              "aria-label": "Feature " + x.name,
              "aria-pressed": String(i === j),
            }),
          ),
        ),
      ),
      el("img", { src: m.poster, alt: "", fetchpriority: "high" }),
    );
  }
  slide(0);
  return box;
}
function search() {
  let timer;
  const result = el("div"),
    input = el("input", {
      type: "search",
      name: "q",
      placeholder: "Search titles, genres or cast",
      "aria-label": "Search",
      value: new URLSearchParams(location.search).get("q") || "",
      autocomplete: "off",
      oninput: () => {
        clearTimeout(timer);
        result.setAttribute("aria-busy", "true");
        timer = setTimeout(update, 220);
      },
      onkeydown: (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          clearTimeout(timer);
          update();
          const links = result.querySelectorAll(".card>a");
          links[e.key === "ArrowDown" ? 0 : links.length - 1]?.focus();
        }
      },
    });
  function update() {
    result.removeAttribute("aria-busy");
    const term = input.value.trim().toLowerCase();
    result.replaceChildren(
      row(
        "Search results",
        all.filter((m) =>
          [m.name, m.seriesName, m.genre, m.cast, m.director, m.country, m.year]
            .join(" ")
            .toLowerCase()
            .includes(term),
        ),
        true,
      ),
    );
  }
  main.append(
    el(
      "form",
      {
        action: "/search",
        onsubmit: (e) => {
          e.preventDefault();
          const q = input.value.trim();
          if (q) remember("cv5:search", q);
          routes.go("/search?" + new URLSearchParams({ q }));
        },
      },
      input,
    ),
    el(
      "div",
      { class: "controls" },
      stored("cv5:search").map((x) =>
        link("/search?" + new URLSearchParams({ q: x }), x),
      ),
    ),
    result,
  );
  result.addEventListener("keydown", (e) => {
    if (!e.target.matches(".card>a")) return;
    const links = [...result.querySelectorAll(".card>a")];
    const i = links.indexOf(e.target);
    if (e.key === "Escape") {
      e.preventDefault();
      input.focus();
    }
    if (["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"].includes(e.key)) {
      e.preventDefault();
      const j = i + (["ArrowDown", "ArrowRight"].includes(e.key) ? 1 : -1);
      (links[j] || input).focus();
    }
  });
  update();
  input.focus({ preventScroll: true });
}
function browse(page) {
  main.replaceChildren();
  const n = (path, title, id) =>
    link(
      path,
      [icon(id), path !== "/" && title],
      path === "/" + page ? "active" : "",
      { "aria-label": title },
    );
  nav.replaceChildren(
    el("div", {}, n("/movies", "Movies", "film"), n("/tv", "TV", "tv")),
    n("/", "Home", "house"),
    el(
      "div",
      {},
      n("/search", "Search", "search"),
      n("/list", "List", "bookmark"),
    ),
  );
  if (!data.length && ["", "search", "discover", "tv"].includes(page))
    main.append(
      el(
        "div",
        { class: "controls", role: "alert" },
        "Some titles could not load.",
        button("Retry", () => location.reload()),
      ),
    );
  const unique = [...new Map(all.map((m) => [m.id, m])).values()];
  const movies = unique.filter((m) => m.type === "movie" && !full(m)),
    tv = unique.filter((m) => m.type === "series"),
    available = unique.filter(
      (m) => full(m) && !m.episode && m.type !== "Short",
    );
  if (["movies", "shorts", "discover"].includes(page)) {
    main.append(
      el(
        "div",
        { class: "filmTabs" },
        ["movies", "shorts", "discover"].map((x, i) =>
          link("/" + x, ["Full movies", "Shorts", "Discover"][i], "", {
            "aria-current": page === x ? "page" : null,
          }),
        ),
      ),
    );
    main.append(
      page === "movies"
        ? row("Full movies", available, true)
        : page === "shorts"
          ? row("Short films", films, true)
          : row("Discover", movies, true),
    );
    return;
  }
  if (page === "settings") return main.append(preferences());
  if (page === "studio") return main.append(studio());
  if (page === "search") return search();
  if (page === "list") {
    const local = additions.filter((m) => m.id.startsWith("local-"));
    if (local.length) main.append(row("On this device", local, true));
    return main.append(
      row("My library", stored("cineverse").map(byId).filter(Boolean), true),
    );
  }
  if (page === "tv") {
    main.append(row("Superman · Selected episodes", serial));
    for (const id of new Set(
      [...licensed(), ...additions].map((m) => m.seriesId).filter(Boolean),
    )) {
      const eps = all.filter((m) => m.seriesId === id);
      main.append(row(eps[0].seriesName, eps));
    }
    return main.append(row("TV guides & trailers", tv, true));
  }
  if (page === "trending")
    return main.append(
      row(
        "Trending",
        trendingItems.length
          ? trendingItems
          : movies.flatMap((m, i) => [m, tv[i]]).filter(Boolean),
        true,
      ),
    );
  const recent = stored("cv5:recent").map(byId).filter(Boolean);
  const top = (items) => items.slice().sort((a, b) => rating(b) - rating(a));
  function add(name, list) {
    if (list.length) main.append(row(name, list));
  }
  main.append(
    el(
      "div",
      { class: "quick" },
      link("/movies", "Full movies"),
      link("/trending", "Trending"),
      link("/studio", "+ Studio"),
      link("/list", "My library"),
    ),
    spotlight(),
  );
  add("Continue Watching", continuing(unique));
  add("Hindi full movies · YouTube", hindiFilms);
  add(
    "Full movies",
    available.filter((m) => !embedded(m)),
  );
  add("Superman · Selected episodes", serial);
  add("Recently viewed", recent);
  add(
    "For you",
    unique.filter(
      (m) =>
        !recent.includes(m) &&
        m.genre?.some((g) =>
          recent.slice(0, 4).some((r) => r.genre?.includes(g)),
        ),
    ),
  );
  add("Free short films", films);
  for (const c of new Set(collections.map((m) => m.collection)))
    add(
      c,
      collections.filter((m) => m.collection === c),
    );
  add("Trending on TMDB", trendingItems);
  add("Popular movies", movies);
  add("Top rated movies", top(movies));
  add("Popular TV shows", tv);
  add("Top rated TV shows", top(tv));
  for (const g of [
    "Action",
    "Comedy",
    "Animation",
    "Adventure",
    "Drama",
    "Fantasy",
    "Sci-Fi",
    "Documentary",
  ])
    add(
      g,
      unique.filter((m) => m.genre?.includes(g)),
    );
}
const metaCache = new Map();
const detailsCache = new Map();
async function tmdbDetails(route) {
  const query = new URLSearchParams({
    type: route.type,
    id: route.id,
  }).toString();
  if (!detailsCache.has(query))
    detailsCache.set(
      query,
      json("/api/metadata?" + query)
        .then((r) => r.meta)
        .catch(() => null),
    );
  return detailsCache.get(query);
}
function metadata(route) {
  const key = route.type + "/" + route.id;
  if (!metaCache.has(key))
    metaCache.set(
      key,
      json(api + "meta/" + key + ".json")
        .then(({ meta }) => {
          if (
            meta?.id !== route.id ||
            !meta.name ||
            meta.genre?.includes("Adult")
          )
            throw Error();
          return { ...meta, type: route.type };
        })
        .catch((err) => {
          metaCache.delete(key);
          throw err;
        }),
    );
  return metaCache.get(key);
}
async function watch(path, route, state, signal) {
  const close = () => (state.from ? history.back() : routes.replace("/"));
  const article = el("article", {
    role: "dialog",
    "aria-label": "Title details",
    "aria-modal": true,
  });
  const shade = el(
    "div",
    {
      class: "shade",
      onclick: (e) => {
        if (e.target === shade) close();
      },
    },
    article,
  );
  root.append(shade);
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && !document.fullscreenElement) {
        const exit = article.querySelector(".wide .cinemaBar button");
        if (exit) exit.click();
        else close();
      }
    },
    { signal },
  );
  const dismiss = button(icon("x"), close, "", { "aria-label": "Close" });
  article.append(
    dismiss,
    el("div", { class: "cvSkeleton", role: "status" }, "Loading title…"),
  );
  try {
    const initial = boot?.m && pathFor(boot.m, boot.ep) === path ? boot : null;
    let m = all.find((x) => pathFor(x) === path) || initial?.m;
    const tv = route.type === "series",
      imdb = /^tt\d+$/.test(route.id);
    if (!m && tv) m = all.find((x) => x.id === route.id && x.type === "series");
    if (tmdbEnabled && imdb && !m?.sources?.length) {
      const remote =
        initial?.m.source === "tmdb" ? initial.m : await tmdbDetails(route);
      if (remote) m = { ...m, ...remote };
    }
    if (!m && imdb) m = await metadata(route);
    if (!m) throw Error();
    if (signal.aborted) return;
    if (!byId(m.id)) all.push(m);
    let ep = initial?.ep || (route.episode && !m.episode ? route : null);
    const controls = el("div", { class: "controls" }),
      guide = el("div"),
      screen = el("div"),
      actions = el("div", { class: "controls" });
    const title = el("h1", { class: "cvTitle" }),
      description = el("p");
    function label() {
      pageMeta(m, ep);
      title.textContent = seo(m, ep).label;
      description.textContent =
        ep?.overview || ep?.description || m.description || "";
    }
    label();
    remember("cv5:recent", m.id);
    const group = m.seriesId
      ? all
          .filter((x) => x.seriesId === m.seriesId)
          .sort((a, b) => a.season - b.season || a.episode - b.episode)
      : [];
    const idx = group.indexOf(m);
    const jump = (x) => routes.go(pathFor(x), { play: true });
    if (group.length) {
      localStorage["season:" + m.seriesId] = m.season;
      const same = group.filter((x) => x.season === m.season);
      controls.append(
        menu(
          "Season",
          [...new Set(group.map((x) => x.season))],
          m.season,
          (x) => jump(group.find((v) => v.season === +x)),
        ),
        menu(
          "Episode",
          [...same.keys()],
          same.indexOf(m),
          (x) => jump(same[x]),
          same.map((x) => "E" + x.episode + " · " + x.name),
        ),
      );
      if (idx > 0)
        controls.append(button("Previous", () => jump(group[idx - 1])));
      if (group[idx + 1])
        controls.append(button("Next", () => jump(group[idx + 1])));
    }
    let playing, remote;
    const bar = el("div");
    function start(preview = false) {
      playing?.abort();
      if (!preview) remote?.stop();
      playing = new AbortController();
      player(
        screen,
        m,
        ep,
        playing.signal,
        group[idx + 1] ? () => jump(group[idx + 1]) : null,
        preview,
      );
      article.scrollTop = 0;
    }
    signal.addEventListener("abort", () => playing?.abort(), { once: true });
    const canPlay = full(m) || (imdb && (!tv || ep));
    if (imdb && (!tv || ep))
      remote = watchServers({
        m,
        id: route.id,
        ep,
        bar,
        screen,
        signal,
        stopNative: () => playing?.abort(),
        playTrailer: trailer(m) ? () => start(true) : null,
      });
    const play = () =>
      (full(m) && !state.resumeServer) || !remote ? start() : remote.play();
    if (canPlay) actions.append(button("▶ Play", play, "btn"));
    if (!remote && trailer(m))
      actions.append(button("Trailer", () => start(true), "btn"));
    const done = "done:" + m.id;
    const toggle = button(
      localStorage[done] ? "Watched ✓" : "Mark watched",
      () => {
        if (localStorage[done]) localStorage.removeItem(done);
        else localStorage[done] = "yes";
        toggle.textContent = localStorage[done] ? "Watched ✓" : "Mark watched";
      },
    );
    actions.append(toggle);
    if (!m.id.startsWith("local-"))
      actions.append(
        button("Share", async (e) => {
          const b = e.currentTarget;
          try {
            if (navigator.share)
              await navigator.share({ title: m.name, url: location.href });
            else {
              await navigator.clipboard.writeText(location.href);
              b.textContent = "Copied";
            }
          } catch {}
        }),
      );
    const source =
      m.origin ||
      "https://www.justwatch.com/in/search?q=" + encodeURIComponent(m.name);
    article.replaceChildren(
      el("div", { class: "line" }, bookmark(m), dismiss),
      controls,
      bar,
      screen,
      m.backdrop &&
        el("img", { class: "cvBackdrop", alt: "", src: m.backdrop }),
      el("img", {
        class: "cover",
        src: m.poster && m.poster !== "./logo.svg" ? m.poster : "/logo.svg",
        alt: "",
      }),
      title,
      el(
        "span",
        {},
        [
          m.runtime,
          m.tmdbRating
            ? "★ " + m.tmdbRating + " TMDB"
            : m.imdbRating && "★ " + m.imdbRating,
        ]
          .filter(Boolean)
          .join(" · "),
      ),
      el(
        "div",
        { class: "cvGenres" },
        (m.genre || []).map((g) =>
          link("/search?q=" + encodeURIComponent(g), g),
        ),
      ),
      description,
      el("p", {}, m.cast?.join(", ") || ""),
      el("p", {}, m.awards || ""),
      actions,
      guide,
      (m.origin || imdb) &&
        link(
          source,
          m.origin ? "Internet Archive ↗" : "Where to watch in India ↗",
          "",
          { target: "_blank", rel: "noopener" },
        ),
    );
    const more = related(m, all);
    if (more.length) article.append(row("More like this", more));
    if ((state.play || embedded(m)) && canPlay) play();
    if (tv) {
      for (const item of all.filter((item) => item.seriesId === m.id))
        actions.append(
          button("Play S" + item.season + " E" + item.episode, () =>
            jump(item),
          ),
        );
    }
    if (tv && imdb) {
      guide.textContent = "Loading episode guide…";
      try {
        const meta = await metadata(route);
        if (signal.aborted) return;
        const episodes = (meta.videos || [])
          .filter((e) => e.season > 0 && e.episode > 0)
          .sort((a, b) => a.season - b.season || a.episode - b.episode);
        if (!episodes.length) throw Error();
        const seasons = [...new Set(episodes.map((x) => x.season))];
        let season = route.season || +localStorage["season:" + m.id];
        if (!seasons.includes(season)) season = seasons[0];
        const list = el("div", { class: "controls" });
        function select(n) {
          localStorage["season:" + m.id] = n;
          list.replaceChildren(
            ...episodes
              .filter((e) => e.season === +n)
              .map((e) =>
                link(
                  pathFor(m, e),
                  "E" + e.episode + " · " + (e.title || e.name || "Episode"),
                  "btn",
                  {
                    "aria-current":
                      route.season === e.season && route.episode === e.episode
                        ? "page"
                        : null,
                  },
                ),
              ),
          );
        }
        guide.replaceChildren(
          menu(
            "Season",
            seasons,
            season,
            select,
            seasons.map((n) => "Season " + n),
          ),
          list,
        );
        select(season);
        if (route.episode) {
          const match = episodes.find(
            (e) => e.season === route.season && e.episode === route.episode,
          );
          if (match) {
            ep = match;
            label();
          }
        }
      } catch {
        guide.textContent = "Episode guide unavailable.";
      }
    }
  } catch {
    if (!signal.aborted)
      article.replaceChildren(
        dismiss,
        el("p", {}, "Title unavailable. Check the link or try again."),
        link("/search", "Search CineVerse"),
      );
  }
}
function render(url, state, signal) {
  const path = url.pathname.replace(/\/+$/, ""),
    route = readPath(path);
  const page = route
    ? new URL(state.from || "/", location.origin).pathname.slice(1)
    : path.slice(1);
  root.replaceChildren(header, main, footer, nav);
  if (!route || !main.childElementCount) browse(page);
  if (route) {
    if (!boot?.m || pathFor(boot.m, boot.ep) !== path) pageMeta(null);
    watch(path, route, state, signal);
  } else {
    pageMeta(null);
    scrollTo(0, 0);
  }
  if (url.hash) document.getElementById(url.hash.slice(1))?.scrollIntoView();
}
const routes = router(render, all);
if (
  /^\/(studio|list|movie\/(local|pub)-)/.test(location.pathname) ||
  /^#(library|list|studio|title\/(local|pub)-)/.test(location.hash)
)
  await studioReady;
function mergeStudio() {
  for (const m of additions) if (!byId(m.id)) all.push(m);
}
mergeStudio();
routes.start();
studioReady.then(() => {
  mergeStudio();
  if (
    additions.length &&
    !readPath(location.pathname) &&
    !location.pathname.startsWith("/search")
  )
    browse(location.pathname.slice(1));
});
async function catalog() {
  if (tmdbEnabled) {
    const result = await json("/api/metadata?type=trending").catch(() => null);
    if (result?.metas?.length) {
      trendingItems = result.metas.map((m) => {
        const existing = all.find((v) => v.id === m.id || v.imdb === m.id);
        if (existing && full(existing)) return existing;
        if (existing) return Object.assign(existing, m);
        all.push(m);
        return m;
      });
      if (location.pathname === "/" || location.pathname === "/trending")
        browse(location.pathname.slice(1));
      return [];
    }
  }
  return Promise.all(
    ["movie", "series"].map((t) => json(api + "catalog/" + t + "/top.json")),
  );
}
catalog()
  .then((results) => {
    for (const m of results.flatMap((x) => x.metas))
      if (
        m.imdbRating &&
        m.poster?.startsWith("https://images.metahub.space/") &&
        !m.genre?.includes("Adult") &&
        !byId(m.id)
      )
        all.push(m);
  })
  .catch(() => {});
