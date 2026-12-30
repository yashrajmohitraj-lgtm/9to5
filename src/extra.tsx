import React, { useState, useEffect } from "react";
import { streams } from "./films";
const files = [
  "superman_the_mad_scientist/Superman-01-The_Mad_Scientist.mp4",
  "superman_mechanical_monsters/superman_mechanical_monsters.mp4",
  "superman_billion_dollar_limited/billion_dollar_limited.mp4",
  "superman_electric_earthquake/superman_electric_earthquake_512kb.mp4",
  "superman_volcano/Superman-08-Volcano.mp4",
  "superman_terror_on_the_midway/Superman-09-Terror_on_the_Midway.mp4",
  "TheLittlePrincess1939/TheLittlePrincess1939.mp4",
  "TheThiefOfBagdad1924/TOB1924-512.mp4",
];
const titles = [
  "The Mad Scientist",
  "The Mechanical Monsters",
  "Billion Dollar Limited",
  "Electric Earthquake",
  "Volcano",
  "Terror on the Midway",
  "The Little Princess",
  "The Thief of Bagdad",
];
export const additions = files.map((path, i) => {
  const id = path.split("/")[0],
    episode = [1, 2, 3, 7, 8, 9][i];
  streams[id] = "https://archive.org/download/" + path;
  return {
    id,
    episode,
    name: titles[i],
    type: "Classic",
    year: [1941, 1941, 1942, 1942, 1942, 1942, 1939, 1924][i],
    genre: [episode ? "Animation" : i === 6 ? "Drama" : "Adventure"],
    runtime: [10, 10, 8, 9, 8, 8, 93, 140][i] + " min",
    poster: episode
      ? "https://archive.org/services/img/" + id
      : "https://images.metahub.space/poster/small/" +
        (i === 6 ? "tt0031580" : "tt0015400") +
        "/img",
    description: episode
      ? "Superman · Theatrical short " + episode + " · Fleischer Studios"
      : i === 6
        ? "A boarding school student in London refuses to give up hope when her father goes missing."
        : "A thief sets off on a fantastic quest to prove himself worthy of a princess.",
  };
});
export const serial = additions.slice(0, 6);
export function EpisodeNav({ item, jump }) {
  const i = serial.indexOf(item);
  return (
    <div className="controls">
      <button disabled={!i} onClick={() => jump(serial[i - 1])}>
        ← Prev
      </button>
      <select
        aria-label="Episode"
        value={i}
        onChange={(e) => jump(serial[+e.target.value])}
      >
        {serial.map((m, n) => (
          <option key={m.id} value={n}>
            {localStorage["done:" + m.id] ? "✓ " : ""}E{m.episode} · {m.name}
          </option>
        ))}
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
      <button
        onClick={async () => {
          const url =
            location.origin +
            location.pathname +
            "#title/" +
            encodeURIComponent(item.id);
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
