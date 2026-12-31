import data from "../catalog.json";
import collections from "./collections.json";
import { features } from "./features.js";
import { serial } from "./serial.js";
import { hindiFilms } from "./youtube.js";
import { films } from "./films.js";
import { pathFor } from "./routes.js";
export const listings = new Map(
  [
    ...data,
    ...collections,
    ...features,
    ...serial,
    ...films,
    ...hindiFilms,
  ].map((m) => [pathFor(m), m]),
);
