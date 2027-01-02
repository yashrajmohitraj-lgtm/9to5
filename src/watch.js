import { el, button, link } from "./dom.js";

export function clock(seconds) {
  return (
    Math.floor(seconds / 60) +
    ":" +
    String(Math.floor(seconds % 60)).padStart(2, "0")
  );
}
export function position(value) {
  if (!/^\d{1,4}:[0-5]\d$/.test(value)) return null;
  const [m, s] = value.split(":").map(Number);
  return m * 60 + s;
}
export function resumeKey(id, server, ep) {
  return (
    "resume:" +
    id +
    ":" +
    server +
    (ep ? ":" + ep.season + ":" + ep.episode : "")
  );
}
function saved(key) {
  try {
    const mark = JSON.parse(localStorage.getItem(key));
    if (
      Number.isInteger(mark?.seconds) &&
      mark.seconds > 0 &&
      mark.seconds < 600000
    )
      return mark;
  } catch {}
  return null;
}
function connect(list, signal) {
  const origins = new Set(list.slice(0, 2).map((s) => new URL(s.url).origin));
  for (const href of origins) {
    const tag = el("link", { rel: "preconnect", href });
    document.head.append(tag);
    signal.addEventListener("abort", () => tag.remove(), { once: true });
  }
}
export function watchServers({
  m,
  id,
  ep,
  bar,
  screen,
  signal,
  stopNative,
  playTrailer,
}) {
  const q = new URLSearchParams({ id, type: ep ? "tv" : "movie" });
  if (m.imdb) q.set("imdb", m.imdb);
  if (ep) {
    q.set("season", ep.season);
    q.set("episode", ep.episode);
  }
  const failed = new Set(),
    buttons = new Map(),
    preference = "cv5:server." + id;
  const notice = el("div", {
    role: "status",
    class: "cvToast",
    "aria-live": "polite",
  });
  const tabs = el("div", {
    class: "cvServers",
    role: "group",
    "aria-label": "Playback servers",
  });
  bar.replaceChildren(tabs, notice);
  let list = [],
    current = null,
    timer,
    toastTimer,
    pending = false,
    ready = false;
  function toast(text) {
    clearTimeout(toastTimer);
    notice.textContent = text;
    toastTimer = setTimeout(() => (notice.textContent = ""), 4000);
  }
  function highlight(id) {
    for (const [key, b] of buttons) {
      b.setAttribute("aria-pressed", String(key === id));
      if (key === id)
        tabs.scrollLeft =
          b.offsetLeft - tabs.clientWidth / 2 + b.offsetWidth / 2;
    }
  }
  function save() {
    if (!current?.loaded) return;
    const { key, seconds, since, manual } = current;
    const elapsed = since ? Math.floor((performance.now() - since) / 1000) : 0;
    const total = manual ? seconds : seconds + elapsed;
    if (total > 0)
      try {
        localStorage.setItem(
          key,
          JSON.stringify({
            seconds: total,
            savedAt: Date.now(),
            manual,
            item: {
              id,
              name: m.name,
              poster: m.poster,
              type: m.type,
              year: m.year,
            },
          }),
        );
      } catch {}
    current.seconds = total;
    current.since = null;
  }
  function visibility() {
    if (document.hidden) save();
    else if (current?.loaded && !current.since)
      current.since = performance.now();
  }
  document.addEventListener("visibilitychange", visibility, { signal });
  window.addEventListener("pagehide", save, { signal });
  window.addEventListener("pageshow", visibility, { signal });
  function stop() {
    pending = false;
    clearTimeout(timer);
    save();
    current = null;
    highlight(null);
    screen.replaceChildren();
    screen.className = "";
  }
  signal.addEventListener(
    "abort",
    () => {
      stop();
      clearTimeout(toastTimer);
    },
    { once: true },
  );
  function reset() {
    stopNative();
    stop();
    screen.className = "screen";
    screen.closest("article").scrollTop = 0;
  }
  function trailer() {
    reset();
    highlight("trailer");
    playTrailer();
  }
  let loadError = false;
  function exhausted() {
    reset();
    const panel = el(
      "section",
      { class: "cvFallback" },
      el("strong", {}, loadError ? "Could not load the server list." :
        list.length ? "All servers tried." : "No sources listed for this title."),
      list.map((s) =>
        link(s.url, "Open in new tab · " + s.name, "", {
          target: "_blank",
          rel: "noopener noreferrer",
        }),
      ),
      link(
        "https://www.justwatch.com/in/search?q=" + encodeURIComponent(m.name),
        "Where to watch on JustWatch",
        "",
        { target: "_blank", rel: "noopener noreferrer" },
      ),
      playTrailer && button("Trailer", trailer, "btn"),
      button("Retry servers", () => {
        failed.clear();
        pending = true;
        screen.replaceChildren();
        load();
      }),
    );
    screen.replaceChildren(panel);
  }
  function fail(session) {
    if (session !== current) return;
    failed.add(session.server.id);
    const index = list.indexOf(session.server);
    const next = [...list.slice(index + 1), ...list.slice(0, index)].find(
      (s) => !failed.has(s.id),
    );
    if (!next) return exhausted();
    toast(session.server.name + " slow, trying next");
    choose(next);
  }
  function choose(server, restart = false) {
    reset();
    highlight(server.id);
    localStorage[preference] = server.id;
    const key = resumeKey(id, server.id, ep);
    if (restart) localStorage.removeItem(key);
    const mark = saved(key);
    const session = (current = {
      server,
      key,
      seconds: mark?.seconds || 0,
      manual: !!mark?.manual,
      loaded: false,
    });
    const tools = el("div", { class: "controls" });
    const note = el("div", { class: "cvNote", role: "status" });
    const display = el("div", { class: "cvFrame" });
    screen.replaceChildren(display, tools, note);
    function open(resume) {
      if (session !== current) return;
      const url = new URL(server.url);
      if (server.id === "youtube" && resume)
        url.searchParams.set("start", session.seconds);
      const iframe = el("iframe", {
        title: m.name + " · " + server.name,
        allow: "autoplay; fullscreen; encrypted-media; picture-in-picture",
        allowfullscreen: true,
        referrerpolicy: "origin",
      });
      const slow = button("Report broken", () => fail(session));
      const input = el("input", {
        type: "text",
        "aria-label": "Playback time in minutes and seconds",
        placeholder: "mm:ss",
        maxlength: 7,
      });
      const restartButton = button("Start over", () => choose(server, true));
      tools.replaceChildren(
        slow,
        restartButton,
        input,
        button("Save time", () => {
          const seconds = position(input.value.trim());
          if (seconds === null)
            return (note.textContent =
              "Enter minutes and seconds, e.g. 12:34.");
          session.seconds = seconds;
          session.manual = true;
          if (seconds === 0) localStorage.removeItem(key);
          save();
          note.textContent = "Saved at " + clock(seconds) + " on this device.";
        }),
      );
      note.textContent =
        resume && server.id !== "youtube"
          ? "Saved at " +
            clock(session.seconds) +
            " · Seek to this time in the player."
          : "Save the time manually for an exact bookmark.";
      iframe.onload = () => {
        if (current !== session) return;
        clearTimeout(timer);
        session.loaded = true;
        if (!document.hidden) session.since = performance.now();
      };
      iframe.onerror = () => fail(session);
      timer = setTimeout(() => fail(session), 20000);
      iframe.src = url.href;
      display.replaceChildren(iframe);
    }
    if (mark) {
      display.replaceChildren(
        el(
          "div",
          { class: "cvPrompt" },
          el(
            "span",
            {},
            (mark.manual ? "Saved at " : "Estimated position · ") +
              clock(mark.seconds),
          ),
          button("Resume from " + clock(mark.seconds), () => open(true), "btn"),
          button("Start over", () => choose(server, true)),
        ),
      );
      note.textContent =
        server.id === "youtube"
          ? "Resume opens the saved time."
          : "Resume opens the player. Seek to the saved time manually.";
    } else open(false);
  }
  function play() {
    if (!ready) {
      pending = true;
      notice.textContent = "Loading servers…";
      return;
    }
    failed.clear();
    const pref = localStorage[preference];
    const first =
      list.find((s) => s.id === pref) || list[Number(pref)] || list[0];
    if (first) choose(first);
    else exhausted();
  }
  async function load() {
    ready = false;
    clearTimeout(toastTimer);
    notice.textContent = "";
    tabs.replaceChildren("Loading servers…");
    try {
      loadError = false;
      const response = await fetch("/api/servers?" + q, {
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw Error("Server list unavailable");
      const result = await response.json();
      if (signal.aborted) return;
      list = result.servers.filter(
        (s) => {
          try { return new URL(s.url).protocol === "https:"; }
          catch { return false; }
        },
      );
      connect(list, signal);
      if (result.healthFallback) toast("Server checks failed. Playback may vary.");
    } catch {
      loadError = true;
      list = [];
    }
    if (signal.aborted) return;
    tabs.replaceChildren();
    buttons.clear();
    for (const s of list) {
      const b = button(s.name, () => {
        failed.delete(s.id);
        choose(s);
      });
      buttons.set(s.id, b);
      tabs.append(b);
    }
    if (playTrailer) {
      const b = button("Trailer", trailer);
      buttons.set("trailer", b);
      tabs.prepend(b);
    }
    ready = true;
    if (pending) play();
  }
  load();
  return { play, stop };
}
