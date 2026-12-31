import React from "react";
import mirrors from "./mirrors.json";
import streams from "./streams.json";

export const episodes = streams.episodes
  .filter(
    (e) =>
      e.seriesId && e.id && e.season > 0 && e.episode > 0 && e.sources?.length,
  )
  .sort((a, b) => a.season - b.season || a.episode - b.episode);

export function variants(m) {
  const files = m.sources || [];
  const copies = mirrors[m.id]
    ? mirrors[m.id].flatMap((base, i) =>
        files.map((f) => ({
          ...f,
          server: "Mirror " + (i + 1),
          src: base + f.src.split("/").pop(),
        })),
      )
    : [];
  return [...files, ...copies, ...(streams.movies[m.id] || [])]
    .filter(
      (f) =>
        /^https:\/\//.test(f.src) ||
        (f.file instanceof Blob && f.src.startsWith("blob:")),
    )
    .map((f) => ({
      ...f,
      audio: f.audio || "Original",
      label: f.label || (isHls(f) ? "Auto" : "Standard"),
      server:
        f.server ||
        (f.src.startsWith("https://archive.org/")
          ? "Auto"
          : new URL(f.src).hostname),
    }));
}
export const isHls = (f) => f.type === "hls" || /\.m3u8($|\?)/i.test(f.src);

export function SourceMenu({ files, index, change }) {
  const active = files[index];
  return (
    <div className="streamOptions">
      {["server", "label", "audio"].map((field, i) => {
        const title = ["Server", "Quality", "Audio"][i];
        const candidates = files.filter((f) =>
          field === "label"
            ? f.server === active.server && f.audio === active.audio
            : field === "server"
              ? f.audio === active.audio
              : true,
        );
        const options = [...new Set(candidates.map((f) => f[field]))];
        if (field === "audio" && options.length === 1 && isHls(active))
          return null;
        return (
          <label key={field}>
            {title}
            <select
              aria-label={field === "label" ? "Stream quality" : title}
              value={active[field]}
              disabled={options.length === 1}
              onChange={(e) => {
                const choices = candidates.filter(
                  (f) => f[field] === e.target.value,
                );
                const score = (f) =>
                  2 * Number(f.server === active.server) +
                  Number(f.label === active.label);
                change(
                  files.indexOf(choices.sort((a, b) => score(b) - score(a))[0]),
                );
              }}
            >
              {options.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
        );
      })}
    </div>
  );
}

let library;
function loadHls() {
  if (!library)
    library = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/hls.js@1.6.15/dist/hls.min.js";
      script.integrity =
        "sha384-iZBI1/lW9u8FcBjxuQ8nPTsU7TXhZNtzkV8H3gQHSTgz+VYQoKWqGlBHqhO84alJ";
      script.crossOrigin = "anonymous";
      script.onload = () => resolve(window.Hls);
      script.onerror = () => {
        library = null;
        reject();
      };
      document.head.append(script);
    });
  return library;
}

export function attachPlaylist(video, url, start, fail, update) {
  let player,
    closed = false;
  if (
    video.canPlayType("application/vnd.apple.mpegurl") &&
    !window.MediaSource
  ) {
    video.src = url;
    start();
  } else
    loadHls()
      .then((Hls) => {
        if (closed) return;
        if (!Hls.isSupported()) {
          video.src = url;
          return start();
        }
        player = new Hls();
        const refresh = () => {
          if (!closed)
            update({
              player,
              levels: player.levels,
              tracks: player.audioTracks,
            });
        };
        player.on(Hls.Events.ERROR, (_, data) => {
          if (data.fatal) fail();
        });
        player.on(Hls.Events.AUDIO_TRACKS_UPDATED, refresh);
        player.on(Hls.Events.AUDIO_TRACK_SWITCHED, refresh);
        player.on(Hls.Events.MANIFEST_PARSED, () => {
          const lang = localStorage["cv5:audio"];
          const i = player.audioTracks.findIndex(
            (t) => t.lang && t.lang === lang,
          );
          if (i >= 0) player.audioTrack = i;
          refresh();
          start();
        });
        player.loadSource(url);
        player.attachMedia(video);
      })
      .catch(fail);
  return () => {
    closed = true;
    player?.destroy();
  };
}

export function PlaylistMenu({ manifest }) {
  if (!manifest) return null;
  const { player, levels, tracks } = manifest;
  return (
    <div className="controls">
      {levels.length > 1 && (
        <select
          aria-label="HLS quality"
          defaultValue="-1"
          onChange={(e) => (player.nextLevel = +e.target.value)}
        >
          <option value="-1">Auto quality</option>
          {levels.map((l, i) => (
            <option key={i} value={i}>
              {l.height
                ? l.height + "p"
                : Math.round(l.bitrate / 1000) + " kbps"}
            </option>
          ))}
        </select>
      )}
      {tracks.length > 0 && (
        <select
          aria-label="HLS audio"
          value={player.audioTrack}
          onChange={(e) => {
            const i = +e.target.value;
            localStorage["cv5:audio"] = tracks[i].lang || "";
            player.audioTrack = i;
          }}
        >
          {tracks.map((t, i) => (
            <option key={i} value={i}>
              {/^(hi|hin)(-|$)/i.test(t.lang) ? "Hindi · " : ""}
              {t.name || t.lang}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
