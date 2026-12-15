// Énigmes du code du chauffeur. Chacune est tirée au hasard, et coupée en morceaux que les joueurs se partagent.
import { melanger } from './commun.js';

const h = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const un = (r, t) => t[Math.floor(r() * t.length)];
const ORD = ['1er', '2e', '3e', '4e', '5e', '6e', '7e', '8e'];

/** Garde assez d'affirmations vraies pour qu'il ne reste qu'une solution, et retire les inutiles. */
function affirmations(pool, candidats, r) {
  let reste = candidats, garde = [];
  for (const a of melanger(pool, r)) {
    const suite = reste.filter(a.test);
    if (suite.length < reste.length) { garde.push(a); reste = suite; }
    if (reste.length === 1) break;
  }
  if (reste.length !== 1) return null;
  for (const a of [...garde]) {
    const sans = garde.filter((x) => x !== a);
    if (candidats.filter((c) => sans.every((x) => x.test(c))).length === 1) garde = sans;
  }
  return garde.map((a) => a.texte);
}

const CODES = Array.from({ length: 10_000 }, (_, n) => [...String(n).padStart(4, '0')].map(Number));
function chiffres(r) {
  for (;;) {
    const s = Array.from({ length: 4 }, () => h(r, 0, 9)), pool = [];
    for (let i = 0; i < 4; i++) {
      pool.push({ texte: `Le ${ORD[i]} chiffre est ${s[i] % 2 ? 'impair' : 'pair'}.`, test: (c) => c[i] % 2 === s[i] % 2 });
      pool.push({ texte: `Le ${ORD[i]} chiffre est ${s[i] >= 5 ? 'au moins 5' : 'plus petit que 5'}.`, test: (c) => (c[i] >= 5) === (s[i] >= 5) });
      for (let j = 0; j < 4; j++) {
        if (i === j) continue;
        const d = s[i] - s[j];
        if (d > 0) pool.push({ texte: `Le ${ORD[i]} chiffre vaut ${d} de plus que le ${ORD[j]}.`, test: (c) => c[i] - c[j] === d });
        if (s[j] && s[i] === 2 * s[j]) pool.push({ texte: `Le ${ORD[i]} chiffre est le double du ${ORD[j]}.`, test: (c) => c[i] === 2 * c[j] });
        if (i < j) pool.push({ texte: `Le ${ORD[i]} et le ${ORD[j]} chiffre font ${s[i] + s[j]} en tout.`, test: (c) => c[i] + c[j] === s[i] + s[j] });
      }
    }
    const somme = s.reduce((a, b) => a + b);
    pool.push({ texte: `Les quatre chiffres additionnés font ${somme}.`, test: (c) => c[0] + c[1] + c[2] + c[3] === somme });
    const textes = affirmations(pool, CODES, r);
    if (textes?.length >= 3) return { consigne: 'Trouvez le code à 4 chiffres. Chacun a une partie des indices.', morceaux: textes.map((texte) => ({ texte })), saisie: { genre: 'chiffres', n: 4 }, solution: s.join('') };
  }
}

const COULEURS = ['rouge', 'bleu', 'jaune', 'vert', 'blanc'];
function fils(r) {
  const f = Array.from({ length: h(r, 5, 6) }, () => un(r, COULEURS)), nb = (c) => f.filter((x) => x === c).length, n = f.length;
  const cond = melanger([
    ...COULEURS.flatMap((c) => [
      { texte: `S’il n’y a aucun fil ${c}`, vrai: nb(c) === 0 }, { texte: `S’il y a au moins deux fils ${c}s`, vrai: nb(c) >= 2 },
      { texte: `Si le premier fil est ${c}`, vrai: f[0] === c }, { texte: `Si le dernier fil est ${c}`, vrai: f[n - 1] === c },
    ]),
    { texte: 'S’il y a 6 fils', vrai: n === 6 }, { texte: 'Si deux fils voisins sont de la même couleur', vrai: f.some((x, i) => i && x === f[i - 1]) },
  ], r);
  const vraie = cond.find((c) => c.vrai), fausses = cond.filter((c) => !c.vrai).slice(0, h(r, 1, 3)), apres = cond.filter((c) => c !== vraie && !fausses.includes(c)).slice(0, 4 - fausses.length);
  const regles = [...fausses, vraie, ...apres].map((c) => ({ ...c, fil: h(r, 1, n) }));
  return {
    consigne: 'Un seul fil à couper. Les règles se lisent dans l’ordre : la première qui est vraie gagne.',
    morceaux: [{ fils: f }, ...regles.map((x, i) => ({ texte: `Règle ${i + 1}. ${x.texte}, coupez le fil n° ${x.fil}.` }))],
    saisie: { genre: 'choix', options: f.map((_, i) => `Fil ${i + 1}`) }, solution: regles.find((x) => x.vrai).fil - 1,
  };
}

const permutations = (t) => (t.length < 2 ? [t] : t.flatMap((x, i) => permutations([...t.slice(0, i), ...t.slice(i + 1)]).map((p) => [x, ...p])));
function sieges(r) {
  const noms = melanger(['Nina', 'Oscar', 'Lila', 'Sacha', 'Noé', 'Maya', 'Jules'], r).slice(0, 5), s = melanger(noms, r), P = permutations(noms), pool = [];
  for (const a of noms) {
    const i = s.indexOf(a);
    if (i > 0 && i < 4) pool.push({ texte: `${a} n’est ni à l’avant ni au fond.`, test: (p) => p.indexOf(a) > 0 && p.indexOf(a) < 4 });
    for (const b of noms) {
      const j = s.indexOf(b);
      if (i === j) continue;
      if (j === i + 1) pool.push({ texte: `${b} est juste derrière ${a}.`, test: (p) => p.indexOf(b) === p.indexOf(a) + 1 });
      if (i < j) pool.push({ texte: `${a} est quelque part devant ${b}.`, test: (p) => p.indexOf(a) < p.indexOf(b) });
      if (j === i + 2) pool.push({ texte: `Il y a exactement une personne entre ${a} et ${b}.`, test: (p) => Math.abs(p.indexOf(a) - p.indexOf(b)) === 2 });
      if (i < j && j !== i + 1) pool.push({ texte: `${a} et ${b} ne se touchent pas.`, test: (p) => Math.abs(p.indexOf(a) - p.indexOf(b)) > 1 });
    }
  }
  let textes;
  do textes = affirmations(pool, P, r); while (!textes || textes.length < 3);
  return { consigne: 'Remettez les cinq passagers dans l’ordre, de l’avant vers le fond du bus.', morceaux: textes.map((texte) => ({ texte })), saisie: { genre: 'ordre', options: [...noms].sort() }, solution: s.join(',') };
}

const SYMBOLES = ['▲', '●', '■', '◆', '★', '✚', '♥', '☀'];
function symboles(r) {
  const valeurs = melanger([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], r), sy = melanger(SYMBOLES, r), suite = Array.from({ length: 4 }, () => h(r, 0, 7)), legende = sy.map((s, i) => `${s} = ${valeurs[i]}`);
  const lots = [0, 1, 2, 3].map((k) => melanger(legende, r) && legende.filter((_, i) => i % 4 === k).join('   '));
  return { consigne: 'Traduisez les symboles en chiffres.', morceaux: [{ grand: suite.map((i) => sy[i]).join(' ') }, ...lots.map((texte) => ({ texte: `Légende : ${texte}` }))], saisie: { genre: 'chiffres', n: 4 }, solution: suite.map((i) => valeurs[i]).join('') };
}

const MOTS_4 = ['PONT', 'ROUE', 'GARE', 'QUAI', 'PNEU', 'VOIE', 'SAC', 'PORT', 'VITRE', 'SOUTE', 'PHARE', 'FREIN', 'ROUTE', 'CARTE'];
function clignotants(r) {
  const mot = un(r, MOTS_4), utiles = [...new Set(mot)], leurres = melanger([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter((l) => !utiles.includes(l)), r).slice(0, 12 - utiles.length);
  const lettres = melanger([...utiles, ...leurres], r), codes = melanger(Array.from({ length: 16 }, (_, n) => [...n.toString(2).padStart(4, '0')].map((b) => (b === '1' ? '▶' : '◀')).join('')), r);
  const code = Object.fromEntries(lettres.map((l, i) => [l, codes[i]])), lots = [0, 1, 2, 3].map((k) => lettres.filter((_, i) => i % 4 === k));
  return { consigne: 'Les clignotants épellent un mot. Chaque lettre, c’est quatre clignotements à gauche ou à droite.', morceaux: [{ lignes: [...mot].map((l) => code[l]) }, ...lots.map((ls) => ({ lignes: ls.map((l) => `${l}  ${code[l]}`) }))], saisie: { genre: 'mot', n: mot.length }, solution: mot };
}

/** Labyrinthe 4 × 4 : un seul chemin. Les murs sont répartis entre les joueurs. */
function labyrinthe(r) {
  const T = 4, vu = new Set([0]), pile = [0], ouvert = new Set(), bord = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`;
  const voisines = (c) => [c % T ? c - 1 : -1, c % T < T - 1 ? c + 1 : -1, c - T, c + T].filter((x) => x >= 0 && x < T * T);
  while (pile.length) {
    const c = pile.at(-1), libres = voisines(c).filter((x) => !vu.has(x));
    if (!libres.length) { pile.pop(); continue; }
    const s = un(r, libres);
    ouvert.add(bord(c, s)); vu.add(s); pile.push(s);
  }
  const chemin = (de, a, vus = [de]) => { if (de === a) return vus; for (const x of voisines(de)) if (!vus.includes(x) && ouvert.has(bord(de, x))) { const c = chemin(x, a, [...vus, x]); if (c) return c; } return null; };
  let depart, arrivee, c;
  do { depart = h(r, 0, 15); arrivee = h(r, 0, 15); c = chemin(depart, arrivee); } while (c.length < 6);
  const murs = melanger(Array.from({ length: 16 }, (_, a) => voisines(a).filter((b) => b > a && !ouvert.has(bord(a, b))).map((b) => [a, b])).flat(), r);
  const fleche = (a, b) => ({ [-1]: '←', 1: '→', [-T]: '↑', [T]: '↓' }[b - a]);
  return {
    consigne: 'Guidez le bus jusqu’au drapeau. Quelqu’un voit la carte, les autres voient les murs. Un seul choc et tout est à refaire.',
    morceaux: [{ grille: { depart, arrivee } }, ...[0, 1, 2].map((k) => ({ grille: { murs: murs.filter((_, i) => i % 3 === k) } }))],
    saisie: { genre: 'fleches' }, solution: c.slice(1).map((x, i) => fleche(c[i], x)).join(''), ouvert: [...ouvert], depart, arrivee,
  };
}

function horaires(r) {
  const hm = (m) => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`, min = (m) => (m < 60 ? `${m} minutes` : hm(m));
  const depart = h(r, 7 * 12, 14 * 12) * 5, route = h(r, 14, 40) * 5, pause = h(r, 2, 6) * 5, bouchon = h(r, 2, 9) * 5, montre = h(r, 1, 4) * 5, avance = r() < 0.5;
  const vrai = depart + route + pause + bouchon, total = vrai;
  return {
    consigne: 'À quelle heure exacte le bus arrive-t-il ? Répondez en quatre chiffres, par exemple 0930.',
    morceaux: [
      { texte: `À la montre du chauffeur, il était ${hm(depart + (avance ? montre : -montre))} au départ.` }, { texte: `La montre du chauffeur ${avance ? 'avance' : 'retarde'} de ${montre} minutes.` },
      { texte: `Sans s’arrêter, la route prend ${min(route)}.` }, { texte: `Il y a une pause de ${pause} minutes.` }, { texte: `Un bouchon fait perdre ${bouchon} minutes.` },
    ],
    saisie: { genre: 'chiffres', n: 4 }, solution: `${String(Math.floor(total / 60)).padStart(2, '0')}${String(total % 60).padStart(2, '0')}`,
  };
}

const MOTS = ['VALISE', 'VOLANT', 'TUNNEL', 'MOTEUR', 'BAGAGE', 'VOYAGE', 'CASQUE', 'BILLET', 'PASSAGER', 'KLAXON', 'TERMINUS', 'CEINTURE', 'CHAUFFEUR'];
function lettres(r) {
  const mot = un(r, MOTS), ls = melanger([...mot].map((l, i) => `La ${i ? `${i + 1}e` : '1re'} lettre est un ${l}.`), r), n = Math.min(4, Math.ceil(ls.length / 2));
  return { consigne: `Le mot de passe a ${mot.length} lettres. Vous les avez toutes, mais dans le désordre.`, morceaux: Array.from({ length: n }, (_, k) => ({ lignes: ls.filter((_, i) => i % n === k) })), saisie: { genre: 'mot', n: mot.length }, solution: mot };
}

export const TYPES = { chiffres, fils, sieges, symboles, clignotants, labyrinthe, horaires, lettres };
export const creerEnigmeCode = (type, rand = Math.random) => ({ type, ...TYPES[type](rand) });

const normal = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ\s]/g, '').toUpperCase();
export function verifier(e, v) {
  if (e.saisie.genre === 'choix') return v === e.solution;
  if (e.saisie.genre === 'ordre') return Array.isArray(v) && v.join(',') === e.solution;
  if (e.saisie.genre !== 'fleches') return normal(v) === e.solution;
  let c = e.depart; // tout chemin sans choc est accepté
  for (const f of String(v)) {
    const s = c + ({ '←': -1, '→': 1, '↑': -4, '↓': 4 }[f] ?? 99);
    if (!e.ouvert.includes(`${Math.min(c, s)}-${Math.max(c, s)}`)) return false;
    c = s;
  }
  return c === e.arrivee;
}

/** Un coup de pouce qui ne donne pas tout. */
export function indiceDe(e) {
  if (e.saisie.genre === 'choix') return `La bonne règle parle du ${e.saisie.options[e.solution].toLowerCase()}.`;
  if (e.saisie.genre === 'ordre') return `À l’avant, c’est ${e.solution.split(',')[0]}. Au fond, c’est ${e.solution.split(',').at(-1)}.`;
  if (e.saisie.genre === 'fleches') return `Le chemin commence par ${[...e.solution].slice(0, 3).join(' ')}`;
  return `${e.saisie.genre === 'mot' ? 'Le mot' : 'Le code'} commence par ${e.solution.slice(0, 2)}.`;
}

export const SCENARIOS = [
  { id: 'porte', nom: 'La porte bloquée', intro: 'Le bus est arrivé, mais la porte refuse de s’ouvrir et le chauffeur est parti avec les clés. Son boîtier de secours clignote sur le tableau de bord.', fin: 'La porte s’ouvre. Tout le monde respire enfin.',
    etapes: [['lettres', 'Le boîtier demande un mot de passe.'], ['chiffres', 'Un clavier sort du tableau de bord.'], ['fils', 'Derrière le clavier, des fils.'], ['symboles', 'Un deuxième écran s’allume, rempli de symboles.'], ['horaires', 'Dernière sécurité : l’horloge de bord.']] },
  { id: 'moteur', nom: 'Le moteur en panne', intro: 'Au milieu de nulle part, le moteur tousse puis s’arrête. Le manuel du chauffeur est éparpillé entre tous les sièges.', fin: 'Le moteur ronronne. Le bus repart sous les applaudissements.',
    etapes: [['fils', 'Le capot cache un nœud de câbles.'], ['symboles', 'Des voyants étranges s’allument.'], ['sieges', 'Le poids est mal réparti : replacez les passagers.'], ['chiffres', 'Il faut le code de redémarrage.'], ['clignotants', 'Les clignotants essaient de vous dire quelque chose.']] },
  { id: 'tunnel', nom: 'Le tunnel sans fin', intro: 'Vous roulez dans ce tunnel depuis une heure. Il ne fait que trois kilomètres. Quelqu’un a changé les panneaux.', fin: 'La lumière du jour, enfin. Et personne ne saura jamais.',
    etapes: [['labyrinthe', 'Premier embranchement, dans le noir.'], ['clignotants', 'Une voiture devant vous fait des signaux.'], ['chiffres', 'Une barrière à code bloque la voie.'], ['labyrinthe', 'Le tunnel se divise encore.'], ['lettres', 'La sortie attend un mot.']] },
  { id: 'soute', nom: 'La soute verrouillée', intro: 'Les valises sont dans la soute, la soute est fermée, et il reste très peu de temps avant que le bus reparte sans vous.', fin: 'La soute s’ouvre, et même la bonne valise est devant.',
    etapes: [['sieges', 'Le cadenas veut savoir qui était assis où.'], ['symboles', 'Une étiquette à moitié effacée.'], ['lettres', 'Un mot est gravé dans la serrure.'], ['fils', 'L’alarme se déclenche : vite, le bon fil.'], ['chiffres', 'Le dernier cadenas a quatre molettes.']] },
  { id: 'gps', nom: 'Le GPS fou', intro: '« Faites demi-tour dès que possible. » Le GPS répète ça depuis vingt minutes et il a pris le contrôle du volant.', fin: '« Vous êtes arrivés à destination. » Il avait presque l’air déçu.',
    etapes: [['horaires', 'Le GPS ne croit plus à votre heure d’arrivée.'], ['labyrinthe', 'Il faut lui dicter la route.'], ['symboles', 'Il ne parle plus qu’en symboles.'], ['clignotants', 'Il se met à clignoter.'], ['labyrinthe', 'Dernier carrefour, il résiste.']] },
  { id: 'fantome', nom: 'Le chauffeur fantôme', intro: 'Le bus roule. Le siège du chauffeur est vide. Une voix dans le micro annonce : « Prouvez-moi que vous méritez d’arriver. »', fin: 'Le bus se gare tout seul. Sur le siège, une casquette et un mot : « Bien joué. »',
    etapes: [['clignotants', 'Les lumières du plafond s’affolent.'], ['sieges', 'La voix demande qui est assis où.'], ['horaires', 'Toutes les montres se sont arrêtées.'], ['fils', 'Sous le volant, des fils bougent tout seuls.'], ['lettres', 'La voix attend un dernier mot.']] },
];
