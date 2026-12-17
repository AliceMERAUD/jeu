// Le classement du salon : qui a gagné le plus de parties depuis qu'on joue ensemble.
export const MEMOIRE = 12 * 3600_000; // une pause, oui ; le lendemain, on repart de zéro

/** Du meilleur au moins bon. rang : 1, 2, 3… (ex aequo compris), ou null sans victoire. */
export function classer(joueurs, victoires = {}) {
  const n = (j) => victoires[j.id] ?? 0;
  return [...joueurs].sort((a, b) => n(b) - n(a)).map((j) => ({ id: j.id, nom: j.nom, n: n(j), rang: n(j) ? 1 + joueurs.filter((x) => n(x) > n(j)).length : null }));
}

/** Qui porte une couronne : joueur → 1, 2 ou 3. */
export const couronnes = (joueurs, victoires) => Object.fromEntries(classer(joueurs, victoires).filter((j) => j.rang && j.rang <= 3).map((j) => [j.id, j.rang]));

/** Relit la copie gardée sur un téléphone. null si elle est vide, abîmée ou trop vieille. */
export function lirePalmares(p, maintenant) {
  const entier = (x) => Number.isInteger(x) && x > 0 && x < 1000;
  if (!p || typeof p !== 'object' || !entier(p.parties) || !(maintenant - p.quand < MEMOIRE) || p.quand > maintenant + 60_000) return null;
  return { parties: p.parties, quand: p.quand, victoires: Object.fromEntries(Object.entries(p.victoires ?? {}).filter(([id, n]) => /^j\d{1,4}$/.test(id) && entier(n) && n <= p.parties)) };
}
