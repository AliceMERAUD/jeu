import test from 'node:test';
import assert from 'node:assert/strict';
import { JEUX, jouable, combien, selon } from '../public/js/jeux/index.js';
import { Salon } from '../serveur/salon.js';

const pieges = JEUX.pieges, ctx = (o = {}) => ({ maintenant: 0, hote: true, ...o });
const duo = (o) => pieges.creer([{ id: 'a', nom: 'Ana', equipe: 0 }, { id: 'b', nom: 'Bob', equipe: 0 }], {}, ctx(o));
const qui = (e) => [e.duo[e.donneur], e.duo[1 - e.donneur]];
const de = (e, c, cle = e.donneur) => e.cles[cle].findIndex((x, i) => x === c && !e.trouves.includes(i) && !e.neutres[cle].includes(i));

test('Sens interdit à deux : la grille et les deux jeux de couleurs', () => {
  for (let n = 0; n < 30; n++) {
    const e = duo();
    assert.equal(e.mode, 'duo'); assert.equal(e.mots.length, 25); assert.equal(new Set(e.mots).size, 25);
    for (const c of e.cles) { assert.equal(c.filter((x) => x === 'v').length, 9); assert.equal(c.filter((x) => x === 'x').length, 3); }
    assert.equal(e.mots.filter((_, i) => e.cles[0][i] === 'v' || e.cles[1][i] === 'v').length, 15);
    assert.equal(e.mots.filter((_, i) => e.cles[0][i] === 'v' && e.cles[1][i] === 'v').length, 3);
  }
  assert.equal(pieges.creer([1, 2, 3, 4].map((i) => ({ id: 'p' + i, nom: 'P' + i, equipe: i % 2 })), {}, ctx()).mode, undefined, 'à 4 : le jeu d’origine');
  assert.ok(jouable(pieges, 2) && !jouable(pieges, 3) && jouable(pieges, 4)); assert.equal(combien(pieges), '2 joueurs, ou 4 à 16');
  assert.equal(selon(pieges, 2).demo, 'piegesDuo'); assert.match(selon(pieges, 2).regles.join(' '), /15 mots verts/); assert.equal(selon(pieges, 5).regles, pieges.regles);
});

test('Sens interdit à deux : indice, vert, neutre, puis l’autre donne l’indice', () => {
  const e = duo(), [a, b] = qui(e);
  assert.throws(() => pieges.agir(e, b, { type: 'indice', mot: 'plage 2' }, ctx()), /pas à toi/);
  for (const mot of ['plage', 'deux mots 2', 'plage deux']) assert.throws(() => pieges.agir(e, a, { type: 'indice', mot }, ctx()), /Un seul mot/);
  assert.throws(() => pieges.agir(e, a, { type: 'indice', mot: `${e.mots.find((m) => !/[\s'’-]/.test(m))} 1` }, ctx()), /trop proche/);
  pieges.agir(e, a, { type: 'indice', mot: 'zzzyx 2' }, ctx());
  assert.equal(e.phase, 'devine'); assert.deepEqual(e.indice, { mot: 'zzzyx', n: 2 });
  assert.throws(() => pieges.agir(e, a, { type: 'toucher', i: 0 }, ctx()), /l’autre/);
  assert.throws(() => pieges.agir(e, b, { type: 'stop' }, ctx()), /au moins un mot/);
  const v = de(e, 'v'); pieges.agir(e, b, { type: 'toucher', i: v }, ctx());
  assert.deepEqual(e.trouves, [v]); assert.equal(e.phase, 'devine');
  assert.throws(() => pieges.agir(e, b, { type: 'toucher', i: v }, ctx()), /déjà trouvé/);
  const n = de(e, 'n'), k = e.donneur; pieges.agir(e, b, { type: 'toucher', i: n }, ctx());
  assert.deepEqual(e.neutres[k], [n]); assert.equal(e.tour, 2); assert.equal(e.phase, 'indice'); assert.equal(e.duo[e.donneur], b, 'chacun son tour');
  // Ce que chacun voit : ses couleurs, jamais celles de l'autre
  const va = pieges.vue(e, a), vb = pieges.vue(e, b), vc = pieges.vue(e, 'c');
  assert.deepEqual(va.cle, e.cles[e.duo.indexOf(a)]); assert.equal(va.autre, null); assert.equal(vc.cle, null);
  assert.ok(!JSON.stringify(vb).includes(JSON.stringify(e.cles[e.duo.indexOf(a)])));
  assert.deepEqual(pieges.vainqueurs(e), []);
});

test('Sens interdit à deux : le sens interdit fait perdre, les 15 verts font gagner, 9 tours au plus', () => {
  const e = duo(), [a, b] = qui(e);
  pieges.agir(e, a, { type: 'indice', mot: 'zzzyx 1' }, ctx());
  pieges.agir(e, b, { type: 'toucher', i: de(e, 'x') }, ctx());
  assert.equal(e.phase, 'fin'); assert.equal(e.issue.type, 'interdit'); assert.ok(pieges.vue(e, a).autre, 'à la fin, on voit tout');

  const g = duo();
  while (g.phase !== 'fin') {
    const [d, c] = qui(g); pieges.agir(g, d, { type: 'indice', mot: 'zzzyx 3' }, ctx());
    for (let i = de(g, 'v'); i >= 0 && g.phase === 'devine'; i = de(g, 'v')) pieges.agir(g, c, { type: 'toucher', i }, ctx());
    if (g.phase === 'devine') pieges.agir(g, c, { type: 'stop' }, ctx());
  }
  assert.equal(g.issue.type, 'gagne'); assert.equal(g.trouves.length, 15); assert.equal(g.tour, 2, 'un tour chacun suffit quand on trouve tout');

  const t = duo();
  for (let i = 0; i < 9; i++) { const [d, c] = qui(t); pieges.agir(t, d, { type: 'indice', mot: 'zzzyx 1' }, ctx()); pieges.agir(t, c, { type: 'toucher', i: de(t, 'n') }, ctx()); }
  assert.equal(t.phase, 'fin'); assert.equal(t.issue.type, 'temps');
});

test('Sens interdit à deux : sur un téléphone, l’indice se dit à voix haute ; dans un salon, à 2 seulement', () => {
  const e = duo({ local: true }), [a, b] = qui(e);
  pieges.agir(e, a, { type: 'indice' }, ctx()); assert.deepEqual(e.indice, { mot: null, n: null });
  pieges.agir(e, b, { type: 'toucher', i: de(e, 'v') }, ctx()); assert.equal(e.trouves.length, 1);

  const s = new Salon('ABCD'), h = s.entrer('Ana'), x = s.entrer('Bob');
  s.agir(h, { type: 'choisir', jeu: 'pieges' }); s.agir(h, { type: 'lancer' });
  assert.equal(s.partie.mode, 'duo');
  const c = s.entrer('Cléo'); assert.equal(s.vue(c).partie.cle, null, 'le troisième regarde');
  s.retirer(x.id); assert.equal(s.partie.phase, 'fin'); assert.equal(s.partie.issue.type, 'parti');
  const s3 = new Salon('EFGH'), h3 = s3.entrer('A'); s3.entrer('B'); s3.entrer('C');
  s3.agir(h3, { type: 'choisir', jeu: 'pieges' }); assert.throws(() => s3.agir(h3, { type: 'lancer' }), /2 joueurs, ou au moins 4/);
});
