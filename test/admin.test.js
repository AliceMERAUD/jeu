import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import WebSocket from 'ws';
import { demarrer } from '../serveur/index.js';
import { creerAdmin } from '../serveur/admin.js';

const poster = (u, chemin, corps, cookie = '') => fetch(u + chemin, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(corps) });

test('admin : sans ADMIN_MOT_DE_PASSE, l’espace est fermé, et aucune empreinte n’est écrite dans le code', async () => {
  assert.ok(!/[0-9a-f]{40,}/.test(readFileSync('serveur/admin.js', 'utf8')));
  await assert.rejects(creerAdmin({ mdp: '' }).connecter({ nom: 'alice', mdp: '' }, 'x'), /pas activé/);
});

test('admin : la page, la connexion, les chiffres et la sortie', async () => {
  const s = await demarrer(0, { admin: creerAdmin({ nom: 'alice', mdp: 'mot de passe d’essai' }) }), u = `http://localhost:${s.port}`;
  try {
    const page = await fetch(u + '/admin');
    assert.equal(page.status, 200); assert.match(await page.text(), /Se connecter/); assert.equal(page.headers.get('x-robots-tag'), 'noindex');
    assert.equal((await fetch(u + '/api/admin/etat')).status, 401);
    assert.equal((await poster(u, '/api/admin/connexion', { nom: 'alice', mdp: 'faux' })).status, 400);
    assert.equal((await poster(u, '/api/admin/connexion', { nom: 'bob', mdp: 'mot de passe d’essai' })).status, 400);
    const r = await poster(u, '/api/admin/connexion', { nom: ' Alice ', mdp: 'mot de passe d’essai' }), cookie = r.headers.get('set-cookie');
    assert.equal(r.status, 200); assert.match(cookie, /^admin=[a-f0-9]{64}; Path=\/api\/admin; HttpOnly; SameSite=Strict/);
    const jeton = cookie.split(';')[0];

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

    const e = await (await fetch(u + '/api/admin/etat', { headers: { cookie: jeton } })).json();
    const qui = e.jeux.find((j) => j.id === 'cinq'), valise = e.jeux.find((j) => j.id === 'valise');
    assert.deepEqual([qui.enLigne, qui.votes, qui.joueurs], [1, 1, 2]); assert.deepEqual([valise.local, valise.joueurs], [1, 4]);
    assert.equal(e.jeux[0].id === 'cinq' || e.jeux[0].id === 'valise', true);
    assert.equal(e.salonsCrees, 1); assert.equal(e.salons.length, 1);
    assert.deepEqual(e.salons[0].joueurs.map((j) => [j.nom, j.hote]), [['Ana', true], ['Bob', false]]);
    assert.deepEqual([e.salons[0].code, e.salons[0].jeu, e.salons[0].etat], [code, 'Retrouve ton trajet', 'En partie']);
    assert.ok(!JSON.stringify(e).includes('jeton'), 'pas de jeton de joueur dans la réponse');

    assert.equal((await poster(u, '/api/admin/sortie', {}, jeton)).status, 200);
    assert.equal((await fetch(u + '/api/admin/etat', { headers: { cookie: jeton } })).status, 401);
    ws.close(); ws2.close();
  } finally { s.fermer(); }
});

test('admin : trop d’erreurs bloque l’adresse un quart d’heure, et un autre compte se règle sur Render', async () => {
  let t = 0; const a = creerAdmin({ nom: 'alice', mdp: 'mot de passe d’essai', horloge: () => t });
  for (let i = 0; i < 5; i++) await assert.rejects(a.connecter({ nom: 'alice', mdp: 'x' }, '1.2.3.4'), /incorrect/);
  await assert.rejects(a.connecter({ nom: 'alice', mdp: 'mot de passe d’essai' }, '1.2.3.4'), /Trop d’essais/);
  assert.match(await a.connecter({ nom: 'alice', mdp: 'mot de passe d’essai' }, '5.6.7.8'), /^[a-f0-9]{64}$/);
  t += 16 * 60_000; const j = await a.connecter({ nom: 'alice', mdp: 'mot de passe d’essai' }, '1.2.3.4');
  assert.equal(a.session(`x=1; admin=${j}`), j); t += 13 * 3600_000; assert.equal(a.session(`admin=${j}`), null, 'au bout de 12 h, on se reconnecte');
  const b = creerAdmin({ nom: 'Bea', mdp: 'autre chose' });
  await assert.rejects(b.connecter({ nom: 'alice', mdp: 'autre chose' }, 'x')); assert.ok(await b.connecter({ nom: 'bea', mdp: 'autre chose' }, 'x'));
});
