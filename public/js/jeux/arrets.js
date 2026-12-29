// Les arrêts dans l'ordre : ensemble et sans parler, poser tous ses numéros d'arrêt dans l'ordre croissant (d'après The Mind).
// Chacun son téléphone : personne ne voit les numéros des autres, et chacun pose quand il le sent.
import { refuser, melanger, faire, presents } from './commun.js';

/** Nombre de niveaux selon le nombre de joueurs. */
export const NIVEAUX = { 2: 12, 3: 10, 4: 8, 5: 7, 6: 6 };
/** Ce que rapporte un niveau réussi. */
export const BONUS = { 2: 'frein', 3: 'vie', 5: 'frein', 6: 'vie', 8: 'frein', 9: 'vie' };
const VIES_MAX = 5, FREINS_MAX = 3;

export const arrets = {
  id: 'arrets',
  famille: 'Réflexion',
  nom: 'Les arrêts dans l’ordre',
  resume: 'Ensemble et sans parler, posez vos numéros d’arrêt dans l’ordre, du plus petit au plus grand. Pas de tour : chacun pose quand il le sent.',
  min: 2,
  max: 6,
  equipes: false,
  enLigne: true, // impossible sur un téléphone qu'on se passe
  coop: true,
  regles: [
    '## Le but',
    'Ensemble, sans parler, posez tous vos numéros d’arrêt dans l’ordre, du plus petit au plus grand. Réussissez tous les niveaux.',
    '## Comment on joue',
    'À chaque niveau, chacun reçoit des numéros secrets entre 1 et 100 : un au niveau 1, deux au niveau 2, et ainsi de suite.',
    'Quand tout le monde a touché « Prêt », posez vos numéros sur la pile commune, du plus petit au plus grand. Il n’y a pas de tour : chacun pose quand il le sent.',
    'Interdit de parler ou de faire des signes. Seul le temps qui passe vous guide : plus ton numéro est grand, plus tu attends.',
    'Tu poses toujours ton plus petit numéro.',
    'Si quelqu’un avait un numéro plus petit que celui qui vient d’être posé, vous perdez une vie, et ces numéros sont retirés.',
    'Bloqués ? Proposez le frein. Quand tout le monde l’a touché, chacun montre et retire son plus petit numéro.',
    '## Gagner',
    'Un niveau est réussi quand tous les numéros sont posés. Certains niveaux rapportent une vie ou un frein.',
    'Plus de vie : le bus s’arrête, c’est perdu. Tous les niveaux réussis : vous gagnez ensemble.',
  ],

  reglages() { return {}; },
  vainqueurs: () => [], // on gagne tous ensemble

  creer(joueurs, reglages, ctx) {
    if (ctx.local) refuser('Ce jeu se joue chacun sur son téléphone.');
    if (joueurs.length < 2 || joueurs.length > 6) refuser('Il faut de 2 à 6 joueurs.');
    const etat = {
      jeu: 'arrets', reglages: {}, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id),
      niveau: 0, max: NIVEAUX[joueurs.length], vies: Math.min(VIES_MAX, joueurs.length), freins: 1, fin: null, vus: [],
    };
    niveauSuivant(etat, ctx);
    return etat;
  },

  /** Robot : prêt tout de suite ; puis il pose son plus petit numéro après une attente qui grandit avec l'écart au dernier posé. */
  robot(etat, pid, rand = Math.random, ctx = {}, memo = {}) {
    if (!etat.ordre.includes(pid)) return null;
    if (etat.phase === 'pret') return etat.prets.includes(pid) ? null : { type: 'pret', niveau: etat.niveau };
    if (etat.phase !== 'jeu' || !etat.mains[pid].length) return null;
    const t = ctx.maintenant ?? Date.now();
    if (memo.pile !== etat.pile.length || memo.niveau !== etat.niveau) Object.assign(memo, { pile: etat.pile.length, niveau: etat.niveau, depuis: t });
    const n = etat.mains[pid][0], avant = etat.pile.at(-1)?.n ?? 0;
    return t - memo.depuis >= (n - avant) * 220 * (0.85 + rand() * 0.3) ? { type: 'poser', n } : null;
  },

  agir(etat, pid, a, ctx) {
    const joue = etat.ordre.includes(pid);
    faire({
      pret() {
        if (etat.phase !== 'pret' || !joue || a.niveau !== etat.niveau) return;
        if (!etat.prets.includes(pid)) etat.prets.push(pid);
        verifierPrets(etat, ctx);
      },
      poser() {
        if (etat.phase !== 'jeu') refuser('Attendez que tout le monde soit prêt.');
        if (!joue || !etat.mains[pid].length) refuser('Tu n’as plus de numéro.');
        if (a.n !== etat.mains[pid][0]) return; // déjà posé, ou écran pas à jour : on ignore
        poser(etat, pid, ctx);
      },
      frein() {
        if (etat.phase !== 'jeu' || !joue) return;
        if (!etat.freins) refuser('Plus de frein.');
        etat.frein = etat.frein.includes(pid) ? etat.frein.filter((p) => p !== pid) : [...etat.frein, pid];
        verifierFrein(etat, ctx);
      },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'pret') etat.phase = 'jeu';
      },
    }, a);
  },

  tic(etat, ctx) { // quelqu'un a perdu le réseau : on n'attend plus son « prêt » ni son frein
    const avant = `${etat.phase}${etat.freins}`;
    if (etat.phase === 'pret') verifierPrets(etat, ctx);
    else if (etat.phase === 'jeu' && etat.frein.length) verifierFrein(etat, ctx);
    return `${etat.phase}${etat.freins}` !== avant;
  },

  arriver(etat, joueur) { etat.joueurs.push({ id: joueur.id, nom: joueur.nom }); }, // on regarde jusqu'à la prochaine partie

  partir(etat, pid, ctx) {
    if (!etat.ordre.includes(pid) || etat.phase === 'fin') return;
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    delete etat.mains[pid];
    etat.prets = etat.prets.filter((p) => p !== pid); etat.frein = etat.frein.filter((p) => p !== pid);
    if (etat.ordre.length < 2) return terminer(etat, 'parti');
    if (etat.phase === 'jeu') finDeNiveau(etat, ctx);
  },

  vue(etat, pid) {
    return {
      jeu: 'arrets', phase: etat.phase, joueurs: etat.joueurs, moi: pid, ordre: etat.ordre, niveau: etat.niveau, max: etat.max,
      vies: etat.vies, freins: etat.freins, main: etat.mains[pid] ?? null, pile: etat.pile.slice(-14), dernier: etat.dernier, issue: etat.issue,
      autres: etat.ordre.map((p) => ({ id: p, reste: etat.mains[p]?.length ?? 0, pret: etat.prets.includes(p), frein: etat.frein.includes(p) })),
      bonus: BONUS[etat.niveau] ?? null, fin: null,
    };
  },
};

function niveauSuivant(etat, ctx) {
  etat.niveau++;
  const cartes = melanger(Array.from({ length: 100 }, (_, i) => i + 1), ctx.rand ?? Math.random);
  etat.mains = Object.fromEntries(etat.ordre.map((p, k) => [p, cartes.slice(k * etat.niveau, (k + 1) * etat.niveau).sort((x, y) => x - y)]));
  Object.assign(etat, { phase: 'pret', prets: [], frein: [], pile: [], dernier: etat.niveau > 1 ? etat.dernier : null, issue: null });
}

function verifierPrets(etat, ctx) {
  const la = presents(etat.ordre, ctx);
  if (la.length && la.every((p) => etat.prets.includes(p))) { etat.phase = 'jeu'; etat.dernier = null; }
}

function poser(etat, pid, ctx) {
  const n = etat.mains[pid].shift();
  etat.pile.push({ n, par: pid });
  const trop = etat.ordre.flatMap((p) => etat.mains[p].filter((x) => x < n).map((x) => ({ n: x, par: p })));
  if (trop.length) {
    for (const p of etat.ordre) etat.mains[p] = etat.mains[p].filter((x) => x > n);
    for (const t of trop.sort((x, y) => x.n - y.n)) etat.pile.push({ ...t, rate: true });
    etat.vies--;
    etat.dernier = { type: 'erreur', n, par: pid, trop };
    if (etat.vies <= 0) return terminer(etat, 'perdu');
  } else etat.dernier = { type: 'pose', n, par: pid };
  etat.frein = [];
  return finDeNiveau(etat, ctx);
}

function verifierFrein(etat, ctx) {
  const la = presents(etat.ordre, ctx);
  if (!la.length || !la.every((p) => etat.frein.includes(p))) return;
  etat.freins--;
  const montres = etat.ordre.filter((p) => etat.mains[p].length).map((p) => ({ n: etat.mains[p].shift(), par: p }));
  for (const m of montres.sort((x, y) => x.n - y.n)) etat.pile.push({ ...m, frein: true });
  Object.assign(etat, { frein: [], dernier: { type: 'frein', montres } });
  finDeNiveau(etat, ctx);
}

function finDeNiveau(etat, ctx) {
  if (etat.ordre.some((p) => etat.mains[p].length)) return;
  const bonus = BONUS[etat.niveau];
  if (bonus === 'vie') etat.vies = Math.min(VIES_MAX, etat.vies + 1);
  if (bonus === 'frein') etat.freins = Math.min(FREINS_MAX, etat.freins + 1);
  if (etat.niveau >= etat.max) return terminer(etat, 'gagne');
  etat.dernier = { ...etat.dernier, reussi: etat.niveau, bonus };
  niveauSuivant(etat, ctx);
}

function terminer(etat, issue) {
  Object.assign(etat, { phase: 'fin', issue, frein: [], prets: [] });
}
