import { config as c } from "./config.js";
import { watchPath } from "./media.js";
export const esc = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const icon = (n) => `<i aria-hidden="true">&#x${n};</i>`;
const brand = `<a class="brand" href="/"><img src="/logo.svg" alt="" width="36" height="36">Cine<span>Verse</span></a>`;
const open = `<a class="btn" href="/app/">Open App ${icon("e5c8")}</a>`;
export const pages = {
  about: "About",
  privacy: "Privacy Policy",
  terms: "Terms of Use",
  content: "Content & Copyright",
  contact: "Contact",
};
export const copy = {};
const email = `mailto:${esc(c.contactEmail)}`;
const nav = [
  ["/app/", "Home", "e88a"],
  ["/movies", "Movies", "e02c"],
  ["/tv", "TV", "e333"],
  ["/search", "Search", "e8b6"],
  ["/list", "List", "e866"],
  ["/settings", "Settings", "e8b8"],
];
export function shell(body, path) {
  const app =
    nav.some(([u]) => path === u) ||
    /^\/(watch|studio|movie|tv)\//.test(path + "/");
  const links = nav
    .map(
      ([url, name, i]) =>
        `<a href="${url}" ${path === url ? 'aria-current="page"' : ""}>${icon(i)}${name}</a>`,
    )
    .join("");
  return `<header><div class="wrap line">${brand}<nav><a href="/#start">Start</a><a href="/#how">How it works</a><a href="/#faq">FAQ</a><a href="/about/">About</a></nav><div class="line"><button id="theme" aria-label="Toggle theme">${icon("e518")}</button>${open}</div></div></header>
<div class="dev"><div class="wrap line"><div class="line"><b class="avatar">${esc(
    c.name
      .split(" ")
      .map((w) => w[0])
      .join("") || "CV",
  )}</b><div><strong>By ${esc(c.name || "CineVerse")}</strong><small>Game · Web · App Developer</small></div></div><div class="line">${c.portfolioUrl ? `<a href="${esc(c.portfolioUrl)}" target="_blank" rel="noopener">Portfolio ↗</a>` : ""}${c.contactEmail ? `<a href="${email}?subject=CineVerse%20project%20enquiry">Hire me</a><a aria-label="Email" href="${email}">${icon("e0be")}</a>` : '<a href="/contact/">Contact</a>'}</div></div></div>
${app ? `<nav class="appnav">${links}</nav>` : ""}<main id="start">${body}</main>
<footer><div class="wrap"><div class="line">${brand}<nav>${Object.entries(pages)
    .map(([k, v]) => `<a href="/${k}/">${v}</a>`)
    .join(
      "",
    )}</nav></div><div class="credit"><a href="https://www.themoviedb.org/"><img alt="TMDB" width="88" height="24" src="/fonts/tmdb.svg"></a>This product uses the TMDB API but is not endorsed or certified by TMDB</div></div></footer>`;
}
export function legal(key) {
  return `<section class="prose"><small>CineVerse</small><h1>${pages[key]}</h1><p>${esc(copy[key] || "Page text pending review.")}</p>${key === "contact" ? `${c.contactEmail ? `<a class="btn" href="${email}">${esc(c.contactEmail)}</a>` : ""}<form id="contact"><label>Email<input type="email" name="email" required maxlength="254"></label><label>Message<textarea name="message" maxlength="2000" required></textarea></label><input name="website" hidden tabindex="-1" autocomplete="off"><button class="btn">Send message</button><output role="status"></output></form>` : ""}</section>`;
}
export function card(m) {
  return `<a class="poster" href="${esc(m.href || watchPath(m))}"><div>${m.poster ? `<img loading="lazy" src="${esc(m.poster)}" alt="">` : icon("e02c")}</div><strong>${esc(m.name)}</strong><span>${esc(m.year)} ${m.rating ? " · ★ " + esc(m.rating) : ""}</span></a>`;
}
export function home() {
  const ticker = [
    "Movies",
    "TV Shows",
    "Trailers",
    "Classics",
    "New releases",
    "Top rated",
  ]
    .map((x) => `<span>${x} ✦</span>`)
    .join("");
  const block = (id, kicker, heading, content) =>
    `<section id="${id}" class="rv"><small>${kicker}</small><h2>${heading}</h2>${content}</section>`;
  const grid = (items) =>
    `<div class="tiles">${items.map(([a, b, d]) => `<div><b>${a}</b><h3>${b}</h3>${d ? `<p>${d}</p>` : ""}</div>`).join("")}</div>`;
  return `<section class="hero">${["e02c", "e838", "e333", "e913", "e51c", "e037"].map((i, j) => `<span class="float f${j}">${icon(i)}</span>`).join("")}
<div class="sticker">✦ &nbsp; Free · No sign-up</div><h1>Cine<em>Verse</em></h1><p>Your pocket guide to movies and TV shows.<br>Find your next favourite, one story at a time.</p>
<a class="launch" href="/app/"><b>${icon("eb9b")}</b><span>Open App<small>Explore movies &amp; TV shows</small></span><b>${icon("e5c8")}</b></a></section>
<div class="ticker" aria-hidden="true"><div>${ticker.repeat(4)}</div></div>
${block(
  "about",
  "About CineVerse",
  "Your next <em>watch</em>",
  "<p>Browse trending films, check the cast, or jump straight to an episode. Keep a shortlist for movie night and pick up where you left off on this device.</p>" +
    grid([
      ["2", "Catalogs"],
      ["1", "Watchlist"],
      ["0", "Sign-ups"],
      ["2", "Themes"],
    ]),
)}
${block(
  "how",
  "How it works",
  "Three easy <em>steps</em>",
  grid([
    [
      "01",
      "Open the app",
      "Go straight to the catalog without creating an account.",
    ],
    [
      "02",
      "Find a title",
      "Search by name or explore a genre. Check the trailer before you decide.",
    ],
    [
      "03",
      "Press play",
      "Choose an available source or save the title for later.",
    ],
  ]),
)}
${block(
  "features",
  "Features",
  "Made for <em>movie nights</em>",
  grid([
    [icon("e8b6"), "Quick search", "See matches as you type."],
    [icon("e866"), "Your list", "Save films on this device."],
    [icon("e333"), "Episode guide", "Browse seasons in order."],
    [icon("e037"), "Bookmarks", "Save the time for next time."],
  ]),
)}
${block(
  "faq",
  "FAQ",
  "Common <em>questions</em>",
  [
    ["Do I need an account?", "No. Open the app to start browsing."],
    [
      "Is CineVerse free?",
      "Browsing is free. External providers have their own terms and availability.",
    ],
    [
      "Where is my list stored?",
      "This browser saves your list. Clearing site data removes it.",
    ],
    [
      "What if a player stops working?",
      "Choose Report broken to try another available source.",
    ],
    [
      "Can I switch themes?",
      "Use the sun button in the header to switch between light and dark.",
    ],
  ]
    .map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`)
    .join(""),
)}
${block("cta", "CineVerse", "Ready to <em>explore?</em>", open)}`;
}
