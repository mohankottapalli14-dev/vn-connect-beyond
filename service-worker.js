const CACHE_NAME = "vn-connect-beyond-v1";

const APP_FILES = [
  "/vn-connect-beyond/",
  "/vn-connect-beyond/index.html",
  "/vn-connect-beyond/manifest.json",
  "/vn-connect-beyond/icon-192.png",
  "/vn-connect-beyond/icon-512.png"
];

// Install: Cache essential app files
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

// Activate: Remove old app caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch: Network first, cache fallback
self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Do not cache Supabase API or authentication requests
  if (
    url.hostname.includes("supabase.co") ||
    url.pathname.includes("/auth/")
  ) {
    return;
  }

  // Handle app navigation
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME)
              .then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          return (
            await caches.match(request)
          ) || (
            await caches.match("/vn-connect-beyond/index.html")
          );
        })
    );
    return;
  }

  // Handle static app files
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && url.origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE_NAME)
            .then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        return await caches.match(request) ||
          new Response("Offline - Please connect to the internet.", {
            status: 503,
            headers: { "Content-Type": "text/plain" }
          });
      })
  );
});
