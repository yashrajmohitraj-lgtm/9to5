export const films = [
  ["Spring", "WhWc3b3KhnY", "Fantasy", 2019],
  ["Big Buck Bunny", "YE7VzlLtp-4", "Comedy", 2008],
  ["Sintel", "eRsGyueVLvQ", "Fantasy", 2010],
  ["Tears of Steel", "R6MlUcmOul8", "Sci-fi", 2012],
  ["Agent 327: Operation Barbershop", "mN0zPOpADL4", "Action", 2017],
  ["Caminandes 3: Llamigos", "SkVqJ1SGeL0", "Comedy", 2016],
  ["Elephants Dream", "TLkA0RELQ1g", "Sci-fi", 2006],
  ["Cosmos Laundromat", "Y-rmzh0PI3c", "Fantasy", 2015],
].map(([name, id, g, year]) => ({
  name,
  id,
  genre: [g],
  year,
  type: "Short",
  poster: "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg",
  sources:
    id === "YE7VzlLtp-4"
      ? [{ src: "https://media.w3.org/2010/05/bunny/movie.mp4" }]
      : undefined,
}));
