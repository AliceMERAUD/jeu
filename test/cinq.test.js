import test from 'node:test';
import assert from 'node:assert/strict';
import { cinq, couleur, etoiles, lignesDe, possibles, rangees } from '../public/js/jeux/cinq.js';
import { hasard } from '../public/js/jeux/modules.js';
import { Salon } from '../serveur/salon.js';

const J = (n) => Array.from({ length: n }, (_, i) => ({ id: 'abcdefghij'[i], nom: 'ABCDEFGHIJ'[i] }));
const C = (rand, t = 0, plus = {}) => ({ maintenant: t, hote: true, rand, ...plus });
/** Toutes les suites croissantes possibles (plafonné). */
const suites = (l, max = 3000) => { let s = [[]]; for (const col of l) { s = s.flatMap((x) => col.filter((n) => !x.length || n > x.at(-1)).map((n) => [...x, n])); if (s.length > max) s = s.filter((_, i) => i % Math.ceil(s.length / max) === 0); } return s; };
/** Joue avec sa vue seulement. malin : choisit la question qui coupe le mieux, sinon au hasard parmi celles qui apprennent quelque chose. */
function question(v, pid, rand, malin) {
  const s = suites(possibles(v, pid), 400), qs = [];
  for (const n of v.panneau) { qs.push({ quoi: 'place', n, f: (x) => x.filter((m) => m < n).length }); for (let i = 0; i < 5; i++) qs.push({ quoi: 'etoiles', n, i, f: (x) => etoiles(v.plan, x[i]) === etoiles(v.plan, n) }); }
  const utiles = qs.map((q) => { const g = {}; for (const x of s) { const r = q.f(x); g[r] = (g[r] ?? 0) + 1; } return [Math.max(...Object.values(g)), q]; }).filter(([m]) => m < s.length);
  if (!utiles.length) return null;
  const { f, ...q } = malin ? utiles.sort((a, b) => a[0] - b[0])[0][1] : utiles[Math.floor(rand() * utiles.length)][1];
  return q;
}
function partie(nb, graine, malins, reglages = {}) {
  const rand = hasard(graine), e = cinq.creer(J(nb), reglages, C(rand));
  for (let tour = 0; e.phase === 'jeu'; tour++) {
    assert.ok(tour < 60);
    for (const p of [...e.ordre]) {
      if (e.phase !== 'jeu') break;
      const v = JSON.parse(JSON.stringify(cinq.vue(e, p))), l = possibles(v, p); l.forEach((c, i) => assert.ok(c.includes(e.trajets[p][i]), 'la bonne réponse reste toujours possible'));
      const s = suites(l); if (s.length === 1) { assert.deepEqual(s[0], e.trajets[p]); cinq.agir(e, p, { type: 'annoncer', suite: s[0] }, C(rand)); continue; }
      const q = question(v, p, rand, malins); cinq.agir(e, p, q ? { type: 'demander', arret: v.arret, ...q } : { type: 'passer', arret: v.arret }, C(rand));
    }
  }
  return e;
}

test('Trajet : lignes bien réparties, trajets croissants, rien en double', () => {
  for (let nb = 2; nb <= 10; nb++) for (let k = 0; k < 40; k++) {
    const e = cinq.creer(J(nb), {}, C(hasard(nb * 100 + k))), N = rangees(nb) * 5; assert.equal(e.plan.c.length, N);
    for (let c = 0; c < 5; c++) { const l = lignesDe(e.plan, c); assert.equal(l.length, N / 5); for (const x of [1, 2, 3]) assert.ok(l.filter((n) => etoiles(e.plan, n) === x).length >= Math.floor(N / 15)); }
    for (const t of Object.values(e.trajets)) { assert.deepEqual(t, [...t].sort((x, y) => x - y)); assert.equal(new Set(t.map((n) => couleur(e.plan, n))).size, 5); }
    const tout = [...Object.values(e.trajets).flat(), ...e.panneau, ...e.pioche]; assert.equal(tout.length, N); assert.equal(new Set(tout).size, N);
    const debut = possibles(cinq.vue(e, 'a'), 'a').map((l) => l.length); assert.ok(Math.max(...debut) <= 12 && suites(possibles(cinq.vue(e, 'a'), 'a'), 99).length > 8, debut.join());
  }
});

test('Trajet : on trouve toujours par déduction, en un nombre d’arrêts raisonnable', () => {
  for (const nb of [2, 4, 7, 10]) { const r = []; for (let k = 0; k < 25; k++) { const e = partie(nb, k * 7 + nb, k % 2 === 0); assert.equal(e.cause, 'trouve'); r.push(e.arret); } r.sort((a, b) => a - b); if (process.env.DIRE) console.log(nb, 'joueurs, arrêts :', r.join(' ')); assert.ok(r[12] >= 4 && r[12] <= 14, r.join()); }
});

test('Trajet : on ne voit jamais le sien, et les réponses sont justes', () => {
  const e = cinq.creer(J(4), { essais: 1 }, C(hasard(5))), v = cinq.vue(e, 'a'); assert.ok(!('a' in v.trajets) && Object.keys(v.trajets).length === 3); assert.ok(!JSON.stringify({ ...v, plan: 0, panneau: 0, trajets: 0 }).includes(e.trajets.a.join())); assert.ok(!('pioche' in v));
  const n = e.panneau[0], t = e.trajets.a; cinq.agir(e, 'a', { type: 'demander', arret: 1, quoi: 'place', n }, C()); const q = e.reponses.a[0]; assert.ok(t.slice(0, q.r).every((x) => x < n) && t.slice(q.r).every((x) => x > n));
  cinq.agir(e, 'a', { type: 'demander', arret: 1, quoi: 'etoiles', n, i: 2 }, C()); assert.equal(e.reponses.a.length, 1, 'une seule question par arrêt');
  for (const p of 'bcd') cinq.agir(e, p, { type: 'demander', arret: 1, quoi: 'etoiles', n, i: 2 }, C()); assert.equal(e.arret, 2); assert.equal(e.panneau.length, 6); assert.equal(e.reponses.b[0].r, etoiles(e.plan, e.trajets.b[2]) === etoiles(e.plan, n));
  assert.throws(() => cinq.agir(e, 'a', { type: 'demander', arret: 2, quoi: 'place', n }, C()), /déjà/); assert.throws(() => cinq.agir(e, 'a', { type: 'demander', arret: 2, quoi: 'place', n: e.pioche[0] }, C()), /panneau/); assert.throws(() => cinq.agir(e, 'a', { type: 'demander', arret: 2, quoi: 'etoiles', n, i: 9 }, C())); assert.throws(() => cinq.agir(e, 'a', { type: 'annoncer', suite: [1, 2] }, C()), /colonne/);
  cinq.agir(e, 'b', { type: 'annoncer', suite: [1, 2, 3, 4, 5] }, C()); assert.equal(cinq.vue(e, 'b').role, 'sorti'); assert.ok(cinq.vue(e, 'b').trajets.b, 'éliminé, il voit son trajet'); assert.throws(() => cinq.agir(e, 'b', { type: 'annoncer', suite: e.trajets.b }, C()), /regardes/);
  cinq.agir(e, 'c', { type: 'annoncer', suite: [1, 2, 3, 4, 5] }, C()); assert.equal(e.phase, 'jeu'); cinq.agir(e, 'd', { type: 'annoncer', suite: [1, 2, 3, 4, 5] }, C()); assert.equal(e.phase, 'fin'); assert.equal(e.gagnant, 'a'); assert.equal(e.cause, 'dernier'); assert.deepEqual(cinq.vainqueurs(e), ['a']);
});

test('Trajet : chrono, coupures, manches, retardataires et départs', () => {
  const r = hasard(9), e = cinq.creer(J(3), { manches: 2, temps: 30 }, C(r, 0)); assert.equal(cinq.tic(e, C(r, 29_000)), false); assert.equal(cinq.tic(e, C(r, 30_000)), true); assert.equal(e.arret, 2); assert.equal(e.fin, 60_000);
  const n = e.panneau[0]; for (const p of 'ab') cinq.agir(e, p, { type: 'demander', arret: 2, quoi: 'place', n }, C(r, 31_000)); assert.equal(e.arret, 2); assert.equal(cinq.tic(e, C(r, 32_000, { enLigne: new Set(['a', 'b']) })), true); assert.equal(e.arret, 3);
  cinq.arriver(e, { id: 'z', nom: 'Z' }); assert.equal(cinq.vue(e, 'z').role, 'spectateur'); cinq.agir(e, 'b', { type: 'annoncer', suite: e.trajets.b }, C(r, 33_000)); assert.equal(e.phase, 'resultat'); assert.equal(Object.keys(cinq.vue(e, 'a').trajets).length, 3); cinq.agir(e, 'a', { type: 'suivant', manche: 1 }, C(r, 34_000)); assert.equal(e.manche, 2); assert.ok(e.trajets.z);
  for (const p of ['z', 'c']) cinq.partir(e, p, C(r)); assert.equal(e.phase, 'jeu'); cinq.partir(e, 'a', C(r)); assert.equal(e.phase, 'fin'); for (let k = 0; k < 3; k++) assert.equal(cinq.reglages({ temps: [0, 7, '45'][k] }).temps, [0, 60, 45][k]);
  const s = new Salon('TEST', () => 1000), [a, b] = [s.entrer('Ana'), s.entrer('Bob')]; s.agir(a, { type: 'choisir', jeu: 'cinq' }); s.agir(a, { type: 'lancer' }); assert.equal(s.partie.jeu, 'cinq'); s.jouer(b, { type: 'annoncer', suite: s.partie.trajets[b.id] }); assert.equal(s.vue(a).partie.gagnant, b.id);
});
