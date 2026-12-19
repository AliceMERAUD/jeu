// Le plan du réseau : chacun trace ses lignes de bus sur sa carte, avec les mêmes morceaux de route (d'après Railroad Ink).
// À chaque manche, 3 lots de 2 morceaux : chacun choisit le sien (comme Welcome To), donc les cartes ne se ressemblent pas.
// Tout le monde joue en même temps. Sur un seul téléphone, chacun joue la manche à son tour.
import { refuser, melanger, entier, faire, presents } from './commun.js';

export const COTE = 6, CASES = COTE * COTE, MANCHES = 12, LOTS = 3, PAR_MANCHE = 2;
/** Sorties d'un morceau : 1 haut, 2 droite, 4 bas, 8 gauche. */
export const MORCEAUX = { droit: 5, virage: 3, t: 7, croix: 15 };
const TIRAGE = [['droit', 0.3], ['virage', 0.35], ['t', 0.25], ['croix', 0.1]];
export const ARRETS = [{ nom: 'École', c: 'jaune' }, { nom: 'Gare', c: 'bleu' }, { nom: 'Plage', c: 'orange' }, { nom: 'Stade', c: 'violet' }];
export const POINTS = { paire: 6, arret: 1, morceau: 1, bout: -1, premier: 6, ensuite: 3 };
export const NB_OBJECTIFS = 3;

/** Les sorties d'un morceau tourné r quarts de tour dans le sens des aiguilles d'une montre. */
export const sorties = (t, r = 0) => { let m = MORCEAUX[t]; for (let i = 0; i < ((r % 4) + 4) % 4; i++) m = ((m << 1) | (m >> 3)) & 15; return m; };
const VOISIN = { 1: [-1, 0, 4], 2: [0, 1, 8], 4: [1, 0, 1], 8: [0, -1, 2] }; // direction → [ligne, colonne, sortie d'en face]

/** Le score d'une carte : paires reliées, arrêts desservis, morceaux du plus grand réseau, moins les bouts de route. grille : 36 cases, null ou { t, r }. arrets : [{ c: case, p: paire }]. */
export const compter = (grille, arrets) => analyser(grille, arrets).s;

/** La carte lue : sorties de chaque case (m), réseau de chaque case (rac), et le score (s). */
function analyser(grille, arrets) {
  const m = grille.map((x) => (x ? sorties(x.t, x.r) : 0)), parent = grille.map((_, i) => i);
  const racine = (i) => (parent[i] === i ? i : (parent[i] = racine(parent[i])));
  let bouts = 0;
  for (let i = 0; i < CASES; i++) {
    if (!m[i]) continue;
    const l = Math.floor(i / COTE), c = i % COTE;
    for (const d of [1, 2, 4, 8]) {
      if (!(m[i] & d)) continue;
      const [dl, dc, face] = VOISIN[d], nl = l + dl, nc = c + dc, j = nl * COTE + nc;
      if (nl < 0 || nl >= COTE || nc < 0 || nc >= COTE || !(m[j] & face)) bouts++;
      else parent[racine(i)] = racine(j);
    }
  }
  const taille = {};
  for (let i = 0; i < CASES; i++) if (m[i]) taille[racine(i)] = (taille[racine(i)] ?? 0) + 1;
  const grand = Math.max(0, ...Object.values(taille)), desservis = arrets.filter((a) => m[a.c]).length;
  const paires = ARRETS.map((_, p) => arrets.filter((a) => a.p === p)).filter((l) => l.length === 2).filter(([a, b]) => m[a.c] && m[b.c] && racine(a.c) === racine(b.c)).length;
  const rac = m.map((x, i) => (x ? racine(i) : null));
  return { m, rac, s: { paires, desservis, grand, bouts, total: paires * POINTS.paire + desservis * POINTS.arret + grand * POINTS.morceau + bouts * POINTS.bout } };
}

const colonne = (rac, c) => new Set(rac.filter((r, i) => r !== null && i % COTE === c));
const pleine = (m, cases) => cases.every((i) => m[i]);
/** Les objectifs communs : 3 tirés par partie. Le premier à en remplir un gagne 6 points, les suivants 3. */
export const OBJECTIFS = {
  coins: { nom: 'Les 4 coins', detail: 'Une route dans les 4 coins de la carte.', ok: ({ m }) => pleine(m, [0, COTE - 1, CASES - COTE, CASES - 1]) },
  centre: { nom: 'Le centre-ville', detail: 'Une route sur les 4 cases du milieu.', ok: ({ m }) => pleine(m, [14, 15, 20, 21]) },
  paires: { nom: 'Deux lignes', detail: 'Deux paires d’arrêts de même couleur reliées.', ok: ({ s }) => s.paires >= 2 },
  arrets: { nom: 'Tous les arrêts', detail: 'Une route passe sur les 8 arrêts.', ok: ({ s }) => s.desservis >= 8 },
  traversee: { nom: 'La traversée', detail: 'Un même réseau va du bord gauche au bord droit.', ok: ({ rac }) => { const d = colonne(rac, COTE - 1); return [...colonne(rac, 0)].some((r) => d.has(r)); } },
  grand: { nom: 'Le grand réseau', detail: '12 morceaux reliés entre eux.', ok: ({ s }) => s.grand >= 12 },
  avenue: { nom: 'La grande avenue', detail: 'Une rangée ou une colonne remplie de routes.', ok: ({ m }) => Array.from({ length: COTE }, (_, i) => i).some((i) => pleine(m, Array.from({ length: COTE }, (_, j) => i * COTE + j)) || pleine(m, Array.from({ length: COTE }, (_, j) => j * COTE + i))) },
  ferme: { nom: 'Zéro cul-de-sac', detail: 'Au moins 8 morceaux posés, et aucun bout de route.', ok: ({ m, s }) => m.filter(Boolean).length >= 8 && s.bouts === 0 },
};

/** Les points d'objectifs d'un joueur : 6 s'il l'a rempli à la première manche où quelqu'un l'a rempli, 3 s'il l'a rempli plus tard. */
function bonus(etat, p) {
  return (etat.objectifs ?? []).reduce((n, id) => {
    const quand = etat.reussis?.[p]?.[id];
    if (!quand) return n;
    const premier = Math.min(...Object.values(etat.reussis).map((r) => r[id] ?? Infinity));
    return n + (quand === premier ? POINTS.premier : POINTS.ensuite);
  }, 0);
}
/** Le score complet d'un joueur : sa carte, plus ses objectifs. */
export function scoreDe(etat, p) {
  const s = compter(etat.grilles[p], etat.arrets), objectifs = bonus(etat, p);
  return { ...s, objectifs, total: s.total + objectifs };
}

export const reseau = {
  id: 'reseau',
  famille: 'Réflexion',
  nom: 'Le plan du réseau',
  resume: 'À chaque manche, choisis un lot de morceaux de route parmi 3 et trace tes lignes de bus sur ta carte. Reliez les arrêts, sans laisser de route qui ne mène nulle part.',
  min: 2,
  max: 16,
  equipes: false,
  regles: [
    '## Le but',
    'Construire le meilleur réseau de bus sur ta carte de la ville. Tout le monde joue en même temps, avec les mêmes morceaux de route.',
    '## Comment on joue',
    'Ta carte a 36 cases. Les 8 arrêts sont les mêmes pour tout le monde : 4 paires de couleurs, l’école, la gare, la plage et le stade.',
    'À chaque manche, le jeu propose 3 lots de 2 morceaux de route : ligne droite, virage, carrefour en T ou en croix. Les lots sont les mêmes pour tout le monde.',
    'Chacun choisit le lot qui l’arrange, en secret. Plusieurs joueurs peuvent prendre le même.',
    'Pose tes 2 morceaux sur des cases vides, où tu veux. Tant que tu n’as pas validé, touche un morceau posé pour le choisir : touche-le encore pour le tourner, ou touche une case vide pour le déplacer.',
    'Quand tout le monde a validé, on passe à la manche suivante. La partie dure 12 manches.',
    'Sur un seul téléphone, chacun joue la manche à son tour, avec les mêmes morceaux, puis passe le téléphone.',
    '## Les objectifs',
    'Chaque partie a 3 objectifs communs, tirés au hasard : par exemple une route dans les 4 coins, ou un réseau qui traverse la ville de gauche à droite.',
    'C’est une course : le premier à remplir un objectif gagne 6 points. Ceux qui le remplissent plus tard ne gagnent que 3 points.',
    'On regarde les objectifs à la fin de chaque manche. Si plusieurs joueurs en remplissent un dans la même manche, ils gagnent tous les 6 points. Un objectif rempli est gagné pour de bon.',
    'Tu vois quand les autres en ont rempli un.',
    '## Les points',
    '+6 par paire d’arrêts de même couleur reliés par la route.',
    '+1 par arrêt où passe une route.',
    '+1 par morceau de ton plus grand réseau : le plus grand groupe de routes reliées entre elles.',
    '−1 par bout de route qui ne mène nulle part : vers le bord, vers une case vide, ou vers un morceau qui ne continue pas.',
    '+6 ou +3 par objectif rempli.',
    'Ton score s’affiche pendant la partie. Le meilleur réseau gagne. À égalité de points, celui qui a le moins de bouts de route gagne.',
  ],

  reglages() { return {}; },
  vainqueurs(etat) { // le meilleur réseau gagne, même avec un score négatif ; à égalité, le moins de bouts de route
    const [premier] = classer(etat);
    return premier ? etat.ordre.filter((p) => egaux(scoreDe(etat, p), scoreDe(etat, premier))) : [];
  },

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 1) refuser('Il faut au moins un joueur.');
    const rand = ctx.rand ?? Math.random, cases = melanger(Array.from({ length: CASES }, (_, i) => i), rand);
    const arrets = [];
    for (const c of cases) { // deux arrêts de la même paire ne se touchent jamais
      const p = Math.floor(arrets.length / 2);
      if (p >= ARRETS.length) break;
      const autre = arrets.find((a) => a.p === p);
      if (autre && Math.abs(Math.floor(autre.c / COTE) - Math.floor(c / COTE)) + Math.abs((autre.c % COTE) - (c % COTE)) < 3) continue;
      arrets.push({ c, p });
    }
    const etat = {
      jeu: 'reseau', reglages: {}, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id),
      arrets, grilles: Object.fromEntries(joueurs.map((j) => [j.id, Array(CASES).fill(null)])), manche: 0,
      objectifs: melanger(Object.keys(OBJECTIFS), rand).slice(0, NB_OBJECTIFS), reussis: Object.fromEntries(joueurs.map((j) => [j.id, {}])), manches: MANCHES, fin: null, vus: [],
    };
    mancheSuivante(etat, rand);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    const g = etat.grilles[pid], fait = etat.valides?.includes(pid);
    const c = entier(a.c, 0, CASES - 1, -1), ici = g?.[c], mien = ici && ici.m === etat.manche;
    const ouvert = () => { if (etat.phase !== 'jeu' || !g) refuser('La manche est finie.'); if (fait) refuser('Tu as déjà validé cette manche.'); };
    faire({
      poser() {
        ouvert();
        const k = entier(a.k, 0, PAR_MANCHE - 1, -1), lot = etat.lots[pid];
        if (lot === undefined) refuser('Choisis d’abord un lot.');
        if (k < 0 || c < 0) refuser('Choisis un morceau et une case.');
        if (ici) refuser('Cette case est déjà prise.');
        if (g.some((x) => x?.m === etat.manche && x.k === k)) refuser('Ce morceau est déjà posé.');
        g[c] = { t: etat.tirage[lot][k], r: entier(a.r, 0, 3, 0), m: etat.manche, k };
      },
      choisir() { // on peut changer de lot tant qu'aucun morceau n'est posé
        ouvert();
        const l = entier(a.l, 0, LOTS - 1, -1);
        if (l < 0) refuser('Ce lot n’existe pas.');
        if (posesDe(etat, pid)) refuser('Reprends tes morceaux pour changer de lot.');
        etat.lots[pid] = l;
      },
      deplacer() {
        ouvert();
        const vers = entier(a.vers, 0, CASES - 1, -1);
        if (!mien) refuser('Tu ne peux déplacer que les morceaux de cette manche.');
        if (vers < 0 || g[vers]) refuser('Cette case est déjà prise.');
        g[vers] = ici; g[c] = null;
      },
      tourner() { ouvert(); if (!mien) refuser('Tu ne peux tourner que les morceaux de cette manche.'); ici.r = (ici.r + 1) % 4; },
      reprendre() { ouvert(); if (!mien) refuser('Ce morceau est posé pour de bon.'); g[c] = null; },
      valider() {
        ouvert();
        if (posesDe(etat, pid) < PAR_MANCHE && g.some((x) => !x)) refuser(etat.lots[pid] === undefined ? 'Choisis un lot d’abord.' : 'Pose tes 2 morceaux d’abord.');
        etat.valides.push(pid);
        verifier(etat, ctx);
      },
      forcer() { // l'hôte n'attend plus personne : les morceaux pas posés sont perdus
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'jeu') { etat.valides = [...etat.ordre]; verifier(etat, ctx); }
      },
    }, a);
  },

  tic(etat, ctx) { const avant = etat.manche + etat.phase; if (etat.phase === 'jeu' && !etat.local) verifier(etat, ctx); return etat.manche + etat.phase !== avant; },

  arriver(etat, joueur) { etat.joueurs.push({ id: joueur.id, nom: joueur.nom }); }, // on regarde jusqu'à la prochaine partie

  partir(etat, pid, ctx) {
    if (!etat.ordre.includes(pid) || etat.phase === 'fin') return;
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    if (!etat.ordre.length) { etat.phase = 'fin'; return; }
    verifier(etat, ctx);
  },

  vue(etat, pid) {
    const fini = etat.phase === 'fin', score = (p) => scoreDe(etat, p), carte = etat.grilles[pid] && analyser(etat.grilles[pid], etat.arrets);
    return {
      jeu: 'reseau', phase: etat.phase, local: etat.local, joueurs: etat.joueurs, moi: pid, ordre: etat.ordre, manche: etat.manche, manches: etat.manches,
      tirage: etat.tirage, lot: etat.lots[pid] ?? null, arrets: etat.arrets, grille: etat.grilles[pid] ?? null, score: etat.grilles[pid] ? score(pid) : null,
      valide: etat.valides.includes(pid), fin: null,
      // Pour chaque objectif : qui l'a rempli et à quelle manche, et si ma carte le remplit déjà (compté à la fin de la manche).
      objectifs: (etat.objectifs ?? []).map((id) => ({ id, nom: OBJECTIFS[id].nom, detail: OBJECTIFS[id].detail, par: Object.fromEntries(Object.entries(etat.reussis).filter(([, r]) => r[id]).map(([p, r]) => [p, r[id]])), rempli: !!carte && OBJECTIFS[id].ok(carte) })),
      autres: etat.ordre.map((p) => ({ id: p, valide: etat.valides.includes(p), total: score(p).total, ...(fini && { grille: etat.grilles[p], detail: score(p) }) })),
    };
  },
};

const posesDe = (etat, pid) => etat.grilles[pid].filter((x) => x?.m === etat.manche).length;
const egaux = (a, b) => a.total === b.total && a.bouts === b.bouts;
/** Du meilleur au moins bon : les points, puis le moins de bouts de route. */
export const classer = (etat) => [...etat.ordre].sort((a, b) => { const x = scoreDe(etat, a), y = scoreDe(etat, b); return y.total - x.total || x.bouts - y.bouts; });

function mancheSuivante(etat, rand = Math.random) {
  etat.manche++;
  const morceau = () => { let x = rand(); for (const [t, p] of TIRAGE) { if ((x -= p) < 0) return t; } return 'droit'; };
  etat.tirage = [];
  for (let essai = 0; etat.tirage.length < LOTS; essai++) { // 3 lots différents
    const lot = [morceau(), morceau()], cle = [...lot].sort().join();
    if (essai > 50 || !etat.tirage.some((l) => [...l].sort().join() === cle)) etat.tirage.push(lot);
  }
  etat.lots = {};
  etat.valides = [];
  etat.phase = 'jeu';
}

function verifier(etat, ctx) {
  const la = etat.local ? etat.ordre : presents(etat.ordre, ctx);
  if (!la.length || !la.every((p) => etat.valides.includes(p))) return;
  noterObjectifs(etat);
  if (etat.manche >= etat.manches) { etat.phase = 'fin'; return; }
  mancheSuivante(etat, ctx.rand);
}

/** Fin de manche : les objectifs remplis sont notés avec le numéro de la manche, pour de bon. */
function noterObjectifs(etat) {
  for (const p of etat.ordre) {
    const carte = analyser(etat.grilles[p], etat.arrets), r = (etat.reussis[p] ??= {});
    for (const id of etat.objectifs ?? []) if (!r[id] && OBJECTIFS[id].ok(carte)) r[id] = etat.manche;
  }
}
