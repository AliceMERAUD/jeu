import test from 'node:test';
import assert from 'node:assert/strict';
import { encheresduo, bat, libre } from '../public/js/jeux/encheresduo.js';
import { JEUX } from '../public/js/jeux/index.js';

const ctx = (o = {}) => ({ maintenant: 0, hote: true, ...o });
const partie = (n = 6) => encheresduo.creer(Array.from({ length: n }, (_, i) => ({ id: 'j' + i, nom: 'J' + i })), {}, ctx());
const faire = (e, p, type, a = {}) => encheresduo.agir(e, p, { type, ...a }, ctx());
const finirAchats = (e) => { while (e.phase === 'achat') for (const t of e.tables) if (!t.fini) faire(e, t.tour, 'passer'); };

test('enchères en duo : équipes, tables, mêmes bus et cagnotte', () => {
  assert.ok(!('encheresduo' in JEUX), 'un seul jeu dans la liste'); assert.ok(encheresduo.enLigne);
  const J = JEUX.encheres, gens = (n) => Array.from({ length: n }, (_, i) => ({ id: 'j' + i, nom: 'J' + i }));
  assert.equal(J.max, 12); assert.equal(J.pair(8), true); assert.equal(J.pair(6), false);
  assert.equal(J.creer(gens(8), {}, ctx()).jeu, 'encheresduo', 'dès 7 : en duo'); assert.equal(J.creer(gens(6), { duo: true }, ctx()).jeu, 'encheresduo', 'à 6 : en duo si on le choisit');
  assert.equal(J.creer(gens(6), {}, ctx()).jeu, 'encheres'); assert.throws(() => J.creer(gens(8), {}, ctx({ local: true })), /téléphone/);
  const d = J.creer(gens(8), {}, ctx()), t = d.tables[0]; J.agir(d, t.tour, { type: 'passer' }, ctx()); assert.equal(J.vue(d, 'j0').jeu, 'encheresduo', 'le jeu passe la main au duo');
  assert.throws(() => partie(7), /nombre pair/); assert.throws(() => partie(4), /6 à 12/);
  for (const [n, cagnotte, manches] of [[6, 36, 8], [8, 36, 7], [10, 28, 6], [12, 28, 5]]) {
    const e = partie(n);
    assert.equal(e.equipes.length, n / 2); assert.ok(e.equipes.every((q) => q.cagnotte === cagnotte)); assert.equal(e.manches, manches);
    assert.deepEqual(e.tables[0].etal, e.tables[1].etal, 'les mêmes bus aux deux tables');
    for (const q of e.equipes) assert.ok(e.tables[0].ordre.includes(q.joueurs[0]) && e.tables[1].ordre.includes(q.joueurs[1]), 'un partenaire à chaque table');
  }
});

test('enchères en duo : la cagnotte est bloquée par la mise du partenaire', () => {
  const e = partie(6), [a, b] = e.equipes[0].joueurs, [ta, tb] = e.tables;
  e.equipes[0].cagnotte = 10;
  // a et b ouvrent chacun leur table (les premiers de chaque table sont de la même équipe)
  assert.equal(ta.tour, a); assert.equal(tb.tour, b);
  faire(e, a, 'encherir', { montant: 6 }); assert.equal(libre(e, b), 4);
  assert.throws(() => faire(e, b, 'encherir', { montant: 5 }), /jusqu’à 4 000 €/);
  faire(e, b, 'encherir', { montant: 4 }); assert.equal(libre(e, a), 0);
  const v = encheresduo.vue(e, a); assert.ok(!v.tables[1].etal, 'on ne voit pas l’autre table pendant les enchères'); assert.equal(v.libre, 0);
  // a monte sur sa propre mise : seul ce qui dépasse compte
  for (const p of ta.ordre.slice(1)) faire(e, p, 'passer');
  assert.equal(e.equipes[0].cagnotte, 4, 'a remporte le plus gros et paie 6');
  assert.ok(e.bus[a].every((x) => x.t === 0)); assert.equal(ta.manche, 2); assert.equal(tb.manche, 1, 'chaque table avance à son rythme');
});

test('enchères en duo : échange secret un contre un, puis revente aux deux tables', () => {
  const e = partie(6); finirAchats(e);
  assert.equal(e.phase, 'echange'); assert.ok(Object.values(e.bus).every((b) => b.length === 8));
  const [a, b] = e.equipes[0].joueurs, va = encheresduo.vue(e, a); assert.ok(va.tables[1].bus, 'à l’échange, on voit les deux tables');
  const da = e.bus[a].slice(-2), db = e.bus[b].slice(0, 1);
  assert.throws(() => faire(e, a, 'donner', { bus: e.bus[b].slice(0, 1) }), /pas ce bus/);
  assert.throws(() => faire(e, a, 'donner', { bus: e.bus[a].slice(0, 3) }), /2 bus au plus/);
  faire(e, a, 'donner', { bus: da }); faire(e, b, 'donner', { bus: db });
  assert.throws(() => faire(e, a, 'pret'), /autant/);
  faire(e, b, 'donner', { bus: e.bus[b].slice(0, 2) }); faire(e, a, 'pret'); faire(e, b, 'donner', { bus: e.bus[b].slice(1, 3) });
  assert.equal(e.prets[a], false, 'changer de bus annule l’accord');
  const donnesB = e.bus[b].slice(1, 3); faire(e, a, 'pret'); faire(e, b, 'pret');
  for (const q of e.equipes.slice(1)) for (const p of q.joueurs) faire(e, p, 'pret');
  assert.equal(e.phase, 'vente');
  assert.ok(da.every((x) => e.bus[b].some((y) => y.n === x.n && y.t === x.t))); assert.ok(donnesB.every((x) => e.bus[a].some((y) => y.n === x.n && y.t === x.t)));
  assert.ok(Object.values(e.bus).every((x) => x.length === 8)); assert.equal(e.chequesManche.length, 3);
  while (e.phase === 'vente') for (const p of e.ordre) if (e.phase === 'vente' && !e.ventes[p]) faire(e, p, 'vendre', { bus: e.bus[p][0] });
  assert.equal(e.phase, 'fin');
  const tot = (q) => q.cagnotte + q.joueurs.reduce((s, p) => s + e.gains[p].reduce((x, c) => x + c, 0), 0), best = Math.max(...e.equipes.map(tot));
  assert.ok(encheresduo.vainqueurs(e).length >= 2); assert.ok(encheresduo.vainqueurs(e).every((p) => tot(e.equipes.find((q) => q.joueurs.includes(p))) === best));
});

test('enchères en duo : égalités, l’hôte débloque, départs', () => {
  assert.ok(bat({ n: 27, t: 0 }, { n: 27, t: 1 }, 0)); assert.ok(bat({ n: 27, t: 1 }, { n: 27, t: 0 }, 1)); assert.ok(!bat({ n: 26, t: 0 }, { n: 27, t: 1 }, 0));
  const e = partie(6); finirAchats(e);
  const [a] = e.equipes[0].joueurs;
  encheresduo.agir(e, a, { type: 'forcer' }, ctx()); assert.equal(e.phase, 'vente', 'l’hôte saute l’échange');
  // à la revente, deux bus de même numéro à la même table : celui de la couleur de la table gagne
  const t0 = e.tables[0].ordre, [p, q] = t0;
  e.bus[p] = [{ n: 27, t: 1 }, ...e.bus[p].slice(1)]; e.bus[q] = [{ n: 27, t: 0 }, ...e.bus[q].slice(1)];
  faire(e, p, 'vendre', { bus: { n: 27, t: 1 } }); faire(e, q, 'vendre', { bus: { n: 27, t: 0 } });
  encheresduo.agir(e, a, { type: 'forcer' }, ctx());
  const r = e.dernier[0]; assert.ok(r.findIndex((v) => v.par === q) < r.findIndex((v) => v.par === p), 'le 27 bleu bat le 27 jaune à la table bleue');
  const f = partie(6), tour = f.tables[0].tour; encheresduo.partir(f, tour, ctx()); assert.notEqual(f.tables[0].tour, tour, 'on n’attend pas celui qui part');
  const g = partie(6); encheresduo.agir(g, 'j0', { type: 'forcer' }, ctx()); assert.ok(g.tables.every((t) => t.ordre.some((p2) => g.bus[p2].length === 1)), 'l’hôte fait passer ceux qui traînent');
});
