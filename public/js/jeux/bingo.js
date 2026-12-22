// Bingo de la fenêtre : on coche ce qu'on voit dehors. Comme les paris et le killer, il tourne à côté des autres jeux pendant tout le trajet.
// Chaque ligne complète est un bingo : les autres le valident (ou le contestent), et on continue sur la même grille jusqu'à l'arrivée.
import { SANS_PHOTO, ideesChoisies, ideesValides } from './contenus.js';
import { refuser, entier, melanger, lignesValides, faire, meilleurs } from './commun.js';

export const MIN = 2, MAX = 16, DELAI_REPONSE = 5 * 60_000;
/** 1 point par case vue, 5 par bingo validé, 10 de plus pour la grille entière. */
export const POINTS = { case: 1, ligne: 5, plein: 10 };
export const REGLES = [
  'Lancez-le au départ : chacun reçoit sa grille, et il tourne en fond pendant que vous jouez aux autres jeux.',
  'Dès que tu vois une chose de ta grille, dehors ou dans le bus, ouvre le bingo et touche la case. On ne compte que ce qu’on voit en vrai, pas sur un écran ni sur une affiche.',
  'Une ligne, une colonne ou une diagonale complète, c’est un bingo ! Les autres le valident, ou le contestent et ta dernière case est décochée. Sans réponse au bout de 5 minutes, c’est validé.',
  'Après un bingo, on continue sur la même grille : chaque nouvelle ligne est un nouveau bingo.',
  'Points : 1 par case cochée, 5 par bingo validé, et 10 de plus pour la grille entière. Le plus de points à l’arrivée gagne.',
  'Missions secrètes : ta grille peut te donner une cible du groupe, par exemple « Fais bâiller Léa ». Elle ne doit pas deviner que c’est une mission.',
  'Un seul téléphone : la grille est commune. Le premier qui voit une chose la crie, et on lui donne la case.',
  'Photos : on ne prend que son groupe, avec son accord, jamais les autres passagers. Tout le monde peut supprimer une photo, et elles sont toutes effacées à la fin.',
];

/** Réglages choisis au lancement. */
export function reglagesBingo(r = {}) {
  const idees = ideesValides('bingo', { ...r, paquets: r.paquets ?? r.lieux });
  if (!idees.paquets.length) idees.paquets = ['route', 'campagne'];
  return { taille: entier(r.taille, 3, 5, 4), ...idees, photos: ['non', 'libre', 'obligatoire'].includes(r.photos) ? r.photos : 'libre', perso: lignesValides(r.perso, 40) };
}

/** ctx : { joueurs, maintenant, local, rand }. */
export function creerBingo(reglages, ctx) {
  const s = reglagesBingo(reglages), joueurs = ctx.joueurs.map(({ id, nom }) => ({ id, nom }));
  if (joueurs.length < MIN) refuser(`Il faut au moins ${MIN} joueurs pour le bingo.`);
  if (joueurs.length > MAX) refuser(`${MAX} joueurs au maximum pour le bingo.`);
  // Sur une grille commune, une mission ne serait plus secrète.
  const permis = s.paquets.filter((l) => !ctx.local || l !== 'missions'), paquets = permis.length ? permis : ['bus'];
  const choses = [...new Set([...s.perso, ...ideesChoisies('bingo', { paquets, sans: s.sans })])];
  if (choses.length < s.taille ** 2) refuser(`Il faut au moins ${s.taille ** 2} choses cochées pour cette grille. Il y en a ${choses.length}.`);
  const b = {
    v: 1, reglages: s, local: !!ctx.local, depart: ctx.maintenant, fini: null, joueurs, ordre: joueurs.map((j) => j.id), choses, journal: [],
    grilles: {}, coches: {}, faites: {}, annonces: [], missions: {}, photos: {}, cle: String(Math.floor(Math.random() * 1e9)), // photos : joueur → { case: identifiant }
  };
  if (b.local) { b.grille = tirer(b, ctx); b.trouves = Array(s.taille ** 2).fill(null); } else for (const p of b.ordre) servir(b, p, ctx);
  return b;
}

export function agirBingo(b, pid, a, ctx) {
  if (b.fini) refuser('Ce bingo est terminé.');
  const n = b.reglages.taille ** 2, i = Number.isInteger(a.i) && a.i >= 0 && a.i < n ? a.i : -1;
  faire({
    cocher() {
      if (b.local || !b.grilles[pid]) refuser('Entre d’abord dans le bingo.');
      if (i < 0) return;
      const c = b.coches[pid];
      if (c.includes(i)) {
        if (dansUnBingo(b, pid, i)) refuser('Cette case compte déjà dans un bingo validé.');
        decocher(b, pid, i);
        return;
      }
      const inconnus = SANS_PHOTO.has(b.grilles[pid][i]);
      if (inconnus && a.photo) refuser('Pas de photo pour cette case : on ne photographie pas des inconnus.');
      if (b.reglages.photos === 'obligatoire' && !inconnus && !a.photo) refuser('Il faut une photo pour cocher cette case.');
      c.push(i);
      if (a.photo) (b.photos[pid] ??= {})[i] = a.photo;
      noter(b, { par: pid, chose: b.grilles[pid][i], i, quand: ctx.maintenant });
      annoncer(b, pid, i, ctx);
    },
    valider() {
      const x = b.annonces.find((y) => y.par === a.par);
      if (!x) return;
      if (pid === x.par) refuser('C’est aux autres de valider.');
      accepter(b, x, ctx);
    },
    contester() {
      const x = b.annonces.find((y) => y.par === a.par);
      if (!x) return;
      if (pid === x.par) refuser('C’est aux autres de vérifier.');
      b.annonces = b.annonces.filter((y) => y !== x);
      decocher(b, x.par, x.derniere);
    },
    effacer() { // n'importe qui du groupe peut faire disparaître une photo, la case reste cochée
      if (b.ordre.includes(pid) && Object.hasOwn(b.photos, a.par)) delete b.photos[a.par][i];
    },
    donner() { // grille commune : a.qui a vu la case i (null = personne)
      if (!b.local || i < 0) return;
      b.trouves[i] = b.ordre.includes(a.qui) ? a.qui : null;
      if (b.trouves.every(Boolean)) b.fini = { quand: ctx.maintenant };
    },
    entrer() { // arrivé en cours de route : sa grille à lui
      const j = ctx.joueurs?.find((x) => x.id === pid);
      if (b.local || !j || b.grilles[pid]) return;
      if (b.ordre.length >= MAX) refuser('Il y a déjà beaucoup de monde dans ce bingo.');
      b.joueurs.push({ id: j.id, nom: j.nom }); b.ordre.push(pid);
      servir(b, pid, ctx);
    },
    terminer() {
      if (!ctx.hote && !b.local) refuser('Seul l’hôte peut terminer.');
      for (const x of [...b.annonces]) accepter(b, x, ctx); // un bingo en attente compte
      b.fini = { quand: ctx.maintenant };
    },
  }, a);
}

/** Les bingos restés sans réponse sont validés. Renvoie vrai s'il y a du neuf. */
export function ticBingo(b, ctx) {
  if (b.fini) return false;
  const vieille = b.annonces.find((x) => ctx.maintenant - x.quand >= DELAI_REPONSE);
  if (vieille) accepter(b, vieille, ctx);
  return !!vieille;
}

/** Quelqu'un s'en va : il part avec ses photos, et ceux qui l'avaient pour cible en ont une autre. */
export function partirBingo(b, pid, ctx = {}) {
  if (b.fini || !b.ordre.includes(pid)) return;
  delete b.photos[pid];
  b.ordre = b.ordre.filter((p) => p !== pid);
  b.annonces = b.annonces.filter((x) => x.par !== pid);
  if (b.local) { b.trouves = b.trouves.map((q) => (q === pid ? null : q)); return; }
  if (b.ordre.length < 1) { b.fini = { quand: ctx.maintenant ?? Date.now() }; return; }
  for (const p of b.ordre) for (const [i, m] of Object.entries(b.missions[p] ?? {})) if (m.cible === pid && !b.coches[p].includes(Number(i))) viser(b, p, i, m.modele, ctx);
}

/** Les points de chacun. */
export function pointsBingo(b) {
  const pts = {};
  if (b.local) {
    for (const q of b.trouves) if (q) pts[q] = (pts[q] ?? 0) + POINTS.case;
    for (const l of lignes(b.reglages.taille)) { const q = b.trouves[l[0]]; if (q && l.every((x) => b.trouves[x] === q)) pts[q] += POINTS.ligne; }
    return pts;
  }
  const n = b.reglages.taille ** 2;
  for (const p of b.ordre) pts[p] = b.coches[p].length * POINTS.case + (b.faites[p]?.length ?? 0) * POINTS.ligne + (b.coches[p].length === n && b.faites[p]?.length ? POINTS.plein : 0);
  return pts;
}
export const gagnantsBingo = (b) => meilleurs(b.ordre, pointsBingo(b));

/** Ce que pid a le droit de voir. Les grilles des autres restent cachées, sauf celle d'un bingo à vérifier. */
export function vueBingo(b, pid) {
  const { fini, local, joueurs, ordre, depart, cle } = b, { taille, photos: modePhotos } = b.reglages, points = pointsBingo(b);
  const v = { fini, local, joueurs, ordre, depart, cle, taille, modePhotos, points, journal: b.journal.map((e) => ({ ...e, photo: b.photos[e.par]?.[e.i] })) };
  if (local) return { ...v, grille: b.grille, trouves: b.trouves, gagnants: fini ? gagnantsBingo(b) : null };
  v.avancees = ordre.map((p) => ({ joueur: p, cases: b.coches[p].length, bingos: b.faites[p]?.length ?? 0 }));
  v.dedans = !!b.grilles[pid] && ordre.includes(pid);
  if (v.dedans) Object.assign(v, { grille: b.grilles[pid], coches: b.coches[pid], photos: b.photos[pid] ?? {}, faites: (b.faites[pid] ?? []).flatMap((k) => lignes(taille)[k]), attend: b.annonces.some((x) => x.par === pid) });
  // Les bingos des autres à vérifier, avec leur grille.
  v.aVerifier = b.annonces.filter((x) => x.par !== pid).map((x) => ({ par: x.par, quand: x.quand, grille: b.grilles[x.par], coches: b.coches[x.par], ligne: lignes(taille)[x.ligne], photos: b.photos[x.par] ?? {} }));
  if (fini) Object.assign(v, { gagnants: gagnantsBingo(b), album: ordre.flatMap((p) => Object.entries(b.photos[p] ?? {}).map(([i, photo]) => ({ par: p, i: Number(i), photo, chose: b.grilles[p][i] }))) });
  return v;
}

/** Remet en route une copie gardée par les téléphones : sans les photos, et sans ceux qui ne sont plus là. */
export function reprendreBingo(s, presents, ctx) {
  if (s?.v !== 1 || s.fini || !Array.isArray(s.ordre)) return null;
  s.photos = {};
  for (const p of [...s.ordre]) if (!presents.includes(p)) partirBingo(s, p, ctx);
  return s.ordre.length ? s : null;
}

/** Photos encore utilisées : le serveur efface toutes les autres. */
export const photosUtiles = (b) => new Set(b ? Object.values(b.photos).flatMap((x) => Object.values(x)) : []);

/** Toutes les lignes, colonnes et diagonales d'une grille. */
export function lignes(t) {
  const r = [...Array(t).keys()];
  return [...r.map((l) => r.map((c) => l * t + c)), ...r.map((c) => r.map((l) => l * t + c)), r.map((k) => k * (t + 1)), r.map((k) => (k + 1) * (t - 1))];
}

const noter = (b, e) => { b.journal = [...b.journal, e].slice(-12); };
const dansUnBingo = (b, p, i) => (b.faites[p] ?? []).some((k) => lignes(b.reglages.taille)[k].includes(i));

/** Une ligne de plus est complète : c'est un bingo à faire valider. Un seul à la fois par joueur. */
function annoncer(b, p, derniere, ctx) {
  if (b.annonces.some((x) => x.par === p)) return;
  const c = b.coches[p], k = lignes(b.reglages.taille).findIndex((l, j) => !(b.faites[p] ?? []).includes(j) && l.every((x) => c.includes(x)));
  if (k >= 0) b.annonces.push({ par: p, ligne: k, derniere, quand: ctx.maintenant });
}

function accepter(b, x, ctx) {
  b.annonces = b.annonces.filter((y) => y !== x);
  (b.faites[x.par] ??= []).push(x.ligne);
  noter(b, { par: x.par, bingo: true, quand: ctx.maintenant });
  annoncer(b, x.par, x.derniere, ctx); // une même case peut finir deux lignes
}

function tirer(b, ctx) {
  const n = b.reglages.taille ** 2, perso = melanger(b.reglages.perso, ctx.rand).slice(0, Math.ceil(n / 3));
  return melanger([...perso, ...melanger(b.choses.filter((c) => !perso.includes(c)), ctx.rand)].slice(0, n), ctx.rand);
}
function servir(b, p, ctx) {
  b.grilles[p] = tirer(b, ctx);
  b.coches[p] = [];
  b.faites[p] = [];
  b.missions[p] = {};
  b.grilles[p].forEach((c, i) => { if (c.includes('{X}')) viser(b, p, i, c, ctx); });
}

/** Donne une cible du groupe à une mission : jamais soi-même. */
function viser(b, p, i, modele, ctx = {}) {
  const cible = melanger(b.ordre.filter((x) => x !== p), ctx.rand)[0];
  b.missions[p][i] = { modele, cible };
  b.grilles[p][i] = modele.replace('{X}', b.joueurs.find((j) => j.id === cible)?.nom ?? 'quelqu’un');
}

function decocher(b, p, i) {
  b.coches[p] = b.coches[p].filter((x) => x !== i);
  if (b.photos[p]) delete b.photos[p][i];
}
