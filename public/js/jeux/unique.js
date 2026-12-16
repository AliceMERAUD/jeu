// Indice unique, d'après les règles de Just One : coopératif, les indices identiques s'annulent.
import { refuser, paquet, entier, themesValides, persoValides } from './commun.js';
import { comparer, estTrouve, jetons, propre, tropProche } from './texte.js';

export const unique = {
  id: 'unique',
  famille: 'Mots',
  coop: true,
  vainqueurs: () => null,
  nom: 'Ticket unique',
  resume: 'Tous ensemble. Chacun écrit un indice sur son ticket pour le devin. Deux tickets identiques sont déchirés.',
  min: 3,
  max: 12,
  equipes: false,
  regles: [
    'À chaque carte, un joueur est le devin. Il choisit un numéro de 1 à 5 sans voir les mots de la carte.',
    'Les autres voient le mot et écrivent chacun un indice d’un seul mot, en secret. À 3 joueurs, on en écrit deux.',
    'On compare : les indices identiques ou de la même famille (prince et princesse) sont annulés.',
    'Le devin lit ce qui reste et a droit à une seule réponse.',
    'Bonne réponse : 1 point. Mauvaise réponse : on perd aussi la carte suivante. Passer : on ne perd que la carte en cours.',
    'La partie officielle se joue en 13 cartes. Le but est de faire le meilleur score, tous ensemble.',
  ],

  reglages(r = {}) {
    return {
      cartes: entier(r.cartes, 5, 13, 13),
      tempsIndices: entier(r.tempsIndices, 0, 180, 60), // 0 = sans chrono
      tempsReponse: entier(r.tempsReponse, 0, 180, 60),
      themes: themesValides(r.themes),
      perso: persoValides(r.perso),
    };
  },

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 3) refuser('Il faut au moins 3 joueurs.');
    const s = this.reglages(reglages);
    if (ctx.local) s.tempsIndices = s.tempsReponse = 0;
    const etat = {
      jeu: 'unique', reglages: s, local: !!ctx.local,
      joueurs: joueurs.map(({ id, nom }) => ({ id, nom })),
      ordre: joueurs.map((j) => j.id), rang: -1,
      restantes: s.cartes, score: 0, numero: 0,
      deck: paquet(s, ctx.vus, ctx.rand), vus: [], historique: [], seq: 1,
    };
    nouvelleCarte(etat);
    return etat;
  },

  passage: (etat) => (etat.phase === 'resultat' ? { type: 'suivant', numero: etat.numero } : etat.phase === 'tri' ? { type: 'montrer', numero: etat.numero, qui: etat.donneurs } : null),

  agir(etat, pid, a, ctx) {
    const devin = pid === etat.devin;
    const donneur = etat.donneurs.includes(pid);
    const actions = {
      choisir() {
        if (etat.phase !== 'choix' || !devin) refuser('C’est au devin de choisir.');
        const n = entier(a.n, 1, 5, 0);
        if (!n || etat.barres.includes(n)) refuser('Choisis un autre numéro.');
        etat.choix = n;
        etat.mot = etat.carte[n - 1];
        etat.vus.push(etat.mot);
        etat.phase = 'indices';
        etat.fin = etat.reglages.tempsIndices ? ctx.maintenant + etat.reglages.tempsIndices * 1000 : null;
      },
      inconnu() {
        if (etat.phase !== 'indices' || !donneur) refuser('Trop tard pour changer de mot.');
        etat.barres.push(etat.choix);
        if (etat.barres.length >= 5) { etat.carte = piocherCarte(etat); etat.barres = []; }
        Object.assign(etat, { phase: 'choix', mot: null, fin: null, indices: [] });
      },
      indice() {
        if (etat.phase !== 'indices' || !donneur) refuser('Ce n’est pas le moment d’écrire un indice.');
        const textes = (Array.isArray(a.textes) ? a.textes : []).map((t) => propre(t, 30)).filter(Boolean).slice(0, etat.parJoueur);
        if (textes.length < etat.parJoueur) refuser(etat.parJoueur > 1 ? 'Écris tes deux indices.' : 'Écris un indice.');
        for (const t of textes) {
          if (/\s/.test(t) || !jetons(t).length) refuser('Un indice, c’est un seul mot.');
          if (tropProche(t, etat.mot)) refuser(`« ${t} » est trop proche du mot mystère.`);
        }
        etat.indices = etat.indices.filter((i) => i.par !== pid);
        textes.forEach((texte) => etat.indices.push({ id: etat.seq++, par: pid, texte, annule: false, raison: null }));
        verifierIndices(etat, ctx);
      },
      basculer() {
        if (etat.phase !== 'tri' || !donneur) refuser('Trop tard pour changer.');
        const i = etat.indices.find((x) => x.id === a.id);
        if (i) { i.annule = !i.annule; i.raison = i.annule ? 'annulé par vous' : null; }
      },
      montrer() {
        if (etat.phase === 'tri' && donneur) montrerAuDevin(etat, ctx);
      },
      repondre() {
        if (etat.phase !== 'reponse' || !devin) refuser('Ce n’est pas le moment de répondre.');
        const texte = propre(a.texte, 40);
        if (!texte) refuser('Écris ta réponse, ou passe.');
        terminer(etat, estTrouve(texte, etat.mot) ? 'bon' : 'faux', texte);
      },
      passer() {
        if (etat.phase === 'reponse' && devin) terminer(etat, 'passe');
      },
      accepter() { // réponse jugée assez proche par le groupe
        if (etat.phase !== 'resultat' || etat.resultat.type !== 'faux' || !donneur) return;
        compter(etat, 'bon');
        etat.resultat.accepte = true;
      },
      suivant() {
        if (etat.phase === 'resultat' && a.numero === etat.numero) nouvelleCarte(etat);
      },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'choix') terminer(etat, 'passe');
        else if (etat.phase === 'tri') montrerAuDevin(etat, ctx);
        else if (etat.phase === 'resultat') nouvelleCarte(etat);
        else echeance(etat, ctx);
      },
    };
    if (!Object.hasOwn(actions, a?.type)) refuser('Action inconnue.');
    actions[a.type]();
  },

  tic(etat, ctx) {
    if (etat.fin && ctx.maintenant >= etat.fin) {
      echeance(etat, ctx);
      return true;
    }
    if (etat.phase !== 'indices') return false;
    verifierIndices(etat, ctx); // quelqu'un a perdu le réseau : on n'attend plus son indice
    return etat.phase !== 'indices';
  },

  arriver(etat, joueur) { // jouera à partir de la carte suivante
    etat.joueurs.push({ id: joueur.id, nom: joueur.nom });
    etat.ordre.push(joueur.id);
  },

  partir(etat, pid, ctx) {
    const i = etat.ordre.indexOf(pid);
    if (i < 0 || etat.phase === 'fin') return;
    etat.ordre.splice(i, 1);
    if (i <= etat.rang) etat.rang--;
    if (etat.ordre.length < 3) {
      Object.assign(etat, { phase: 'fin', fin: null, motif: 'Il ne reste plus assez de joueurs.' });
    } else if (pid === etat.devin && etat.phase !== 'resultat') {
      etat.restantes++; etat.numero--; // la carte n'est pas perdue
      nouvelleCarte(etat);
    } else {
      etat.donneurs = etat.donneurs.filter((p) => p !== pid);
      if (etat.phase === 'indices') verifierIndices(etat, ctx);
    }
  },

  vue(etat, pid) {
    const devin = pid === etat.devin;
    const fini = etat.phase === 'resultat' || etat.phase === 'fin';
    const donneur = etat.donneurs.includes(pid);
    const ontEcrit = [...new Set(etat.indices.map((i) => i.par))];
    const v = {
      jeu: 'unique', phase: etat.phase, fin: etat.fin, moi: pid, local: etat.local,
      role: devin ? 'devin' : donneur ? 'donneur' : 'spectateur',
      devin: etat.devin, donneurs: etat.donneurs, joueurs: etat.joueurs, ordre: etat.ordre,
      score: etat.score, restantes: etat.restantes, numero: etat.numero, cartes: etat.reglages.cartes,
      parJoueur: etat.parJoueur, barres: etat.barres, ontEcrit, historique: etat.historique, motif: etat.motif,
    };
    if (!devin || fini) v.mot = etat.mot;
    if (etat.phase === 'indices') v.mesIndices = etat.indices.filter((i) => i.par === pid).map((i) => i.texte);
    if (fini || (!devin && etat.phase !== 'indices')) v.indices = etat.indices;
    else if (etat.phase === 'reponse') {
      v.indices = etat.indices.filter((i) => !i.annule);
      v.annules = etat.indices.length - v.indices.length;
    }
    if (fini) v.resultat = etat.resultat;
    return v;
  },
};

/** Commentaire de fin, calqué sur les paliers du livret (sur 13 cartes). */
export function appreciation(score, cartes) {
  const s = Math.round((score / cartes) * 13);
  if (score === cartes) return 'Score parfait. Vous y arriverez encore une fois ?';
  if (s >= 12) return 'Incroyable, tout le bus applaudit.';
  if (s >= 11) return 'Génial, un score à raconter.';
  if (s >= 9) return 'Vraiment pas mal du tout.';
  if (s >= 7) return 'Dans la moyenne. La prochaine sera meilleure.';
  if (s >= 4) return 'C’est un bon début. On en refait une ?';
  return 'Aïe. Il reste du trajet pour se rattraper.';
}

// ————— Rouages —————

function piocherCarte(etat) {
  if (etat.deck.length < 5) { etat.deck.push(...etat.vus); etat.vus = []; }
  return etat.deck.splice(0, 5);
}

function nouvelleCarte(etat) {
  if (etat.restantes <= 0) { etat.phase = 'fin'; etat.fin = null; return; }
  etat.restantes--;
  etat.numero++;
  etat.rang = (etat.rang + 1) % etat.ordre.length;
  etat.devin = etat.ordre[etat.rang];
  etat.donneurs = etat.ordre.filter((p) => p !== etat.devin);
  etat.parJoueur = etat.donneurs.length === 2 ? 2 : 1;
  Object.assign(etat, { phase: 'choix', fin: null, carte: piocherCarte(etat), barres: [], choix: null, mot: null, indices: [], resultat: null });
}

function verifierIndices(etat, ctx) {
  const ecrits = new Set(etat.indices.map((i) => i.par));
  const attendus = etat.donneurs.filter((p) => !ctx.enLigne || ctx.enLigne.has(p) || ecrits.has(p));
  if (attendus.length && attendus.every((p) => ecrits.has(p))) trier(etat);
}

function montrerAuDevin(etat, ctx) {
  if (etat.indices.every((i) => i.annule)) return terminer(etat, 'annules');
  etat.phase = 'reponse';
  etat.fin = etat.reglages.tempsReponse ? ctx.maintenant + etat.reglages.tempsReponse * 1000 : null;
}

function trier(etat) {
  etat.phase = 'tri';
  etat.fin = null;
  for (const a of etat.indices) {
    for (const b of etat.indices) {
      if (a === b) continue;
      const r = comparer(a.texte, b.texte);
      if (!r) continue;
      a.annule = true;
      if (a.raison !== 'identique') a.raison = r === 'exact' ? 'identique' : r === 'faute' ? 'presque identique' : 'même famille';
    }
  }
}

function echeance(etat, ctx) {
  etat.fin = null;
  if (etat.phase === 'indices') {
    if (etat.indices.length) trier(etat);
    else terminer(etat, 'annules');
  } else if (etat.phase === 'reponse') terminer(etat, 'passe');
}

function terminer(etat, type, reponse = null) {
  etat.resultat = { type, reponse, avant: { score: etat.score, restantes: etat.restantes } };
  etat.historique.push({ mot: etat.mot ?? '(aucun mot)', devin: etat.devin, type });
  compter(etat, type);
  etat.phase = 'resultat';
  etat.fin = null;
}

function compter(etat, type) {
  let { score, restantes } = etat.resultat.avant;
  if (type === 'bon') score++;
  else if (type === 'faux') { if (restantes > 0) restantes--; else score = Math.max(0, score - 1); }
  Object.assign(etat, { score, restantes });
  etat.resultat.type = type;
  etat.historique.at(-1).type = type;
}
