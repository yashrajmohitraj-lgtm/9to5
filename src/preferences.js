import { clearProgress } from "./progress.js";
import { el, button, menu, link } from "./dom.js";
const owned = (k) =>
  /^(cineverse|cv5:[\w.-]+|resume:[\w.-]+:[\w-]+(?::\d+:\d+)?|(?:resume|quality|seen|done|season):[\w.-]+)$/.test(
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
export function preferences() {
  const status = el("p", { role: "status" });
  const set = (msg) => (status.textContent = msg);
  const restore = async (e) => {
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
  };
  const clear = () => {
    if (
      confirm(
        "Clear viewing progress, watched status and searches? Bookmarks will stay.",
      )
    ) {
      for (const k of Object.keys(localStorage))
        if (/^(resume:|seen:|done:|season:|cv5:recent|cv5:search)/.test(k))
          localStorage.removeItem(k);
      location.reload();
    }
  };
  return el(
    "article",
    {},
    el("h2", {}, "Settings"),
    el(
      "div",
      { class: "controls" },
      menu(
        "Theme",
        ["light", "dark", "system"],
        localStorage["cv5:theme"] || "light",
        (v) =>
          (document.documentElement.dataset.theme = localStorage["cv5:theme"] =
            v),
        ["Light", "AMOLED", "System"],
      ),
      el(
        "label",
        {},
        el("input", {
          type: "checkbox",
          checked: localStorage["cv5:next"] === "yes",
          onchange: (e) =>
            (localStorage["cv5:next"] = e.target.checked ? "yes" : "no"),
        }),
        " Autoplay next available episode",
      ),
      button("Export data", backup),
      el(
        "label",
        {},
        "Restore backup",
        el("input", { type: "file", accept: ".json", onchange: restore }),
      ),
      button("Clear Continue Watching", () => {
        if (confirm("Remove saved playback positions on this device?")) {
          clearProgress();
          set("Continue Watching cleared.");
        }
      }),
      button("Clear history", clear),
      link("/studio", "Studio", "btn"),
      link("/list", "My library", "btn"),
    ),
    status,
  );
}
