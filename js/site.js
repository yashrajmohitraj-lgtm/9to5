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
export const copy = {
  content: `CineVerse is a discovery and playback index. We do not host, upload or store any video file on our own servers. All video streams are embedded from independent third-party providers, and all metadata, posters and ratings come from the TMDB API.
Because of this, the copyright of every film, series, poster and still belongs to its respective owners — production houses, studios, distributors and their licensors. CineVerse claims no ownership over any of it.
If you are a rights holder and want a title removed, email ${c.contactEmail} with the title, the URL on this site, and proof of rights. We remove the embed within 72 hours of a valid request. Note that removing it from CineVerse does not remove it from the source provider — you must contact them separately.
DMCA / takedown format: (1) your name and contact, (2) the work claimed, (3) exact URLs on this site, (4) statement of good-faith belief, (5) statement under penalty of perjury that the info is accurate and you are authorised to act, (6) signature.
Availability: streams are third-party and can break, buffer, show ads or disappear without notice. CineVerse does not guarantee any title will play. If a server is dead, use the "Report broken" button.
Ads: ads come from third-party networks. We do not control their content.
Metadata: "This product uses the TMDB API but is not endorsed or certified by TMDB."
Fair use: titles, short synopses, ratings and posters are used for identification and commentary.`,
  about: `CineVerse is a free, no-sign-up way to find something to watch. Browse trending titles, read the story, meet the cast, then play — all in the browser. Built and maintained by ${c.name}, an independent developer. Titles and images from TMDB. No accounts, no files on our servers, no subscription. ${c.portfolioUrl ? "Links to the developer's portfolio and contact are in the bar above." : "The developer's contact is in the bar above."}`,
  privacy: `We collect almost nothing. No accounts, no passwords, no email required. Your watchlist, resume positions, theme and ad preferences live in your browser's localStorage and never reach us.
Server logs: our host (Cloudflare) logs IP, user agent, requested URL and timestamp for security and abuse prevention, retained per their policy.
Analytics: Cloudflare Web Analytics — cookieless, no cross-site tracking, no fingerprinting.
Ads: third-party ad networks may set cookies or use local storage to cap frequency and personalise. Their policies apply, not ours.
Embeds: opening a player sends your IP and referrer to that provider.
Contact form: stores the message and the email you type, in our KV store, only to reply.
Your control: clearing site data removes everything local. Email ${c.contactEmail} for deletion of a form submission.
Children: not directed at children under 13. Changes: policy may update; date shown below.`,
  terms: `By using CineVerse you agree: the service is provided as-is, free, with no warranty of availability, quality or accuracy. Video comes from third parties we do not control; downtime, ads, geo-blocks and broken streams are normal and are not a breach.
Permitted: personal, non-commercial viewing; deep-linking to pages; sharing links.
Not permitted: re-hosting the site as your own, scraping at abusive volume, removing attribution, framing the app inside another site's shell.
No accounts, so no account liability. Your saved list is local — clearing browser data deletes it, we cannot restore it.
Ads are the only revenue; blocking them is allowed but unsupported.
Liability: to the maximum extent permitted by law, the operator is not liable for indirect or consequential loss from use of the site. Total liability is capped at ₹0, since the service is free.
Governing law: India. Changes: terms may update; continued use is acceptance.`,
  contact: `Questions, broken servers, DMCA, partnership, or hiring: ${c.contactEmail} — button + short form (name optional, email, message). Replies are manual and usually within a few days. For a rights complaint, use the format on the Content & Copyright page so it does not bounce back.${c.portfolioUrl ? " Developer portfolio: " + c.portfolioUrl + "." : ""}`,
};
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
  const paragraphs = copy[key].split("\n").map(line => {
    const body = esc(line)
      .replace(esc(c.contactEmail), `<a href="${email}">${esc(c.contactEmail)}</a>`)
      .replace("Content &amp; Copyright page", '<a href="/content/">Content &amp; Copyright page</a>')
      .replace(/^([^:]{2,28}:) /, "<strong>$1</strong> ");
    return `<p>${body}</p>`;
  }).join("");
  const updated = key === "privacy" ? '<time datetime="2027-01-02">Updated 2 January 2027</time>' : "";
  return `<section class="prose"><small>CineVerse</small><h1>${pages[key]}</h1>${paragraphs}${updated}${key === "contact" ? `${c.contactEmail ? `<a class="btn" href="${email}">${esc(c.contactEmail)}</a>` : ""}<form id="contact" method="post" action="/api/contact"><label>Name (optional)<input name="name" autocomplete="name" maxlength="100"></label><label>Email<input type="email" name="email" required maxlength="254"></label><label>Message<textarea name="message" maxlength="2000" required></textarea></label><input name="website" hidden tabindex="-1" autocomplete="off"><button class="btn">Send message</button><output role="status"></output></form>` : ""}</section>`;
}
export function card(m) {
  return `<a class="poster" href="${esc(m.href || watchPath(m))}"><div>${m.poster ? `<img loading="lazy" src="${esc(m.poster)}" alt="">` : icon("e02c")}</div><strong>${esc(m.name)}</strong><span>${esc(m.year)} ${m.rating ? " · ★ " + esc(m.rating) : ""}</span></a>`;
}
export function home() {
  const ticker = [
    "Movies",
    "TV Shows",
    "Trailers",
    "Action",
    "Mystery",
    "Sci-Fi",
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
