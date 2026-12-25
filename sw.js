// Garde seulement les fichiers de l'app pour l'ouvrir sans réseau. Jamais les documents.
const CACHE = 'papiers-app';
const FICHIERS = ['./', 'app.css', 'app.js', 'api.js', 'outils.js', 'manifest.webmanifest', 'icone-192.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('version.json')) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), cle = e.request.mode === 'navigate' ? './' : e.request;
    const reseau = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) cache.put(cle, r.clone()); return r; });
    const vieux = await cache.match(cle);
    if (!vieux) return reseau;
    reseau.catch(() => {});
    return Promise.race([reseau.catch(() => vieux), new Promise((r) => setTimeout(() => r(vieux), 2500))]);
  })());
});
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch { /* message vide */ }
  e.waitUntil(self.registration.showNotification(d.titre || 'Une échéance approche', { body: d.texte || 'Ouvrir Papiers pour voir.', icon: 'icone-192.png', tag: d.id, data: { id: d.id } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const id = e.notification.data?.id;
  e.waitUntil((async () => {
    const [f] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (f) { f.postMessage({ ouvrir: id }); return f.focus(); }
    return self.clients.openWindow('./#d=' + (id || ''));
  })());
});
