import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { Salon } from '../serveur/salon.js';
import { demarrer } from '../serveur/index.js';

test('chat : messages courts, anti-flood, fermeture par l’hôte', () => {
  let t = 1000; const s = new Salon('TEST', () => t), [a, b] = [s.entrer('Ana'), s.entrer('Bob')];
  assert.deepEqual(s.ecrire(b, '  salut \n toi '), { n: 1, de: b.id, nom: 'Bob', texte: 'salut toi', quand: 1000 });
  assert.equal(s.ecrire(a, 'x'.repeat(500)).texte.length, 200); assert.throws(() => s.ecrire(a, '   '), /Écris/);
  for (let i = 0; i < 4; i++) s.ecrire(b, 'm' + i);
  assert.throws(() => s.ecrire(b, 'encore'), /Doucement/); s.ecrire(a, 'moi je peux'); t += 5001; s.ecrire(b, 'ça repart');
  assert.throws(() => s.agir(b, { type: 'chat', ouvert: false }), /hôte/); s.agir(a, { type: 'chat', ouvert: false }); assert.equal(s.vue(b).salon.chat, false); assert.throws(() => s.ecrire(b, 'non'), /fermé/); s.agir(a, { type: 'chat', ouvert: true }); s.ecrire(b, 'oui');
  for (let i = 0; i < 200; i++) { t += 2000; s.ecrire(a, 'm' + i); } assert.equal(s.messages.length, 80); assert.equal(s.messages.at(-1).n, s.seqChat);
  assert.ok(!JSON.stringify(s.vue(a)).includes('m199'), 'les messages ne gonflent pas l’état de la partie');
});

test('chat : seul le salon reçoit, et un nouveau venu a l’historique', async () => {
  const srv = await demarrer(0), ouverts = [];
  const client = (bonjour) => new Promise((ok) => { const ws = new WebSocket(`ws://localhost:${srv.port}/ws`), c = { recus: [], etats: 0, dire: (m) => ws.send(JSON.stringify(m)) }; ouverts.push(ws); ws.on('open', () => c.dire(bonjour)); ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'bienvenue') c.code = m.code; if (m.t === 'discussion') c.histoire = m.messages; if (m.t === 'chat') c.recus.push(m.m.texte); if (m.t === 'etat') { c.etats++; ok(c); } }); });
  const pause = () => new Promise((ok) => setTimeout(ok, 60));
  try {
    const a = await client({ t: 'creer', nom: 'Ana' }), b = await client({ t: 'entrer', code: a.code, nom: 'Bob' }), z = await client({ t: 'creer', nom: 'Zoé' }); await pause(); const n = a.etats;
    b.dire({ t: 'chat', texte: 'coucou' }); await pause(); assert.deepEqual(a.recus, ['coucou']); assert.deepEqual(b.recus, ['coucou']); assert.deepEqual(z.recus, []); assert.equal(a.etats, n, 'le jeu n’est pas renvoyé à chaque message');
    const c = await client({ t: 'entrer', code: a.code, nom: 'Cléo' }); assert.deepEqual(c.histoire.map((m) => [m.nom, m.texte]), [['Bob', 'coucou']]); assert.deepEqual(z.histoire, []);
  } finally { ouverts.forEach((w) => w.close()); srv.fermer(); }
});
