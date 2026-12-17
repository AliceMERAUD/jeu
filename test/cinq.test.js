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
    assert.ok(tour < 60 * nb);
    const p = e.tour, voir = () => JSON.parse(JSON.stringify(cinq.vue(e, p)));
    const c = voir().piles.map((x, i) => [x, i]).filter(([x]) => x).map(([, i]) => i); if (c.length) cinq.agir(e, p, { type: 'piocher', coup: e.coup, c: c[Math.floor(rand() * c.length)] }, C(rand));
    const v = voir(), l = possibles(v, p); l.forEach((x, i) => assert.ok(x.includes(e.trajets[p][i]), 'la bonne réponse reste toujours possible'));
    const tout = [...Object.values(e.trajets).flat(), ...e.panneau, ...e.joues, ...e.piles.flat()]; assert.equal(tout.length, e.plan.c.length); assert.equal(new Set(tout).size, tout.length);
    const s = suites(l); if (s.length === 1) { assert.deepEqual(s[0], e.trajets[p]); cinq.agir(e, p, { type: 'annoncer', suite: s[0] }, C(rand)); continue; }
    const q = question(v, p, rand, malins); cinq.agir(e, p, q ? { type: 'demander', coup: v.coup, ...q } : { type: 'passer', coup: v.coup }, C(rand));
    if (q) { assert.ok(!e.panneau.includes(q.n), 'le bus utilisé quitte le milieu'); assert.equal(e.tour, p, 'il garde la main pour barrer'); cinq.agir(e, p, { type: 'passer', coup: v.coup }, C(rand)); } if (e.phase === 'jeu') assert.notEqual(e.tour, p);
  }
  return e;
}

test('Trajet : lignes bien réparties, trajets croissants, rien en double', () => {
  for (let nb = 2; nb <= 10; nb++) for (let k = 0; k < 40; k++) {
    const e = cinq.creer(J(nb), {}, C(hasard(nb * 100 + k))), N = rangees(nb) * 5; assert.equal(e.plan.c.length, N);
    for (let c = 0; c < 5; c++) { const l = lignesDe(e.plan, c); assert.equal(l.length, N / 5); for (const x of [1, 2, 3]) assert.ok(l.filter((n) => etoiles(e.plan, n) === x).length >= Math.floor(N / 15)); }
    for (const t of Object.values(e.trajets)) { assert.deepEqual(t, [...t].sort((x, y) => x - y)); assert.equal(new Set(t.map((n) => couleur(e.plan, n))).size, 5); }
    const tout = [...Object.values(e.trajets).flat(), ...e.panneau, ...e.piles.flat()]; assert.equal(tout.length, N); assert.equal(new Set(tout).size, N);
    const debut = possibles(cinq.vue(e, 'a'), 'a').map((l) => l.length); assert.ok(Math.max(...debut) <= 12 && suites(possibles(cinq.vue(e, 'a'), 'a'), 99).length > 8, debut.join());
  }
});

test('Trajet : on trouve toujours par déduction, en un nombre d’arrêts raisonnable', () => {
  for (const nb of [2, 4, 7, 10]) { const r = []; for (let k = 0; k < 25; k++) { const e = partie(nb, k * 7 + nb, k % 2 === 0); assert.equal(e.cause, 'trouve'); r.push(e.arret); } r.sort((a, b) => a - b); if (process.env.DIRE) console.log(nb, 'joueurs, arrêts :', r.join(' ')); assert.ok(r[12] >= 4 && r[12] <= 14, r.join()); }
});

test('Trajet : on ne voit jamais le sien, et les réponses sont justes', () => {
  const e = cinq.creer(J(4), { essais: 1 }, C(hasard(5))), v = cinq.vue(e, 'a'); assert.ok(!('a' in v.trajets) && Object.keys(v.trajets).length === 3); assert.ok(!JSON.stringify({ ...v, plan: 0, panneau: 0, trajets: 0 }).includes(e.trajets.a.join())); assert.ok(!JSON.stringify(v.piles).includes('[['));
  const p = e.tour, autre = e.ordre.find((x) => x !== p), n = e.panneau[0], t = e.trajets[p], dem = (x, plus) => cinq.agir(e, x, { type: 'demander', coup: e.coup, quoi: 'place', n, ...plus }, C(hasard(1)));
  assert.throws(() => dem(p), /Pioche/); cinq.agir(e, autre, { type: 'piocher', coup: 1, c: 2 }, C(hasard(1))); assert.equal(e.panneau.length, 5, 'pas son tour'); cinq.agir(e, p, { type: 'piocher', coup: 1, c: 2 }, C(hasard(1))); assert.equal(e.panneau.length, 6); assert.equal(couleur(e.plan, e.tiree), 2, 'la couleur choisie'); cinq.agir(e, p, { type: 'piocher', coup: 1, c: 3 }, C(hasard(1))); assert.equal(e.panneau.length, 6, 'un seul par tour');
  assert.throws(() => dem(p, { n: e.piles[0][0] }), /milieu/); assert.throws(() => dem(p, { quoi: 'etoiles', i: 9 })); dem(autre); assert.equal(e.coup, 1); dem(p); const q = e.reponses[p][0]; assert.ok(t.slice(0, q.r).every((x) => x < n) && t.slice(q.r).every((x) => x > n));
  assert.equal(e.coup, 1); dem(p, { n: e.panneau[0] }); assert.equal(e.reponses[p].length, 1, 'une seule question par tour'); assert.deepEqual(cinq.vue(e, autre).savoirs[p], [q], 'les autres voient où il en est'); assert.ok(!(p in cinq.vue(e, p).savoirs)); cinq.agir(e, autre, { type: 'passer', coup: 1 }, C()); assert.equal(e.tour, p); const apres = cinq.vue(e, p).suivant; cinq.agir(e, p, { type: 'passer', coup: 1 }, C()); assert.equal(e.tour, apres);
  assert.equal(e.coup, 2); assert.ok(!e.panneau.includes(n) && e.joues.includes(n)); cinq.agir(e, e.tour, { type: 'piocher', coup: 2, c: 0 }, C(hasard(1))); assert.throws(() => dem(e.tour), /milieu/, 'le suivant ne peut plus le prendre'); assert.equal(cinq.vue(e, autre).coups[0].qui, p);
  assert.throws(() => cinq.agir(e, 'a', { type: 'annoncer', suite: [1, 2] }, C()), /colonne/);
  cinq.agir(e, 'b', { type: 'annoncer', suite: [1, 2, 3, 4, 5] }, C()); assert.equal(cinq.vue(e, 'b').role, 'sorti'); assert.ok(cinq.vue(e, 'b').trajets.b, 'éliminé, il voit son trajet'); assert.throws(() => cinq.agir(e, 'b', { type: 'annoncer', suite: e.trajets.b }, C()), /regardes/);
  cinq.agir(e, 'c', { type: 'annoncer', suite: [1, 2, 3, 4, 5] }, C()); assert.equal(e.phase, 'jeu'); cinq.agir(e, 'd', { type: 'annoncer', suite: [1, 2, 3, 4, 5] }, C()); assert.equal(e.phase, 'fin'); assert.equal(e.gagnant, 'a'); assert.equal(e.cause, 'dernier'); assert.deepEqual(cinq.vainqueurs(e), ['a']);
});

test('Trajet : chrono, coupures, manches, retardataires et départs', () => {
  const r = hasard(9), e = cinq.creer(J(3), { manches: 2, temps: 30 }, C(r, 0)); const p1 = e.tour; assert.equal(cinq.tic(e, C(r, 29_000)), false); assert.equal(cinq.tic(e, C(r, 30_000)), true); assert.notEqual(e.tour, p1, 'trop tard, au suivant'); assert.equal(e.fin, 60_000);
  const p2 = e.tour; assert.equal(cinq.tic(e, C(r, 31_000, { enLigne: new Set(e.ordre) })), false); assert.equal(cinq.tic(e, C(r, 32_000, { enLigne: new Set(e.ordre.filter((x) => x !== p2)) })), true); assert.ok(e.tour !== p2 && e.tour !== p1); const debut = e.premier;
  cinq.arriver(e, { id: 'z', nom: 'Z' }); assert.equal(cinq.vue(e, 'z').role, 'spectateur'); cinq.agir(e, 'b', { type: 'annoncer', suite: e.trajets.b }, C(r, 33_000)); assert.equal(e.phase, 'resultat'); assert.equal(Object.keys(cinq.vue(e, 'a').trajets).length, 3); cinq.agir(e, 'a', { type: 'suivant', manche: 1 }, C(r, 34_000)); assert.equal(e.manche, 2); assert.ok(e.trajets.z); assert.notEqual(e.premier, debut);
  for (const p of ['z', 'c']) { cinq.partir(e, p, C(r)); assert.ok(e.ordre.includes(e.tour)); } assert.equal(e.phase, 'jeu'); cinq.partir(e, 'a', C(r)); assert.equal(e.phase, 'fin'); for (let k = 0; k < 3; k++) assert.equal(cinq.reglages({ temps: [0, 7, '45'][k] }).temps, [0, 60, 45][k]);
  const s = new Salon('TEST', () => 1000), [a, b] = [s.entrer('Ana'), s.entrer('Bob')]; s.agir(a, { type: 'choisir', jeu: 'cinq' }); s.agir(a, { type: 'lancer' }); assert.equal(s.partie.jeu, 'cinq'); s.jouer(b, { type: 'annoncer', suite: s.partie.trajets[b.id] }); assert.equal(s.vue(a).partie.gagnant, b.id);
});

test('Trajet : une pile vide se refait, et une vieille partie s’arrête proprement', () => {
  const r = hasard(3), e = cinq.creer(J(2), {}, C(r)); for (let k = 0; k < 60; k++) { const p = e.tour; cinq.agir(e, p, { type: 'piocher', coup: e.coup, c: 1 }, C(r)); assert.ok(e.tiree, `tour ${k}`); e.reponses[p] = []; cinq.agir(e, p, { type: 'demander', coup: e.coup, quoi: 'place', n: e.tiree }, C(r)); assert.equal(e.panneau.length, 5); cinq.agir(e, p, { type: 'passer', coup: e.coup }, C(r)); }
  const v = cinq.creer(J(2), {}, C(r)); delete v.piles; Object.assign(v, { pose: [], pioche: [1] }); assert.equal(cinq.tic(v, C(r, 1)), false); assert.match(cinq.vue(v, 'a').motif, /mis à jour/); assert.equal(v.phase, 'fin');
});

test('Trajet : après sa question, 45 s pour barrer, puis ça passe tout seul', () => {
  const r = hasard(4), e = cinq.creer(J(3), { temps: 60 }, C(r, 0)), p = e.tour; cinq.agir(e, p, { type: 'piocher', coup: 1, c: 0 }, C(r, 5000)); assert.equal(e.fin, 60_000); cinq.agir(e, p, { type: 'demander', coup: 1, quoi: 'place', n: e.tiree }, C(r, 50_000)); assert.equal(e.fin, 95_000);
  assert.equal(cinq.tic(e, C(r, 94_000)), false); assert.equal(cinq.tic(e, C(r, 95_000)), true); assert.notEqual(e.tour, p); assert.equal(e.relit, false); assert.equal(e.fin, 155_000);
  for (const [x, plus] of [[{ temps: 0 }, {}], [{}, { local: true }]]) { const s = cinq.creer(J(2), x, C(r, 0, plus)), q = s.tour; cinq.agir(s, q, { type: 'piocher', coup: 1, c: 0 }, C(r)); cinq.agir(s, q, { type: 'demander', coup: 1, quoi: 'place', n: s.tiree }, C(r)); assert.equal(s.fin, null); assert.equal(s.tour, q); }
});
