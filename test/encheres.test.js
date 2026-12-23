import test from 'node:test';
import assert from 'node:assert/strict';
import { encheres, BUS, CHEQUES } from '../public/js/jeux/encheres.js';
import { JEUX } from '../public/js/jeux/index.js';

const ctx = (o = {}) => ({ maintenant: 0, hote: true, ...o });
const partie = (n = 3, o) => encheres.creer(Array.from({ length: n }, (_, i) => ({ id: 'j' + i, nom: 'J' + i })), {}, ctx(o));
const faire = (e, p, type, a = {}) => encheres.agir(e, p, { type, ...a }, ctx());

test('enchères : le matériel', () => {
  assert.equal(JEUX.encheres.creer([1, 2, 3].map((i) => ({ id: 'p' + i, nom: 'P' + i })), {}, { maintenant: 0 }).jeu, 'encheres', 'de 3 à 6 : chacun pour soi'); assert.equal(JEUX.encheres.nom, encheres.nom); assert.equal(BUS.length, 30); assert.equal(CHEQUES.length, 30);
  for (const [n, argent, nb] of [[3, 18, 24], [4, 18, 28], [5, 14, 30], [6, 14, 30]]) {
    const e = partie(n); assert.equal(e.argent.j0, argent); assert.equal(e.pioche.length + e.etal.length, nb); assert.equal(e.cheques.length, nb); assert.equal(e.manches, nb / n);
  }
});

test('enchères : monter, passer, le dernier paie tout', () => {
  const e = partie(3); e.etal = [4, 17, 25];
  assert.equal(e.tour, 'j0'); assert.throws(() => faire(e, 'j1', 'encherir', { montant: 1 }), /pas ton tour/);
  faire(e, 'j0', 'encherir', { montant: 2 }); assert.equal(e.tour, 'j1');
  assert.throws(() => faire(e, 'j1', 'encherir', { montant: 2 }), /plus de 2 000 €/); assert.throws(() => faire(e, 'j1', 'encherir', { montant: 19 }), /assez/);
  faire(e, 'j1', 'encherir', { montant: 5 }); faire(e, 'j2', 'passer');
  assert.deepEqual(e.bus.j2, [4]); assert.equal(e.argent.j2, 18, 'passer sans miser : gratuit'); assert.equal(e.tour, 'j0');
  faire(e, 'j0', 'passer');
  assert.deepEqual(e.bus.j0, [17]); assert.equal(e.argent.j0, 17, 'on récupère la moitié de 2, on perd 1');
  assert.deepEqual(e.bus.j1, [25]); assert.equal(e.argent.j1, 13, 'le dernier paie toute sa mise');
  assert.equal(e.manche, 2); assert.equal(e.tour, 'j1', 'le gagnant ouvre la manche suivante'); assert.equal(e.etal.length, 3);
  faire(e, 'j1', 'encherir', { montant: 3 }); faire(e, 'j2', 'encherir', { montant: 4 }); faire(e, 'j0', 'passer'); assert.equal(e.tour, 'j1');
  faire(e, 'j1', 'passer'); assert.equal(e.argent.j1, 13 - 2, 'mise de 3 : on récupère 1'); assert.equal(e.argent.j2, 18 - 4);
});

test('enchères : la revente en secret, puis le plus riche gagne ; sur un téléphone ; départs', () => {
  const e = partie(3, { local: true });
  while (e.phase === 'achat') faire(e, e.tour, 'passer');
  assert.equal(e.phase, 'vente'); assert.ok(Object.values(e.bus).every((b) => b.length === 8)); assert.equal(e.chequesManche.length, 3);
  const v = encheres.vue(e, 'j0'); assert.ok(v.autres.find((a) => a.id === 'j1').gains === undefined, 'les chèques des autres restent cachés');
  const ch = [...e.chequesManche].sort((a, b) => b - a), [b0, b1, b2] = ['j0', 'j1', 'j2'].map((p) => e.bus[p][0]);
  faire(e, 'j0', 'vendre', { bus: b0 }); faire(e, 'j1', 'vendre', { bus: b1 }); assert.equal(e.manche, 1);
  assert.throws(() => faire(e, 'j2', 'vendre', { bus: e.bus.j0[1] }), /pas ce bus/);
  faire(e, 'j2', 'vendre', { bus: b2 });
  const rang = [['j0', b0], ['j1', b1], ['j2', b2]].sort((a, b) => b[1] - a[1]); assert.deepEqual(rang.map(([p]) => e.gains[p][0]), ch);
  while (e.phase === 'vente') for (const p of e.ordre) if (e.phase === 'vente' && e.ventes[p] === undefined) faire(e, p, 'vendre', { bus: e.bus[p][0] });
  assert.equal(e.phase, 'fin');
  const t = (p) => e.argent[p] + e.gains[p].reduce((s, c) => s + c, 0), best = Math.max(...e.ordre.map(t));
  assert.ok(encheres.vainqueurs(e).every((p) => t(p) === best));
  const f = partie(4); faire(f, 'j0', 'encherir', { montant: 1 }); encheres.partir(f, 'j1', ctx()); assert.equal(f.tour, 'j2', 'on saute celui qui part');
  faire(f, 'j2', 'passer'); faire(f, 'j3', 'passer'); assert.equal(f.manche, 2, 'j0 reste seul et prend le plus gros');
  const h = partie(3); encheres.agir(h, 'j1', { type: 'forcer' }, ctx()); assert.equal(h.bus.j0.length, 1, 'l’hôte fait passer celui qui traîne');
});
