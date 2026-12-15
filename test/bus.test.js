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
    carte.route.forEach((c, i) => i && assert.equal(ecart(c, carte.route[i - 1]), 1));
    assert.equal(carte.route.at(-1) % 9, 8); assert.equal(carte.route[0] % 9, 0);
  }
  assert.equal(tousLesIndices(false).length, 32); assert.equal(tousLesIndices(true).length, 60);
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

test('un téléphone : chacun découvre son indice, puis le plateau reste public', () => {
  const p = partie(3, { depart: 1 }, { local: true });
  for (const x of 'abc') {
    p.agir(x, 'lu'); // trop tôt : la croix n'est pas posée
    assert.equal(p.etat.lus.includes(x), false);
    p.agir(x, 'croix', { case: p.trouver((c) => !p.oui(x, c)) });
    p.agir(x, 'lu');
  }
  assert.equal(p.etat.phase, 'tour');
  // se tromper devant tout le monde devient une information, sans bloquer la partie
  const c = p.trouver((i) => !p.oui('a', i));
  p.agir('a', 'proposer', { case: c });
  assert.ok(p.etat.marques.some((m) => m.case === c && m.joueur === 'a' && !m.oui)); assert.equal(p.etat.actif, 'b');
  p.agir('b', 'demander', { case: p.trouver((i) => !p.oui('c', i)), a: 'c' });
  const d = p.trouver((i) => p.oui('b', i));
  p.agir('b', 'croix', { case: d });
  assert.equal(p.etat.phase, 'penalite'); assert.ok(p.etat.marques.some((m) => m.case === d && m.joueur === 'b' && m.oui));
  p.agir('b', 'croix', { case: p.trouver((i) => !p.oui('b', i)) }); assert.equal(p.etat.actif, 'c');
  const sans = partie(3, { depart: 0 }, { local: true });
  assert.equal(sans.etat.phase, 'depart'); for (const x of 'abc') sans.agir(x, 'lu'); assert.equal(sans.etat.phase, 'tour');
});

test('les indices sont bien tirés au hasard', () => {
  for (const difficile of [false, true]) {
    const parties = 700, vus = {}, places = {};
    for (let k = 0; k < parties; k++) {
      creerEnigme(4, difficile).choix.forEach((x, i) => { vus[x.id] = (vus[x.id] ?? 0) + 1; (places[x.id] ??= [0, 0, 0, 0])[i]++; });
    }
    const ids = tousLesIndices(difficile).map((x) => x.id);
    const jamais = ids.filter((id) => !vus[id]);
    assert.ok(jamais.length <= ids.length * 0.1, 'jamais tirés : ' + jamais);
    assert.ok(Math.max(...Object.values(vus)) < parties * 0.35, 'un indice revient trop souvent');
    // aucun joueur n'est favorisé : sur l'ensemble, chaque indice tombe autant chez chacun
    for (const [id, t] of Object.entries(places)) {
      const n = t.reduce((a, b) => a + b);
      const khi2 = t.reduce((s, o) => s + (o - n / 4) ** 2 / (n / 4), 0);
      if (n > 40) assert.ok(khi2 < 27, `${id} mal réparti : ${t}`);
    }
  }
});

test('les indices de la partie d’avant ne reviennent pas tout de suite', () => {
  for (let k = 0; k < 30; k++) {
    const p = partie(4), q = partie(4, {}, { vus: p.etat.vus });
    const id = (x) => x.split('|')[2];
    assert.deepEqual(q.etat.vus.map(id).filter((i) => p.etat.vus.map(id).includes(i)), []);
  }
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
