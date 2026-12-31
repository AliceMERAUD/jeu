import test from 'node:test';
import assert from 'node:assert/strict';
import { son, POINTS_SON } from '../public/js/jeux/son.js';
import { jouableLocal, JEUX } from '../public/js/jeux/index.js';
import { paroles, comparer, passage, tirer, mots } from '../public/js/jeux/paroles.js';
import { CHANSONS } from '../public/js/jeux/chansons.js';

const joueurs = (n) => Array.from({ length: n }, (_, i) => ({ id: 'j' + i, nom: 'J' + i }));
const ctx = (o = {}) => ({ maintenant: 0, hote: true, ...o });

test('qui a mis ce son : un ou deux thèmes au hasard, tout le monde vote, points de Music Match', () => {
  // le tirage : toujours au moins un joueur avec les deux thèmes et au moins un avec un seul, chaque thème couvert
  const doubles = new Set();
  for (let k = 0; k < 60; k++) {
    const t = son.creer(joueurs(5), {}, ctx()), d = Object.values(t.secret).filter((x) => x.length === 2).length;
    assert.ok(d >= 1 && d <= 4, 'des doubles et des simples'); doubles.add(d);
    for (const th of [0, 1]) assert.ok(Object.values(t.secret).some((x) => x.includes(th)));
  }
  assert.ok(doubles.size >= 3, 'le nombre de doubles change d’une partie à l’autre');
  const e = son.creer(joueurs(4), { manches: 2 }, ctx());
  e.secret = { j0: [0, 1], j1: [0], j2: [1], j3: [0] }; // on fixe le tirage pour le test
  const v = son.vue(e, 'j0'); assert.deepEqual(v.mesThemes, [0, 1]); assert.ok(!('secret' in v) && !JSON.stringify(v).includes('"j1":'), 'on ne voit pas les thèmes des autres');
  const choisir = (p, id, theme) => son.agir(e, p, { type: 'choisir', piste: { id: String(id), titre: 'T' + id, artiste: 'A' }, theme }, ctx());
  assert.throws(() => son.agir(e, 'j0', { type: 'choisir', piste: { id: 'abc', titre: 'x' }, theme: 0 }, ctx()), /dans la liste/);
  assert.throws(() => choisir('j0', 1), /quel thème/);
  choisir('j0', 1, 0); assert.throws(() => choisir('j0', 1, 1), /autre thème/, 'pas deux fois la même chanson');
  choisir('j1', 2); choisir('j2', 3); choisir('j3', 4);
  assert.equal(e.phase, 'choix', 'j0 doit encore choisir pour son deuxième thème'); assert.deepEqual(son.vue(e, 'j1').ontChoisi, ['j1', 'j2', 'j3']);
  choisir('j0', 5, 1); assert.equal(e.phase, 'pret'); assert.equal(e.file.length, 5, 'j0 a deux chansons');
  assert.deepEqual(e.file.filter((f) => f.par === 'j0').map((f) => f.theme).sort(), [0, 1]);
  assert.deepEqual(son.vue(e, 'j1').candidats.sort(), ['j0', 'j2', 'j3'], 'chacun une seule fois dans la liste');
  assert.throws(() => son.agir(e, 'j1', { type: 'voter', qui: 'j0' }, ctx()), /démarre/);
  assert.throws(() => son.agir(e, 'j1', { type: 'ecouter' }, ctx({ hote: false })), /hôte/);
  son.agir(e, 'j0', { type: 'ecouter' }, ctx());
  const c = e.file[0], autres = e.ordre.filter((p) => p !== c.par);
  assert.throws(() => son.agir(e, autres[0], { type: 'voter', qui: autres[0] }, ctx()), /quelqu’un/);
  // le premier trouve qui et le thème (2), le deuxième seulement le thème (1), le troisième rien ; celui qui l'a mise vote pour brouiller
  son.agir(e, autres[0], { type: 'voter', qui: c.par, theme: c.theme }, ctx());
  son.agir(e, autres[1], { type: 'voter', qui: autres[2], theme: c.theme }, ctx());
  son.agir(e, autres[2], { type: 'voter', qui: autres[0], theme: 1 - c.theme }, ctx());
  assert.equal(e.phase, 'ecoute', 'celui qui a mis la chanson doit voter aussi');
  son.agir(e, c.par, { type: 'voter', qui: autres[1], theme: 1 - c.theme }, ctx());
  assert.equal(e.phase, 'resultat');
  assert.equal(e.points[autres[0]], 2); assert.equal(e.points[autres[1]], 1); assert.equal(e.points[autres[2]] ?? 0, 0);
  assert.equal(e.points[c.par], POINTS_SON.trouve, 'reconnu au moins une fois : +1 (son propre vote ne compte pas)');
  const r = son.vue(e, autres[2]); assert.equal(r.par, c.par); assert.equal(r.theme, c.theme); assert.ok(r.votes[c.par], 'on voit le vote pour brouiller');
  // personne ne trouve ni qui ni le thème : -1 pour celui qui l'a mise
  son.agir(e, 'j0', { type: 'suivant', numero: 1 }, ctx()); son.agir(e, 'j0', { type: 'ecouter' }, ctx({ maintenant: 1 }));
  const d = e.file[1], avant = e.points[d.par] ?? 0, faux = e.ordre.find((p) => p !== d.par);
  for (const p of e.ordre) if (p !== d.par) son.agir(e, p, { type: 'voter', qui: p === faux ? e.ordre.find((q) => q !== d.par && q !== p) : faux, theme: 1 - d.theme }, ctx());
  son.agir(e, d.par, { type: 'voter', qui: faux, theme: d.theme }, ctx());
  assert.equal(e.points[d.par], avant + POINTS_SON.rate, 'personne n’a trouvé : -1');
  // une chanson où seul le thème est trouvé : 0 pour celui qui l'a mise
  son.agir(e, 'j0', { type: 'suivant', numero: 2 }, ctx()); son.agir(e, 'j0', { type: 'ecouter' }, ctx({ maintenant: 1 }));
  const f = e.file[2], av = e.points[f.par] ?? 0; son.tic(e, ctx({ maintenant: 60_000 })); assert.equal(e.phase, 'resultat'); assert.equal(e.points[f.par] ?? 0, av, 'personne n’a voté à temps : ni gain ni perte');
  for (let k = 0; k < 20 && e.manche === 1; k++) son.agir(e, 'j0', { type: 'forcer' }, ctx());
  assert.equal(e.manche, 2); assert.equal(e.phase, 'choix'); assert.equal(e.historique.length, 5);
  const t0 = e.secret.j0[0]; son.agir(e, 'j0', { type: 'choisir', piste: { id: '7', titre: 'Seul', artiste: 'A' }, theme: t0 }, ctx()); son.agir(e, 'j0', { type: 'forcer' }, ctx());
  assert.equal(e.file.length, 1, 'l’hôte lance avec ceux qui ont choisi');
  for (let k = 0; k < 5 && e.phase !== 'fin'; k++) son.agir(e, 'j0', { type: 'forcer' }, ctx());
  assert.equal(e.phase, 'fin'); assert.ok(son.vainqueurs(e).length >= 1);
});

test('qui a mis ce son sur un seul téléphone : on choisit à tour de rôle, puis on touche ceux qui ont trouvé', () => {
  assert.ok(jouableLocal(son, 4)); assert.deepEqual(POINTS_SON, { qui: 1, theme: 1, trouve: 1, rate: -1 });
  const e = son.creer(joueurs(3), { manches: 1 }, ctx({ local: true }));
  e.secret = { j0: [0, 1], j1: [0], j2: [1] };
  son.agir(e, 'j0', { type: 'choisir', piste: { id: '1', titre: 'A', artiste: 'x' }, theme: 0 }, ctx());
  son.agir(e, 'j0', { type: 'choisir', piste: { id: '2', titre: 'B', artiste: 'x' }, theme: 1 }, ctx());
  son.agir(e, 'j1', { type: 'choisir', piste: { id: '3', titre: 'C', artiste: 'x' } }, ctx());
  assert.deepEqual(son.vue(e, null).ontChoisi, ['j0', 'j1']);
  son.agir(e, 'j2', { type: 'choisir', piste: { id: '4', titre: 'D', artiste: 'x' } }, ctx());
  assert.equal(e.phase, 'pret'); assert.equal(e.file.length, 4);
  son.agir(e, 'j0', { type: 'ecouter' }, ctx({ hote: false })); assert.equal(e.phase, 'ecoute'); assert.equal(e.fin, null, 'pas de chrono');
  assert.equal(son.tic(e, ctx({ maintenant: 1e9 })), false);
  son.agir(e, 'j0', { type: 'reveler' }, ctx({ hote: false })); assert.equal(e.phase, 'resultat');
  const c = e.file[0], autres = e.ordre.filter((p) => p !== c.par);
  assert.equal(e.points[c.par], -1, 'personne touché pour l’instant : -1 pour celui qui l’a mise');
  son.agir(e, 'j0', { type: 'attribuer', cle: 'theme', qui: autres[1] }, ctx()); assert.equal(e.points[c.par], 0, 'le thème trouvé : plus de -1');
  son.agir(e, 'j0', { type: 'attribuer', cle: 'theme', qui: autres[1] }, ctx());
  son.agir(e, 'j0', { type: 'attribuer', cle: 'qui', qui: autres[0] }, ctx()); son.agir(e, 'j0', { type: 'attribuer', cle: 'qui', qui: autres[1] }, ctx());
  son.agir(e, 'j0', { type: 'attribuer', cle: 'theme', qui: autres[0] }, ctx());
  son.agir(e, 'j0', { type: 'attribuer', cle: 'qui', qui: c.par }, ctx());
  assert.deepEqual([e.points[autres[0]], e.points[autres[1]], e.points[c.par]], [2, 1, 1], 'plusieurs gagnants, +1 pour l’auteur (une seule fois)');
  son.agir(e, 'j0', { type: 'attribuer', cle: 'qui', qui: autres[1] }, ctx()); assert.equal(e.points[autres[1]], 0, 're-toucher annule');
  assert.equal(e.points[c.par], 1, 'encore reconnu par une personne');
  son.agir(e, 'j0', { type: 'attribuer', cle: 'qui', qui: autres[0] }, ctx()); assert.equal(e.points[c.par], 0, 'plus personne pour lui, mais le thème est trouvé');
  for (let k = 0; k < 10 && e.phase !== 'fin'; k++) son.agir(e, 'j0', { type: 'suivant', numero: e.numero + 1 }, ctx()), e.phase === 'pret' && (son.agir(e, 'j0', { type: 'ecouter' }, ctx()), son.agir(e, 'j0', { type: 'reveler' }, ctx()));
  assert.equal(e.phase, 'fin');
});

test('un seul téléphone : les jeux qui se jouent chacun sur son téléphone sont cachés', () => {
  for (const id of ['ia', 'dernier', 'code', 'phares', 'cinq', 'reseau', 'encheres', 'imposteur', 'arrets']) assert.ok(!jouableLocal(JEUX[id], 6), id);
  for (const id of ['son', 'boite', 'bac', 'qui', 'blind', 'mouton', 'meuhte', 'valise']) assert.ok(jouableLocal(JEUX[id], 6), id);
});

test('les paroles : comparaison mot à mot, fautes acceptées', () => {
  const v = 'Prête-moi ta plume';
  assert.equal(comparer(v, 'prete moi ta plume').points, 3);
  assert.equal(comparer(v, 'Prette-moi ta plumme').points, 3, 'petites fautes');
  assert.equal(comparer(v, 'prête moi ton stylo').points, 1, 'la moitié');
  assert.equal(comparer(v, 'donne moi').points, 0);
  assert.deepEqual(comparer('Je n’ai plus de feu', 'je n ai pas de feu').bons, [true, true, true, false, true, true]);
  assert.deepEqual(mots('J’ai du bon tabac'), ['j', 'ai', 'du', 'bon', 'tabac']);
  assert.equal(passage('Ma chanson : un deux trois / quatre cinq six').vers, 'quatre cinq six'); assert.equal(passage('un seul vers'), null);
  for (const c of CHANSONS) { const t = tirer(c); assert.ok(t.avant.length >= 1 && mots(t.vers).length >= 2, c.titre); }
});

test('les paroles : jokers, réponses en ligne, un seul téléphone', () => {
  const e = paroles.creer(joueurs(3), { source: 'textes', manches: 3, perso: ['Ma chanson : la première ligne / la deuxième ligne / il faut trouver celle-ci'] }, ctx());
  assert.equal(e.courant.titre, 'Ma chanson', 'les passages du groupe passent en premier'); assert.equal(e.courant.vers, 'il faut trouver celle-ci');
  assert.ok(!JSON.stringify(paroles.vue(e, 'j0')).includes('celle-ci'), 'la réponse ne part pas aux téléphones');
  paroles.agir(e, 'j0', { type: 'joker', sorte: 'lettres' }, ctx()); assert.equal(paroles.vue(e, 'j0').aide, 'i_ f___ t______ c______'); assert.equal(paroles.vue(e, 'j1').aide, null);
  assert.throws(() => paroles.agir(e, 'j0', { type: 'joker', sorte: 'lettres' }, ctx()), /déjà/);
  paroles.agir(e, 'j0', { type: 'joker', sorte: 'moitie' }, ctx()); assert.equal(paroles.vue(e, 'j0').aide, 'il f___ trouver c______');
  paroles.agir(e, 'j0', { type: 'repondre', texte: 'il faut trouver celle ci' }, ctx()); paroles.agir(e, 'j1', { type: 'repondre', texte: 'il faut trouver ça' }, ctx());
  assert.equal(e.phase, 'ecriture'); paroles.tic(e, ctx({ maintenant: 60_000 })); assert.equal(e.phase, 'resultat');
  assert.deepEqual(e.points, { j0: 3, j1: 1 }); assert.equal(paroles.vue(e, 'j2').vers, 'il faut trouver celle-ci');
  paroles.agir(e, 'j0', { type: 'suivant', manche: 1 }, ctx()); assert.equal(e.manche, 2); assert.deepEqual(paroles.vue(e, 'j0').jokers, { lettres: 'pris', moitie: 'pris' });
  const l = paroles.creer(joueurs(2), { source: 'textes', manches: 3 }, ctx({ local: true }));
  paroles.agir(l, 'j0', { type: 'joker', sorte: 'moitie' }, ctx()); assert.throws(() => paroles.agir(l, 'j1', { type: 'joker', sorte: 'moitie' }, ctx()), /déjà/, 'un seul téléphone : jokers du groupe');
  paroles.agir(l, 'j0', { type: 'reveler' }, ctx()); paroles.agir(l, 'j0', { type: 'attribuer', qui: 'j1' }, ctx()); assert.equal(l.points.j1, 3);
  paroles.agir(l, 'j0', { type: 'attribuer', qui: 'j1' }, ctx()); assert.equal(l.points.j1, 0, 're-toucher annule');
  for (let k = 0; k < 6 && l.phase !== 'fin'; k++) paroles.agir(l, 'j0', { type: l.phase === 'resultat' ? 'suivant' : 'reveler', manche: l.manche }, ctx());
  assert.equal(l.phase, 'fin'); assert.equal(l.historique.length, 3);
});

test('les paroles avec une playlist : coupure, vérification ensemble, points, dévoilement', () => {
  const pistes = Array.from({ length: 5 }, (_, i) => ({ id: 100 + i, titre: 'T' + i, artiste: 'A' + i }));
  assert.throws(() => paroles.creer(joueurs(3), { source: 'deezer', manches: 3 }, ctx()), /playlist/);
  assert.equal(paroles.playlist({ source: 'deezer' }), true); assert.equal(paroles.playlist({ source: 'textes' }), false); assert.equal(paroles.reglages({}).source, 'deezer', 'une playlist par défaut');
  const e = paroles.creer(joueurs(3), { source: 'deezer', manches: 3, duree: 30, playlist: { titre: 'P', nb: 5 } }, ctx({ pistes }));
  assert.equal(e.phase, 'pret'); assert.equal(e.total, 3); assert.ok(paroles.vue(e, 'j0').piste.id);
  assert.throws(() => paroles.agir(e, 'j1', { type: 'ecouter' }, ctx({ hote: false })), /hôte/);
  paroles.agir(e, 'j0', { type: 'ecouter' }, ctx()); assert.equal(e.phase, 'ecriture'); assert.equal(e.fin, 4000 + 20_000 + 30_000);
  assert.throws(() => paroles.agir(e, 'j0', { type: 'joker', sorte: 'lettres' }, ctx()), /existe/); paroles.agir(e, 'j0', { type: 'joker', sorte: 'plus' }, ctx());
  paroles.agir(e, 'j0', { type: 'repondre', texte: 'la bonne suite' }, ctx()); paroles.agir(e, 'j1', { type: 'repondre', texte: 'à moitié' }, ctx());
  paroles.tic(e, ctx({ maintenant: 60_000 })); assert.equal(e.phase, 'verif');
  const v2 = paroles.vue(e, 'j2'); assert.equal(v2.copies.length, 2); assert.ok(!JSON.stringify(v2.copies).includes('joueur'), 'sans prénom');
  const cle0 = paroles.vue(e, 'j1').copies.find((c) => c.texte === 'la bonne suite').cle, cle1 = paroles.vue(e, 'j0').copies.find((c) => c.texte === 'à moitié').cle;
  assert.throws(() => paroles.agir(e, 'j0', { type: 'valider', cle: cle0 }, ctx()), /propre/);
  paroles.agir(e, 'j1', { type: 'valider', cle: cle0 }, ctx()); paroles.agir(e, 'j2', { type: 'valider', cle: cle1 }, ctx()); paroles.agir(e, 'j2', { type: 'valider', cle: cle1 }, ctx()); paroles.agir(e, 'j2', { type: 'valider', cle: cle1 }, ctx());
  assert.equal(paroles.vue(e, 'j2').copies.find((c) => c.cle === cle1).oui, 1, 'cocher, décocher, recocher');
  paroles.agir(e, 'j0', { type: 'valider', cle: cle1 }, ctx());
  paroles.agir(e, 'j0', { type: 'suivant', manche: 1 }, ctx()); assert.equal(e.phase, 'devoile');
  assert.deepEqual(e.points, { j0: 3, j1: 3 }, 'la moitié des autres ou plus : 3 points');
  assert.ok(paroles.vue(e, 'j2').copies.every((c) => c.joueur)); paroles.tic(e, ctx({ maintenant: 200_000 })); assert.equal(e.phase, 'pret'); assert.equal(e.manche, 2);
  const l = paroles.creer(joueurs(2), { source: 'deezer', manches: 3 }, ctx({ pistes, local: true }));
  paroles.agir(l, 'j0', { type: 'ecouter' }, ctx()); paroles.agir(l, 'j0', { type: 'reveler' }, ctx()); assert.equal(l.phase, 'verif');
  paroles.agir(l, 'j0', { type: 'attribuer', qui: 'j1' }, ctx()); paroles.agir(l, 'j0', { type: 'suivant', manche: 1 }, ctx()); assert.equal(l.points.j1, 3); assert.equal(l.phase, 'pret');
});
