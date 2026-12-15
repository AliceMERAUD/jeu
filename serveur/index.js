// Serveur : envoie les pages et relie les téléphones entre eux.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Salon, nouveauCode } from './salon.js';
import { Refus } from '../public/js/jeux/commun.js';

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
};
const OUBLI = 2 * 3600_000; // un salon vide est supprimé après 2 h
const MAX_SALONS = 2000;

export function demarrer(port = 3000) {
  const salons = new Map();
  const liens = new Map(); // ws → { salon, joueur }

  const serveur = http.createServer(async (req, res) => {
    try {
      let chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (chemin === '/sante') return res.end('ok');
      if (chemin === '/' || /^\/[a-z]{4}$/i.test(chemin)) chemin = '/index.html'; // monsite/ABCD ouvre le salon ABCD
      const fichier = path.join(RACINE, chemin);
      const type = TYPES[path.extname(fichier)];
      if (!fichier.startsWith(RACINE + path.sep) || !type) throw new Error('introuvable');
      const contenu = await readFile(fichier);
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': type === 'font/woff2' ? 'max-age=31536000' : 'no-cache', 'X-Content-Type-Options': 'nosniff' });
      res.end(contenu);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Page introuvable');
    }
  });

  const wss = new WebSocketServer({ server: serveur, path: '/ws', maxPayload: 32 * 1024 });
  const envoyer = (ws, obj) => { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj)); };
  const diffuser = (salon) => {
    for (const [ws, l] of liens) if (l.salon === salon) envoyer(ws, salon.vue(l.joueur));
  };
  const detacher = (ws) => {
    const l = liens.get(ws);
    if (!l) return;
    liens.delete(ws);
    if ([...liens.values()].some((x) => x.joueur === l.joueur)) return; // ouvert aussi dans un autre onglet
    l.salon.deconnecter(l.joueur);
    diffuser(l.salon);
  };

  function recevoir(ws, m) {
    if (m.t === 'ping') return envoyer(ws, { t: 'pong' });
    if (m.t === 'creer' || m.t === 'entrer') {
      detacher(ws);
      let salon;
      if (m.t === 'creer') {
        if (salons.size >= MAX_SALONS) throw new Refus('Trop de salons ouverts en ce moment. Réessaie plus tard.');
        salon = new Salon(nouveauCode(salons));
      } else {
        salon = salons.get(String(m.code ?? '').toUpperCase());
        if (!salon) return envoyer(ws, { t: 'introuvable', message: 'Aucun salon avec ce code. Vérifie les 4 lettres.' });
      }
      if (m.reprise && !salon.joueurs.some((j) => j.jeton === m.jeton)) {
        return envoyer(ws, { t: 'introuvable', message: 'Tu n’es plus dans ce salon.' });
      }
      const joueur = salon.entrer(m.nom, m.jeton);
      salons.set(salon.code, salon);
      liens.set(ws, { salon, joueur });
      envoyer(ws, { t: 'bienvenue', code: salon.code, jeton: joueur.jeton, nom: joueur.nom });
      return diffuser(salon);
    }
    const l = liens.get(ws);
    if (!l) return envoyer(ws, { t: 'introuvable', message: 'Tu n’es plus dans ce salon.' });
    if (m.t === 'jeu') l.salon.jouer(l.joueur, m.a);
    else if (m.t === 'salon') l.salon.agir(l.joueur, m.a);
    for (const [w, x] of liens) { // ceux qui sont partis ou ont été exclus
      if (x.salon === l.salon && !x.salon.joueurs.includes(x.joueur)) {
        liens.delete(w);
        envoyer(w, { t: 'parti', message: x === l ? null : 'L’hôte t’a retiré du salon.' });
      }
    }
    if (!l.salon.joueurs.length) salons.delete(l.salon.code);
    diffuser(l.salon);
  }

  wss.on('connection', (ws) => {
    let credit = 40, recharge = Date.now();
    ws.vivant = true;
    ws.on('pong', () => { ws.vivant = true; });
    ws.on('error', () => {});
    ws.on('close', () => detacher(ws));
    ws.on('message', (data) => {
      ws.vivant = true;
      const t = Date.now();
      credit = Math.min(40, credit + (t - recharge) / 100); // 10 messages par seconde en continu
      recharge = t;
      if (--credit < 0) return envoyer(ws, { t: 'erreur', message: 'Doucement, trop de messages d’un coup.' });
      try {
        const m = JSON.parse(data);
        if (m && typeof m === 'object') recevoir(ws, m);
      } catch (e) {
        if (e instanceof Refus) envoyer(ws, { t: 'erreur', message: e.message });
        else if (!(e instanceof SyntaxError)) { console.error(e); envoyer(ws, { t: 'erreur', message: 'Le serveur a trébuché. Réessaie.' }); }
      }
    });
  });

  const minuteurs = [
    setInterval(() => {
      for (const salon of salons.values()) {
        try { if (salon.tic()) diffuser(salon); } catch (e) { console.error(e); }
      }
    }, 250),
    setInterval(() => {
      for (const ws of wss.clients) {
        if (!ws.vivant) { ws.terminate(); continue; }
        ws.vivant = false;
        ws.ping();
      }
      for (const s of salons.values()) {
        if (!s.joueurs.some((j) => j.connecte) && Date.now() - s.activite > OUBLI) salons.delete(s.code);
      }
    }, 20_000),
  ];

  return new Promise((ok) => {
    serveur.listen(port, () => ok({
      port: serveur.address().port,
      salons,
      fermer: () => { minuteurs.forEach(clearInterval); wss.clients.forEach((c) => c.terminate()); serveur.close(); },
    }));
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { port } = await demarrer(Number(process.env.PORT) || 3000);
  console.log(`Le bus est parti : http://localhost:${port}`);
  for (const r of Object.values(networkInterfaces()).flat()) {
    if (r.family === 'IPv4' && !r.internal) console.log(`Sur le même wifi ou partage de connexion : http://${r.address}:${port}`);
  }
}
