// Serveur : envoie les pages et relie les téléphones entre eux.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Salon, nouveauCode } from './salon.js';
import { Refus } from '../public/js/jeux/commun.js';
import { creerDeezer } from './deezer.js';
import { creerCommentaires } from './commentaires.js';
import { creerAdmin } from './admin.js';
import { creerStats } from './stats.js';

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
};
const OUBLI = 2 * 3600_000; // un salon vide est supprimé après 2 h
const MAX_SALONS = 2000;
const MAX_POIDS = 150_000_000; // toutes les photos en cours, en mémoire

export function demarrer(port = 3000, { deezer = creerDeezer(), commentaires = creerCommentaires(), admin = creerAdmin(), stats = creerStats() } = {}) {
  const salons = new Map();
  const liens = new Map(); // ws → { salon, joueur }

  const serveur = http.createServer(async (req, res) => {
    try {
      let chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (chemin === '/sante') return res.end('ok');
      if (chemin.startsWith('/api/')) return await api(req, res, chemin);
      if (chemin === '/admin') chemin = '/admin.html';
      if (chemin === '/' || chemin === '/commentaires' || /^\/[a-z]{4}$/i.test(chemin)) chemin = '/index.html'; // monsite/ABCD ouvre le salon ABCD
      const fichier = path.join(RACINE, chemin);
      const type = TYPES[path.extname(fichier)];
      if (!fichier.startsWith(RACINE + path.sep) || !type) throw new Error('introuvable');
      const contenu = await readFile(fichier);
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': type === 'font/woff2' ? 'max-age=31536000' : 'no-cache', 'X-Content-Type-Options': 'nosniff', ...(chemin === '/admin.html' && { 'X-Robots-Tag': 'noindex', 'X-Frame-Options': 'DENY' }) });
      res.end(contenu);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Page introuvable');
    }
  });

  const demandes = new Map(); // adresse → nombre de demandes dans la minute
  async function api(req, res, chemin) {
    const json = (code, v) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(v)); };
    const qui = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress).split(',')[0].trim();
    if (chemin === '/api/photo' && req.method === 'GET') return montrerPhoto(res, new URL(req.url, 'http://x').searchParams);
    demandes.set(qui, (demandes.get(qui) ?? 0) + 1);
    if (demandes.get(qui) > 90) return json(429, { erreur: 'Trop de demandes. Attends une minute.' });
    const params = new URL(req.url, 'http://x').searchParams;
    try {
      if (chemin === '/api/stat' && req.method === 'POST') { try { stats.local(JSON.parse(await corps(req)), qui); } catch { /* signal abîmé : on l'oublie */ } res.writeHead(204); return res.end(); }
      if (chemin === '/api/admin/connexion' && req.method === 'POST') {
        let m;
        try { m = JSON.parse(await corps(req)); } catch (e) { if (e instanceof Refus) throw e; throw new Refus('Demande illisible.'); }
        const jeton = await admin.connecter(m, qui), sur = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
        res.setHeader('Set-Cookie', `admin=${jeton}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${admin.duree / 1000}${sur}`);
        return json(200, {});
      }
      if (chemin.startsWith('/api/admin/')) {
        const jeton = admin.session(req.headers.cookie);
        if (!jeton) return json(401, { erreur: 'Connecte-toi.' });
        if (chemin === '/api/admin/etat') return json(200, stats.etat(salons));
        if (chemin === '/api/admin/sortie' && req.method === 'POST') { admin.sortir(jeton); res.setHeader('Set-Cookie', 'admin=; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=0'); return json(200, {}); }
      }
      if (chemin === '/api/playlists') return json(200, await deezer.chercher(params.get('q')));
      if (chemin === '/api/playlist') return json(200, await deezer.charger(params.get('lien') ?? ''));
      if (chemin === '/api/liste' && req.method === 'POST') return json(200, await deezer.depuisListe(await corps(req)));
      if (chemin === '/api/commentaire' && req.method === 'POST') {
        let m;
        try { m = JSON.parse(await corps(req)); } catch (e) { if (e instanceof Refus) throw e; throw new Refus('Commentaire illisible.'); }
        return json(200, await commentaires.envoyer(m, qui));
      }
      if (chemin === '/api/photo' && req.method === 'POST') {
        const salon = salons.get(params.get('salon')), joueur = salon?.joueurs.find((j) => j.jeton === req.headers['x-jeton']);
        if (!joueur) throw new Refus('Tu n’es plus dans ce salon.');
        if (poidsPhotos() > MAX_POIDS) throw new Refus('Le serveur est plein de photos. Coche sans photo pour l’instant.');
        const octets = await lire(req, 400_000);
        if (octets.length < 100 || octets[0] !== 0xff || octets[1] !== 0xd8 || octets[2] !== 0xff) throw new Refus('Ce n’est pas une photo.');
        salon.ajouterPhoto(joueur, Number(params.get('i')), octets);
        diffuser(salon);
        return json(200, {});
      }
      if (chemin === '/api/extrait') {
        // En ligne, on demande « le morceau en cours du salon » : l'adresse ne trahit pas la réponse.
        const partie = salons.get(params.get('salon'))?.partie;
        const id = params.has('salon') ? (partie?.jeu === 'blind' && partie.phase !== 'fin' && String(partie.numero) === params.get('n') ? partie.pistes[partie.numero - 1].id : null) : params.get('id');
        res.writeHead(302, { Location: await deezer.extrait(id), 'Cache-Control': 'no-store' });
        return res.end();
      }
      return json(404, { erreur: 'Adresse inconnue.' });
    } catch (e) {
      if (!(e instanceof Refus)) console.error(e);
      return json(e instanceof Refus ? 400 : 500, { erreur: e instanceof Refus ? e.message : 'Le serveur a trébuché. Réessaie.' });
    }
  }

  const poidsPhotos = () => { let n = 0; for (const s of salons.values()) for (const o of s.photos.values()) n += o.length; return n; };
  function montrerPhoto(res, params) {
    const octets = salons.get(params.get('salon'))?.photos.get(params.get('id'));
    if (!octets) { res.writeHead(404, { 'Cache-Control': 'no-store' }); return res.end(); }
    res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex', 'Cross-Origin-Resource-Policy': 'same-origin' });
    return res.end(octets);
  }

  const wss = new WebSocketServer({ server: serveur, path: '/ws', maxPayload: 160 * 1024 });
  const envoyer = (ws, obj) => { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj)); };
  const diffuser = (salon) => {
    const sceau = salon.copieKiller();
    for (const [ws, l] of liens) {
      if (l.salon !== salon) continue;
      envoyer(ws, salon.vue(l.joueur));
      if (sceau && l.sceau !== sceau) { l.sceau = sceau; envoyer(ws, { t: 'copie', sceau }); } // seulement quand le killer a bougé
    }
  };
  const detacher = (ws) => {
    const l = liens.get(ws);
    if (!l) return;
    liens.delete(ws);
    if ([...liens.values()].some((x) => x.joueur === l.joueur)) return; // ouvert aussi dans un autre onglet
    l.salon.deconnecter(l.joueur);
    diffuser(l.salon);
  };

  async function choisirPlaylist(ws, { salon, joueur }, m) {
    if (joueur.id !== salon.hote) throw new Refus('Seul l’hôte choisit la playlist.');
    const occupe = () => salon.partie && salon.partie.phase !== 'fin'; // entre deux parties, on peut changer de playlist
    if (occupe()) throw new Refus('La partie est déjà lancée.');
    const p = m.liste ? await deezer.depuisListe(m.liste) : await deezer.charger(m.lien ?? '');
    if (occupe() || !salons.has(salon.code)) return;
    salon.poserPlaylist(p);
    diffuser(salon);
  }

  function recevoir(ws, m) {
    if (m.t === 'ping') return envoyer(ws, { t: 'pong' });
    if (m.t === 'creer' || m.t === 'entrer') {
      detacher(ws);
      let salon;
      if (m.t === 'creer') {
        if (salons.size >= MAX_SALONS) throw new Refus('Trop de salons ouverts en ce moment. Réessaie plus tard.');
        salon = new Salon(nouveauCode(salons));
        stats.noter('salon');
      } else {
        const code = String(m.code ?? '').toUpperCase();
        salon = salons.get(code);
        if (!salon && m.copie && /^[A-Z]{4}$/.test(code) && salons.size < MAX_SALONS) salon = Salon.restaurer(code, m.copie);
        if (!salon) return envoyer(ws, { t: 'introuvable', message: 'Aucun salon avec ce code. Vérifie les 4 lettres.' });
      }
      if (m.reprise && !salon.joueurs.some((j) => j.jeton === m.jeton || (!j.jeton && j.nom === m.nom))) {
        return envoyer(ws, { t: 'introuvable', message: 'Tu n’es plus dans ce salon.' });
      }
      salon.noter = stats.noter;
      const joueur = salon.entrer(m.nom, m.jeton);
      salons.set(salon.code, salon);
      liens.set(ws, { salon, joueur });
      envoyer(ws, { t: 'bienvenue', code: salon.code, jeton: joueur.jeton, nom: joueur.nom });
      envoyer(ws, { t: 'discussion', messages: salon.messages });
      return diffuser(salon);
    }
    const l = liens.get(ws);
    if (!l) return envoyer(ws, { t: 'introuvable', message: 'Tu n’es plus dans ce salon.' });
    if (m.t === 'avance') return l.salon.avancer(l.joueur, m); // part avec le prochain battement
    if (m.t === 'chat') { const message = l.salon.ecrire(l.joueur, m.texte); for (const [w, x] of liens) if (x.salon === l.salon) envoyer(w, { t: 'chat', m: message }); return; }
    if (m.t === 'playlist') return choisirPlaylist(ws, l, m);
    if (m.t === 'trajet') l.salon.parier(l.joueur, m.a);
    else if (m.t === 'killer') l.salon.tuer(l.joueur, m.a);
    else if (m.t === 'jeu') l.salon.jouer(l.joueur, m.a);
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
    ws.on('message', async (data) => {
      ws.vivant = true;
      const t = Date.now();
      credit = Math.min(40, credit + (t - recharge) / 100); // 10 messages par seconde en continu
      recharge = t;
      if (--credit < 0) return envoyer(ws, { t: 'erreur', message: 'Doucement, trop de messages d’un coup.' });
      try {
        const m = JSON.parse(data);
        if (m && typeof m === 'object') await recevoir(ws, m);
      } catch (e) {
        if (e instanceof Refus) envoyer(ws, { t: 'erreur', message: e.message });
        else if (!(e instanceof SyntaxError)) { console.error(e); envoyer(ws, { t: 'erreur', message: 'Le serveur a trébuché. Réessaie.' }); }
      }
    });
  });

  const minuteurs = [
    setInterval(() => {
      for (const salon of salons.values()) {
        try { if (salon.tic()) diffuser(salon); const a = salon.nouvellesAvances(); if (a) for (const [ws, l] of liens) if (l.salon === salon) envoyer(ws, a); } catch (e) { console.error(e); }
      }
    }, 250),
    setInterval(() => demandes.clear(), 60_000),
    setInterval(() => {
      for (const ws of wss.clients) {
        if (!ws.vivant) { ws.terminate(); continue; }
        ws.vivant = false;
        ws.ping();
      }
      for (const s of salons.values()) {
        if (!s.joueurs.some((j) => j.connecte) && Date.now() - s.activite > ((s.trajet && !s.trajet.fini) || (s.killer && !s.killer.fini) ? 12 * 3600_000 : OUBLI)) salons.delete(s.code);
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

async function lire(req, max) {
  const bouts = [];
  let poids = 0;
  for await (const bout of req) {
    poids += bout.length;
    if (poids > 5_000_000) break; // envoi abusif : on coupe la connexion
    if (poids <= max) bouts.push(bout);
  }
  if (poids > max) throw new Refus('C’est trop lourd.');
  return Buffer.concat(bouts);
}
const corps = async (req) => (await lire(req, 20_000)).toString('utf8');

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { port } = await demarrer(Number(process.env.PORT) || 3000);
  console.log(`Le bus est parti : http://localhost:${port}`);
  for (const r of Object.values(networkInterfaces()).flat()) {
    if (r.family === 'IPv4' && !r.internal) console.log(`Sur le même wifi ou partage de connexion : http://${r.address}:${port}`);
  }
}
