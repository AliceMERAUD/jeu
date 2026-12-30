import test from 'node:test';
import assert from 'node:assert/strict';
import { Salon } from '../serveur/salon.js';
import { JEUX } from '../public/js/jeux/index.js';

/** Un salon /bot : une vraie personne (qui joue « comme un robot » pour le test) et 3 robots. */
function salon(jeu, reglages = {}) {
  let t = 1_000_000;
  const s = new Salon('BOTS', () => t);
  const ana = s.entrer('Ana');
  for (let i = 0; i < 3; i++) s.agir(ana, { type: 'robot' });
  s.agir(ana, { type: 'choisir', jeu }); if (Object.keys(reglages).length) s.agir(ana, { type: 'regler', reglages });
  return { s, ana, avancer: (ms) => { t += ms; } };
}

test('robots : 3 au plus, jamais hôte, dans n’importe quel salon', () => {
  const { s, ana } = salon('meuhte');
  assert.equal(s.joueurs.filter((j) => j.robot).length, 3); assert.throws(() => s.agir(ana, { type: 'robot' }), /3 robots/);
  assert.deepEqual(s.joueurs.map((j) => j.nom), ['Ana', 'Robot Bip', 'Robot Zou', 'Robot Clic']);
  assert.ok(s.vue(ana).salon.joueurs[1].robot);
  s.agir(ana, { type: 'choisir', jeu: 'bac' }); assert.throws(() => s.agir(ana, { type: 'lancer' }), /robots/);
  s.agir(ana, { type: 'exclure', id: s.joueurs[1].id }); assert.equal(s.joueurs.length, 3);
  s.retirer(ana.id); assert.equal(s.hote, null, 'un robot ne devient pas hôte');
  const autre = new Salon('ABCD'); const b = autre.entrer('Bob'); autre.agir(b, { type: 'robot' }); assert.equal(autre.joueurs.length, 2);
  assert.throws(() => autre.agir(autre.joueurs[1], { type: 'robot' }), /hôte/);
});

for (const [jeu, reglages] of [['meuhte', { but: 4 }], ['encheres', {}], ['dernier', {}], ['qui', { questions: 5 }], ['arrets', {}]]) {
  test(`robots : une partie entière de ${jeu}`, () => {
    const { s, ana, avancer } = salon(jeu, reglages);
    s.agir(ana, { type: 'lancer' });
    let n = 0;
    while (s.partie.phase !== 'fin' && n++ < 4000) {
      const a = JEUX[jeu].robot(s.partie, ana.id, Math.random, s.ctx(ana), (ana.memo ??= {})); // Ana joue comme un robot
      if (a) { try { s.jouer(ana, a); } catch { /* refusé */ } } else { const p = s.passage(); if (p && !s.pret.qui.includes(ana.id)) s.jouer(ana, { ...p.action }); }
      avancer(800); s.tic();
    }
    assert.equal(s.partie.phase, 'fin', `${jeu} : fini en ${n} tours`);
  });
}

test('robots : personne dans le salon, ils ne jouent pas', () => {
  const { s, ana, avancer } = salon('meuhte');
  s.agir(ana, { type: 'lancer' }); s.deconnecter(ana); avancer(60_000);
  const q = s.partie.question; for (let i = 0; i < 20; i++) { avancer(3000); s.tic(); }
  assert.equal(s.partie.question, q); assert.equal(Object.keys(s.partie.reponses).length, 0);
});
