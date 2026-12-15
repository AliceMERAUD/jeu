// Les commentaires du site arrivent dans les « issues » du dépôt GitHub.
// Avec un jeton GITHUB_TOKEN (droit « Issues : écriture » sur ce seul dépôt), c'est direct.
// Sans jeton, on renvoie un lien : GitHub s'ouvre avec le texte déjà rempli, et il faut un compte pour l'envoyer.
import { Refus } from '../public/js/jeux/commun.js';
import { JEUX } from '../public/js/jeux/index.js';
import { propre } from '../public/js/jeux/texte.js';

export const TYPES = { idee: 'Idée', probleme: 'Problème', jeu: 'Nouveau jeu', autre: 'Commentaire' };
const MAX_PAR_PERSONNE = 5, MAX_PAR_JOUR = 100, JOUR = 24 * 3600_000;

// Écrit par n'importe qui : on ne laisse passer ni mention (@quelqu'un), ni lien vers un autre ticket (#12), ni mise en forme.
const neutre = (t) => t.replace(/[@#]/g, '$&​').replace(/[\\`*_[\]<>|~]/g, '\\$&');
const texteLong = (t) => String(t ?? '').slice(0, 5000).split('\n').map((l) => propre(l, 500)).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 2000);

export function creerCommentaires({ jeton = process.env.GITHUB_TOKEN, depot = process.env.GITHUB_DEPOT || 'AliceMERAUD/jeu', fetch = globalThis.fetch, maintenant = Date.now } = {}) {
  let debut = maintenant(), total = 0, parPersonne = new Map();

  return {
    async envoyer(m, qui) {
      const texte = texteLong(m?.texte), nom = propre(m?.nom, 30), type = Object.hasOwn(TYPES, m?.type) ? m.type : 'autre';
      const jeu = Object.hasOwn(JEUX, m?.jeu) ? JEUX[m.jeu].nom : null;
      if (texte.length < 5) throw new Refus('Écris ton commentaire d’abord.');
      if (maintenant() - debut > JOUR) { debut = maintenant(); total = 0; parPersonne = new Map(); }
      if ((parPersonne.get(qui) ?? 0) >= MAX_PAR_PERSONNE || total >= MAX_PAR_JOUR) throw new Refus('Ça fait beaucoup de commentaires pour aujourd’hui. Réessaie demain.');

      const court = texte.split('\n')[0], titre = neutre(`${TYPES[type]}${jeu ? `, ${jeu}` : ''} : ${court.length > 70 ? `${court.slice(0, 67)}…` : court}`).replace(/\\/g, '');
      const corps = [neutre(texte).split('\n').map((l) => `> ${l}`).join('\n'), `**Type :** ${TYPES[type]}`, jeu && `**Jeu :** ${jeu}`, `**De :** ${nom ? neutre(nom) : 'anonyme'}`, '_Envoyé depuis la page Commentaires du site._'].filter(Boolean).join('\n\n');
      const lien = `https://github.com/${depot}/issues/new?title=${encodeURIComponent(titre)}&body=${encodeURIComponent(corps)}`;
      if (!jeton) return { lien };

      let r;
      try {
        r = await fetch(`https://api.github.com/repos/${depot}/issues`, {
          method: 'POST', signal: AbortSignal.timeout(8000), body: JSON.stringify({ title: titre, body: corps }),
          headers: { Authorization: `Bearer ${jeton}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'fond-du-bus', 'Content-Type': 'application/json' },
        });
      } catch { return { lien }; }
      if (r.status !== 201) { console.error(`Commentaire refusé par GitHub : ${r.status}. Vérifier GITHUB_TOKEN.`); return { lien }; }
      total++; parPersonne.set(qui, (parPersonne.get(qui) ?? 0) + 1);
      return { envoye: true };
    },
  };
}
