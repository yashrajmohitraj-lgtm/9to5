import React, { useEffect, useState } from "react";
import { sourceUrl } from "./providers";
export const hasCatalogId = (m) =>
  /^tt\d+$/.test(m?.id) &&
  ["movie", "series"].includes(m.type) &&
  !m.genre?.includes("Adult");

export function Hybrid({ movie, selection, back, trailer, guide, onEpisode }) {
  const tv = movie.type === "series";
  const [episode, setEpisode] = useState(
    selection === "trailer" ? null : selection,
  );
  const [active, setActive] = useState(selection === "trailer" ? -1 : null);
  const [servers, setServers] = useState(null);
  const [tmdb, setTmdb] = useState(movie.moviedb_id || movie.tmdb_id);
  const [metadata, setMetadata] = useState(!!tmdb);
  const [hint, setHint] = useState("");
  const [retry, refresh] = useState(0);
  const [preferred, remember] = useState(
    localStorage["cv5:server." + movie.id],
  );
  useEffect(() => {
    const ac = new AbortController();
    if (tv && !episode) return;
    const timeout = setTimeout(() => ac.abort(), 12000);
    const params = new URLSearchParams({ id: movie.id });
    if (tmdb) params.set("tmdb", String(tmdb));
    if (tv) {
      params.set("season", String(episode.season));
      params.set("ep", String(episode.episode));
    }
    fetch("/api/servers?" + params, { cache: "no-store", signal: ac.signal })
      .then((r) => r.json())
      .then((j) => {
        if (!ac.signal.aborted) {
          setServers(j.servers || []);
          setTmdb(j.tmdb);
          setMetadata(true);
        }
      })
      .catch(() => {
        if (!ac.signal.aborted || !cancelled) setServers([]);
      });
    let cancelled = false;
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      ac.abort();
    };
  }, [movie.id, retry, episode?.season, episode?.episode]);
  const urls = (servers || []).map((p) => sourceUrl(p, movie, tmdb, episode));
  const url =
    active === -1 && trailer
      ? "https://www.youtube-nocookie.com/embed/" +
        trailer +
        "?autoplay=1&playsinline=1&rel=0"
      : urls[active];
  const attempted = React.useRef(new Set());
  const loaded = React.useRef(false);
  function choose(i) {
    attempted.current.clear();
    setHint("");
    setActive(i);
    if (i >= 0) {
      remember(String(i));
      localStorage["cv5:server." + movie.id] = String(i);
    }
  }
  const next = urls.findIndex(
    (u, i) => u && i !== active && !attempted.current.has(i),
  );
  useEffect(() => {
    if (!url || active < 0) return;
    const timer = setTimeout(() => {
      if (!loaded.current && next >= 0) {
        attempted.current.add(active);
        setActive(next);
        setHint("Server timed out. Trying another server.");
      } else setHint("Video not playing? Try another available source.");
    }, 25000);
    return () => clearTimeout(timer);
  }, [url, next]);
  const available = guide || [];
  const sameSeason = available.filter((e) => e.season === episode?.season);
  const pos = available.findIndex(
    (e) => e.season === episode?.season && e.episode === episode?.episode,
  );
  function go(e) {
    if (!e) return;
    localStorage["season:" + movie.id] = String(e.season);
    onEpisode(e);
    setEpisode(e);
    setHint("");
    attempted.current.clear();
    if (active === -1) setActive(null);
  }
  return (
    <div className="hybrid">
      <button onClick={back}>← Details</button>
      {tv && episode && (
        <div className="controls">
          <select
            aria-label="Season"
            value={episode.season}
            onChange={(e) =>
              go(available.find((v) => v.season === +e.target.value))
            }
          >
            {[...new Set(available.map((v) => v.season))].map((n) => (
              <option key={n} value={n}>
                Season {n}
              </option>
            ))}
          </select>
          <select
            aria-label="Episode"
            value={episode.episode}
            onChange={(e) =>
              go(sameSeason.find((v) => v.episode === +e.target.value))
            }
          >
            {sameSeason.map((v) => (
              <option value={v.episode} key={v.episode}>
                E{v.episode} · {v.name || v.title || "Episode"}
              </option>
            ))}
          </select>
          <button disabled={pos <= 0} onClick={() => go(available[pos - 1])}>
            ← Prev
          </button>
          <button
            disabled={!available[pos + 1]}
            onClick={() => go(available[pos + 1])}
          >
            Next →
          </button>
        </div>
      )}
      {(!tv || episode) && (
        <>
          <h3>{tv ? "Play episode" : "Play full movie"}</h3>
          <p>
            Third-party players may show ads or open tabs. Availability varies.
            Don’t install software or enter personal details.
          </p>
          <div className="servers">
            {servers?.map((provider, i) => (
              <button
                key={i}
                disabled={!urls[i]}
                aria-pressed={active === i}
                onClick={() => choose(i)}
              >
                {provider.name}
                <small>
                  {urls[i]
                    ? new URL(urls[i]).hostname
                    : !metadata && provider.enabled
                      ? "Checking…"
                      : "Unavailable"}
                </small>
              </button>
            ))}
          </div>
          {servers === null ? (
            <p>Checking sources…</p>
          ) : !servers.length ? (
            <button
              onClick={() => {
                setServers(null);
                refresh((n) => n + 1);
              }}
            >
              Reload servers
            </button>
          ) : active === null && urls[preferred] ? (
            <small>Last used · Server {Number(preferred) + 1}</small>
          ) : null}
        </>
      )}
      <div className="controls">
        {trailer && (
          <button aria-pressed={active === -1} onClick={() => choose(-1)}>
            Trailer
          </button>
        )}
        {active !== null && active >= 0 && next >= 0 && (
          <button onClick={() => choose(next)}>Switch server →</button>
        )}
        <a
          href={
            "https://www.justwatch.com/in/search?q=" +
            encodeURIComponent(movie.name)
          }
          target="_blank"
          rel="noopener noreferrer"
        >
          Where to watch ↗
        </a>
      </div>
      {url && (
        <iframe
          key={url}
          ref={(el) => {
            if (el && el.dataset.bound !== "yes") {
              loaded.current = false;
              el.dataset.bound = "yes";
            }
          }}
          title={
            movie.name +
            " · " +
            (active === -1 ? "Trailer" : servers[active].name)
          }
          src={url}
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="origin"
          onLoad={() => {
            loaded.current = true;
          }}
        />
      )}
      {hint && <p role="status">{hint}</p>}
      {active !== null && active >= 0 && url && (hint || next < 0) && (
        <div className="controls">
          <a href={url} target="_blank" rel="noopener noreferrer">
            Open in new tab ↗
          </a>
        </div>
      )}
    </div>
  );
}
