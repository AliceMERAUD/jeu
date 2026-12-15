// Bingo de la fenêtre : on coche ce qu'on voit dehors.
import { VUES } from './contenus.js';
import { refuser, entier, melanger, lignesValides, faire } from './commun.js';

export const bingo = {
  id: 'bingo',
  nom: 'Bingo de la fenêtre',
  resume: 'Regarde dehors et coche ce que tu vois : vache, péage, camion rouge… Le premier à faire une ligne gagne.',
  min: 2,
  max: 16,
  equipes: false,
  ajouts: { bouton: 'Ajouter', label: 'Une chose à voir', exemple: 'La voiture de ma tante', quoi: 'chose à voir' },
  regles: [
    'Chacun son téléphone : tout le monde a une grille différente. Touche une case quand tu vois la chose dehors.',
    'Le premier à remplir une ligne, une colonne ou une diagonale crie bingo. Les autres valident, ou contestent et la dernière case est décochée.',
    'Un seul téléphone : la grille est commune. Le premier qui voit une chose crie, et on lui donne la case.',
    'À la fin, on compte 1 point par case et 2 points de plus par ligne entière à soi.',
    'On ne compte que ce qu’on voit par la fenêtre, pas sur un écran ni sur une affiche.',
  ],

  reglages(r = {}) {
    const lieux = Array.isArray(r.lieux) ? Object.keys(VUES).filter((l) => r.lieux.includes(l)) : [];
    return { taille: entier(r.taille, 3, 5, 4), lieux: lieux.length ? lieux : ['route', 'campagne'], plein: r.plein === true, perso: lignesValides(r.perso, 40) };
  },

  creer(joueurs, reglages, ctx) {
    const s = this.reglages(reglages);
    const choses = [...new Set([...s.perso, ...s.lieux.flatMap((l) => VUES[l].choses)])];
    const etat = {
      jeu: 'bingo', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id),
      choses, vus: [], phase: 'jeu', fin: null, journal: [], gagnant: null, grilles: {}, coches: {},
    };
    if (ctx.local) { etat.grille = tirer(etat, ctx); etat.trouves = Array(s.taille ** 2).fill(null); } else for (const p of etat.ordre) servir(etat, p, ctx);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    const n = etat.reglages.taille ** 2, i = entier(a.i, -1, n - 1, -1);
    faire({
      cocher() {
        if (etat.phase !== 'jeu' || !etat.grilles[pid]) refuser('La partie est en pause.');
        if (i < 0) return;
        const c = etat.coches[pid];
        if (c.includes(i)) { etat.coches[pid] = c.filter((x) => x !== i); return; }
        c.push(i);
        etat.journal = [...etat.journal, { par: pid, chose: etat.grilles[pid][i] }].slice(-8);
        const ligne = etat.reglages.plein ? (c.length === n ? [...Array(n).keys()] : null) : lignes(etat.reglages.taille).find((l) => l.every((x) => c.includes(x)));
        if (ligne) Object.assign(etat, { phase: 'bingo', annonce: { par: pid, ligne, derniere: i } });
      },
      valider() {
        if (etat.phase !== 'bingo') return;
        if (pid === etat.annonce.par) refuser('C’est aux autres de valider.');
        etat.gagnant = etat.annonce.par;
        etat.phase = 'fin';
      },
      contester() {
        if (etat.phase !== 'bingo') return;
        const { par, derniere } = etat.annonce;
        etat.coches[par] = etat.coches[par].filter((x) => x !== derniere);
        Object.assign(etat, { phase: 'jeu', annonce: null });
      },
      donner() { // grille commune : a.qui a vu la case i (null = annuler)
        if (etat.phase !== 'jeu' || !etat.local || i < 0) return;
        etat.trouves[i] = etat.ordre.includes(a.qui) ? a.qui : null;
        if (etat.trouves.every(Boolean)) etat.phase = 'fin';
      },
      finir() {
        if (etat.phase !== 'jeu' || (!etat.local && !ctx.hote)) refuser('Seul l’hôte peut arrêter.');
        etat.phase = 'fin';
      },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'bingo') etat.gagnant = etat.annonce.par;
        etat.phase = 'fin';
      },
    }, a);
  },

  tic: () => false,
  arriver(etat, j, ctx = {}) { etat.joueurs.push({ id: j.id, nom: j.nom }); etat.ordre.push(j.id); servir(etat, j.id, ctx); },
  partir(etat, pid) {
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    if (etat.phase === 'bingo' && etat.annonce.par === pid) Object.assign(etat, { phase: 'jeu', annonce: null });
    if (etat.ordre.length < 1) etat.phase = 'fin';
  },

  vue(etat, pid) {
    const { phase, local, joueurs, ordre, journal, gagnant } = etat, { taille, plein } = etat.reglages;
    const v = { jeu: 'bingo', phase, fin: null, local, moi: pid, joueurs, ordre, taille, plein, journal, gagnant };
    if (local) return { ...v, grille: etat.grille, trouves: etat.trouves, points: points(etat) };
    v.avancees = ordre.map((p) => ({ joueur: p, cases: etat.coches[p].length }));
    if (etat.grilles[pid]) Object.assign(v, { grille: etat.grilles[pid], coches: etat.coches[pid] });
    const vedette = phase === 'bingo' ? etat.annonce.par : gagnant;
    if (vedette) v.vedette = { joueur: vedette, grille: etat.grilles[vedette], coches: etat.coches[vedette], ligne: etat.annonce?.ligne ?? [] };
    return v;
  },
};

/** Toutes les lignes, colonnes et diagonales d'une grille. */
export function lignes(t) {
  const r = [...Array(t).keys()];
  return [...r.map((l) => r.map((c) => l * t + c)), ...r.map((c) => r.map((l) => l * t + c)), r.map((k) => k * (t + 1)), r.map((k) => (k + 1) * (t - 1))];
}

function tirer(etat, ctx) {
  const n = etat.reglages.taille ** 2, perso = melanger(etat.reglages.perso, ctx.rand).slice(0, Math.ceil(n / 3));
  return melanger([...perso, ...melanger(etat.choses.filter((c) => !perso.includes(c)), ctx.rand)].slice(0, n), ctx.rand);
}
function servir(etat, p, ctx) { etat.grilles[p] = tirer(etat, ctx); etat.coches[p] = []; }

function points(etat) {
  const p = {};
  for (const q of etat.trouves) if (q) p[q] = (p[q] ?? 0) + 1;
  for (const l of lignes(etat.reglages.taille)) {
    const q = etat.trouves[l[0]];
    if (q && l.every((x) => etat.trouves[x] === q)) p[q] += 2;
  }
  return p;
}
