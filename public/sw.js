// Service worker PWA:
// - HTML / navigasi ("/"): Network-First (selalu ambil versi terbaru Vercel saat online, fallback cache saat offline)
// - Aset ber-hash (/_next/static/): Cache-First (aman karena nama file berubah tiap build baru)
const CACHE = "minijogja-v2";
const STATIC_SHELL = ["/manifest.webmanifest", "/icon.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(STATIC_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  // Navigasi HTML ("/"): selalu coba jaringan dulu agar deploy baru Vercel langsung tampil
  if (req.mode === "navigate" || url.pathname === "/") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req)),
    );
    return;
  }

  // Aset statis ber-hash / manifest / ikon: cache-first
  if (url.pathname.startsWith("/_next/static/") || STATIC_SHELL.includes(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});
