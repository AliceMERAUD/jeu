// Connexion au serveur, avec reprise automatique quand le réseau revient.
import { useEffect, useState } from '/vendor/preact-htm.js';

const CLE = 'fdb.salon', COPIE = 'fdb.copie', LU = 'fdb.lu', COUPE = 'fdb.chat-coupe';
export const memoire = {
  lire(cle, defaut = null) { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; } },
  ecrire(cle, v) { try { if (v == null) localStorage.removeItem(cle); else localStorage.setItem(cle, JSON.stringify(v)); } catch { /* navigation privée */ } },
};

const abonnes = new Set(), spectateurs = new Set(), bavards = new Set(); // bavards : ce qui affiche le chat, pour ne pas redessiner le jeu à chaque message.
// spectateurs : ceux qui suivent l'avancée des autres
let ws = null, essais = 0, rappel = null, battement = null, enAttente = null, dernierSigne = 0;

export const liaison = {
  statut: 'libre', // libre | connexion | ok | coupe
  salon: null, partie: null, trajet: null, killer: null, bingo: null, sceau: null, decalage: 0, avis: null, avances: null, // avances : { manche, j: { joueur: [chiffre] } }

  chat: { messages: [], lu: 0, ouvert: false, coupe: memoire.lire(COUPE, false) },

  session: () => memoire.lire(CLE),
  creer(nom, robots = false) { ouvrir({ t: 'creer', nom, ...(robots && { robots: true }) }); },
  rejoindre(code, nom) {
    const s = memoire.lire(CLE);
    ouvrir({ t: 'entrer', code, nom, jeton: s?.code === code ? s.jeton : undefined });
  },
  reprendre() {
    const s = memoire.lire(CLE);
    if (s) ouvrir({ t: 'entrer', code: s.code, nom: s.nom, jeton: s.jeton, reprise: true });
  },
  jeu(type, a = {}) { envoyer({ t: 'jeu', a: { ...a, type } }); },
  agir(type, a = {}) { envoyer({ t: 'salon', a: { ...a, type } }); },
  parier(type, a = {}) { envoyer({ t: 'trajet', a: { ...a, type } }); },
  tuer(type, a = {}) { envoyer({ t: 'killer', a: { ...a, type } }); },
  cocher(type, a = {}) { envoyer({ t: 'bingo', a: { ...a, type } }); },
  playlist(m) { envoyer({ ...m, t: 'playlist' }); },
  avancer(manche, n) { envoyer({ t: 'avance', manche, n }, true); },
  ecrire(texte) { return envoyer({ t: 'chat', texte }); },
  ouvrirChat(ouvert) { liaison.chat.ouvert = ouvert; toutLu(); bavarder(); },
  couperChat(coupe) { Object.assign(liaison.chat, { coupe, ouvert: false }); memoire.ecrire(COUPE, coupe || null); toutLu(); bavarder(); prevenir(); },
  quitter() {
    envoyer({ t: 'salon', a: { type: 'quitter' } }, true);
    fermer();
  },
  avertir(message) { liaison.avis = { message, n: (liaison.avis?.n ?? 0) + 1 }; prevenir(); },
};

const prevenir = () => abonnes.forEach((f) => f());
const bavarder = () => bavards.forEach((f) => f());
function toutLu() { const c = liaison.chat; c.lu = c.messages.at(-1)?.n ?? c.lu; memoire.ecrire(LU, { code: memoire.lire(CLE)?.code, n: c.lu }); }

/** Le serveur gratuit oublie tout quand il s'endort : chaque téléphone garde une copie du classement, des paris, du killer et du bingo (illisibles) pour relancer le salon. */
function garderCopie() {
  const { salon, trajet, sceau } = liaison, paris = trajet && !trajet.fini ? trajet : null, palmares = salon?.palmares?.parties ? salon.palmares : null;
  memoire.ecrire(COPIE, salon && (paris || sceau || palmares) ? { code: salon.code, hote: salon.hote, joueurs: salon.joueurs.map(({ id, nom, equipe }) => ({ id, nom, equipe })), trajet: paris, sceau, palmares } : null);
}

function envoyer(m, muet) {
  if (ws?.readyState === WebSocket.OPEN) { ws.send(JSON.stringify(m)); return true; }
  if (!muet) liaison.avertir('Pas de réseau pour l’instant. Réessaie dès que c’est reconnecté.');
  return false;
}

function fermer(message) {
  memoire.ecrire(CLE, null);
  enAttente = null;
  clearTimeout(rappel); clearInterval(battement);
  const ancien = ws; ws = null; ancien?.close();
  Object.assign(liaison.chat, { messages: [], lu: 0, ouvert: false });
  Object.assign(liaison, { statut: 'libre', salon: null, partie: null, trajet: null, killer: null, bingo: null, sceau: null });
  if (message) liaison.avertir(message); else prevenir();
}

function ouvrir(bonjour) {
  clearTimeout(rappel); clearInterval(battement);
  const ancien = ws; ws = null; ancien?.close();
  enAttente = bonjour;
  liaison.statut = liaison.salon ? 'coupe' : 'connexion';
  prevenir();
  const c = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws = c;
  c.onopen = () => {
    dernierSigne = Date.now();
    c.send(JSON.stringify(enAttente));
    battement = setInterval(() => {
      if (Date.now() - dernierSigne > 25_000) return c.close();
      if (c.readyState === WebSocket.OPEN) c.send('{"t":"ping"}');
    }, 8000);
  };
  c.onmessage = (e) => {
    if (c !== ws) return;
    dernierSigne = Date.now();
    const m = JSON.parse(e.data);
    if (m.t === 'bienvenue') {
      essais = 0;
      memoire.ecrire(CLE, { code: m.code, jeton: m.jeton, nom: m.nom });
      memoire.ecrire('fdb.nom', m.nom);
      enAttente = { t: 'entrer', code: m.code, nom: m.nom, jeton: m.jeton, reprise: true };
      liaison.statut = 'ok';
    } else if (m.t === 'etat') {
      liaison.decalage = m.maintenant - Date.now();
      liaison.salon = m.salon;
      liaison.partie = m.partie;
      liaison.trajet = m.trajet;
      liaison.killer = m.killer;
      liaison.bingo = m.bingo;
      if ((!m.killer || m.killer.fini) && (!m.bingo || m.bingo.fini)) liaison.sceau = null;
      if (m.partie?.phase !== 'jeu' || liaison.avances?.manche !== m.partie.manche) liaison.avances = null;
      garderCopie();
      prevenir();
    } else if (m.t === 'copie') {
      liaison.sceau = m.sceau;
      garderCopie();
    } else if (m.t === 'discussion') { // en entrant, ou au retour du réseau
      const lu = memoire.lire(LU), der = m.messages.at(-1)?.n ?? 0;
      Object.assign(liaison.chat, { messages: m.messages, lu: lu?.code === memoire.lire(CLE)?.code && lu.n <= der ? lu.n : 0 });
      if (liaison.chat.ouvert) toutLu();
      bavarder();
    } else if (m.t === 'chat') {
      const c = liaison.chat;
      c.messages = [...c.messages, m.m].slice(-80);
      if (c.ouvert) toutLu();
      bavarder();
    } else if (m.t === 'avances') {
      liaison.avances = m;
      spectateurs.forEach((f) => f());
    } else if (m.t === 'introuvable' && enAttente?.reprise && !enAttente.copie && memoire.lire(COPIE)?.code === enAttente.code) {
      enAttente = { ...enAttente, copie: memoire.lire(COPIE) };
      c.send(JSON.stringify(enAttente));
    } else if (m.t === 'introuvable' || m.t === 'parti') fermer(m.message);
    else if (m.t === 'erreur') {
      if (!liaison.salon) fermer(m.message); else liaison.avertir(m.message);
    }
  };
  c.onclose = () => {
    if (c !== ws || !enAttente) return;
    clearInterval(battement);
    essais++;
    if (!liaison.salon && essais > 12) { essais = 0; return fermer('Serveur injoignable. Vérifie ton réseau, ou joue avec un seul téléphone.'); }
    liaison.statut = liaison.salon ? 'coupe' : 'connexion';
    prevenir();
    rappel = setTimeout(() => enAttente && ouvrir(enAttente), Math.min(6000, 500 * 1.6 ** Math.min(essais, 6)));
  };
}

const reveiller = () => {
  if (enAttente && document.visibilityState === 'visible' && ws?.readyState !== WebSocket.OPEN && ws?.readyState !== WebSocket.CONNECTING) ouvrir(enAttente);
};
addEventListener('online', reveiller);
document.addEventListener('visibilitychange', reveiller);

function useAbonnement(liste) {
  const [, maj] = useState(0);
  useEffect(() => {
    const f = () => maj((n) => n + 1);
    liste.add(f);
    return () => liste.delete(f);
  }, []);
}
export function useChat() { useAbonnement(bavards); return liaison.chat; }
export function useLiaison() { useAbonnement(abonnes); return liaison; }
/** Avancée de chacun dans le mini-jeu de cette manche : { joueur: [chiffre] }. */
export function useAvances(manche) { useAbonnement(spectateurs); return liaison.avances?.manche === manche ? liaison.avances.j : {}; }
