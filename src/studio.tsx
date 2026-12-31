import { youtubeId } from "./youtube";
import React, { useState } from "react";
import { Plus, Trash2, Film, MonitorPlay } from "lucide-react";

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
export function Studio({ jump }) {
  const [sources, set] = useState(() => [blank()]),
    [episode, series] = useState(false),
    [publish, mode] = useState(
      () => sessionStorage.getItem("studioTab") === "owner",
    ),
    [error, msg] = useState(""),
    [busy, lock] = useState(false);
  const key = React.useRef(null);
  React.useEffect(() => {
    if (publish) sessionStorage.setItem("studioTab", "owner");
    else sessionStorage.removeItem("studioTab");
  }, [publish]);
  function change(i, patch) {
    set((old) => old.map((s, n) => (i === n ? { ...s, ...patch } : s)));
  }
  async function write(body) {
    const res = await fetch("/api/studio", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key.current.value.trim(),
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
  return (
    <section className="studio">
      <h2>
        <Film /> CineVerse Studio
      </h2>
      <div className="studioTabs">
        {["This device", "Publish · Owner"].map((t, i) => (
          <button
            key={t}
            disabled={busy}
            aria-pressed={publish === !!i}
            onClick={() => {
              mode(!!i);
              msg("");
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <p>
        {publish
          ? "Publish authorized HTTPS streams for everyone. Media URLs will be public. Never include private keys."
          : "Save a video in this browser. Clearing site data removes your copy. Files stay private and are excluded from settings backups."}
      </p>
      {publish && (
        <label>
          Owner key
          <input
            ref={key}
            type="password"
            autoComplete="off"
            placeholder="Cloudflare KV · CineVerse-Studio · OWNER_KEY"
          />
        </label>
      )}
      <form onSubmit={submit}>
        <div className="pair">
          <label>
            Format
            <select
              value={episode ? "tv" : "movie"}
              onChange={(e) => series(e.target.value === "tv")}
            >
              <option value="movie">Movie</option>
              <option value="tv">TV episode</option>
            </select>
          </label>
          <label>
            Release year
            <input
              name="year"
              type="number"
              min="1880"
              max="2100"
              defaultValue={new Date().getFullYear()}
            />
          </label>
        </div>
        {episode && (
          <>
            <label>
              Series name
              <input name="show" maxLength={100} required />
            </label>
            <div className="pair">
              <label>
                Season
                <input
                  name="season"
                  type="number"
                  defaultValue="1"
                  min="1"
                  max="9999"
                  required
                />
              </label>
              <label>
                Episode
                <input
                  name="number"
                  type="number"
                  defaultValue="1"
                  min="1"
                  max="9999"
                  required
                />
              </label>
            </div>
          </>
        )}
        <label>
          {episode ? "Episode title" : "Movie title"}
          <input name="name" required maxLength={140} />
        </label>
        <label>
          Poster URL · optional
          <input name="poster" type="url" placeholder="https://…" />
        </label>
        {sources.map((s, i) => (
          <fieldset key={s.row}>
            <legend>Source {i + 1}</legend>
            {!publish && (
              <label>
                Video file
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  onChange={(e) => change(i, { file: e.target.files[0] })}
                />
              </label>
            )}
            {!publish && s.file ? (
              <p>{s.file.name}</p>
            ) : (
              <>
                <label>
                  YouTube, MP4 or HLS URL
                  <input
                    type="url"
                    required
                    value={s.src}
                    placeholder="https://…"
                    onChange={(e) =>
                      change(i, {
                        src: e.target.value,
                        type: youtubeId(e.target.value)
                          ? "youtube"
                          : /\.m3u8/i.test(e.target.value)
                            ? "hls"
                            : "mp4",
                      })
                    }
                  />
                </label>
                <label>
                  Stream type
                  <select
                    value={s.type}
                    onChange={(e) => change(i, { type: e.target.value })}
                  >
                    <option value="youtube">YouTube embed</option>
                    <option value="mp4">Direct video</option>
                    <option value="hls">HLS playlist</option>
                  </select>
                </label>
              </>
            )}
            {s.type === "youtube" && (publish || !s.file) ? (
              <p>
                Use a video with embedding enabled. YouTube controls quality,
                audio and availability.
              </p>
            ) : (
              <>
                <label>
                  Server
                  <input
                    value={s.server}
                    required
                    maxLength={32}
                    onChange={(e) => change(i, { server: e.target.value })}
                  />
                </label>
                <div className="pair">
                  {["label", "audio"].map((k) => (
                    <label key={k}>
                      {k === "label" ? "Quality" : "Audio"}
                      <input
                        required
                        maxLength={32}
                        list={k + "Choices"}
                        value={s[k]}
                        onChange={(e) => change(i, { [k]: e.target.value })}
                      />
                    </label>
                  ))}
                </div>
              </>
            )}
            {i > 0 && (
              <button
                type="button"
                onClick={() => set(sources.filter((_, j) => j !== i))}
              >
                Remove source
              </button>
            )}
          </fieldset>
        ))}
        <datalist id="labelChoices">
          {["Standard", "480p", "720p", "1080p", "Auto"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </datalist>
        <datalist id="audioChoices">
          {["Original", "Hindi", "English", "Tamil", "Telugu"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </datalist>
        <button
          type="button"
          disabled={
            sources.length >= 24 ||
            sources.some((s) => s.type === "youtube" && (publish || !s.file))
          }
          onClick={() =>
            set([
              ...sources,
              { ...blank(), server: "Server " + (sources.length + 1) },
            ])
          }
        >
          <Plus size={16} /> Add server, quality or language
        </button>
        {publish && (
          <label>
            <input type="checkbox" required /> I have permission to stream this
            content publicly.
          </label>
        )}
        <button className="btn" disabled={busy}>
          {busy
            ? "Saving…"
            : publish
              ? "Publish to CineVerse"
              : "Save to this device"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      <h3>{publish ? "Published titles" : "My videos"}</h3>
      {(publish ? publicData.titles : local).map((t) => (
        <div className="line" key={t.id}>
          <button onClick={() => jump(t)}>
            <MonitorPlay size={18} />{" "}
            {t.episode &&
              t.seriesName + " · S" + t.season + " E" + t.episode + " · "}
            {t.name}
          </button>
          <button
            disabled={busy}
            aria-label={"Remove " + t.name}
            onClick={() => remove(t)}
          >
            <Trash2 size={18} />
          </button>
        </div>
      ))}
    </section>
  );
}
