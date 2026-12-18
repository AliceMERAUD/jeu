// Les 15 mini-jeux ajoutés à « L'imposteur a triché ». Même forme que dans minis.js : consigne, aide secrète, tirage.
// Tout le monde reçoit exactement le même tirage ; les écrans sont dans ../ecrans/minis2.js.
import { melanger } from './commun.js';

const h = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const fois = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const s1 = (x) => (x / 1000).toFixed(1).replace('.', ',');
const points = (x) => `${x} ${Math.abs(x) > 1 ? 'points' : 'point'}`;
const ecart = (x) => `${x} d’écart`;

export const NOMS_ARRETS = ['Mairie', 'Gare', 'Les Tilleuls', 'Collège', 'Église', 'Marché', 'Pont Neuf', 'Hôpital', 'Stade', 'Piscine', 'La Poste', 'Lavoir', 'Champ de foire', 'Les Peupliers', 'Rond-point', 'Cimetière', 'Château d’eau', 'Bibliothèque', 'Place Verte', 'Les Lilas', 'Moulin', 'Lycée', 'Gendarmerie', 'Caserne', 'Camping', 'Port', 'Plage', 'Phare', 'Pharmacie', 'Boulangerie', 'Parc', 'Vieux Pont', 'La Fontaine', 'Les Vignes', 'Horloge', 'Abbaye', 'Mont Rouge', 'Les Saules', 'Jardin', 'Usine'];
const PANNEAUX = { 4: ['GARE', 'PORT', 'PARC'], 5: ['PLAGE', 'STADE', 'ECOLE', 'MUSEE', 'LYCEE', 'POSTE'], 6: ['MAIRIE', 'MARCHE', 'CENTRE', 'CINEMA', 'MOULIN'], 7: ['PISCINE', 'CHATEAU', 'THEATRE', 'HOPITAL', 'PARKING', 'CAMPING', 'COLLEGE'] };
export const VILLES = ['Paris', 'Lyon'];
const LETTRES = 'ABCDEFGHJKLMNPRSTVWXYZ';

/** Une plaque d'immatriculation, et la même avec un seul signe changé. */
const plaque = (r) => `${LETTRES[h(r, 0, 21)]}${LETTRES[h(r, 0, 21)]}-${h(r, 100, 999)}-${LETTRES[h(r, 0, 21)]}${LETTRES[h(r, 0, 21)]}`;
function voisine(p, r) {
  const i = [0, 1, 3, 4, 5, 7, 8][h(r, 0, 6)], c = p[i], chiffre = /\d/.test(c);
  let n;
  do n = chiffre ? String(h(r, i === 3 ? 1 : 0, 9)) : LETTRES[h(r, 0, 21)]; while (n === c);
  return p.slice(0, i) + n + p.slice(i + 1);
}

/** Un numéro de ligne qui ressemble à la cible : chiffres inversés, un de plus ou de moins, une dizaine d'écart. */
function presque(c, r) {
  const t = [Number(String(c).split('').reverse().join('')), c + 1, c - 1, c + 10, c - 10, (c - (c % 10)) + h(r, 0, 9)].filter((x) => x !== c && x >= 10 && x <= 99);
  return t[h(r, 0, t.length - 1)];
}

export const MINIS2 = [
  { id: 'pile', but: 15, nom: 'Empile les valises', consigne: 'Lâche chaque valise pile sur la précédente. Ce qui dépasse tombe.', aide: 'Deux traits pointillés te montrent les bords de la pile.', sens: 'haut', min: 0, max: 30, dire: (x) => `${x} ${x > 1 ? 'valises' : 'valise'}`,
    creer: (r) => ({ durees: fois(30, (i) => Math.max(560, 1500 - i * 48)), sens: fois(30, () => h(r, 0, 1)) }) },
  { id: 'vitesse', but: 100, nom: 'Respecte la limite', consigne: 'Garde le doigt appuyé pour accélérer. Reste dans la zone verte 15 secondes.', aide: 'Pour toi, la zone verte est deux fois plus large.', sens: 'haut', min: 0, max: 100, dire: (x) => `${Math.round(x)} % du temps dans la zone`,
    creer: (r) => ({ centre: h(r, 40, 62), pentes: fois(16, () => h(r, -2, 2)) }) },
  { id: 'lettres', but: 4, etapes: true, nom: 'Le panneau en vrac', consigne: 'Les lettres du panneau sont mélangées. Touche-les dans le bon ordre.', aide: 'La prochaine lettre est un tout petit peu plus grasse.', sens: 'bas', min: 2000, max: 120_000, dire: (x) => `${s1(x)} s`,
    creer: (r) => ({ mots: [4, 5, 6, 7].map((n) => { const m = PANNEAUX[n][h(r, 0, PANNEAUX[n].length - 1)]; let l; do l = melanger(m.split('').map((c, i) => ({ c, i })), r); while (l.every((x, i) => x.i === i)); return { mot: m, lettres: l }; }) }) },
  { id: 'dejavu', but: 20, nom: 'Déjà vu ?', consigne: 'Des arrêts défilent. Celui-là, tu l’as déjà vu ? 25 secondes.', aide: 'Les arrêts déjà vus sont très légèrement penchés.', sens: 'haut', min: -30, max: 60, dire: points,
    creer: (r) => {
      const neufs = melanger(NOMS_ARRETS, r), suite = [], vus = new Set();
      for (let i = 0; i < 70; i++) {
        const deja = suite.length > 2 && (r() < 0.4 || !neufs.length), nom = deja ? suite[suite.length - h(r, 1, Math.min(8, suite.length))].nom : neufs.pop();
        suite.push({ nom, deja: vus.has(nom) }); vus.add(nom);
      }
      return { suite };
    } },
  { id: 'descendu', but: 5, etapes: true, nom: 'Qui est descendu ?', consigne: 'Retiens les passagers. Les portes se ferment… Touche la place de celui qui est descendu.', aide: 'Le passager qui va descendre cligne une fois au début.', sens: 'haut', min: 0, max: 5, dire: (x) => `${x} sur 5`,
    creer: (r) => ({ tours: fois(5, (i) => { const occupes = melanger(fois(12, (k) => k), r).slice(0, 4 + i); return { occupes, part: occupes[h(r, 0, occupes.length - 1)], couleurs: occupes.map(() => h(r, 0, 5)) }; }) }) },
  { id: 'compteur', but: 3, etapes: true, nom: 'Le compteur de passagers', consigne: 'Des passagers montent et descendent. Combien en reste-t-il à la fin ?', aide: 'On te donne une fourchette très serrée avant chaque réponse.', sens: 'bas', min: 0, max: 200, dire: ecart,
    creer: (r) => ({ tours: fois(3, (i) => { let n = h(r, 5, 15); const depart = n, pas = fois(5 + i * 2, () => { const d = n > 4 && r() < 0.45 ? -h(r, 1, Math.min(6, n - 1)) : h(r, 1, 8); n += d; return d; }); return { depart, pas, n, decalage: h(r, 0, 2) }; }) }) },
  { id: 'feux', but: 6, etapes: true, nom: 'La vague verte', consigne: 'Passe les six feux le plus vite possible. Griller un feu rouge coûte 3 secondes.', aide: 'Le feu clignote en orange juste avant de passer au vert.', sens: 'bas', min: 1500, max: 120_000, dire: (x) => `${s1(x)} s`,
    creer: (r) => ({ feux: fois(6, () => ({ rouge: h(r, 700, 1700), vert: h(r, 500, 950), decalage: h(r, 0, 1500) })) }) },
  { id: 'tickets', but: 20, nom: 'Contrôle des tickets', consigne: 'Laisse monter seulement les tickets de la ligne du jour. 25 secondes.', aide: 'Les bons tickets ont un tout petit point dans le coin.', sens: 'haut', min: -30, max: 60, dire: points,
    creer: (r) => { let c; do c = h(r, 12, 98); while (c % 11 === 0); return { cible: c, billets: fois(60, () => (r() < 0.45 ? c : presque(c, r))) }; } },
  { id: 'horaires', but: 12, nom: 'Le prochain départ', consigne: 'Lis la fiche horaire et trouve le prochain bus. 25 secondes.', aide: 'La bonne réponse est très légèrement plus grosse que les autres.', sens: 'haut', min: -20, max: 40, dire: points,
    creer: (r) => ({ questions: fois(30, () => {
      let t = h(r, 6 * 60, 20 * 60);
      const departs = fois(6, () => (t += h(r, 8, 25))), i = h(r, 1, 3), maintenant = departs[i - 1] + h(r, 1, departs[i] - departs[i - 1] - 1);
      return { departs, maintenant, bon: departs[i], choix: melanger([departs[i - 1], departs[i], departs[i + 1], departs[i + 2]], r) };
    }) }) },
  { id: 'lignes', but: 12, nom: 'Quelle ligne ?', consigne: 'Trouve la ligne qui passe par l’arrêt demandé. 25 secondes.', aide: 'La bonne ligne frémit un tout petit peu.', sens: 'haut', min: -20, max: 40, dire: points,
    creer: (r) => ({ questions: fois(30, () => { const n = melanger(NOMS_ARRETS, r).slice(0, 12), lignes = [n.slice(0, 4), n.slice(4, 8), n.slice(8, 12)], bon = h(r, 0, 2); return { lignes, bon, cible: lignes[bon][h(r, 0, 3)] }; }) }) },
  { id: 'plaques', but: 8, etapes: true, nom: 'La plaque du chauffard', consigne: 'Une plaque passe très vite. Retrouve-la parmi les quatre.', aide: 'Pour toi, la plaque reste visible deux fois plus longtemps.', sens: 'haut', min: 0, max: 8, dire: (x) => `${x} sur 8`,
    creer: (r) => ({ tours: fois(8, () => { const p = plaque(r), autres = new Set(); while (autres.size < 3) { const v = voisine(p, r); if (v !== p) autres.add(v); } return { plaque: p, choix: melanger([p, ...autres], r) }; }) }) },
  { id: 'sonnette', but: 4, etapes: true, nom: 'Les coups de sonnette', consigne: 'Le bouton d’arrêt s’allume plusieurs fois, très vite. Combien de fois ?', aide: 'Un petit trait s’ajoute sous le bouton à chaque coup.', sens: 'bas', min: 0, max: 80, dire: ecart,
    creer: (r) => ({ tours: fois(4, (i) => { const n = h(r, 5 + i * 2, 9 + i * 3); return { n, ecarts: fois(n, () => h(r, 150, 430)) }; }) }) },
  { id: 'places', but: 4, etapes: true, nom: 'Les places libres', consigne: 'Touche toutes les places libres, le plus vite possible. Une erreur coûte une seconde.', aide: 'Les places libres sont un tout petit peu plus claires.', sens: 'bas', min: 1500, max: 120_000, dire: (x) => `${s1(x)} s`,
    creer: (r) => ({ grilles: fois(4, (i) => ({ libres: melanger(fois(30, (k) => k), r).slice(0, 3 + i), couleurs: fois(30, () => h(r, 0, 5)) })) }) },
  { id: 'tri', but: 20, nom: 'Trie les bagages', consigne: 'Envoie chaque bagage vers la ville écrite sur l’étiquette. Pas vers sa couleur !', aide: 'L’étiquette a une toute petite flèche du bon côté.', sens: 'haut', min: -30, max: 60, dire: points,
    creer: (r) => ({ bagages: fois(70, () => ({ ville: h(r, 0, 1), couleur: h(r, 0, 1) })) }) },
  { id: 'equilibre', but: 20, nom: 'Debout sans te tenir', consigne: 'Le bus secoue ! Touche à gauche ou à droite pour rester debout 20 secondes.', aide: 'Une petite flèche annonce chaque secousse.', sens: 'haut', min: 0, max: 20, dire: (x) => `${x.toFixed(1).replace('.', ',')} s debout`,
    creer: (r) => ({ secousses: fois(28, (i) => ({ t: 900 + i * 700 + h(r, -200, 200), f: (r() < 0.5 ? -1 : 1) * h(r, 30, 55) })) }) },
];
