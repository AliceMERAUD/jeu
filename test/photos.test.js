import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { JEUX } from '../public/js/jeux/index.js';
import { VUES, SANS_PHOTO } from '../public/js/jeux/contenus.js';
import { Salon, OUBLI_PHOTOS } from '../serveur/salon.js';
import { demarrer } from '../serveur/index.js';

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(500, 7)]);
let t = 0;
function salon(reglages = {}) {
  const s = new Salon('TEST', () => t), js = ['Ana', 'Bob', 'Cléo'].map((n) => s.entrer(n));
  s.agir(js[0], { type: 'choisir', jeu: 'bingo' }); s.agir(js[0], { type: 'regler', reglages: { taille: 3, ...reglages } }); s.agir(js[0], { type: 'lancer' });
  // Grilles tirées au hasard : on remplace les cases interdites en photo, testées à part plus bas.
  for (const g of Object.values(s.partie.grilles)) g.forEach((x, i) => { if (SANS_PHOTO.has(x)) g[i] = `Chose ${i}`; });
  return [s, ...js];
}

test('missions : une cible du groupe, jamais soi, et elle change si la cible part', () => {
  for (const l of ['bus', 'missions']) assert.ok(VUES[l].choses.length >= 25);
  for (let k = 0; k < 30; k++) {
    const [s, a, b, c] = salon({ lieux: ['missions'], taille: 5 });
    for (const j of [a, b, c]) { const g = s.partie.grilles[j.id]; assert.equal(new Set(g).size, 25); for (const x of g) { assert.ok(!x.includes('{X}')); assert.ok(!new RegExp(`\\b${j.nom}(\\b|$)`).test(x), x); } }
    s.retirer(c.id); for (const j of [a, b]) assert.ok(!s.partie.grilles[j.id].some((x) => x.includes('Cléo')));
    assert.equal(s.vue(b).partie.grilles, undefined); assert.ok(!JSON.stringify(s.vue(b)).includes('"missions":{'));
  }
  const ctx = { local: true, maintenant: 0 }, l = JEUX.bingo.creer([{ id: 'a', nom: 'A' }, { id: 'b', nom: 'B' }], { lieux: ['missions'] }, ctx);
  assert.ok(l.grille.every((x) => !x.includes('{X}'))); // grille commune : pas de mission
});

test('photos : elles disparaissent dès qu’elles ne servent plus', () => {
  let [s, a, b, c] = salon();
  const ajouter = (j, i) => { s.ajouterPhoto(j, i, JPEG); return s.partie.photos[j.id][i]; };
  ajouter(a, 0); s.jouer(a, { type: 'cocher', i: 0 }); assert.equal(s.photos.size, 0, 'case décochée');
  ajouter(a, 0); s.jouer(b, { type: 'effacer', par: a.id, i: 0 }); assert.equal(s.photos.size, 0, 'supprimée par un autre'); assert.ok(s.partie.coches[a.id].includes(0));
  ajouter(c, 1); s.agir(c, { type: 'quitter' }); assert.equal(s.photos.size, 0, 'joueur parti');
  ajouter(b, 0); ajouter(b, 4); ajouter(b, 8); assert.equal(s.partie.phase, 'bingo'); s.jouer(a, { type: 'contester' }); assert.equal(s.photos.size, 2, 'contestée');
  ajouter(b, 8); s.jouer(a, { type: 'valider' }); assert.equal(s.partie.phase, 'fin'); assert.equal(s.vue(a).partie.album.length, 3);
  s.agir(a, { type: 'retour' }); assert.equal(s.photos.size, 0, 'retour au salon');

  [s, a, b] = salon(); ajouter(a, 0); s.agir(a, { type: 'retour' }); assert.equal(s.photos.size, 0, 'partie arrêtée');
  [s, a, b] = salon(); ajouter(a, 0); s.jouer(a, { type: 'finir' }); s.agir(a, { type: 'rejouer' }); assert.equal(s.photos.size, 0, 'nouvelle partie');
  [s, a, b] = salon(); ajouter(a, 0); s.jouer(a, { type: 'finir' }); s.tic(); t += OUBLI_PHOTOS + 1; assert.ok(s.tic()); assert.equal(s.photos.size, 0, '10 minutes après la fin'); assert.equal(s.vue(a).partie.album.length, 0);
  [s, a, b, c] = salon(); ajouter(a, 0); for (const j of [a, b, c]) s.deconnecter(j); t += OUBLI_PHOTOS + 1; s.tic(); assert.equal(s.photos.size, 0, 'tout le monde est parti');
});

test('photos : réglages et triche', () => {
  let [s, a] = salon({ photos: 'obligatoire' });
  assert.throws(() => s.jouer(a, { type: 'cocher', i: 0 }), /photo/); assert.throws(() => s.jouer(a, { type: 'cocher', i: 0, photo: 'fausse' }), /photo/);
  s.ajouterPhoto(a, 0, JPEG); assert.throws(() => s.ajouterPhoto(a, 0, JPEG)); assert.equal(s.photos.size, 1); s.ajouterPhoto(a, 99, JPEG); assert.equal(s.photos.size, 1);
  s.partie.grilles[a.id][2] = 'Quelqu’un qui court'; assert.throws(() => s.ajouterPhoto(a, 2, JPEG), /inconnus/); assert.equal(s.photos.size, 1); s.jouer(a, { type: 'cocher', i: 2 }); assert.ok(s.partie.coches[a.id].includes(2));
  [s, a] = salon({ photos: 'non' }); assert.throws(() => s.ajouterPhoto(a, 0, JPEG), /désactivées/); assert.equal(s.photos.size, 0);
});

test('photos : le serveur vérifie qui envoie et n’écrit rien sur le disque', async () => {
  const arbre = (d) => readdirSync(d, { recursive: true }).filter((f) => !f.startsWith('.git') && !f.startsWith('node_modules')).map((f) => `${f}:${statSync(`${d}/${f}`).size}`).join('\n');
  const racine = new URL('..', import.meta.url).pathname, avant = arbre(racine), srv = await demarrer(0);
  try {
    const [s, a] = salon(); srv.salons.set('TEST', s);
    const envoyer = (jeton, corps, i = 0) => fetch(`http://localhost:${srv.port}/api/photo?salon=TEST&i=${i}`, { method: 'POST', body: corps, headers: { 'X-Jeton': jeton } });
    assert.equal((await envoyer('faux', JPEG)).status, 400); assert.equal((await envoyer(a.jeton, Buffer.from('<script>'.repeat(50)))).status, 400); assert.equal((await envoyer(a.jeton, Buffer.alloc(500_000, 255))).status, 400);
    assert.equal(s.photos.size, 0); assert.equal((await envoyer(a.jeton, JPEG)).status, 200);
    const id = s.partie.photos[a.id][0]; assert.match(id, /^[0-9a-f]{32}$/);
    const voir = (q) => fetch(`http://localhost:${srv.port}/api/photo?${q}`);
    const r = await voir(`salon=TEST&id=${id}`); assert.equal(r.headers.get('cache-control'), 'no-store'); assert.equal(r.headers.get('content-type'), 'image/jpeg'); assert.equal((await r.arrayBuffer()).byteLength, JPEG.length);
    for (const q of [`salon=AUTR&id=${id}`, 'salon=TEST', 'salon=TEST&id=0']) assert.equal((await voir(q)).status, 404);
    s.agir(a, { type: 'retour' }); assert.equal((await voir(`salon=TEST&id=${id}`)).status, 404);
    assert.equal(arbre(racine), avant);
  } finally { srv.fermer(); }
});
