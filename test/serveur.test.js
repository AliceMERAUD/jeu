import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { demarrer } from '../serveur/index.js';

const attendre = async (f, quoi) => {
  for (let i = 0; i < 400; i++) { const r = f(); if (r) return r; await new Promise((ok) => setTimeout(ok, 5)); }
  throw new Error('Trop long : ' + quoi);
};
function client(port, bonjour) {
  const ws = new WebSocket(`ws://localhost:${port}/ws`), c = { envoyer: (m) => ws.send(JSON.stringify(m)), erreurs: [], n: 0 };
  ws.on('open', () => c.envoyer(bonjour));
  ws.on('message', (d) => {
    const m = JSON.parse(d);
    if (m.t === 'etat') { c.etat = m; c.n++; } else if (m.t === 'erreur') c.erreurs.push(m.message); else Object.assign(c, m);
  });
  return c;
}

test('« Où est le bus ? » en ligne, de la création du salon à la victoire', async () => {
  const s = await demarrer(0);
  try {
    const a = client(s.port, { t: 'creer', nom: 'Ana' });
    await attendre(() => a.etat, 'création');
    const clients = [a, ...['Bob', 'Cléo'].map((nom) => client(s.port, { t: 'entrer', code: a.code, nom }))];
    await attendre(() => a.etat.salon.joueurs.length === 3, 'arrivées');
    for (const x of [{ type: 'choisir', jeu: 'bus' }, { type: 'regler', reglages: { depart: 0 } }, { type: 'lancer' }]) a.envoyer({ t: 'salon', a: x });
    await attendre(() => clients.every((c) => c.etat?.partie), 'lancement');
    // Chacun propose une case de son indice sans croix : à force d'éliminer, quelqu'un tombe dessus.
    for (let k = 0; k < 250 && a.etat.partie.phase !== 'fin'; k++) {
      const v = a.etat.partie, c = clients.find((x) => x.etat.salon.moi === v.actif);
      const barrees = new Set(v.marques.filter((m) => !m.oui).map((m) => m.case)), mien = c.etat.partie.indice.cases;
      const n = clients.map((x) => x.n);
      const jeu = v.phase === 'tour' ? { type: 'proposer', case: mien.find((i) => !barrees.has(i)) }
        : { type: 'croix', case: [...Array(108).keys()].find((i) => !barrees.has(i) && !mien.includes(i)) };
      // passe par le salon directement pour ne pas déclencher l'anti-spam
      const salon = s.salons.get(a.code);
      salon.jouer(salon.joueurs.find((j) => j.id === v.actif), jeu);
      a.envoyer({ t: 'salon', a: { type: 'hote', id: 'personne' } }); // provoque un envoi à tous
      await attendre(() => clients.every((x, i) => x.n > n[i]), 'coup ' + k);
      if (k % 30 === 29) await new Promise((ok) => setTimeout(ok, 2600));
    }
    assert.equal(a.etat.partie.phase, 'fin');
    for (const c of clients) { assert.ok(c.etat.partie.gagnant); assert.equal(c.etat.partie.indices.length, 3); assert.deepEqual(c.erreurs, []); }
  } finally { s.fermer(); }
});
