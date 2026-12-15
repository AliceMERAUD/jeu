import test from 'node:test';
import assert from 'node:assert/strict';
import { agirKiller, creerKiller, partirKiller, reprendreKiller, ticKiller, vueKiller, DELAI_REPONSE } from '../public/js/jeux/killer.js';
import { Salon } from '../serveur/salon.js';
import { ouvrir, sceller } from '../serveur/sceau.js';

const gens = (n) => Array.from({ length: n }, (_, i) => ({ id: 'j' + (i + 1), nom: 'Nom' + (i + 1) }));
const ctx = (n, plus = {}) => ({ maintenant: 1000, hote: true, joueurs: gens(n), ...plus });
/** Survivant : les contrats forment toujours une seule ronde qui passe par tous les vivants. */
function ronde(k) {
  let p = k.vivants[0]; const vus = new Set();
  while (!vus.has(p)) { vus.add(p); assert.ok(k.vivants.includes(k.contrats[p].cible)); p = k.contrats[p].cible; }
  assert.equal(vus.size, k.vivants.length); assert.equal(Object.keys(k.contrats).length, k.vivants.length);
}

test('killer : une ronde, le dernier survivant gagne, avec arrivées et départs au hasard', () => {
  for (let t = 0; t < 400; t++) {
    const n = 3 + (t % 8), c = ctx(16), k = creerKiller({}, ctx(n)); let suivant = n + 1; ronde(k);
    for (let tour = 0; !k.fini; tour++) {
      assert.ok(tour < 200); const p = k.vivants[Math.floor(Math.random() * k.vivants.length)], r = Math.random(), avant = k.vivants.length;
      if (r < 0.1 && suivant <= 16) { agirKiller(k, 'j' + suivant++, { type: 'entrer' }, c); assert.equal(k.vivants.length, avant + 1); }
      else if (r < 0.18) partirKiller(k, p, c);
      else if (r < 0.3) { agirKiller(k, p, { type: 'reussir' }, c); const { cible, mission } = k.contrats[p]; agirKiller(k, cible, { type: 'repondre', par: p, vrai: false }, c); assert.equal(k.contrats[p].cible, cible, 'même cible'); assert.notEqual(k.contrats[p].mission, mission, 'autre mission'); }
      else { const { cible } = k.contrats[p], sienne = k.contrats[cible].cible; agirKiller(k, p, { type: 'reussir' }, c); assert.ok(k.vivants.includes(cible), 'il faut que la cible confirme'); agirKiller(k, cible, { type: 'repondre', par: p, vrai: true }, c); assert.ok(!k.vivants.includes(cible)); if (!k.fini) assert.equal(k.contrats[p].cible, sienne, 'il récupère la cible de sa victime'); }
      if (!k.fini) ronde(k);
    }
    assert.equal(k.vivants.length, 1); assert.deepEqual(vueKiller(k, null).gagnants, k.vivants);
  }
});

test('killer : revanche, personne n’est éliminé', () => {
  for (let t = 0; t < 100; t++) {
    const n = 3 + (t % 6), c = ctx(16), k = creerKiller({ mode: 'revanche' }, ctx(n)); let coups = 0;
    for (let i = 0; i < 60; i++) {
      const p = k.vivants[i % k.vivants.length], { cible } = k.contrats[p]; agirKiller(k, p, { type: 'reussir' }, c); agirKiller(k, cible, { type: 'repondre', par: p, vrai: true }, c); coups++;
      assert.notEqual(k.contrats[p].cible, p); if (k.vivants.length > 2) assert.notEqual(k.contrats[p].cible, cible, 'pas deux fois de suite la même'); assert.ok(k.vivants.includes(cible));
      if (i === 20) agirKiller(k, 'j16', { type: 'entrer' }, c); if (i === 40) { partirKiller(k, 'j16', c); for (const q of k.vivants) assert.ok(k.vivants.includes(k.contrats[q].cible)); }
    }
    assert.equal(Object.values(k.coups).reduce((a, b) => a + b), coups); agirKiller(k, 'j1', { type: 'terminer' }, c); const v = vueKiller(k, 'j1'), max = Math.max(...Object.values(k.coups)); assert.ok(v.gagnants.length && v.gagnants.every((g) => k.coups[g] === max)); assert.equal(v.journal.length, coups);
  }
});

test('killer : personne ne voit le contrat des autres', () => {
  const k = creerKiller({}, ctx(6)), [p] = k.vivants, { cible } = k.contrats[p];
  for (const q of [...k.vivants, 'inconnu', null]) {
    const v = vueKiller(k, q), t = JSON.stringify(v); if (k.contrats[q]) { assert.equal(v.contrat.cible, k.contrats[q].cible); assert.ok(v.contrat.mission.includes('Nom') && !v.contrat.mission.includes('{X}')); } else assert.ok(!v.contrat);
    for (const [a, c] of Object.entries(k.contrats)) if (a !== q) assert.ok(!t.includes(c.mission.split('{X}')[0]) || k.contrats[q]?.mission.startsWith(c.mission.split('{X}')[0]), 'mission d’un autre visible');
    assert.ok(!('gagnants' in v) && !('coups' in v));
  }
  agirKiller(k, p, { type: 'reussir' }, ctx(6)); for (const q of k.vivants) assert.equal(!!vueKiller(k, q).accusation, q === cible, 'seule la cible est prévenue');
  agirKiller(k, cible, { type: 'repondre', par: p, vrai: true }, ctx(6)); const autre = vueKiller(k, k.vivants.find((q) => q !== p)); assert.deepEqual(Object.keys(autre.journal[0]).sort(), ['quand', 'qui'], 'on ne dit pas qui a frappé');
  agirKiller(k, p, { type: 'terminer' }, ctx(6)); assert.equal(vueKiller(k, 'inconnu').journal[0].par, p, 'tout est révélé à la fin');
});

test('killer : délais, jokers, refus et réglages', () => {
  const c = ctx(4), k = creerKiller({ perso: ['Fais dire « Xylophone » à X', 'Vole le goûter'] , paquets: ['bus'] }, c), p = k.vivants[0], { cible } = k.contrats[p];
  for (let i = 0; i < 2; i++) { const { mission } = k.contrats[p]; agirKiller(k, p, { type: 'changer' }, c); assert.notEqual(k.contrats[p].mission, mission); assert.equal(k.contrats[p].cible, cible); } assert.throws(() => agirKiller(k, p, { type: 'changer' }, c), /deux fois/);
  agirKiller(k, p, { type: 'reussir' }, c); agirKiller(k, p, { type: 'reussir' }, c); assert.equal(k.demandes.length, 1); assert.throws(() => agirKiller(k, p, { type: 'changer' }, c)); agirKiller(k, p, { type: 'annuler' }, c); assert.equal(k.demandes.length, 0);
  agirKiller(k, p, { type: 'repondre', par: p, vrai: true }, c); assert.equal(k.vivants.length, 4, 'on ne répond pas à la place d’un autre'); agirKiller(k, p, { type: 'reussir' }, c); agirKiller(k, k.vivants.find((q) => q !== p && q !== cible), { type: 'repondre', par: p, vrai: true }, c); assert.equal(k.vivants.length, 4);
  assert.equal(ticKiller(k, ctx(4, { maintenant: 1000 + DELAI_REPONSE - 1 })), false); assert.equal(ticKiller(k, ctx(4, { maintenant: 1000 + DELAI_REPONSE })), true); assert.ok(!k.vivants.includes(cible)); assert.throws(() => agirKiller(k, cible, { type: 'entrer' }, c), /hors jeu/);
  assert.throws(() => agirKiller(k, p, { type: 'terminer' }, ctx(4, { hote: false })), /hôte/); assert.throws(() => creerKiller({}, ctx(2)), /3 joueurs/); const k2 = creerKiller({ perso: ['Fais dire « Xylophone » à X'] }, ctx(3)); k2.contrats.j1.mission = 'Fais dire « Xylophone » à {X}'; assert.match(vueKiller(k2, 'j1').contrat.mission, /^Fais dire « Xylophone » à Nom\d$/);
  const l = creerKiller({}, ctx(3)), q = l.vivants[0], v = l.contrats[q].cible; agirKiller(l, q, { type: 'reussir' }, ctx(3, { local: true })); assert.ok(!l.vivants.includes(v), 'sur un seul téléphone, validé tout de suite');
});

test('killer : en fond pendant les autres jeux, et il survit à un arrêt du serveur', () => {
  let t = 0; const s = new Salon('ABCD', () => t), [a, b, c, d] = ['Ana', 'Bob', 'Cléo', 'Dan'].map((n) => s.entrer(n));
  assert.throws(() => s.tuer(b, { type: 'demarrer' }), /hôte/); assert.equal(s.copieKiller(), null); s.tuer(a, { type: 'demarrer', reglages: {} }); const copie = s.copieKiller(); assert.equal(s.copieKiller(), copie, 'pas rescellé si rien ne bouge');
  const avant = s.vue(b).killer.contrat; s.agir(a, { type: 'choisir', jeu: 'qui' }); s.agir(a, { type: 'lancer' }); assert.deepEqual(s.vue(b).killer.contrat, avant); s.tuer(b, { type: 'reussir' }); const victime = [a, b, c, d].find((j) => j.id === avant.cible); assert.ok(s.vue(victime).killer.accusation); assert.equal(s.vue(victime).partie.jeu, 'qui');
  for (const m of Object.values(s.killer.contrats)) assert.ok(!copie.includes(m.mission)); assert.ok(!Buffer.from(copie, 'base64').toString('latin1').includes('contrats'), 'copie illisible');
  t = 3600_000; const joueurs = s.vue(a).salon.joueurs, neuf = Salon.restaurer('ABCD', { hote: a.id, joueurs, trajet: null, sceau: s.copieKiller() }, () => t); assert.deepEqual(neuf.killer.contrats, s.killer.contrats); const ana = neuf.entrer('Ana'); assert.deepEqual(neuf.vue(ana).killer.contrat, s.vue(a).killer.contrat);
  assert.equal(neuf.tic() && !neuf.killer.vivants.includes(victime.id), false, 'on laisse le temps de répondre après le réveil');
  const ouvert = ouvrir(copie); assert.equal(ouvert.code, 'ABCD'); const abime = Buffer.from(copie, 'base64'); abime[40] ^= 1; assert.equal(ouvrir(abime.toString('base64')), null); assert.equal(ouvrir('n’importe quoi'), null);
  assert.equal(Salon.restaurer('WXYZ', { hote: a.id, joueurs, sceau: copie }, () => t), null, 'une copie ne marche que pour son salon'); assert.equal(Salon.restaurer('ABCD', { joueurs, sceau: 'x' }, () => t), null);
  const trois = reprendreKiller(ouvrir(sceller(s.killer)), joueurs.map((j) => j.id).filter((id) => id !== victime.id), ctx(4)); assert.equal(trois.vivants.length, 3); ronde(trois);
  s.agir(victime, { type: 'quitter' }); assert.ok(!s.killer.vivants.includes(victime.id)); ronde(s.killer);
});
