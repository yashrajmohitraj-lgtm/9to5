import { el, button, menu, link } from "./dom.js";
import { pathFor } from "./routes.js";
import { youtubeId } from "./youtube.js";
let publicData = { titles: [], version: "0" };
export const additions = [];
let local = [];
let database;
function db() {
  return (database ||= new Promise((resolve, reject) => {
    const req = indexedDB.open("cineverse-local-media", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("titles", { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
}
async function transact(action) {
  const conn = await db();
  return new Promise((resolve, reject) => {
    const tx = conn.transaction("titles", "readwrite");
    const req = action(tx.objectStore("titles"));
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
  });
}
export async function loadStudio() {
  const remote = fetch("/api/studio", {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  }).then((r) => r.json());
  const [a, b] = await Promise.allSettled([
    remote,
    transact((s) => s.getAll()),
  ]);
  if (a.status === "fulfilled" && Array.isArray(a.value?.titles))
    publicData = a.value;
  if (b.status === "fulfilled") local = b.value;
  for (const item of local)
    for (const s of item.sources)
      if (s.file) s.src = URL.createObjectURL(s.file);
  additions.push(...local, ...publicData.titles);
}
let sourceId = 0;
const blank = () => ({
  row: ++sourceId,
  label: "Standard",
  server: "Main",
  audio: "Original",
  src: "",
  type: "mp4",
  file: null,
});
function validUrl(s) {
  const u = new URL(s);
  if (u.protocol !== "https:" || u.password || u.username)
    throw Error("Use a public HTTPS media URL.");
  return u.href;
}
export function studio(
  publish = sessionStorage.getItem("studioTab") === "owner",
) {
  const box = el("section", { class: "studio" });
  function tab(value) {
    sessionStorage.studioTab = value ? "owner" : "local";
    box.replaceWith(studio(value));
  }
  const tabs = el(
    "div",
    { class: "studioTabs" },
    ["This device", "Publish · Owner"].map((x, i) =>
      button(x, () => tab(!!i), "", {
        "aria-pressed": String(publish === !!i),
      }),
    ),
  );
  const input = (name, placeholder, type = "text", attrs = {}) =>
    el("input", {
      name,
      placeholder,
      type,
      "aria-label": placeholder,
      ...attrs,
    });
  const key = input("", "Owner key", "password", {
    required: true,
    autocomplete: "off",
  });
  const form = el("form", { onsubmit: submit });
  const status = el("p", { role: "status" });
  const msg = (value) => (status.textContent = value);
  const lock = (value) =>
    box.querySelectorAll("button").forEach((b) => (b.disabled = value));
  const episodeFields = el("div");
  let episode = false;
  const kind = menu("Type", ["Movie", "Episode"], "Movie", (v) => {
    episode = v === "Episode";
    episodeFields.replaceChildren();
    if (episode)
      episodeFields.append(
        input("show", "Series name", "text", { required: true }),
        input("season", "Season", "number", {
          min: 1,
          value: 1,
          required: true,
        }),
        input("number", "Episode", "number", {
          min: 1,
          value: 1,
          required: true,
        }),
      );
  });
  const rows = el("div"),
    sources = [];
  function add() {
    const source = blank();
    sources.push(source);
    const row = el(
      "fieldset",
      {},
      el("legend", {}, "Video source"),
      menu(
        "Format",
        ["mp4", "hls", "youtube"],
        "mp4",
        (v) => (source.type = v),
      ),
      ["server", "label", "audio", "src"].map((k, i) =>
        input(
          "",
          ["Server", "Quality", "Audio", "HTTPS video or YouTube URL"][i],
          i === 3 ? "url" : "text",
          { value: source[k], oninput: (e) => (source[k] = e.target.value) },
        ),
      ),
      !publish &&
        input("", "Device video", "file", {
          accept: "video/*",
          onchange: (e) => (source.file = e.target.files[0]),
        }),
      button("Remove source", () => {
        if (sources.length > 1) {
          sources.splice(sources.indexOf(source), 1);
          row.remove();
        }
      }),
    );
    rows.append(row);
  }
  add();
  form.append(
    ...(publish ? [key] : []),
    kind,
    input("name", "Title", "text", { required: true }),
    input("year", "Year", "number"),
    input("poster", "Poster URL", "url"),
    episodeFields,
    rows,
    button("+ Add source", add),
    el("button", { class: "btn" }, publish ? "Publish" : "Save on device"),
    status,
  );
  box.append(
    el("h2", {}, "CineVerse Studio"),
    tabs,
    el(
      "p",
      {},
      publish
        ? "Publish only videos you have permission to share."
        : "Local files stay in this browser.",
    ),
    form,
  );
  for (const m of publish ? publicData.titles : local)
    box.append(
      el(
        "div",
        { class: "line" },
        link(pathFor(m), m.name),
        button(publish ? "Unpublish" : "Delete", () => remove(m)),
      ),
    );
  return box;
  async function write(body) {
    const res = await fetch("/api/studio", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key.value.trim(),
      },
      body: JSON.stringify({ ...body, version: publicData.version }),
    });
    const result = await res.json().catch(() => {
      throw Error("Studio service unavailable. Try again later.");
    });
    if (!res.ok) throw Error(result.error || "Publishing failed.");
    publicData = result;
  }
  async function perform(action) {
    lock(true);
    msg("");
    try {
      await action();
      location.reload();
    } catch (e) {
      msg(
        e.name === "QuotaExceededError"
          ? "Not enough browser storage for this video."
          : e.message || "Save failed.",
      );
      lock(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    perform(async () => {
      const name = form.get("name").trim(),
        seriesName = form.get("show")?.trim();
      if (!name || (episode && !seriesName))
        throw Error("Enter a title and series name if applicable.");
      const files = sources.map(({ src, file, row, ...s }) => {
        if (!publish && file) return { ...s, file, type: "mp4" };
        if (!src.trim()) throw Error("Choose a video or enter its HTTPS URL.");
        const video = youtubeId(src);
        if (video) {
          if (sources.length !== 1)
            throw Error(
              "Use one YouTube video per title. Remove extra sources.",
            );
          return {
            type: "youtube",
            src: "https://www.youtube.com/watch?v=" + video,
          };
        }
        if (
          s.type === "youtube" ||
          /(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be)$/.test(
            new URL(src).hostname,
          )
        )
          throw Error("Paste a YouTube video link, not a channel or playlist.");
        return { ...s, src: validUrl(src) };
      });
      if (
        new Set(files.map((s) => JSON.stringify([s.server, s.audio, s.label])))
          .size !== files.length
      )
        throw Error("Give each source a unique server, audio or quality.");
      const video = youtubeId(files[0].src);
      const item = {
        name,
        id: (publish ? "pub-" : "local-") + crypto.randomUUID(),
        type: episode ? "Episode" : "movie",
        genre: [publish ? "Streaming" : "On this device"],
        poster: form.get("poster")
          ? validUrl(form.get("poster"))
          : video
            ? "https://i.ytimg.com/vi/" + video + "/hqdefault.jpg"
            : "./logo.svg",
        runtime: video ? "YouTube" : episode ? "Episode" : "Full movie",
        year: form.get("year"),
        sources: files,
        ...(episode
          ? {
              seriesName,
              seriesId:
                (publish ? "show-" : "device-") +
                encodeURIComponent(seriesName.toLowerCase()),
              season: +form.get("season"),
              episode: +form.get("number"),
            }
          : {}),
      };
      if (publish) await write({ item });
      else {
        if (
          episode &&
          local.some(
            (t) =>
              t.seriesId === item.seriesId &&
              t.season === item.season &&
              t.episode === item.episode,
          )
        )
          throw Error("That episode already exists.");
        await transact((s) => s.put(item));
      }
    });
  }
  function remove(item) {
    if (
      confirm(
        (publish ? "Unpublish " : "Remove from this device ") + item.name + "?",
      )
    )
      perform(() =>
        publish
          ? write({ remove: item.id })
          : transact((s) => s.delete(item.id)),
      );
  }
}
