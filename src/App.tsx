import { sections, pathFor, readPath, pageMeta } from "./routes";
import { Hybrid, hasCatalogId } from "./Hybrid";
import { embedded, hindiFilms } from "./youtube";
import { Studio, loadStudio, additions } from "./studio";
import { sequence } from "./extra";
import {
  variants,
  SourceMenu,
  PlaylistMenu,
  isHls,
  attachPlaylist,
  episodes as licensed,
} from "./streams";
import collections from "./collections.json";
import { Spotlight } from "./extra";
import { serial, EpisodeNav, Preferences, Actions, remember } from "./extra";
document.documentElement.dataset.theme = localStorage["cv5:theme"] || "light";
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
import { films as shorts } from "./films";
import { features as classics } from "./features";
import streams from "./streams.json";
import { AwardBadge } from "./components/MovieBadges";
import data from "../catalog.json";
const boot = JSON.parse(
  document.getElementById("cv-title")?.textContent || "null",
);
function legacy() {
  const name = location.hash.slice(1);
  if (sections.includes(name))
    history.replaceState(null, "", name === "free" ? "/movies" : "/" + name);
}
legacy();
const brand = (
  <a className="brand" href="/">
    <img width="38" src="logo.svg?v=2" />
    Cine<i>Verse</i>
  </a>
);
const open = (
  <a className="btn" href="/home">
    Open CineVerse <ArrowRight />
  </a>
);
const info = {
  About:
    "Watch full-length classics and shorts on CineVerse. Explore trailers and TV episode guides in the catalog.",
  "Privacy Policy":
    "Bookmarks, quality preferences and built-in player progress are stored in your browser. Catalog and poster requests go to Cinemeta and MetaHub. Playback can use YouTube, W3C, Internet Archive or a selected third-party server. Embedded providers may set cookies or show advertising. These services receive connection information such as your IP address.",
  "Terms of Use":
    "Use this guide for personal discovery. Playback depends on the availability and terms of the original provider.",
  "Content & Copyright":
    "Catalog data from Cinemeta, posters from MetaHub. Artwork and trailers belong to their rights holders. Short films by Blender Studio. Classic films hosted by Internet Archive. External streams are served by third-party providers. CineVerse does not host these videos. Availability and rights vary by title and region. Contact us about corrections or rights concerns.",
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
        Watch full movies for free, explore TV guides and save your next watch
        on this device.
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
                "Play a full movie or save it for later.",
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
const features = [
  ...classics,
  ...hindiFilms,
  ...data.filter(
    (m) =>
      m.type === "movie" &&
      streams.movies[m.id]?.some((f) => f.src?.startsWith("https://")) &&
      !classics.some((c) => c.id === m.id),
  ),
];
const free = [...features, ...shorts, ...serial, ...licensed];
const playable = new Set(free);
const studioReady = loadStudio()
  .then(() => {
    for (const t of additions) {
      playable.add(t);
      free.push(t);
      if (t.episode) licensed.push(t);
      else features.push(t);
    }
    licensed.sort((a, b) => a.season - b.season || a.episode - b.episode);
  })
  .catch(() => {});
const canWatch = (m) => playable.has(m);
const isMovie = (m) => features.includes(m);
const trailerId = (m) =>
  m?.trailers?.find((t) => /^[\w-]{11}$/.test(t.source))?.source;
const playLabel = (m) => {
  const t = Number(localStorage["resume:" + m.id]);
  if (t > 4) return "Resume " + time(t);
  return m.episode
    ? "Play episode " + m.episode
    : m.type === "Short"
      ? "Play short"
      : "Play full movie";
};
const time = (t) =>
  Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
function Episodes({ id, jump, openServers, initial }) {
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
        const selected =
          initial?.season || Number(localStorage["season:" + id]);
        choose(a.some((v) => v.season === selected) ? selected : a[0]?.season);
        const target = a.find(
          (v) => v.season === initial?.season && v.episode === initial?.episode,
        );
        if (target && openServers && !ac.signal.aborted) openServers(target, a);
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
        onChange={(e) =>
          choose(Number((localStorage["season:" + id] = e.target.value)))
        }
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
            {openServers &&
              !licensed.some(
                (e) =>
                  e.seriesId === id &&
                  e.season === season &&
                  e.episode === v.episode,
              ) && (
                <a
                  href={"/tv/" + id + "/" + season + "/" + v.episode}
                  className="btn"
                  onClick={(e) => {
                    e.preventDefault();
                    openServers(v, episodes);
                  }}
                >
                  Play episode {v.episode}
                </a>
              )}
            {licensed
              .filter(
                (e) =>
                  e.seriesId === id &&
                  e.season === season &&
                  e.episode === v.episode,
              )
              .map((e) => (
                <button key={e.id} className="btn" onClick={() => jump(e)}>
                  {playLabel(e)}
                </button>
              ))}
            {v.overview ||
              v.description ||
              v.released?.slice(0, 10) ||
              "No summary available."}
          </details>
        ))}
    </details>
  );
}
function Player({ m, id, jump }) {
  const sources = React.useMemo(() => (canWatch(m) ? variants(m) : []), [m]);
  const [manifest, setManifest] = state(null);
  const youtube = embedded(m);
  const native = !youtube && Boolean(sources?.length);
  const [status, setStatus] = state("loading");
  const [attempt, retry] = state(0);
  const [rate, setRate] = state(1);
  const resumeAt = React.useRef(Number(localStorage["resume:" + id]) || 0);
  const ref = React.useRef(null);
  const [count, tick] = state(null);
  const series = m.episode ? sequence(m) : [];
  const next = series[series.indexOf(m) + 1];
  useEffect(() => {
    if (count === null) return;
    if (!count) {
      jump(next);
      return;
    }
    const timer = setTimeout(() => tick(count - 1), 1000);
    return () => clearTimeout(timer);
  }, [count]);
  const archive = canWatch(m) && m.origin;
  const box = React.useRef(null);
  const [expanded, expand] = state(false);
  const [source, select] = state(() =>
    sources[Number(localStorage["quality:" + id])]
      ? Number(localStorage["quality:" + id])
      : 0,
  );
  const attempted = React.useRef(new Set<number>());
  function switchTo(n, manual = true) {
    if (manual) {
      attempted.current.clear();
      localStorage["quality:" + id] = String(n);
    }
    tick(null);
    setStatus("loading");
    if (ref.current?.currentTime > 0)
      resumeAt.current = ref.current.currentTime;
    setManifest(null);
    select(n);
    retry((x) => x + 1);
  }

  // Reactivate playback after a source switch, including on mobile browsers
  // that block autoplay. A failed movie can only retry another full copy.
  useEffect(() => {
    const v = ref.current;
    if (!native || !v) return;
    let disposed = false;
    let timeout;
    const recover = () => {
      if (disposed) return;
      disposed = true;
      clearTimeout(timeout);
      v.pause();
      attempted.current.add(source);
      const current = sources[source];
      const other = sources
        .map((f, i) => ({ f, i }))
        .filter(
          ({ f, i }) => f.audio === current.audio && !attempted.current.has(i),
        )
        .sort(
          (a, b) =>
            Number(b.f.label === current.label) -
            Number(a.f.label === current.label),
        )[0]?.i;
      if (other >= 0) switchTo(other, false);
      else setStatus("failed");
    };
    const wait = () => {
      clearTimeout(timeout);
      if (disposed || v.ended || v.paused) return;
      setStatus("loading");
      timeout = setTimeout(recover, 25000);
    };
    const ready = () => {
      if (disposed) return;
      // Some legacy MP4 files expose a working audio track but no decodable video.
      if (!v.videoWidth && v.readyState >= 2) return recover();
      clearTimeout(timeout);
      setStatus("ready");
    };
    const seeked = () => {
      if (v.readyState >= 3 && !v.paused) ready();
    };
    const pause = () => {
      clearTimeout(timeout);
      if (!disposed && !v.error)
        setStatus((old) => (old === "blocked" ? old : "ready"));
    };
    v.addEventListener("error", recover);
    v.addEventListener("playing", ready);
    v.addEventListener("pause", pause);
    v.addEventListener("waiting", wait);
    v.addEventListener("seeking", wait);
    v.addEventListener("seeked", seeked);
    const start = () => {
      if (disposed) return;
      v.playbackRate = rate;
      const play = v.play();
      wait();
      play?.catch((e) => {
        if (disposed || e.name === "AbortError") return;
        if (e.name === "NotAllowedError") {
          clearTimeout(timeout);
          setStatus("blocked");
        } else recover();
      });
    };
    const file = sources[source];
    let detach;
    if (isHls(file)) {
      timeout = setTimeout(recover, 25000);
      detach = attachPlaylist(v, file.src, start, recover, setManifest);
    } else {
      v.src = file.src;
      start();
    }
    return () => {
      disposed = true;
      detach?.();
      clearTimeout(timeout);
      v.removeEventListener("error", recover);
      v.removeEventListener("playing", ready);
      v.removeEventListener("pause", pause);
      v.removeEventListener("waiting", wait);
      v.removeEventListener("seeking", wait);
      v.removeEventListener("seeked", seeked);
      v.pause();
      v.removeAttribute("src");
      v.load();
    };
  }, [id, source, attempt]);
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
        <span>
          {native
            ? "Built-in player"
            : youtube
              ? m.episode
                ? "Episode · YouTube"
                : "Full movie · YouTube"
              : canWatch(m)
                ? "Short · YouTube"
                : "Trailer · YouTube"}
        </span>
        <button onClick={fullscreen}>
          {expanded ? "↙ Exit fullscreen" : "⛶ Fullscreen"}
        </button>
      </div>
      {native ? (
        <>
          <SourceMenu files={sources} index={source} change={switchTo} />
          <PlaylistMenu key={"hls-" + attempt} manifest={manifest} />
          <video
            ref={ref}
            poster={m.poster}
            key={attempt}
            aria-label={m.name}
            onEnded={() => {
              resumeAt.current = 0;
              localStorage["done:" + id] = "yes";
              localStorage.removeItem("resume:" + id);
              if (next && localStorage["cv5:next"] === "yes") tick(5);
            }}
            onPlay={() => tick(null)}
            onKeyDown={(e) => {
              if (e.key === "f") fullscreen();
              if (e.key === "j") ref.current.currentTime -= 10;
              if (e.key === "l") ref.current.currentTime += 10;
            }}
            controls
            playsInline
            onLoadedMetadata={(e) => {
              const v = e.currentTarget,
                t = resumeAt.current;
              v.playbackRate = rate;
              if (t > (attempt ? 0 : 4) && t < v.duration - 5)
                v.currentTime = t;
            }}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (!v.seeking && v.currentTime > 1 && v.duration && !v.ended) {
                resumeAt.current = v.currentTime;
                localStorage["resume:" + id] =
                  v.duration - v.currentTime < 5
                    ? 0
                    : Math.floor(v.currentTime);
                localStorage["seen:" + id] = Date.now();
              }
            }}
          />
          <div role="status" className="playStatus">
            {status === "loading" &&
              (attempted.current.size
                ? "Trying another copy…"
                : isMovie(m)
                  ? "Loading full movie" +
                    (m.runtime ? " · " + m.runtime : "") +
                    "…"
                  : "Loading video…")}
            {status === "blocked" && (
              <button
                className="btn"
                onClick={() =>
                  ref.current.play().catch(() => setStatus("failed"))
                }
              >
                <Play size={18} /> Tap to play
              </button>
            )}
            {status === "failed" && (
              <>
                <span>
                  Couldn’t load this video. Check your connection and try again.
                </span>
                <button className="btn" onClick={() => switchTo(source)}>
                  Retry
                </button>
              </>
            )}
          </div>
          {count !== null && (
            <button onClick={() => tick(null)}>
              Next in {count}s · Cancel
            </button>
          )}
          {status !== "failed" && (
            <div className="controls">
              {document.pictureInPictureEnabled && (
                <button
                  onClick={() => {
                    (document.pictureInPictureElement
                      ? document.exitPictureInPicture()
                      : ref.current.requestPictureInPicture()
                    ).catch(() => alert("Picture-in-picture unavailable"));
                  }}
                >
                  Mini player
                </button>
              )}
              <button onClick={() => (ref.current.currentTime -= 10)}>
                −10s
              </button>
              <button onClick={() => (ref.current.currentTime += 10)}>
                +10s
              </button>
              <button
                onClick={() => {
                  resumeAt.current = 0;
                  localStorage.removeItem("resume:" + id);
                  ref.current.currentTime = 0;
                }}
              >
                Restart
              </button>
              <select
                aria-label="Playback speed"
                value={rate}
                onChange={(e) => {
                  const speed = Number(e.target.value);
                  setRate(speed);
                  ref.current.playbackRate = speed;
                }}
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
          referrerPolicy="strict-origin-when-cross-origin"
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          src={
            "https://www.youtube-nocookie.com/embed/" +
            (youtube || id) +
            "?autoplay=1&playsinline=1&rel=0"
          }
        />
      )}
      {native && archive && (
        <a href={archive} target="_blank" rel="noopener">
          Open on{" "}
          {archive.startsWith("https://archive.org/")
            ? "Internet Archive"
            : "provider"}{" "}
          ↗
        </a>
      )}
    </div>
  );
}
export default function App() {
  const [studioLoaded, refresh] = state(false);
  useEffect(() => {
    studioReady.then(() => refresh(true));
  }, []);
  const [genre, pick] = state(""),
    [only, limit] = state(false);
  const route = () =>
    readPath(location.pathname) || location.hash.startsWith("#title/")
      ? "home"
      : location.pathname
          .slice(1)
          .replace(/\/$/, "")
          .replace(/^admin$/, "studio");
  const [sort, order] = state("Featured"),
    [year, changeYear] = state(""),
    [expanded, more] = state("");
  const [page, go] = state(route),
    [feed, update] = state(data),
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
  const [external, selectExternal] = state(null);
  function visit(m, playing = false, picker = false) {
    const path = pathFor(m);
    if (location.pathname !== path) {
      if (readPath(location.pathname))
        history.replaceState(history.state, "", path);
      else
        history.pushState(
          { from: location.pathname + location.search },
          "",
          path,
        );
    }
    selectExternal(picker ? { selection: null, guide: [] } : null);
    show(m);
    start(playing);
  }
  function episodePath(ep) {
    if (!item || item.type !== "series") return;
    history.replaceState(history.state, "", pathFor(item, ep));
    pageMeta(item, ep);
  }
  function openServers(selection, guide = []) {
    if (selection?.episode) episodePath(selection);
    selectExternal({ selection, guide });
    start(true);
    document.querySelector(".shade article")?.scrollTo(0, 0);
  }
  function jump(m) {
    visit(m, true);
  }
  function close() {
    if (readPath(location.pathname)) {
      if (history.state?.from) {
        history.back();
        return;
      }
      history.replaceState(null, "", "/home");
      go("home");
    }
    show(null);
    start(false);
    selectExternal(null);
  }
  useEffect(() => {
    const change = () => {
      legacy();
      show(null);
      start(false);
      selectExternal(null);
      if (!readPath(location.pathname)) go(route());
    };
    window.addEventListener("popstate", change);
    window.addEventListener("hashchange", change);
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
    return () => {
      window.removeEventListener("popstate", change);
      window.removeEventListener("hashchange", change);
      window.onkeydown = null;
    };
  }, []);
  const resume = free
    .filter((m) => Number(localStorage["resume:" + m.id]) > 4)
    .sort(
      (a, b) =>
        Number(localStorage["seen:" + b.id] || 0) -
        Number(localStorage["seen:" + a.id] || 0),
    );
  const catalog = [
      ...new Map(
        [
          ...data,
          ...collections,
          ...feed,
          ...features.slice(classics.length),
        ].map((m) => [m.id, m]),
      ).values(),
    ],
    all = [...free, ...catalog.filter((m) => !features.includes(m))],
    movies = catalog.filter((m) => m.type === "movie" && !features.includes(m)),
    tv = catalog.filter((m) => m.type === "series"),
    top = (a) => [...a].sort((a, b) => b.imdbRating - a.imdbRating);
  const recents = JSON.parse(localStorage["cv5:recent"] || "[]")
    .map((id) => all.find((x) => x.id === id))
    .filter(Boolean);
  const interests = new Set(
    all.filter((x) => saved.includes(x.id)).flatMap((x) => x.genre || []),
  );
  const picks = top(
    catalog.filter(
      (x) => !saved.includes(x.id) && x.genre?.some((g) => interests.has(g)),
    ),
  );
  useEffect(() => {
    if (item?.id) {
      remember("cv5:recent", item.id);
      if (q.trim()) remember("cv5:search", q.trim());
      const ep = readPath(location.pathname);
      pageMeta(
        item,
        ep?.episode && item.type === "series" ? boot?.ep || ep : null,
      );
    } else if (!item && !readPath(location.pathname)) pageMeta(null);
  }, [item, page]);
  useEffect(() => {
    function linked() {
      const old = location.hash.startsWith("#title/")
        ? location.hash.slice(7)
        : "";
      const path = location.pathname.replace(/\/$/, "");
      const route = readPath(path);
      if (!old && !route) return;
      const m =
        (old
          ? all.find((t) => t.id === old)
          : all.find(
              (t) =>
                pathFor(t) === path ||
                (route?.type === "series" &&
                  t.type === "series" &&
                  t.id === route.id),
            )) || (!old ? boot?.m : null);
      if (!m) return;
      if (old) history.replaceState(null, "", pathFor(m));
      show((previous) =>
        previous?.id === m.id && !(canWatch(m) && !canWatch(previous))
          ? previous
          : m,
      );
    }
    linked();
    window.addEventListener("hashchange", linked);
    window.addEventListener("popstate", linked);
    return () => {
      window.removeEventListener("hashchange", linked);
      window.removeEventListener("popstate", linked);
    };
  }, [feed, studioLoaded]);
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
    const horizontal = !grid;
    const options = arr;
    if (horizontal && expanded === title) grid = true;
    if (grid)
      arr = arr
        .filter((m) => !year || String(m.year).slice(0, 4) === year)
        .sort((a, b) =>
          sort === "Newest"
            ? parseInt(b.year) - parseInt(a.year)
            : sort === "Rating"
              ? (+b.imdbRating || 0) - (+a.imdbRating || 0)
              : sort === "A–Z"
                ? a.name.localeCompare(b.name)
                : 0,
        );
    if (grid)
      arr = arr.filter(
        (m) => (!genre || m.genre?.includes(genre)) && (!only || isMovie(m)),
      );
    return (
      <section key={title}>
        <h2>
          <u>{title}</u>
          {horizontal && (arr.length > 3 || grid) && (
            <button
              className="more"
              onClick={() => {
                more(grid ? "" : title);
                changeYear("");
                pick("");
                order("Featured");
              }}
            >
              {grid ? "Collapse" : "View all"}
            </button>
          )}
        </h2>
        {grid && (
          <div className="controls">
            <select
              aria-label="Sort"
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              {[
                "Featured",
                "Newest",
                ...(options.some((m) => m.imdbRating) ? ["Rating"] : []),
                "A–Z",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <select
              aria-label="Year"
              value={year}
              onChange={(e) => changeYear(e.target.value)}
            >
              <option value="">All years</option>
              {[
                ...new Set(
                  options
                    .map((m) => String(m.year).slice(0, 4))
                    .filter((x) => /^\d{4}$/.test(x)),
                ),
              ]
                .sort()
                .reverse()
                .map((x) => (
                  <option key={x}>{x}</option>
                ))}
            </select>
            <select
              aria-label="Genre"
              value={genre}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">All genres</option>
              {[...new Set(options.flatMap((m) => m.genre || []))]
                .sort()
                .map((g) => (
                  <option key={g}>{g}</option>
                ))}
            </select>
            {["search", "library"].includes(page) && (
              <label>
                <input
                  type="checkbox"
                  checked={only}
                  onChange={(e) => limit(e.target.checked)}
                />{" "}
                Full movies only
              </label>
            )}
          </div>
        )}
        <div className={grid ? "grid" : "row"}>
          {arr.slice(0, grid ? arr.length : 16).map((m) => (
            <div
              className="card"
              data-youtube={embedded(m) ? "yes" : undefined}
              key={m.id}
            >
              <a
                href={pathFor(m)}
                onClick={(e) => {
                  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  visit(m, !!embedded(m));
                }}
              >
                <img
                  loading="lazy"
                  alt=""
                  src={m.poster}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    if (!e.currentTarget.src.includes("logo.svg"))
                      e.currentTarget.src = "logo.svg?v=12";
                  }}
                />
                <strong>
                  {localStorage["done:" + m.id] ? "✓ " : ""}
                  {m.name}
                </strong>
                {m.year} ·{" "}
                {m.runtime && canWatch(m)
                  ? m.runtime
                  : m.type === "series"
                    ? "TV"
                    : m.type === "Short"
                      ? "Short"
                      : "Movie"}
                {!canWatch(m) && (
                  <b className="kind">
                    {licensed.some((e) => e.seriesId === m.id)
                      ? "Selected episodes"
                      : hasCatalogId(m)
                        ? m.type === "series"
                          ? "Episode guide"
                          : "Server options"
                        : trailerId(m)
                          ? "Trailer only"
                          : "Details only"}
                  </b>
                )}
                {m.type === "Short" && !m.sources && (
                  <b className="kind">YouTube short film</b>
                )}
                <label>
                  <Star size={14} fill="currentColor" />
                  {m.imdbRating || "Free"}
                </label>
              </a>
              {!canWatch(m) && hasCatalogId(m) && (
                <button
                  className="available"
                  onClick={() =>
                    visit(m, m.type === "movie", m.type === "movie")
                  }
                >
                  <Play size={14} />
                  {m.type === "series" ? "Episodes" : "Play"}
                </button>
              )}
              {canWatch(m) && (
                <button
                  className="available"
                  aria-label={playLabel(m) + " · " + m.name}
                  onClick={() => jump(m)}
                >
                  <Play size={14} fill="currentColor" />
                  {playLabel(m)}
                </button>
              )}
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
  const hybrid = hasCatalogId(item) && !canWatch(item);
  const id = canWatch(item) ? item.id : trailerId(item);
  const filmPage = ["free", "movies", "shorts", "discover"].includes(page);
  const nav = (x, Icon, title) => (
    <a
      href={"/" + x}
      aria-label={title}
      className={page === x || (x === "movies" && filmPage) ? "active" : ""}
    >
      <Icon />
      {x !== "home" && title}
    </a>
  );
  return (
    <>
      <header>
        {brand}
        {!page ? (
          <a className="go" href="/home">
            Open App <ArrowRight />
          </a>
        ) : (
          <>
            <a aria-label="Find" href="/search">
              <Search />
            </a>
            <a aria-label="Library" href="/library">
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
            <a href="/movies">
              <Play size={16} /> Watch full films free
            </a>
          </div>
          <Landing />
          <section className="faq">
            <h2>Questions</h2>
            <details>
              <summary>What can I watch?</summary>Open Movies to play
              full-length classics and Hindi movies. Selected episodes are under
              TV. Other catalog titles offer third-party players, trailers or
              details where available.
            </details>
            <details>
              <summary>Where is my list saved?</summary>In this browser. Export
              a backup in Settings before clearing site data.
            </details>
          </section>
        </>
      ) : (
        <main>
          {page === "home" && (
            <div className="quick">
              <a href="/movies">
                <Play size={15} /> Full movies
              </a>
              <a href="/studio">+ Studio</a>
              <a href="/library">
                <Bookmark size={15} /> My library
              </a>
            </div>
          )}
          {filmPage && (
            <div className="filmTabs">
              <a
                href="/movies"
                aria-current={
                  ["movies", "free"].includes(page) ? "page" : undefined
                }
              >
                Full movies
              </a>
              <a
                href="/shorts"
                aria-current={page === "shorts" ? "page" : undefined}
              >
                Shorts
              </a>
              <a
                href="/discover"
                aria-current={page === "discover" ? "page" : undefined}
              >
                Discover
              </a>
            </div>
          )}
          {page === "studio" ? (
            studioLoaded ? (
              <Studio jump={jump} />
            ) : (
              <p>Loading Studio…</p>
            )
          ) : page === "free" || page === "movies" ? (
            row("Full movies", features, true)
          ) : page === "shorts" ? (
            row("Short films", shorts, true)
          ) : page === "discover" ? (
            row("Discover", movies, true)
          ) : page === "search" ? (
            <>
              <input
                autoFocus
                placeholder="Search titles, genres or cast"
                value={q}
                onChange={(e) => query(e.target.value)}
              />
              {!q && (
                <div className="controls">
                  {JSON.parse(localStorage["cv5:search"] || "[]").map((x) => (
                    <button key={x} onClick={() => query(x)}>
                      {x}
                    </button>
                  ))}
                </div>
              )}
              {row(
                "Search",
                all.filter((m) =>
                  [
                    m.name,
                    m.seriesName,
                    m.genre,
                    m.cast,
                    m.director,
                    m.country,
                    m.year,
                  ]
                    .join(" ")
                    .toLowerCase()
                    .includes(q.trim().toLowerCase()),
                ),
                true,
              )}
            </>
          ) : page === "library" ? (
            <>
              {additions.some((m) => m.id.startsWith("local-")) &&
                row(
                  "On this device",
                  additions.filter((m) => m.id.startsWith("local-")),
                  true,
                )}
              {row(
                "My library",
                all.filter((m) => saved.includes(m.id)),
                true,
              )}
            </>
          ) : page === "tv" ? (
            <>
              {row("Superman · Selected episodes", serial)}
              {[...new Set(licensed.map((e) => e.seriesId))].map((key) => (
                <React.Fragment key={key}>
                  {row(
                    licensed.find((e) => e.seriesId === key).seriesName,
                    licensed.filter((e) => e.seriesId === key),
                  )}
                </React.Fragment>
              ))}
              {row("TV guides & trailers", tv, true)}
            </>
          ) : page === "trending" ? (
            row(
              "Trending",
              movies.flatMap((m, i) => [m, tv[i]]).filter(Boolean),
              true,
            )
          ) : (
            <>
              <Spotlight items={features.slice(0, 5)} open={jump} />
              {resume.length > 0 && row("Continue watching", resume)}
              {row("Hindi full movies · YouTube", hindiFilms)}
              {row(
                "Full movies",
                features.filter((m) => !hindiFilms.includes(m)),
              )}
              {row("Superman · Selected episodes", serial)}
              {recents.length > 0 && row("Recently viewed", recents)}
              {picks.length > 0 && row("For you", picks)}
              {row("Free short films", shorts)}
              {["Bollywood", "South Indian cinema", "Anime"].map((g) =>
                row(
                  g,
                  collections.filter((m) => m.collection === g),
                ),
              )}
              {row(
                "Popular movies",
                feed.filter((m) => m.type === "movie"),
              )}
              {row("Top rated movies", top(movies))}

              {row("Popular TV shows", tv)}
              {row("Top rated TV shows", top(tv))}
              {[
                "Action",
                "Comedy",
                "Animation",
                "Adventure",
                "Drama",
                "Fantasy",
                "Sci-Fi",
                "Documentary",
              ].map((g) => {
                const a = catalog.filter((m) => m.genre?.includes(g));
                return a.length ? row(g, a) : null;
              })}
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
              onClick={() =>
                visit(features[Math.floor(Math.random() * features.length)])
              }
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
                    <a href="/studio" className="btn">
                      CineVerse Studio
                    </a>
                    <Preferences />
                    <p>
                      Bookmarks and progress are saved on this device. To
                      install, choose Add to Home Screen in your browser.
                    </p>
                    <a className="btn" href="/library">
                      My library
                    </a>
                  </>
                )}
              </>
            ) : (
              <>
                {play ? (
                  <>
                    {hybrid && external ? (
                      <Hybrid
                        key={item.id}
                        movie={item}
                        selection={external.selection}
                        guide={external.guide}
                        trailer={trailerId(item)}
                        onEpisode={episodePath}
                        back={() => {
                          episodePath(null);
                          start(false);
                        }}
                      />
                    ) : (
                      <Player key={id} id={id} m={item} jump={jump} />
                    )}
                    {item.episode && <EpisodeNav item={item} jump={jump} />}
                  </>
                ) : (
                  <>
                    <img className="cover" src={item.poster} alt="" />
                    <p>
                      {item.year} · {item.genre?.join(" · ")} {item.runtime}
                    </p>
                    {item.type === "series" && (
                      <Episodes
                        id={item.id}
                        jump={jump}
                        openServers={hybrid ? openServers : null}
                        initial={readPath(location.pathname)}
                      />
                    )}
                    {hybrid &&
                      (item.type === "movie" ? (
                        <button
                          className="btn"
                          onClick={() => openServers(null)}
                        >
                          <Play /> Play full movie
                        </button>
                      ) : (
                        <p>
                          Choose a season and episode in the guide to see
                          playback options.
                        </p>
                      ))}
                    {!hybrid && !canWatch(item) && (
                      <p>
                        {item.type === "series"
                          ? licensed.some((e) => e.seriesId === item.id)
                            ? "Selected episodes available in TV."
                            : "Episodes unavailable here."
                          : "Full movie unavailable here."}{" "}
                        <a href="/movies">
                          <u>Browse free films</u>
                        </a>
                      </p>
                    )}
                    <Actions item={item} />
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
                        <button
                          className="btn"
                          onClick={() =>
                            hybrid ? openServers("trailer") : start(true)
                          }
                        >
                          <Play />
                          {canWatch(item) ? playLabel(item) : "Watch trailer"}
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
