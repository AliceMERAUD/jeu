import test from 'node:test';
import assert from 'node:assert/strict';
import { agirTrajet, classementTrajet, creerTrajet, foule, reprendreTrajet, ticTrajet } from '../public/js/jeux/trajet.js';
import { JEUX } from '../public/js/jeux/index.js';
import { pointsDePlace } from '../public/js/jeux/imposteur.js';
import { MINIS } from '../public/js/jeux/minis.js';
import { bonneLettre } from '../public/js/jeux/bac.js';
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
  jouer('bingo'); assert.equal(p().statut, 'ferme'); s.agir(a, { type: 'retour' }); assert.equal(p().statut, 'ouvert'); assert.equal(p().mises.length, 3);
  jouer('bingo', { taille: 3, photos: 'libre' }); for (const i of [0, 4, 8]) s.jouer(b, { type: 'cocher', i }); s.jouer(a, { type: 'valider' });
  const regle = s.trajet.paris.find((x) => x.texte.includes('Bingo')); assert.equal(regle.statut, 'fini'); assert.deepEqual(regle.resultat, [b.id]); assert.ok(s.trajet.joueurs[a.id].solde > 100); assert.equal(p().statut, 'ouvert'); assert.equal(p().mises.length, 0);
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
  let n = p.vue('a').copies.map((l) => l.map((c) => c.points)); assert.deepEqual(n, [[1, 1, 2], [1, 0, 1], [1, 0, 1], [2, 0, 2]]);
  p.agir('b', 'contester', { qui: 'c', i: 3 }); n = p.vue('a').copies[3].map((c) => c.points); assert.deepEqual(n, [2, 0, 0]); p.agir('c', 'contester', { qui: 'c', i: 3 });
  p.agir('a', 'suivant', { manche: 1 }); assert.deepEqual(p.etat.points, { a: 5, b: 1, c: 4 }); assert.deepEqual(JEUX.bac.vainqueurs(p.etat), ['a']);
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

test('imposteur : 15 mini-jeux, une seule aide, secrète, et chacun son tour', () => {
  assert.equal(MINIS.length, 15); for (const m of MINIS) { const t = JSON.stringify(m.creer(Math.random)); assert.ok(t.length < 12_000, m.id + t.length); assert.ok(m.dire(m.min) && m.aide && m.consigne); }
  const p = partie('imposteur', 5, { manches: 15 }), imp = [], minis = [];
  while (p.etat.phase !== 'fin') {
    const aides = [...'abcde'].filter((x) => p.vue(x).aide); assert.equal(aides.length, 1); imp.push(aides[0]); minis.push(p.etat.mini);
    const autre = [...'abcde'].find((x) => x !== aides[0]), { aide, ...v } = p.vue(autre), { aide: b, moi, ...w } = p.vue(aides[0]); assert.deepEqual({ ...v, moi: 0 }, { ...w, moi: 0 }, 'rien d’autre ne distingue l’imposteur'); assert.ok(aide === false && b === true && moi);
    [...'abcde'].forEach((x, i) => p.agir(x, 'score', { manche: p.etat.manche, valeur: i * 3 + 5 })); assert.equal(p.etat.phase, 'vote'); assert.ok(!('resultat' in p.vue('a')));
    for (const x of 'abcde') p.agir(x, 'voter', { pour: x === 'a' ? 'b' : 'a' }); p.agir('a', 'suivant', { manche: p.etat.manche });
  }
  assert.equal(new Set(minis).size, 15); for (const x of 'abcde') assert.equal(imp.filter((y) => y === x).length, 3);
});

test('imposteur : points de place, vol et bonus', () => {
  const pts = (s, sens) => Object.fromEntries(pointsDePlace(s, sens).map((x) => [x.joueur, x.points]));
  assert.deepEqual(pts({ a: 9, b: 5, c: 1 }, 'haut'), { a: 10, b: 5, c: 0 }); assert.deepEqual(pts({ a: 9, b: 5, c: 1 }, 'bas'), { a: 0, b: 5, c: 10 }); assert.deepEqual(pts({ a: 5, b: 5, c: null }, 'bas'), { a: 8, b: 8, c: 0 });
  const p = partie('imposteur', 4, { vol: 15, bonus: 5 }), i = p.etat.imposteur, [x, y, z] = [...'abcd'].filter((q) => q !== i); const m = MINIS.find((q) => q.id === p.etat.mini);
  p.agir(i, 'score', { manche: 1, valeur: m.sens === 'haut' ? m.max : m.min }); for (const q of [x, y, z]) p.agir(q, 'score', { manche: 1, valeur: m.sens === 'haut' ? m.min : m.max });
  assert.equal(p.etat.points[i], 10); const b = p.etat.points[x]; p.agir(i, 'voter', { pour: x }); p.agir(x, 'voter', { pour: i }); p.agir(y, 'voter', { pour: z }); p.agir(z, 'voter', { pour: y });
  assert.equal(p.etat.points[x], b + 5); assert.equal(p.etat.points[i], 10); assert.ok(p.etat.resultat.echappe); // −5 volés, +5 de bonus
});

test('imposteur : les points sont équitables', () => {
  // Joueurs de niveaux variables ; l'aide améliore la place ; on compare une manche d'imposteur à une manche normale.
  for (const n of [4, 6, 10]) {
    const gain = (p) => { let imp = 0, norm = 0, N = 4000; for (let k = 0; k < N; k++) {
      const force = Array.from({ length: n }, (_, i) => Math.random() + (i === 0 ? 0.35 : 0)), c = pointsDePlace(Object.fromEntries(force.map((f, i) => [i, f])), 'haut'), part = Math.round(12 / (n - 1));
      const bons = Array.from({ length: n - 1 }, () => Math.random() < p).filter(Boolean).length; imp += c.find((x) => x.joueur === '0').points - bons * part + (bons < (n - 1) / 2 ? 5 : 0); norm += c.filter((x) => x.joueur !== '0').reduce((s, x) => s + x.points, 0) / (n - 1) + (bons * part) / (n - 1);
    } return (imp - norm) / N; };
    assert.ok(Math.abs(gain(0.42)) < 2.8, `${n} joueurs, vote à 42 % : ${gain(0.42)}`); assert.ok(gain(0.25) > 1, `discret : ${gain(0.25)}`); assert.ok(gain(0.75) < -3, `repéré : ${gain(0.75)}`);
  }
});
