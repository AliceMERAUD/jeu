// L'imposteur a triché : des mini-jeux, une aide secrète pour une seule personne, puis un vote.
import { MINIS, miniDe } from './minis.js';
import { refuser, entier, melanger, nouveautes, presents, faire, meilleurs } from './commun.js';

const DUREE_CARTE = 45_000, DECOMPTE = 3_000, DUREE_JEU = 100_000, DUREE_VOTE = 45_000;
/** Écart entre deux places, points du dernier, et ce qu'un vote peut prendre : on ne perd jamais plus que ce que le mini-jeu vient de rapporter. */
export const PAS = 10;
/** Sur les 10 points d'un vote faux, ce qui console la personne accusée à tort. Le reste va à l'imposteur. */
export const CONSOLATION = 3;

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
    'Le mini-jeu classe tout le monde. Le dernier gagne 10 points, l’avant-dernier 20, et ainsi de suite. À 4, ça donne 40, 30, 20 et 10. À score égal, le plus rapide passe devant.',
    'Ensuite, tout le monde vote : qui avait l’aide ? L’imposteur vote aussi, pour ne pas se trahir.',
    'Si tu trouves l’imposteur, tu lui voles 10 points. Si tu te trompes, tu en perds 10 : 7 pour l’imposteur, et 3 pour la personne que tu as accusée à tort. Si tu ne votes pas, les 10 vont à l’imposteur.',
    'Avec chacun son téléphone, vous démarrez tous en même temps et vous voyez les autres avancer en haut de l’écran.',
    'Un vote ne te prend jamais plus que ce que le mini-jeu vient de te rapporter.',
    'L’imposteur a donc intérêt à bien jouer… mais pas trop. Chacun l’est aussi souvent que les autres.',
  ],

  reglages(r = {}) {
    const jeux = Array.isArray(r.jeux) ? MINIS.map((m) => m.id).filter((m) => r.jeux.includes(m)) : [];
    return { tours: entier(r.tours, 1, 4, 1), jeux }; // tours : combien de fois chacun est imposteur
  },

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 3) refuser('Il faut au moins 3 joueurs.');
    const s = this.reglages(reglages), dispo = s.jeux.length >= 3 ? s.jeux : MINIS.map((m) => m.id);
    const etat = {
      jeu: 'imposteur', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id), points: {}, trouves: {}, premiers: {}, manche: 0, historique: [], vus: [],
      pile: nouveautes(dispo.map((m) => `mini|${m}`), ctx.vus, ctx.rand).map((m) => m.slice(5)), dispo, sac: [], attente: [], fin: null,
    };
    // L'ordre des imposteurs est tiré d'avance : autant de fois chacun, jamais deux fois de suite.
    for (let k = 0; k < s.tours; k++) { const t = melanger(etat.ordre, ctx.rand); if (t[0] === etat.sac.at(-1)) t.push(t.shift()); etat.sac.push(...t); }
    nouvelleManche(etat, ctx);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    const joue = etat.ordre.includes(pid), m = etat.mini && miniDe(etat.mini);
    faire({
      pret() {
        if (etat.phase !== 'jeu' || etat.local || etat.depart || !joue || a.manche !== etat.manche || etat.prets.includes(pid)) return;
        etat.prets.push(pid);
        verifierPrets(etat, ctx);
      },
      score() {
        if (etat.phase !== 'jeu' || a.manche !== etat.manche || !joue || pid in etat.scores) return;
        const x = Number(a.valeur), d = Number(a.depart), net = (v, min, max) => Math.round(Math.min(max, Math.max(min, v)) * 1000) / 1000;
        // valeur : le score. depart : ce qui départage deux scores égaux, le plus petit gagne (presque toujours un temps).
        etat.scores[pid] = a.valeur != null && Number.isFinite(x) ? { v: net(x, m.min, m.max), d: Number.isFinite(d) ? net(d, 0, 1e6) : 1e6 } : null;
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
        if (etat.phase === 'jeu' && !etat.local && !etat.depart) donnerDepart(etat, ctx); else if (etat.phase === 'jeu') classer(etat, ctx); else if (etat.phase === 'vote') depouiller(etat); else if (etat.phase === 'resultat') nouvelleManche(etat, ctx);
      },
    }, a);
  },

  tic(etat, ctx) {
    const avant = etat.phase, parti = etat.depart;
    if (etat.local) return false;
    if (etat.phase === 'jeu' && !etat.depart) { if (ctx.maintenant >= etat.fin) donnerDepart(etat, ctx); else verifierPrets(etat, ctx); } else if (etat.phase === 'jeu') { if (ctx.maintenant >= etat.fin) classer(etat, ctx); else verifierScores(etat, ctx); } else if (etat.phase === 'vote') { if (ctx.maintenant >= etat.fin) depouiller(etat); else verifierVotes(etat, ctx); }
    return etat.phase !== avant || etat.depart !== parti;
  },

  arriver(etat, j, ctx) {
    etat.joueurs.push({ id: j.id, nom: j.nom }); etat.attente.push(j.id);
    if (etat.phase !== 'fin') etat.sac.splice(Math.floor((ctx?.rand ?? Math.random)() * (etat.sac.length + 1)), 0, j.id); // lui aussi sera imposteur
  },

  partir(etat, pid, ctx) {
    etat.attente = etat.attente.filter((p) => p !== pid);
    etat.sac = etat.sac.filter((p) => p !== pid);
    if (!etat.ordre.includes(pid) || etat.phase === 'fin') return;
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    for (const p of Object.keys(etat.votes)) if (p === pid || etat.votes[p] === pid) delete etat.votes[p];
    if (etat.ordre.length + etat.attente.length < 3) Object.assign(etat, { phase: 'fin', fin: null, motif: 'Il ne reste plus assez de joueurs.' });
    else if (pid === etat.imposteur && etat.phase !== 'resultat') { // manche annulée, sans points
      if (etat.phase === 'vote') { for (const [p, n] of Object.entries(etat.gains)) etat.points[p] -= n; if (etat.classement[0].score !== null) etat.premiers[etat.classement[0].joueur]--; }
      etat.manche--;
      nouvelleManche(etat, ctx);
    }
  },
  vainqueurs: (etat) => meilleurs(etat.ordre, rangs(etat)),

  vue(etat, pid) {
    const { phase, fin, local, joueurs, ordre, points, manche, mini, historique, motif } = etat, joue = ordre.includes(pid);
    const v = { jeu: 'imposteur', phase, fin, local, moi: pid, joueurs, ordre, points, manche, total: manche + etat.sac.length, mini, motif, historique, vol: PAS, rangs: rangs(etat), role: joue ? 'joueur' : 'spectateur' };
    if (phase === 'jeu') {
      Object.assign(v, { ontFini: Object.keys(etat.scores), prets: etat.prets, depart: etat.depart });
      if (joue) Object.assign(v, { tirage: etat.tirage, aide: pid === etat.imposteur });
    }
    if (phase === 'vote' || phase === 'resultat') Object.assign(v, { classement: etat.classement, gains: etat.gains });
    if (phase === 'vote') Object.assign(v, { ontVote: Object.keys(etat.votes), monVote: etat.votes[pid] ?? null });
    if (phase === 'vote' && joue) v.aide = pid === etat.imposteur;
    if (phase === 'resultat') v.resultat = etat.resultat;
    return v;
  },
};

/** Classement général : les points, puis le nombre d'imposteurs démasqués, puis le nombre de premières places. */
const rangs = (etat) => Object.fromEntries(etat.ordre.map((p) => [p, (etat.points[p] ?? 0) * 1e4 + (etat.trouves[p] ?? 0) * 100 + (etat.premiers[p] ?? 0)]));

/** Classe tout le monde, sans ex aequo : score, puis départage, puis l'ordre de ids (tiré au sort). 10 points au dernier, 10 de plus par place. Pas joué : 0. */
export function pointsDePlace(scores, sens, ids = Object.keys(scores)) {
  const signe = sens === 'haut' ? -1 : 1, n = ids.length;
  return [...ids].sort((a, b) => {
    const x = scores[a], y = scores[b];
    return !x || !y ? (x ? -1 : y ? 1 : 0) : signe * (x.v - y.v) || x.d - y.d;
  }).map((p, i) => ({ joueur: p, score: scores[p]?.v ?? null, place: i + 1, points: scores[p] ? PAS * (n - i) : 0 }));
}

function nouvelleManche(etat, ctx) {
  etat.ordre.push(...etat.attente);
  etat.attente = [];
  Object.assign(etat, { scores: {}, votes: {}, gains: {}, classement: null, resultat: null, fin: null, prets: [], depart: null });
  if (!etat.sac.length) { etat.phase = 'fin'; return; }
  etat.manche++;
  if (!etat.pile.length) etat.pile = melanger(etat.dispo.filter((m) => m !== etat.mini || etat.dispo.length === 1), ctx.rand);
  etat.mini = etat.pile.shift();
  etat.vus.push(`mini|${etat.mini}`);
  etat.tirage = miniDe(etat.mini).creer(ctx.rand ?? Math.random);
  // Le prochain imposteur qui est bien là. Si tous les suivants sont déconnectés, on garde l'ordre prévu.
  const la = presents(etat.sac, ctx);
  [etat.imposteur] = etat.sac.splice(la.length ? etat.sac.indexOf(la[0]) : 0, 1);
  etat.phase = 'jeu';
  if (!etat.local) etat.fin = ctx.maintenant + DUREE_CARTE; // au-delà, on part sans attendre les distraits
}

/** Chacun son téléphone : tout le monde démarre ensemble, pour se voir avancer. */
function verifierPrets(etat, ctx) {
  const la = presents(etat.ordre, ctx);
  if (la.length && la.every((p) => etat.prets.includes(p))) donnerDepart(etat, ctx);
}
function donnerDepart(etat, ctx) { etat.depart = ctx.maintenant + DECOMPTE; etat.fin = etat.depart + DUREE_JEU; }

function verifierScores(etat, ctx) {
  const la = presents(etat.ordre, ctx);
  if (la.length && la.every((p) => p in etat.scores)) classer(etat, ctx);
}

function classer(etat, ctx) {
  for (const p of etat.ordre) etat.scores[p] ??= null; // pas joué à temps
  const c = pointsDePlace(etat.scores, miniDe(etat.mini).sens, melanger(etat.ordre, ctx.rand));
  etat.classement = c;
  etat.gains = Object.fromEntries(c.map((x) => [x.joueur, x.points]));
  for (const x of c) etat.points[x.joueur] = (etat.points[x.joueur] ?? 0) + x.points;
  if (c[0].score !== null) etat.premiers[c[0].joueur] = (etat.premiers[c[0].joueur] ?? 0) + 1;
  etat.phase = 'vote';
  etat.fin = etat.local ? null : ctx.maintenant + DUREE_VOTE;
}

function verifierVotes(etat, ctx) {
  const la = presents(etat.ordre, ctx);
  if (la.length && la.every((p) => etat.votes[p])) depouiller(etat);
}

function depouiller(etat) {
  const i = etat.imposteur, votants = etat.ordre.filter((p) => p !== i), bons = votants.filter((p) => etat.votes[p] === i), joue = !!etat.scores[i];
  const vote = Object.fromEntries(etat.ordre.map((p) => [p, 0])), accuses = {}; // accuses : points reçus pour avoir été accusé à tort
  let perdu = 0, vole = 0;
  for (const p of votants) {
    if (bons.includes(p)) { vote[p] = PAS; perdu += PAS; etat.trouves[p] = (etat.trouves[p] ?? 0) + 1; } else if (joue) {
      const n = Math.min(PAS, etat.gains[p] ?? 0), c = etat.votes[p], part = c && n ? CONSOLATION : 0;
      vote[p] = -n; vole += n - part;
      if (part) accuses[c] = (accuses[c] ?? 0) + part;
    } // un imposteur qui n'a pas joué ne vole rien
  }
  vote[i] = vole - Math.min(perdu, (etat.gains[i] ?? 0) + vole); // il peut tout rendre, mais jamais plus que ce que la manche lui a rapporté
  for (const p of etat.ordre) etat.points[p] = (etat.points[p] ?? 0) + vote[p] + (accuses[p] ?? 0);
  etat.resultat = { imposteur: i, bons, vote, accuses, joue, votes: { ...etat.votes } };
  etat.historique.push({ mini: etat.mini, imposteur: i, gagnant: etat.classement[0].joueur, bons: bons.length });
  etat.phase = 'resultat';
  etat.fin = null;
}
