// Le code du chauffeur : coopératif. Chacun voit un morceau différent de l'énigme, il faut se parler.
import { refuser, entier, nouveautes, faire } from './commun.js';
import { SCENARIOS, creerEnigmeCode, indiceDe, verifier } from './enigmes.js';

const MALUS = 20_000, PRIX_INDICE = 45_000;

export const code = {
  id: 'code',
  famille: 'Réflexion',
  nom: 'Le code du chauffeur',
  resume: 'Un escape game à plusieurs. Chacun voit un morceau différent de l’énigme : parlez-vous avant la fin du chrono.',
  min: 2,
  max: 8,
  equipes: false,
  coop: true,
  regles: [
    'Le bus a un problème, et il faut ouvrir cinq serrures avant la fin du chrono.',
    'À chaque serrure, chacun reçoit des informations que les autres n’ont pas. Ne montrez pas vos écrans : décrivez ce que vous voyez.',
    'N’importe qui peut entrer la réponse. Une erreur coûte 20 secondes.',
    'Vous pouvez demander un indice, il coûte 45 secondes.',
    'Les énigmes changent à chaque partie, même si vous reprenez la même histoire.',
  ],

  reglages(r = {}) { return { histoire: SCENARIOS.some((s) => s.id === r.histoire) ? r.histoire : 'hasard', minutes: entier(r.minutes, 5, 20, 10) }; },

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 2) refuser('Il faut au moins 2 joueurs.');
    const s = this.reglages(reglages);
    const id = s.histoire !== 'hasard' ? s.histoire : nouveautes(SCENARIOS.map((x) => `code|${x.id}`), ctx.vus, ctx.rand)[0].slice(5);
    const scenario = SCENARIOS.find((x) => x.id === id);
    return {
      jeu: 'code', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id: i, nom }) => ({ id: i, nom })), ordre: joueurs.map((j) => j.id), vus: [`code|${id}`],
      scenario: id, enigmes: scenario.etapes.map(([type]) => creerEnigmeCode(type, ctx.rand)), etape: 0, phase: 'intro', fin: null, erreurs: 0, indices: 0, indice: null, dernier: null, reste: null,
    };
  },

  passage: (etat) => (etat.phase === 'intro' ? { type: 'commencer' } : null),

  agir(etat, pid, a, ctx) {
    faire({
      commencer() {
        if (etat.phase !== 'intro') return;
        etat.phase = 'enigme';
        etat.fin = ctx.maintenant + etat.reglages.minutes * 60_000;
      },
      repondre() {
        if (etat.phase !== 'enigme' || a.etape !== etat.etape) return;
        if (!etat.ordre.includes(pid)) refuser('Tu regardes cette partie.');
        const e = etat.enigmes[etat.etape];
        if (verifier(e, a.valeur)) {
          etat.etape++;
          Object.assign(etat, { indice: null, dernier: { type: 'bon', par: pid } });
          if (etat.etape >= etat.enigmes.length) Object.assign(etat, { phase: 'fin', reste: Math.max(0, etat.fin - ctx.maintenant), fin: null, gagne: true });
          return;
        }
        etat.erreurs++;
        etat.fin -= MALUS;
        etat.dernier = { type: 'faux', par: pid, n: etat.erreurs };
      },
      indice() {
        if (etat.phase !== 'enigme' || etat.indice) return;
        etat.indices++;
        etat.fin -= PRIX_INDICE;
        etat.indice = indiceDe(etat.enigmes[etat.etape]);
      },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'intro') this.commencer(); else if (etat.phase === 'enigme') this.repondreDOffice();
      },
      repondreDOffice() { refuser('Demandez plutôt un indice, ou arrêtez la partie.'); },
    }, a);
  },

  tic(etat, ctx) {
    if (etat.phase !== 'enigme' || ctx.maintenant < etat.fin) return false;
    Object.assign(etat, { phase: 'fin', fin: null, gagne: false });
    return true;
  },

  arriver(etat, j) { etat.joueurs.push({ id: j.id, nom: j.nom }); etat.ordre.push(j.id); }, // les morceaux se répartissent tout de suite entre plus de monde
  partir(etat, pid) {
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    if (etat.ordre.length < 1 && etat.phase !== 'fin') Object.assign(etat, { phase: 'fin', fin: null, gagne: false });
  },
  vainqueurs: () => null,

  vue(etat, pid) {
    const { phase, fin, local, joueurs, ordre, etape, erreurs, indices, indice, dernier, reste, gagne } = etat, s = SCENARIOS.find((x) => x.id === etat.scenario);
    const v = { jeu: 'code', phase, fin, local, moi: pid, joueurs, ordre, etape, total: etat.enigmes.length, erreurs, indices, indice, dernier, reste, gagne, histoire: { nom: s.nom, intro: s.intro, fin: s.fin } };
    if (phase === 'enigme') {
      const e = etat.enigmes[etape], k = ordre.indexOf(pid), n = ordre.length, m = e.morceaux;
      Object.assign(v, { type: e.type, recit: s.etapes[etape][1], consigne: e.consigne, saisie: e.saisie });
      // Plus de joueurs que de morceaux : certains morceaux sont en double.
      if (k >= 0) v.morceaux = n >= m.length ? [m[k % m.length]] : m.filter((_, i) => i % n === k);
    }
    if (phase === 'fin' && !gagne && etape < etat.enigmes.length) v.bloque = s.etapes[etape][1];
    return v;
  },
};
