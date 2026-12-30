self.addEventListener("fetch", (e) => {
  if (e.request.mode === "navigate")
    e.respondWith(
      fetch(e.request).catch(
        () =>
          new Response(
            "CineVerse needs a connection. Please reconnect and refresh.",
            { headers: { "Content-Type": "text/plain" } },
          ),
      ),
    );
});
