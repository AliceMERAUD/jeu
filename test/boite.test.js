import test from 'node:test';
import assert from 'node:assert/strict';
import { boite, vide } from '../public/js/jeux/boite.js';

const tous = 'abcdefghijkl';
/** a est le chauffeur, la boîte passe à b, c, d… */
function partie(n, coups, { cache = 0, ...reglages } = {}, plus = {}) {
  const ctx = { maintenant: 0, hote: true, rand: () => 0, ...plus };
  const etat = boite.creer([...tous.slice(0, n)].map((id) => ({ id, nom: id })), reglages, ctx);
  const p = { etat, ctx, agir: (x, type, a = {}) => boite.agir(etat, x, { type, ...a }, ctx), vue: (x) => boite.vue(etat, x), accuser: (qui) => boite.agir(etat, 'a', { type: 'accuser', qui }, ctx) };
  if (coups) {
    p.agir('a', 'cacher', { n: cache });
    coups.forEach((c, i) => p.agir(tous[i + 1], 'prendre', typeof c === 'number' ? { quoi: 'tickets', n: c } : typeof c === 'string' ? { quoi: c } : c));
    p.agir('a', 'enquete');
  }
  return p;
}

test('préparation : même tableau que le jeu d’origine', () => {
  const t = { 6: [1, 1, 1, 0], 8: [3, 1, 1, 1], 10: [4, 2, 1, 1], 12: [5, 2, 2, 2] };
  for (const [n, [m, c, v, j]] of Object.entries(t)) {
    const { etat } = partie(Number(n));
    assert.deepEqual(etat.boite, { tickets: 15, modele: m, controleur: c, voisin: v }); assert.equal(etat.jokers, j);
    assert.deepEqual(etat.ordre, [...tous.slice(1, n)]);
  }
});

test('le chauffeur retrouve tout : il gagne avec les modèles et le voisin d’un gagnant', () => {
  const p = partie(6, ['modele', 'voisin', 4, 2, 'controleur'], { cache: 3 });
  assert.equal(p.vue('a').secret.voles, 6); assert.equal(p.vue('a').secret.retour.tickets, 6);
  p.accuser('d'); assert.equal(p.etat.phase, 'enquete'); assert.equal(p.etat.retrouves, 4);
  assert.throws(() => p.accuser('d')); assert.throws(() => p.agir('b', 'accuser', { qui: 'e' })); assert.throws(() => p.agir('d', 'dire', { texte: 'coucou' }));
  p.accuser('e');
  assert.equal(p.etat.issue.type, 'retrouve'); assert.deepEqual(p.etat.issue.gagnants, ['a', 'b', 'c']);
});

test('accuser un contrôleur : il gagne seul', () => {
  const p = partie(6, [1, 'controleur', 4, 2, 'modele']);
  p.accuser('c'); assert.deepEqual(p.etat.issue, { type: 'controleur', gagnants: ['c'] });
});

test('innocent accusé : un joker, puis défaite ; le plus gros fraudeur en liberté gagne avec les clandestins', () => {
  const p = partie(8, ['modele', 5, 3, 3, 'modele', 'voisin', 'rien']);
  p.accuser('c'); // 5 tickets : ce fraudeur est sorti
  p.accuser('b'); assert.equal(p.etat.jokers, 0); assert.equal(p.etat.phase, 'enquete');
  p.accuser('f');
  assert.equal(p.etat.issue.type, 'erreur'); assert.deepEqual([...p.etat.issue.gagnants].sort(), ['d', 'e', 'h']);
});

test('boîte vide, premier, dernier, coups interdits', () => {
  const p = partie(6);
  p.agir('a', 'cacher', { n: 9 }); assert.equal(p.etat.cache, 5);
  assert.throws(() => p.agir('c', 'prendre', { quoi: 'modele' }));
  assert.throws(() => p.agir('b', 'prendre', { quoi: 'tickets', n: 11 })); assert.throws(() => p.agir('b', 'prendre', { quoi: 'rien' }));
  assert.throws(() => p.agir('b', 'prendre', { ecarter: 'modele', quoi: 'modele' })); // il vient de l'écarter
  assert.deepEqual(p.etat.boite.modele, 1);
  p.agir('b', 'prendre', { ecarter: 'modele', quoi: 'tickets', n: 10 });
  assert.throws(() => p.agir('c', 'prendre', { ecarter: 'voisin', quoi: 'controleur' }));
  p.agir('c', 'prendre', { quoi: 'controleur' }); p.agir('d', 'prendre', { quoi: 'voisin' });
  assert.ok(vide(p.etat.boite));
  p.agir('e', 'prendre', { quoi: 'rien' }); p.agir('f', 'prendre');
  assert.equal(p.etat.secrets.e.role, 'clandestin'); assert.equal(p.etat.phase, 'retour');
});

test('personne n’a volé : le chauffeur gagne tout de suite', () => {
  const p = partie(5, ['modele', 'controleur', 1, 'rien'].with(2, { quoi: 'tickets', n: 1 }));
  assert.equal(p.etat.phase, 'enquete');
  const q = partie(5); q.agir('a', 'cacher', { n: 0 });
  for (const x of 'bcde') { q.etat.partis.push(x); }
  boite.tic(q.etat, { ...q.ctx, enLigne: new Set(['a']) });
  q.etat.partis = []; while (q.etat.phase === 'passage') boite.agir(q.etat, 'a', { type: 'forcer' }, q.ctx);
  q.agir('a', 'enquete'); assert.deepEqual(q.etat.issue.gagnants, ['a']);
});

test('les secrets ne fuient pas pendant la partie', () => {
  const p = partie(6, ['modele', 'voisin', 4, 2, 'controleur'], { cache: 3 });
  for (const x of ['b', 'c', 'd', null, 'spectateur']) {
    const v = p.vue(x);
    assert.equal(v.bilan, undefined); assert.equal(v.boite, undefined);
    assert.equal(JSON.stringify(v).includes('"controleur"'), !!v.secret && JSON.stringify(v.secret).includes('"controleur"'));
    assert.equal(v.secret?.voles, undefined);
  }
  assert.equal(p.vue('d').secret.pris, 4); assert.ok(!JSON.stringify(p.vue('a')).includes('"pris"'));
});

test('chrono, départs en route', () => {
  const p = partie(7, [3, 'modele', 2, 'voisin', 'modele', 'controleur'], { tempsEnquete: 300 });
  boite.partir(p.etat, 'b', p.ctx); assert.equal(p.etat.retrouves, 3);
  p.ctx.maintenant = 300_001; assert.ok(boite.tic(p.etat, p.ctx));
  assert.equal(p.etat.issue.type, 'temps'); assert.deepEqual(p.etat.issue.gagnants, ['d', 'e']);
  const q = partie(6); q.agir('a', 'cacher'); boite.partir(q.etat, 'c', q.ctx); q.agir('b', 'prendre', { quoi: 'tickets', n: 2 });
  assert.equal(q.etat.ordre[q.etat.rang], 'd'); assert.equal(q.etat.secrets.c.role, 'absent');
  boite.partir(q.etat, 'a', q.ctx); assert.equal(q.etat.issue.type, 'abandon');
});
