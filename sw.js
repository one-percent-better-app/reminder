// Damit die App auch ohne Internet startet: neueste Version laden, nach 3 Sekunden oder offline die gespeicherte nehmen.
const CACHE = 'klartext';
const FILES = ['./', 'style.css', 'app.js', 'erinnern.js', 'rueckblick.js', 'sprache.js', 'start.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const net = fetch(e.request).then(async r => {
    if (r.ok) { const c = await caches.open(CACHE); await c.put(e.request, r.clone()); }
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  const saved = async () => (await caches.match(e.request, { ignoreSearch: true }))
    || (e.request.mode === 'navigate' ? await caches.match('./') : undefined);
  const slow = new Promise(ok => setTimeout(ok, 3000)).then(saved).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(async () => (await saved()) || Response.error()));
});
