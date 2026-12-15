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
