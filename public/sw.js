// Minimal PWA service worker enabling Android Chrome "Install app / Add to Home Screen"
// without ever blocking or serving stale API data.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Pass through directly to network for instant fresh data and zero stuck caches.
});
