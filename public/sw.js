const STATIC_CACHE = "iaf-prep-static-v7";

const PRECACHE_URLS = [
  "/offline.html",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

function isLocalHostname(hostname) {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]"
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(STATIC_CACHE);
        await Promise.all(
          PRECACHE_URLS.map((u) =>
            cache.add(new Request(u, { cache: "reload" })).catch(() => {})
          )
        );
      } finally {
        await self.skipWaiting();
      }
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key !== STATIC_CACHE &&
                (key.startsWith("iaf-") ||
                  key.startsWith("workbox-") ||
                  key.startsWith("next-"))
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API, health-check, auth, or Next HMR endpoints.
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/_next/webpack-hmr")
  ) {
    return;
  }

  // On localhost, always prefer fresh static chunks so rebuilds never serve stale JS/CSS.
  if (isLocalHostname(url.hostname) && url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      fetch(req).catch(async () => {
        const cached = await caches.match(req);
        return cached || Response.error();
      })
    );
    return;
  }

  // Always network-first for manifest and offline fallback page so updates take effect cleanly.
  if (
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/offline.html"
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        try {
          const response = await fetch(new Request(req.url, { cache: "no-store" }));
          if (response.ok) {
            await cache.put(req, response.clone());
          }
          return response;
        } catch {
          const cached = await cache.match(req);
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // Production hashed Next chunks & app icons: cache-first with safe update.
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/")
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;

        const response = await fetch(req);
        if (response.ok) {
          await cache.put(req, response.clone());
        }
        return response;
      })
    );
    return;
  }

  // Navigation requests: strictly verify reachability via /api/health before falling back to /offline.html.
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return await fetch(req);
        } catch {
          // Transient error or redirect quirk check: confirm server reachability via /api/health
          try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 5000);
            const healthRes = await fetch("/api/health", {
              cache: "no-store",
              headers: { Accept: "application/json" },
              signal: controller.signal,
            });
            clearTimeout(timer);
            if (healthRes.ok || healthRes.status > 0) {
              return await fetch(
                new Request(req.url, {
                  method: "GET",
                  cache: "no-store",
                  credentials: "same-origin",
                })
              );
            }
          } catch {
            // Confirmed unreachable
          }

          const offlinePage = await caches.match("/offline.html");
          return (
            offlinePage ||
            new Response(
              "<h1>Connection Interrupted</h1><p>Please retry once connected.</p>",
              {
                status: 503,
                headers: { "Content-Type": "text/html; charset=utf-8" },
              }
            )
          );
        }
      })()
    );
  }
});

// Web Push Notification + Automatic PWA Catalog Refresh Signal
self.addEventListener("push", (event) => {
  let payload = {
    title: "IAF Prep · New Examination Published",
    body: "A new examination is now live on the portal.",
    url: "/tests",
    examId: null,
    tag: "iaf-exam-published",
  };

  try {
    if (event.data) {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    }
  } catch {
    if (event.data) {
      payload.body = event.data.text() || payload.body;
    }
  }

  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of windowClients) {
        client.postMessage({
          type: "EXAM_CATALOG_UPDATED",
          examId: payload.examId || null,
        });
      }

      await self.registration.showNotification(payload.title, {
        body: payload.body,
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-192.png",
        tag: payload.tag || "iaf-exam-published",
        data: { url: payload.url || "/tests", examId: payload.examId || null },
      });
    })()
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/tests";

  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of allClients) {
        if ("focus" in client) {
          await client.focus();
          if ("navigate" in client) {
            await client.navigate(targetUrl);
          }
          return;
        }
      }
      if (self.clients.openWindow) {
        await self.clients.openWindow(targetUrl);
      }
    })()
  );
});
