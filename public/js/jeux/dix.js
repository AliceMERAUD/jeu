// De 1 à 10, d'après les règles de Top Ten : chacun répond selon son numéro secret, le capitaine remet dans l'ordre.
import { ideesChoisies, ideesValides } from './contenus.js';
import { refuser, entier, melanger, lignesValides, nouveautes, faire } from './commun.js';
import { propre } from './texte.js';

export const JETONS_DIX = 8;

export const dix = {
  id: 'dix',
  famille: 'Ambiance',
  coop: true,
  vainqueurs: () => null,
  nom: 'Les dix sièges',
  resume: 'Tous ensemble. Réponds selon ton numéro de siège secret, et le placeur range tout le monde, du plus petit numéro au plus grand.',
  min: 4,
  max: 10,
  equipes: false,
  ajouts: { bouton: 'Ajouter', label: 'Ton thème', exemple: 'Que fais-tu si tu croises un ours ?', quoi: 'thème' },
  regles: [
    'À chaque manche, un joueur est le placeur et choisit une question. Elle a une échelle, par exemple de « super calme » (1) à « panique totale » (10).',
    'Chacun reçoit un numéro de siège secret, de 1 à 10, et invente une réponse qui correspond à ce numéro. Ne dis jamais ton numéro !',
    'Le but n’est pas de noter les réponses. Le placeur range les personnes dans l’ordre croissant, du plus petit numéro au plus grand.',
    'Pour ça, il touche les noms un par un, dans l’ordre : d’abord la personne qui a le plus petit numéro selon lui, puis celle qui vient juste après, et ainsi de suite. Le dernier se place tout seul.',
    'Après chaque nom, il valide, ou il annule s’il s’est trompé de bouton. Une fois validé, le vrai numéro s’affiche et on ne peut plus revenir en arrière.',
    'À chaque fois qu’un numéro est plus petit que le précédent, le groupe perd un des 8 jetons.',
    'S’il reste au moins un jeton à la fin des manches, vous avez gagné tous ensemble.',
  ],

  reglages(r = {}) { return { manches: entier(r.manches, 3, 10, 5), perso: lignesValides(r.perso), ...ideesValides('dix', r) }; },

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 4) refuser('Il faut au moins 4 joueurs.');
    if (joueurs.length > 10) refuser('10 joueurs au maximum pour ce jeu.');
    const s = this.reglages(reglages);
    const cle = (t) => t.texte, themes = [...s.perso.map((texte) => ({ texte, bas: 'le moins fort', haut: 'le plus fort', perso: true })), ...ideesChoisies('dix', s)];
    if (themes.length < 2) refuser('Coche au moins 2 questions.');
    const ordreThemes = nouveautes(themes.map(cle), ctx.vus, ctx.rand).map((t) => themes.find((x) => x.texte === t));
    const etat = {
      jeu: 'dix', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id),
      // Vos thèmes sont proposés en premier.
      deck: [...ordreThemes.filter((t) => t.perso), ...ordreThemes.filter((t) => !t.perso)], vus: [], manche: 0, rang: -1, jetons: JETONS_DIX, historique: [], fin: null,
    };
    nouvelleManche(etat, ctx);
    return etat;
  },

  passage: (etat) => (etat.phase === 'resultat' ? { type: 'suivant', manche: etat.manche } : null),

  agir(etat, pid, a, ctx) {
    const capitaine = pid === etat.capitaine;
    faire({
      theme() {
        if (etat.phase !== 'theme' || !capitaine) refuser('C’est au placeur de choisir.');
        etat.theme = etat.propositions[a.n === 1 ? 1 : 0];
        etat.vus.push(...etat.propositions.map((t) => t.texte));
        const numeros = melanger([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], ctx.rand);
        // Jusqu'à 8 joueurs, le capitaine a aussi un numéro. Au-delà, il ne fait que classer.
        const servis = etat.ordre.length <= 8 ? etat.ordre : etat.ordre.filter((p) => p !== etat.capitaine);
        etat.numeros = Object.fromEntries(servis.map((p, i) => [p, numeros[i]]));
        etat.phase = etat.local ? 'numeros' : 'reponses';
      },
      vu() { // un seul téléphone : chacun regarde son numéro à tour de rôle
        if (etat.phase !== 'numeros' || !etat.numeros[pid] || etat.ontVu.includes(pid)) return;
        etat.ontVu.push(pid);
        if (Object.keys(etat.numeros).every((p) => etat.ontVu.includes(p))) etat.phase = 'reponses';
      },
      repondre() {
        if (etat.phase !== 'reponses' || !etat.numeros[pid]) refuser('Ce n’est pas le moment de répondre.');
        if (etat.places.some((x) => x.joueur === pid)) refuser('Ton numéro est déjà dévoilé.');
        etat.reponses[pid] = propre(a.texte, 140);
      },
      placer() {
        if (etat.phase !== 'reponses' || (!capitaine && !etat.local)) refuser('C’est au placeur de classer.');
        if (!etat.numeros[a.qui] || etat.places.some((x) => x.joueur === a.qui)) refuser('Choisis quelqu’un qui n’est pas encore classé.');
        placer(etat, a.qui);
      },
      suivant() { if (etat.phase === 'resultat' && a.manche === etat.manche) nouvelleManche(etat, ctx); },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'theme' || etat.phase === 'reponses') { etat.manche--; nouvelleManche(etat, ctx); } else if (etat.phase === 'resultat') nouvelleManche(etat, ctx);
      },
    }, a);
  },

  tic: () => false,

  arriver(etat, j) {
    etat.joueurs.push({ id: j.id, nom: j.nom });
    if (etat.ordre.length + (etat.attente?.length ?? 0) < 10) etat.attente = [...(etat.attente ?? []), j.id];
  },

  partir(etat, pid, ctx) {
    etat.attente = (etat.attente ?? []).filter((p) => p !== pid);
    const i = etat.ordre.indexOf(pid);
    if (i < 0 || etat.phase === 'fin') return;
    etat.ordre.splice(i, 1);
    if (i <= etat.rang) etat.rang--;
    if (etat.ordre.length + etat.attente.length < 4) Object.assign(etat, { phase: 'fin', motif: 'Il ne reste plus assez de joueurs.' });
    else if (pid === etat.capitaine && etat.phase !== 'resultat') { etat.manche--; nouvelleManche(etat, ctx); } else if (etat.numeros?.[pid] && !etat.places.some((x) => x.joueur === pid)) {
      delete etat.numeros[pid];
      verifierFin(etat);
    }
  },

  vue(etat, pid) {
    const { phase, local, joueurs, ordre, manche, capitaine, jetons, theme, places, reponses, motif, historique } = etat;
    const v = {
      jeu: 'dix', phase, fin: null, local, moi: pid, joueurs, ordre, manche, total: etat.reglages.manches, capitaine, jetons, theme, places, reponses, motif, historique,
      role: pid === capitaine ? 'capitaine' : ordre.includes(pid) ? 'joueur' : 'spectateur', ontVu: etat.ontVu, aPlacer: Object.keys(etat.numeros ?? {}).filter((p) => !places.some((x) => x.joueur === p)),
    };
    if (etat.numeros?.[pid]) v.numero = etat.numeros[pid];
    if (phase === 'theme' && pid === capitaine) v.propositions = etat.propositions;
    if (phase === 'resultat' || phase === 'fin') v.erreurs = etat.erreurs;
    return v;
  },
};

function nouvelleManche(etat, ctx) {
  etat.ordre.push(...(etat.attente ?? []));
  etat.attente = [];
  Object.assign(etat, { ontVu: [], reponses: {}, places: [], numeros: null, theme: null, erreurs: 0 });
  if (etat.manche >= etat.reglages.manches || etat.jetons <= 0) { etat.phase = 'fin'; return; }
  etat.manche++;
  etat.rang = (etat.rang + 1) % etat.ordre.length;
  etat.capitaine = etat.ordre[etat.rang];
  if (etat.deck.length < 2) {
    const encore = ideesChoisies('dix', etat.reglages), reste = new Set(etat.deck.map((t) => t.texte));
    etat.deck.push(...melanger([...encore, ...etat.reglages.perso.map((texte) => ({ texte, bas: 'le moins fort', haut: 'le plus fort', perso: true }))].filter((t) => !reste.has(t.texte)), ctx.rand));
  }
  etat.propositions = etat.deck.splice(0, 2);
  etat.phase = 'theme';
}

function placer(etat, qui) {
  const numero = etat.numeros[qui], erreur = numero < (etat.places.at(-1)?.numero ?? 0);
  etat.places.push({ joueur: qui, numero, erreur });
  if (erreur) { etat.jetons--; etat.erreurs++; }
  verifierFin(etat);
}

function verifierFin(etat) {
  if (etat.phase !== 'reponses') return;
  const reste = Object.keys(etat.numeros).filter((p) => !etat.places.some((x) => x.joueur === p));
  if (reste.length === 1 && etat.jetons > 0) return placer(etat, reste[0]); // plus de choix possible
  if (!reste.length || etat.jetons <= 0) {
    etat.historique.push({ theme: etat.theme.texte, erreurs: etat.erreurs });
    etat.phase = 'resultat';
  }
}
