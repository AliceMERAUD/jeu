import test from 'node:test';
import assert from 'node:assert/strict';
import { creerBingo } from '../public/js/jeux/bingo.js';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Salon } from '../serveur/salon.js';
import { creerCommentaires } from '../serveur/commentaires.js';
import { demarrer } from '../serveur/index.js';
import { JEUX, FAMILLES } from '../public/js/jeux/index.js';
import { IDEES, ideesChoisies, ideesValides, texteIdee } from '../public/js/jeux/contenus.js';
import { MINIS } from '../public/js/jeux/minis.js';

const salon = (...noms) => { const s = new Salon('TEST', () => 0); return [s, ...noms.map((n) => s.entrer(n))]; };
const creer = (jeu, n, r, ctx = {}) => JEUX[jeu].creer(Array.from({ length: n }, (_, i) => ({ id: 'abcdef'[i], nom: 'ABCDEF'[i] })), r, { maintenant: 0, ...ctx });

test('votes : chacun propose, l’hôte décide', () => {
  const [s, a, b, c] = salon('Ana', 'Bob', 'Cléo');
  s.agir(b, { type: 'voter', jeu: 'bac' }); s.agir(c, { type: 'voter', jeu: 'bac' }); s.agir(c, { type: 'voter', jeu: 'qui' }); s.agir(a, { type: 'voter', jeu: 'nimporte' });
  assert.deepEqual(s.vue(a).salon.votes, { [b.id]: 'bac', [c.id]: 'qui' }); assert.deepEqual(s.vue(c).salon.votes, s.vue(a).salon.votes, 'tout le monde voit les votes');
  s.agir(c, { type: 'voter', jeu: 'qui' }); assert.deepEqual(s.votes, { [b.id]: 'bac' }, 'revoter pour le même jeu annule');
  assert.notEqual(s.choix, 'bac'); assert.throws(() => s.agir(b, { type: 'choisir', jeu: 'bac' }), /hôte/);
  s.agir(a, { type: 'choisir', jeu: 'qui' }); assert.equal(s.vue(b).salon.choix, 'qui'); s.agir(a, { type: 'lancer' }); assert.deepEqual(s.votes, {});
  assert.throws(() => s.agir(b, { type: 'voter', jeu: 'bac' }), /lancée/); s.agir(a, { type: 'retour' }); s.agir(b, { type: 'voter', jeu: 'bac' }); s.agir(b, { type: 'quitter' }); assert.deepEqual(s.votes, {});
});

test('idées : paquets au choix, idées décochées, jamais trop peu', () => {
  for (const [jeu, paquets] of Object.entries(IDEES)) {
    const toutes = paquets.flatMap((p) => p.idees.map(texteIdee)); assert.equal(new Set(toutes).size, toutes.length, `doublon dans ${jeu}`); assert.equal(new Set(paquets.map((p) => p.id)).size, paquets.length);
    assert.ok(paquets.every((p) => p.nom && p.idees.length >= 5), jeu);
    const r = ideesValides(jeu, { paquets: [paquets[0].id, 'faux'], sans: [`${paquets[0].id}.0`, 'x.1', `${paquets[0].id}.999`] }); assert.deepEqual(r, { paquets: [paquets[0].id], sans: [`${paquets[0].id}.0`] });
    const l = ideesChoisies(jeu, r).map(texteIdee); assert.equal(l.length, paquets[0].idees.length - 1); assert.ok(!l.includes(texteIdee(paquets[0].idees[0])));
  }
  assert.ok(Object.values(IDEES).flat().flatMap((p) => p.idees).length > 850);
  const bus = new Set(IDEES.bac.find((p) => p.id === 'bus').idees), b = creer('bac', 2, { paquets: ['bus'], categories: 10, manches: 8 });
  for (let k = 0; k < 8; k++) { assert.equal(new Set(b.categories).size, 10); assert.ok(b.categories.every((c) => bus.has(c)), 'que des catégories du paquet coché'); JEUX.bac.agir(b, 'a', { type: 'forcer' }, { maintenant: 0, hote: true }); JEUX.bac.agir(b, 'a', { type: 'forcer' }, { maintenant: 0, hote: true }); JEUX.bac.agir(b, 'a', { type: 'forcer' }, { maintenant: 0, hote: true }); } assert.equal(b.phase, 'fin');
  const presque = (jeu, id, garde) => ({ paquets: [id], sans: IDEES[jeu].find((p) => p.id === id).idees.map((_, i) => `${id}.${i}`).slice(garde) });
  assert.throws(() => creer('bac', 2, { ...presque('bac', 'bus', 3), categories: 6 }), /au moins 6/); assert.throws(() => creerBingo({ ...presque('bingo', 'ville', 10), taille: 4 }, { maintenant: 0, joueurs: [{ id: 'a', nom: 'A' }, { id: 'b', nom: 'B' }] }), /16/);
  assert.throws(() => creer('billet', 3, presque('billet', 'ville', 4)), /8 destinations/); assert.throws(() => creer('qui', 3, presque('qui', 'bus', 0)), /question/); assert.throws(() => creer('dix', 4, presque('dix', 'bus', 1)), /2 questions/); assert.throws(() => creer('valise', 3, presque('valise', 'bus', 0)), /thème/);
  const d = creer('dix', 4, { ...presque('dix', 'bus', 2), manches: 10 }); for (let k = 0; k < 12 && d.phase !== 'fin'; k++) { assert.equal(d.propositions.length, 2); d.manche--; d.phase = 'resultat'; JEUX.dix.agir(d, 'a', { type: 'forcer' }, { maintenant: 0, hote: true }); }
});

test('salon : les idées décochées ne sont envoyées qu’à l’hôte, hors partie', () => {
  const [s, a, b] = salon('Ana', 'Bob'); s.agir(a, { type: 'choisir', jeu: 'bac' }); s.agir(a, { type: 'regler', reglages: { sans: ['bus.0', 'bus.1'] } });
  assert.equal(s.vue(a).salon.reglages.sans.length, 2); assert.equal(s.vue(b).salon.reglages.sans.length, 0); s.agir(a, { type: 'lancer' }); assert.equal(s.vue(a).salon.reglages.sans.length, 0); assert.equal(s.reglages.bac.sans.length, 2, 'le réglage est gardé');
});

test('petit bac : 45 secondes par catégorie', () => {
  for (const [categories, parCategorie, fin] of [[6, undefined, 270_000], [10, undefined, 450_000], [4, 30, 120_000]]) assert.equal(creer('bac', 2, { categories, parCategorie }).fin, fin);
});

test('blind test : pas plus de morceaux que la playlist, et playlist changée avant de rejouer', () => {
  const r = (x) => JEUX.blind.reglages(x).titres; assert.equal(r({ titres: 200, playlist: { titre: 'P', nb: 48 } }), 48); assert.equal(r({ titres: 200, playlist: { titre: 'P', nb: 250 } }), 200); assert.equal(r({ titres: 20, playlist: { titre: 'P', nb: 4 } }), 4);
  const liste = (n, d) => Array.from({ length: n }, (_, i) => ({ id: d + i, titre: `T${d + i}`, artiste: 'X' })), [s, a] = salon('Ana', 'Bob');
  s.agir(a, { type: 'choisir', jeu: 'blind' }); s.poserPlaylist({ titre: 'Une', nb: 5, pistes: liste(5, 100) }); s.agir(a, { type: 'regler', reglages: { titres: 30 } }); assert.equal(s.reglages.blind.titres, 5); s.agir(a, { type: 'lancer' });
  assert.throws(() => s.agir(a, { type: 'regler', reglages: { titres: 3 } }), /lancée/); for (let k = 0; k < 10; k++) s.jouer(a, { type: 'forcer' }); assert.equal(s.partie.phase, 'fin'); const historique = s.vue(a).partie.historique;
  s.poserPlaylist({ titre: 'Deux', nb: 4, pistes: liste(4, 900) }); s.agir(a, { type: 'regler', reglages: { titres: 4 } }); assert.deepEqual(s.vue(a).partie.historique, historique, 'l’écran de fin ne bouge pas');
  s.agir(a, { type: 'rejouer' }); assert.equal(s.partie.total, 4); assert.ok(s.partie.pistes.every((p) => p.id >= 900));
});

test('rejouer impossible : l’écran de fin reste là', () => {
  const [s, a, b, c] = salon('Ana', 'Bob', 'Cléo'); s.agir(a, { type: 'choisir', jeu: 'qui' }); s.agir(a, { type: 'lancer' }); s.partie.phase = 'fin'; s.deconnecter(c); assert.throws(() => s.agir(a, { type: 'rejouer' }), /3 joueurs/); assert.equal(s.partie.phase, 'fin'); assert.ok(b);
});

test('commentaires : gardés pour /admin sans compte, envoyés aussi sur GitHub avec un jeton, sans abus', async () => {
  const appels = [], faux = (status) => async (url, o) => { appels.push({ url, ...o, corps: JSON.parse(o.body) }); return { status, json: async () => ({ number: 7 }) }; };
  let t = 0; const c = creerCommentaires({ jeton: 'secret', depot: 'A/b', fetch: faux(201), maintenant: () => t }), m = { type: 'idee', jeu: 'bac', texte: 'Plus de catégories @quelquun #12\n<script>x</script>', nom: 'Léa' };
  assert.deepEqual(await c.envoyer(m, 'ip'), { envoye: true }); const [x] = appels; assert.equal(x.url, 'https://api.github.com/repos/A/b/issues'); assert.equal(x.headers.Authorization, 'Bearer secret');
  assert.match(x.corps.title, /^Idée, Petit bac du bus : Plus de catégories/); assert.ok(!/@quelquun|#12/.test(x.corps.title + x.corps.body), 'aucune mention ni lien de ticket'); assert.ok(!/(^|[^\\])<script/.test(x.corps.body)); assert.match(x.corps.body, /\*\*De :\*\* Léa/);
  assert.deepEqual(c.liste().recus[0], { quand: 0, type: 'idee', jeu: 'Petit bac du bus', texte: m.texte, nom: 'Léa', github: 7 });
  for (const y of [{}, { texte: '  ' }, null, { texte: 12 }]) await assert.rejects(c.envoyer(y, 'ip'), /commentaire/);
  for (let k = 0; k < 4; k++) await c.envoyer(m, 'ip'); await assert.rejects(c.envoyer(m, 'ip'), /demain/); assert.ok((await c.envoyer(m, 'autre')).envoye); t = 25 * 3600_000; assert.ok((await c.envoyer(m, 'ip')).envoye);
  // Sans jeton, ou GitHub en panne : rien à faire de plus pour la personne, le commentaire attend sur /admin.
  const sans = creerCommentaires({ jeton: '', depot: 'A/b' }); const v = await sans.envoyer({ type: 'proposition', jeu: 'bac', texte: 'Pays' }, 'ip'); assert.ok(v.envoye); assert.match(v.lien, /^https:\/\/github\.com\/A\/b\/issues\/new\?title=Proposition/);
  assert.equal(sans.liste().github, false); assert.equal(sans.liste().recus[0].type, 'proposition'); assert.equal(sans.liste().recus[0].github, null);
  await assert.rejects(sans.envoyer({ type: 'idee', texte: 'Pays' }, 'ip'), /commentaire/);
  const erreur = console.error; console.error = () => {}; const perime = creerCommentaires({ jeton: 'périmé', depot: 'A/b', fetch: faux(401) }); assert.ok((await perime.envoyer(m, 'ip')).envoye); assert.equal(perime.liste().recus.length, 1); console.error = erreur;
  assert.ok((await creerCommentaires({ jeton: 'x', fetch: async () => { throw new Error('réseau'); } }).envoyer(m, 'ip')).envoye);
  // Gardés sur le disque d'un démarrage à l'autre.
  const dossier = mkdtempSync(path.join(tmpdir(), 'fdb-')), fichier = path.join(dossier, 'a', 'commentaires.json'), d1 = creerCommentaires({ jeton: '', fichier });
  await d1.envoyer(m, 'ip'); await new Promise((r) => setTimeout(r, 50)); assert.equal(creerCommentaires({ jeton: '', fichier }).liste().recus[0].nom, 'Léa'); rmSync(dossier, { recursive: true });
  const s = await demarrer(0, { commentaires: creerCommentaires({ jeton: '', depot: 'A/b' }) }), u = `http://localhost:${s.port}`;
  try {
    const r = await fetch(`${u}/api/commentaire`, { method: 'POST', body: JSON.stringify(m) }); assert.equal(r.status, 200); assert.ok((await r.json()).envoye); assert.equal((await fetch(`${u}/api/commentaire`, { method: 'POST', body: 'pas du json' })).status, 400); assert.match(await (await fetch(`${u}/commentaires`)).text(), /<div id="app">/);
    assert.equal((await (await fetch(`${u}/api/admin/etat`)).json()).commentaires.recus[0].nom, 'Léa');
  } finally { s.fermer(); }
});

test('chaque jeu a son icône et son animation, et tous les fichiers marchent sans réseau', () => {
  const images = readFileSync(new URL('../public/js/images.js', import.meta.url), 'utf8'), [icones, demos] = images.split('const DEMOS = {');
  for (const id of [...Object.keys(JEUX), 'trajet', 'killer']) { assert.match(icones, new RegExp(`\\n  ${id}: \\['?`), `icône ${id}`); assert.match(demos, new RegExp(`\\n  ${id}: \\[`), `animation ${id}`); }
  for (const m of MINIS) { assert.match(demos, new RegExp(`\\n  ${m.id}: \\[`)); assert.ok(m.consigne.length < 95, m.consigne); }
  for (const j of Object.values(JEUX)) assert.ok(FAMILLES.includes(j.famille));
  const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  for (const d of ['', 'jeux/', 'ecrans/']) for (const f of readdirSync(new URL(`../public/js/${d}`, import.meta.url))) if (f.endsWith('.js')) assert.ok(sw.includes(`'/js/${d}${f}'`), `${d}${f} manque dans sw.js`);
});
