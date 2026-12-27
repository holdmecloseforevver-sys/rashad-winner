/* Rashad Assistant — service worker: offline shell */
const VERSION = "rw-v11";
const SCOPE = self.registration.scope;
const SHELL = [
  "./index.html",
  "./manifest.webmanifest"
].map(p => new URL(p, SCOPE).href);
const INDEX = new URL("./index.html", SCOPE).href;

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(VERSION);
        cache.put(INDEX, fresh.clone());
        return fresh;
      } catch (e) {
        return (await caches.match(INDEX)) || (await caches.match(req)) || new Response("offline", { status: 503 });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) return cached;
    try {
      const resp = await fetch(req);
      if (resp && resp.ok) {
        const cache = await caches.open(VERSION);
        cache.put(req, resp.clone());
      }
      return resp;
    } catch (e) {
      return new Response("", { status: 504 });
    }
  })());
});
