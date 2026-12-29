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

test('voisin de siège : voisins en équipe, tickets en poche, compostés, envolés', () => {
  const e = mouton.creer(gens(5), { expressions: false }, ctx());
  assert.deepEqual(e.equipes.map((q) => q.joueurs), [['j0', 'j1'], ['j2', 'j3', 'j4']], 'voisins dans l’ordre, un trio si impair');
  const r = (p, t) => mouton.agir(e, p, { type: 'repondre', texte: t }, ctx());
  // carte 1 : équipe A pareil, équipe B différente
  r('j0', 'Banane'); r('j1', 'les bananes'); r('j2', 'citron'); r('j3', 'citron'); r('j4', 'ananas');
  assert.equal(e.phase, 'revele'); assert.ok(e.equipes[0].ok); assert.ok(!e.equipes[1].ok);
  mouton.agir(e, 'j0', { type: 'suivant', carte: 1 }, ctx()); assert.equal(e.equipes[0].pot, 1); assert.equal(e.equipes[0].abri, 0);
  // carte 2 : A pareil et met à l'abri (les deux) ; B corrige « c'est pareil » à l'unanimité
  r('j0', 'chat'); r('j1', 'chat'); r('j2', 'coca'); r('j3', 'coca-cola'); r('j4', 'Coca');
  assert.ok(!e.equipes[1].ok); for (const p of ['j2', 'j3', 'j4']) mouton.agir(e, p, { type: 'pareil' }, ctx()); assert.ok(e.equipes[1].ok, 'tous disent pareil');
  mouton.agir(e, 'j0', { type: 'abri' }, ctx()); mouton.agir(e, 'j1', { type: 'abri' }, ctx());
  mouton.agir(e, 'j0', { type: 'suivant', carte: 2 }, ctx());
  assert.deepEqual([e.equipes[0].abri, e.equipes[0].pot], [2, 0], 'cagnotte de 2 à l’abri'); assert.equal(e.equipes[1].pot, 1);
  // carte 3 : B différent → cagnotte perdue
  r('j0', 'a'); r('j1', 'b'); r('j2', 'x'); r('j3', 'y'); r('j4', 'x');
  mouton.agir(e, 'j0', { type: 'suivant', carte: 3 }, ctx()); assert.equal(e.equipes[1].pot, 0); assert.equal(e.equipes[0].abri, 2);
  for (let k = 0; k < 40 && e.phase !== 'fin'; k++) mouton.agir(e, 'j0', { type: 'forcer' }, ctx());
  assert.equal(e.phase, 'fin'); assert.deepEqual(mouton.vainqueurs(e), ['j0', 'j1']);
  // robot
  const b = mouton.creer(gens(4), {}, ctx()); assert.equal(mouton.robot(b, 'j1', () => 0).type, 'repondre');
  // un seul téléphone
  const l = mouton.creer(gens(4), { cartes: 5, expressions: false }, ctx({ local: true }));
  mouton.agir(l, 'j0', { type: 'reveler' }, ctx()); mouton.agir(l, 'j0', { type: 'pareil', equipe: 1 }, ctx()); mouton.agir(l, 'j0', { type: 'abri', equipe: 1 }, ctx());
  mouton.agir(l, 'j0', { type: 'suivant', carte: 1 }, ctx()); assert.equal(l.equipes[1].abri, 1); assert.equal(l.equipes[0].abri, 0);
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
  for (let k = 0; k < 30; k++) {
    const t = mouton.creer(gens(4), { cartes: 12 }, ctx()).types;
    assert.equal(t.length, 12); assert.equal(t[0], 'question'); assert.equal(t.filter((x) => x === 'serie').length, 2); assert.equal(t.filter((x) => x === 'expression').length, 2);
  }
  assert.ok(mouton.creer(gens(4), { cartes: 12, expressions: false }, ctx()).types.every((x) => x === 'question'));
  const e = mouton.creer(gens(4), { cartes: 6 }, ctx()); e.types = ['question', 'serie', 'expression', 'question', 'question', 'question'];
  for (const p of e.ordre) mouton.agir(e, p, { type: 'repondre', texte: 'x' }, ctx()); mouton.agir(e, 'j0', { type: 'suivant', carte: 1 }, ctx());
  assert.equal(e.sorte, 'serie'); assert.equal(e.lignes.length, 4); assert.ok(e.lignes.every((l) => l.endsWith('…')));
  assert.throws(() => mouton.agir(e, 'j0', { type: 'repondre', textes: ['a', 'b'] }, ctx()), /quatre/);
  const bon = e.attendus.map((r) => r[0]);
  mouton.agir(e, 'j0', { type: 'repondre', textes: bon }, ctx()); mouton.agir(e, 'j1', { type: 'repondre', textes: bon }, ctx());
  mouton.agir(e, 'j2', { type: 'repondre', textes: bon }, ctx()); mouton.agir(e, 'j3', { type: 'repondre', textes: [...bon.slice(0, 3), 'zzz'] }, ctx());
  assert.equal(e.phase, 'revele'); assert.ok(e.equipes[0].ok); assert.deepEqual(e.equipes[1].lignesOk, [true, true, true, false]);
  const v = mouton.vue(e, 'j0'); assert.equal(v.gain, 4); assert.deepEqual(v.equipes[0].reponses.j1, bon); assert.equal(v.attendus, undefined, 'les fins ne partent pas aux joueurs');
  mouton.agir(e, 'j0', { type: 'suivant', carte: 2 }, ctx());
  assert.equal(e.equipes[0].pot, 5, '1 + 4 tickets'); assert.equal(e.equipes[1].pot, 0, 'une différence : la poche s’envole');
  assert.equal(e.sorte, 'expression'); assert.equal(e.lignes.length, 1); assert.ok(e.vus.some((x) => x.startsWith('e|')));
  const a = mouton.robot(e, 'j1', () => 0); assert.deepEqual(a.textes, [e.attendus[0][0]], 'le robot complète l’expression');
  mouton.agir(e, 'j0', { type: 'repondre', texte: e.attendus[0][0] }, ctx()); // une seule ligne : « texte » marche aussi
  assert.deepEqual(e.reponses.j0, [e.attendus[0][0]]);
});
