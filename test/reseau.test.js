import test from 'node:test';
import assert from 'node:assert/strict';
import { reseau, compter, sorties, scoreDe, OBJECTIFS, COTE, MANCHES } from '../public/js/jeux/reseau.js';
import { JEUX } from '../public/js/jeux/index.js';

const ctx = (o = {}) => ({ maintenant: 0, hote: true, ...o });
const partie = (n = 2, o) => reseau.creer(Array.from({ length: n }, (_, i) => ({ id: 'j' + i, nom: 'J' + i })), {}, ctx(o));
const vides = (g) => g.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
const jouerManche = (e, p) => { for (let k = 0; k < 3; k++) reseau.agir(e, p, { type: 'poser', k, c: vides(e.grilles[p])[0] }, ctx()); reseau.agir(e, p, { type: 'valider' }, ctx()); };

test('réseau : les morceaux tournent et le score se compte', () => {
  assert.equal(JEUX.reseau, reseau);
  assert.equal(sorties('droit', 0), 5); assert.equal(sorties('droit', 1), 10); assert.equal(sorties('virage', 1), 6); assert.equal(sorties('t', 3), 11); assert.equal(sorties('croix', 2), 15);
  const g = Array(36).fill(null), arrets = [{ c: 0, p: 0 }, { c: 3, p: 0 }, { c: 35, p: 1 }, { c: 20, p: 1 }];
  for (let c = 1; c <= 2; c++) g[c] = { t: 'droit', r: 1 }; // ligne de 0 à 3
  g[0] = { t: 'droit', r: 1 }; g[3] = { t: 'droit', r: 1 };
  assert.deepEqual(compter(g, arrets), { paires: 1, desservis: 2, grand: 4, bouts: 2, total: 6 + 2 + 4 - 2 }, 'les deux bouts au bord comptent');
  g[0] = { t: 'virage', r: 1 }; g[3] = { t: 'virage', r: 2 }; g[6] = { t: 'droit', r: 0 }; g[9] = { t: 'droit', r: 0 };
  const s = compter(g, arrets); assert.equal(s.paires, 1); assert.equal(s.bouts, 2); assert.equal(s.grand, 6);
  g[2] = { t: 'droit', r: 0 }; assert.equal(compter(g, arrets).paires, 0, 'un morceau mal tourné coupe la ligne');
});

test('réseau : poser, tourner, reprendre, valider ; les mêmes arrêts pour tous', () => {
  const e = partie(3);
  assert.equal(e.arrets.length, 8); assert.equal(new Set(e.arrets.map((a) => a.c)).size, 8);
  for (let p = 0; p < 4; p++) { const [a, b] = e.arrets.filter((x) => x.p === p); assert.ok(Math.abs(Math.floor(a.c / COTE) - Math.floor(b.c / COTE)) + Math.abs((a.c % COTE) - (b.c % COTE)) >= 3); }
  assert.equal(e.tirage.length, 3);
  reseau.agir(e, 'j0', { type: 'poser', k: 0, c: 7, r: 2 }, ctx());
  assert.throws(() => reseau.agir(e, 'j0', { type: 'poser', k: 0, c: 8 }, ctx()), /déjà posé/);
  assert.throws(() => reseau.agir(e, 'j0', { type: 'poser', k: 1, c: 7 }, ctx()), /déjà prise/);
  reseau.agir(e, 'j0', { type: 'tourner', c: 7 }, ctx()); assert.equal(e.grilles.j0[7].r, 3);
  assert.throws(() => reseau.agir(e, 'j0', { type: 'valider' }, ctx()), /3 morceaux/);
  reseau.agir(e, 'j0', { type: 'reprendre', c: 7 }, ctx()); assert.equal(e.grilles.j0[7], null);
  jouerManche(e, 'j0'); jouerManche(e, 'j1');
  assert.throws(() => reseau.agir(e, 'j0', { type: 'poser', k: 0, c: 30 }, ctx()), /déjà validé/);
  assert.equal(e.manche, 1, 'on attend le troisième');
  reseau.tic(e, ctx({ enLigne: new Set(['j0', 'j1']) })); assert.equal(e.manche, 2, 'sauf s’il a perdu le réseau');
  assert.throws(() => reseau.agir(e, 'j0', { type: 'tourner', c: vides(e.grilles.j0).length ? e.grilles.j0.findIndex((x) => x) : 0 }, ctx()), /cette manche/);
  const v = reseau.vue(e, 'j1'); assert.equal(v.grille, e.grilles.j1); assert.ok(!v.autres[0].grille, 'on ne voit pas les cartes des autres avant la fin');
});

test('réseau : 8 manches, puis le meilleur gagne ; sur un téléphone, chacun son tour', () => {
  const e = partie(2, { local: true });
  for (let m = 0; m < MANCHES; m++) { jouerManche(e, 'j0'); jouerManche(e, 'j1'); }
  assert.equal(e.phase, 'fin'); assert.equal(e.grilles.j0.filter(Boolean).length, 24);
  const v = reseau.vue(e, 'j0'); assert.ok(v.autres.every((a) => a.grille && a.detail));
  const t = Object.fromEntries(['j0', 'j1'].map((p) => [p, compter(e.grilles[p], e.arrets).total])), max = Math.max(...Object.values(t));
  assert.deepEqual(reseau.vainqueurs(e), ['j0', 'j1'].filter((p) => t[p] === max));
  const f = partie(3); jouerManche(f, 'j0'); jouerManche(f, 'j1'); reseau.partir(f, 'j2', ctx()); assert.equal(f.manche, 2);
});

test('réseau : 3 objectifs communs, le premier gagne 6 points et les suivants 3', () => {
  const e = partie(3); assert.equal(e.objectifs.length, 3); assert.equal(new Set(e.objectifs).size, 3);
  e.objectifs = ['coins', 'centre', 'traversee'];
  const coins = [0, 5, 30], fin = 35, poser = (p, cases) => cases.forEach((c, k) => reseau.agir(e, p, { type: 'poser', k, c }, ctx()));
  poser('j0', coins); poser('j1', [1, 2, 3]); poser('j2', [6, 7, 8]);
  assert.ok(!reseau.vue(e, 'j0').objectifs[0].rempli, 'il manque un coin');
  ['j0', 'j1', 'j2'].forEach((p) => reseau.agir(e, p, { type: 'valider' }, ctx()));
  assert.equal(e.manche, 2); assert.deepEqual(e.reussis.j0, {});
  poser('j0', [fin, 14, 15]); poser('j1', [0, 5, 30]); poser('j2', [0, 5, 30]);
  assert.ok(reseau.vue(e, 'j0').objectifs[0].rempli, 'rempli, mais compté seulement en fin de manche'); assert.equal(scoreDe(e, 'j0').objectifs, 0);
  ['j0', 'j1', 'j2'].forEach((p) => reseau.agir(e, p, { type: 'valider' }, ctx()));
  assert.deepEqual(e.reussis.j0, { coins: 2 }); assert.equal(scoreDe(e, 'j0').objectifs, 6);
  poser('j1', [35, 20, 21]); poser('j2', [35, 14, 15]); poser('j0', [20, 21, 10]);
  ['j0', 'j1', 'j2'].forEach((p) => reseau.agir(e, p, { type: 'valider' }, ctx()));
  assert.equal(scoreDe(e, 'j1').objectifs, 3, 'les coins en deuxième : 3 points');
  assert.equal(scoreDe(e, 'j0').objectifs, 6 + 6, 'le centre, seul et premier'); assert.equal(scoreDe(e, 'j2').objectifs, 3);
  const d = partie(2); d.objectifs = ['coins']; ['j0', 'j1'].forEach((p) => { [0, 5, 30].forEach((c, k) => reseau.agir(d, p, { type: 'poser', k, c }, ctx())); reseau.agir(d, p, { type: 'valider' }, ctx()); });
  ['j0', 'j1'].forEach((p) => { [35, 1, 2].forEach((c, k) => reseau.agir(d, p, { type: 'poser', k, c }, ctx())); reseau.agir(d, p, { type: 'valider' }, ctx()); });
  assert.deepEqual([scoreDe(d, 'j0').objectifs, scoreDe(d, 'j1').objectifs], [6, 6], 'remplis à la même manche : 6 chacun');
  const v = reseau.vue(e, 'j1'); assert.deepEqual(v.objectifs[0].par, { j0: 2, j1: 3, j2: 3 }); assert.equal(v.score.total, compter(e.grilles.j1, e.arrets).total + 3);
  // un objectif rempli est gagné pour de bon
  e.grilles.j0[0] = null; reseau.agir(e, 'j0', { type: 'forcer' }, ctx()); assert.equal(e.manche, 5); assert.equal(e.reussis.j0.coins, 2);
  // la traversée : un même réseau du bord gauche au bord droit
  const g = Array(36).fill(null); for (let c = 0; c < 6; c++) g[12 + c] = { t: 'droit', r: 1 };
  const lire = (x) => { const m = x.map((y) => (y ? sorties(y.t, y.r) : 0)); return { m, s: compter(x, []), rac: null }; };
  assert.ok(OBJECTIFS.avenue.ok(lire(g))); g[14] = { t: 'droit', r: 0 }; assert.ok(OBJECTIFS.avenue.ok(lire(g)), 'avenue : rempli, même coupé');
  const t = reseau.creer([{ id: 'a', nom: 'A' }], {}, ctx()); t.objectifs = ['traversee']; t.grilles.a = g.map((x) => x && { ...x, m: 0 });
  assert.ok(!reseau.vue(t, 'a').objectifs[0].rempli, 'coupée au milieu'); t.grilles.a[14] = { t: 'croix', r: 0, m: 0 }; assert.ok(reseau.vue(t, 'a').objectifs[0].rempli);
});
