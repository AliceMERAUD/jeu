// L'imposteur a triché : des mini-jeux, une aide secrète pour une seule personne, puis un vote.
import { MINIS, miniDe } from './minis.js';
import { refuser, entier, melanger, nouveautes, presents, faire, meilleurs } from './commun.js';

const DUREE_JEU = 100_000, DUREE_VOTE = 45_000;
export const POINTS_PREMIER = 10;

export const imposteur = {
  id: 'imposteur',
  famille: 'Bluff',
  nom: 'L’imposteur a triché',
  resume: '15 mini-jeux. À chaque manche, une personne reçoit une aide secrète. Gagne, puis trouve qui a triché.',
  min: 3,
  max: 12,
  equipes: false,
  regles: [
    'Tout le monde joue au même mini-jeu sur le téléphone : réflexes, mémoire, calcul, adresse…',
    'À chaque manche, une seule personne reçoit une aide secrète qui lui facilite le jeu. C’est l’imposteur.',
    'Le classement du mini-jeu rapporte des points : 10 au premier, 0 au dernier.',
    'Ensuite, tout le monde vote : qui avait l’aide ? L’imposteur vote aussi, pour ne pas se trahir.',
    'Si tu le trouves, tu lui voles des points. Si moins de la moitié des joueurs le trouvent, il gagne un bonus.',
    'L’imposteur a donc intérêt à bien jouer… mais pas trop. Tout le monde l’est aussi souvent, si le nombre de manches est un multiple du nombre de joueurs.',
  ],

  reglages(r = {}) {
    const jeux = Array.isArray(r.jeux) ? MINIS.map((m) => m.id).filter((m) => r.jeux.includes(m)) : [];
    // Avec un vol de 12 et un bonus de 5, être imposteur n'avantage ni ne pénalise quand environ 4 joueurs sur 10 le repèrent.
    return { manches: entier(r.manches, 3, 15, 6), vol: entier(r.vol, 0, 30, 12), bonus: entier(r.bonus, 0, 20, 5), jeux };
  },

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 3) refuser('Il faut au moins 3 joueurs.');
    const s = this.reglages(reglages), dispo = s.jeux.length >= 3 ? s.jeux : MINIS.map((m) => m.id);
    const etat = {
      jeu: 'imposteur', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id), points: {}, manche: 0, historique: [], vus: [],
      pile: nouveautes(dispo.map((m) => `mini|${m}`), ctx.vus, ctx.rand).map((m) => m.slice(5)), dispo, sac: [], attente: [], fin: null,
    };
    nouvelleManche(etat, ctx);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    const joue = etat.ordre.includes(pid), m = etat.mini && miniDe(etat.mini);
    faire({
      score() {
        if (etat.phase !== 'jeu' || a.manche !== etat.manche || !joue || pid in etat.scores) return;
        const x = Number(a.valeur);
        etat.scores[pid] = Number.isFinite(x) ? Math.min(m.max, Math.max(m.min, Math.round(x))) : null;
        verifierScores(etat, ctx);
      },
      voter() {
        if (etat.phase !== 'vote' || !joue) refuser('Le vote est fermé.');
        if (!etat.ordre.includes(a.pour) || a.pour === pid) refuser('Choisis quelqu’un d’autre que toi.');
        etat.votes[pid] = a.pour;
        verifierVotes(etat, ctx);
      },
      suivant() { if (etat.phase === 'resultat' && a.manche === etat.manche) nouvelleManche(etat, ctx); },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'jeu') classer(etat, ctx); else if (etat.phase === 'vote') depouiller(etat); else if (etat.phase === 'resultat') nouvelleManche(etat, ctx);
      },
    }, a);
  },

  tic(etat, ctx) {
    const avant = etat.phase;
    if (etat.local) return false;
    if (etat.phase === 'jeu') { if (ctx.maintenant >= etat.fin) classer(etat, ctx); else verifierScores(etat, ctx); } else if (etat.phase === 'vote') { if (ctx.maintenant >= etat.fin) depouiller(etat); else verifierVotes(etat, ctx); }
    return etat.phase !== avant;
  },

  arriver(etat, j) { etat.joueurs.push({ id: j.id, nom: j.nom }); etat.attente.push(j.id); },

  partir(etat, pid, ctx) {
    etat.attente = etat.attente.filter((p) => p !== pid);
    etat.sac = etat.sac.filter((p) => p !== pid);
    if (!etat.ordre.includes(pid) || etat.phase === 'fin') return;
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    for (const p of Object.keys(etat.votes)) if (p === pid || etat.votes[p] === pid) delete etat.votes[p];
    if (etat.ordre.length + etat.attente.length < 3) Object.assign(etat, { phase: 'fin', fin: null, motif: 'Il ne reste plus assez de joueurs.' });
    else if (pid === etat.imposteur && etat.phase !== 'resultat') { // manche annulée, sans points
      if (etat.phase === 'vote') for (const [p, n] of Object.entries(etat.gains)) etat.points[p] -= n;
      etat.manche--;
      nouvelleManche(etat, ctx);
    }
  },
  vainqueurs: (etat) => meilleurs(etat.ordre, etat.points),

  vue(etat, pid) {
    const { phase, fin, local, joueurs, ordre, points, manche, mini, historique, motif } = etat, joue = ordre.includes(pid);
    const v = { jeu: 'imposteur', phase, fin, local, moi: pid, joueurs, ordre, points, manche, total: etat.reglages.manches, mini, motif, historique, vol: partVol(etat), bonus: etat.reglages.bonus, role: joue ? 'joueur' : 'spectateur' };
    if (phase === 'jeu') {
      v.ontFini = Object.keys(etat.scores);
      if (joue) Object.assign(v, { tirage: etat.tirage, aide: pid === etat.imposteur });
    }
    if (phase === 'vote' || phase === 'resultat') Object.assign(v, { classement: etat.classement, gains: etat.gains });
    if (phase === 'vote') Object.assign(v, { ontVote: Object.keys(etat.votes), monVote: etat.votes[pid] ?? null });
    if (phase === 'vote' && joue) v.aide = pid === etat.imposteur;
    if (phase === 'resultat') v.resultat = etat.resultat;
    return v;
  },
};

/** Ce que chaque bon détective vole : le vol total se partage, pour rester juste quel que soit le nombre de joueurs. */
const partVol = (etat) => Math.max(etat.reglages.vol ? 1 : 0, Math.round(etat.reglages.vol / Math.max(1, etat.ordre.length - 1)));

/** Points selon la place : 10 au premier, 0 au dernier, et les ex aequo partagent la moyenne de leurs places. */
export function pointsDePlace(scores, sens) {
  const ids = Object.keys(scores), n = ids.length, mieux = (a, b) => (scores[a] === null ? false : scores[b] === null ? true : sens === 'haut' ? scores[a] > scores[b] : scores[a] < scores[b]);
  return ids.map((p) => {
    const devant = ids.filter((q) => mieux(q, p)).length, pareil = ids.filter((q) => q !== p && !mieux(q, p) && !mieux(p, q)).length;
    return { joueur: p, score: scores[p], place: devant + 1, points: scores[p] === null ? 0 : Math.round((POINTS_PREMIER * (n - 1 - devant - pareil / 2)) / Math.max(1, n - 1)) };
  }).sort((a, b) => a.place - b.place);
}

function nouvelleManche(etat, ctx) {
  etat.ordre.push(...etat.attente);
  etat.attente = [];
  Object.assign(etat, { scores: {}, votes: {}, gains: {}, classement: null, resultat: null, fin: null });
  if (etat.manche >= etat.reglages.manches) { etat.phase = 'fin'; return; }
  etat.manche++;
  if (!etat.pile.length) etat.pile = melanger(etat.dispo.filter((m) => m !== etat.mini || etat.dispo.length === 1), ctx.rand);
  etat.mini = etat.pile.shift();
  etat.vus.push(`mini|${etat.mini}`);
  etat.tirage = miniDe(etat.mini).creer(ctx.rand ?? Math.random);
  // Chacun est imposteur une fois avant que quelqu'un le soit deux fois.
  etat.sac = etat.sac.filter((p) => etat.ordre.includes(p));
  if (!etat.sac.length) { etat.sac = melanger(etat.ordre, ctx.rand); if (etat.sac.length > 1 && etat.sac[0] === etat.imposteur) etat.sac.push(etat.sac.shift()); }
  etat.imposteur = etat.sac.shift();
  etat.phase = 'jeu';
  if (!etat.local) etat.fin = ctx.maintenant + DUREE_JEU;
}

function verifierScores(etat, ctx) {
  const la = presents(etat.ordre, ctx);
  if (la.length && la.every((p) => p in etat.scores)) classer(etat, ctx);
}

function classer(etat, ctx) {
  for (const p of etat.ordre) etat.scores[p] ??= null; // pas joué à temps
  const c = pointsDePlace(Object.fromEntries(etat.ordre.map((p) => [p, etat.scores[p]])), miniDe(etat.mini).sens);
  etat.classement = c;
  etat.gains = Object.fromEntries(c.map((x) => [x.joueur, x.points]));
  for (const x of c) etat.points[x.joueur] = (etat.points[x.joueur] ?? 0) + x.points;
  etat.phase = 'vote';
  etat.fin = etat.local ? null : ctx.maintenant + DUREE_VOTE;
}

function verifierVotes(etat, ctx) {
  const la = presents(etat.ordre, ctx);
  if (la.length && la.every((p) => etat.votes[p])) depouiller(etat);
}

function depouiller(etat) {
  const i = etat.imposteur, votants = etat.ordre.filter((p) => p !== i), bons = votants.filter((p) => etat.votes[p] === i), part = partVol(etat);
  let vole = 0;
  for (const p of bons) { // on ne peut voler que ce qu'il a
    const n = Math.min(part, Math.max(0, etat.points[i]));
    etat.points[i] -= n; etat.points[p] += n; vole += n;
  }
  const echappe = bons.length < votants.length / 2;
  if (echappe) etat.points[i] += etat.reglages.bonus;
  etat.resultat = { imposteur: i, bons, part, vole, echappe, bonus: echappe ? etat.reglages.bonus : 0, votes: { ...etat.votes } };
  etat.historique.push({ mini: etat.mini, imposteur: i, gagnant: etat.classement[0].joueur, bons: bons.length });
  etat.phase = 'resultat';
  etat.fin = null;
}
