import test from 'node:test';
import assert from 'node:assert/strict';
import { JEUX } from '../public/js/jeux/index.js';
import { miniDe, MINIS } from '../public/js/jeux/minis.js';
import { Salon } from '../serveur/salon.js';

const salon = (jeu, n = 4) => { let t = 1000; const s = new Salon('TEST', () => t), j = Array.from({ length: n }, (_, i) => s.entrer(`J${i}`)); s.agir(j[0], { type: 'choisir', jeu }); s.agir(j[0], { type: 'lancer' }); return { s, j, avancer: (ms) => { t += ms; return s.tic(); } }; };

test('passage : il faut tout le monde, ou la moitié après 30 secondes', () => {
  const { s, j, avancer } = salon('bac'), p = () => s.partie, suivre = (x, m = p().manche) => s.jouer(x, { type: 'suivant', manche: m });
  s.jouer(j[0], { type: 'forcer' }); assert.equal(p().phase, 'correction');
  assert.deepEqual(s.vue(j[0]).partie.passage, { prets: [], attendus: j.map((x) => x.id), moitie: null });
  avancer(120_000); assert.equal(p().phase, 'correction', 'sans personne de prêt, on relit tant qu’on veut');
  suivre(j[0]); suivre(j[0]); suivre(j[1], 7); assert.equal(s.vue(j[1]).partie.passage.prets.length, 1, 'un double appui ou un appui en retard ne compte pas');
  avancer(31_000); assert.equal(p().manche, 1, 'un sur quatre ne suffit jamais');
  suivre(j[1]); assert.equal(p().phase, 'devoile', 'la moitié suffit après 30 s'); avancer(10_001); assert.equal(p().manche, 2, '10 s pour voir qui a écrit quoi');
  s.jouer(j[0], { type: 'forcer' }); for (const x of j.slice(0, 3)) suivre(x); assert.equal(p().manche, 2, 'avant 30 s, il faut tout le monde');
  avancer(10_000); assert.equal(p().manche, 2); s.deconnecter(j[3]); avancer(250); assert.equal(p().phase, 'devoile', 'quelqu’un sans réseau ne bloque pas'); avancer(10_001); assert.equal(p().manche, 3);
  s.entrer('J3', j[3].jeton); s.jouer(j[0], { type: 'forcer' }); suivre(j[0]); suivre(j[1]); avancer(29_000); assert.equal(p().phase, 'correction'); assert.equal(avancer(1_100), true); assert.equal(p().phase, 'devoile', 'passe tout seul à 30 s'); avancer(10_001); assert.equal(p().phase, 'fin');
  assert.equal(s.vue(j[0]).partie.passage, undefined);
});

test('passage : l’hôte peut toujours débloquer, et tous les jeux à manches sont concernés', () => {
  const { s, j } = salon('bac', 3); s.jouer(j[0], { type: 'forcer' }); s.jouer(j[1], { type: 'suivant', manche: 1 }); s.jouer(j[0], { type: 'forcer' }); assert.equal(s.partie.phase, 'devoile'); s.jouer(j[0], { type: 'forcer' }); assert.equal(s.partie.manche, 2); assert.equal(s.vue(j[0]).partie.passage, undefined);
  for (const id of ['bac', 'billet', 'blind', 'dix', 'imposteur', 'pieges', 'qui', 'valise', 'unique', 'code', 'ia']) assert.equal(typeof JEUX[id].passage, 'function', id);
  const c = salon('code', 3); for (const x of c.j) { assert.equal(c.s.partie.phase, 'intro'); c.s.jouer(x, { type: 'commencer' }); } assert.equal(c.s.partie.phase, 'enigme');
});

test('slalom : toujours un passage, avec une rangée de marge pour changer de voie', () => {
  for (let k = 0; k < 400; k++) {
    const { rangs } = miniDe('slalom').creer(Math.random); assert.equal(rangs.length, 110); let ok = new Set([0, 1, 2]);
    rangs.forEach((r, i) => { assert.ok(r.includes(false)); if (i < 8) assert.ok(r.filter(Boolean).length < 2); ok = new Set([0, 1, 2].filter((v) => !r[v] && (ok.has(v) || (i > 30 ? ok.size : ok.has(v - 1) || ok.has(v + 1))))); assert.ok(ok.size, `rangée ${i}`); });
  }
  assert.deepEqual(MINIS.filter((m) => m.sansHorloge).map((m) => m.id), ['chrono']);
});
