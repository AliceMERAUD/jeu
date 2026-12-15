// Bingo de la fenêtre : on coche ce qu'on voit dehors.
import { SANS_PHOTO, ideesChoisies, ideesValides } from './contenus.js';
import { refuser, entier, melanger, lignesValides, faire, meilleurs } from './commun.js';

export const bingo = {
  id: 'bingo',
  famille: 'Ambiance',
  vainqueurs: (etat) => (etat.local ? meilleurs(etat.ordre, points(etat)) : etat.gagnant ? [etat.gagnant] : []),
  nom: 'Bingo de la fenêtre',
  resume: 'Coche ce que tu vois dehors ou dans le bus, remplis des missions secrètes, et prouve-le en photo si vous voulez.',
  min: 2,
  max: 16,
  equipes: false,
  ajouts: { bouton: 'Ajouter', label: 'Une chose à voir', exemple: 'La voiture de ma tante', quoi: 'chose à voir' },
  regles: [
    'Chacun son téléphone : tout le monde a une grille différente. Touche une case quand tu vois la chose dehors.',
    'Le premier à remplir une ligne, une colonne ou une diagonale crie bingo. Les autres valident, ou contestent et la dernière case est décochée.',
    'Un seul téléphone : la grille est commune. Le premier qui voit une chose crie, et on lui donne la case.',
    'À la fin, on compte 1 point par case et 2 points de plus par ligne entière à soi.',
    'On ne compte que ce qu’on voit en vrai, pas sur un écran ni sur une affiche.',
    'Missions secrètes : ta grille te donne une cible du groupe, par exemple « Fais bâiller Léa ». Elle ne doit pas deviner que c’est une mission. Il faut que chacun ait son téléphone.',
    'Photos : on ne prend que son groupe, avec son accord, jamais les autres passagers. Tout le monde peut supprimer une photo, et elles sont toutes effacées après la partie.',
  ],

  reglages(r = {}) {
    const idees = ideesValides('bingo', { ...r, paquets: r.paquets ?? r.lieux });
    if (!idees.paquets.length) idees.paquets = ['route', 'campagne'];
    return { taille: entier(r.taille, 3, 5, 4), ...idees, plein: r.plein === true, photos: ['non', 'libre', 'obligatoire'].includes(r.photos) ? r.photos : 'libre', perso: lignesValides(r.perso, 40) };
  },

  creer(joueurs, reglages, ctx) {
    const s = this.reglages(reglages);
    // Sur une grille commune, une mission ne serait plus secrète.
    const permis = s.paquets.filter((l) => !ctx.local || l !== 'missions'), paquets = permis.length ? permis : ['bus'];
    const choses = [...new Set([...s.perso, ...ideesChoisies('bingo', { paquets, sans: s.sans })])];
    if (choses.length < s.taille ** 2) refuser(`Il faut au moins ${s.taille ** 2} choses cochées pour cette grille. Il y en a ${choses.length}.`);
    const etat = {
      jeu: 'bingo', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id),
      choses, vus: [], phase: 'jeu', fin: null, journal: [], gagnant: null, grilles: {}, coches: {},
      cle: String(Math.floor(Math.random() * 1e9)), missions: {}, photos: {}, // photos : joueur → { case: identifiant }
    };
    if (ctx.local) { etat.grille = tirer(etat, ctx); etat.trouves = Array(s.taille ** 2).fill(null); } else for (const p of etat.ordre) servir(etat, p, ctx);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    const n = etat.reglages.taille ** 2, i = Number.isInteger(a.i) && a.i >= 0 && a.i < n ? a.i : -1;
    faire({
      cocher() {
        if (etat.phase !== 'jeu' || !etat.grilles[pid]) refuser('La partie est en pause.');
        if (i < 0) return;
        const c = etat.coches[pid];
        if (c.includes(i)) { decocher(etat, pid, i); return; }
        const inconnus = SANS_PHOTO.has(etat.grilles[pid][i]);
        if (inconnus && a.photo) refuser('Pas de photo pour cette case : on ne photographie pas des inconnus.');
        if (etat.reglages.photos === 'obligatoire' && !inconnus && !a.photo) refuser('Il faut une photo pour cocher cette case.');
        c.push(i);
        if (a.photo) (etat.photos[pid] ??= {})[i] = a.photo;
        etat.journal = [...etat.journal, { par: pid, chose: etat.grilles[pid][i], i }].slice(-8);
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
        decocher(etat, par, derniere);
        Object.assign(etat, { phase: 'jeu', annonce: null });
      },
      effacer() { // n'importe qui du groupe peut faire disparaître une photo, la case reste cochée
        if (etat.ordre.includes(pid) && Object.hasOwn(etat.photos, a.par)) delete etat.photos[a.par][i];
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
    delete etat.photos[pid]; // il part avec ses photos
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    if (etat.phase === 'bingo' && etat.annonce.par === pid) Object.assign(etat, { phase: 'jeu', annonce: null });
    if (etat.ordre.length < 1) { etat.phase = 'fin'; return; }
    if (etat.local) return;
    for (const p of etat.ordre) { // ses chasseurs changent de cible
      for (const [i, m] of Object.entries(etat.missions[p] ?? {})) if (m.cible === pid && !etat.coches[p].includes(Number(i))) viser(etat, p, i, m.modele);
    }
  },

  vue(etat, pid) {
    const { phase, local, joueurs, ordre, journal, gagnant } = etat, { taille, plein } = etat.reglages;
    const v = { jeu: 'bingo', cle: etat.cle, modePhotos: etat.reglages.photos, phase, fin: null, local, moi: pid, joueurs, ordre, taille, plein, journal: journal.map((e) => ({ ...e, photo: etat.photos[e.par]?.[e.i] })), gagnant };
    if (local) return { ...v, grille: etat.grille, trouves: etat.trouves, points: points(etat) };
    v.avancees = ordre.map((p) => ({ joueur: p, cases: etat.coches[p].length }));
    if (etat.grilles[pid]) Object.assign(v, { grille: etat.grilles[pid], coches: etat.coches[pid], photos: etat.photos[pid] ?? {} });
    const vedette = phase === 'bingo' ? etat.annonce.par : gagnant;
    if (vedette) v.vedette = { joueur: vedette, grille: etat.grilles[vedette], coches: etat.coches[vedette], ligne: etat.annonce?.ligne ?? [], photos: etat.photos[vedette] ?? {} };
    if (phase === 'fin') v.album = ordre.flatMap((p) => Object.entries(etat.photos[p] ?? {}).map(([i, photo]) => ({ par: p, i: Number(i), photo, chose: etat.grilles[p][i] })));
    return v;
  },
};

/** Photos encore utilisées par la partie : le serveur efface toutes les autres. */
export const photosUtiles = (etat) => new Set(Object.values(etat.photos).flatMap((x) => Object.values(x)));

/** Toutes les lignes, colonnes et diagonales d'une grille. */
export function lignes(t) {
  const r = [...Array(t).keys()];
  return [...r.map((l) => r.map((c) => l * t + c)), ...r.map((c) => r.map((l) => l * t + c)), r.map((k) => k * (t + 1)), r.map((k) => (k + 1) * (t - 1))];
}

function tirer(etat, ctx) {
  const n = etat.reglages.taille ** 2, perso = melanger(etat.reglages.perso, ctx.rand).slice(0, Math.ceil(n / 3));
  return melanger([...perso, ...melanger(etat.choses.filter((c) => !perso.includes(c)), ctx.rand)].slice(0, n), ctx.rand);
}
function servir(etat, p, ctx) {
  etat.grilles[p] = tirer(etat, ctx);
  etat.coches[p] = [];
  etat.missions[p] = {};
  etat.grilles[p].forEach((c, i) => { if (c.includes('{X}')) viser(etat, p, i, c, ctx); });
}

/** Donne une cible du groupe à une mission : jamais soi-même. */
function viser(etat, p, i, modele, ctx = {}) {
  const cible = melanger(etat.ordre.filter((x) => x !== p), ctx.rand)[0];
  etat.missions[p][i] = { modele, cible };
  etat.grilles[p][i] = modele.replace('{X}', etat.joueurs.find((j) => j.id === cible)?.nom ?? 'quelqu’un');
}

function decocher(etat, p, i) {
  etat.coches[p] = etat.coches[p].filter((x) => x !== i);
  if (etat.photos[p]) delete etat.photos[p][i];
}

function points(etat) {
  const p = {};
  for (const q of etat.trouves) if (q) p[q] = (p[q] ?? 0) + 1;
  for (const l of lignes(etat.reglages.taille)) {
    const q = etat.trouves[l[0]];
    if (q && l.every((x) => etat.trouves[x] === q)) p[q] += 2;
  }
  return p;
}
