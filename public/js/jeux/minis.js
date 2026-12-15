// Les 15 mini-jeux de « L'imposteur a triché ». Ici : les consignes, les aides secrètes et les tirages.
// Tout le monde reçoit exactement le même tirage ; les écrans sont dans ../ecrans/minis.js.
import { ESTIMATIONS } from './contenus.js';
import { melanger } from './commun.js';

const h = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const fois = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const s1 = (x) => (x / 1000).toFixed(1).replace('.', ',');

/** sens 'haut' : le plus grand score gagne. 'bas' : le plus petit. dire : score en toutes lettres. max : score plausible. */
export const MINIS = [
  { id: 'reflexe', nom: 'Feu vert', consigne: 'Attends que le feu passe au vert, puis tape le plus vite possible. Cinq fois.', aide: 'Un petit point jaune s’allume juste avant chaque feu vert.', sens: 'bas', min: 60, max: 3000, dire: (x) => `${x} ms`,
    creer: (r) => ({ delais: fois(5, () => h(r, 1200, 3800)) }) },
  { id: 'chrono', nom: 'Pile à l’heure', consigne: 'Arrête le chrono le plus près possible du temps demandé. Il disparaît au bout de 2 secondes.', aide: 'Pour toi, le chrono reste visible jusqu’à une seconde de la fin.', sens: 'bas', min: 0, max: 30_000, dire: (x) => `${s1(x)} s d’écart`,
    creer: (r) => ({ cibles: [h(r, 5, 7), h(r, 7, 9)] }) },
  { id: 'compte', nom: 'Compte les passagers', consigne: 'Des passagers apparaissent quelques secondes. Combien sont-ils ?', aide: 'On te donne une fourchette très serrée avant chaque réponse.', sens: 'bas', min: 0, max: 200, dire: (x) => `${x} d’écart`,
    creer: (r) => ({ tours: fois(3, (i) => { const n = h(r, 10 + i * 5, 20 + i * 7); return { n, decalage: h(r, 0, 2), places: fois(n, () => [h(r, 4, 94), h(r, 4, 90)]) }; }) }) },
  { id: 'suite', nom: 'La suite des sièges', consigne: 'Les sièges s’allument dans un ordre. Répète la suite, elle s’allonge à chaque fois.', aide: 'Le prochain siège à toucher est discrètement cerclé.', sens: 'haut', min: 0, max: 14, dire: (x) => `${x} ${x > 1 ? 'sièges' : 'siège'}`,
    creer: (r) => ({ suite: fois(14, () => h(r, 0, 5)) }) },
  { id: 'paires', nom: 'Les valises jumelles', consigne: 'Retrouve les 6 paires de valises le plus vite possible. Chaque erreur coûte une demi-seconde.', aide: 'Toutes les valises s’ouvrent pour toi pendant trois secondes au début.', sens: 'bas', min: 3000, max: 120_000, dire: (x) => `${s1(x)} s`,
    creer: (r) => ({ cartes: melanger(fois(12, (i) => i % 6), r) }) },
  { id: 'calcul', nom: 'Ticket de caisse', consigne: 'Le plus de calculs justes en 25 secondes. Une erreur enlève un point.', aide: 'La bonne réponse est très légèrement plus grosse que les autres.', sens: 'haut', min: -20, max: 60, dire: (x) => `${x} ${Math.abs(x) > 1 ? 'points' : 'point'}`,
    creer: (r) => ({ questions: fois(45, () => {
      const g = h(r, 0, 2), a = g === 2 ? h(r, 3, 9) : h(r, 8, 49), b = g === 2 ? h(r, 3, 9) : h(r, 4, g ? a - 3 : 39), bon = g === 2 ? a * b : g ? a - b : a + b;
      const faux = melanger([bon + 1, bon - 1, bon + 2, bon + 10, bon - 10, bon - 2].filter((x) => x > 0), r).slice(0, 3);
      return { t: `${a} ${g === 2 ? '×' : g ? '−' : '+'} ${b}`, choix: melanger([bon, ...faux], r), bon };
    }) }) },
  { id: 'intrus', nom: 'Trouve l’intrus', consigne: 'Une case n’a pas tout à fait la même couleur. Trouve-la, encore et encore, pendant 25 secondes.', aide: 'L’intrus frémit un tout petit peu.', sens: 'haut', min: -20, max: 60, dire: (x) => `${x} ${Math.abs(x) > 1 ? 'trouvés' : 'trouvé'}`,
    creer: (r) => ({ tours: fois(45, (i) => { const t = Math.min(6, 3 + Math.floor(i / 3)); return { t, i: h(r, 0, t * t - 1), teinte: h(r, 0, 359), ecart: Math.max(5, 16 - i) }; }) }) },
  { id: 'klaxons', nom: 'Tape les klaxons', consigne: 'Touche les klaxons verts dès qu’ils apparaissent, jamais les rouges.', aide: 'Une ombre te montre où le prochain va apparaître.', sens: 'haut', min: -30, max: 40, dire: (x) => `${x} ${Math.abs(x) > 1 ? 'points' : 'point'}`,
    creer: (r) => { let avant = -1; return { suite: fois(26, () => { let c; do c = h(r, 0, 8); while (c === avant); avant = c; return { c, rouge: r() < 0.25 }; }) }; } },
  { id: 'frein', nom: 'Coup de frein', consigne: 'Arrête le bus au plus près de l’arrêt. Cinq arrêts, de plus en plus rapides.', aide: 'Ton bus roule un quart moins vite que celui des autres.', sens: 'bas', min: 0, max: 100, dire: (x) => `${x} m d’écart en moyenne`,
    creer: (r) => ({ arrets: fois(5, (i) => ({ x: h(r, 35, 88), duree: 1900 - i * 230 })) }) },
  { id: 'slalom', nom: 'Slalom sur l’autoroute', consigne: 'Change de voie pour éviter les camions. Un choc, et c’est fini.', aide: 'Tu as droit à un choc gratuit.', sens: 'haut', min: 0, max: 600, dire: (x) => `${x} m`,
    creer: (r) => { let l = 1; return { rangs: fois(70, () => { const libre = Math.min(2, Math.max(0, l + h(r, -1, 1))); l = libre; return [0, 1, 2].map((v) => v !== libre && r() < 0.72); }) }; } },
  { id: 'doigts', nom: 'Tape vite', consigne: 'Tape le bouton le plus de fois possible en 8 secondes.', aide: 'Pour toi, une frappe sur quatre compte double.', sens: 'haut', min: 0, max: 220, dire: (x) => `${x} ${x > 1 ? 'frappes' : 'frappe'}`, creer: () => ({}) },
  { id: 'ordre', nom: 'Les numéros de siège', consigne: 'Touche les sièges de 1 à 16 dans l’ordre, le plus vite possible.', aide: 'Le prochain numéro est un peu plus gras que les autres.', sens: 'bas', min: 2500, max: 120_000, dire: (x) => `${s1(x)} s`,
    creer: (r) => ({ places: melanger(fois(16, (i) => i + 1), r) }) },
  { id: 'estime', nom: 'À vue de nez', consigne: 'Trois questions, trois estimations. Approche-toi le plus possible.', aide: 'On te donne une fourchette pour chaque question.', sens: 'bas', min: 0, max: 100, dire: (x) => `${x} % d’erreur`,
    creer: (r) => ({ questions: melanger(ESTIMATIONS, r).slice(0, 3).map((q) => { const annee = q.n > 1700 && q.n < 2030 && !q.unite, e = annee ? 12 : Math.max(2, Math.round(q.n * 0.15)), d = h(r, 0, e); return { ...q, annee, fourchette: [Math.max(0, q.n - d), q.n - d + e] }; }) }) },
  { id: 'couleurs', nom: 'Le piège des couleurs', consigne: 'Touche la couleur de l’encre, pas le mot écrit. 20 secondes.', aide: 'La bonne réponse a un petit point dans le coin.', sens: 'haut', min: -20, max: 60, dire: (x) => `${x} ${Math.abs(x) > 1 ? 'points' : 'point'}`,
    creer: (r) => ({ mots: fois(60, () => { const encre = h(r, 0, 3); return { encre, mot: r() < 0.2 ? encre : (encre + h(r, 1, 3)) % 4, ordre: melanger([0, 1, 2, 3], r) }; }) }) },
  { id: 'chemin', nom: 'Le bon chemin', consigne: 'Un chemin s’allume, puis s’éteint. Refais-le case par case, du bas vers le haut. Une erreur termine le niveau.', aide: 'Pour toi, le chemin reste un tout petit peu visible.', sens: 'haut', min: 0, max: 24, dire: (x) => `${x} ${x > 1 ? 'cases' : 'case'}`,
    creer: (r) => ({ niveaux: fois(4, () => { let c = h(r, 0, 4); return fois(6, () => { const x = c; c = Math.min(4, Math.max(0, c + h(r, -1, 1))); return x; }); }) }) },
];
export const miniDe = (id) => MINIS.find((m) => m.id === id);
