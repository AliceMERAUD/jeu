// Le plan du réseau : chacun trace ses lignes de bus sur sa carte, avec les mêmes morceaux de route (d'après Railroad Ink).
// Tout le monde joue en même temps. Sur un seul téléphone, chacun joue la manche à son tour.
import { refuser, melanger, entier, faire, presents } from './commun.js';

export const COTE = 6, CASES = COTE * COTE, MANCHES = 8, PAR_MANCHE = 3;
/** Sorties d'un morceau : 1 haut, 2 droite, 4 bas, 8 gauche. */
export const MORCEAUX = { droit: 5, virage: 3, t: 7, croix: 15 };
const TIRAGE = [['droit', 0.3], ['virage', 0.35], ['t', 0.25], ['croix', 0.1]];
export const ARRETS = [{ nom: 'École', c: 'jaune' }, { nom: 'Gare', c: 'bleu' }, { nom: 'Plage', c: 'orange' }, { nom: 'Stade', c: 'violet' }];
export const POINTS = { paire: 6, arret: 1, morceau: 1, bout: -1 };

/** Les sorties d'un morceau tourné r quarts de tour dans le sens des aiguilles d'une montre. */
export const sorties = (t, r = 0) => { let m = MORCEAUX[t]; for (let i = 0; i < ((r % 4) + 4) % 4; i++) m = ((m << 1) | (m >> 3)) & 15; return m; };
const VOISIN = { 1: [-1, 0, 4], 2: [0, 1, 8], 4: [1, 0, 1], 8: [0, -1, 2] }; // direction → [ligne, colonne, sortie d'en face]

/** Le score d'une carte : paires reliées, arrêts desservis, morceaux du plus grand réseau, moins les bouts de route. grille : 36 cases, null ou { t, r }. arrets : [{ c: case, p: paire }]. */
export function compter(grille, arrets) {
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
  return { paires, desservis, grand, bouts, total: paires * POINTS.paire + desservis * POINTS.arret + grand * POINTS.morceau + bouts * POINTS.bout };
}

export const reseau = {
  id: 'reseau',
  famille: 'Réflexion',
  nom: 'Le plan du réseau',
  resume: 'Tout le monde reçoit les mêmes morceaux de route et trace ses lignes de bus sur sa carte. Reliez les arrêts, sans laisser de route qui ne mène nulle part.',
  min: 2,
  max: 16,
  equipes: false,
  regles: [
    '## Le but',
    'Construire le meilleur réseau de bus sur ta carte de la ville. Tout le monde joue en même temps, avec les mêmes morceaux de route.',
    '## Comment on joue',
    'Ta carte a 36 cases. Les 8 arrêts sont les mêmes pour tout le monde : 4 paires de couleurs, l’école, la gare, la plage et le stade.',
    'À chaque manche, le jeu tire 3 morceaux de route : ligne droite, virage, carrefour en T ou en croix. Tout le monde reçoit les mêmes.',
    'Pose les 3 morceaux sur des cases vides, où tu veux. Touche un morceau posé pour le tourner ou le reprendre, tant que tu n’as pas validé.',
    'Quand tout le monde a validé, on passe à la manche suivante. La partie dure 8 manches.',
    'Sur un seul téléphone, chacun joue la manche à son tour, avec les mêmes morceaux, puis passe le téléphone.',
    '## Les points',
    '+6 par paire d’arrêts de même couleur reliés par la route.',
    '+1 par arrêt où passe une route.',
    '+1 par morceau de ton plus grand réseau : le plus grand groupe de routes reliées entre elles.',
    '−1 par bout de route qui ne mène nulle part : vers le bord, vers une case vide, ou vers un morceau qui ne continue pas.',
    'Ton score s’affiche pendant la partie. Le meilleur réseau gagne.',
  ],

  reglages() { return {}; },
  vainqueurs(etat) { // le meilleur réseau gagne, même avec un score négatif
    const t = Object.fromEntries(etat.ordre.map((p) => [p, compter(etat.grilles[p], etat.arrets).total])), max = Math.max(...Object.values(t));
    return etat.ordre.filter((p) => t[p] === max);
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
      arrets, grilles: Object.fromEntries(joueurs.map((j) => [j.id, Array(CASES).fill(null)])), manche: 0, manches: MANCHES, fin: null, vus: [],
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
        const k = entier(a.k, 0, PAR_MANCHE - 1, -1);
        if (k < 0 || c < 0) refuser('Choisis un morceau et une case.');
        if (ici) refuser('Cette case est déjà prise.');
        if (g.some((x) => x?.m === etat.manche && x.k === k)) refuser('Ce morceau est déjà posé.');
        g[c] = { t: etat.tirage[k], r: entier(a.r, 0, 3, 0), m: etat.manche, k };
      },
      tourner() { ouvert(); if (!mien) refuser('Tu ne peux tourner que les morceaux de cette manche.'); ici.r = (ici.r + 1) % 4; },
      reprendre() { ouvert(); if (!mien) refuser('Ce morceau est posé pour de bon.'); g[c] = null; },
      valider() {
        ouvert();
        if (posesDe(etat, pid) < PAR_MANCHE && g.some((x) => !x)) refuser('Pose tes 3 morceaux d’abord.');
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
    const fini = etat.phase === 'fin', score = (p) => compter(etat.grilles[p], etat.arrets);
    return {
      jeu: 'reseau', phase: etat.phase, local: etat.local, joueurs: etat.joueurs, moi: pid, ordre: etat.ordre, manche: etat.manche, manches: etat.manches,
      tirage: etat.tirage, arrets: etat.arrets, grille: etat.grilles[pid] ?? null, score: etat.grilles[pid] ? score(pid) : null,
      valide: etat.valides.includes(pid), fin: null,
      autres: etat.ordre.map((p) => ({ id: p, valide: etat.valides.includes(p), total: score(p).total, ...(fini && { grille: etat.grilles[p], detail: score(p) }) })),
    };
  },
};

const posesDe = (etat, pid) => etat.grilles[pid].filter((x) => x?.m === etat.manche).length;

function mancheSuivante(etat, rand = Math.random) {
  etat.manche++;
  etat.tirage = Array.from({ length: PAR_MANCHE }, () => { let x = rand(); for (const [t, p] of TIRAGE) { if ((x -= p) < 0) return t; } return 'droit'; });
  etat.valides = [];
  etat.phase = 'jeu';
}

function verifier(etat, ctx) {
  const la = etat.local ? etat.ordre : presents(etat.ordre, ctx);
  if (!la.length || !la.every((p) => etat.valides.includes(p))) return;
  if (etat.manche >= etat.manches) { etat.phase = 'fin'; return; }
  mancheSuivante(etat, ctx.rand);
}
