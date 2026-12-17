import test from 'node:test';
import assert from 'node:assert/strict';
import { classer, couronnes, lirePalmares } from '../public/js/jeux/palmares.js';
import { JEUX } from '../public/js/jeux/index.js';
import { Salon } from '../serveur/salon.js';

const salon = (noms, horloge) => { const s = new Salon('ABCD', horloge); return [s, ...noms.map((n) => s.entrer(n))]; };
/** Termine une partie de Qui du bus avec ces points. */
function gagner(s, points) {
  s.choix = 'qui'; s.partie = null; s.lancer();
  Object.assign(s.partie, { points, phase: 'fin' }); s.suivreFin('jeu');
}

test('classement : une victoire par partie gagnée, à égalité chacun la sienne, et une partie ne compte qu’une fois', () => {
  const [s, a, b, c, d] = salon(['Ana', 'Bob', 'Cléo', 'Dan']);
  assert.deepEqual(s.vue(a).salon.palmares.victoires, {});
  gagner(s, { [a.id]: 3, [b.id]: 1 }); s.suivreFin('jeu'); s.tic();
  gagner(s, { [a.id]: 2, [b.id]: 2 }); gagner(s, { [a.id]: 1, [c.id]: 0 }); gagner(s, {});
  assert.deepEqual(s.palmares.victoires, { [a.id]: 3, [b.id]: 1 }); assert.equal(s.palmares.parties, 3, 'personne n’a gagné la dernière');
  assert.deepEqual(classer(s.joueurs, s.palmares.victoires).map((j) => [j.nom, j.n, j.rang]), [['Ana', 3, 1], ['Bob', 1, 2], ['Cléo', 0, null], ['Dan', 0, null]]);
  assert.deepEqual(couronnes(s.joueurs, { [a.id]: 4, [b.id]: 2, [c.id]: 2, [d.id]: 1 }), { [a.id]: 1, [b.id]: 2, [c.id]: 2 }, 'derrière deux deuxièmes, on est quatrième');
});

test('classement : les vraies fins de partie comptent, sauf quand on gagne tous ensemble ou que l’hôte arrête', () => {
  const [s, a, b, c] = salon(['Ana', 'Bob', 'Cléo']);
  s.agir(a, { type: 'choisir', jeu: 'valise' }); s.agir(a, { type: 'lancer' }); s.agir(a, { type: 'retour' }); assert.equal(s.palmares.parties, 0);
  s.agir(a, { type: 'lancer' }); s.retirer(b.id); s.retirer(c.id); assert.equal(s.partie.phase, 'fin'); assert.deepEqual(s.palmares.victoires, { [a.id]: 1 });
  for (const id of ['dix', 'code', 'ia', 'unique']) assert.ok(!JEUX[id].vainqueurs({ points: {}, ordre: [] })?.length, id);
});

test('classement : on retrouve ses victoires en revenant, et après un arrêt du serveur', () => {
  let t = 1_800_000_000_000; const [s, a, b, c] = salon(['Ana', 'Bob', 'Cléo'], () => t);
  gagner(s, { [b.id]: 5 }); s.agir(a, { type: 'retour' }); s.retirer(b.id); assert.deepEqual(s.palmares.victoires, {});
  const b2 = s.entrer('bob'); assert.notEqual(b2.id, b.id); assert.equal(s.palmares.victoires[b2.id], 1);
  const { joueurs, palmares } = s.vue(a).salon, copie = JSON.parse(JSON.stringify({ hote: a.id, joueurs, trajet: null, sceau: null, palmares }));
  t += 3 * 3600_000; const neuf = Salon.restaurer('ABCD', copie, () => t); assert.deepEqual(neuf.palmares.victoires, { [b2.id]: 1 }); assert.equal(neuf.entrer('Bob').id, b2.id);
  t += 12 * 3600_000; assert.equal(Salon.restaurer('ABCD', copie, () => t), null, 'le lendemain, on repart de zéro');
  assert.equal(c.nom, 'Cléo');
});

test('classement : une copie trafiquée est nettoyée', () => {
  const ok = { parties: 4, quand: 1000, victoires: { j1: 2, j2: 99, j3: -1, j4: 1.5, __proto__: 3, 'j5<b>': 1 } };
  assert.deepEqual(lirePalmares(ok, 2000), { parties: 4, quand: 1000, victoires: { j1: 2 } });
  for (const x of [null, 'x', {}, { parties: 0, quand: 1000 }, { parties: 2 }, { parties: 2, quand: 9e15 }]) assert.equal(lirePalmares(x, 2000), null);
});
