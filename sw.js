const CACHE = "nagano-tt-v1";
const CORE = ["./index.html", "./apple-touch-icon.png", "./icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  const isDoc = e.request.mode === "navigate" || url.pathname === "/" || url.pathname.endsWith("/index.html");
  if (!isDoc) return;
  if (url.searchParams.has("v")) {
    // Refresh button: always fetch the newest page and update the cache.
    e.respondWith(
      fetch(e.request).then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put("./index.html", copy));
        return r;
      })
    );
    return;
  }
  // Instant launch: serve the cached page first, update it in the background.
  e.respondWith(
    caches.match("./index.html").then((cached) => {
      const net = fetch(e.request).then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put("./index.html", copy));
        return r;
      }).catch(() => cached);
      return cached || net;
    })
  );
});
