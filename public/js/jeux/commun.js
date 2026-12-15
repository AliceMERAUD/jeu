// Petits outils partagés par les jeux. Ce code tourne dans le navigateur ET sur le serveur.
import { motsPour, CATEGORIES } from './mots.js';
import { propre } from './texte.js';

/** Erreur à montrer telle quelle au joueur. */
export class Refus extends Error {}
export const refuser = (message) => { throw new Refus(message); };

export function melanger(liste, rand = Math.random) {
  const t = [...liste];
  for (let i = t.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [t[i], t[j]] = [t[j], t[i]];
  }
  return t;
}

/** Paquet mélangé : d'abord les mots que le groupe n'a pas encore vus. */
export function paquet(settings, vus = [], rand) {
  const dejaVus = new Set(vus);
  const m = melanger(motsPour(settings.themes, settings.perso), rand);
  return [...m.filter((x) => !dejaVus.has(x)), ...m.filter((x) => dejaVus.has(x))];
}

export const entier = (v, min, max, defaut) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && v !== null && v !== '' ? Math.min(max, Math.max(min, n)) : defaut;
};

export const themesValides = (themes) => {
  const ids = new Set(CATEGORIES.map((c) => c.id));
  return Array.isArray(themes) ? [...new Set(themes)].filter((t) => ids.has(t)) : [];
};

export const persoValides = (perso) => (Array.isArray(perso)
  ? [...new Set(perso.map((m) => propre(m)).filter((m) => m.length > 1))].slice(0, 300) : []);

export const nomDe = (etat, id) => etat.joueurs.find((j) => j.id === id)?.nom ?? 'Joueur parti';

/** Lignes ajoutées par les joueurs (questions, thèmes, lieux…). */
export const lignesValides = (perso, max = 140) => (Array.isArray(perso)
  ? [...new Set(perso.map((m) => propre(m, max)).filter((m) => m.length > 2))].slice(0, 100) : []);

/** Mélange une liste en mettant devant ce que le groupe n'a pas encore vu. */
export function nouveautes(liste, vus = [], rand) {
  const deja = new Set(vus), m = melanger(liste, rand);
  return [...m.filter((x) => !deja.has(x)), ...m.filter((x) => deja.has(x))];
}

/** Les joueurs de la liste qui ont encore du réseau. */
export const presents = (liste, ctx) => (ctx.enLigne ? liste.filter((p) => ctx.enLigne.has(p)) : liste);

/** Décompte : [[id, nombre de voix]…] du plus voté au moins voté, et les élus à égalité. */
export function depouiller(votes) {
  const voix = {};
  for (const p of Object.values(votes)) if (p) voix[p] = (voix[p] ?? 0) + 1;
  const ordre = Object.entries(voix).sort((a, b) => b[1] - a[1]);
  const max = ordre[0]?.[1] ?? 0;
  return { ordre, max, elus: ordre.filter(([, n]) => n === max).map(([p]) => p) };
}

export const faire = (actions, a) => (Object.hasOwn(actions, a?.type) ? actions[a.type]() : refuser('Action inconnue.'));

/** Les joueurs qui ont le plus de points (personne si tout le monde est à zéro). */
export const meilleurs = (ordre, points) => {
  const max = Math.max(0, ...ordre.map((p) => points[p] ?? 0));
  return max ? ordre.filter((p) => points[p] === max) : [];
};
