// Retrouve ton trajet, d'après Got Five! (Yoann Levet, Blue Orange) : cinq bus à prendre, que tout le monde voit sauf toi.
// Chaque joueur a cinq lignes rangées dans l'ordre croissant, une par couleur. Chaque ligne a aussi 1, 2 ou 3 points
// (« etoiles » dans le code, pour ne pas confondre avec les points du score).
import { refuser, entier, faire, melanger, meilleurs, presents } from './commun.js';

const FIN_ARRETS = 40; // garde-fou : personne ne trouve, on arrête
/** Plus on est nombreux, plus il y a de lignes : chacun part avec 8 à 10 possibilités par bus. */
export const rangees = (nb) => (nb <= 4 ? 12 : nb <= 6 ? 14 : nb <= 8 ? 16 : 18);

export const cinq = {
  id: 'cinq',
  famille: 'Réflexion',
  nom: 'Retrouve ton trajet',
  resume: 'Cinq bus à prendre pour rentrer, et tout le monde voit tes numéros sauf toi. Pose les bonnes questions et retrouve ta suite avant les autres.',
  min: 2,
  max: 10,
  equipes: false,
  regles: [
    'Ton trajet, c’est cinq numéros de bus rangés du plus petit au plus grand. Tout le monde les voit, sauf toi. Et toi, tu vois ceux de tous les autres. Ne dites jamais à quelqu’un ses numéros !',
    'Tu connais quand même la couleur de tes cinq bus, dans l’ordre. Chaque colonne de ta feuille montre tous les numéros possibles pour un bus. Un bus n’existe qu’une fois : si tu le vois chez un autre ou au panneau, tu peux le barrer.',
    'À chaque arrêt, un nouveau bus s’ajoute au panneau d’affichage. Tout le monde pose une question en même temps, avec un bus du panneau.',
    'Première question : « Où se place ce bus dans mon trajet ? » Tu sais alors entre quels bus il passe.',
    'Deuxième question : « A-t-il autant de points que mon 3e bus ? » La réponse est oui ou non. Chaque bus a 1, 2 ou 3 petits points sous son numéro.',
    'Touche un numéro de ta feuille pour le barrer, ou pour le remettre. Touche les petits points en haut d’une colonne pour barrer d’un coup tous ses bus qui en ont autant.',
    'Tu as trouvé ? Annonce tes cinq numéros quand tu veux, sans attendre. Le premier qui a juste gagne. Si tu te trompes, tu perds un essai, et sans essai tu es éliminé.',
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
    const actif = () => { if (etat.phase !== 'jeu') refuser('La manche est finie.'); if (!actifs(etat).includes(pid)) refuser('Tu regardes cette manche.'); };
    faire({
      demander() {
        actif();
        if (a.arret !== etat.arret || etat.pose.includes(pid)) return; // appui en double ou en retard
        if (!etat.panneau.includes(a.n)) refuser('Choisis un bus du panneau.');
        const t = etat.trajets[pid], q = etat.reponses[pid];
        if (a.quoi === 'place') {
          if (q.some((x) => x.quoi === 'place' && x.n === a.n)) refuser('Tu sais déjà où il se place.');
          q.push({ quoi: 'place', n: a.n, r: t.filter((n) => n < a.n).length });
        } else if (a.quoi === 'etoiles' && Number.isInteger(a.i) && a.i >= 0 && a.i < 5) {
          const e = etoiles(etat.plan, a.n);
          if (q.some((x) => x.quoi === 'etoiles' && x.i === a.i && (x.r || x.e === e))) refuser('Tu as déjà cette information.');
          q.push({ quoi: 'etoiles', n: a.n, i: a.i, e, r: etoiles(etat.plan, t[a.i]) === e });
        } else refuser('Choisis une question.');
        etat.pose.push(pid);
        verifier(etat, ctx);
      },
      passer() { actif(); if (a.arret !== etat.arret || etat.pose.includes(pid)) return; etat.pose.push(pid); verifier(etat, ctx); },
      annoncer() {
        actif();
        if (!Array.isArray(a.suite) || a.suite.length !== 5 || !a.suite.every(Number.isInteger)) refuser('Choisis un numéro dans chaque colonne.');
        if (a.suite.every((n, i) => n === etat.trajets[pid][i])) { finir(etat, pid, 'trouve'); return; }
        etat.essais[pid]--;
        etat.dernier = { qui: pid, n: (etat.dernier?.n ?? 0) + 1, sorti: !etat.essais[pid], arret: etat.arret };
        dernierDebout(etat);
        if (etat.phase === 'jeu') verifier(etat, ctx);
      },
      suivant() { if (etat.phase === 'resultat' && a.manche === etat.manche) nouvelleManche(etat, ctx); },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'jeu') prochainArret(etat, ctx); else if (etat.phase === 'resultat') nouvelleManche(etat, ctx);
      },
    }, a);
  },

  tic(etat, ctx) {
    if (etat.phase !== 'jeu') return false;
    if (etat.fin && ctx.maintenant >= etat.fin) { prochainArret(etat, ctx); return true; }
    const avant = etat.arret;
    if (!etat.local) verifier(etat, ctx); // quelqu'un a perdu le réseau : on n'attend plus sa question
    return etat.arret !== avant || etat.phase !== 'jeu';
  },

  arriver(etat, j) { etat.joueurs.push({ id: j.id, nom: j.nom }); if (etat.ordre.length + etat.attente.length < 10) etat.attente.push(j.id); },
  partir(etat, pid, ctx) {
    etat.attente = etat.attente.filter((p) => p !== pid);
    if (!etat.ordre.includes(pid) || etat.phase === 'fin') return;
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    if (etat.ordre.length < 2) Object.assign(etat, { phase: 'fin', fin: null, motif: 'Il ne reste plus assez de joueurs.' });
    else if (etat.phase === 'jeu') { dernierDebout(etat); if (etat.phase === 'jeu') verifier(etat, ctx); }
  },
  vainqueurs: (etat) => meilleurs(etat.ordre, etat.points),

  vue(etat, pid) {
    const { phase, fin, local, joueurs, ordre, manche, points, historique, plan, panneau, arret, pose, essais, dernier, motif } = etat, joue = ordre.includes(pid) && !!etat.trajets[pid], fini = phase !== 'jeu', sorti = joue && !essais[pid];
    const v = { jeu: 'cinq', phase, fin, local, moi: pid, joueurs, ordre, manche, total: etat.reglages.manches, points, historique, plan, panneau, arret, pose, dernier, motif, essaisMax: etat.reglages.essais, essais, aide: etat.reglages.aide, cle: etat.cle, role: !joue ? 'spectateur' : sorti ? 'sorti' : 'joueur' };
    // Chacun voit les trajets des autres. Le sien, seulement quand il ne joue plus.
    v.trajets = Object.fromEntries(Object.entries(etat.trajets).filter(([p]) => fini || sorti || p !== pid));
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
export function possibles({ plan, couleurs, reponses, panneau, trajets }, pid) {
  const vus = new Set([...panneau, ...Object.entries(trajets).filter(([p]) => p !== pid).flatMap(([, t]) => t)]);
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
    manche: etat.manche + 1, phase: 'jeu', plan, arret: 1, pose: [], dernier: null, gagnant: null, cause: null, cle: Math.floor(rand() * 2 ** 40).toString(36),
    trajets: Object.fromEntries(etat.ordre.map((p) => [p, tas.map((t) => t.pop()).sort((x, y) => x - y)])),
    reponses: Object.fromEntries(etat.ordre.map((p) => [p, []])), essais: Object.fromEntries(etat.ordre.map((p) => [p, etat.reglages.essais])),
    panneau: tas.map((t) => t.pop()),
  });
  etat.pioche = melanger(tas.flat(), rand);
  minuter(etat, ctx);
}

const minuter = (etat, ctx) => { etat.fin = etat.reglages.temps && !etat.local ? ctx.maintenant + etat.reglages.temps * 1000 : null; };

function verifier(etat, ctx) {
  const attendus = presents(actifs(etat), ctx);
  if (attendus.length && attendus.every((p) => etat.pose.includes(p))) prochainArret(etat, ctx);
}

function prochainArret(etat, ctx) {
  if (etat.arret >= FIN_ARRETS) { finir(etat, null, 'personne'); return; }
  etat.arret++;
  etat.pose = [];
  if (etat.pioche.length) etat.panneau.push(etat.pioche.pop());
  minuter(etat, ctx);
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
