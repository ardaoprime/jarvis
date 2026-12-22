'use strict';
// Garde l'appli sur le téléphone : elle s'ouvre tout de suite, et se met à jour pour la fois suivante.
const CACHE = 'jarvis-app-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), page = e.request.mode === 'navigate';
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (!(page || u.pathname === '/server/jarvis/' || /\.(png|webp)$/.test(u.pathname))) return;
  const cle = page ? './' : u.pathname;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const neuve = fetch(e.request).then(async (r) => { if (r.ok && !r.redirected) await cache.put(cle, r.clone()); return r; });
    const gardee = await cache.match(cle);
    if (!gardee) return neuve;
    e.waitUntil(neuve.catch(() => {}));
    return gardee;
  })());
});
