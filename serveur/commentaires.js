// Les commentaires du site. Personne n'a besoin de compte : le serveur les garde et la page /admin les montre.
// Avec un jeton GITHUB_TOKEN (droit « Issues : écriture » sur ce seul dépôt), ils arrivent aussi dans les « issues » GitHub,
// où ils restent pour toujours. fichier : où les garder sur le disque (rien = seulement en mémoire, perdus au redémarrage).
import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Refus } from '../public/js/jeux/commun.js';
import { SUJETS } from '../public/js/jeux/index.js';
import { propre } from '../public/js/jeux/texte.js';

export const TYPES = { idee: 'Idée', proposition: 'Proposition', probleme: 'Problème', jeu: 'Nouveau jeu', autre: 'Commentaire' };
const MAX_PAR_PERSONNE = 5, MAX_PAR_JOUR = 100, JOUR = 24 * 3600_000, GARDES = 300;

// Écrit par n'importe qui : on ne laisse passer ni mention (@quelqu'un), ni lien vers un autre ticket (#12), ni mise en forme.
const neutre = (t) => t.replace(/[@#]/g, '$&​').replace(/[\\`*_[\]<>|~]/g, '\\$&');
const texteLong = (t) => String(t ?? '').slice(0, 5000).split('\n').map((l) => propre(l, 500)).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 2000);

export function creerCommentaires({ jeton = process.env.GITHUB_TOKEN, depot = process.env.GITHUB_DEPOT || 'AliceMERAUD/jeu', fetch = globalThis.fetch, maintenant = Date.now, fichier = null } = {}) {
  let debut = maintenant(), total = 0, parPersonne = new Map(), recus = [], ecriture = Promise.resolve();
  if (fichier) try { recus = JSON.parse(readFileSync(fichier, 'utf8')).slice(0, GARDES); } catch { /* pas encore de fichier */ }
  const garder = () => { if (fichier) ecriture = ecriture.then(() => mkdir(path.dirname(fichier), { recursive: true })).then(() => writeFile(fichier, JSON.stringify(recus))).catch((e) => console.error(`Commentaires non enregistrés : ${e.message}`)); };

  return {
    async envoyer(m, qui) {
      const texte = texteLong(m?.texte), nom = propre(m?.nom, 30), type = Object.hasOwn(TYPES, m?.type) ? m.type : 'autre';
      const jeu = Object.hasOwn(SUJETS, m?.jeu) ? SUJETS[m.jeu].nom : null;
      if (texte.length < (type === 'proposition' ? 3 : 5)) throw new Refus('Écris ton commentaire d’abord.');
      if (maintenant() - debut > JOUR) { debut = maintenant(); total = 0; parPersonne = new Map(); }
      if ((parPersonne.get(qui) ?? 0) >= MAX_PAR_PERSONNE || total >= MAX_PAR_JOUR) throw new Refus('Ça fait beaucoup de commentaires pour aujourd’hui. Réessaie demain.');

      const court = texte.split('\n')[0], titre = neutre(`${TYPES[type]}${jeu ? `, ${jeu}` : ''} : ${court.length > 70 ? `${court.slice(0, 67)}…` : court}`).replace(/\\/g, '');
      const corps = [neutre(texte).split('\n').map((l) => `> ${l}`).join('\n'), `**Type :** ${TYPES[type]}`, jeu && `**Jeu :** ${jeu}`, `**De :** ${nom ? neutre(nom) : 'anonyme'}`, '_Envoyé depuis la page Commentaires du site._'].filter(Boolean).join('\n\n');
      total++; parPersonne.set(qui, (parPersonne.get(qui) ?? 0) + 1);
      const recu = { quand: maintenant(), type, jeu, texte, nom, github: null };
      recus = [recu, ...recus].slice(0, GARDES); garder();
      // Sans jeton (ou GitHub qui refuse), on propose aussi l'ancien chemin : GitHub s'ouvre avec le texte rempli, pour qui a un compte.
      const lien = `https://github.com/${depot}/issues/new?title=${encodeURIComponent(titre)}&body=${encodeURIComponent(corps)}`;
      if (!jeton) return { envoye: true, lien };

      let r;
      try {
        r = await fetch(`https://api.github.com/repos/${depot}/issues`, {
          method: 'POST', signal: AbortSignal.timeout(8000), body: JSON.stringify({ title: titre, body: corps }),
          headers: { Authorization: `Bearer ${jeton}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'fou-du-bus', 'Content-Type': 'application/json' },
        });
      } catch { return { envoye: true, lien }; } // GitHub ne répond pas : le commentaire reste sur /admin
      if (r.status !== 201) { console.error(`Commentaire refusé par GitHub : ${r.status}. Vérifier GITHUB_TOKEN.`); return { envoye: true, lien }; }
      try { recu.github = (await r.json()).number ?? true; } catch { recu.github = true; }
      garder();
      return { envoye: true };
    },
    /** Les derniers reçus, du plus récent au plus ancien, et s'ils partent aussi sur GitHub. */
    liste: () => ({ github: !!jeton, depot, recus }),
  };
}
