// L'espace admin (monsite/admin) : se connecter, puis voir les jeux qui plaisent et les salons ouverts.
// Le dépôt est public : ni le mot de passe ni son empreinte ne sont écrits ici. On le met sur Render,
// dans les variables d'environnement ADMIN_MOT_DE_PASSE (et ADMIN_NOM, « alice » sinon). Sans elle, l'espace reste fermé.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { Refus } from '../public/js/jeux/commun.js';

const SEL = randomBytes(16); // tiré au démarrage : le mot de passe n'est gardé qu'en empreinte, même en mémoire
const COUT = { N: 2 ** 15, r: 8, p: 1, maxmem: 96 * 1024 * 1024 };
const DUREE = 12 * 3600_000; // une connexion dure 12 h
const FENETRE = 15 * 60_000, ESSAIS = 5, ESSAIS_TOUS = 40; // erreurs permises par quart d'heure : par adresse, et en tout
const hacher = (mdp) => new Promise((ok, ko) => scrypt(String(mdp), SEL, 64, COUT, (e, h) => (e ? ko(e) : ok(h))));

export function creerAdmin({ nom = process.env.ADMIN_NOM || 'alice', mdp = process.env.ADMIN_MOT_DE_PASSE, horloge = Date.now } = {}) {
  const attendu = mdp ? hacher(mdp) : null;
  const sessions = new Map(), rates = new Map(); // jeton → fin ; adresse → heures des erreurs
  const recentes = (l) => l.filter((t) => horloge() - t < FENETRE);
  return {
    /** Vérifie le compte. Rend un jeton de session, ou refuse. */
    async connecter(m, qui) {
      if (!attendu) throw new Refus('L’espace admin n’est pas activé : il faut ajouter ADMIN_MOT_DE_PASSE sur Render.');
      const miennes = recentes(rates.get(qui) ?? []), toutes = recentes([...rates.values()].flat());
      if (miennes.length >= ESSAIS || toutes.length >= ESSAIS_TOUS) throw new Refus('Trop d’essais. Réessaie dans un quart d’heure.');
      const bonNom = String(m?.nom ?? '').trim().toLowerCase() === nom.toLowerCase();
      const bon = timingSafeEqual(await hacher(String(m?.mdp ?? '').slice(0, 200)), await attendu) && bonNom;
      if (!bon) { rates.set(qui, [...miennes, horloge()]); throw new Refus('Compte ou mot de passe incorrect.'); }
      rates.delete(qui);
      const jeton = randomBytes(32).toString('hex');
      for (const [j, fin] of sessions) if (fin < horloge()) sessions.delete(j);
      sessions.set(jeton, horloge() + DUREE);
      return jeton;
    },
    /** Le jeton du cookie, s'il est encore bon. */
    session(cookie) {
      const jeton = /(?:^|;\s*)admin=([a-f0-9]{64})(?:;|$)/.exec(cookie ?? '')?.[1];
      return jeton && sessions.get(jeton) > horloge() ? jeton : null;
    },
    sortir(jeton) { sessions.delete(jeton); },
    duree: DUREE,
  };
}
