import assert from "node:assert/strict";
import { timingSafeEqual } from "node:crypto";
import { onRequest } from "../functions/api/studio.js";
crypto.subtle.timingSafeEqual = timingSafeEqual;
const secret = crypto.randomUUID() + crypto.randomUUID();
const store = new Map([["OWNER_KEY", secret]]);
const env = {
  STUDIO: {
    get: async (k, mode) =>
      mode === "json" ? JSON.parse(store.get(k) || "null") : store.get(k),
    put: async (k, v) => store.set(k, v),
  },
};
const origin = "https://example.org";
const call = (body, key = secret) =>
  onRequest({
    env,
    request: new Request(
      origin + "/api/studio",
      body
        ? {
            method: "POST",
            headers: { Origin: origin, Authorization: "Bearer " + key },
            body: JSON.stringify(body),
          }
        : {},
    ),
  });
const item = {
  id: "pub-" + crypto.randomUUID(),
  name: "Test",
  seriesName: "Sample",
  season: 2,
  episode: 1,
  sources: [
    { src: "https://example.org/test.mp4", audio: "Hindi", label: "720p" },
  ],
};
const write = { version: "0", item };
assert.equal((await call(write, "a".repeat(72))).status, 401);
assert.equal(
  (
    await call({
      ...write,
      item: { ...item, sources: [{ src: "javascript:alert(1)" }] },
    })
  ).status,
  400,
);
assert.equal((await call(write)).status, 200);
const catalog = await (await call()).json();
assert.equal(catalog.titles[0].sources[0].audio, "Hindi");
assert.equal(catalog.titles[0].season, 2);
assert.ok(!JSON.stringify(catalog).includes(secret));
assert.equal((await call(write)).status, 409);
assert.equal(
  (await call({ version: catalog.version, remove: item.id })).status,
  200,
);
assert.deepEqual((await (await call()).json()).titles, []);
console.log(
  "PASS studio authorization, source validation, publish, conflicts and removal",
);

const version = (await (await call()).json()).version;
const youtube = {
  ...item,
  sources: [{ type: "youtube", src: "https://youtu.be/UBjdi_JXEng?si=share" }],
};
assert.equal(
  (
    await call({
      version,
      item: {
        ...youtube,
        sources: [
          {
            type: "youtube",
            src: "https://youtube.com.example.org/watch?v=UBjdi_JXEng",
          },
        ],
      },
    })
  ).status,
  400,
);
const added = await (await call({ version, item: youtube })).json();
assert.deepEqual(added.titles[0].sources, [
  { type: "youtube", src: "https://www.youtube.com/watch?v=UBjdi_JXEng" },
]);
console.log("PASS YouTube share links and hostname validation");
const server = {
  id: "test",
  kind: "embed",
  enabled: true,
  name: "Demo",
  movie: "https://video.example/{imdb}",
  tv: null,
};
assert.equal((await call({ server }, "x")).status, 401);
assert.equal((await call({ server })).status, 200);
assert.equal((await call({ server: { id: "test", name: "Alt" } })).status, 200);
assert.equal(
  (await call({ server: { id: "test", enabled: false } })).status,
  200,
);
assert.deepEqual(JSON.parse(store.get("servers")), [
  { ...server, name: "Alt", enabled: false },
]);
for (const movie of [
  "javascript:{imdb}",
  "https://a:b@video.example/{imdb}",
  "http://video.example/{imdb}",
  "https://video.example/{unknown}",
]) {
  assert.equal((await call({ server: { ...server, movie } })).status, 400);
}
assert.deepEqual((await (await call()).json()).titles, added.titles);
console.log(
  "PASS owner registry writes, partial edits, disabling, URL validation, title isolation",
);
