// Les phares du dépôt : 4 bus de couleur sont garés dans le dépôt plongé dans le noir. On allume ses phares depuis le bord :
// la lumière rebondit sur les bus et ressort ailleurs, de la couleur des bus touchés. Le premier qui retrouve où ils sont gagne (d'après Orapa Mine).
import { refuser, entier, faire, melanger } from './commun.js';

export const L = 8, H = 6, ENTREES = 2 * (L + H);
/** Les 4 bus : leur couleur (1 rouge, 2 jaune, 4 bleu, 8 blanc) et leurs cases [x, y, forme]. C : carré ; NO, NE, SE, SO : triangle, coin plein. */
export const PIECES = [
  { nom: 'rouge', c: 1, cases: [[0, 0, 'C'], [1, 0, 'SO']] },
  { nom: 'jaune', c: 2, cases: [[0, 0, 'SE'], [1, 0, 'SO']] },
  { nom: 'bleu', c: 4, cases: [[0, 0, 'C'], [0, 1, 'C'], [1, 1, 'C']] },
  { nom: 'blanc', c: 8, cases: [[0, 0, 'SO'], [0, 1, 'C'], [1, 1, 'SO']] },
];
/** Le nom et la teinte d'une lumière, selon les couleurs touchées. */
export function couleur(c) {
  const p = c & 7, blanc = c & 8;
  if (!c) return ['sans couleur', null];
  if (!p) return ['blanche', '#FFFFFF'];
  return blanc ? [['rose', 'jaune pâle', 'orange clair', 'bleu ciel', 'mauve', 'vert clair', 'grise'][p - 1], ['#F7A6B4', '#FFF0A0', '#FFC48A', '#9CC7FF', '#C9A3E8', '#A8E0A0', '#A3A3A3'][p - 1]]
    : [['rouge', 'jaune', 'orange', 'bleue', 'violette', 'verte', 'noire'][p - 1], ['#E0453A', '#FFD23F', '#F08A24', '#3D6FDB', '#8B4FC8', '#3CA03C', '#2A2A2A'][p - 1]];
}

const TOURNE = { C: 'C', NO: 'NE', NE: 'SE', SE: 'SO', SO: 'NO' };
/** Les cases d'un bus tourné r quarts de tour (sens des aiguilles d'une montre), ramenées en haut à gauche. */
export function forme(p, r = 0) {
  let cs = PIECES[p].cases.map(([x, y, t]) => [x, y, t]);
  for (let i = 0; i < ((r % 4) + 4) % 4; i++) cs = cs.map(([x, y, t]) => [-y, x, TOURNE[t]]);
  const mx = Math.min(...cs.map((c) => c[0])), my = Math.min(...cs.map((c) => c[1]));
  return cs.map(([x, y, t]) => [x - mx, y - my, t]);
}
/** Le dépôt rempli : 48 cases, null ou { t, c, p }. null si un bus dépasse ou en chevauche un autre. */
export function garer(plan) {
  const g = Array(L * H).fill(null);
  for (const { p, x, y, r } of plan) {
    for (const [dx, dy, t] of forme(p, r)) {
      const cx = x + dx, cy = y + dy;
      if (cx < 0 || cy < 0 || cx >= L || cy >= H || g[cy * L + cx]) return null;
      g[cy * L + cx] = { t, c: PIECES[p].c, p };
    }
  }
  return g;
}

const N = [0, -1], S = [0, 1], E = [1, 0], O = [-1, 0], COTES = { N, S, E, O };
const OUVERT = { SO: ['N', 'E'], SE: ['N', 'O'], NO: ['S', 'E'], NE: ['S', 'O'] };
/** D'où part la lumière de l'entrée e (1 à 28, dans le sens des aiguilles d'une montre depuis le coin en haut à gauche). */
export function depart(e) {
  if (e <= L) return { x: e - 1, y: -1, d: S };
  if (e <= L + H) return { x: L, y: e - L - 1, d: O };
  if (e <= 2 * L + H) return { x: L - 1 - (e - L - H - 1), y: H, d: N };
  return { x: -1, y: H - 1 - (e - 2 * L - H - 1), d: E };
}
const numero = (x, y) => (y < 0 ? x + 1 : x >= L ? L + 1 + y : y >= H ? L + H + 1 + (L - 1 - x) : 2 * L + H + 1 + (H - 1 - y));
/** Le trajet de la lumière : par où elle ressort, et les couleurs touchées. */
export function eclairer(g, e) {
  let { x, y, d } = depart(e), c = 0;
  for (let pas = 0; pas < 400; pas++) {
    x += d[0]; y += d[1];
    if (x < 0 || y < 0 || x >= L || y >= H) return { sortie: numero(x, y), c };
    const k = g[y * L + x];
    if (!k) continue;
    c |= k.c;
    const entre = d === S ? 'N' : d === N ? 'S' : d === E ? 'O' : 'E', ouvert = OUVERT[k.t];
    d = COTES[ouvert?.includes(entre) ? ouvert.find((s) => s !== entre) : entre]; // côté en biais : quart de tour ; côté droit : demi-tour
  }
  return { sortie: e, c };
}
/** Deux plans donnent-ils la même lumière partout ? */
const pareils = (a, b) => Array.from({ length: ENTREES }, (_, i) => i + 1).every((e) => { const x = eclairer(a, e), y = eclairer(b, e); return x.sortie === y.sortie && x.c === y.c; });

/** Un plan envoyé par un joueur : au plus un exemplaire de chaque bus, dans le dépôt, sans chevauchement. */
function lirePlan(plan) {
  if (!Array.isArray(plan) || plan.length > PIECES.length) refuser('Plan illisible.');
  const propre = plan.map((b) => ({ p: entier(b?.p, 0, PIECES.length - 1, -1), x: entier(b?.x, 0, L - 1, -1), y: entier(b?.y, 0, H - 1, -1), r: entier(b?.r, 0, 3, 0) }));
  if (propre.some((b) => b.p < 0 || b.x < 0 || b.y < 0) || new Set(propre.map((b) => b.p)).size !== propre.length) refuser('Plan illisible.');
  if (!garer(propre)) refuser('Un bus dépasse ou en chevauche un autre.');
  return propre;
}

export const phares = {
  id: 'phares',
  famille: 'Réflexion',
  nom: 'Les phares du dépôt',
  resume: 'Quatre bus de couleur sont garés dans le dépôt, dans le noir. Allumez vos phares depuis le bord : la lumière rebondit et ressort colorée. Le premier qui retrouve les bus gagne.',
  min: 2,
  max: 6,
  equipes: false,
  regles: [
    '## Le but',
    'Retrouver où sont garés les 4 bus du dépôt, et dans quel sens. Le premier qui donne le bon plan gagne.',
    '## Ce que tu as',
    'Le dépôt fait 8 cases sur 6, tout autour il y a 28 portes numérotées. Les 4 bus sont rouge, jaune, bleu et blanc. Leurs formes sont connues, mais pas leur place.',
    'Chacun a aussi son plan à lui, en secret, pour y placer les bus là où il pense qu’ils sont.',
    '## La lumière',
    'Depuis une porte, la lumière avance tout droit jusqu’à toucher un bus.',
    'Sur un côté droit, elle repart d’où elle vient. Sur un côté en biais, elle tourne d’un quart de tour.',
    'Elle prend la couleur de chaque bus touché, et les couleurs se mélangent : rouge et jaune donnent orange, rouge et bleu violet, jaune et bleu vert, les trois noir. Avec du blanc, c’est plus clair : rouge et blanc donnent rose.',
    'Si elle ne touche rien, elle ressort en face, sans couleur.',
    '## Comment on joue',
    'À ton tour, tu as deux choix : allumer tes phares à une porte, ou proposer ton plan.',
    'Allumer tes phares : touche une porte. Tout le monde voit par quelle porte la lumière ressort, et de quelle couleur. Exemple : « 3 → 17, orange » veut dire : entrée par la porte 3, sortie par la 17, en orange.',
    'Ton plan secret : sous le dépôt, place les 4 bus là où tu crois qu’ils sont. Personne ne le voit, et tu peux le changer quand tu veux, même quand ce n’est pas ton tour.',
    'Placer les bus : touche un bus sous le dépôt, il se pose tout de suite. Fais-le glisser avec le doigt pour le déplacer, touche-le pour le tourner. Les flèches le poussent d’une case.',
    'Pour t’aider, le jeu essaie chaque lumière déjà vue sur ton plan. Coche verte ✓ : sur ton plan, elle ressort par la même porte, de la même couleur. Croix rouge ✗ : ce n’est pas pareil, un de tes bus n’est pas au bon endroit ou pas dans le bon sens.',
    '## Gagner',
    'Proposer son plan se fait à son tour. S’il donne la même lumière que le vrai dépôt, à toutes les portes, tu gagnes.',
    'Sinon, tu ne peux plus proposer, mais tu continues à allumer des phares pour les autres.',
  ],

  reglages() { return {}; },
  vainqueurs: (etat) => (etat.gagnant ? [etat.gagnant] : []),

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 1) refuser('Il faut au moins un joueur.');
    const rand = ctx.rand ?? Math.random;
    let cache = null;
    while (!cache) { // les 4 bus au hasard, sans se chevaucher
      const plan = [];
      for (const p of melanger([0, 1, 2, 3], rand)) {
        for (let essai = 0; essai < 100; essai++) {
          const b = { p, r: Math.floor(rand() * 4), x: Math.floor(rand() * L), y: Math.floor(rand() * H) };
          if (garer([...plan, b])) { plan.push(b); break; }
        }
      }
      if (plan.length === PIECES.length) cache = plan.sort((a, b) => a.p - b.p);
    }
    return {
      jeu: 'phares', reglages: {}, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id),
      cache, rayons: [], tour: joueurs[0].id, rates: [], brouillons: {}, gagnant: null, phase: 'jeu', fin: null, vus: [],
    };
  },

  agir(etat, pid, a, ctx) {
    const aMoi = () => {
      if (etat.phase !== 'jeu') refuser('La partie est finie.');
      if (etat.tour !== pid) refuser('Ce n’est pas ton tour.');
    };
    faire({
      phare() {
        aMoi();
        const e = entier(a.e, 1, ENTREES, 0);
        if (!e) refuser('Choisis une porte.');
        const deja = etat.rayons.find((r) => r.e === e || r.sortie === e);
        if (deja) refuser(`Déjà connu : la lumière de la porte ${deja.e} ressort à la ${deja.sortie}.`);
        etat.rayons.push({ e, ...eclairer(garer(etat.cache), e), par: pid });
        suivant(etat);
      },
      plan() { // son plan à soi, n'importe quand
        if (!etat.ordre.includes(pid) || etat.phase !== 'jeu') return;
        etat.brouillons[pid] = lirePlan(a.plan);
      },
      proposer() {
        aMoi();
        if (etat.rates.includes(pid)) refuser('Tu as déjà raté ton plan.');
        const plan = etat.brouillons[pid] ?? [];
        if (plan.length < PIECES.length) refuser('Place d’abord les 4 bus sur ton plan.');
        if (pareils(garer(plan), garer(etat.cache))) { Object.assign(etat, { gagnant: pid, phase: 'fin', propose: { par: pid, ok: true } }); return; }
        etat.rates.push(pid); etat.propose = { par: pid, ok: false };
        suivant(etat);
      },
      forcer() { if (!ctx.hote) refuser('Seul l’hôte peut faire ça.'); if (etat.phase === 'jeu') suivant(etat); },
    }, a);
  },

  tic() { return false; },

  arriver(etat, joueur) { etat.joueurs.push({ id: joueur.id, nom: joueur.nom }); }, // on regarde jusqu'à la prochaine partie

  partir(etat, pid) {
    if (!etat.ordre.includes(pid) || etat.phase === 'fin') return;
    const tour = etat.tour === pid, i = etat.ordre.indexOf(pid);
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    if (!etat.ordre.length || etat.ordre.every((p) => etat.rates.includes(p))) { etat.phase = 'fin'; return; }
    if (tour) etat.tour = etat.ordre[i % etat.ordre.length];
  },

  vue(etat, pid) {
    const fini = etat.phase === 'fin', mien = etat.brouillons[pid] ?? [], g = garer(mien);
    return {
      jeu: 'phares', phase: etat.phase, local: etat.local, joueurs: etat.joueurs, moi: pid, ordre: etat.ordre, tour: etat.tour, rates: etat.rates, gagnant: etat.gagnant, propose: etat.propose ?? null,
      plan: mien, rayons: etat.rayons.map((r) => ({ ...r, ...(mien.length && { accord: (({ sortie, c }) => sortie === r.sortie && c === r.c)(eclairer(g, r.e)) }) })),
      cache: fini ? etat.cache : null, fin: null,
    };
  },
};

/** Au suivant, en sautant ceux qui ont raté leur plan, sauf si tout le monde l'a raté : alors c'est fini. */
function suivant(etat) {
  if (etat.ordre.every((p) => etat.rates.includes(p))) { etat.phase = 'fin'; return; }
  let i = etat.ordre.indexOf(etat.tour);
  // ceux qui ont raté jouent encore leurs tours de phares : on ne les saute pas
  i = (i + 1) % etat.ordre.length;
  etat.tour = etat.ordre[i];
}
