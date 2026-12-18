// Retrouve ton trajet, d'après Got Five! (Yoann Levet, Blue Orange) : cinq bus à prendre, que tout le monde voit sauf toi.
// Chaque joueur a cinq lignes rangées dans l'ordre croissant, une par couleur. Chaque ligne a aussi 1, 2 ou 3 points
// (« etoiles » dans le code, pour ne pas confondre avec les points du score).
import { refuser, entier, faire, melanger, meilleurs, presents } from './commun.js';

const BARRER = 45; // secondes pour lire sa réponse et barrer, après sa question
const FIN_ARRETS = 40; // garde-fou : personne ne trouve, on arrête
/** Plus on est nombreux, plus il y a de lignes : chacun part avec 8 à 10 possibilités par bus. */
export const rangees = (nb) => (nb <= 4 ? 12 : nb <= 6 ? 14 : nb <= 8 ? 16 : 18);

export const cinq = {
  id: 'cinq',
  famille: 'Réflexion',
  nom: 'Retrouve ton trajet',
  resume: 'Le but : retrouver tes cinq numéros de bus, que tout le monde voit sauf toi. À ton tour, pioche un bus puis demande un indice.',
  min: 2,
  max: 10,
  equipes: false,
  regles: [
    '## Le but',
    'Être le premier à retrouver ton trajet : tes cinq numéros de bus. Tout le monde les voit, sauf toi ! Chacun a un trajet différent.',
    '## Ce que tu as',
    'Ton trajet : cinq bus, un de chaque couleur, rangés du plus petit au plus grand. Tu connais leurs couleurs, mais pas leurs numéros. Tu vois les trajets des autres : ne leur dis rien !',
    'Ta feuille : une colonne par bus, avec tous les numéros qu’il peut avoir. Touche un numéro pour le barrer quand tu sais que ce n’est pas le tien.',
    'Chaque bus est unique : chaque numéro n’existe qu’une seule fois dans tout le jeu. Personne n’a donc le même bus, ni le même trajet que toi. Un numéro que tu vois chez un autre ou au milieu ne peut pas être à toi : barre-le.',
    '## Comment on joue',
    'Piocher : à ton tour, choisis une couleur. Un bus de cette couleur est retourné et va au milieu. Tout le monde le voit.',
    'Demander UN SEUL indice avec un bus du milieu, celui que tu viens de piocher ou un autre. Au choix, soit le placer, soit comparer ses points. Pas les deux.',
    'Placer : « Où se place ce bus dans mon trajet ? » Par exemple, le 30 passe entre ton 3e et ton 4e bus : tes trois premiers bus sont plus petits que 30, les deux derniers plus grands.',
    'Ou comparer : « A-t-il autant de points que mon 4e bus ? » Chaque bus a 1, 2 ou 3 petits points sous son numéro. La réponse est oui ou non. Touche les petits points en haut d’une colonne pour barrer d’un coup les bus qui en ont autant.',
    'Barrer : le bus qui a servi quitte le milieu. Barre ce que la réponse t’apprend, puis touche « Au suivant ». En ligne, tu as 45 secondes, ensuite ça passe tout seul.',
    '## Gagner',
    'Quand il ne reste qu’un numéro dans chaque colonne, c’est ton trajet ! Touche « J’ai trouvé ! » et donne tes cinq numéros. Tu peux le faire quand tu veux, même pendant le tour d’un autre.',
    'Juste : tu gagnes. Faux : tu perds un essai, et sans essai tu es éliminé. Si tous les autres sont éliminés, le dernier gagne.',
    'Astuce : touche le trajet d’un autre joueur pour voir ce qu’il sait déjà.',
  ],

  reglages(r = {}) { return { manches: entier(r.manches, 1, 5, 1), temps: [0, 30, 45, 60, 90].includes(Number(r.temps)) && r.temps !== null && r.temps !== undefined ? Number(r.temps) : 60, essais: entier(r.essais, 1, 3, 2), aide: r.aide === true }; },

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 2) refuser('Il faut au moins 2 joueurs.');
    const etat = { jeu: 'cinq', reglages: this.reglages(reglages), local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id), attente: [], vus: [], manche: 0, points: {}, historique: [], fin: null };
    nouvelleManche(etat, ctx);
    return etat;
  },

  passage: (etat) => (etat.phase === 'resultat' ? { type: 'suivant', manche: etat.manche } : null),

  agir(etat, pid, a, ctx) {
    if (perime(etat)) return;
    const actif = () => { if (etat.phase !== 'jeu') refuser('La manche est finie.'); if (!actifs(etat).includes(pid)) refuser('Tu regardes cette manche.'); };
    const monTour = () => { actif(); return etat.tour === pid && a.coup === etat.coup; }; // sinon : appui en double ou en retard
    faire({
      piocher() {
        if (!monTour() || etat.tiree || etat.relit) return;
        if (![0, 1, 2, 3, 4].includes(a.c)) refuser('Choisis une couleur.');
        const pile = remplir(etat, a.c, ctx);
        if (!pile.length) refuser('Il n’y a plus de bus de cette couleur.');
        etat.tiree = pile.pop();
        etat.panneau.push(etat.tiree);
      },
      demander() {
        if (!monTour() || etat.relit) return;
        if (!etat.tiree && peutPiocher(etat)) refuser('Pioche d’abord un bus.');
        if (!etat.panneau.includes(a.n)) refuser('Ce bus n’est plus au milieu.');
        const t = etat.trajets[pid], q = etat.reponses[pid];
        if (a.quoi === 'place') {
          if (q.some((x) => x.quoi === 'place' && x.n === a.n)) refuser('Tu sais déjà où il se place.');
          q.push({ quoi: 'place', n: a.n, r: t.filter((n) => n < a.n).length });
        } else if (a.quoi === 'etoiles' && Number.isInteger(a.i) && a.i >= 0 && a.i < 5) {
          const e = etoiles(etat.plan, a.n);
          if (q.some((x) => x.quoi === 'etoiles' && x.i === a.i && (x.r || x.e === e))) refuser('Tu as déjà cette information.');
          q.push({ quoi: 'etoiles', n: a.n, i: a.i, e, r: etoiles(etat.plan, t[a.i]) === e });
        } else refuser('Choisis une question.');
        etat.panneau = etat.panneau.filter((n) => n !== a.n); // utilisé : il quitte le milieu
        etat.joues.push(a.n);
        etat.coups.unshift({ qui: pid, ...q.at(-1) });
        etat.coups.length = Math.min(etat.coups.length, 3);
        etat.relit = true; // il garde la main le temps de barrer
        minuter(etat, ctx, BARRER);
      },
      passer() { if (monTour()) tourSuivant(etat, ctx); },
      annoncer() {
        actif();
        if (!Array.isArray(a.suite) || a.suite.length !== 5 || !a.suite.every(Number.isInteger)) refuser('Choisis un numéro dans chaque colonne.');
        if (a.suite.every((n, i) => n === etat.trajets[pid][i])) { finir(etat, pid, 'trouve'); return; }
        etat.essais[pid]--;
        etat.dernier = { qui: pid, n: (etat.dernier?.n ?? 0) + 1, sorti: !etat.essais[pid], coup: etat.coup };
        dernierDebout(etat);
        if (etat.phase === 'jeu' && etat.tour === pid && !etat.essais[pid]) tourSuivant(etat, ctx);
      },
      suivant() { if (etat.phase === 'resultat' && a.manche === etat.manche) nouvelleManche(etat, ctx); },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'jeu') tourSuivant(etat, ctx); else if (etat.phase === 'resultat') nouvelleManche(etat, ctx);
      },
    }, a);
  },

  tic(etat, ctx) {
    if (etat.phase !== 'jeu' || perime(etat)) return false;
    const parti = !etat.local && ctx.enLigne && !ctx.enLigne.has(etat.tour) && presents(actifs(etat), ctx).length > 0; // plus de réseau : on ne l'attend pas
    if (!parti && !(etat.fin && ctx.maintenant >= etat.fin)) return false;
    tourSuivant(etat, ctx);
    return true;
  },

  arriver(etat, j) { etat.joueurs.push({ id: j.id, nom: j.nom }); if (etat.ordre.length + etat.attente.length < 10) etat.attente.push(j.id); },
  partir(etat, pid, ctx) {
    if (perime(etat)) return;
    etat.attente = etat.attente.filter((p) => p !== pid);
    if (!etat.ordre.includes(pid) || etat.phase === 'fin') return;
    if (etat.phase === 'jeu' && etat.tour === pid && etat.ordre.length > 2) tourSuivant(etat, ctx);
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    if (etat.ordre.length < 2) Object.assign(etat, { phase: 'fin', fin: null, motif: 'Il ne reste plus assez de joueurs.' });
    else if (etat.phase === 'jeu') dernierDebout(etat);
  },
  vainqueurs: (etat) => meilleurs(etat.ordre, etat.points),

  vue(etat, pid) {
    perime(etat);
    const { phase, fin, local, joueurs, ordre, manche, points, historique, plan, panneau, joues = [], arret, tour, coup, coups = [], tiree, relit = false, essais, dernier, motif } = etat, joue = ordre.includes(pid) && !!etat.trajets[pid], fini = phase !== 'jeu', sorti = joue && !essais[pid];
    const v = { jeu: 'cinq', phase, fin, local, moi: pid, joueurs, ordre, manche, total: etat.reglages.manches, points, historique, plan, panneau, joues, arret, tour, coup, coups, tiree, relit, dernier, motif, essaisMax: etat.reglages.essais, essais, aide: etat.reglages.aide, cle: etat.cle, role: !joue ? 'spectateur' : sorti ? 'sorti' : 'joueur' };
    // Chacun voit les trajets des autres. Le sien, seulement quand il ne joue plus.
    v.trajets = Object.fromEntries(Object.entries(etat.trajets).filter(([p]) => fini || sorti || p !== pid));
    if (!fini) v.piles = [0, 1, 2, 3, 4].map((c) => etat.piles[c].length || etat.joues.filter((n) => couleur(plan, n) === c).length); // combien on peut encore en piocher
    v.savoirs = Object.fromEntries(Object.entries(etat.reponses).filter(([p]) => v.trajets[p])); // où en sont les autres
    if (!fini) v.suivant = prochain(etat);
    if (joue) Object.assign(v, { couleurs: etat.trajets[pid].map((n) => couleur(plan, n)), reponses: etat.reponses[pid] });
    if (fini) Object.assign(v, { gagnant: etat.gagnant, cause: etat.cause });
    return v;
  },
};

// ————— Les lignes —————
/** plan : deux chaînes, la couleur (0 à 4) et les étoiles (1 à 3) de chaque ligne, dans l'ordre. */
export const couleur = (plan, n) => Number(plan.c[n - 1]);
export const etoiles = (plan, n) => Number(plan.e[n - 1]);
export const lignesDe = (plan, c) => [...plan.c].flatMap((x, i) => (Number(x) === c ? [i + 1] : []));

function creerPlan(nb, rand) {
  const h = rangees(nb), c = Array.from({ length: h }, () => melanger([0, 1, 2, 3, 4], rand)).flat(); // une de chaque couleur par tranche de cinq
  const reserves = [0, 1, 2, 3, 4].map(() => melanger(Array.from({ length: h }, (_, i) => 1 + (i % 3)), rand));
  return { c: c.join(''), e: c.map((x) => reserves[x].pop()).join('') };
}

/** Ce qui reste possible pour chaque bus, d'après ce que le joueur sait. Sert à l'aide et aux tests, jamais à trancher. */
export function possibles({ plan, couleurs, reponses, panneau, joues, trajets }, pid) {
  const vus = new Set([...panneau, ...joues, ...Object.entries(trajets).filter(([p]) => p !== pid).flatMap(([, t]) => t)]);
  const l = couleurs.map((c, i) => lignesDe(plan, c).filter((n) => !vus.has(n) && reponses.every((q) => (q.quoi === 'place' ? (i < q.r ? n < q.n : n > q.n) : q.i !== i || (etoiles(plan, n) === q.e) === q.r))));
  for (let k = 0; k < 5; k++) for (let i = 0; i < 5; i++) l[i] = l[i].filter((n) => (i === 0 || l[i - 1].some((m) => m < n)) && (i === 4 || l[i + 1].some((m) => m > n)));
  return l;
}

// ————— Rouages —————
const actifs = (etat) => etat.ordre.filter((p) => etat.trajets[p] && etat.essais[p] > 0);

function nouvelleManche(etat, ctx) {
  if (etat.manche >= etat.reglages.manches) { Object.assign(etat, { phase: 'fin', fin: null }); return; }
  etat.ordre.push(...etat.attente);
  etat.attente = [];
  const rand = ctx.rand ?? Math.random, plan = creerPlan(etat.ordre.length, rand), tas = [0, 1, 2, 3, 4].map((c) => melanger(lignesDe(plan, c), rand));
  Object.assign(etat, {
    manche: etat.manche + 1, phase: 'jeu', plan, arret: 1, coup: 1, coups: [], joues: [], tiree: null, relit: false, dernier: null, gagnant: null, cause: null, cle: Math.floor(rand() * 2 ** 40).toString(36),
    trajets: Object.fromEntries(etat.ordre.map((p) => [p, tas.map((t) => t.pop()).sort((x, y) => x - y)])),
    reponses: Object.fromEntries(etat.ordre.map((p) => [p, []])), essais: Object.fromEntries(etat.ordre.map((p) => [p, etat.reglages.essais])),
    panneau: tas.map((t) => t.pop()),
  });
  etat.piles = tas;
  etat.premier = etat.ordre[(etat.ordre.indexOf(etat.premier ?? melanger(etat.ordre, rand)[0]) + 1) % etat.ordre.length]; // un autre commence à chaque manche
  etat.tour = etat.premier;
  minuter(etat, ctx);
}

const minuter = (etat, ctx, s = etat.reglages.temps) => { etat.fin = etat.reglages.temps && !etat.local ? ctx.maintenant + s * 1000 : null; };

/** Une pile vide se refait avec les bus de sa couleur déjà joués. */
function remplir(etat, c, ctx) {
  if (!etat.piles[c].length) {
    etat.piles[c] = melanger(etat.joues.filter((n) => couleur(etat.plan, n) === c), ctx.rand ?? Math.random);
    etat.joues = etat.joues.filter((n) => couleur(etat.plan, n) !== c);
  }
  return etat.piles[c];
}
const peutPiocher = (etat) => etat.piles.some((p) => p.length) || etat.joues.length > 0;

function prochain(etat, ctx = {}) {
  const l = etat.ordre, i = l.indexOf(etat.tour), suite = [...l.slice(i + 1), ...l.slice(0, i + 1)].filter((p) => actifs(etat).includes(p));
  return presents(suite, ctx)[0] ?? suite[0];
}

function tourSuivant(etat, ctx) {
  const l = etat.ordre, i = l.indexOf(etat.tour), p = prochain(etat, ctx);
  if (!p) return;
  if (l.indexOf(p) <= i) etat.arret++; // on a fait le tour du bus
  if (etat.arret > FIN_ARRETS) { finir(etat, null, 'personne'); return; }
  Object.assign(etat, { tour: p, coup: etat.coup + 1, tiree: null, relit: false });
  minuter(etat, ctx);
}

/** Partie commencée avec l'ancienne version (tout le monde en même temps) : on l'arrête proprement. */
function perime(etat) {
  if (etat.piles || !etat.trajets) return false;
  if (etat.phase !== 'fin') Object.assign(etat, { phase: 'fin', fin: null, gagnant: null, motif: 'Le jeu vient d’être mis à jour. Relancez une partie.' });
  return true;
}

/** Tous les autres se sont trompés : le dernier gagne sans avoir à annoncer. */
function dernierDebout(etat) {
  const l = actifs(etat);
  if (l.length === 1) finir(etat, l[0], 'dernier'); else if (!l.length) finir(etat, null, 'personne');
}

function finir(etat, gagnant, cause) {
  if (gagnant) etat.points[gagnant] = (etat.points[gagnant] ?? 0) + 1;
  Object.assign(etat, { gagnant, cause, fin: null, phase: etat.manche >= etat.reglages.manches ? 'fin' : 'resultat' });
  etat.historique.push({ gagnant, cause, arret: etat.arret });
}
