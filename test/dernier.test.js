import test from 'node:test';
import assert from 'node:assert/strict';
import { dernier, amendes, CARTES } from '../public/js/jeux/dernier.js';
import { JEUX } from '../public/js/jeux/index.js';

const ctx = (o = {}) => ({ maintenant: 0, hote: true, ...o });
const partie = (n = 3, r = {}, o) => dernier.creer(Array.from({ length: n }, (_, i) => ({ id: 'j' + i, nom: 'J' + i })), r, ctx(o));
const jouer = (e, p, n) => dernier.agir(e, p, { type: 'jouer', n }, ctx());

test('dernier arrêt : les amendes des cartes, la donne', () => {
  assert.equal(JEUX.dernier, dernier);
  assert.deepEqual([1, 5, 10, 11, 55, 22, 20, 15, 104].map(amendes), [1, 2, 3, 5, 7, 5, 3, 2, 1]);
  const e = partie(10);
  const toutes = [...Object.values(e.mains).flat(), ...e.lignes.flat()];
  assert.equal(new Set(toutes).size, CARTES, 'à 10, tout le paquet est distribué');
  assert.ok(Object.values(e.mains).every((m) => m.length === 10)); assert.equal(e.lignes.length, 4);
});

test('dernier arrêt : les cartes se rangent, la 6e ramasse, la trop petite prend la ligne la moins chère', () => {
  const e = partie(3);
  e.lignes = [[10], [20, 21, 23, 24, 25], [40], [60]];
  e.mains = { j0: [26, 1, 2], j1: [45, 3, 4], j2: [5, 6, 7] };
  jouer(e, 'j0', 26); jouer(e, 'j1', 45);
  assert.equal(e.tour, 1, 'on attend tout le monde');
  assert.throws(() => jouer(e, 'j2', 99), /pas cette carte/);
  jouer(e, 'j2', 5);
  // 5 passe d'abord : trop petite, elle prend la ligne la moins chère ([10] : 3 amendes, [40] : 3, [60] : 3 → la plus courte, puis la première)
  assert.deepEqual(e.dernier.map((d) => [d.par, d.n, d.ligne, d.amendes]), [['j2', 5, 0, 3], ['j0', 26, 1, 3 + 1 + 1 + 1 + 2], ['j1', 45, 2, 0]]);
  assert.deepEqual(e.lignes, [[5], [26], [40, 45], [60]]);
  assert.deepEqual(e.amendes, { j0: 8, j1: 0, j2: 3 }); assert.equal(e.tour, 2);
  assert.deepEqual(e.mains.j0, [1, 2]);
  const v = dernier.vue(e, 'j1'); assert.deepEqual(v.main, [3, 4]); assert.equal(v.choix, null); assert.ok(!('mains' in v));
});

test('dernier arrêt : 10 tours puis le moins d’amendes gagne ; partie longue jusqu’à 66 ; sur un téléphone', () => {
  const e = partie(4, {}, { local: true });
  for (let t = 0; t < 10; t++) for (const p of e.ordre) jouer(e, p, e.mains[p][0]);
  assert.equal(e.phase, 'fin');
  const min = Math.min(...Object.values(e.amendes)); assert.deepEqual(dernier.vainqueurs(e), e.ordre.filter((p) => e.amendes[p] === min));
  const l = partie(2, { longue: true });
  for (let t = 0; t < 400 && l.phase === 'jeu'; t++) for (const p of l.ordre) if (l.phase === 'jeu') jouer(l, p, l.mains[p].at(-1));
  assert.equal(l.phase, 'fin'); assert.ok(Object.values(l.amendes).some((a) => a >= 66)); assert.ok(l.manche > 1);
  const f = partie(3); jouer(f, 'j0', f.mains.j0[0]); jouer(f, 'j1', f.mains.j1[0]); dernier.partir(f, 'j2', ctx()); assert.equal(f.tour, 2, 'un départ ne bloque pas');
  const h = partie(3); jouer(h, 'j0', h.mains.j0[0]); dernier.agir(h, 'j0', { type: 'forcer' }, ctx()); assert.equal(h.tour, 2);
  const r = partie(3); jouer(r, 'j0', r.mains.j0[0]); jouer(r, 'j1', r.mains.j1[0]); dernier.tic(r, ctx({ enLigne: new Set(['j0', 'j1']) })); assert.equal(r.tour, 2, 'on n’attend pas celui qui a perdu le réseau');
});
