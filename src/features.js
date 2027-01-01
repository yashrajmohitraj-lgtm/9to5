// Each entry is a complete feature from an Internet Archive item marked
// public domain. Verify the edition, runtime and seeking before adding files.
// Keep IDs and variant order stable for existing bookmarks and progress.
function feature({
  id,
  imdb,
  name,
  year,
  genre,
  minutes,
  description,
  cast,
  files,
}) {
  return {
    id,
    imdb,
    name,
    year,
    genre,
    description,
    cast,
    type: "Classic",
    runtime: minutes + " min",
    poster:
      imdb === "tt0032599"
        ? "/posters/tt0032599.jpg"
        : "https://images.metahub.space/poster/small/" + imdb + "/img",
    origin: "https://archive.org/details/" + id,
    sources: files.map(([file, label]) => ({
      label,
      src: "https://archive.org/download/" + id + "/" + file,
    })),
  };
}

export const features = [
  {
    id: "his_girl_friday",
    imdb: "tt0032599",
    name: "His Girl Friday",
    year: 1940,
    genre: ["Comedy", "Romance"],
    minutes: 92,
    description:
      "A newspaper editor has one last scoop for his star reporter before she leaves journalism.",
    cast: ["Cary Grant", "Rosalind Russell"],
    files: [
      ["his_girl_friday.mp4", "Standard"],
      ["his_girl_friday_512kb.mp4", "Data saver"],
    ],
  },
  {
    id: "ThePhantomPlanet",
    imdb: "tt0055294",
    name: "The Phantom Planet",
    year: 1961,
    genre: ["Sci-Fi", "Adventure"],
    minutes: 82,
    description:
      "An astronaut crash-lands on a tiny planet and shrinks to the size of its inhabitants.",
    cast: ["Dean Fredericks", "Coleen Gray"],
    files: [
      ["ThePhantomPlanetPresentedByMoviePowder.mp4", "Standard"],
      ["ThePhantomPlanetPresentedByMoviePowder_512kb.mp4", "Data saver"],
    ],
  },
  {
    id: "The_Triumph_of_Sherlock_Holmes",
    imdb: "tt0027136",
    name: "The Triumph of Sherlock Holmes",
    year: 1935,
    genre: ["Mystery", "Crime"],
    minutes: 79,
    description:
      "A murder in a moated manor draws Holmes and Watson into a case with roots in an American mining town.",
    cast: ["Arthur Wontner", "Ian Fleming"],
    files: [
      ["The_Triumph_of_Sherlock_Holmes.mp4", "Standard"],
      ["The_Triumph_of_Sherlock_Holmes_512kb.mp4", "Data saver"],
    ],
  },
  {
    id: "TheLostWorld1925",
    imdb: "tt0016039",
    name: "The Lost World",
    year: 1925,
    genre: ["Adventure", "Fantasy"],
    minutes: 92,
    description:
      "An expedition reaches a plateau where prehistoric creatures still roam.",
    cast: ["Wallace Beery", "Bessie Love"],
    files: [
      ["TheLostWorld1925_512.mp4", "Standard"],
      ["TheLostWorld1925_256.mp4", "Data saver"],
    ],
  },
  {
    id: "TheGeneral1926",
    imdb: "tt0017925",
    name: "The General",
    year: 1926,
    genre: ["Action", "Comedy"],
    minutes: 79,
    description:
      "A railway engineer chases a stolen locomotive across enemy lines.",
    cast: ["Buster Keaton", "Marion Mack"],
    files: [
      ["The_General_1926_720p_512kb.mp4", "Data saver"],
      ["The_General_1926_720p.mp4", "Higher quality"],
    ],
  },
  {
    id: "TheLittlePrincess1939",
    imdb: "tt0031580",
    name: "The Little Princess",
    year: 1939,
    genre: ["Drama", "Family"],
    minutes: 93,
    description:
      "A boarding school student in London refuses to give up hope when her father goes missing.",
    cast: ["Shirley Temple", "Richard Greene"],
    files: [
      ["TheLittlePrincess1939.mp4", "Standard"],
      ["The_Little_Princess.mp4", "Alternate copy"],
    ],
  },
  {
    id: "TheThiefOfBagdad1924",
    imdb: "tt0015400",
    name: "The Thief of Bagdad",
    year: 1924,
    genre: ["Adventure", "Fantasy"],
    minutes: 140,
    description:
      "A thief sets off on a fantastic quest to prove himself worthy of a princess.",
    cast: ["Douglas Fairbanks", "Julanne Johnston"],
    files: [["TOB1924slim.mp4", "Standard"]],
  },
  {
    id: "TheStranger_0",
    imdb: "tt0038991",
    name: "The Stranger",
    year: 1946,
    genre: ["Thriller", "Mystery"],
    minutes: 91,
    description:
      "An investigator follows a suspect to a quiet town where a schoolteacher is hiding his past.",
    cast: ["Orson Welles", "Edward G. Robinson", "Loretta Young"],
    files: [
      ["The_Stranger.mp4", "Standard"],
      ["The_Stranger_512kb.mp4", "Data saver"],
    ],
  },
  {
    id: "SteamboatBillJr",
    imdb: "tt0019421",
    name: "Steamboat Bill, Jr.",
    year: 1928,
    genre: ["Comedy", "Action"],
    minutes: 69,
    description:
      "A college graduate joins his father's riverboat crew just as a fierce storm approaches.",
    cast: ["Buster Keaton", "Ernest Torrence"],
    files: [["Steamboat_Bill.Jr_512kb.mp4", "Standard"]],
  },
  {
    id: "TheBigTrees",
    imdb: "tt0044420",
    name: "The Big Trees",
    year: 1952,
    genre: ["Western", "Drama"],
    minutes: 89,
    description:
      "A timber prospector finds a community determined to save its redwood forest.",
    cast: ["Kirk Douglas", "Eve Miller"],
    files: [
      ["MoviePowderPresentsTheBigTrees.mp4", "Standard"],
      ["MoviePowderPresentsTheBigTrees_512kb.mp4", "Data saver"],
    ],
  },
  {
    id: "TheTimeofyourLife",
    imdb: "tt0040884",
    name: "The Time of Your Life",
    year: 1948,
    genre: ["Comedy", "Drama"],
    minutes: 101,
    description:
      "In a San Francisco waterfront gathering place, a regular takes an interest in the lives of strangers.",
    cast: ["James Cagney", "William Bendix"],
    files: [
      ["TheTimeofyourLife.mp4", "Standard"],
      ["TheTimeofyourLife_512kb.mp4", "Data saver"],
    ],
  },
  {
    id: "Nosferatu1922",
    imdb: "tt0013442",
    name: "Nosferatu",
    year: 1922,
    genre: ["Horror", "Fantasy"],
    minutes: 92,
    description:
      "An estate agent journeys to Count Orlok's remote castle to arrange a property deal.",
    cast: ["Max Schreck", "Gustav von Wangenheim"],
    files: [
      ["Nosferatu.mp4", "Standard"],
      ["Nosferatu-smaller2.mp4", "Data saver"],
    ],
  },
  {
    id: "TheSnowCreature",
    imdb: "tt0047507",
    name: "The Snow Creature",
    year: 1954,
    genre: ["Sci-Fi", "Adventure"],
    minutes: 71,
    description:
      "A botanical expedition in the Himalayas turns into a search for a legendary creature.",
    cast: ["Paul Langton", "Leslie Denison"],
    files: [
      ["TheSnowCreature.mp4", "Standard"],
      ["TheSnowCreature_512kb.mp4", "Data saver"],
    ],
  },
  {
    id: "TheCourageousAvenger",
    imdb: "tt0026241",
    name: "The Courageous Avenger",
    year: 1935,
    genre: ["Western", "Action"],
    minutes: 58,
    description:
      "A government agent follows the trail of missing gold shipments into the desert.",
    cast: ["Kermit Maynard", "Barbara Worth"],
    files: [
      ["TheCourageousAvenger.mp4", "Standard"],
      ["TheCourageousAvenger_512kb.mp4", "Data saver"],
    ],
  },
].map(feature);
