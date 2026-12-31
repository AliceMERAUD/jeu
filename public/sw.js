// Garde le site en mémoire : le mode « un seul téléphone » marche sans réseau.
const CACHE = 'fou-du-bus-80';
const FICHIERS = [
  '/', '/style.css', '/manifest.webmanifest', '/icons/icone.svg', '/icons/icone-192.png',
  '/vendor/preact-htm.js', '/js/app.js', '/js/ui.js', '/js/liaison.js', '/js/images.js',
  '/js/jeux/index.js', '/js/jeux/meuhte.js', '/js/jeux/mouton.js', '/js/jeux/questions.js', '/js/jeux/expressions.js', '/js/jeux/credits.js', '/js/jeux/paroles.js', '/js/jeux/chansons.js', '/js/jeux/son.js', '/js/jeux/encheresduo.js', '/js/jeux/phares.js', '/js/jeux/encheres.js', '/js/jeux/dernier.js', '/js/jeux/mots.js', '/js/jeux/texte.js', '/js/jeux/commun.js', '/js/jeux/pieges.js', '/js/jeux/duo.js', '/js/jeux/unique.js', '/js/jeux/bus.js', '/js/jeux/boite.js', '/js/jeux/contenus.js',
  '/js/jeux/qui.js', '/js/jeux/billet.js', '/js/jeux/dix.js', '/js/jeux/bingo.js', '/js/jeux/blind.js',
  '/js/jeux/palmares.js', '/js/jeux/trajet.js', '/js/jeux/killer.js', '/js/jeux/valise.js', '/js/jeux/bac.js', '/js/jeux/code.js', '/js/jeux/ia.js', '/js/jeux/cinq.js', '/js/jeux/arrets.js', '/js/jeux/reseau.js', '/js/jeux/modules.js', '/js/jeux/enigmes.js', '/js/jeux/imposteur.js', '/js/jeux/minis.js', '/js/jeux/minis2.js',
  '/js/ecrans/accueil.js', '/js/ecrans/meuhte.js', '/js/ecrans/credits.js', '/js/ecrans/confidentialite.js', '/js/ecrans/mouton.js', '/js/ecrans/paroles.js', '/js/ecrans/son.js', '/js/ecrans/encheresduo.js', '/js/ecrans/phares.js', '/js/ecrans/encheres.js', '/js/ecrans/dernier.js', '/js/ecrans/choix.js', '/js/ecrans/commentaires.js', '/js/ecrans/reglages.js', '/js/ecrans/local.js', '/js/ecrans/salon.js', '/js/ecrans/chat.js',
  '/js/ecrans/pieges.js', '/js/ecrans/duo.js', '/js/ecrans/pieges-local.js', '/js/ecrans/unique.js', '/js/ecrans/unique-local.js', '/js/ecrans/bus.js', '/js/ecrans/bus-local.js', '/js/ecrans/boite.js', '/js/ecrans/boite-local.js', '/js/ecrans/commun.js', '/js/ecrans/photo.js',
  '/js/ecrans/qui.js', '/js/ecrans/billet.js', '/js/ecrans/dix.js', '/js/ecrans/bingo.js', '/js/ecrans/blind.js',
  '/js/ecrans/palmares.js', '/js/ecrans/trajet.js', '/js/ecrans/killer.js', '/js/ecrans/valise.js', '/js/ecrans/bac.js', '/js/ecrans/code.js', '/js/ecrans/ia.js', '/js/ecrans/cinq.js', '/js/ecrans/arrets.js', '/js/ecrans/reseau.js', '/js/ecrans/tableau.js', '/js/ecrans/manuel.js', '/js/ecrans/imposteur.js', '/js/ecrans/minis.js', '/js/ecrans/minis2.js', '/js/ecrans/minis-outils.js',
  '/fonts/figtree-latin-wght-normal.woff2',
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
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname === '/sante' || url.pathname === '/admin' || url.pathname.startsWith('/api/')) return;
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
