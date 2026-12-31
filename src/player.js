import { el, button, menu, json } from "./dom.js";
import { embedded } from "./youtube.js";
let mirrors = {},
  streams = { movies: {}, episodes: [] };
export const mediaReady = Promise.allSettled([
  json("/src/mirrors.json").then((v) => (mirrors = v)),
  json("/src/streams.json").then((v) => (streams = v)),
]);
export const licensed = () => streams.episodes;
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

export const trailer = (m) =>
  m.trailers?.find((t) => /^[\w-]{11}$/.test(t.source))?.source;
export function player(box, m, ep, signal, next, preview = false) {
  const area = el("div"),
    options = el("div", { class: "streamOptions" }),
    status = el("div", { role: "status", class: "playStatus" }),
    tools = el("div", { class: "controls" });
  box.className = "screen";
  box.replaceChildren(
    el(
      "div",
      { class: "cinemaBar" },
      el("span", {}, m.name),
      button("⛶ Fullscreen", async () => {
        if (document.fullscreenElement) return document.exitFullscreen();
        if (box.classList.contains("wide")) return box.classList.remove("wide");
        try {
          await box.requestFullscreen();
        } catch {
          box.classList.add("wide");
        }
      }),
    ),
    options,
    area,
    status,
    tools,
  );
  let cleanup = () => {},
    timer;
  signal.addEventListener(
    "abort",
    () => {
      clearTimeout(timer);
      cleanup();
      area.replaceChildren();
    },
    { once: true },
  );
  const files = variants(m),
    yt = preview
      ? trailer(m)
      : embedded(m) || (m.type === "Short" && !files.length ? m.id : null);
  const failed = new Set();
  function frame(src, fallback) {
    clearTimeout(timer);
    const iframe = el("iframe", {
      title: m.name,
      allow: "autoplay; fullscreen; encrypted-media; picture-in-picture",
      allowfullscreen: true,
      referrerpolicy: "origin",
      src,
    });
    area.replaceChildren(iframe);
    if (fallback) {
      timer = setTimeout(fallback, 25000);
      iframe.onload = () => {
        if (area.contains(iframe)) clearTimeout(timer);
      };
      iframe.onerror = () => {
        if (area.contains(iframe)) fallback();
      };
    }
  }
  if (yt)
    return frame(
      "https://www.youtube-nocookie.com/embed/" +
        yt +
        "?autoplay=1&playsinline=1&rel=0",
    );
  if (!files.length) {
    const q = new URLSearchParams({ id: m.id });
    if (m.moviedb_id) q.set("tmdb", m.moviedb_id);
    if (ep) {
      q.set("season", ep.season);
      q.set("ep", ep.episode);
    }
    status.textContent = "Loading server options…";
    const key = "cv5:server." + m.id;
    json("/api/servers?" + q)
      .then(({ servers }) => {
        if (signal.aborted) return;
        const available = servers
          .map((s, i) => ({ ...s, i }))
          .filter((s) => s.enabled && /^https:\/\//.test(s.url));
        if (!available.length) throw Error();
        status.textContent = "";
        function choose(s) {
          failed.add(s.i);
          localStorage[key] = s.i;
          frame(s.url, () => {
            const other = available.find((v) => !failed.has(v.i));
            status.textContent = other
              ? "Server timed out. Trying another server."
              : "Try another source or the trailer.";
            if (other) choose(other);
          });
        }
        for (const s of available)
          tools.append(
            button(s.name, () => {
              failed.clear();
              choose(s);
            }),
          );
        choose(
          available.find((s) => s.i === +localStorage[key]) || available[0],
        );
      })
      .catch(
        () =>
          (status.textContent =
            "No server available. Try the trailer or check availability below."),
      );
    return;
  }
  let position = Number(localStorage["resume:" + m.id]) || 0,
    rate = 1;
  const key = "quality:" + m.id;
  function open(i) {
    cleanup();
    clearTimeout(timer);
    const f = files[i],
      v = el("video", {
        controls: true,
        playsinline: true,
        "aria-label": m.name,
        poster: m.poster === "./logo.svg" ? "/logo.svg" : m.poster,
      }),
      hls = el("div", { class: "controls" });
    let destroy,
      closed = false;
    cleanup = () => {
      closed = true;
      destroy?.();
      v.pause();
      v.removeAttribute("src");
      v.load();
    };
    localStorage[key] = i;
    area.replaceChildren(hls, v);
    status.textContent = "Loading video…";
    function fail() {
      if (closed) return;
      failed.add(i);
      const alt = files.findIndex(
        (g, n) => !failed.has(n) && g.audio === f.audio,
      );
      if (alt >= 0) return open(alt);
      clearTimeout(timer);
      status.replaceChildren(
        "Video unavailable. ",
        button("Retry", () => {
          failed.clear();
          open(i);
        }),
      );
    }
    function wait() {
      if (closed) return;
      clearTimeout(timer);
      timer = setTimeout(fail, 25000);
    }
    wait();
    v.onerror = fail;
    v.onwaiting = wait;
    v.onseeking = wait;
    v.onplaying = () => {
      if (!closed && v.videoWidth) {
        clearTimeout(timer);
        status.textContent = "";
      }
    };
    v.onloadedmetadata = () => {
      if (closed) return;
      v.playbackRate = rate;
      if (position && position < v.duration - 5) v.currentTime = position;
    };
    v.ontimeupdate = () => {
      if (closed || v.seeking || v.ended || !v.duration || v.currentTime < 1)
        return;
      if (!v.videoWidth && v.currentTime > 4) return fail();
      if (v.videoWidth && v.readyState >= 3) {
        clearTimeout(timer);
        status.textContent = "";
      }
      position = v.currentTime;
      localStorage["resume:" + m.id] =
        v.duration - position < 5 ? 0 : Math.floor(position);
      localStorage["seen:" + m.id] = Date.now();
    };
    v.onended = () => {
      if (closed) return;
      clearTimeout(timer);
      localStorage["done:" + m.id] = "yes";
      localStorage.removeItem("resume:" + m.id);
      if (next && localStorage["cv5:next"] === "yes") {
        status.textContent = "Next episode in 5 seconds";
        timer = setTimeout(next, 5000);
      }
    };
    options.replaceChildren(
      ...["server", "label", "audio"].map((field, n) => {
        const choices = files.filter(
          (g) =>
            field === "audio" ||
            (g.audio === f.audio &&
              (field === "server" || g.server === f.server)),
        );
        const label = ["Server", "Stream quality", "Audio"][n];
        const select = menu(
          label,
          [...new Set(choices.map((g) => g[field]))],
          f[field],
          (value) => {
            const score = (g) =>
              2 * (g.server === f.server) + (g.label === f.label);
            const best = choices
              .filter((g) => g[field] === value)
              .sort((a, b) => score(b) - score(a))[0];
            failed.clear();
            open(files.indexOf(best));
          },
        );
        select.disabled = select.length === 1;
        return el("label", {}, label, select);
      }),
    );
    tools.replaceChildren(
      button("−10s", () => (v.currentTime = Math.max(0, v.currentTime - 10))),
      button("+10s", () => (v.currentTime += 10)),
      menu(
        "Speed",
        [0.5, 1, 1.25, 1.5, 2],
        rate,
        (x) => (v.playbackRate = rate = +x),
      ),
      button("Start over", () => {
        position = v.currentTime = 0;
        localStorage.removeItem("resume:" + m.id);
      }),
    );
    if (document.pictureInPictureEnabled)
      tools.append(
        button("PiP", () => v.requestPictureInPicture().catch(() => {})),
      );
    const play = () =>
      v.play().catch((e) => {
        if (closed) return;
        if (e.name === "NotAllowedError") {
          clearTimeout(timer);
          status.textContent = "Tap play to start";
        } else if (e.name !== "AbortError") fail();
      });
    if (isHls(f))
      destroy = attachPlaylist(
        v,
        f.src,
        play,
        fail,
        ({ player, levels, tracks }) => {
          hls.replaceChildren();
          if (levels.length > 1)
            hls.append(
              menu(
                "HLS quality",
                [-1, ...levels.keys()],
                player.currentLevel,
                (x) => (player.currentLevel = +x),
                ["Auto", ...levels.map((l) => l.height + "p")],
              ),
            );
          if (tracks.length)
            hls.append(
              menu(
                "Audio track",
                [...tracks.keys()],
                player.audioTrack,
                (x) => {
                  player.audioTrack = +x;
                  localStorage["cv5:audio"] = tracks[x].lang || "";
                },
                tracks.map((t) => t.name),
              ),
            );
        },
      );
    else {
      v.src = f.src;
      play();
    }
  }
  open(files[+localStorage[key]] ? +localStorage[key] : 0);
}
