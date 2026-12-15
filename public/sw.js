// Garde le site en mémoire : le mode « un seul téléphone » marche sans réseau.
const CACHE = 'fond-du-bus-1';
const FICHIERS = [
  '/', '/style.css', '/manifest.webmanifest', '/icons/icone.svg', '/icons/icone-192.png',
  '/vendor/preact-htm.js', '/js/app.js', '/js/ui.js', '/js/liaison.js',
  '/js/jeux/index.js', '/js/jeux/mots.js', '/js/jeux/texte.js', '/js/jeux/commun.js', '/js/jeux/pieges.js', '/js/jeux/unique.js',
  '/js/ecrans/accueil.js', '/js/ecrans/reglages.js', '/js/ecrans/local.js', '/js/ecrans/salon.js',
  '/js/ecrans/pieges.js', '/js/ecrans/pieges-local.js', '/js/ecrans/unique.js', '/js/ecrans/unique-local.js',
  '/fonts/doto-latin-full-normal.woff2', '/fonts/barlow-latin-400-normal.woff2', '/fonts/barlow-latin-500-normal.woff2',
  '/fonts/barlow-latin-600-normal.woff2', '/fonts/barlow-semi-condensed-latin-600-normal.woff2', '/fonts/barlow-semi-condensed-latin-700-normal.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});

// Réseau d'abord (pour avoir la dernière version), mémoire au bout de 2,5 s ou sans réseau.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname === '/sante') return;
  const cle = e.request.mode === 'navigate' ? '/' : e.request;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const garde = await cache.match(cle);
    const reseau = fetch(e.request).then((r) => {
      if (r.ok) cache.put(cle, r.clone());
      return r;
    });
    if (!garde) return reseau;
    reseau.catch(() => {});
    return Promise.race([reseau.then((r) => (r.ok ? r : garde)).catch(() => garde), new Promise((ok) => setTimeout(ok, 2500, garde))]);
  })());
});
