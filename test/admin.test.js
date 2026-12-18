import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { demarrer } from '../serveur/index.js';

test('admin : la page et les chiffres, sans connexion', async () => {
  const s = await demarrer(0), u = `http://localhost:${s.port}`;
  try {
    const page = await fetch(u + '/admin');
    assert.equal(page.status, 200); assert.match(await page.text(), /Salons ouverts/); assert.equal(page.headers.get('x-robots-tag'), 'noindex');
    // un salon avec deux joueurs, un vote, une partie
    const ws = new WebSocket(`ws://localhost:${s.port}/ws`), recu = [];
    ws.on('message', (d) => recu.push(JSON.parse(d)));
    await new Promise((ok) => ws.on('open', ok));
    ws.send(JSON.stringify({ t: 'creer', nom: 'Ana' }));
    await new Promise((ok) => setTimeout(ok, 150));
    const code = recu.find((m) => m.t === 'bienvenue').code, ws2 = new WebSocket(`ws://localhost:${s.port}/ws`);
    await new Promise((ok) => ws2.on('open', ok));
    ws2.send(JSON.stringify({ t: 'entrer', code, nom: 'Bob' }));
    await new Promise((ok) => setTimeout(ok, 150));
    ws2.send(JSON.stringify({ t: 'salon', a: { type: 'voter', jeu: 'cinq' } }));
    ws.send(JSON.stringify({ t: 'salon', a: { type: 'choisir', jeu: 'cinq' } })); ws.send(JSON.stringify({ t: 'salon', a: { type: 'lancer' } }));
    await new Promise((ok) => setTimeout(ok, 200));
    await fetch(u + '/api/stat', { method: 'POST', body: JSON.stringify({ jeu: 'valise', n: 4 }) });
    await fetch(u + '/api/stat', { method: 'POST', body: JSON.stringify({ jeu: 'valise', n: 4 }) }); // trop tôt : ignorée
    await fetch(u + '/api/stat', { method: 'POST', body: '{"jeu":"__proto__","n":3}' });

    const e = await (await fetch(u + '/api/admin/etat')).json();
    const qui = e.jeux.find((j) => j.id === 'cinq'), valise = e.jeux.find((j) => j.id === 'valise');
    assert.deepEqual([qui.enLigne, qui.votes, qui.joueurs], [1, 1, 2]); assert.deepEqual([valise.local, valise.joueurs], [1, 4]);
    assert.equal(e.jeux[0].id === 'cinq' || e.jeux[0].id === 'valise', true);
    assert.equal(e.salonsCrees, 1); assert.equal(e.salons.length, 1);
    assert.deepEqual(e.salons[0].joueurs.map((j) => [j.nom, j.hote]), [['Ana', true], ['Bob', false]]);
    assert.deepEqual([e.salons[0].code, e.salons[0].jeu, e.salons[0].etat], [code, 'Retrouve ton trajet', 'En partie']);
    assert.ok(!JSON.stringify(e).includes('jeton'), 'pas de jeton de joueur dans la réponse');

    ws.close(); ws2.close();
  } finally { s.fermer(); }
});
