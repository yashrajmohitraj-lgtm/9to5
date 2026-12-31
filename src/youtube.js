// Only accept individual videos from YouTube hosts. Drop share/tracking parameters.
export function youtubeId(value) {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password || u.port)
      return null;
    const host = u.hostname.replace(/^(www|m|music)\./, "");
    let id;
    if (host === "youtu.be") id = u.pathname.slice(1);
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      id =
        u.pathname === "/watch"
          ? u.searchParams.get("v")
          : u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)\/?$/)?.[1];
    }
    return /^[\w-]{11}$/.test(id || "") ? id : null;
  } catch {
    return null;
  }
}

export const embedded = (m) => youtubeId(m?.sources?.[0]?.src);
export const hindiFilms = [
  [
    "UBjdi_JXEng",
    "Dangerous Khiladi (Julayi)",
    2012,
    "Goldmines",
    "Hindi dubbed",
    "Action",
  ],
  ["ACUscDq-s_w", "Dosti", 1964, "TVNXT Hindi", "Hindi", "Drama"],
].map(([video, name, year, channel, language, genre]) => ({
  id: "yt-" + video,
  name,
  year,
  type: "movie",
  genre: [language, genre],
  poster: "https://i.ytimg.com/vi/" + video + "/hqdefault.jpg",
  runtime: language + " · YouTube",
  description: "Full movie from " + channel + " on YouTube.",
  sources: [
    { type: "youtube", src: "https://www.youtube.com/watch?v=" + video },
  ],
}));
