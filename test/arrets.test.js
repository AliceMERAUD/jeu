import test from 'node:test';
import assert from 'node:assert/strict';
import { arrets, NIVEAUX } from '../public/js/jeux/arrets.js';
import { JEUX, jouable } from '../public/js/jeux/index.js';

const ctx = (o = {}) => ({ maintenant: 0, hote: true, ...o });
const partie = (n = 3) => arrets.creer(Array.from({ length: n }, (_, i) => ({ id: 'j' + i, nom: 'J' + i })), {}, ctx());
const prets = (e) => { for (const p of e.ordre) arrets.agir(e, p, { type: 'pret', niveau: e.niveau }, ctx()); };
/** Pose tout dans le bon ordre. */
const bienJouer = (e) => { while (e.phase === 'jeu') { const p = e.ordre.filter((x) => e.mains[x].length).sort((a, b) => e.mains[a][0] - e.mains[b][0])[0]; arrets.agir(e, p, { type: 'poser', n: e.mains[p][0] }, ctx()); } };

test('arrêts : chacun reçoit des numéros différents, un de plus à chaque niveau', () => {
  const e = partie(3);
  assert.equal(JEUX.arrets, arrets); assert.ok(jouable(arrets, 2) && jouable(arrets, 6) && !jouable(arrets, 7));
  assert.equal(e.max, NIVEAUX[3]); assert.equal(e.vies, 3); assert.equal(e.freins, 1); assert.equal(e.phase, 'pret');
  assert.throws(() => arrets.agir(e, 'j0', { type: 'poser', n: e.mains.j0[0] }, ctx()), /prêt/);
  prets(e); assert.equal(e.phase, 'jeu');
  for (let niveau = 1; niveau <= 3; niveau++) {
    const toutes = Object.values(e.mains).flat();
    assert.equal(e.niveau, niveau); assert.equal(toutes.length, 3 * niveau); assert.equal(new Set(toutes).size, toutes.length);
    for (const m of Object.values(e.mains)) assert.deepEqual(m, [...m].sort((a, b) => a - b));
    bienJouer(e); prets(e);
  }
  assert.equal(e.freins, 2, 'le niveau 2 rapporte un frein'); assert.equal(e.vies, 4, 'le niveau 3 rapporte une vie');
  assert.throws(() => arrets.creer([{ id: 'a' }, { id: 'b' }], {}, ctx({ local: true })), /chacun sur son téléphone/);
});

test('arrêts : poser trop tôt coûte une vie et retire les numéros plus petits', () => {
  const e = partie(2); prets(e); bienJouer(e); prets(e); // niveau 2
  const [a, b] = e.ordre, haut = e.mains[a][1] > e.mains[b][1] ? a : b, bas = haut === a ? b : a;
  e.mains[haut] = [60, 90]; e.mains[bas] = [10, 70];
  arrets.agir(e, haut, { type: 'poser', n: 60 }, ctx());
  assert.equal(e.vies, 1); assert.deepEqual(e.mains[bas], [70]); assert.deepEqual(e.dernier.trop, [{ n: 10, par: bas }]);
  assert.ok(e.pile.some((c) => c.rate && c.n === 10));
  arrets.agir(e, haut, { type: 'poser', n: 60 }, ctx()); assert.deepEqual(e.mains[haut], [90], 'un double envoi ne compte pas');
  arrets.agir(e, haut, { type: 'poser', n: 90 }, ctx());
  assert.equal(e.phase, 'fin'); assert.equal(e.issue, 'perdu'); assert.deepEqual(arrets.vainqueurs(e), []);
});

test('arrêts : le frein retire le plus petit de chacun quand tout le monde le demande', () => {
  const e = partie(3); prets(e); bienJouer(e); prets(e);
  const avant = Object.fromEntries(e.ordre.map((p) => [p, e.mains[p][0]]));
  arrets.agir(e, 'j0', { type: 'frein' }, ctx()); arrets.agir(e, 'j1', { type: 'frein' }, ctx());
  assert.equal(e.freins, 1); assert.deepEqual(e.frein, ['j0', 'j1']);
  arrets.agir(e, 'j2', { type: 'frein' }, ctx({ enLigne: new Set(['j0', 'j1', 'j2']) }));
  assert.equal(e.freins, 0); assert.deepEqual(e.dernier.montres.map((m) => m.n).sort(), Object.values(avant).sort());
  for (const p of e.ordre) assert.equal(e.mains[p].length, 1);
  assert.throws(() => arrets.agir(e, 'j0', { type: 'frein' }, ctx()), /Plus de frein/);
});

test('arrêts : on gagne en réussissant tous les niveaux ; un départ ne bloque pas', () => {
  const e = partie(4);
  while (e.phase !== 'fin') { prets(e); bienJouer(e); }
  assert.equal(e.issue, 'gagne'); assert.equal(e.niveau, NIVEAUX[4]);
  const f = partie(3); prets(f); f.mains.j1 = [99];
  arrets.partir(f, 'j1', ctx()); assert.deepEqual(f.ordre, ['j0', 'j2']);
  const g = partie(3); prets(g); arrets.agir(g, 'j0', { type: 'poser', n: g.mains.j0[0] }, ctx()); // peut coûter une vie, c'est égal
  arrets.partir(g, 'j1', ctx()); arrets.partir(g, 'j2', ctx()); assert.equal(g.issue, 'parti');
  const v = arrets.vue(partie(2), 'j0'); assert.equal(v.main.length, 1); assert.ok(!('mains' in v)); assert.equal(v.autres.length, 2);
  assert.equal(arrets.vue(partie(2), 'zz').main, null);
});
