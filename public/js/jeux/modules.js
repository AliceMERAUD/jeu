// Les modules de « L'IA a pris le volant », et le manuel qui va avec.
// Le manuel est tiré d'une graine : même graine et même niveau, même manuel. Le serveur n'envoie donc que deux nombres aux
// guides, et leur téléphone réécrit les pages. Si tu changes quoi que ce soit ici, augmente VERSION.
import { melanger } from './commun.js';

export const VERSION = 1;

/** Hasard reproductible (mulberry32). */
export function hasard(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const h = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const un = (r, l) => l[Math.floor(r() * l.length)];
const fois = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const memes = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// ————— Le bus : ce que seul le pilote voit, et que le manuel demande —————
const VOYANTS = ['HUILE', 'FREIN', 'MOTEUR', 'PORTES', 'ESSENCE'];
const chiffres = (b) => b.plaque.replace(/\D/g, '');
export function creerBus(r) {
  const c = 'BCDFGHJKLMNPQRSTVWXZ', l = () => (r() < 0.16 ? un(r, 'AEU') : un(r, c));
  return { plaque: `${l()}${l()}-${h(r, 1, 9)}${h(r, 0, 9)}${h(r, 0, 9)}-${l()}${l()}`, ligne: h(r, 10, 99), valises: h(r, 0, 5), voyants: melanger(VOYANTS, r).slice(0, 3).map((n) => ({ n, on: r() < 0.5 })) };
}
const condBus = (r) => un(r, [{ k: 'paire' }, { k: 'impaire' }, { k: 'voyelle' }, { k: 'valises', n: h(r, 1, 3) }, { k: 'peu', n: h(r, 2, 4) }, { k: 'voyant', n: un(r, VOYANTS) }, { k: 'lignePaire' }, { k: 'ligneGrande' }]);
const plusieurs = (c) => `${c}s`;
const NOMBRES = { paire: 'pair', impaire: 'impair' };

const que = (c) => { const t = dire(c); return t.startsWith('il') ? `qu’${t}` : `que ${t}`; };
/** Une condition en français. */
export function dire(c) {
  switch (c.k) {
    case 'paire': case 'impaire': return `le dernier chiffre de la plaque est ${NOMBRES[c.k]}`;
    case 'voyelle': return 'la plaque contient une voyelle';
    case 'valises': return `il y a plus de ${c.n} valise${c.n > 1 ? 's' : ''} en soute`;
    case 'peu': return `il y a moins de ${c.n} valises en soute`;
    case 'voyant': return `il y a un voyant ${c.n} allumé`;
    case 'lignePaire': return 'le numéro de ligne est pair';
    case 'ligneGrande': return 'le numéro de ligne est plus grand que 50';
    case 'aucun': return `il n’y a aucun fil ${c.c}`;
    case 'un': return `il y a exactement un fil ${c.c}`;
    case 'plus': return `il y a plus d’un fil ${c.c}`;
    case 'premier': return `le premier fil est ${c.c}`;
    case 'dernier': return `le dernier fil est ${c.c}`;
    case 'sien': return `il est ${c.cs[0]} ou ${c.cs[1]}`;
    case 'voisin': return `le levier juste à sa gauche est ${c.cs[0]} ou ${c.cs[1]}`;
    case 'couleur': return `le bouton est ${c.c}`;
    case 'mot': return `le bouton dit « ${c.m} »`;
    case 'couleurEt': return `le bouton est ${c.c} et ${que(c.si)}`;
    case 'motEt': return `le bouton dit « ${c.m} » et ${que(c.si)}`;
    case 'plusValise': return `il y a plus d’une valise ${feminin(c.c)}`;
    case 'aucuneValise': return `il n’y a aucune valise ${feminin(c.c)}`;
    case 'lourde': return `une valise pèse plus de ${c.n} kg`;
    case 'toutes': return 'les valises sont toutes de couleurs différentes';
    default: return '?';
  }
}
export const feminin = (c) => ({ bleu: 'bleue', vert: 'verte', noir: 'noire', blanc: 'blanche', violet: 'violette' }[c] ?? c);

/** Est-ce vrai ? m : ce que la condition regarde dans le module (couleurs des fils, bouton…). */
export function vrai(c, b, m = {}) {
  const combien = (l, x) => l.filter((y) => y === x).length;
  switch (c.k) {
    case 'paire': return Number(chiffres(b).at(-1)) % 2 === 0;
    case 'impaire': return Number(chiffres(b).at(-1)) % 2 === 1;
    case 'voyelle': return /[AEIOUY]/.test(b.plaque);
    case 'valises': return b.valises > c.n;
    case 'peu': return b.valises < c.n;
    case 'voyant': return b.voyants.some((v) => v.n === c.n && v.on);
    case 'lignePaire': return b.ligne % 2 === 0;
    case 'ligneGrande': return b.ligne > 50;
    case 'aucun': return combien(m.fils, c.c) === 0;
    case 'un': return combien(m.fils, c.c) === 1;
    case 'plus': return combien(m.fils, c.c) > 1;
    case 'premier': return m.fils[0] === c.c;
    case 'dernier': return m.fils.at(-1) === c.c;
    case 'sien': return c.cs.includes(m.couleurs[m.i]);
    case 'voisin': return c.cs.includes(m.couleurs[m.i - 1]);
    case 'couleur': return m.couleur === c.c;
    case 'mot': return m.mot === c.m;
    case 'couleurEt': return m.couleur === c.c && vrai(c.si, b, m);
    case 'motEt': return m.mot === c.m && vrai(c.si, b, m);
    case 'plusValise': return m.valises.filter((v) => v.c === c.c).length > 1;
    case 'aucuneValise': return !m.valises.some((v) => v.c === c.c);
    case 'lourde': return m.valises.some((v) => v.kg > c.n);
    case 'toutes': return new Set(m.valises.map((v) => v.c)).size === m.valises.length;
    default: return false;
  }
}
/** Première règle qui s'applique. La dernière n'a pas de condition : c'est le « sinon ». */
const premiere = (regles, b, m) => regles.findIndex((x) => !x.si || vrai(x.si, b, m));
/** Fabrique un module en visant une règle au hasard, sinon on tomberait toujours sur les mêmes. */
function viser(r, regles, b, fabriquer) {
  const but = h(r, 0, regles.length - 1);
  let m;
  for (let k = 0; k < 80; k++) { m = fabriquer(); if (premiere(regles, b, m) === but) return m; }
  return m;
}

const C_FILS = ['rouge', 'bleu', 'jaune', 'noir', 'blanc', 'vert'], C_LEVIERS = ['rouge', 'bleu', 'jaune', 'vert'], C_BOUTON = ['rouge', 'bleu', 'jaune', 'blanc', 'vert'];
export const BANDES = ['bleu', 'rouge', 'jaune', 'blanc'];
const MOTS_BOUTON = ['STOP', 'OUVRIR', 'KLAXON', 'PAUSE'];
const C_VALISES = ['rouge', 'bleu', 'jaune', 'noir'];
export const ORDRES = { leger: 'de la plus légère à la plus lourde', lourd: 'de la plus lourde à la plus légère', alpha: 'par ordre alphabétique des étiquettes', inverse: 'par ordre alphabétique inversé des étiquettes', gauche: 'de gauche à droite', droite: 'de droite à gauche' };
export const FEUX = ['rouge', 'bleu', 'vert', 'jaune'];
// Des mots qui se prononcent pareil ou presque : c'est tout l'intérêt, il faut les épeler.
const AFFICHES = ['CAR', 'QUART', 'QU’ART', 'CARRE', 'ARRÊT', 'ARRÊTE', 'À RAIE', 'VERS', 'VERT', 'VERRE', 'VER', 'RIEN', 'VIDE', 'ROUE', 'ROUX', 'PNEU', 'PEUT-ÊTRE', 'CENT', 'SANS', 'SANG', 'S’EN'];
const REPONSES = ['OUI', 'OUÏE', 'OUAIS', 'NON', 'NOM', 'LÀ', 'LAS', 'L’AS', 'EUH', 'HEU', 'HEIN', 'UN', 'ATTENDS', 'ATTEND', 'PRÊT', 'PRÈS', 'QUOI', 'COI', 'ENCORE', 'EN CORPS'];
const MOTS5 = 'ROUTE PLAGE HOTEL TRAIN PNEUS GARES METRO PORTE SIEGE VITRE LIGNE ARRET PEAGE PHARE FREIN PANNE PAUSE CARTE TEMPS LOURD VILLE PONTS PARIS LILLE BREST DIJON TOURS NIMES MILAN MARIN NUAGE PLUIE AVION VELOS MOTOS CHIEN VACHE FORET CHAMP FERME LIVRE CHIPS PIZZA GLACE SUCRE POMME VESTE GANTS RADIO HUILE TENTE SABLE MONDE OUEST ROUES MOULE BALLE TABLE'.split(' ');
const VILLES = 'NICE LILLE PARIS LYON BREST DIJON TOURS NIMES REIMS ROUEN METZ NANCY LENS CAEN ROME MILAN BERNE GENES PORTO TURIN'.split(' ');
export const MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' };
export const NB_SYMBOLES = 40;

const TERMES = {
  valises: ['le nombre de valises en soute', (b) => b.valises],
  fin: ['le dernier chiffre de la plaque', (b) => Number(chiffres(b)[2])],
  debut: ['le premier chiffre de la plaque', (b) => Number(chiffres(b)[0])],
  voyants: ['le nombre de voyants allumés', (b) => b.voyants.filter((v) => v.on).length],
  ligne: ['le deuxième chiffre du numéro de ligne', (b) => b.ligne % 10],
  t0: ['le premier chiffre du ticket', (b, m) => Number(m.ticket[0])],
  t1: ['le deuxième chiffre du ticket', (b, m) => Number(m.ticket[1])],
  t2: ['le troisième chiffre du ticket', (b, m) => Number(m.ticket[2])],
  t3: ['le dernier chiffre du ticket', (b, m) => Number(m.ticket[3])],
};
export const direTerme = (t) => TERMES[t][0];
const calculer = (l, b, m) => (TERMES[l.a][1](b, m) + (l.b ? TERMES[l.b][1](b, m) : 0) + l.plus + (l.si && vrai(l.si, b) ? l.bonus : 0)) % 10;

// ————— Labyrinthes —————
export const passage = (g, a, b) => g.ouvert.includes(Math.min(a, b) * 100 + Math.max(a, b));
const voisins = (c, t) => [c % t ? c - 1 : -1, c % t < t - 1 ? c + 1 : -1, c - t, c + t].filter((x) => x >= 0 && x < t * t);
function labyrinthe(r, t, reperes) {
  const ouvert = [], vus = new Set([0]), pile = [0];
  while (pile.length) {
    const c = pile.at(-1), l = voisins(c, t).filter((x) => !vus.has(x));
    if (!l.length) { pile.pop(); continue; }
    const n = un(r, l);
    vus.add(n); pile.push(n); ouvert.push(Math.min(c, n) * 100 + Math.max(c, n));
  }
  return { t, reperes, ouvert };
}
export function distances(g, de) {
  const d = { [de]: 0 }, f = [de];
  for (const c of f) for (const n of voisins(c, g.t)) if (!(n in d) && passage(g, c, n)) { d[n] = d[c] + 1; f.push(n); }
  return d;
}

/** des : premier niveau où il apparaît. cout : secondes qu'il demande à un groupe qui connaît.
 *  regles(r, niveau) → la page du manuel. creer(r, R, bus, niveau) → le module. agir → 'resolu', 'avance', 'faux' ou rien.
 *  vue : ce que le pilote voit (jamais la solution). */
export const MODULES = {
  fils: {
    nom: 'Les fils', court: 'Fils', des: 1, cout: 45,
    regles: (r) => Object.fromEntries([3, 4, 5, 6].map((n) => {
      const sortes = melanger(['aucun', 'un', 'plus', 'premier', 'dernier', 'bus', 'bus'], r).slice(0, n < 5 ? 3 : 4);
      let avant = 0;
      const nieme = () => { let x; do x = h(r, 1, n); while (x === avant); avant = x; return { k: 'n', n: x }; };
      const l = sortes.map((k) => { const c = un(r, C_FILS); return { si: k === 'bus' ? condBus(r) : { k, c }, alors: ['plus', 'un'].includes(k) && r() < 0.6 ? { k: 'de', c, seul: k === 'un' } : nieme() }; });
      return [n, [...l, { alors: nieme() }]];
    })),
    creer(r, R, b, niv) {
      const n = niv < 3 ? h(r, 3, 4) : niv < 6 ? h(r, 4, 5) : h(r, 5, 6), m = viser(r, R[n], b, () => { const c = melanger(C_FILS, r).slice(0, h(r, 3, 5)); return { fils: fois(n, () => un(r, c)) }; });
      const { alors } = R[n][premiere(R[n], b, m)];
      return { ...m, coupes: [], sol: alors.k === 'n' ? alors.n - 1 : m.fils.lastIndexOf(alors.c) };
    },
    agir(m, a) { if (!(a.i >= 0 && a.i < m.fils.length) || m.coupes.includes(a.i)) return null; m.coupes.push(a.i); return a.i === m.sol ? 'resolu' : 'faux'; },
    vue: ({ fils, coupes }) => ({ fils, coupes }),
  },
  leviers: {
    nom: 'Les leviers', court: 'Leviers', des: 1, cout: 50,
    regles: (r) => fois(5, (i) => { const cs = melanger(C_LEVIERS, r).slice(0, 2), k = r(); return k < 0.4 ? { k: 'sien', cs } : k < 0.65 && i > 0 ? { k: 'voisin', cs } : condBus(r); }),
    creer(r, R, b, niv) {
      const n = niv < 3 ? 3 : niv < 6 ? 4 : 5, couleurs = fois(n, () => un(r, C_LEVIERS)), sol = couleurs.map((_, i) => vrai(R[i], b, { couleurs, i }));
      let depart; do depart = fois(n, () => r() < 0.5); while (memes(depart, sol));
      return { couleurs, depart, sol };
    },
    agir(m, a) { if (!Array.isArray(a.valeur) || a.valeur.length !== m.sol.length) return null; return memes(a.valeur.map(Boolean), m.sol) ? 'resolu' : 'faux'; },
    vue: ({ couleurs, depart }) => ({ couleurs, depart }),
  },
  panneaux: {
    nom: 'Les panneaux', court: 'Panneaux', des: 1, cout: 60,
    regles(r, niv) { const [nb, long, choix] = niv < 4 ? [4, 6, 15] : niv < 8 ? [5, 7, 19] : [6, 7, 22], l = melanger(fois(NB_SYMBOLES, (i) => i), r).slice(0, choix); return fois(nb, () => melanger(l, r).slice(0, long)); },
    creer(r, R) {
      let col, q;
      do { col = un(r, R); q = melanger(col, r).slice(0, 4); } while (R.filter((c) => q.every((x) => c.includes(x))).length > 1);
      return { boutons: q, sol: [...q].sort((x, y) => col.indexOf(x) - col.indexOf(y)), faits: [] };
    },
    agir(m, a) {
      const s = m.boutons[a.i];
      if (s === undefined || m.faits.includes(s)) return null;
      if (m.sol[m.faits.length] !== s) return 'faux';
      m.faits.push(s);
      return m.faits.length === 4 ? 'resolu' : 'avance';
    },
    vue: ({ boutons, faits }) => ({ boutons, faits }),
  },
  soute: {
    nom: 'La soute', court: 'Soute', des: 1, cout: 45,
    regles(r) {
      const [c1, c2] = melanger(C_VALISES, r), o = melanger(Object.keys(ORDRES), r);
      return [...melanger([{ k: 'plusValise', c: c1 }, { k: 'aucuneValise', c: c2 }, { k: 'lourde', n: h(r, 20, 26) }, { k: 'toutes' }, condBus(r)], r).slice(0, 4).map((si, i) => ({ si, ordre: o[i] })), { ordre: o[4] }];
    },
    creer(r, R, b, niv) {
      const n = niv < 4 ? 4 : 5, m = viser(r, R, b, () => { const kg = melanger(fois(25, (i) => i + 4), r), e = melanger([...'ABCDEFGHJKLMNPRSTV'], r); return { valises: fois(n, (i) => ({ c: un(r, C_VALISES), kg: kg[i], e: e[i] })) }; });
      const { ordre } = R[premiere(R, b, m)], i = fois(n, (x) => x), v = m.valises;
      const tri = { leger: (x, y) => v[x].kg - v[y].kg, lourd: (x, y) => v[y].kg - v[x].kg, alpha: (x, y) => (v[x].e < v[y].e ? -1 : 1), inverse: (x, y) => (v[x].e > v[y].e ? -1 : 1), gauche: (x, y) => x - y, droite: (x, y) => y - x }[ordre];
      return { ...m, sol: i.sort(tri), faits: [] };
    },
    agir(m, a) {
      if (!m.valises[a.i] || m.faits.includes(a.i)) return null;
      if (m.sol[m.faits.length] !== a.i) return 'faux';
      m.faits.push(a.i);
      return m.faits.length === m.sol.length ? 'resolu' : 'avance';
    },
    vue: ({ valises, faits }) => ({ valises, faits }),
  },
  bouton: {
    nom: 'Le gros bouton', court: 'Bouton', des: 2, cout: 50,
    regles(r) {
      const c = melanger(C_BOUTON, r), m = melanger(MOTS_BOUTON, r);
      let gestes; do gestes = melanger(['bref', 'bref', 'tenir', 'tenir', 'tenir'], r); while (gestes[3] === gestes[4]); // sinon l'avant-dernière règle ne servirait à rien
      const l = melanger([{ k: 'couleurEt', c: c[0], si: condBus(r) }, { k: 'motEt', m: m[0], si: condBus(r) }, { k: 'mot', m: m[1] }, { k: 'couleur', c: c[1] }], r).map((si, i) => ({ si, geste: gestes[i] }));
      const ch = melanger([1, 2, 3, 4, 5, 6, 7, 8, 9], r);
      return { regles: [...l, { geste: gestes[4] }], bandes: Object.fromEntries(BANDES.map((x, i) => [x, ch[i]])) };
    },
    creer(r, R, b) { const m = viser(r, R.regles, b, () => ({ couleur: un(r, C_BOUTON), mot: un(r, MOTS_BOUTON) })); return { ...m, sol: R.regles[premiere(R.regles, b, m)].geste, tenu: null, bande: un(r, BANDES) }; },
    agir(m, a, R, jeu) {
      if (a.geste === 'bref' && !m.tenu) return m.sol === 'bref' ? 'resolu' : 'faux';
      if (a.geste === 'tenir' && !m.tenu) { m.tenu = m.bande; return 'avance'; }
      if (a.geste !== 'relacher' || !m.tenu) return null;
      // Le réseau prend du temps : on croit le chrono affiché chez le pilote, à 2 secondes près.
      const s = Math.abs(a.affiche - jeu.reste) <= 2 ? a.affiche : jeu.reste, ok = m.sol === 'tenir' && `${Math.floor(s / 60)}${String(s % 60).padStart(2, '0')}`.includes(String(R.bandes[m.tenu]));
      m.tenu = null;
      if (!ok) m.bande = un(jeu.r, BANDES);
      return ok ? 'resolu' : 'faux';
    },
    vue: ({ couleur, mot, tenu }) => ({ couleur, mot, tenu }),
  },
  girouette: {
    nom: 'La girouette', court: 'Girouette', des: 3, cout: 75,
    regles: (r, niv) => melanger(MOTS5, r).slice(0, niv < 7 ? 16 : 24).sort(),
    creer(r, R) {
      const mot = un(r, R), colonnes = fois(5, (i) => [mot[i]]), possible = (c) => R.filter((x) => [...x].every((l, i) => c[i].includes(l)));
      for (let essai = 0; essai < 400 && colonnes.some((c) => c.length < 5); essai++) {
        const i = colonnes.findIndex((c) => c.length < 5), l = r() < 0.75 && essai < 250 ? un(r, R)[i] : un(r, 'ABCDEFGHIJKLMNOPRSTUVZ'); // surtout des lettres des autres mots, pour brouiller
        if (colonnes[i].includes(l)) continue;
        const suite = colonnes.map((c, j) => (j === i ? [...c, l] : c));
        if (possible(suite).length === 1) colonnes[i].push(l);
      }
      const cols = colonnes.map((c) => melanger(c, r));
      return { colonnes: cols, mot };
    },
    agir(m, a) { return typeof a.valeur !== 'string' || a.valeur.length !== 5 ? null : a.valeur === m.mot ? 'resolu' : 'faux'; },
    vue: ({ colonnes }) => ({ colonnes }),
  },
  clignotants: {
    nom: 'Les clignotants', court: 'Clignotants', des: 3, cout: 70,
    regles(r) { // une table par cas, une ligne par nombre d'erreurs : couleur vue → couleur à toucher
      const table = () => fois(3, () => { const m = melanger(FEUX, r); return Object.fromEntries(FEUX.map((c, i) => [c, m[i]])); });
      return { si: un(r, [{ k: 'voyelle' }, { k: 'paire' }, { k: 'lignePaire' }]), oui: table(), non: table() };
    },
    creer: (r, R, b, niv) => ({ suite: fois(niv < 5 ? 3 : niv < 8 ? 4 : 5, () => un(r, FEUX)), etape: 0, saisie: 0, cas: vrai(R.si, b) ? 'oui' : 'non' }),
    agir(m, a, R, jeu) {
      if (!FEUX.includes(a.c)) return null;
      if (R[m.cas][Math.min(2, jeu.erreurs)][m.suite[m.saisie]] !== a.c) { m.saisie = 0; return 'faux'; }
      if (++m.saisie <= m.etape) return 'avance';
      m.etape++; m.saisie = 0;
      return m.etape === m.suite.length ? 'resolu' : 'avance';
    },
    vue: ({ suite, etape, saisie }) => ({ suite: suite.slice(0, etape + 1), saisie, total: suite.length }),
  },
  composteur: {
    nom: 'Le composteur', court: 'Composteur', des: 4, cout: 65,
    regles: (r) => fois(3, () => { const [a, b] = melanger(Object.keys(TERMES), r), double = r() < 0.7; return { a, b: double ? b : null, plus: double ? 0 : h(r, 1, 6), ...(r() < 0.6 && { si: condBus(r), bonus: h(r, 1, 5) }) }; }),
    creer(r, R, b) { const m = { ticket: String(h(r, 1000, 9999)) }; return { ...m, sol: R.map((l) => calculer(l, b, m)).join('') }; },
    agir(m, a) { return !/^\d{3}$/.test(a.valeur) ? null : a.valeur === m.sol ? 'resolu' : 'faux'; },
    vue: ({ ticket }) => ({ ticket }),
  },
  annonces: {
    nom: 'Les annonces', court: 'Annonces', des: 5, cout: 90,
    regles(r) {
      const mots = melanger(REPONSES, r).slice(0, 12), affiches = melanger(AFFICHES, r).slice(0, 12).sort();
      return { lire: Object.fromEntries(affiches.map((a) => [a, h(r, 0, 5)])), listes: Object.fromEntries([...mots].sort().map((m) => [m, melanger(mots, r).slice(0, 7)])) }; // 7 sur 12 : parmi 6 boutons, il y en a toujours au moins un
    },
    creer(r, R, b, niv) { return { total: niv < 8 ? 2 : 3, etape: 0, ...tirerAnnonce(r, R) }; },
    agir(m, a, R, jeu) {
      if (!m.boutons[a.i]) return null;
      const ok = m.boutons[a.i] === m.sol;
      if (ok && ++m.etape === m.total) return 'resolu';
      Object.assign(m, tirerAnnonce(jeu.r, R));
      return ok ? 'avance' : 'faux';
    },
    vue: ({ affiche, boutons, etape, total }) => ({ affiche, boutons, etape, total }),
  },
  gps: {
    nom: 'Le GPS', court: 'GPS', des: 6, cout: 80,
    regles(r, niv) { const t = niv < 8 ? 5 : 6, nb = niv < 8 ? 3 : 4, c = melanger(fois(t * t, (i) => i), r); return fois(nb, (i) => labyrinthe(r, t, [c[2 * i], c[2 * i + 1]])); },
    creer(r, R) {
      const g = un(r, R), n = h(r, 0, 1) ? g.reperes : [...g.reperes].reverse();
      let pos, but;
      do { pos = h(r, 0, g.t ** 2 - 1); but = h(r, 0, g.t ** 2 - 1); } while (!(distances(g, pos)[but] >= g.t + 1));
      return { t: g.t, reperes: n, pos, but, k: R.indexOf(g) };
    },
    agir(m, a, R) {
      const n = { gauche: m.pos % m.t ? m.pos - 1 : -1, droite: m.pos % m.t < m.t - 1 ? m.pos + 1 : -1, haut: m.pos - m.t, bas: m.pos + m.t }[a.sens];
      if (n === undefined || n < 0 || n >= m.t ** 2) return null;
      if (!passage(R[m.k], m.pos, n)) return 'faux';
      m.pos = n;
      return n === m.but ? 'resolu' : 'avance';
    },
    vue: ({ t, reperes, pos, but }) => ({ t, reperes, pos, but }),
  },
  sieges: {
    nom: 'La mémoire des sièges', court: 'Sièges', des: 7, cout: 85,
    regles(r) {
      return fois(4, (e) => Object.fromEntries([1, 2, 3, 4].map((d) => [d, e > 0 && r() < 0.35 + e * 0.15 ? { k: r() < 0.5 ? 'memePlace' : 'memeNumero', e: h(r, 1, e) } : { k: r() < 0.5 ? 'place' : 'numero', n: h(r, 1, 4) }])));
    },
    creer: (r, R) => ({ etape: 0, passe: [], ...tirerSieges(r, R, 0, []) }),
    agir(m, a, R, jeu) {
      if (!m.boutons[a.i]) return null;
      const ok = a.i === m.sol;
      if (ok) { m.passe.push([a.i, m.boutons[a.i]]); if (++m.etape === 4) return 'resolu'; } else { m.etape = 0; m.passe = []; }
      Object.assign(m, tirerSieges(jeu.r, R, m.etape, m.passe));
      return ok ? 'avance' : 'faux';
    },
    vue: ({ etape, affiche, boutons }) => ({ etape, total: 4, affiche, boutons }),
  },
  cables: {
    nom: 'Les câbles du moteur', court: 'Câbles', des: 7, cout: 80,
    // C couper, N ne pas couper, puis trois lettres qui dépendent du bus.
    regles(r) { const l = melanger(['C', 'C', 'C', 'C', 'N', 'N', 'N', 'P', 'P', 'P', 'S', 'S', 'S', 'V', 'V', 'V'], r); return { cases: fois(4, (i) => l.slice(i * 4, i * 4 + 4)), voyant: un(r, VOYANTS), valises: h(r, 1, 3), pair: r() < 0.5 }; },
    creer(r, R, b, niv) {
      const n = niv < 9 ? 4 : 6, couper = (x) => ({ C: true, N: false, P: vrai({ k: R.pair ? 'paire' : 'impaire' }, b), S: vrai({ k: 'valises', n: R.valises }, b), V: vrai({ k: 'voyant', n: R.voyant }, b) }[R.cases[x.couleur][x.signe]]);
      let l, sol;
      do { l = fois(n, () => ({ couleur: h(r, 0, 3), signe: h(r, 0, 3) })); sol = l.map(couper); } while (!sol.includes(true) || !sol.includes(false));
      return { cables: l, sol, coupes: [] };
    },
    agir(m, a) { if (!m.cables[a.i] || m.coupes.includes(a.i)) return null; m.coupes.push(a.i); return !m.sol[a.i] ? 'faux' : m.sol.every((s, i) => !s || m.coupes.includes(i)) ? 'resolu' : 'avance'; },
    vue: ({ cables, coupes }) => ({ cables, coupes }),
  },
  phares: {
    nom: 'Les appels de phares', court: 'Phares', des: 8, cout: 110,
    regles(r) { const n = melanger(fois(90, (i) => i + 10), r).slice(0, 10); return Object.fromEntries(melanger(VILLES, r).slice(0, 10).sort().map((v, i) => [v, n[i]])); },
    creer(r, R) { const mot = un(r, Object.keys(R)); return { mot, lignes: Object.values(R).sort((a, b) => a - b), sol: R[mot] }; },
    agir(m, a) { return !m.lignes.includes(a.valeur) ? null : a.valeur === m.sol ? 'resolu' : 'faux'; },
    vue: ({ mot, lignes }) => ({ morse: [...mot].map((l) => MORSE[l]), lignes }),
  },
};

function tirerAnnonce(r, R) {
  const affiche = un(r, Object.keys(R.lire)), boutons = melanger(Object.keys(R.listes), r).slice(0, 6);
  return { affiche, boutons, sol: R.listes[boutons[R.lire[affiche]]].find((m) => boutons.includes(m)) };
}
function tirerSieges(r, R, etape, passe) {
  const affiche = h(r, 1, 4), boutons = melanger([1, 2, 3, 4], r), x = R[etape][affiche];
  return { affiche, boutons, sol: { place: () => x.n - 1, numero: () => boutons.indexOf(x.n), memePlace: () => passe[x.e - 1][0], memeNumero: () => boutons.indexOf(passe[x.e - 1][1]) }[x.k]() };
}

/** Le manuel complet d'un niveau : { fils: …, leviers: … }. Les pages des modules pas encore découverts n'y sont pas. */
export function manuel(graine, niveau) {
  const pages = {};
  Object.entries(MODULES).forEach(([id, m], i) => { if (m.des <= niveau) pages[id] = m.regles(hasard(graine + i * 7919), niveau); });
  return pages;
}

const VITESSES = { tranquille: 1.4, normal: 1, rapide: 0.75 };
/** De plus en plus de modules, et de moins en moins de temps pour chacun. Il n'y a pas de dernier niveau. */
export const nbModules = (n) => [2, 3, 3, 4, 5, 5, 6, 7, 8, 9][n - 1] ?? Math.min(13, 9 + Math.floor((n - 9) / 2));
/** Plusieurs tableaux de bord avancent en même temps : il faut plus de modules, mais pas deux fois plus, car les guides sont partagés. */
export const nbModulesPour = (niveau, pilotes = 1) => Math.min(28, Math.max(pilotes, Math.round(nbModules(niveau) * (1 + 0.5 * (pilotes - 1)))));
export function choisirModules(r, niveau, pilotes = 1) {
  const nb = nbModulesPour(niveau, pilotes);
  const dispo = Object.keys(MODULES).filter((id) => MODULES[id].des <= niveau), neufs = niveau > 1 ? dispo.filter((id) => MODULES[id].des === niveau) : [], autres = () => melanger(dispo.filter((id) => !neufs.includes(id)), r);
  const l = [...neufs, ...autres()];
  while (l.length < nb) l.push(...melanger(dispo, r));
  return melanger(l.slice(0, nb), r);
}
export function secondes(types, niveau, vitesse = 'normal', pilotes = 1) {
  const marge = Math.max(0.8, 1.85 - niveau * 0.09);
  return Math.round(((types.reduce((s, id) => s + MODULES[id].cout, 0) * (pilotes > 1 ? 1.5 / pilotes : 1) * marge + 45) * VITESSES[vitesse]) / 10) * 10;
}
