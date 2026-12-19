import test from 'node:test';
import assert from 'node:assert/strict';
import { phares, eclairer, garer, forme, depart, couleur, L, H, ENTREES } from '../public/js/jeux/phares.js';
import { JEUX } from '../public/js/jeux/index.js';

const ctx = (o = {}) => ({ maintenant: 0, hote: true, ...o });
const partie = (n = 3, o) => phares.creer(Array.from({ length: n }, (_, i) => ({ id: 'j' + i, nom: 'J' + i })), {}, ctx(o));
const faire = (e, p, type, a = {}) => phares.agir(e, p, { type, ...a }, ctx());

test('phares : la lumière', () => {
  assert.equal(JEUX.phares, phares); assert.equal(ENTREES, 28);
  const vide = Array(L * H).fill(null);
  for (let e = 1; e <= ENTREES; e++) { const d = depart(e), r = eclairer(vide, e); assert.equal(r.c, 0); assert.notEqual(r.sortie, e, `rien : elle traverse (${e}, ${JSON.stringify(d)})`); }
  assert.equal(eclairer(vide, 1).sortie, 22, 'tout droit, en face'); assert.equal(eclairer(vide, 9).sortie, 28);
  const g = Array(L * H).fill(null); g[0] = { t: 'C', c: 1 };
  assert.deepEqual(eclairer(g, 1), { sortie: 1, c: 1 }, 'côté droit : demi-tour');
  const t = Array(L * H).fill(null); t[2 * L + 3] = { t: 'SO', c: 4 }; // coin plein en bas à gauche : ouvert en haut et à droite
  assert.deepEqual(eclairer(t, 4), { sortie: L + 1 + 2, c: 4 }, 'côté en biais : quart de tour');
  assert.deepEqual(eclairer(t, L + 1 + 2), { sortie: 4, c: 4 }, 'et le chemin inverse');
  assert.deepEqual(eclairer(t, 2 * L + H + 1 + (H - 1 - 2)), { sortie: 2 * L + H + 1 + (H - 1 - 2), c: 4 }, 'par la gauche : côté droit du triangle');
  assert.deepEqual([couleur(0)[0], couleur(1 | 2)[0], couleur(1 | 8)[0], couleur(7)[0], couleur(8)[0]], ['sans couleur', 'orange', 'rose', 'noire', 'blanche']);
  assert.deepEqual(forme(3, 0), [[0, 0, 'SO'], [0, 1, 'C'], [1, 1, 'SO']]); assert.deepEqual(forme(0, 1), [[0, 0, 'C'], [0, 1, 'NO']]);
  assert.equal(garer([{ p: 2, x: 7, y: 0, r: 0 }]), null, 'dépasse'); assert.equal(garer([{ p: 0, x: 0, y: 0, r: 0 }, { p: 2, x: 0, y: 0, r: 0 }]), null, 'chevauche');
});

test('phares : à tour de rôle, phares puis plan ; le bon plan gagne, un mauvais élimine', () => {
  const e = partie(3); assert.equal(e.cache.length, 4); assert.ok(garer(e.cache));
  assert.throws(() => faire(e, 'j1', 'phare', { e: 3 }), /pas ton tour/);
  faire(e, 'j0', 'phare', { e: 3 }); assert.equal(e.rayons.length, 1); assert.equal(e.tour, 'j1');
  assert.throws(() => faire(e, 'j1', 'phare', { e: e.rayons[0].sortie }), /Déjà connu/);
  faire(e, 'j2', 'plan', { plan: [{ p: 0, x: 0, y: 0, r: 0 }] }); assert.equal(e.brouillons.j2.length, 1);
  assert.throws(() => faire(e, 'j2', 'plan', { plan: [{ p: 2, x: 7, y: 5 }] }), /dépasse/);
  const v = phares.vue(e, 'j2'); assert.equal(typeof v.rayons[0].accord, 'boolean'); assert.equal(v.cache, null); assert.equal(phares.vue(e, 'j1').rayons[0].accord, undefined);
  assert.throws(() => faire(e, 'j1', 'proposer'), /4 bus/);
  // j1 propose un plan faux : éliminé, mais il garde ses tours
  const faux = e.cache.map((b) => ({ ...b })); faux[0] = { ...faux[0], r: (faux[0].r + 2) % 4 };
  const autre = garer(faux) ? faux : [{ p: 0, x: 0, y: 0, r: 0 }, { p: 1, x: 3, y: 0, r: 0 }, { p: 2, x: 0, y: 3, r: 0 }, { p: 3, x: 5, y: 3, r: 0 }];
  faire(e, 'j1', 'plan', { plan: autre });
  const bon = garer(autre).every((x, i) => JSON.stringify(x) === JSON.stringify(garer(e.cache)[i]));
  if (!bon) { faire(e, 'j1', 'proposer'); assert.deepEqual(e.rates, ['j1']); assert.equal(e.tour, 'j2'); }
  faire(e, 'j2', 'plan', { plan: e.cache }); faire(e, e.tour, 'phare', { e: [1, 2, 5, 6, 7, 8].find((n) => !e.rayons.some((r) => r.e === n || r.sortie === n)) });
  while (e.tour !== 'j2') faire(e, e.tour, 'phare', { e: Array.from({ length: 28 }, (_, i) => i + 1).find((n) => !e.rayons.some((r) => r.e === n || r.sortie === n)) });
  assert.ok(phares.vue(e, 'j2').rayons.every((r) => r.accord), 'le vrai plan est d’accord avec tous les phares');
  faire(e, 'j2', 'proposer'); assert.equal(e.phase, 'fin'); assert.deepEqual(phares.vainqueurs(e), ['j2']); assert.ok(phares.vue(e, 'j0').cache);
});

test('phares : tout le monde rate, c’est fini ; départs', () => {
  const e = partie(2), faux = [{ p: 0, x: 0, y: 0, r: 0 }, { p: 1, x: 3, y: 0, r: 0 }, { p: 2, x: 0, y: 3, r: 0 }, { p: 3, x: 5, y: 3, r: 0 }];
  e.cache = [{ p: 0, x: 6, y: 4, r: 0 }, { p: 1, x: 3, y: 4, r: 0 }, { p: 2, x: 0, y: 2, r: 1 }, { p: 3, x: 4, y: 0, r: 2 }];
  for (const p of ['j0', 'j1']) { faire(e, p, 'plan', { plan: faux }); faire(e, p, 'proposer'); }
  assert.equal(e.phase, 'fin'); assert.deepEqual(phares.vainqueurs(e), []);
  const f = partie(3); phares.partir(f, 'j0', ctx()); assert.equal(f.tour, 'j1');
});
