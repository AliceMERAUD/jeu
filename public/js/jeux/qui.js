// Qui du bus… ? : chacun vote pour quelqu'un, et marque un point s'il a voté comme la majorité.
import { ideesChoisies, ideesValides } from './contenus.js';
import { refuser, entier, melanger, lignesValides, nouveautes, presents, depouiller, faire, meilleurs } from './commun.js';

export const qui = {
  id: 'qui',
  famille: 'Ambiance',
  vainqueurs: (etat) => meilleurs(etat.ordre, etat.local && !etat.reglages.secret ? etat.elections : etat.points),
  nom: 'Qui du bus… ?',
  resume: 'Une question, tout le monde vote pour quelqu’un du groupe. Et vos propres questions en plus.',
  min: 3,
  max: 16,
  equipes: false,
  ajouts: { bouton: 'Ajouter', label: 'Ta question', exemple: 'Qui a déjà raté ce bus ?', quoi: 'question' },
  regles: [
    'Une question apparaît, par exemple « Qui raterait son arrêt en dormant ? ».',
    'Chacun vote en secret pour une personne du groupe. On peut voter pour soi.',
    'On découvre qui a été désigné. Si tu as voté comme la majorité, tu marques 1 point.',
    'Si toutes les voix sont éparpillées, personne ne marque.',
    'Sur un seul téléphone, vous pouvez aussi voter au doigt : à 3, tout le monde pointe quelqu’un.',
  ],

  reglages(r = {}) {
    return {
      questions: entier(r.questions, 5, 30, 10),
      tempsVote: entier(r.tempsVote, 0, 60, 30),
      secret: r.secret === true, // un seul téléphone : voter en se le passant
      seulement: r.seulement === true,
      perso: lignesValides(r.perso),
      ...ideesValides('qui', r),
    };
  },

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 3) refuser('Il faut au moins 3 joueurs.');
    const s = this.reglages(reglages);
    if (s.seulement && !s.perso.length) refuser('Ajoutez au moins une question à vous, ou jouez aussi avec celles du site.');
    const perso = nouveautes(s.perso, ctx.vus, ctx.rand), base = s.seulement ? [] : nouveautes(ideesChoisies('qui', s), ctx.vus, ctx.rand);
    if (!perso.length && !base.length) refuser('Coche au moins une question.');
    // Vos questions passent toutes, dans la limite du nombre choisi ; le reste vient du site.
    const choix = [...perso, ...base].slice(0, s.questions);
    const etat = {
      jeu: 'qui', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id),
      deck: melanger(choix, ctx.rand), vus: [], total: choix.length, numero: 0, points: {}, elections: {}, historique: [],
    };
    suivante(etat, ctx);
    return etat;
  },

  passage: (etat) => (etat.phase === 'resultat' ? { type: 'suivant', numero: etat.numero } : null),

  /** Robot : il vote pour quelqu'un d'autre, au hasard. */
  robot(etat, pid, rand = Math.random) {
    if (etat.phase !== 'vote' || !etat.ordre.includes(pid) || etat.votes[pid]) return null;
    const autres = etat.ordre.filter((p) => p !== pid);
    return { type: 'voter', pour: autres[Math.floor(rand() * autres.length)] ?? pid };
  },

  agir(etat, pid, a, ctx) {
    faire({
      voter() {
        if (etat.phase !== 'vote' || !etat.ordre.includes(pid)) refuser('Le vote est fermé.');
        if (!etat.ordre.includes(a.pour)) refuser('Choisis quelqu’un.');
        etat.votes[pid] = a.pour;
        verifier(etat, ctx);
      },
      designer() { // vote au doigt sur un seul téléphone : null = égalité
        if (etat.phase !== 'vote' || !etat.local) refuser('Le vote est fermé.');
        const elus = etat.ordre.includes(a.pour) ? [a.pour] : [];
        clore(etat, { ordre: [], elus, max: 0 });
      },
      suivant() { if (etat.phase === 'resultat' && a.numero === etat.numero) suivante(etat, ctx); },
      passer() {
        if (etat.phase !== 'vote') return;
        if (!etat.local && !ctx.hote) refuser('Seul l’hôte peut passer une question.');
        suivante(etat, ctx);
      },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'vote') clore(etat, depouiller(etat.votes)); else if (etat.phase === 'resultat') suivante(etat, ctx);
      },
    }, a);
  },

  tic(etat, ctx) {
    if (etat.phase !== 'vote') return false;
    if (etat.fin && ctx.maintenant >= etat.fin) clore(etat, depouiller(etat.votes)); else verifier(etat, ctx);
    return etat.phase !== 'vote';
  },

  arriver(etat, j) { etat.joueurs.push({ id: j.id, nom: j.nom }); etat.ordre.push(j.id); },

  partir(etat, pid, ctx) {
    if (!etat.ordre.includes(pid) || etat.phase === 'fin') return;
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    delete etat.votes[pid];
    for (const p of Object.keys(etat.votes)) if (etat.votes[p] === pid) delete etat.votes[p];
    if (etat.ordre.length < 3) Object.assign(etat, { phase: 'fin', fin: null, motif: 'Il ne reste plus assez de joueurs.' });
    else if (etat.phase === 'vote') verifier(etat, ctx);
  },

  vue(etat, pid) {
    const { phase, fin, local, joueurs, ordre, question, numero, total, points, elections, motif } = etat;
    const v = {
      jeu: 'qui', phase, fin, local, moi: pid, joueurs, ordre, question, numero, total, points, elections, motif,
      secret: etat.reglages.secret, ontVote: Object.keys(etat.votes), monVote: etat.votes[pid] ?? null,
    };
    if (phase === 'resultat') v.resultat = etat.resultat;
    if (phase === 'fin') v.historique = etat.historique;
    return v;
  },
};

function suivante(etat, ctx) {
  Object.assign(etat, { votes: {}, resultat: null, fin: null });
  if (!etat.deck.length) { etat.phase = 'fin'; return; }
  etat.question = etat.deck.shift();
  etat.vus.push(etat.question);
  etat.numero++;
  etat.phase = 'vote';
  if (etat.reglages.tempsVote && !etat.local) etat.fin = ctx.maintenant + etat.reglages.tempsVote * 1000;
}

function verifier(etat, ctx) {
  const attendus = presents(etat.ordre, ctx);
  if (attendus.length && attendus.every((p) => etat.votes[p])) clore(etat, depouiller(etat.votes));
}

function clore(etat, { ordre, elus, max }) {
  const votants = Object.entries(etat.votes);
  const eparpille = votants.length > 0 && max < 2;
  const bons = eparpille ? [] : votants.filter(([, pour]) => elus.includes(pour)).map(([p]) => p);
  for (const p of bons) etat.points[p] = (etat.points[p] ?? 0) + 1;
  const designes = eparpille ? [] : elus;
  for (const p of designes) etat.elections[p] = (etat.elections[p] ?? 0) + 1;
  etat.resultat = { voix: ordre, elus: designes, bons };
  etat.historique.push({ question: etat.question, elus: designes });
  etat.phase = 'resultat';
  etat.fin = null;
}
