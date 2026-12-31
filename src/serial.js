const files = [
  "superman_the_mad_scientist/Superman-01-The_Mad_Scientist_512kb.mp4",
  "superman_mechanical_monsters/superman_mechanical_monsters.mp4",
  "superman_billion_dollar_limited/billion_dollar_limited.mp4",
  "superman_electric_earthquake/superman_electric_earthquake_512kb.mp4",
  "superman_volcano/Superman-08-Volcano_512kb.mp4",
  "superman_terror_on_the_midway/Superman-09-Terror_on_the_Midway_512kb.mp4",
];
const titles = [
  "The Mad Scientist",
  "The Mechanical Monsters",
  "Billion Dollar Limited",
  "Electric Earthquake",
  "Volcano",
  "Terror on the Midway",
];
export const serial = files.map((path, i) => {
  const id = path.split("/")[0],
    episode = [1, 2, 3, 7, 8, 9][i];
  return {
    id,
    episode,
    seriesName:"Superman",
    seriesId: "superman-shorts",
    season: 1,
    name: titles[i],
    type: "Episode",
    year: i < 2 ? 1941 : 1942,
    genre: ["Animation"],
    runtime: [10, 10, 8, 9, 8, 8][i] + " min",
    poster: "https://archive.org/services/img/" + id,
    origin: "https://archive.org/details/" + id,
    sources: [{ src: "https://archive.org/download/" + path }],
    description:
      "Superman · Theatrical short " + episode + " · Fleischer Studios",
  };
});
