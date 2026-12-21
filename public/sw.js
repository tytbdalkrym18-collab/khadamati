// Khadamati PWA service worker.
// Goal: never cache anything, so the app can NEVER get stuck on a stale/old build.
// It also takes over and deletes caches left behind by any older service worker.
const SW_VERSION = "khadamati-sw-2026-12-21-ai2";

// Activate the new worker right away instead of waiting for every tab to close.
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

// On activation: wipe every cache (including ones from the old Replit worker),
// then take control of all open pages so users get fresh files immediately.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      } catch (_e) {
        /* ignore */
      }
      await self.clients.claim();
    })()
  );
});

// Pass every request straight to the network. No caching = no stale page, no update loop.
self.addEventListener("fetch", () => {
  /* network only — intentionally does not call respondWith() */
});
