// Keeps the whole app on the phone, so it opens at once and without a connection. The app is one file.
// The kept copy opens first; a newer one is fetched behind it and opens the next time.
const BOX = 'feral-1'
const KEEP = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(BOX).then((c) => c.addAll(KEEP.map((u) => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => /^feral-\d/.test(k) && k !== BOX).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const r = e.request
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope) || r.url.endsWith('-tall.bin') || r.url.endsWith('-wide.bin')) return // the film keeps itself (src/film.js)
  const key = r.mode === 'navigate' ? './' : r
  e.respondWith(caches.open(BOX).then(async (c) => {
    const kept = await c.match(key)
    const fresh = fetch(r.mode === 'navigate' ? self.registration.scope : r, { cache: 'no-cache' })
      .then(async (a) => { if (a.ok && !a.redirected) await c.put(key, a.clone()); return a })
    if (!kept) return fresh
    e.waitUntil(fresh.catch(() => {}))
    return kept
  }))
})
