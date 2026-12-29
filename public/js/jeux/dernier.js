// Le dernier arrêt : tout le monde pose une carte en même temps, et elles se rangent sur 4 lignes de bus.
// Celui qui pose la 6e carte d'une ligne ramasse les 5 autres, et leurs amendes (d'après 6 qui prend).
import { refuser, melanger, entier, faire, presents } from './commun.js';

export const LIGNES = 4, PLEINE = 5, MAIN = 10, CARTES = 104, LIMITE = 66;
/** Les amendes d'une carte : 55 en vaut 7, les doubles (11, 22…) 5, les dizaines 3, les 5 2, les autres 1. */
export const amendes = (n) => (n === 55 ? 7 : n % 11 === 0 ? 5 : n % 10 === 0 ? 3 : n % 5 === 0 ? 2 : 1);
const somme = (cartes) => cartes.reduce((s, n) => s + amendes(n), 0);

export const dernier = {
  id: 'dernier',
  famille: 'Réflexion',
  nom: 'Le dernier arrêt',
  resume: 'Tout le monde pose une carte en même temps, et elles se rangent sur 4 lignes de bus. Poser la 6e carte d’une ligne, c’est ramasser les autres… et leurs amendes.',
  min: 2,
  max: 10,
  equipes: false,
  regles: [
    '## Le but',
    'Ramasser le moins d’amendes possible. Les amendes, ce sont les petits points rouges en bas des cartes.',
    '## Ce que tu as',
    'Les cartes vont de 1 à 104. Chacun en reçoit 10, et 4 cartes ouvrent les 4 lignes de bus.',
    'Presque toutes les cartes valent 1 amende. Les 5 (5, 15, 25…) en valent 2, les dizaines 3, les doubles (11, 22, 33…) 5, et le 55 en vaut 7.',
    '## Comment on joue',
    'À chaque tour, tout le monde choisit une carte en secret. Quand tout le monde a choisi, on les montre.',
    'Les cartes se rangent une par une, de la plus petite à la plus grande.',
    'Chaque carte va au bout de la ligne qui finit par le nombre le plus proche en dessous d’elle. Exemple : les lignes finissent par 12, 30 et 47. Ton 35 va derrière le 30.',
    'Une ligne a 5 cartes au plus. Si ta carte est la 6e, tu ramasses les 5 cartes de la ligne, et ta carte ouvre une nouvelle ligne.',
    'Ta carte est plus petite que tous les bouts de ligne ? Tu ramasses la ligne qui a le moins d’amendes, et ta carte la remplace.',
    '## Gagner',
    'Après 10 tours, chacun compte les amendes des cartes ramassées. Celui qui en a le moins gagne.',
    'En partie longue, on rejoue des manches jusqu’à ce que quelqu’un atteigne 66 amendes.',
  ],

  reglages(r = {}) { return { longue: !!r.longue }; },
  vainqueurs(etat) {
    if (!etat.ordre.length) return [];
    const min = Math.min(...etat.ordre.map((p) => etat.amendes[p]));
    return etat.ordre.filter((p) => etat.amendes[p] === min);
  },

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 2 || joueurs.length > 10) refuser('Il faut de 2 à 10 joueurs.');
    const etat = {
      jeu: 'dernier', reglages: this.reglages(reglages), local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id),
      amendes: Object.fromEntries(joueurs.map((j) => [j.id, 0])), manche: 0, fin: null, vus: [],
    };
    distribuer(etat, ctx.rand ?? Math.random);
    return etat;
  },

  /** Robot : la carte qui se range juste derrière une ligne courte ; sinon sa plus petite. */
  robot(etat, pid, rand = Math.random) {
    const main = etat.mains[pid];
    if (etat.phase !== 'jeu' || !main?.length || etat.choix[pid] !== undefined) return null;
    let mieux = null, ecart = Infinity;
    for (const n of main) {
      const l = etat.lignes.filter((x) => x.at(-1) < n).sort((x, y) => y.at(-1) - x.at(-1))[0];
      if (l && l.length < 5 && n - l.at(-1) < ecart) { ecart = n - l.at(-1); mieux = n; }
    }
    return { type: 'jouer', n: mieux ?? (rand() < 0.5 ? main[0] : main[Math.floor(rand() * main.length)]) };
  },

  agir(etat, pid, a, ctx) {
    faire({
      jouer() {
        if (etat.phase !== 'jeu') refuser('La partie est finie.');
        const main = etat.mains[pid];
        if (!main) refuser('Tu regardes cette partie.');
        const n = entier(a.n, 1, CARTES, 0);
        if (!main.includes(n)) refuser('Tu n’as pas cette carte.');
        etat.choix[pid] = n; // on peut changer d'avis tant que tout le monde n'a pas choisi
        verifier(etat, ctx);
      },
      forcer() { // l'hôte n'attend plus : ceux qui n'ont pas choisi posent leur plus petite carte
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase !== 'jeu') return;
        for (const p of etat.ordre) etat.choix[p] ??= etat.mains[p][0];
        verifier(etat, ctx);
      },
    }, a);
  },

  tic(etat, ctx) { const avant = etat.tour + etat.phase; if (etat.phase === 'jeu' && !etat.local) verifier(etat, ctx); return etat.tour + etat.phase !== avant; },

  arriver(etat, joueur) { etat.joueurs.push({ id: joueur.id, nom: joueur.nom }); }, // on regarde jusqu'à la prochaine partie

  partir(etat, pid, ctx) {
    if (!etat.ordre.includes(pid) || etat.phase === 'fin') return;
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    delete etat.mains[pid]; delete etat.choix[pid];
    if (etat.ordre.length < 2) { etat.phase = 'fin'; return; }
    verifier(etat, ctx);
  },

  vue(etat, pid) {
    return {
      jeu: 'dernier', phase: etat.phase, local: etat.local, joueurs: etat.joueurs, moi: pid, ordre: etat.ordre, longue: etat.reglages.longue,
      manche: etat.manche, tour: etat.tour, lignes: etat.lignes, main: etat.mains[pid] ?? null, choix: etat.choix[pid] ?? null, dernier: etat.dernier, fin: null,
      autres: etat.ordre.map((p) => ({ id: p, choisi: etat.choix[p] !== undefined, amendes: etat.amendes[p], ramasse: etat.ramasse[p] ?? [] })),
    };
  },
};

function distribuer(etat, rand) {
  const paquet = melanger(Array.from({ length: CARTES }, (_, i) => i + 1), rand);
  etat.manche++;
  etat.mains = Object.fromEntries(etat.ordre.map((p, k) => [p, paquet.slice(k * MAIN, (k + 1) * MAIN).sort((x, y) => x - y)]));
  etat.lignes = paquet.slice(etat.ordre.length * MAIN, etat.ordre.length * MAIN + LIGNES).sort((x, y) => x - y).map((n) => [n]);
  Object.assign(etat, { tour: 1, choix: {}, ramasse: {}, dernier: etat.manche > 1 ? etat.dernier : null, phase: 'jeu' });
}

/** Tout le monde a choisi : on range les cartes, de la plus petite à la plus grande. */
function verifier(etat, ctx) {
  const la = etat.local ? etat.ordre : presents(etat.ordre, ctx);
  if (!la.length || !la.every((p) => etat.choix[p] !== undefined)) return;
  const poses = etat.ordre.filter((p) => etat.choix[p] !== undefined).map((p) => ({ par: p, n: etat.choix[p] })).sort((x, y) => x.n - y.n);
  etat.dernier = poses.map(({ par, n }) => {
    etat.mains[par] = etat.mains[par].filter((x) => x !== n);
    const bouts = etat.lignes.map((l) => l.at(-1)), avant = bouts.map((b, i) => [b, i]).filter(([b]) => b < n).sort((x, y) => y[0] - x[0]);
    let i, pris = [];
    if (!avant.length) { // plus petite que tous les bouts : la ligne la moins chère
      i = etat.lignes.map((l, k) => [somme(l), l.length, k]).sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2])[0][2];
      pris = etat.lignes[i]; etat.lignes[i] = [n];
    } else {
      i = avant[0][1];
      if (etat.lignes[i].length >= PLEINE) { pris = etat.lignes[i]; etat.lignes[i] = [n]; } else etat.lignes[i].push(n);
    }
    etat.amendes[par] += somme(pris);
    (etat.ramasse[par] ??= []).push(...pris);
    return { par, n, ligne: i, pris, amendes: somme(pris), petite: !avant.length };
  });
  etat.choix = {};
  if (etat.ordre.some((p) => etat.mains[p].length)) { etat.tour++; return; }
  if (etat.reglages.longue && etat.ordre.every((p) => etat.amendes[p] < LIMITE)) return distribuer(etat, ctx.rand ?? Math.random);
  etat.phase = 'fin';
}
