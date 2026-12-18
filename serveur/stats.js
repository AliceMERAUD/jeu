// Les chiffres de l'espace admin. En mémoire : ils repartent de zéro quand le serveur redémarre.
import { JEUX } from '../public/js/jeux/index.js';

export function creerStats(horloge = Date.now) {
  const s = { depuis: horloge(), salons: 0, jeux: {} }, beacons = new Map();
  const jeu = (id) => (s.jeux[id] ??= { enLigne: 0, local: 0, finies: 0, votes: 0, joueurs: 0 });
  return {
    /** quoi : 'salon' créé, partie 'lance'e en ligne, partie 'local'e (un seul téléphone), partie 'fin'ie, 'vote' dans un salon. */
    noter(quoi, id, n = 0) {
      if (quoi === 'salon') { s.salons++; return; }
      if (!Object.hasOwn(JEUX, id)) return;
      const j = jeu(id);
      if (quoi === 'lance' || quoi === 'local') { j[quoi === 'lance' ? 'enLigne' : 'local']++; j.joueurs += n; }
      else if (quoi === 'fin') j.finies++;
      else if (quoi === 'vote') j.votes++;
    },
    /** Une partie lancée sur un seul téléphone, signalée par le navigateur. Une par adresse toutes les 20 s, pas plus. */
    local(m, qui) {
      const n = Number(m?.n);
      if (!Object.hasOwn(JEUX, m?.jeu) || !Number.isInteger(n) || n < 1 || n > 20 || horloge() - (beacons.get(qui) ?? 0) < 20_000) return;
      beacons.set(qui, horloge());
      if (beacons.size > 5000) beacons.clear();
      this.noter('local', m.jeu, n);
    },
    /** Ce que voit l'admin. */
    etat(salons) {
      const liste = [...salons.values()];
      return {
        depuis: s.depuis, maintenant: horloge(), salonsCrees: s.salons,
        jeux: Object.values(JEUX).map(({ id, nom }) => ({ id, nom, ...jeu(id) })).sort((a, b) => b.enLigne + b.local - a.enLigne - a.local || b.votes - a.votes || b.finies - a.finies),
        salons: liste.map((x) => ({
          code: x.code, cree: x.cree, activite: x.activite,
          jeu: JEUX[x.partie ? x.partie.jeu ?? x.choix : x.choix]?.nom ?? null,
          etat: !x.partie ? 'Dans le salon' : x.partie.phase === 'fin' ? 'Partie finie' : 'En partie',
          joueurs: x.joueurs.map((j) => ({ nom: j.nom, connecte: j.connecte, hote: j.id === x.hote })),
        })).sort((a, b) => (a.etat === 'En partie' ? 0 : 1) - (b.etat === 'En partie' ? 0 : 1) || b.joueurs.length - a.joueurs.length),
      };
    },
  };
}
