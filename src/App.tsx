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
import { films, streams } from "./films";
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
    "Bookmarks and short film progress are stored in your browser. Catalog and poster requests go to Cinemeta and MetaHub. Video playback uses YouTube or Google storage. These services receive connection information such as your IP address.",
  "Terms of Use":
    "Use this guide for personal discovery. Playback depends on the availability and terms of the original provider.",
  "Content & Copyright":
    "Catalog data from Cinemeta, posters from MetaHub. Artwork and trailers belong to their rights holders. Short films by Blender Studio. Contact us about corrections or rights concerns.",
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
        <p>Browse movies and shows, or settle in for a free short film.</p>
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
function Player({ m, id }) {
  const [native, set] = state(!!streams[id]);
  return (
    <>
      {native ? (
        <video
          controls
          autoPlay
          playsInline
          onLoadedMetadata={(e) => {
            const v = e.currentTarget,
              t = Number(localStorage["resume:" + id]);
            if (t > 4 && t < v.duration - 5) v.currentTime = t;
          }}
          onTimeUpdate={(e) => {
            if (e.currentTarget.currentTime > 1)
              localStorage["resume:" + id] = Math.floor(
                e.currentTarget.currentTime,
              );
          }}
          onError={() => set(false)}
          src={
            "https://storage.googleapis.com/gtv-videos-bucket/sample/" +
            streams[id] +
            ".mp4"
          }
        />
      ) : (
        <iframe
          title={m.name}
          allow="autoplay; fullscreen; picture-in-picture"
          src={"https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1"}
        />
      )}
      {streams[id] && (
        <button onClick={() => set(!native)}>
          {native ? "Switch to YouTube" : "Built-in player"}
        </button>
      )}{" "}
      <a
        href={"https://www.youtube.com/watch?v=" + id}
        target="_blank"
        rel="noopener"
      >
        Open on YouTube ↗
      </a>
    </>
  );
}
export default function App() {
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
      scrollTo(0, 0);
    };
    window.onhashchange = change;
    window.onkeydown = (e) => {
      if (e.key === "Escape") close();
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
  const all = [...shorts, ...catalog],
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
    return (
      <section key={title}>
        <h2>
          <u>{title}</u>
        </h2>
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
  const id =
    item?.type === "Short"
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
        <Landing />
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
            row("Free short films", shorts, true)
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
            row("Movies", movies, true)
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
              {row("Popular movies", movies)}
              {row("Top rated movies", top(movies))}
              {row("Watch free · Blender Studio", shorts)}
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
                    <AwardBadge movie={item} omdbAwards={item.awards} />
                    <p>{item.description || "A Blender Studio short film."}</p>
                    <p>{item.cast?.slice(0, 5).join(", ")}</p>
                    <div className="line">
                      {id ? (
                        <button className="btn" onClick={() => start(true)}>
                          <Play />
                          {item.type === "Short"
                            ? "Watch film"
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
