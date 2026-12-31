import { pathFor } from "./routes";
import { serial } from "./serial";
export { serial };
import React, { useState, useEffect } from "react";
import { episodes } from "./streams";
export function sequence(item) {
  return [...serial, ...episodes].filter((e) => e.seriesId === item.seriesId);
}
export function EpisodeNav({ item, jump }) {
  const serial = sequence(item);
  const i = serial.indexOf(item);
  useEffect(() => {
    localStorage["season:" + item.seriesId] = String(item.season);
  }, [item]);
  return (
    <div className="controls">
      <button disabled={!i} onClick={() => jump(serial[i - 1])}>
        ← Prev
      </button>
      <select
        aria-label="Season"
        value={item.season}
        onChange={(e) => jump(serial.find((m) => m.season === +e.target.value))}
      >
        {[...new Set(serial.map((m) => m.season))].map((n) => (
          <option key={n} value={n}>
            Season {n}
          </option>
        ))}
      </select>
      <select
        aria-label="Episode"
        value={i}
        onChange={(e) => jump(serial[+e.target.value])}
      >
        {serial.map(
          (m, n) =>
            m.season === item.season && (
              <option key={m.id} value={n}>
                {localStorage["done:" + m.id] ? "✓ " : ""}E{m.episode} ·{" "}
                {m.name}
              </option>
            ),
        )}
      </select>
      <button
        disabled={i === serial.length - 1}
        onClick={() => jump(serial[i + 1])}
      >
        Next →
      </button>
    </div>
  );
}
const owned = (k) =>
  /^(cineverse|cv5:[\w.-]+|(?:resume|quality|seen|done|season):[\w.-]+)$/.test(
    k,
  );
function backup() {
  const a = document.createElement("a");
  a.download = "CineVerse-backup.json";
  a.href = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          Object.fromEntries(
            Object.keys(localStorage)
              .filter(owned)
              .map((k) => [k, localStorage[k]]),
          ),
        ),
      ],
      { type: "application/json" },
    ),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export function Preferences() {
  const [msg, set] = useState("");
  return (
    <>
      <div className="controls">
        <label>
          Theme{" "}
          <select
            aria-label="Theme"
            defaultValue={localStorage["cv5:theme"] || "light"}
            onChange={(e) => {
              document.documentElement.dataset.theme = localStorage[
                "cv5:theme"
              ] = e.target.value;
            }}
          >
            <option value="light">Light</option>
            <option value="dark">AMOLED</option>
            <option value="system">System</option>
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            defaultChecked={localStorage["cv5:next"] === "yes"}
            onChange={(e) =>
              (localStorage["cv5:next"] = e.target.checked ? "yes" : "no")
            }
          />{" "}
          Autoplay next available episode
        </label>
        <button onClick={backup}>Export data</button>
        <label>
          Restore backup
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              try {
                const f = e.target.files[0];
                if (!f) return;
                if (f.size > 1000000) throw Error();
                const d = JSON.parse(await f.text());
                if (
                  !Object.keys(d).length ||
                  Object.entries(d).some(
                    ([k, v]) =>
                      !owned(k) ||
                      typeof v !== "string" ||
                      (["cineverse", "cv5:recent", "cv5:search"].includes(k) &&
                        !JSON.parse(v).every((x) => typeof x === "string")),
                  )
                )
                  throw Error();
                if (confirm("Merge backup and replace matching preferences?")) {
                  for (const k of Object.keys(d)) localStorage.setItem(k, d[k]);
                  location.reload();
                }
              } catch {
                set("Invalid backup");
              }
            }}
          />
        </label>
        <button
          onClick={() => {
            if (
              confirm(
                "Clear viewing progress, watched status and searches? Bookmarks will stay.",
              )
            ) {
              for (const k of Object.keys(localStorage))
                if (
                  /^(resume:|seen:|done:|season:|cv5:recent|cv5:search)/.test(k)
                )
                  localStorage.removeItem(k);
              location.reload();
            }
          }}
        >
          Clear history
        </button>
      </div>
      {msg}
    </>
  );
}
export function remember(key, value) {
  localStorage[key] = JSON.stringify(
    [
      value,
      ...JSON.parse(localStorage[key] || "[]").filter((x) => x !== value),
    ].slice(0, 20),
  );
}
export function Actions({ item }) {
  const [done, set] = useState(!!localStorage["done:" + item.id]),
    [msg, notify] = useState("Share");
  return (
    <div className="controls">
      <button
        onClick={() => {
          if (done) localStorage.removeItem("done:" + item.id);
          else localStorage["done:" + item.id] = "yes";
          set(!done);
        }}
      >
        {done ? "✓ Watched" : "Mark watched"}
      </button>
      {!item.id?.startsWith("local-") && (
        <button
          onClick={async () => {
            const url = location.origin + pathFor(item);
            try {
              if (navigator.share)
                await navigator.share({ title: item.name, url });
              else {
                await navigator.clipboard.writeText(url);
                notify("Copied!");
              }
            } catch (e) {
              if (e.name !== "AbortError") prompt("Copy link", url);
            }
          }}
        >
          {msg}
        </button>
      )}
      {/^tt\d+$/.test(item.id) && (
        <a
          href={
            "https://www.justwatch.com/in/search?q=" +
            encodeURIComponent(item.name)
          }
          target="_blank"
          rel="noopener"
        >
          Where to watch in India ↗
        </a>
      )}
    </div>
  );
}
export function Spotlight({ items, open }) {
  const [i, slide] = useState(0),
    m = items[i];
  return (
    <section className="spot">
      <div>
        <small>
          NOW SHOWING · {i + 1} / {items.length}
        </small>
        <h2>{m.name}</h2>
        <span>
          {m.year} · {m.genre[0]} · {m.runtime}
        </span>
        <p>{m.description}</p>
        <button className="btn" onClick={() => open(m)}>
          ▶ Play movie
        </button>
        <div className="dots">
          {items.map((f, j) => (
            <button
              key={f.id}
              aria-label={"Feature " + f.name}
              aria-pressed={j === i}
              onClick={() => slide(j)}
            />
          ))}
        </div>
      </div>
      <img
        src={m.poster}
        alt=""
        onError={(e) => (e.currentTarget.src = "logo.svg")}
      />
    </section>
  );
}
