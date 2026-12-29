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

test('voisin de siège : chacun son tour, composter arrête le tour, une différence fait tout perdre', () => {
  const e = mouton.creer(gens(5), { expressions: false, tours: 2 }, ctx());
  assert.deepEqual(e.equipes.map((q) => q.joueurs), [['j0', 'j1'], ['j2', 'j3', 'j4']], 'voisins dans l’ordre, un trio si impair');
  const r = (p, t) => mouton.agir(e, p, { type: 'repondre', texte: t }, ctx());
  const choix = (p, c) => mouton.agir(e, p, { type: 'choisir', choix: c }, ctx());
  assert.equal(e.joue, 0); assert.throws(() => r('j2', 'x'), /pas ton tour/);
  // équipe A : pareil, elle continue ; pareil encore, elle composte 2 tickets
  r('j0', 'Banane'); r('j1', 'les bananes'); assert.equal(e.phase, 'revele'); assert.ok(e.equipes[0].ok);
  choix('j0', 'continuer'); assert.equal(e.phase, 'revele', 'il faut les deux voisins');
  choix('j1', 'composter'); assert.equal(e.phase, 'revele', 'pas d’accord : on attend');
  choix('j1', 'continuer'); assert.equal(e.phase, 'reponse'); assert.equal(e.equipes[0].pot, 1); assert.equal(e.carteTour, 2);
  r('j0', 'chat'); r('j1', 'chat'); choix('j0', 'composter'); choix('j1', 'composter');
  assert.equal(e.phase, 'bilan'); assert.deepEqual([e.equipes[0].abri, e.equipes[0].pot], [2, 0]); assert.deepEqual(e.bilan, { equipe: 0, comment: 'composte', n: 2, cartes: 2 });
  assert.deepEqual(mouton.passage(e), { type: 'suivant', carte: e.carte });
  mouton.agir(e, 'j0', { type: 'suivant', carte: e.carte }, ctx()); assert.equal(e.joue, 1); assert.equal(e.phase, 'reponse');
  // équipe B (trio) : « c'est pareil » à l'unanimité, elle continue, puis rate : la poche s'envole
  r('j2', 'coca'); r('j3', 'coca-cola'); r('j4', 'Coca'); assert.ok(!e.equipes[1].ok);
  for (const p of ['j2', 'j3', 'j4']) mouton.agir(e, p, { type: 'pareil' }, ctx()); assert.ok(e.equipes[1].ok);
  for (const p of ['j2', 'j3', 'j4']) choix(p, 'continuer');
  r('j2', 'x'); r('j3', 'y'); r('j4', 'x'); assert.ok(!e.equipes[1].ok);
  assert.throws(() => mouton.agir(e, 'j0', { type: 'perdre' }, ctx({ hote: false })), /pas ton tour/);
  mouton.agir(e, 'j3', { type: 'perdre' }, ctx()); assert.deepEqual(e.bilan, { equipe: 1, comment: 'perdu', n: 1, cartes: 2 }); assert.equal(e.equipes[1].abri, 0);
  // tour 2 : chacun encore une fois, puis la fin
  mouton.agir(e, 'j0', { type: 'suivant', carte: e.carte }, ctx()); assert.deepEqual([e.joue, e.manche], [0, 2]);
  r('j0', 'a'); r('j1', 'b'); mouton.agir(e, 'j1', { type: 'perdre' }, ctx()); mouton.agir(e, 'j0', { type: 'suivant', carte: e.carte }, ctx());
  r('j2', 'a'); r('j3', 'a'); r('j4', 'a'); for (const p of ['j2', 'j3', 'j4']) choix(p, 'composter');
  assert.equal(e.equipes[1].abri, 1); mouton.agir(e, 'j0', { type: 'suivant', carte: e.carte }, ctx());
  assert.equal(e.phase, 'fin'); assert.deepEqual(mouton.vainqueurs(e), ['j0', 'j1']);
  // le temps : 20 s par défaut
  assert.equal(mouton.creer(gens(4), {}, ctx()).fin, 20000);
  // un seul téléphone
  const l = mouton.creer(gens(4), { tours: 1, expressions: false }, ctx({ local: true }));
  const f = (type, a = {}) => mouton.agir(l, 'j0', { type, ...a }, ctx());
  f('reveler'); f('pareil'); f('choisir', { choix: 'continuer' }); f('reveler'); f('pareil'); f('choisir', { choix: 'composter' });
  assert.equal(l.equipes[0].abri, 2); f('suivant', { carte: l.carte }); assert.equal(l.joue, 1);
  f('reveler'); f('perdre'); assert.equal(l.bilan.comment, 'perdu'); f('suivant', { carte: l.carte }); assert.equal(l.phase, 'fin');
});

test('voisin de siège : les robots jouent leur tour et suivent leur voisin', () => {
  const robots = new Set(['j2', 'j3']), c = ctx({ robots });
  const e = mouton.creer(gens(4), { expressions: false }, ctx());
  assert.equal(mouton.robot(e, 'j2', () => 0, c), null, 'pas son tour');
  mouton.agir(e, 'j0', { type: 'repondre', texte: 'a' }, ctx()); mouton.agir(e, 'j1', { type: 'repondre', texte: 'b' }, ctx());
  mouton.agir(e, 'j0', { type: 'perdre' }, ctx()); mouton.agir(e, 'j0', { type: 'suivant', carte: e.carte }, ctx()); assert.equal(e.joue, 1);
  assert.equal(mouton.robot(e, 'j2', () => 0, c).type, 'repondre');
  mouton.agir(e, 'j2', { type: 'repondre', texte: 'a' }, ctx()); mouton.agir(e, 'j3', { type: 'repondre', texte: 'b' }, ctx());
  assert.equal(mouton.robot(e, 'j2', () => 0.9, c).type, 'perdre', 'que des robots : ils passent');
  const h = mouton.creer(gens(4), { expressions: false }, ctx()); // j0 humain, j1 robot
  const c1 = ctx({ robots: new Set(['j1']) });
  mouton.agir(h, 'j0', { type: 'repondre', texte: 'x' }, ctx()); mouton.agir(h, 'j1', { type: 'repondre', texte: 'y' }, ctx());
  assert.equal(mouton.robot(h, 'j1', () => 0.9, c1), null, 'il laisse l’humain décider');
  mouton.agir(h, 'j0', { type: 'pareil' }, ctx()); assert.equal(mouton.robot(h, 'j1', () => 0.9, c1).type, 'pareil');
  mouton.agir(h, 'j1', { type: 'pareil' }, ctx()); assert.ok(h.equipes[0].ok);
  mouton.agir(h, 'j0', { type: 'choisir', choix: 'continuer' }, ctx());
  assert.deepEqual(mouton.robot(h, 'j1', () => 0.9, c1), { type: 'choisir', choix: 'continuer' }, 'il choisit comme son voisin');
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
  mouton.agir(e, 'j0', { type: 'repondre', texte: 'x' }, ctx()); mouton.agir(e, 'j1', { type: 'repondre', texte: 'x' }, ctx());
  for (const p of ['j0', 'j1']) mouton.agir(e, p, { type: 'choisir', choix: 'continuer' }, ctx({ rand: () => 0.05 }));
  assert.equal(e.sorte, 'serie'); assert.equal(e.lignes.length, 4); assert.ok(e.lignes.every((l) => l.endsWith('…'))); assert.equal(e.fin, 40000, 'deux fois plus de temps');
  assert.throws(() => mouton.agir(e, 'j0', { type: 'repondre', textes: ['a', 'b'] }, ctx()), /quatre/);
  const bon = e.attendus.map((r) => r[0]);
  mouton.agir(e, 'j0', { type: 'repondre', textes: bon }, ctx()); mouton.agir(e, 'j1', { type: 'repondre', textes: [...bon.slice(0, 3), 'zzz'] }, ctx());
  assert.equal(e.phase, 'revele'); assert.deepEqual(e.equipes[0].lignesOk, [true, true, true, false]);
  const v = mouton.vue(e, 'j0'); assert.equal(v.gain, 4); assert.deepEqual(v.equipes[0].reponses.j0, bon); assert.equal(v.attendus, undefined, 'les fins ne partent pas aux joueurs');
  mouton.agir(e, 'j0', { type: 'perdre' }, ctx()); assert.equal(e.bilan.n, 1, 'le ticket de la première carte s’envole');
  mouton.agir(e, 'j0', { type: 'suivant', carte: e.carte }, ctx({ rand: () => 0.2 }));
  assert.equal(e.sorte, 'expression'); assert.equal(e.lignes.length, 1); assert.ok(e.vus.some((x) => x.startsWith('e|')));
  const a = mouton.robot(e, 'j2', () => 0, ctx()); assert.deepEqual(a.textes, [e.attendus[0][0]], 'le robot complète l’expression');
  mouton.agir(e, 'j2', { type: 'repondre', texte: e.attendus[0][0] }, ctx()); mouton.agir(e, 'j3', { type: 'repondre', texte: e.attendus[0][0] }, ctx());
  assert.ok(e.equipes[1].ok); for (const p of ['j2', 'j3']) mouton.agir(e, p, { type: 'choisir', choix: 'composter' }, ctx()); assert.equal(e.equipes[1].abri, 1);
  assert.ok(mouton.creer(gens(4), { expressions: false }, ctx({ rand: () => 0.05 })).sorte === 'question');
});
