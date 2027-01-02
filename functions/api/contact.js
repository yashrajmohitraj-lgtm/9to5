export async function onRequestPost({ env, request }) {
  const error = (status) =>
    Response.json(
      { error: "Check your email and message or try again later." },
      { status },
    );
  if (request.headers.get("Origin") !== new URL(request.url).origin)
    return error(403);
  if (
    !request.headers.get("Content-Type")?.startsWith("application/json") ||
    Number(request.headers.get("Content-Length")) > 12000
  )
    return error(400);
  try {
    const { name = "", email, message, website } = await request.json();
    if (
      website ||
      typeof name !== "string" ||
      name.length > 100 ||
      typeof email !== "string" ||
      typeof message !== "string" ||
      !/^\S+@[^@\s]+\.\S+$/.test(email) ||
      email.length > 254 ||
      !message.trim() ||
      message.length > 2000
    )
      return error(400);
    const time = new Date().toISOString();
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(
        (request.headers.get("CF-Connecting-IP") || email) + time.slice(0, 13),
      ),
    );
    const key = "limit:" + Array.from(new Uint8Array(hash)).join("-");
    if (await env.STUDIO.get(key)) return error(429);
    await env.STUDIO.put(key, "1", { expirationTtl: 60 });
    await env.STUDIO.put(
      "contact:" + time + ":" + crypto.randomUUID(),
      JSON.stringify({ email, message: name.trim() ? name.trim() + "\n\n" + message.trim() : message.trim(), time }),
      { expirationTtl: 7776000 },
    );
    return Response.json({ ok: true }, { status: 201 });
  } catch {
    return error(400);
  }
}
