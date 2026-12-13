
const CACHE_NAME = "vn-connect-beyond-v2";

const APP_FILES = [
  "/vn-connect-beyond/",
  "/vn-connect-beyond/index.html",
  "/vn-connect-beyond/manifest.json",
  "/vn-connect-beyond/icon-192.png",
  "/vn-connect-beyond/icon-512.png"
];

// INSTALL
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

// ACTIVATE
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

// FETCH
self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (
    url.hostname.includes("supabase.co") ||
    url.pathname.includes("/auth/")
  ) {
    return;
  }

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

// RECEIVE PUSH NOTIFICATION
self.addEventListener("push", (event) => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
    data = {
      title: "VN - CONNECT BEYOND",
      body: event.data ? event.data.text() : "You have a new notification."
    };
  }

  const title = data.title || "VN - CONNECT BEYOND";

  const options = {
    body: data.body || "You have a new notification.",
    icon: "/vn-connect-beyond/icon-192.png",
    badge: "/vn-connect-beyond/icon-192.png",
    tag: data.type || "vn-notification",
    data: {
      url: data.url || "/vn-connect-beyond/"
    },
    vibrate: [200, 100, 200],
    renotify: true
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// OPEN APP WHEN NOTIFICATION IS TAPPED
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = new URL(
    event.notification.data?.url || "/vn-connect-beyond/",
    self.location.origin
  ).href;

  event.waitUntil(
    clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin)) {
          return client.navigate(targetUrl).then(() => client.focus());
        }
      }

      return clients.openWindow(targetUrl);
    })
  );
});
