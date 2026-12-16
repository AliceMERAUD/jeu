import test from 'node:test';
import assert from 'node:assert/strict';
import { JEUX } from '../public/js/jeux/index.js';
import { Salon, GRACE } from '../serveur/salon.js';

const gens = (n) => Array.from({ length: n }, (_, i) => ({ id: 'abcdefgh'[i], nom: 'Nom' + i, equipe: i % 2 }));
function partie(jeu, n, reglages = {}, plus = {}) {
  const ctx = { maintenant: 1000, hote: true, ...plus };
  const etat = JEUX[jeu].creer(gens(n), reglages, ctx);
  const agir = (pid, type, a = {}) => JEUX[jeu].agir(etat, pid, { type, ...a }, ctx);
  return { etat, ctx, agir, vue: (p) => JEUX[jeu].vue(etat, p), tic: (ms) => { ctx.maintenant += ms; return JEUX[jeu].tic(etat, ctx); } };
}

/** Joueurs a,c = équipe 0 ; b,d = équipe 1. a est le premier meneur. */
function jusquAuChrono(mots = ['rouge', 'roues', 'ticket', 'passager', 'grand'], reglages = {}) {
  const p = partie('pieges', 4, reglages);
  p.etat.mot = 'bus';
  p.agir('a', 'pret');
  for (const m of mots) p.agir('b', 'proposer', { mot: m });
  p.agir('b', 'valider');
  assert.equal(p.etat.phase, 'pieges');
  p.agir('d', 'valider');
  assert.equal(p.etat.phase, 'devine');
  return p;
}

test('pièges : les secrets ne fuient pas', () => {
  const p = partie('pieges', 4);
  p.etat.mot = 'bus';
  assert.equal(p.vue('a').mot, 'bus');
  for (const x of 'bcd') assert.equal(p.vue(x).mot, undefined);
  p.agir('a', 'pret');
  p.agir('b', 'proposer', { mot: 'ticket' });
  assert.equal(p.vue('d').mot, 'bus');
  assert.equal(p.vue('d').props.length, 1);
  for (const x of 'ac') assert.ok(!JSON.stringify(p.vue(x)).includes('ticket'));
  assert.ok(!JSON.stringify(p.vue('c')).includes('"bus"'));
  assert.equal(p.vue('a').deck, undefined);
});

test('pièges : le vote garde les 5 mots préférés et le chrono tranche', () => {
  const p = partie('pieges', 4, { tempsPieges: 60 });
  p.etat.mot = 'bus';
  p.agir('a', 'pret');
  for (const m of ['un1', 'deux2', 'ticket', 'roues', 'route', 'chauffeur']) p.agir('b', 'proposer', { mot: m });
  p.agir('d', 'voter', { id: p.etat.props[5].id });
  p.agir('b', 'voter', { id: p.etat.props[0].id });
  assert.throws(() => p.agir('b', 'proposer', { mot: 'le' }));
  assert.throws(() => p.agir('b', 'proposer', { mot: 'bus' }));
  assert.throws(() => p.agir('c', 'proposer', { mot: 'ticket' }));
  assert.equal(p.tic(59_000), false);
  assert.equal(p.tic(2000), true);
  assert.deepEqual(p.etat.pieges.map((x) => x.mot), ['chauffeur', 'deux2', 'ticket', 'roues', 'route']);
});

test('pièges : réglage du temps plafonné à 3 minutes', () => {
  assert.equal(JEUX.pieges.reglages({ tempsPieges: 999 }).tempsPieges, 180);
  assert.equal(JEUX.pieges.reglages({ tempsPieges: 'x' }).tempsPieges, 120);
});

test('pièges : dire un piège donne le point à l’autre équipe, puis c’est à elle', () => {
  const p = jusquAuChrono();
  p.agir('a', 'parler', { texte: 'on valide son tickets dedans' });
  assert.equal(p.etat.phase, 'resultat');
  assert.deepEqual(p.etat.equipes.map((e) => e.score), [0, 1]);
  p.agir('c', 'suivant', { tour: 0 });
  p.agir('c', 'suivant', { tour: 0 }); // double appui
  assert.equal(p.etat.tour, 1);
  assert.equal(p.etat.meneur, 'b');
});

test('pièges : trouver le mot, avec une faute', () => {
  const p = jusquAuChrono();
  assert.throws(() => p.agir('a', 'parler', { texte: 'c’est le bus' }));
  p.agir('a', 'parler', { texte: 'transport en commun' });
  p.agir('c', 'parler', { texte: 'le métro ?' });
  p.agir('c', 'parler', { texte: 'le BUS' });
  assert.equal(p.etat.resultat.type, 'trouve');
  assert.equal(p.etat.equipes[0].score, 1);
});

test('pièges : mot mal orthographié, les piégeurs le signalent', () => {
  const p = jusquAuChrono();
  p.agir('a', 'parler', { texte: 'il y a des passagé' });
  assert.equal(p.etat.phase, 'devine');
  const m = p.vue('b').fil[0];
  assert.equal(m.suspects.length, 1);
  assert.equal(p.vue('c').fil[0].suspects, undefined);
  p.agir('b', 'accuser', { msg: m.id, piege: m.suspects[0].piege });
  assert.equal(p.etat.resultat.type, 'piege');
});

test('pièges : accusation douteuse, on vote, et le chrono est en pause', () => {
  const p = jusquAuChrono();
  p.agir('a', 'parler', { texte: 'très long véhicule' });
  p.ctx.maintenant += 20_000;
  p.agir('b', 'accuser', { msg: p.etat.fil[0].id, piege: p.etat.pieges[4].id });
  assert.equal(p.etat.phase, 'vote');
  p.agir('d', 'juger', { oui: true }); p.agir('a', 'juger', { oui: false });
  p.ctx.maintenant += 10_000;
  p.agir('c', 'juger', { oui: false });
  assert.equal(p.etat.phase, 'devine');
  assert.equal(p.etat.fin - p.ctx.maintenant, 100_000);
  assert.deepEqual(p.vue('a').grilles, ['grand']);
});

test('pièges : partie complète jusqu’au tableau final', () => {
  const p = partie('pieges', 5, { manches: 2 });
  const meneurs = [];
  while (p.etat.phase !== 'fin') {
    meneurs.push(p.etat.meneur);
    p.agir(p.etat.meneur, 'pret');
    p.tic(200_000); p.tic(400_000);
    assert.equal(p.etat.resultat.type, 'temps');
    p.agir('a', 'suivant', { tour: p.etat.tour });
  }
  assert.deepEqual(meneurs, ['a', 'b', 'c', 'd']);
});

test('pièges : le meneur quitte, un autre prend la place', () => {
  const p = partie('pieges', 6);
  JEUX.pieges.partir(p.etat, 'a', p.ctx);
  assert.equal(p.etat.meneur, 'c'); assert.equal(p.etat.tour, 0); assert.equal(p.etat.active, 0);
  JEUX.pieges.partir(p.etat, 'b', p.ctx); JEUX.pieges.partir(p.etat, 'd', p.ctx);
  assert.equal(p.etat.phase, 'fin');
});

test('unique : identiques et même famille annulés, le devin ne voit que le reste', () => {
  const p = partie('unique', 5);
  p.etat.carte = ['château', 'b', 'c', 'd', 'e'];
  p.agir('a', 'choisir', { n: 1 });
  assert.equal(p.vue('a').mot, undefined); assert.equal(p.vue('b').mot, 'château');
  assert.throws(() => p.agir('b', 'indice', { textes: ['deux mots'] }));
  assert.throws(() => p.agir('b', 'indice', { textes: ['châteaux'] }));
  p.agir('b', 'indice', { textes: ['prince'] }); p.agir('c', 'indice', { textes: ['Princesse'] });
  p.agir('d', 'indice', { textes: ['sable'] }); p.agir('e', 'indice', { textes: ['fort'] });
  assert.equal(p.etat.phase, 'tri');
  assert.ok(!JSON.stringify(p.vue('a')).includes('sable'));
  p.agir('b', 'montrer');
  assert.deepEqual(p.vue('a').indices.map((i) => i.texte), ['sable', 'fort']);
  assert.equal(p.vue('a').annules, 2);
  assert.ok(!JSON.stringify(p.vue('a')).toLowerCase().includes('prince'));
  p.agir('a', 'repondre', { texte: 'chateau' });
  assert.equal(p.etat.score, 1); assert.equal(p.etat.restantes, 12);
});

test('unique : mauvaise réponse = une carte de plus perdue, sauf si le groupe accepte', () => {
  const p = partie('unique', 4);
  p.agir('a', 'choisir', { n: 2 });
  for (const [x, t] of [['b', 'zigzag'], ['c', 'wagonnet'], ['d', 'quiproquo']]) p.agir(x, 'indice', { textes: [t] });
  p.agir('b', 'montrer'); p.agir('a', 'repondre', { texte: 'xylophone' });
  assert.deepEqual([p.etat.score, p.etat.restantes], [0, 11]);
  p.agir('c', 'accepter');
  assert.deepEqual([p.etat.score, p.etat.restantes], [1, 12]);
});

test('unique : à 3 joueurs on écrit deux indices ; mot inconnu = nouveau numéro', () => {
  const p = partie('unique', 3);
  p.agir('a', 'choisir', { n: 3 }); p.agir('b', 'inconnu');
  assert.equal(p.etat.phase, 'choix');
  assert.throws(() => p.agir('a', 'choisir', { n: 3 }));
  p.agir('a', 'choisir', { n: 4 });
  assert.throws(() => p.agir('b', 'indice', { textes: ['zigzag'] }));
  p.agir('b', 'indice', { textes: ['zigzag', 'zigzags'] }); p.agir('c', 'indice', { textes: ['wagonnet', 'kayakiste'] });
  assert.equal(p.etat.indices.filter((i) => i.annule).length, 2);
});

test('unique : 13 cartes, chacun son tour, fin', () => {
  const p = partie('unique', 4);
  let n = 0;
  while (p.etat.phase !== 'fin') {
    n++;
    p.agir(p.etat.devin, 'choisir', { n: 1 });
    ['xyzk', 'vwump', 'qjof'].forEach((t, i) => p.agir(p.etat.donneurs[i], 'indice', { textes: [t] })); // des mots qui n'existent pas : jamais proches du mot tiré
    p.agir(p.etat.donneurs[0], 'montrer');
    p.agir(p.etat.devin, 'repondre', { texte: p.etat.mot });
    p.agir('a', 'suivant', { numero: p.etat.numero });
  }
  assert.equal(n, 13); assert.equal(p.etat.score, 13);
});

test('salon : reconnexion, hôte absent, joueur en retard', () => {
  let t = 0;
  const s = new Salon('TEST', () => t);
  const [a, b, c, d] = ['Ana', 'Ben', 'ana', 'Dia'].map((n) => s.entrer(n));
  assert.equal(c.nom, 'ana 2');
  assert.throws(() => s.agir(b, { type: 'lancer' }));
  s.agir(a, { type: 'lancer' });
  s.deconnecter(a);
  t += GRACE - 1; s.tic(); assert.equal(s.hote, a.id);
  assert.equal(s.entrer('x', a.jeton), a);
  s.deconnecter(a); t += GRACE + 1; s.tic(); assert.equal(s.hote, b.id);
  const e = s.entrer('Eva');
  assert.ok(s.partie.equipes.some((x) => x.joueurs.includes(e.id)));
  assert.ok(!JSON.stringify(s.vue(b)).includes(a.jeton));
  for (const type of ['__proto__', 'constructor', 'toString', undefined]) assert.throws(() => s.jouer(b, { type }));
  assert.ok(d);
});
