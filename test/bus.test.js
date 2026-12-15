import test from 'node:test';
import assert from 'node:assert/strict';
import { bus, creerEnigme, ecart, tousLesIndices, NB } from '../public/js/jeux/bus.js';
import { Salon } from '../serveur/salon.js';

const toutes = Array.from({ length: NB }, (_, i) => i);
function partie(n = 3, reglages = {}, plus = {}) {
  const ctx = { maintenant: 0, hote: true, ...plus };
  const etat = bus.creer(Array.from({ length: n }, (_, i) => ({ id: 'abcde'[i], nom: 'N' + i })), { depart: 0, ...reglages }, ctx);
  const oui = (p, c) => etat.indices[p].cases.includes(c);
  const libre = (c) => !etat.marques.some((m) => m.case === c && !m.oui);
  return { etat, ctx, oui, trouver: (f) => toutes.find((c) => libre(c) && f(c)), agir: (p, type, a = {}) => bus.agir(etat, p, { type, ...a }, ctx), vue: (p) => bus.vue(etat, p) };
}

test('distances entre hexagones', () => {
  assert.equal(ecart(0, 1), 1); assert.equal(ecart(0, 9), 1); assert.equal(ecart(0, 10), 2); assert.equal(ecart(9, 1), 1); assert.equal(ecart(0, 18), 2);
});

test('toujours une seule case possible, et aucun indice inutile', () => {
  for (const n of [3, 4, 5]) for (const difficile of [false, true]) for (let k = 0; k < 15; k++) {
    const { choix, solution, carte } = creerEnigme(n, difficile);
    const ok = (liste) => toutes.filter((c) => liste.every((x) => x.cases.includes(c)));
    assert.deepEqual(ok(choix), [solution]);
    choix.forEach((x) => assert.ok(ok(choix.filter((y) => y !== x)).length >= 3));
    assert.ok(carte.terrains.every(Boolean)); assert.equal(carte.batiments.length, 6);
  }
  assert.equal(tousLesIndices(false).length, 23); assert.equal(tousLesIndices(true).length, 46);
});

test('demander : oui = rond et tour suivant ; non = croix, et le demandeur pose aussi une croix', () => {
  const p = partie();
  const c = p.trouver((x) => p.oui('b', x));
  p.agir('a', 'demander', { case: c, a: 'b' });
  assert.deepEqual(p.etat.marques, [{ case: c, joueur: 'b', oui: true }]);
  assert.equal(p.etat.actif, 'b');
  const d = p.trouver((x) => !p.oui('c', x));
  p.agir('b', 'demander', { case: d, a: 'c' });
  assert.equal(p.etat.phase, 'penalite'); assert.equal(p.etat.actif, 'b');
  assert.throws(() => p.agir('b', 'croix', { case: d })); // déjà une croix
  assert.throws(() => p.agir('b', 'croix', { case: p.trouver((x) => p.oui('b', x)) })); // son indice dit oui
  assert.throws(() => p.agir('a', 'croix', { case: p.trouver((x) => !p.oui('a', x)) }));
  p.agir('b', 'croix', { case: p.trouver((x) => !p.oui('b', x)) });
  assert.equal(p.etat.actif, 'c'); assert.equal(p.etat.phase, 'tour');
  assert.throws(() => p.agir('c', 'demander', { case: d, a: 'a' }));
});

test('proposer : s’arrête au premier non, gagne si tout le monde dit oui', () => {
  const p = partie(4);
  assert.throws(() => p.agir('a', 'proposer', { case: p.trouver((x) => !p.oui('a', x)) }));
  const c = p.trouver((x) => p.oui('a', x) && !p.oui('b', x));
  p.agir('a', 'proposer', { case: c });
  assert.deepEqual(p.etat.marques.map((m) => [m.joueur, m.oui]), [['a', true], ['b', false]]);
  p.agir('a', 'croix', { case: p.trouver((x) => x !== p.etat.solution && !p.oui('a', x)) });
  p.agir('b', 'proposer', { case: p.etat.solution });
  assert.equal(p.etat.gagnant, 'b'); assert.equal(p.vue('c').solution, p.etat.solution);
});

test('les indices des autres et la solution restent secrets', () => {
  const p = partie(5);
  for (const x of ['a', 'b', 'zzz', null]) {
    const v = p.vue(x);
    assert.equal(v.solution, undefined); assert.equal(v.indices, undefined);
    for (const y of 'abcde') if (y !== x) assert.ok(!JSON.stringify(v).includes(p.etat.indices[y].texte));
  }
});

test('départ, chrono, départ d’un joueur', () => {
  const p = partie(3, { depart: 2, tempsTour: 30 });
  assert.equal(p.etat.phase, 'depart');
  p.agir('c', 'croix', { case: p.trouver((x) => !p.oui('c', x)) });
  p.ctx.maintenant = 30_001; bus.tic(p.etat, p.ctx);
  assert.equal(p.etat.phase, 'tour'); assert.equal(p.etat.marques.length, 6);
  bus.partir(p.etat, 'a', p.ctx); assert.equal(p.etat.actif, 'b');
  p.agir('b', 'demander', { case: p.trouver((x) => p.oui('a', x)), a: 'a' }); // son indice répond encore
  assert.equal(p.etat.actif, 'c');
  p.ctx.maintenant += 30_001; bus.tic(p.etat, p.ctx); assert.equal(p.etat.actif, 'b');
  bus.partir(p.etat, 'c', p.ctx); assert.equal(p.etat.phase, 'fin');
});

test('un téléphone : bilan public entre deux tours', () => {
  const p = partie(3, {}, { local: true });
  p.agir('a', 'demander', { case: p.trouver((x) => p.oui('b', x)), a: 'b' });
  assert.equal(p.etat.phase, 'bilan'); assert.equal(p.etat.actif, 'a');
  p.agir('a', 'suivant'); assert.equal(p.etat.actif, 'b');
});

test('salon : un joueur déconnecté longtemps voit son tour sauté, un retardataire regarde', () => {
  let t = 1; const s = new Salon('BUSS', () => t);
  const js = ['A', 'B', 'C'].map((n) => s.entrer(n));
  s.agir(js[0], { type: 'choisir', jeu: 'bus' }); s.agir(js[0], { type: 'regler', reglages: { depart: 0 } }); s.agir(js[0], { type: 'lancer' });
  const actif = s.partie.actif; s.deconnecter(js.find((j) => j.id === actif));
  t += 10_000; s.tic(); assert.equal(s.partie.actif, actif);
  t += 30_000; s.tic(); assert.notEqual(s.partie.actif, actif);
  const d = s.entrer('D'); assert.equal(s.vue(d).partie.role, 'spectateur');
  assert.throws(() => s.jouer(d, { type: 'demander', case: 3, a: actif }));
});
