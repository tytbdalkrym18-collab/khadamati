// Khadamati PWA service worker.
// Network-first for pages, cache-first for versioned static files, never cache API.
const SW_VERSION = "khadamati-sw-2026-12-30-legend7";
const CACHE = "khadamati-" + SW_VERSION;
const CORE = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-192.png",
  "/icon-maskable-512.png",
  "/apple-touch-icon.png",
  "/logo.svg",
  "/backgrounds-v27.css",
  "/backgrounds/craftsmen.webp",
  "/backgrounds/shops.webp",
  "/backgrounds/city.webp",
  "/backgrounds/world.webp",
  "/backgrounds/study.webp",
  "/backgrounds/time.webp",
  "/backgrounds/protection.webp",
  "/styles.css",
  "/fixes.css",
  "/legend.css",
  "/polish.css",
  "/shops.css",
  "/fixes-v25.js",
  "/legend-v25.js",
  "/shops.js",
  "/positive-ai-v25.js",
  "/lesson-camera.css",
  "/lesson-camera-v25.js",
  "/pro.css",
  "/pro.js",
  "/time-pro.css",
  "/time-pro.js",
  "/security-pro.css",
  "/security-pro-v25.js",
  "/assistant-chat.css",
  "/assistant-chat-v25.js",
  "/growth-v26.css",
  "/growth-v26.js",
  "/shared-sync-v33.js",
  "/avatar-kit.js",
  "/photo-choice-v30.js",
  "/vendor/qrcode.js",
  "/profile-share.css",
  "/worker-share-v26.js",
  "/features-v31.css",
  "/features-v31.js",
  "/requests-v32.css",
  "/requests-v32.js",
  "/offers-v32.css",
  "/offers-v32.js",
  "/performance-v34.css",
  "/live-workers-v28.js",
  "/backgrounds-real-v29.css",
  "/share-kit.js",
  "/audio/welcome-ar.mp3",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.allSettled(CORE.map((url) => cache.add(url)));
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

async function networkFirst(request, fallback) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (_error) {
    const cached = (await cache.match(request, { ignoreSearch: true })) || (fallback ? await cache.match(fallback) : null);
    if (cached) return cached;
    return new Response("Offline", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
  return response;
}

/* PWA background check for the professional time organizer. The page writes
   the plan to IndexedDB; when the browser supports periodic sync we notify even
   if the tab is closed. Browsers without periodic sync still get in-app alerts. */
function timeDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("khadamati-time", 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("plan")) request.result.createObjectStore("plan");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function checkTimePlan() {
  try {
    const db = await timeDb();
    const tx = db.transaction("plan", "readwrite");
    const store = tx.objectStore("plan");
    const plan = await new Promise((resolve) => {
      const req = store.get("current");
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    });
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const current = now.getHours() * 60 + now.getMinutes();
    const toMinutes = (value) => {
      const [h, m] = String(value || "00:00").split(":").map(Number);
      return (h || 0) * 60 + (m || 0);
    };
    let changed = false;
    for (const item of plan) {
      if (!item || item.date !== today || item.done || item.notified) continue;
      const startAt = toMinutes(item.start);
      const endAt = toMinutes(item.end);
      const inWindow = endAt >= startAt
        ? current >= startAt && current <= endAt + 30
        : current >= startAt || current <= (endAt + 30) % 1440;
      if (inWindow) {
        item.notified = true;
        changed = true;
        await self.registration.showNotification("خدماتي · حان الوقت", {
          body: `${item.title} · ${item.start}–${item.end}`,
          icon: "/icon-192.png",
          badge: "/icon-192.png",
          tag: item.id,
          silent: false,
          vibrate: [600, 200, 600, 200, 600],
          actions: [{ action: "done", title: "رني فقت" }, { action: "snooze", title: "زيد 5 دقائق" }],
          data: { url: `/time-organizer?alarm=${encodeURIComponent(item.id)}`, itemId: item.id },
        });
      }
    }
    if (changed) store.put(plan, "current");
    await new Promise((resolve) => { tx.oncomplete = resolve; tx.onerror = resolve; });
    db.close();
  } catch (_error) { /* ignore unsupported browsers */ }
}
self.addEventListener("periodicsync", (event) => {
  if (event.tag === "khadamati-time-check") event.waitUntil(checkTimePlan());
});
self.addEventListener("sync", (event) => {
  if (event.tag === "khadamati-time-check") event.waitUntil(checkTimePlan());
});
async function updateTimeItem(itemId, action) {
  try {
    const db = await timeDb();
    const tx = db.transaction("plan", "readwrite");
    const store = tx.objectStore("plan");
    const plan = await new Promise((resolve) => {
      const req = store.get("current");
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    });
    const item = plan.find((entry) => entry && entry.id === itemId);
    if (item) {
      if (action === "done") {
        item.done = true;
        item.doneAt = new Date().toISOString();
      } else if (action === "snooze") {
        const [hours, mins] = String(item.start || "00:00").split(":").map(Number);
        const next = ((hours || 0) * 60 + (mins || 0) + 5) % 1440;
        item.start = `${String(Math.floor(next / 60)).padStart(2, "0")}:${String(next % 60).padStart(2, "0")}`;
        item.notified = false;
        item.snoozed = Number(item.snoozed || 0) + 1;
      }
      store.put(plan, "current");
    }
    await new Promise((resolve) => { tx.oncomplete = resolve; tx.onerror = resolve; });
    db.close();
  } catch (_error) { /* ignore unsupported browsers */ }
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data && event.notification.data.url || "/time-organizer";
  const itemId = event.notification.data && event.notification.data.itemId;
  const action = event.action || "";
  const openUrl = (action === "done" || action === "snooze") ? "/time-organizer" : url;
  event.waitUntil((async () => {
    if (itemId && (action === "done" || action === "snooze")) {
      await updateTimeItem(itemId, action);
      await self.registration.showNotification("خدماتي · نظم وقتي", {
        body: action === "done" ? "برافو، تسجلت المهمة كاملة." : "غفوة 5 دقائق. رح نعاود ننبهك.",
        icon: "/icon-192.png",
        badge: "/icon-192.png",
        tag: "khadamati-time-action",
        silent: true,
        data: { url: "/time-organizer" },
      });
    }
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of all) {
      if ("focus" in client) { await client.focus(); if ("navigate" in client) client.navigate(openUrl); return; }
    }
    if (self.clients.openWindow) await self.clients.openWindow(openUrl);
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js") return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, "/index.html"));
    return;
  }
  event.respondWith(cacheFirst(request));
});
