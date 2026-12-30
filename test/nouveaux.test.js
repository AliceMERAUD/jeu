import test from 'node:test';
import assert from 'node:assert/strict';
import { JEUX } from '../public/js/jeux/index.js';
import { lignes, creerBingo, agirBingo, ticBingo, vueBingo, partirBingo, pointsBingo, gagnantsBingo } from '../public/js/jeux/bingo.js';
import { titreSimple } from '../public/js/jeux/blind.js';
import { creerDeezer } from '../serveur/deezer.js';
import { Salon } from '../serveur/salon.js';

function partie(jeu, n, reglages = {}, plus = {}) {
  const ctx = { maintenant: 0, hote: true, ...plus };
  const etat = JEUX[jeu].creer([...'abcdefghijkl'.slice(0, n)].map((id) => ({ id, nom: id.toUpperCase() })), reglages, ctx);
  return { etat, ctx, agir: (p, type, a = {}) => JEUX[jeu].agir(etat, p, { type, ...a }, ctx), vue: (p) => JEUX[jeu].vue(etat, p), tic: (ms) => { ctx.maintenant += ms; return JEUX[jeu].tic(etat, ctx); } };
}

test('qui : la majorité marque, les votes restent secrets, égalité et éparpillement', () => {
  const p = partie('qui', 4, { questions: 5 });
  p.agir('a', 'voter', { pour: 'c' }); p.agir('b', 'voter', { pour: 'c' }); p.agir('c', 'voter', { pour: 'a' });
  assert.ok(!JSON.stringify({ ...p.vue('d'), joueurs: 0, ordre: 0, ontVote: 0, moi: 0 }).includes('"c"'));
  assert.throws(() => p.agir('d', 'voter', { pour: 'z' }));
  p.agir('d', 'voter', { pour: 'd' });
  assert.deepEqual(p.etat.points, { a: 1, b: 1 }); assert.deepEqual(p.etat.resultat.elus, ['c']);
  p.agir('a', 'suivant', { numero: 1 }); p.agir('a', 'suivant', { numero: 1 }); assert.equal(p.etat.numero, 2);
  for (const x of 'abcd') p.agir(x, 'voter', { pour: x });
  assert.deepEqual(p.etat.resultat.elus, []); assert.deepEqual(p.etat.points, { a: 1, b: 1 });
  p.agir('a', 'suivant', { numero: 2 });
  p.agir('a', 'voter', { pour: 'a' }); p.tic(31_000); assert.equal(p.etat.phase, 'resultat');
});

test('qui : vos questions passent toutes, ou seules', () => {
  const perso = ['Qui a raté ce bus ?', 'Qui a oublié son billet ?', 'Qui ?'];
  const p = partie('qui', 3, { questions: 5, perso }, { local: true }), vues = [];
  while (p.etat.phase !== 'fin') { vues.push(p.etat.question); p.agir('a', 'designer', { pour: 'b' }); p.agir('a', 'suivant', { numero: p.etat.numero }); }
  assert.equal(vues.length, 5); perso.forEach((q) => assert.ok(vues.includes(q))); assert.equal(p.etat.elections.b, 5);
  assert.equal(partie('qui', 3, { questions: 10, perso, seulement: true }).etat.total, 3);
  assert.throws(() => partie('qui', 3, { seulement: true }));
});

test('billet : l’intrus ne reçoit pas la destination, et elle ne fuit pas', () => {
  const p = partie('billet', 5, { perso: ['Chez mamie'] }), { intrus, lieu } = p.etat;
  assert.deepEqual(p.vue(intrus).carte, { intrus: true });
  const { liste, ...reste } = p.vue(intrus); assert.ok(liste.includes(lieu)); assert.equal(liste.length, 24); assert.ok(!JSON.stringify(reste).includes(lieu));
  for (const x of p.etat.ordre.filter((y) => y !== intrus)) { assert.equal(p.vue(x).carte.lieu, lieu); assert.equal(p.vue(x).intrus, undefined); }
  for (const x of p.etat.ordre) p.agir(x, 'vu');
  assert.equal(p.etat.phase, 'discussion');
  const bon = p.etat.ordre.find((x) => x !== intrus);
  assert.throws(() => p.agir(bon, 'deviner', { lieu }));
  p.agir(intrus, 'deviner', { lieu }); assert.deepEqual(p.etat.points, { [intrus]: 2 });
});

test('billet : vote, dernière chance, égalité', () => {
  const jouer = (cible) => {
    const p = partie('billet', 4, { duree: 120 }); for (const x of 'abcd') p.agir(x, 'vu');
    p.tic(121_000); assert.equal(p.etat.phase, 'vote');
    for (const x of 'abcd') { const c = cible(p.etat.intrus, x); p.agir(x, 'voter', { pour: c === x ? 'abcd'[('abcd'.indexOf(x) + 1) % 4] : c }); }
    return p;
  };
  const p = jouer((i) => i); assert.equal(p.etat.phase, 'chance');
  p.tic(46_000); assert.equal(p.etat.resultat.type, 'rate'); assert.equal(Object.keys(p.etat.points).length, 3);
  const q = jouer((i) => [...'abcd'].find((y) => y !== i)); assert.equal(q.etat.resultat.type, 'echappe'); assert.equal(q.etat.points[q.etat.intrus], 2);
});

test('billet : l’intrus et les destinations changent d’une manche à l’autre', () => {
  const n = {};
  for (let k = 0; k < 600; k++) { const { intrus } = partie('billet', 4).etat; n[intrus] = (n[intrus] ?? 0) + 1; }
  for (const x of 'abcd') assert.ok(n[x] > 100 && n[x] < 200, JSON.stringify(n));
});

test('dix : classement, erreurs, jetons, capitaine', () => {
  const p = partie('dix', 5);
  assert.throws(() => p.agir('b', 'theme', { n: 0 })); p.agir('a', 'theme', { n: 1 });
  assert.equal(Object.keys(p.etat.numeros).length, 5);
  p.etat.numeros = { a: 2, b: 9, c: 4, d: 7, e: 10 };
  assert.equal(p.vue('b').numero, 9); assert.ok(!('numeros' in p.vue('a')));
  p.agir('b', 'repondre', { texte: 'un cri énorme' }); assert.throws(() => p.agir('b', 'placer', { qui: 'a' }));
  for (const x of ['a', 'b', 'c']) p.agir('a', 'placer', { qui: x }); // 2, 9, 4 → une erreur
  assert.equal(p.etat.jetons, 7);
  p.agir('a', 'placer', { qui: 'd' }); // 7 puis 10, placé tout seul
  assert.equal(p.etat.phase, 'resultat'); assert.equal(p.etat.places.length, 5); assert.equal(p.etat.erreurs, 1);
  p.agir('c', 'suivant', { manche: 1 }); assert.equal(p.etat.capitaine, 'b');
  const g = partie('dix', 10); g.agir('a', 'theme', { n: 0 }); assert.equal(g.etat.numeros.a, undefined);
  const perdu = partie('dix', 9, {}); perdu.agir('a', 'theme', { n: 0 });
  perdu.etat.numeros = { b: 9, c: 8, d: 7, e: 6, f: 5, g: 4, h: 3, i: 2 }; perdu.etat.jetons = 3;
  for (const x of 'bcde') perdu.agir('a', 'placer', { qui: x });
  assert.equal(perdu.etat.phase, 'resultat'); perdu.agir('a', 'suivant', { manche: 1 }); assert.equal(perdu.etat.phase, 'fin');
});

test('bingo en fond : bingos validés ou contestés, on continue, points et fin à l’arrivée', () => {
  assert.equal(lignes(4).length, 10); assert.deepEqual(lignes(3).at(-1), [2, 4, 6]); assert.deepEqual(lignes(3).at(-2), [0, 4, 8]);
  const joueurs = ['a', 'b', 'c'].map((id) => ({ id, nom: id.toUpperCase() })), ctx = (o = {}) => ({ maintenant: 0, joueurs, ...o });
  const b = creerBingo({ taille: 3, lieux: ['ville'], perso: ['Ma tante'] }, ctx()), f = (p, type, a = {}, o) => agirBingo(b, p, { ...a, type }, ctx(o));
  assert.equal(new Set(b.grilles.a).size, 9); assert.ok(b.grilles.a.includes('Ma tante')); assert.notDeepEqual(b.grilles.a, b.grilles.b);
  for (const i of [0, 4, 8]) f('a', 'cocher', { i });
  assert.equal(b.annonces.length, 1); assert.throws(() => f('a', 'valider', { par: 'a' }), /autres/);
  f('b', 'cocher', { i: 1 }); assert.deepEqual(b.coches.b, [1], 'on joue pendant qu’un bingo attend');
  assert.equal(vueBingo(b, 'b').aVerifier[0].par, 'a'); assert.deepEqual(vueBingo(b, 'b').aVerifier[0].ligne, [0, 4, 8]); assert.equal(vueBingo(b, 'a').aVerifier.length, 0); assert.ok(vueBingo(b, 'a').attend);
  f('b', 'contester', { par: 'a' }); assert.deepEqual(b.coches.a, [0, 4]); assert.equal(b.annonces.length, 0);
  f('a', 'cocher', { i: 8 }); f('c', 'valider', { par: 'a' }); assert.deepEqual(b.faites.a, [6]); assert.equal(pointsBingo(b).a, 3 + 5);
  assert.throws(() => f('a', 'cocher', { i: 4 }), /bingo validé/);
  f('a', 'cocher', { i: 2 }); f('a', 'cocher', { i: 6 }); assert.equal(b.annonces[0].ligne, 7, 'une autre ligne : un autre bingo');
  assert.equal(ticBingo(b, ctx({ maintenant: 4 * 60_000 })), false); assert.equal(ticBingo(b, ctx({ maintenant: 5 * 60_000 })), true, 'sans réponse : validé'); assert.deepEqual(b.faites.a, [6, 7]);
  assert.ok(!vueBingo(b, 'b').grille.includes(undefined)); assert.equal(vueBingo(b, 'b').coches, b.coches.b); assert.ok(!('grilles' in vueBingo(b, 'b')), 'les grilles des autres restent cachées');
  assert.throws(() => f('b', 'terminer'), /hôte/); f('b', 'terminer', {}, { hote: true }); assert.ok(b.fini); assert.deepEqual(gagnantsBingo(b), ['a']); assert.throws(() => f('a', 'cocher', { i: 3 }), /terminé/);
  // arriver en route, partir
  const d = creerBingo({ taille: 3 }, ctx()); agirBingo(d, 'n', { type: 'entrer' }, ctx({ joueurs: [...joueurs, { id: 'n', nom: 'N' }] })); assert.equal(d.grilles.n.length, 9); assert.ok(d.ordre.includes('n'));
  partirBingo(d, 'n', ctx()); assert.ok(!d.ordre.includes('n'));
  for (const t of [3, 4, 5]) for (const l of ['route', 'ville', 'campagne']) assert.equal(new Set(creerBingo({ taille: t, lieux: [l] }, ctx()).grilles.a).size, t * t);
});

test('bingo en fond : grille commune sur un téléphone', () => {
  const b = creerBingo({ taille: 3 }, { maintenant: 0, local: true, joueurs: [{ id: 'a', nom: 'A' }, { id: 'b', nom: 'B' }] });
  for (let i = 0; i < 9; i++) agirBingo(b, null, { type: 'donner', i, qui: i < 3 ? 'a' : 'ab'[i % 2] }, { maintenant: 0, local: true });
  assert.ok(b.fini); const v = vueBingo(b, null); assert.equal(v.points.a, 6 + 3 * 5, '6 cases, une rangée et deux diagonales'); assert.deepEqual(v.gagnants, ['a']);
});

const PISTES = [['Papaoutai', 'Stromae'], ['Balance ton quoi', 'Angèle'], ['Get Lucky (feat. Pharrell Williams)', 'Daft Punk'], ['Je veux - Remastered 2010', 'Zaz'], ['La Grenade', 'Clara Luciani']].map(([titre, artiste], i) => ({ id: 100 + i, titre, artiste }));

test('blind : titres nettoyés, fautes acceptées, premier plus un, rien ne fuit', () => {
  assert.equal(titreSimple(PISTES[2].titre), 'Get Lucky'); assert.equal(titreSimple(PISTES[3].titre), 'Je veux'); assert.equal(titreSimple('(I Can’t Get No) Satisfaction'), 'Satisfaction');
  const p = partie('blind', 3, { titres: 5, duree: 20 }, { pistes: PISTES });
  p.etat.pistes = [...PISTES];
  assert.ok(!JSON.stringify({ ...p.vue('a'), cle: '' }).match(/papaoutai|stromae|"piste"|100/i)); // cle est un numéro au hasard
  p.agir('a', 'ecouter'); assert.throws(() => p.agir('b', 'repondre', { texte: 'Angèle' }), /pas ça/);
  p.agir('b', 'repondre', { texte: 'stromaé papaoutaï' }); assert.equal(p.etat.points.b, 4);
  p.agir('c', 'repondre', { texte: 'stromae' }); assert.equal(p.etat.points.c, 1);
  assert.ok(!JSON.stringify(p.vue('a')).match(/papaoutai|stromae/i));
  p.tic(25_000); assert.equal(p.etat.phase, 'resultat'); assert.equal(p.vue('a').reponse.titre, 'Papaoutai');
  assert.throws(() => partie('blind', 3));
});

test('blind : points donnés à la main sur un téléphone', () => {
  const p = partie('blind', 3, {}, { pistes: PISTES, local: true });
  p.agir('a', 'ecouter'); p.agir('a', 'reveler');
  p.agir('a', 'attribuer', { cle: 'titre', qui: 'b' }); p.agir('a', 'attribuer', { cle: 'titre', qui: 'c' }); p.agir('a', 'attribuer', { cle: 'artiste', qui: 'c' });
  assert.deepEqual([p.etat.points.b, p.etat.points.c], [1, 2], 'plusieurs personnes peuvent trouver le titre');
  p.agir('a', 'attribuer', { cle: 'artiste', qui: 'c' }); assert.equal(p.etat.points.c, 1, 're-toucher annule');
  assert.ok(p.etat.trouves.b.titre && p.etat.trouves.c.titre);
});

test('deezer : liens, recherche, liste collée, refus', async () => {
  const appels = [], t = (id, title, artist, plus = {}) => ({ id, title, title_short: title, artist: { name: artist }, readable: true, preview: 'https://cdnt-preview.dzcdn.net/x.mp3?hdnea=exp', ...plus });
  const faux = async (url, opt = {}) => {
    url = String(url); appels.push(url);
    if (url.startsWith('https://link.deezer.com/')) return { headers: new Headers({ location: url.endsWith('mal') ? 'https://evil.example/playlist/666' : 'https://www.deezer.com/fr/playlist/4242?x=1' }) };
    const rep = (v) => ({ json: async () => v, headers: new Headers() });
    if (url.includes('/playlist/404')) return rep({ error: { code: 800 } });
    if (url.includes('/tracks')) return rep({ data: [t(1, 'A', 'X'), t(2, 'B', 'Y'), t(3, 'C', 'Z'), t(4, 'D', 'Z', { preview: '' }), t(5, 'E', 'Z', { readable: false }), t(6, 'a', 'x')] });
    if (url.includes('/search/playlist')) return rep({ data: [{ id: 7, title: 'Hits', nb_tracks: 50, user: { name: 'Moi' } }, { id: 8, title: 'Vide', nb_tracks: 1 }] });
    if (url.includes('/search?')) { const q = new URL(url).searchParams.get('q'); return rep({ data: q.includes('inconnu') ? [] : [t(q.length * 100, q, 'Artiste')] }); }
    if (url.includes('/track/9')) return rep(t(9, 'Z', 'Z', { preview: 'https://evil.example/a.mp3' }));
    if (url.includes('/track/')) return rep(t(1, 'A', 'X'));
    assert.ok(opt); return rep({ id: 1, title: 'Ma playlist' });
  };
  const d = creerDeezer({ fetch: faux });
  for (const lien of ['https://www.deezer.com/fr/playlist/123', 'deezer.com/playlist/124', '125125', 'Écoute ça https://link.deezer.com/s/abc']) {
    const p = await d.charger(lien); assert.deepEqual(p.pistes.map((x) => x.titre), ['A', 'B', 'C']); assert.equal(p.titre, 'Ma playlist');
  }
  for (const lien of ['https://open.spotify.com/playlist/37i9dQ', 'https://youtube.com/playlist?list=PL1']) await assert.rejects(d.charger(lien), /Spotify et YouTube/);
  for (const lien of ['https://evil.example/playlist/1', 'https://link.deezer.com/s/mal', 'https://deezer.com.evil.example/playlist/1', 'http://www.deezer.com/playlist/1', 'blabla', '']) await assert.rejects(d.charger(lien));
  assert.ok(!appels.some((u) => u.includes('evil.example'))); await assert.rejects(d.charger('404404'));
  assert.deepEqual((await d.chercher('hits')).map((x) => x.id), ['7']);
  assert.equal((await d.depuisListe('1. Stromae - Papaoutai\nAngèle – Flou\ninconnu au bataillon\nZaz - Je veux encore')).nb, 3);
  await assert.rejects(d.depuisListe('un seul')); assert.match(await d.extrait(1), /dzcdn/); await assert.rejects(d.extrait(9)); await assert.rejects(d.extrait('../x'));
});

test('salon : tout le monde ajoute des questions, seul l’hôte les lit, la playlist ne se falsifie pas', () => {
  const s = new Salon('TEST'), [a, b] = ['Ana', 'Bob'].map((n) => s.entrer(n)); s.entrer('Cléo');
  s.agir(a, { type: 'choisir', jeu: 'qui' }); s.agir(b, { type: 'ajouter', texte: 'Qui est là ?' });
  assert.throws(() => s.agir(b, { type: 'ajouter', texte: 'Qui est là ?' }));
  assert.deepEqual(s.vue(a).salon.reglages.perso, ['Qui est là ?']); assert.equal(s.vue(b).salon.reglages.nbPerso, 1); assert.ok(!JSON.stringify(s.vue(b)).includes('est là'));
  s.agir(a, { type: 'choisir', jeu: 'blind' }); s.agir(a, { type: 'regler', reglages: { playlist: { titre: 'faux', nb: 9 } } });
  assert.equal(s.vue(a).salon.reglages.playlist, null); assert.throws(() => s.agir(a, { type: 'lancer' }), /playlist/);
  s.poserPlaylist({ titre: 'Hits', nb: 5, pistes: PISTES }); s.agir(a, { type: 'lancer' });
  assert.ok(!JSON.stringify(s.vue(a)).includes('Stromae'));
});

test('tous les jeux : quelqu’un arrive et repart à n’importe quel moment sans casser la partie', () => {
  for (const jeu of Object.values(JEUX)) for (let k = 0; k < 25; k++) {
    const s = new Salon('TEST'), js = Array.from({ length: Math.max(jeu.min, 4) + (k % 2) * (jeu.pair ? 2 : 1) }, (_, i) => s.entrer('J' + i));
    s.choix = jeu.id; s.pistes = PISTES; s.reglages[jeu.id] = jeu.reglages({});
    s.agir(js[0], { type: 'lancer' });
    for (let t = 0; t < 12; t++) {
      const hote = s.joueurs.find((j) => j.id === s.hote);
      if (t % 4 === k % 4) s.entrer('N' + t); else if (t % 5 === k % 5 && s.joueurs.length > 2) s.retirer(s.joueurs[(t * 7 + k) % s.joueurs.length].id);
      else if (hote && s.partie) { try { s.jouer(hote, { type: 'forcer' }); } catch (e) { assert.equal(e.constructor.name, 'Refus', jeu.id + ' ' + e.stack); } }
      s.tic();
      for (const j of s.joueurs) JSON.stringify(s.vue(j));
    }
  }
});

test('bingo en fond : il survit à un arrêt du serveur grâce à la copie des téléphones, sans les photos', () => {
  const s = new Salon('ABCD'), [a, b] = [s.entrer('Ana'), s.entrer('Bob')];
  s.cocher(a, { type: 'demarrer', reglages: { taille: 3 } }); s.cocher(b, { type: 'cocher', i: 2 });
  const copie = s.copieKiller(); assert.ok(copie && !copie.includes(s.bingo.grilles[a.id][0]), 'illisible');
  const r = Salon.restaurer('ABCD', { hote: a.id, joueurs: s.vue(a).salon.joueurs, sceau: copie });
  assert.deepEqual(r.bingo.grilles, s.bingo.grilles); assert.deepEqual(r.bingo.coches[b.id], [2]); assert.deepEqual(r.bingo.photos, {});
  assert.equal(Salon.restaurer('AUTR', { hote: a.id, joueurs: s.vue(a).salon.joueurs, sceau: copie }), null, 'la copie d’un autre salon ne sert à rien');
});
