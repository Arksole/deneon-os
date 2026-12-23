// Deneon OS · service worker: guarda l'aplicació per obrir-la ràpid i instal·lar-la.
// Les dades (Supabase) sempre es demanen a la xarxa: no es guarden aquí.
const VERSION = 'deneon-os-v2';
const SHELL = ['./', 'index.html', 'config.js', 'vendor/supabase-2.119.0.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // xarxa primer (per tenir sempre l'última versió); si no hi ha connexió, la còpia guardada
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});

// Avisos al mòbil: arriben encara que l'app estigui tancada
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'Deneon OS', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Deneon OS', {
    body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: d.tag || undefined, renotify: !!d.tag,
    data: { url: d.url || './' }, lang: 'ca'
  }));
});
// En tocar l'avís: s'obre l'app (o es porta al davant) i es mostra la comanda, el pressupost o el material
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  const obre = new URL(url).searchParams.get('obre');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(L => {
    const w = L.find(c => c.url.startsWith(self.registration.scope));
    if (w) { if (obre) w.postMessage({ obre }); return w.focus(); }
    return self.clients.openWindow(url);
  }));
});
