import React, { useState as state, useEffect } from "react";
import {
  Search,
  Bookmark,
  Settings,
  House,
  Flame,
  Film,
  Tv,
  ArrowRight,
  ArrowUp,
  X,
  Smartphone,
  ShieldCheck,
  Rocket,
  Zap,
  Star,
  Play,
  Shuffle,
} from "lucide-react";
import { films, streams, alternatives } from "./films";
import { AwardBadge } from "./components/MovieBadges";
import data from "../catalog.json";
const shorts = films.map(([name, id, g, year]) => ({
  name,
  id,
  genre: [g],
  year,
  type: "Short",
  poster: "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg",
}));
const brand = (
  <a className="brand" href="#">
    <img width="38" src="logo.svg?v=2" />
    Cine<i>Verse</i>
  </a>
);
const open = (
  <a className="btn" href="#home">
    Open CineVerse <ArrowRight />
  </a>
);
const info = {
  About:
    "CineVerse is a guide to films and TV shows. Explore the catalog, play trailers or watch a free Blender Studio short.",
  "Privacy Policy":
    "Bookmarks, quality preferences and built-in player progress are stored in your browser. Catalog and poster requests go to Cinemeta and MetaHub. Video playback uses YouTube, W3C or Internet Archive. These services receive connection information such as your IP address.",
  "Terms of Use":
    "Use this guide for personal discovery. Playback depends on the availability and terms of the original provider.",
  "Content & Copyright":
    "Catalog data from Cinemeta, posters from MetaHub. Artwork and trailers belong to their rights holders. Short films by Blender Studio. Classic films hosted by Internet Archive. Contact us about corrections or rights concerns.",
  Contact: "Send feedback through our GitHub project.",
};
function Landing() {
  return (
    <main className="landing">
      <small>
        <Zap size={15} /> FREE · NO SIGN-UP
      </small>
      <h1>
        Cine<i>Verse</i>
      </h1>
      <p>
        Your pocket guide to movies and TV shows. Find a trailer, meet the cast
        or save your next watch.
      </p>
      <section className="panel">
        <div className="line">
          <Rocket className="tile" />
          <small>● LIVE</small>
        </div>
        <h2>CineVerse</h2>
        <p>
          Watch classic movies and animated shorts for free, or explore trailers
          and TV episode guides.
        </p>
        {open}
      </section>
      <div className="stats">
        {[
          ["Free", "Always free to browse"],
          ["0", "Accounts needed"],
          ["1-tap", "Save to your list"],
          ["Any", "Phone, tablet or desktop"],
        ].map(([x, y]) => (
          <section key={x}>
            <b>{x}</b>
            {y}
          </section>
        ))}
      </div>
      <small>● HOW IT WORKS</small>
      <h2>Three easy steps</h2>
      <div className="cards">
        {["Open CineVerse", "Choose a title", "Play or save"].map((x, i) => (
          <article key={x}>
            <b>{i + 1}</b>
            <h3>{x}</h3>
            {
              [
                "Start without signing in.",
                "Explore a row or search by name.",
                "Watch a trailer or bookmark for later.",
              ][i]
            }
          </article>
        ))}
      </div>
      <h2>Small app, big list</h2>
      <div className="cards features">
        {[
          [Flame, "Trending", "Explore popular titles in the current catalog."],
          [
            Search,
            "Live search",
            "Find matches by title, genre or cast as you type.",
          ],
          [
            Smartphone,
            "Installable",
            "Use Add to Home Screen in your browser menu.",
          ],
          [ShieldCheck, "Your library", "Bookmarks stay on this device."],
        ].map(([Icon, x, y]) => (
          <article key={x}>
            <Icon className="tile" />
            <h3>{x}</h3>
            {y}
          </article>
        ))}
      </div>
      <section className="panel end">
        <h2>
          Ready to find
          <br />
          your <i>next watch?</i>
        </h2>
        {open}
      </section>
    </main>
  );
}
const classics = [
  [
    "The General",
    "TheGeneral1926",
    "tt0017925",
    1926,
    "Action",
    "79 min",
    "A railway engineer chases a stolen locomotive across enemy lines.",
    ["Buster Keaton", "Marion Mack"],
  ],
  [
    "His Girl Friday",
    "his_girl_friday",
    "tt0032599",
    1940,
    "Comedy",
    "92 min",
    "A newspaper editor has one last scoop for his star reporter before she leaves journalism.",
    ["Cary Grant", "Rosalind Russell"],
  ],
  [
    "The Lost World",
    "TheLostWorld1925",
    "tt0016039",
    1925,
    "Adventure",
    "92 min",
    "An expedition reaches a plateau where prehistoric creatures still roam.",
    ["Wallace Beery", "Bessie Love"],
  ],
].map(([name, id, imdb, year, g, runtime, description, cast]) => ({
  name,
  id,
  year,
  genre: [g],
  runtime,
  description,
  cast,
  type: "Classic",
  poster: "https://images.metahub.space/poster/small/" + imdb + "/img",
}));
const free = [classics[1], classics[2], classics[0], ...shorts];
const full = (m) => m?.type === "Short" || m?.type === "Classic";
const time = (t) =>
  Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
function Episodes({ id }) {
  const [episodes, set] = state(null),
    [season, choose] = state(0);
  useEffect(() => {
    const ac = new AbortController();
    fetch("https://v3-cinemeta.strem.io/meta/series/" + id + ".json", {
      signal: ac.signal,
    })
      .then((r) => r.json())
      .then((j) => {
        const a = (j.meta.videos || [])
          .filter((v) => v.season > 0 && v.episode > 0)
          .sort((a, b) => a.season - b.season || a.episode - b.episode);
        set(a);
        choose(a[0]?.season);
      })
      .catch(() => set([]));
    return () => ac.abort();
  }, [id]);
  if (!episodes?.length)
    return (
      <p>{episodes ? "Episode guide unavailable" : "Loading episodes…"}</p>
    );
  return (
    <details>
      <summary>Episode guide · {episodes.length} episodes</summary>
      <select
        aria-label="Season"
        value={season}
        onChange={(e) => choose(Number(e.target.value))}
      >
        {[...new Set(episodes.map((v) => v.season))].map((n) => (
          <option key={n} value={n}>
            Season {n}
          </option>
        ))}
      </select>
      {episodes
        .filter((v) => v.season === season)
        .map((v) => (
          <details key={v.episode}>
            <summary>
              {v.episode}. {v.name || v.title || "Episode " + v.episode}
            </summary>
            {v.overview ||
              v.description ||
              v.released?.slice(0, 10) ||
              "No summary available."}
          </details>
        ))}
    </details>
  );
}
function Player({ m, id }) {
  const [native, set] = state(!!streams[id]),
    [error, fail] = state(false);
  const ref = React.useRef(null);
  const archive = m.type === "Classic";
  const box = React.useRef(null);
  const [expanded, expand] = state(false);
  const [source, select] = state(() =>
    localStorage["quality:" + id] === "1" && alternatives[id] ? 1 : 0,
  );
  const attempted = React.useRef(new Set());
  function switchTo(n, manual = true) {
    if (manual) attempted.current.clear();
    fail(false);
    select(n);
    if (manual) localStorage["quality:" + id] = String(n);
  }
  function recover() {
    attempted.current.add(source);
    if (alternatives[id] && !attempted.current.has(1 - source))
      switchTo(1 - source, false);
    else if (archive) fail(true);
    else set(false);
  }
  useEffect(() => {
    const sync = () => expand(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  async function fullscreen() {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (expanded) return expand(false);
    try {
      if (box.current.requestFullscreen) await box.current.requestFullscreen();
      else if (native && ref.current?.webkitEnterFullscreen)
        ref.current.webkitEnterFullscreen();
      else expand(true);
    } catch {
      expand(true);
    }
  }
  return (
    <div ref={box} className={"screen" + (expanded ? " wide" : "")}>
      <div className="cinemaBar">
        {alternatives[id] ? (
          <select
            aria-label="Stream quality"
            value={source}
            onChange={(e) => switchTo(Number(e.target.value))}
          >
            <option value="0">
              {id === "TheGeneral1926" ? "Data saver" : "Standard"}
            </option>
            <option value="1">
              {id === "TheGeneral1926" ? "Higher quality" : "Data saver"}
            </option>
          </select>
        ) : (
          <span>{native ? "Built-in player" : "YouTube"}</span>
        )}
        <button onClick={fullscreen}>
          {expanded ? "↙ Exit fullscreen" : "⛶ Fullscreen"}
        </button>
      </div>
      {native ? (
        <>
          <video
            ref={ref}
            controls
            autoPlay
            playsInline
            onLoadedMetadata={(e) => {
              const v = e.currentTarget,
                t = Number(localStorage["resume:" + id]);
              if (t > 4 && t < v.duration - 5) v.currentTime = t;
            }}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (v.currentTime > 1 && v.duration) {
                localStorage["resume:" + id] =
                  v.duration - v.currentTime < 5
                    ? 0
                    : Math.floor(v.currentTime);
                localStorage["seen:" + id] = Date.now();
              }
            }}
            onError={recover}
            src={source ? alternatives[id] : streams[id]}
          />
          {error ? (
            <p>Video unavailable here. Try the Internet Archive link below.</p>
          ) : (
            <div className="controls">
              <button onClick={() => (ref.current.currentTime -= 10)}>
                −10s
              </button>
              <button onClick={() => (ref.current.currentTime += 10)}>
                +10s
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem("resume:" + id);
                  ref.current.currentTime = 0;
                }}
              >
                Restart
              </button>
              <select
                aria-label="Playback speed"
                defaultValue="1"
                onChange={(e) =>
                  (ref.current.playbackRate = Number(e.target.value))
                }
              >
                {[0.75, 1, 1.25, 1.5, 2].map((v) => (
                  <option value={v} key={v}>
                    {v}×
                  </option>
                ))}
              </select>
            </div>
          )}
        </>
      ) : (
        <iframe
          allowFullScreen
          title={m.name}
          allow="autoplay; fullscreen; picture-in-picture"
          src={"https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1"}
        />
      )}
      {!archive && streams[id] && (
        <button onClick={() => set(!native)}>
          {native ? "Switch to YouTube" : "Built-in player"}
        </button>
      )}{" "}
      <a
        href={
          archive
            ? "https://archive.org/details/" + id
            : "https://www.youtube.com/watch?v=" + id
        }
        target="_blank"
        rel="noopener"
      >
        Open on {archive ? "Internet Archive" : "YouTube"} ↗
      </a>
    </div>
  );
}
export default function App() {
  const [genre, pick] = state(""),
    [only, limit] = state(false);
  const route = () => location.hash.slice(1);
  const [page, go] = state(route),
    [catalog, update] = state(data),
    [q, query] = state(""),
    [item, show] = state(null),
    [play, start] = state(false),
    [saved, save] = state(() => {
      try {
        return JSON.parse(localStorage.cineverse || "[]");
      } catch {
        return [];
      }
    });
  function close() {
    show(null);
    start(false);
  }
  useEffect(() => {
    const change = () => {
      close();
      go(route());
      query("");
      pick("");
      limit(false);
      scrollTo(0, 0);
    };
    window.onhashchange = change;
    window.onkeydown = (e) => {
      if (e.key === "Escape" && !document.fullscreenElement) {
        const exit = document.querySelector(".wide .cinemaBar button");
        if (exit) exit.click();
        else close();
      }
    };
    Promise.all(
      ["movie", "series"].map((t) =>
        fetch("https://v3-cinemeta.strem.io/catalog/" + t + "/top.json")
          .then((r) => r.json())
          .then((j) =>
            j.metas.filter(
              (m) =>
                m.imdbRating &&
                m.poster?.startsWith("https://images.metahub.space/") &&
                !m.genre?.includes("Adult"),
            ),
          ),
      ),
    )
      .then((a) => {
        if (a.every((x) => x.length > 10)) update(a.flat());
      })
      .catch(() => {});
  }, []);
  const resume = free
    .filter((m) => Number(localStorage["resume:" + m.id]) > 4)
    .sort(
      (a, b) =>
        Number(localStorage["seen:" + b.id] || 0) -
        Number(localStorage["seen:" + a.id] || 0),
    );
  const all = [...free, ...catalog],
    movies = catalog.filter((m) => m.type === "movie"),
    tv = catalog.filter((m) => m.type === "series"),
    top = (a) => [...a].sort((a, b) => b.imdbRating - a.imdbRating);
  function mark(m) {
    let next = saved.includes(m.id)
      ? saved.filter((x) => x !== m.id)
      : [...saved, m.id];
    save(next);
    localStorage.cineverse = JSON.stringify(next);
  }
  const bookmark = (m) => (
    <button
      className="save"
      aria-label={"Save " + m.name}
      aria-pressed={saved.includes(m.id)}
      onClick={() => mark(m)}
    >
      <Bookmark
        size={18}
        fill={saved.includes(m.id) ? "currentColor" : "none"}
      />
    </button>
  );
  function row(title, arr, grid = false) {
    if (grid)
      arr = arr.filter(
        (m) => (!genre || m.genre?.includes(genre)) && (!only || full(m)),
      );
    return (
      <section key={title}>
        <h2>
          <u>{title}</u>
        </h2>
        {grid && (
          <div className="controls">
            <select
              aria-label="Genre"
              value={genre}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">All genres</option>
              {[...new Set(all.flatMap((m) => m.genre || []))]
                .sort()
                .map((g) => (
                  <option key={g}>{g}</option>
                ))}
            </select>
            {["search", "movies", "library"].includes(page) && (
              <label>
                <input
                  type="checkbox"
                  checked={only}
                  onChange={(e) => limit(e.target.checked)}
                />{" "}
                Full films only
              </label>
            )}
          </div>
        )}
        <div className={grid ? "grid" : "row"}>
          {arr.slice(0, grid ? 300 : 16).map((m) => (
            <div className="card" key={m.id}>
              <button onClick={() => show(m)}>
                <img
                  loading="lazy"
                  alt=""
                  src={m.poster}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "logo.svg?v=2";
                  }}
                />
                <strong>{m.name}</strong>
                <b className={full(m) ? "available" : "kind"}>
                  {full(m)
                    ? Number(localStorage["resume:" + m.id]) > 4
                      ? "Resume " + time(localStorage["resume:" + m.id])
                      : "▶ Full film"
                    : m.trailers?.length
                      ? "Trailer"
                      : "Details"}
                </b>
                {m.year} ·{" "}
                {m.type === "series"
                  ? "TV"
                  : m.type === "Short"
                    ? "Short"
                    : "Movie"}
                <label>
                  <Star size={14} fill="currentColor" />
                  {m.imdbRating || "Free"}
                </label>
              </button>
              {bookmark(m)}
            </div>
          ))}
        </div>
        {!arr.length && (
          <p>
            {page === "library"
              ? "Tap a bookmark to save a title."
              : "No matches. Try a different search."}
          </p>
        )}
      </section>
    );
  }
  const id = full(item)
    ? item.id
    : item?.trailers?.find((t) => /^[\w-]{11}$/.test(t.source))?.source;
  const nav = (x, Icon, title) => (
    <a href={"#" + x} aria-label={title} className={page === x ? "active" : ""}>
      <Icon />
      {x !== "home" && title}
    </a>
  );
  return (
    <>
      <header>
        {brand}
        {!page ? (
          <a className="go" href="#home">
            Open App <ArrowRight />
          </a>
        ) : (
          <>
            <a aria-label="Find" href="#search">
              <Search />
            </a>
            <a aria-label="Library" href="#library">
              <Bookmark />
            </a>
            <button aria-label="Settings" onClick={() => show("Settings")}>
              <Settings />
            </button>
          </>
        )}
      </header>
      {!page ? (
        <>
          <div className="quick entry">
            <a href="#free">
              <Play size={16} /> Watch full films free
            </a>
          </div>
          <Landing />
        </>
      ) : (
        <main>
          {page === "home" && (
            <div className="quick">
              <a href="#free">
                <Play size={15} /> Watch free
              </a>
              <a href="#library">
                <Bookmark size={15} /> My library
              </a>
            </div>
          )}
          {page === "free" ? (
            row("Watch free · Full films", free, true)
          ) : page === "search" ? (
            <>
              <input
                autoFocus
                placeholder="Search titles, genres or cast"
                value={q}
                onChange={(e) => query(e.target.value)}
              />
              {row(
                "Search",
                all.filter((m) =>
                  [m.name, m.genre, m.cast]
                    .join(" ")
                    .toLowerCase()
                    .includes(q.trim().toLowerCase()),
                ),
                true,
              )}
            </>
          ) : page === "library" ? (
            row(
              "My library",
              all.filter((m) => saved.includes(m.id)),
              true,
            )
          ) : page === "movies" ? (
            row("Movies", [...free, ...movies], true)
          ) : page === "tv" ? (
            row("TV shows", tv, true)
          ) : page === "trending" ? (
            row(
              "Trending",
              movies.flatMap((m, i) => [m, tv[i]]).filter(Boolean),
              true,
            )
          ) : (
            <>
              {resume.length > 0 && row("Continue watching", resume)}
              {row("Full movies · Classics", free.slice(0, 3))}
              {row("Free short films", shorts)}
              {row("Popular movies", movies)}
              {row("Top rated movies", top(movies))}

              {row("Popular TV shows", tv)}
              {row("Top rated TV shows", top(tv))}
            </>
          )}
        </main>
      )}
      <footer>
        {brand}
        <div>
          {Object.keys(info).map((x) => (
            <button key={x} onClick={() => show(x)}>
              {x}
            </button>
          ))}
          {page && (
            <button
              onClick={() => show(all[Math.floor(Math.random() * all.length)])}
            >
              <Shuffle size={16} /> Surprise me
            </button>
          )}
        </div>
        © 2026 CineVerse · Catalog by Cinemeta
        <button aria-label="Back to top" onClick={() => scrollTo(0, 0)}>
          <ArrowUp />
        </button>
      </footer>
      {page && (
        <nav>
          <div>
            {nav("movies", Film, "Movies")}
            {nav("tv", Tv, "TV")}
          </div>
          {nav("home", House, "Home")}
          <div>
            {nav("search", Search, "Search")}
            {nav("trending", Flame, "Trending")}
          </div>
        </nav>
      )}
      {item && (
        <div className="shade" onClick={close}>
          <article
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="line">
              <h2>{item.name || item}</h2>
              <button aria-label="Close" onClick={close}>
                <X />
              </button>
            </div>
            {typeof item === "string" ? (
              <>
                {info[item]}
                {item === "Contact" && (
                  <a href="https://github.com/yashrajmohitraj-lgtm/9to5/issues">
                    {" "}
                    GitHub issues ↗
                  </a>
                )}
                {item === "Settings" && (
                  <>
                    <p>
                      Bookmarks and progress are saved on this device. To
                      install, choose Add to Home Screen in your browser.
                    </p>
                    <a className="btn" href="#library">
                      My library
                    </a>
                  </>
                )}
              </>
            ) : (
              <>
                {play ? (
                  <Player id={id} m={item} />
                ) : (
                  <>
                    <img className="cover" src={item.poster} alt="" />
                    <p>
                      {item.year} · {item.genre?.join(" · ")} {item.runtime}
                    </p>
                    {item.type === "series" && <Episodes id={item.id} />}
                    {!full(item) && (
                      <p>
                        Full title unavailable here.{" "}
                        <a href="#free">
                          <u>Browse free films</u>
                        </a>
                      </p>
                    )}
                    <AwardBadge movie={item} omdbAwards={item.awards} />
                    <p>
                      {item.description ||
                        (item.type === "Short"
                          ? "A Blender Studio short film."
                          : "")}
                    </p>
                    <p>{item.cast?.slice(0, 5).join(", ")}</p>
                    <div className="line">
                      {id ? (
                        <button className="btn" onClick={() => start(true)}>
                          <Play />
                          {full(item)
                            ? Number(localStorage["resume:" + id]) > 4
                              ? "Resume " + time(localStorage["resume:" + id])
                              : "Watch film"
                            : "Watch trailer"}
                        </button>
                      ) : (
                        <span>Trailer unavailable</span>
                      )}
                      {bookmark(item)}
                    </div>
                  </>
                )}
              </>
            )}
          </article>
        </div>
      )}
    </>
  );
}
