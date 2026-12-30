import test from 'node:test';
import assert from 'node:assert/strict';
import { mouton } from '../public/js/jeux/mouton.js';
import { meuhte } from '../public/js/jeux/meuhte.js';
import { QUESTIONS, pareil, reponseRobot } from '../public/js/jeux/questions.js';
import { JEUX } from '../public/js/jeux/index.js';

const gens = (n) => Array.from({ length: n }, (_, i) => ({ id: 'j' + i, nom: 'J' + i }));
const ctx = (o = {}) => ({ maintenant: 0, hote: true, ...o });

test('la base de questions : grande, sans doublon, avec des réponses', () => {
  assert.ok(QUESTIONS.length >= 400); assert.equal(new Set(QUESTIONS.map((x) => x.q.toLowerCase())).size, QUESTIONS.length);
  assert.ok(QUESTIONS.every((x) => x.r.length >= 1));
  assert.ok(pareil('Les Fraises', 'fraise') && pareil('tour Eiffel', 'la tour eifel') && !pareil('chat', 'chien'));
  assert.ok(QUESTIONS[0].r.includes(reponseRobot(QUESTIONS[0].q)));
  assert.ok(JEUX.mouton && JEUX.meuhte);
});

test('voisin de siège à l’oral : l’équipe d’après lit, pareil ou différent, composter arrête le tour', () => {
  assert.throws(() => mouton.creer(gens(3), {}, ctx()), /4 joueurs/);
  const e = mouton.creer(gens(5), { expressions: false, tours: 2 }, ctx({ hote: false }));
  assert.deepEqual(e.equipes.map((q) => q.joueurs), [['j0', 'j1'], ['j2', 'j3', 'j4']], 'voisins dans l’ordre, un trio si impair');
  const f = (p, type, a = {}) => mouton.agir(e, p, { type, ...a }, ctx({ hote: false }));
  // l'équipe A joue, l'équipe B lit : la carte est cachée à A, montrée à B
  assert.equal(mouton.vue(e, 'j0').question, null); assert.ok(mouton.vue(e, 'j2').question); assert.equal(mouton.vue(e, 'j0').lit, 1);
  assert.throws(() => f('j0', 'pareil'), /lecteurs/);
  f('j2', 'pareil'); assert.equal(e.phase, 'choix'); assert.equal(e.equipes[0].pot, 1);
  assert.ok(mouton.vue(e, 'j0').question, 'après la carte, tout le monde la voit');
  f('j0', 'choisir', { choix: 'continuer' }); assert.equal(e.phase, 'lecture'); assert.equal(e.carteTour, 2);
  f('j3', 'pareil'); f('j1', 'choisir', { choix: 'composter' });
  assert.equal(e.phase, 'bilan'); assert.deepEqual([e.equipes[0].abri, e.equipes[0].pot], [2, 0]); assert.deepEqual(e.bilan, { equipe: 0, comment: 'composte', n: 2, cartes: 2 });
  assert.deepEqual(mouton.passage(e), { type: 'suivant', carte: e.carte });
  f('j0', 'suivant', { carte: e.carte }); assert.equal(e.joue, 1); assert.equal(mouton.vue(e, 'j0').lit, 0, 'B joue, A lit (on revient au début)');
  // l'équipe B : pareil, continue, puis différent : la poche s'envole
  f('j0', 'pareil'); f('j2', 'choisir', { choix: 'continuer' }); f('j1', 'different');
  assert.deepEqual(e.bilan, { equipe: 1, comment: 'perdu', n: 1, cartes: 2 }); assert.equal(e.equipes[1].abri, 0);
  // tour 2, puis la fin
  f('j0', 'suivant', { carte: e.carte }); assert.deepEqual([e.joue, e.manche], [0, 2]);
  f('j2', 'different'); f('j0', 'suivant', { carte: e.carte });
  f('j0', 'pareil'); f('j3', 'choisir', { choix: 'composter' }); assert.equal(e.equipes[1].abri, 1);
  f('j0', 'suivant', { carte: e.carte }); assert.equal(e.phase, 'fin'); assert.deepEqual(mouton.vainqueurs(e), ['j0', 'j1']);
  // un seul téléphone : n'importe qui touche
  const l = mouton.creer(gens(4), { tours: 1, expressions: false }, ctx({ local: true }));
  const g = (type, a = {}) => mouton.agir(l, 'j0', { type, ...a }, ctx());
  assert.ok(mouton.vue(l, null).question, 'sur un seul téléphone, les lecteurs voient la carte');
  g('pareil'); g('choisir', { choix: 'continuer' }); g('pareil'); g('choisir', { choix: 'composter' });
  assert.equal(l.equipes[0].abri, 2); g('suivant', { carte: l.carte }); assert.equal(l.joue, 1);
  g('different'); assert.equal(l.bilan.comment, 'perdu'); g('suivant', { carte: l.carte }); assert.equal(l.phase, 'fin');
  assert.equal(mouton.robot, undefined, 'un jeu à l’oral : pas de robots');
});

test('meuhte : la majorité marque, égalité = personne, le strapontin bloque la victoire', () => {
  const e = meuhte.creer(gens(5), { but: 4 }, ctx());
  const tour = (rep) => { rep.forEach((t, i) => meuhte.agir(e, 'j' + i, { type: 'repondre', texte: t }, ctx())); };
  tour(['vanille', 'Vanille', 'la vanille', 'chocolat', 'pistache']);
  assert.equal(e.phase, 'revele'); const v = meuhte.vue(e, 'j0');
  assert.equal(v.groupes[0].joueurs.length, 3); assert.deepEqual(v.issue.gagnants, ['j0', 'j1', 'j2']); assert.equal(v.issue.vache, null, 'deux personnes seules : pas de strapontin');
  meuhte.agir(e, 'j0', { type: 'suivant', manche: 1 }, ctx()); assert.deepEqual(e.points, { j0: 1, j1: 1, j2: 1 });
  tour(['a', 'a', 'b', 'b', 'c']); assert.deepEqual(meuhte.vue(e, 'j0').issue, { gagnants: [], vache: 'j4' }, 'égalité en tête');
  meuhte.agir(e, 'j0', { type: 'suivant', manche: 2 }, ctx()); assert.equal(e.vache, 'j4');
  // l'hôte regroupe deux réponses
  tour(['coca', 'coca-cola', 'eau', 'coca', 'jus']); const g = meuhte.vue(e, 'j0').groupes, i = g.findIndex((x) => x.texte === 'coca-cola'), j = g.findIndex((x) => x.texte === 'coca');
  assert.throws(() => meuhte.agir(e, 'j1', { type: 'fusionner', a: i, b: j }, ctx({ hote: false })), /hôte/);
  meuhte.agir(e, 'j0', { type: 'fusionner', a: i, b: j }, ctx()); assert.equal(meuhte.vue(e, 'j0').groupes[0].joueurs.length, 3);
  meuhte.agir(e, 'j0', { type: 'separer' }, ctx()); assert.equal(meuhte.vue(e, 'j0').groupes[0].joueurs.length, 2);
  meuhte.agir(e, 'j0', { type: 'fusionner', a: i, b: j }, ctx()); meuhte.agir(e, 'j0', { type: 'suivant', manche: 3 }, ctx());
  e.points.j4 = 9; e.points.j0 = 3; tour(['x', 'x', 'x', 'y', 'z']); meuhte.agir(e, 'j0', { type: 'suivant', manche: 4 }, ctx());
  assert.equal(e.phase, 'fin', 'j0 atteint 4'); assert.deepEqual(meuhte.vainqueurs(e), ['j0'], 'j4 a 9 points mais le strapontin');
  // un seul téléphone : chacun écrit à son tour
  const l = meuhte.creer(gens(3), {}, ctx({ local: true }));
  for (const [p, t] of [['j0', 'a'], ['j1', 'a'], ['j2', 'b']]) meuhte.agir(l, 'j0', { type: 'repondre', qui: p, texte: t }, ctx());
  assert.equal(l.phase, 'revele'); assert.equal(meuhte.robot(meuhte.creer(gens(3), {}, ctx()), 'j1').type, 'repondre');
});

test('crédits : chaque jeu dit de quoi il s’inspire', async () => {
  const { CREDITS, CREATRICE, dapres } = await import('../public/js/jeux/credits.js');
  for (const id of [...Object.keys(JEUX), 'trajet', 'killer', 'bingo']) assert.ok(CREDITS[id], `crédits manquants : ${id}`);
  assert.equal(CREATRICE, 'Alice'); assert.equal(dapres(CREDITS.encheres), 'D’après For Sale, de Stefan Dorra (1997).');
});

test('voisin de siège et comme tout le bus : les questions déjà posées passent en dernier', () => {
  for (const jeu of [mouton, meuhte]) {
    const e = jeu.creer(gens(4), {}, ctx()); assert.deepEqual(e.vus, ['q|' + e.question], jeu.id);
    const f = jeu.creer(gens(4), {}, ctx({ vus: QUESTIONS.slice(0, 400).map((x) => 'q|' + x.q) }));
    assert.ok(QUESTIONS.slice(400).some((x) => x.q === f.question), `${jeu.id} : une question pas encore vue`);
  }
});

test('voisin de siège : expressions à compléter et « 4 à la suite »', async () => {
  const { EXPRESSIONS } = await import('../public/js/jeux/expressions.js');
  assert.ok(EXPRESSIONS.length >= 250); assert.equal(new Set(EXPRESSIONS.map((x) => x.q)).size, EXPRESSIONS.length);
  const e = mouton.creer(gens(4), {}, ctx({ rand: () => 0.05 })); // 0,05 : « 4 à la suite » (sauf la toute première carte)
  assert.equal(e.sorte, 'question', 'la première carte est une question');
  mouton.agir(e, 'j2', { type: 'pareil' }, ctx()); mouton.agir(e, 'j0', { type: 'choisir', choix: 'continuer' }, ctx({ rand: () => 0.05 }));
  assert.equal(e.sorte, 'serie'); assert.equal(e.lignes.length, 4); assert.ok(e.lignes.every((l) => l.endsWith('…')));
  assert.equal(mouton.vue(e, 'j2').gain, 4); assert.equal(mouton.vue(e, 'j2').lignes.length, 4);
  mouton.agir(e, 'j2', { type: 'pareil' }, ctx()); assert.equal(e.equipes[0].pot, 5, '1 + 4 tickets');
  mouton.agir(e, 'j0', { type: 'choisir', choix: 'continuer' }, ctx({ rand: () => 0.2 }));
  assert.equal(e.sorte, 'expression'); assert.equal(e.lignes.length, 1); assert.ok(e.vus.some((x) => x.startsWith('e|')));
  mouton.agir(e, 'j3', { type: 'different' }, ctx()); assert.equal(e.bilan.n, 5, 'une différence : les 5 tickets s’envolent');
  assert.ok(mouton.creer(gens(4), { expressions: false }, ctx({ rand: () => 0.05 })).sorte === 'question');
});
