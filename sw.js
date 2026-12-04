/* Aélysthèque — service worker minimal.
   Rôle : rendre l'application installable et ouvrir la dernière version connue si le réseau coupe.
   Il ne touche JAMAIS aux données (Supabase), à l'admin, à la vérification ni à config.js. */
const CACHE = 'aelys-v1';
const PRECACHE = ['/index.html', '/fonts/fonts.css', '/fonts/dm-sans-002a94d0.woff2', '/fonts/playfair-display-61a96359.woff2', '/wallpaper.jpg', '/icon-192.png'];
const NEVER = /^\/(admin\.html|verif\.html|config\.js|sw\.js)$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || NEVER.test(url.pathname)) return;   // le reste passe tel quel
  const isPage = req.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html';
  if (isPage) {                                   // page d'accueil : toujours la plus récente, sinon la dernière connue
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('/index.html', copy)); }
      return res;
    }).catch(() => caches.match('/index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {   // fichiers fixes : cache d'abord, mis à jour en arrière-plan
    const net = fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});
