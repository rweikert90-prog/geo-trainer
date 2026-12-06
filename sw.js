// Geo-Trainer Service Worker: App und Daten auch offline nutzbar.
// Eigene Dateien: erst Netz (immer aktuell), bei Funkloch aus dem Speicher.
// Bibliotheken und Schriften: aus dem Speicher, im Hintergrund aktualisiert.
const CACHE = 'geo-trainer-v2';
const CORE = ['./', 'index.html', 'css/style.css', 'js/app.js', 'manifest.webmanifest', 'icon.svg',
  'data/countries.json', 'data/topics.json', 'data/learning_paths.json', 'data/fixed_questions.json', 'data/iso_numeric.json'];
const LIBS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
  } else if (LIBS.includes(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
