import test from 'node:test';
import assert from 'node:assert/strict';
import { agirTrajet, classementTrajet, creerTrajet, foule, reprendreTrajet, ticTrajet } from '../public/js/jeux/trajet.js';
import { JEUX } from '../public/js/jeux/index.js';
import { maxImposteurs, pointsDePlace } from '../public/js/jeux/imposteur.js';
import { MINIS } from '../public/js/jeux/minis.js';
import { ESTIMATIONS } from '../public/js/jeux/contenus.js';
import { bonneLettre, anonyme } from '../public/js/jeux/bac.js';
import { SCENARIOS, verifier } from '../public/js/jeux/enigmes.js';
import { Salon } from '../serveur/salon.js';
import { demarrer } from '../serveur/index.js';

const H = 3600_000;
function trajet(n = 10, minutes = 420) {
  const ctx = { maintenant: 1_800_000_000_000, hote: true, joueurs: [...'abcdefghijkl'.slice(0, n)].map((id) => ({ id, nom: id.toUpperCase() })) };
  const t = creerTrajet({ minutes }, ctx), agir = (p, type, a = {}) => agirTrajet(t, p, { type, ...a }, { ...ctx, hote: p === 'a' });
  return { t, ctx, agir, pari: (id) => t.paris.find((p) => p.id === id), dernier: () => t.paris.at(-1) };
}

test('paris : le premier à donner une réponse a la meilleure cote, les suivants moins', () => {
  const { ctx, agir, pari } = trajet(), v = ctx.maintenant + 7 * H;
  for (const p of 'abcdefghi') agir(p, 'miser', { pari: 'arrivee', val: v, mise: 10 });
  agir('j', 'miser', { pari: 'arrivee', val: v + H, mise: 10 });
  const c = pari('arrivee').mises.map((m) => m.cote);
  assert.equal(c[0], 3); for (let i = 1; i < 8; i++) assert.ok(c[i] < c[i - 1] || i > 6); assert.equal(c[9], 3, 'une réponse nouvelle garde la pleine cote');
  assert.throws(() => agir('a', 'miser', { pari: 'arrivee', val: v, mise: 10 }), /déjà/);
});

test('paris : miser tard rapporte moins, et plus de monde rapporte plus', () => {
  const { t, ctx, agir, pari } = trajet();
  agir('a', 'miser', { pari: 'prochain', val: 'b', mise: 10 }); ctx.maintenant += 3.5 * H; agir('b', 'miser', { pari: 'prochain', val: 'c', mise: 10 });
  const [x, y] = pari('prochain').mises; assert.ok(Math.abs(y.cote / x.cote - 0.7) < 0.02);
  assert.equal(foule({ mises: Array(1) }), 1); assert.ok(foule({ mises: Array(5) }) > foule({ mises: Array(3) })); assert.equal(foule({ mises: Array(30) }), 2);
  ctx.maintenant += 2 * H; assert.ok(ticTrajet(t, ctx.maintenant)); assert.throws(() => agir('c', 'miser', { pari: 'arrivee', val: ctx.maintenant + H, mise: 10 }), /Trop tard/);
});

test('paris inventés : remboursés sous 3 parieurs, confirmés par quelqu’un d’autre', () => {
  const { t, agir, dernier } = trajet(5);
  agir('b', 'creer', { genre: 'choix', texte: 'Qui a le meilleur goûter ?', options: ['Chips', 'Fruits', 'Chips'] });
  assert.deepEqual(dernier().options, ['Chips', 'Fruits']);
  const p = dernier().id; agir('a', 'miser', { pari: p, val: 0, mise: 50 }); agir('b', 'miser', { pari: p, val: 1, mise: 20 });
  agir('b', 'proposer', { pari: p, val: 0 }); assert.throws(() => agir('b', 'confirmer', { pari: p })); agir('c', 'confirmer', { pari: p });
  assert.equal(dernier().statut, 'rembourse'); assert.equal(t.joueurs.a.solde, 100); assert.equal(t.joueurs.b.solde, 100);
  agir('b', 'creer', { genre: 'ouinon', texte: 'Le bus va klaxonner ?' }); const q = dernier().id;
  for (const x of 'abc') agir(x, 'miser', { pari: q, val: x === 'c' ? 1 : 0, mise: 10 });
  agir('c', 'proposer', { pari: q, val: 1 }); agir('a', 'refuser', { pari: q }); assert.equal(dernier().statut, 'ferme'); assert.equal(t.joueurs.c.solde, 90);
  agir('a', 'proposer', { pari: q, val: 0 }); agir('c', 'confirmer', { pari: q });
  assert.equal(t.joueurs.a.solde, 90 + Math.round(10 * 2 * 1.2)); assert.equal(t.joueurs.b.solde, 90 + Math.round(10 * 1.7 * 1.2)); assert.equal(t.joueurs.c.solde, 90);
  assert.throws(() => agir('a', 'creer', { genre: 'ouinon', texte: 'x' })); assert.throws(() => agir('b', 'arriver'));
});

test('paris : arrivée, le plus proche gagne, pile rapporte plus, secours, fin', () => {
  const { t, ctx, agir, pari } = trajet(4, 120), v = ctx.maintenant + 2 * H;
  agir('a', 'miser', { pari: 'arrivee', val: v, mise: 50 }); agir('b', 'miser', { pari: 'arrivee', val: v + 600_000, mise: 50 }); agir('b', 'miser', { pari: 'prochain', val: 'a', mise: 50 });
  assert.throws(() => agir('b', 'creer', { modele: 'dort' }) || agir('c', 'miser', { pari: t.paris.at(-1).id, val: 'c', mise: 5 }), /toi-même/);
  ctx.maintenant = v + 60_000; agir('a', 'arriver'); assert.equal(pari('arrivee').statut, 'fini'); assert.equal(t.joueurs.a.solde, 50 + Math.round(50 * 3 * 1.1 * 1.5)); assert.equal(t.joueurs.b.solde, 0);
  agir('a', 'terminer'); assert.ok(t.fini); assert.equal(t.joueurs.b.solde, 50); assert.equal(classementTrajet(t)[0].id, 'a'); assert.throws(() => agir('a', 'miser', { pari: 'prochain', val: 'a', mise: 5 }));
});

test('paris : prochain jeu réglé tout seul, jeux coopératifs ignorés, abandon rouvert', () => {
  const s = new Salon('TEST'), js = ['Ana', 'Bob', 'Cléo', 'Dan'].map((n) => s.entrer(n)), [a, b, c] = js;
  s.parier(a, { type: 'demarrer', minutes: 300 }); assert.throws(() => s.parier(b, { type: 'demarrer', minutes: 300 }));
  const p = () => s.trajet.paris.find((x) => x.id === 'prochain'); for (const j of [a, b, c]) s.parier(j, { type: 'miser', pari: 'prochain', val: b.id, mise: 10 });
  const jouer = (id, r = {}) => { s.agir(a, { type: 'choisir', jeu: id }); s.agir(a, { type: 'regler', reglages: r }); s.agir(a, { type: 'lancer' }); };
  jouer('unique'); assert.equal(p().statut, 'ouvert'); s.agir(a, { type: 'retour' });
  jouer('phares'); assert.equal(p().statut, 'ferme'); s.agir(a, { type: 'retour' }); assert.equal(p().statut, 'ouvert'); assert.equal(p().mises.length, 3);
  jouer('phares'); s.jouer(b, { type: 'plan', plan: s.partie.cache }); while (s.partie.tour !== b.id) s.jouer(a, { type: 'forcer' }); s.jouer(b, { type: 'proposer' });
  const regle = s.trajet.paris.find((x) => x.texte.includes('phares')); assert.equal(regle.statut, 'fini'); assert.deepEqual(regle.resultat, [b.id]); assert.ok(s.trajet.joueurs[a.id].solde > 100); assert.equal(p().statut, 'ouvert'); assert.equal(p().mises.length, 0);
});

test('paris : le salon renaît de la copie d’un téléphone après un arrêt du serveur', async () => {
  const srv = await demarrer(0);
  try {
    const s = new Salon('ABCD'), [a, b] = [s.entrer('Ana'), s.entrer('Bob')]; s.parier(a, { type: 'demarrer', minutes: 420 }); s.parier(b, { type: 'miser', pari: 'prochain', val: a.id, mise: 30 });
    const copie = JSON.parse(JSON.stringify({ hote: a.id, joueurs: s.vue(a).salon.joueurs, trajet: s.vue(a).trajet })); assert.ok(!JSON.stringify(copie).includes(a.jeton));
    const { WebSocket } = await import('ws');
    const ouvrir = (m) => new Promise((ok) => { const w = new WebSocket(`ws://localhost:${srv.port}/ws`), recu = []; w.on('open', () => w.send(JSON.stringify(m))); w.on('message', (d) => { recu.push(JSON.parse(d)); const e = recu.find((x) => x.t === 'etat' || x.t === 'introuvable'); if (e) ok([e, recu, w]); }); });
    const [vide] = await ouvrir({ t: 'entrer', code: 'ABCD', nom: 'Ana', jeton: a.jeton, reprise: true }); assert.equal(vide.t, 'introuvable');
    const [e] = await ouvrir({ t: 'entrer', code: 'ABCD', nom: 'Ana', jeton: a.jeton, reprise: true, copie }); assert.equal(e.t, 'etat'); assert.equal(e.trajet.joueurs[b.id].solde, 70); assert.equal(e.salon.moi, a.id); assert.equal(e.salon.hote, a.id);
    const [f] = await ouvrir({ t: 'entrer', code: 'ABCD', nom: 'Bob', jeton: b.jeton, reprise: true }); assert.equal(f.salon.moi, b.id);
    const [g] = await ouvrir({ t: 'entrer', code: 'ABCD', nom: 'Zed', jeton: 'x', reprise: true }); assert.equal(g.t, 'introuvable');
  } finally { srv.fermer(); }
  for (const mauvais of [null, {}, { v: 1, paris: 3 }, { v: 2, paris: [] }]) assert.equal(reprendreTrajet(mauvais), null);
});

function partie(jeu, n, reglages = {}, plus = {}) {
  const ctx = { maintenant: 0, hote: true, ...plus }, etat = JEUX[jeu].creer([...'abcdefghijkl'.slice(0, n)].map((id) => ({ id, nom: id.toUpperCase() })), reglages, ctx);
  return { etat, ctx, agir: (p, type, a = {}) => JEUX[jeu].agir(etat, p, { type, ...a }, ctx), vue: (p) => JEUX[jeu].vue(etat, p), tic: (ms) => { ctx.maintenant += ms; return JEUX[jeu].tic(etat, ctx); } };
}

test('valise : durée secrète, passages, renvoi, vies, vainqueur', () => {
  const p = partie('valise', 3, { vies: 1 }), q = p.etat.porteur; p.agir(q, 'ouvrir');
  assert.ok(!JSON.stringify(p.vue(q)).includes(String(p.etat.boum))); assert.ok(!('boum' in p.vue(q)));
  p.agir(q, 'passer', { n: 0 }); p.agir(q, 'passer', { n: 0 }); const r = p.etat.porteur; assert.notEqual(r, q); assert.throws(() => p.agir(q, 'renvoyer', { n: 1 }));
  p.agir(r, 'renvoyer', { n: 1 }); assert.equal(p.etat.porteur, q); p.tic(60_000); assert.equal(p.etat.perdant, q); assert.equal(p.etat.vies[q], 0);
  p.agir('a', 'suivant', { manche: 1 }); assert.notEqual(p.etat.porteur, q); p.agir(p.etat.porteur, 'ouvrir'); p.tic(60_000); p.agir('a', 'suivant', { manche: 2 }); assert.equal(p.etat.phase, 'fin'); assert.equal(JEUX.valise.vainqueurs(p.etat).length, 1);
});

test('petit bac : lettre, articles, doublons, contestation, stop', () => {
  assert.ok(bonneLettre('l’éléphant', 'E') && bonneLettre('Une école', 'E') && bonneLettre('Lampe', 'L') && bonneLettre('Les Landes', 'L') && !bonneLettre('', 'A') && !bonneLettre('bus', 'A'));
  const p = partie('bac', 3, { categories: 4, manches: 1 }); p.etat.lettre = 'B'; const ecrire = (x, m) => m.forEach((texte, i) => p.agir(x, 'ecrire', { i, texte }));
  ecrire('b', ['banane', 'ours', '']); assert.throws(() => p.agir('b', 'stop')); assert.ok(!JSON.stringify(p.vue('a')).includes('banane'));
  ecrire('a', ['des bananes', 'baleine', 'bus', 'bof']); p.agir('a', 'stop'); assert.ok(p.etat.fin <= 10_000); ecrire('c', ['bus', 'balaine', 'bus', 'bzz']); p.tic(10_001);
  const va = p.vue('a'); assert.ok(va.copies.every((l) => l[0].moi && l.slice(1).every((c) => !c.moi)), 'ma réponse en premier');
  assert.ok(!/joueur|contestePar/.test(JSON.stringify(va.copies)), 'pas de prénom ni de qui conteste');
  let n = va.copies.map((l) => [l[0].points, ...l.slice(1).map((c) => c.points).sort()]); assert.deepEqual(n, [[1, 1, 2], [1, 0, 1], [1, 0, 1], [2, 0, 2]]);
  const cleC = p.vue('b').copies[3].find((c) => c.texte === 'bzz').cle; assert.equal(cleC, anonyme(p.etat, 3, 'c'));
  p.agir('b', 'contester', { cle: cleC, i: 3 }); assert.ok(p.vue('b').copies[3].find((c) => c.cle === cleC).conteste); assert.ok(!p.vue('a').copies[3].find((c) => c.cle === cleC).conteste);
  n = p.vue('a').copies[3].map((c) => c.points); assert.deepEqual([n[0], ...n.slice(1).sort()], [2, 0, 0]); p.agir('c', 'contester', { cle: cleC, i: 3 }); assert.ok(!p.vue('c').copies[3].find((c) => c.cle === cleC).conteste, 'on ne conteste pas sa propre réponse');
  JEUX.bac.pret(p.etat, 'b'); assert.ok(p.vue('b').valide && p.vue('b').copies[3].some((c) => c.joueur === 'c'), 'après « tout est bon », on voit les prénoms');
  assert.ok(!p.vue('a').valide && !JSON.stringify(p.vue('a').copies).includes('joueur'), 'les autres, pas encore'); assert.throws(() => p.agir('b', 'contester', { cle: cleC, i: 3 }), /plus contester/);
  p.agir('a', 'suivant', { manche: 1 }); assert.equal(p.etat.phase, 'devoile'); assert.ok(p.vue('a').copies.every((l) => l.every((c) => c.moi || c.joueur)), 'tout le monde voit qui a écrit quoi');
  assert.deepEqual(p.etat.points, { a: 5, b: 1, c: 4 }); p.tic(p.etat.fin + 1); assert.equal(p.etat.phase, 'fin'); assert.deepEqual(JEUX.bac.vainqueurs(p.etat), ['a']);
});

test('code : morceaux tous distribués, solution jamais envoyée, malus, victoire', () => {
  for (const s of SCENARIOS) for (const n of [2, 3, 5, 8]) {
    const p = partie('code', n, { histoire: s.id, minutes: 10 }); p.agir('a', 'commencer');
    for (let e = 0; e < 5; e++) {
      const x = p.etat.enigmes[e], vus = new Set([...'abcdefgh'.slice(0, n)].flatMap((q) => p.vue(q).morceaux.map((m) => JSON.stringify(m)))); assert.equal(vus.size, new Set(x.morceaux.map((m) => JSON.stringify(m))).size, x.type);
      const v = p.vue('a'); assert.ok(!('solution' in v)); assert.ok(x.morceaux.length < 3 || p.vue('a').morceaux.length < x.morceaux.length);
      const fin = p.etat.fin; p.agir('b', 'repondre', { etape: e, valeur: 'raté' }); assert.equal(p.etat.fin, fin - 20_000); p.agir('a', 'indice'); p.agir('a', 'indice'); assert.equal(p.etat.fin, fin - 65_000); assert.ok(p.etat.indice.length < 120);
      const bon = x.saisie.genre === 'ordre' ? x.solution.split(',') : x.solution; assert.ok(verifier(x, bon)); p.agir('a', 'repondre', { etape: e, valeur: bon }); p.agir('b', 'repondre', { etape: e, valeur: 'double appui' });
    }
    assert.equal(p.etat.phase, 'fin'); assert.ok(p.etat.gagne);
  }
  const p = partie('code', 2, { minutes: 5 }); p.agir('a', 'commencer'); p.tic(300_001); assert.equal(p.etat.gagne, false);
});

test('imposteur : 30 mini-jeux, une seule aide, secrète', () => {
  assert.equal(MINIS.length, 30); assert.equal(new Set(MINIS.map((m) => m.id)).size, 30); for (const m of MINIS) { const t = JSON.stringify(m.creer(Math.random)); assert.ok(t.length < 12_000, m.id + t.length); assert.ok(m.dire(m.min) && m.aide && m.consigne); }
  const p = partie('imposteur', 5, { manches: 15 }), imp = [], minis = [];
  while (p.etat.phase !== 'fin') {
    const aides = [...'abcde'].filter((x) => p.vue(x).aide); assert.equal(aides.length, 1); imp.push(aides[0]); minis.push(p.etat.mini);
    const autre = [...'abcde'].find((x) => x !== aides[0]), { aide, ...v } = p.vue(autre), { aide: b, moi, ...w } = p.vue(aides[0]); assert.deepEqual({ ...v, moi: 0 }, { ...w, moi: 0 }, 'rien d’autre ne distingue l’imposteur'); assert.ok(aide === false && b === true && moi);
    [...'abcde'].forEach((x, i) => p.agir(x, 'score', { manche: p.etat.manche, valeur: i * 3 + 5 })); assert.equal(p.etat.phase, 'vote'); assert.ok(!('resultat' in p.vue('a')));
    for (const x of [aides[0], ...[...'abcde'].filter((y) => y !== aides[0])]) p.agir(x, 'voter', { pour: x === 'a' ? 'b' : 'a' }); p.agir('a', 'suivant', { manche: p.etat.manche });
  }
  assert.equal(new Set(minis).size, 15); assert.equal(imp.length, 15);
});

/** Joue une manche : ordre du meilleur au moins bon, puis votes { joueur: cible }. */
function manche(p, ordre, votes) {
  for (const q of 'abcdefghijkl') if (p.etat.ordre.includes(q) && !ordre.includes(q)) p.agir(q, 'score', { manche: p.etat.manche, valeur: null });
  Object.assign(p.etat, { mini: 'doigts' }); ordre.forEach((q, i) => p.agir(q, 'score', { manche: p.etat.manche, valeur: 60 - i, depart: 10 }));
  const imp = (q) => p.etat.imposteurs.includes(q); // l'imposteur vote avant les autres : on ne l'attend pas
  for (const [q, pour] of Object.entries(votes).sort((x, y) => imp(y[0]) - imp(x[0]))) p.agir(q, 'voter', { pour });
  if (p.etat.phase === 'vote') p.agir('a', 'forcer');
}

test('imposteur : un classement sans ex aequo, 10 points au dernier et 10 de plus par place', () => {
  const c = (s, sens) => pointsDePlace(s, sens).map((x) => [x.joueur, x.place, x.points]);
  assert.deepEqual(c({ a: { v: 1, d: 0 }, b: { v: 9, d: 0 }, c: { v: 5, d: 0 }, d: { v: 3, d: 0 } }, 'haut'), [['b', 1, 40], ['c', 2, 30], ['d', 3, 20], ['a', 4, 10]]);
  assert.deepEqual(c({ a: { v: 1, d: 0 }, b: { v: 9, d: 0 }, c: null }, 'bas'), [['a', 1, 30], ['b', 2, 20], ['c', 3, 0]]);
  assert.deepEqual(c({ a: { v: 5, d: 900 }, b: { v: 5, d: 400 }, c: { v: 5, d: 700 } }, 'haut').map((x) => x[0]), ['b', 'c', 'a'], 'à score égal, le plus rapide');
  for (const sens of ['haut', 'bas']) assert.deepEqual(c({ a: { v: 5, d: 1 }, b: { v: 5, d: 1 }, c: { v: 5, d: 1 } }, sens).map((x) => x[1]), [1, 2, 3], 'même à égalité totale');
  const p = partie('imposteur', 3); p.etat.mini = 'compte'; // valeurs trafiquées
  p.agir('a', 'score', { manche: 1, valeur: 4, depart: -5 }); p.agir('b', 'score', { manche: 1, valeur: 4, depart: 'x' }); p.agir('c', 'score', { manche: 1, valeur: 'NaN' });
  assert.deepEqual(p.etat.classement.map((x) => x.joueur), ['a', 'b', 'c']); assert.equal(p.etat.gains.c, 0);
});

test('imposteur : un vote déplace 10 points, jamais plus que ce que la manche a rapporté', () => {
  let p = partie('imposteur', 4), i = p.etat.imposteurs[0], [x, y, z] = [...'abcd'].filter((q) => q !== i);
  manche(p, [i, x, y, z], { [i]: x, [x]: i, [y]: z }); // z ne vote pas
  // y accuse z à tort : 7 pour l'imposteur, 3 pour z. z ne vote pas : 10 pour l'imposteur
  assert.deepEqual(p.etat.resultat.vote, { [i]: 7, [x]: 10, [y]: -10, [z]: -10 }); assert.deepEqual(p.etat.resultat.accuses, { [z]: 3 }); assert.deepEqual([i, x, y, z].map((q) => p.etat.points[q]), [47, 40, 10, 3]);
  p = partie('imposteur', 4); i = p.etat.imposteurs[0]; [x, y, z] = [...'abcd'].filter((q) => q !== i);
  manche(p, [x, y, z, i], { [i]: x, [x]: i, [y]: i, [z]: i }); assert.equal(p.etat.points[i], 0, 'dernier et démasqué par tous : il perd ses 10 points, pas 30'); assert.equal(p.etat.points[z], 30);
  p = partie('imposteur', 4); i = p.etat.imposteurs[0]; [x, y, z] = [...'abcd'].filter((q) => q !== i);
  manche(p, [x, y, z], { [x]: y, [y]: x, [z]: i }); assert.deepEqual(p.etat.resultat.vote, { [i]: 0, [x]: 0, [y]: 0, [z]: 10 }, 'un imposteur qui n’a pas joué ne vole rien');
  for (let k = 0; k < 400; k++) { // au hasard, avec absents et votes manquants
    const n = 3 + (k % 10), q = partie('imposteur', n), tous = [...q.etat.ordre]; let avant = {};
    while (q.etat.phase !== 'fin') {
      avant = { ...q.etat.points }; const jouent = tous.filter(() => Math.random() < 0.9).sort(() => Math.random() - 0.5), v = {};
      for (const j of tous) if (Math.random() < 0.9) { const c = tous.filter((m) => m !== j); v[j] = c[Math.floor(Math.random() * c.length)]; }
      manche(q, jouent, v); assert.equal(q.etat.phase, 'resultat');
      const r = q.etat.resultat; assert.ok(!(r.imposteurs[0] in r.accuses)); for (const [j, a] of Object.entries(r.accuses)) assert.equal(a, 3 * tous.filter((m) => m !== r.imposteurs[0] && r.votes[m] === j && r.vote[m]).length);
      for (const j of tous) { assert.ok(q.etat.points[j] >= (avant[j] ?? 0), 'une manche ne fait jamais perdre de points en tout'); }
      q.agir('a', 'suivant', { manche: q.etat.manche });
    }
    assert.equal(q.etat.manche, 6); assert.ok(JEUX.imposteur.vainqueurs(q.etat).length >= 1);
  }
});

test('imposteur : égalité finale, arrivées et départs', () => {
  const p = partie('imposteur', 3); Object.assign(p.etat, { points: { a: 50, b: 50, c: 50 }, trouves: { a: 1, b: 2, c: 2 }, premiers: { c: 1 } });
  assert.deepEqual(JEUX.imposteur.vainqueurs(p.etat), ['c']);
  JEUX.imposteur.arriver(p.etat, { id: 'd', nom: 'D' }, p.ctx); 
  p.agir('a', 'forcer'); manche(p, [...p.etat.ordre], {}); p.agir('a', 'suivant', { manche: 1 }); assert.ok(p.etat.ordre.includes('d'), 'il joue dès la manche suivante');
  const q = partie('imposteur', 4), parti = q.etat.imposteurs[0]; JEUX.imposteur.partir(q.etat, parti, q.ctx); assert.equal(q.etat.manche, 1); assert.ok(!q.etat.imposteurs.includes(parti) && q.etat.imposteurs.length === 1, 'manche refaite avec un autre');
  // Tiré au hasard : tout le monde a la même chance, et on peut l'être deux fois de suite ou jamais.
  const n = { a: 0, b: 0, c: 0, d: 0 }; let suite = 0, jamais = 0;
  for (let k = 0; k < 400; k++) { const r = partie('imposteur', 4, { manches: 5 }), l = []; while (r.etat.phase !== 'fin') { l.push(r.etat.imposteurs[0]); manche(r, [...r.etat.ordre], {}); r.agir('a', 'suivant', { manche: r.etat.manche }); } l.forEach((x, m) => { n[x]++; suite += x === l[m - 1]; }); jamais += new Set(l).size < 4; assert.equal(l.length, 5); }
  for (const x of Object.values(n)) assert.ok(x > 400 && x < 600, JSON.stringify(n)); assert.ok(suite > 200 && jamais > 200);
});

test('imposteur : être l’imposteur est avantageux si moins de la moitié le trouve, risqué sinon', () => {
  for (const n of [4, 6, 10]) {
    const gain = (proba) => { let imp = 0, norm = 0; const N = 4000; for (let k = 0; k < N; k++) {
      const c = pointsDePlace(Object.fromEntries(Array.from({ length: n }, (_, i) => [i, { v: Math.random() + (i === 0 ? 0.35 : 0), d: 0 }])), 'haut'), g = Object.fromEntries(c.map((x) => [x.joueur, x.points])), bons = Array.from({ length: n - 1 }, () => Math.random() < proba).filter(Boolean).length;
      const vole = 7 * (n - 1 - bons), rates = 10 * (n - 1 - bons), console_ = 3 * (n - 1 - bons); imp += g[0] + vole - Math.min(10 * bons, g[0] + vole); norm += (Object.entries(g).filter(([j]) => j !== '0').reduce((s, [, x]) => s + x, 0) + 10 * bons - rates + console_) / (n - 1);
    } return (imp - norm) / N; };
    console.log(`# ${n} joueurs : ${[0.2, 0.35, 0.5, 0.65, 0.8].map((x) => `${x * 100} % → ${gain(x).toFixed(0)}`).join(', ')}`);
    assert.ok(gain(0.3) > 5); assert.ok(gain(0.85) < -5);
  }
});

test('imposteur : plusieurs imposteurs, et les points se partagent', () => {
  assert.deepEqual([3, 4, 5, 7, 10, 12].map(maxImposteurs), [1, 1, 2, 3, 4, 5]);
  for (let n = 3; n <= 12; n++) for (let k = 1; k <= 5; k++) {
    const p = partie('imposteur', n, { imposteurs: k, manches: 6 }), vrai = Math.min(k, maxImposteurs(n)); assert.equal(p.vue('a').total, 6);
    while (p.etat.phase !== 'fin') {
      const imps = p.etat.imposteurs, avant = { ...p.etat.points }; assert.equal(new Set(imps).size, vrai); assert.ok(imps.length < n / 2);
      for (const x of p.etat.ordre) { const v = p.vue(x), moi = imps.includes(x); assert.equal(v.aide, moi); assert.equal(v.nbImposteurs, imps.length); assert.deepEqual(v.complices, moi ? imps.filter((y) => y !== x) : []); }
      const v = {}; for (const x of p.etat.ordre) if (Math.random() < 0.9) { const c = p.etat.ordre.filter((m) => m !== x); v[x] = c[Math.floor(Math.random() * c.length)]; }
      manche(p, [...p.etat.ordre].sort(() => Math.random() - 0.5), v); const r = p.etat.resultat, g = p.etat.gains;
      for (const x of p.etat.ordre) assert.ok(p.etat.points[x] >= (avant[x] ?? 0));
      const somme = (o) => Object.values(o).reduce((a, b) => a + b, 0), libre = imps.every((i) => -r.vote[i] < g[i]); if (libre) assert.equal(somme(r.vote) + somme(r.accuses), 0, 'rien ne se perd');
      p.agir('a', 'suivant', { manche: p.etat.manche });
    }
  }
  let p = partie('imposteur', 6, { imposteurs: 2 }), [i, j] = p.etat.imposteurs, [w, x, y, z] = [...'abcdef'].filter((q) => q !== i && q !== j);
  manche(p, [i, j, w, x, y, z], { [w]: i, [x]: i, [y]: z, [i]: j, [j]: w }); // w et x trouvent i, y accuse z, z ne vote pas : butin 7 + 10 = 17
  assert.deepEqual(p.etat.resultat.vote, { [w]: 10, [x]: 10, [y]: -10, [z]: -10, [i]: 8 - 20, [j]: 9 }, 'j, pas repéré, prend le point qui reste'); assert.deepEqual(p.etat.resultat.accuses, { [z]: 3 });
  p = partie('imposteur', 6, { imposteurs: 2 }); [i, j] = p.etat.imposteurs; JEUX.imposteur.partir(p.etat, i, p.ctx); assert.equal(p.etat.manche, 1); assert.deepEqual(p.etat.imposteurs, [j], 'l’autre continue seul');
  JEUX.imposteur.partir(p.etat, j, p.ctx); assert.equal(p.etat.manche, 1); assert.ok(p.etat.imposteurs.length >= 1, 'plus d’imposteur : manche refaite');
});

test('imposteur en ligne : départ commun, et avancée de chacun', () => {
  let t = 0; const s = new Salon('TEST', () => t), [a, b, c] = ['Ana', 'Bob', 'Cléo'].map((n) => s.entrer(n));
  s.agir(a, { type: 'choisir', jeu: 'imposteur' }); s.agir(a, { type: 'regler', reglages: { jeux: ['doigts', 'calcul', 'suite'] } }); s.agir(a, { type: 'lancer' }); const p = s.partie, pret = (j) => s.jouer(j, { type: 'pret', manche: 1 });
  s.avancer(a, { manche: 1, n: 4 }); assert.equal(s.nouvellesAvances(), null, 'rien avant le départ');
  pret(a); pret(b); pret(b); assert.equal(p.depart, null); assert.deepEqual(s.vue(c).partie.prets, [a.id, b.id]); pret(c); assert.equal(p.depart, 3000); assert.equal(p.fin, 103_000);
  t = 3500; s.avancer(a, { manche: 1, n: 4.4 }); s.avancer(b, { manche: 1, n: 9e9, x: 2 }); s.avancer(c, { manche: 1, n: 'x' }); s.avancer(c, { manche: 2, n: 1 });
  assert.deepEqual(s.nouvellesAvances(), { t: 'avances', manche: 1, j: { [a.id]: [4], [b.id]: [1000] } }); assert.equal(s.nouvellesAvances(), null, 'envoyé une seule fois');
  assert.deepEqual(p.scores, {}, 'l’avancée ne compte pas dans le score');
  const avant = p.mini; p.mini = 'slalom'; s.avancer(a, { manche: 1, n: 80, x: 1 }); assert.equal(s.nouvellesAvances(), null, 'au slalom, personne ne sait où en sont les autres'); p.mini = avant;
  for (const j of [a, b, c]) s.jouer(j, { type: 'score', manche: 1, valeur: 60, depart: 1 }); s.avancer(a, { manche: 1, n: 5 }); assert.equal(p.phase, 'vote'); assert.equal(s.nouvellesAvances(), null);
  for (const [x, y] of [[a, b], [b, c], [c, a]].sort(([x], [y]) => p.imposteurs.includes(y.id) - p.imposteurs.includes(x.id))) s.jouer(x, { type: 'voter', pour: y.id }); for (const j of [a, b, c]) s.jouer(j, { type: 'suivant', manche: 1 });
  assert.equal(p.depart, null); s.jouer(a, { type: 'pret', manche: 2 }); s.jouer(b, { type: 'pret', manche: 2 }); s.deconnecter(c); assert.equal(s.tic(), false, 'un tunnel : on l’attend 30 s'); t += 30_001; assert.ok(s.tic()); assert.equal(p.depart, t + 3000, 'on n’attend pas un absent');
  const q = partie('imposteur', 3); q.agir('a', 'pret', { manche: 1 }); assert.equal(q.tic(89_000), false); assert.equal(q.tic(2000), true); assert.ok(q.etat.depart, 'un distrait ne bloque personne');
  const l = partie('imposteur', 3, {}, { local: true }); assert.equal(l.etat.fin, null);
});

test('mini-jeux : la monnaie tombe juste et les questions de route sont lisibles', () => {
  for (let k = 0; k < 200; k++) for (const q of MINIS.find((m) => m.id === 'calcul').creer(Math.random).questions) {
    assert.equal(q.prix + q.bon, q.donne); assert.ok(q.prix > 0 && q.bon > 0); assert.equal(new Set(q.choix).size, 4); assert.ok(q.choix.includes(q.bon) && q.choix.every((x) => x > 0 && x % 10 === 0), JSON.stringify(q));
  }
  assert.ok(ESTIMATIONS.length >= 30); for (const q of ESTIMATIONS) assert.ok(q.n > 0 && q.texte.length > 10, q.texte);
});

test('imposteur : son vote ne compte pas et on ne l’attend pas', () => {
  const p = partie('imposteur', 4), i = p.etat.imposteurs[0], autres = [...'abcd'].filter((x) => x !== i);
  for (const x of 'abcd') p.agir(x, 'score', { manche: 1, valeur: 60, depart: 1 });
  p.agir(i, 'voter', { pour: autres[0] }); for (const x of autres.slice(0, 2)) p.agir(x, 'voter', { pour: i }); assert.equal(p.etat.phase, 'vote');
  p.agir(autres[2], 'voter', { pour: i }); assert.equal(p.etat.phase, 'resultat'); assert.deepEqual(p.etat.resultat.accuses, {}, 'personne ne gagne 3 points grâce au vote de l’imposteur');
  const q = partie('imposteur', 4), k = q.etat.imposteurs[0]; for (const x of 'abcd') q.agir(x, 'score', { manche: 1, valeur: 60, depart: 1 });
  for (const x of 'abcd') if (x !== k) q.agir(x, 'voter', { pour: k }); assert.equal(q.etat.phase, 'resultat', 'on n’attend pas le vote de l’imposteur');
});
