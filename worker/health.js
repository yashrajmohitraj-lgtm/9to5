export async function check(env) {
  const list = await env.STUDIO.get("servers", "json");
  const result = { checkedAt: Date.now(), servers: {} };
  await Promise.all(
    list
      .filter((s) => s.enabled)
      .map(async (s) => {
        const template =
          s.id === "archive"
            ? "https://archive.org/embed/his_girl_friday"
            : s.id === "youtube"
              ? "https://www.youtube-nocookie.com/embed/ACUscDq-s_w"
              : s.movie || s.tv;
        if (!template?.startsWith("https://")) return;
        const url = template
          .replaceAll("{tmdb}", s.movie ? "27205" : "1396")
          .replaceAll("{imdb}", s.movie ? "tt1375666" : "tt0903747")
          .replaceAll("{season}", "1")
          .replaceAll("{episode}", "1");
        try {
          const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
          const bytes = await r.arrayBuffer();
          result.servers[s.id] =
            r.status === 200 &&
            bytes.byteLength > 2048 &&
            !/not found|404/i.test(new TextDecoder().decode(bytes))
              ? "up"
              : "down";
        } catch {
          result.servers[s.id] = "down";
        }
      }),
  );
  await env.STUDIO.put("server_health", JSON.stringify(result), {
    expirationTtl: 5400,
  });
}
export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(check(env));
  },
};
