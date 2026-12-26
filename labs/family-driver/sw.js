/* Lets the installed app open without a signal. The network always wins when it answers,
   so a new version shows up on the next load. Only this folder's files and the fonts are kept. */
const KEEP = 'car-care-v1';
const mine = url => url.origin === location.origin && (url.pathname.startsWith('/labs/family-driver/') || url.pathname.startsWith('/fonts/'));

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !mine(url)) return;
  e.respondWith((async () => {
    const kept = await caches.open(KEEP);
    try {
      const res = await fetch(e.request);
      if (res.ok) await kept.put(url.pathname, res.clone());
      return res;
    } catch (err) {
      const old = await kept.match(url.pathname);
      if (old) return old;
      throw err;
    }
  })());
});
