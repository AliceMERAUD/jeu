// Où est le bus ? : une carte, un indice secret par joueur, et une seule case qui les respecte tous.
import { refuser, entier, melanger } from './commun.js';

export const LARGEUR = 9, HAUTEUR = 12, NB = LARGEUR * HAUTEUR;

export const TERRAINS = {
  ville: { nom: 'ville', dans: 'en ville', de: 'de la ville' },
  champs: { nom: 'champs', dans: 'dans les champs', de: 'des champs' },
  foret: { nom: 'forêt', dans: 'en forêt', de: 'de la forêt' },
  montagne: { nom: 'montagne', dans: 'en montagne', de: 'de la montagne' },
  mer: { nom: 'bord de mer', dans: 'en bord de mer', de: 'du bord de mer' },
};
export const ZONES = { travaux: { nom: 'travaux', de: 'd’une zone de travaux' }, bouchon: { nom: 'bouchon', de: 'd’un bouchon' } };
export const BATIMENTS = { gare: { nom: 'gare', de: 'd’une gare' }, station: { nom: 'station-service', de: 'd’une station-service' } };
export const COULEURS = { blanc: ['blanc', 'blanche'], jaune: ['jaune', 'jaune'], rouge: ['rouge', 'rouge'] };

// ————— Géométrie : hexagones en lignes décalées —————
const axial = (i) => {
  const l = Math.floor(i / LARGEUR), c = i % LARGEUR;
  return [c - (l - (l & 1)) / 2, l];
};
export function ecart(a, b) {
  const [q1, r1] = axial(a), [q2, r2] = axial(b);
  return (Math.abs(q1 - q2) + Math.abs(r1 - r2) + Math.abs(q1 + r1 - q2 - r2)) / 2;
}
const TOUTES = Array.from({ length: NB }, (_, i) => i);
const VOISINES = TOUTES.map((a) => TOUTES.filter((b) => ecart(a, b) === 1));
export const nomCase = (i) => `${'ABCDEFGHI'[i % LARGEUR]}${Math.floor(i / LARGEUR) + 1}`;

// ————— Carte et indices —————
export function creerCarte(rand = Math.random) {
  const hasard = (t) => t[Math.floor(rand() * t.length)];
  // Chaque terrain pousse à partir de 4 graines ; le plus petit avance en premier, pour une carte équilibrée.
  const taille = Object.fromEntries(Object.keys(TERRAINS).map((t) => [t, 4]));
  const terrains = Array(NB).fill(null);
  const bords = melanger(TOUTES, rand).slice(0, 20).map((i, n) => [i, Object.keys(TERRAINS)[n % 5]]);
  bords.forEach(([i, t]) => { terrains[i] = t; });
  while (bords.length) {
    const plusPetit = Math.min(...bords.map(([, t]) => taille[t]));
    const k = hasard(bords.map((_, n) => n).filter((n) => taille[bords[n][1]] === plusPetit)), [i, t] = bords[k];
    const libres = VOISINES[i].filter((v) => !terrains[v]);
    if (!libres.length) { bords.splice(k, 1); continue; }
    const v = hasard(libres);
    terrains[v] = t;
    taille[t]++;
    bords.push([v, t]);
  }
  // Deux taches de travaux, deux de bouchons, séparées.
  const zones = Array(NB).fill(null);
  for (const z of ['travaux', 'bouchon', 'travaux', 'bouchon']) {
    const libre = (i) => !zones[i] && VOISINES[i].every((v) => !zones[v] || tache.includes(v));
    let tache = [];
    const departs = TOUTES.filter(libre);
    if (!departs.length) continue;
    tache = [hasard(departs)];
    const voulu = 3 + Math.floor(rand() * 3);
    while (tache.length < voulu) {
      const suite = tache.flatMap((i) => VOISINES[i]).filter((i) => !tache.includes(i) && libre(i));
      if (!suite.length) break;
      tache.push(hasard(suite));
    }
    tache.forEach((i) => { zones[i] = z; });
  }
  const batiments = [];
  for (const type of Object.keys(BATIMENTS)) {
    for (const couleur of Object.keys(COULEURS)) {
      const place = hasard(TOUTES.filter((i) => batiments.every((b) => ecart(b.case, i) > 2)));
      batiments.push({ case: place, type, couleur });
    }
  }
  return { terrains, zones, batiments, route: tracerRoute(rand) };
}

/** L'autoroute traverse la carte de gauche à droite. */
function tracerRoute(rand) {
  let i = LARGEUR * (2 + Math.floor(rand() * (HAUTEUR - 4)));
  const route = [i];
  while (i % LARGEUR < LARGEUR - 1) {
    const colonne = i % LARGEUR;
    // On avance toujours vers la droite, et on ne longe jamais un bout déjà tracé.
    const suite = VOISINES[i].filter((v) => !route.includes(v) && v % LARGEUR >= colonne && VOISINES[v].filter((w) => route.includes(w)).length === 1);
    if (!suite.length) { route.splice(0, route.length, i = LARGEUR * 5); continue; }
    i = suite[Math.floor(rand() * suite.length)];
    route.push(i);
  }
  return route;
}

/** Tous les indices possibles. Les joueurs connaissent cette liste : c'est ce qui permet de déduire. */
export function tousLesIndices(difficile) {
  const t = Object.keys(TERRAINS), liste = [];
  const ajouter = (id, oui, non, test) => {
    liste.push({ id, texte: oui, test });
    if (difficile && non) liste.push({ id: '!' + id, texte: non, test: (c, i) => !test(c, i) });
  };
  t.forEach((a, x) => t.slice(x + 1).forEach((b) => ajouter(`${a}+${b}`,
    `Il est ${TERRAINS[a].dans} ou ${TERRAINS[b].dans}`, `Il n’est ni ${TERRAINS[a].dans} ni ${TERRAINS[b].dans}`,
    (c, i) => c.terrains[i] === a || c.terrains[i] === b)));
  const pres = (id, n, de, vise) => ajouter(id, `Il est à ${n} case${n > 1 ? 's' : ''} maximum ${de}`, `Il est à plus de ${n} case${n > 1 ? 's' : ''} ${de}`,
    (c, i) => TOUTES.some((k) => vise(c, k) && ecart(i, k) <= n));
  t.forEach((a) => pres(`1${a}`, 1, TERRAINS[a].de, (c, k) => c.terrains[k] === a));
  pres('1zone', 1, 'd’une zone de travaux ou d’un bouchon', (c, k) => c.zones[k]);
  Object.keys(ZONES).forEach((z) => pres(`2${z}`, 2, ZONES[z].de, (c, k) => c.zones[k] === z));
  Object.keys(BATIMENTS).forEach((b) => pres(`2${b}`, 2, BATIMENTS[b].de, (c, k) => c.batiments.some((x) => x.case === k && x.type === b)));
  Object.keys(COULEURS).forEach((col) => pres(`3${col}`, 3, `d’un bâtiment ${col}`, (c, k) => c.batiments.some((x) => x.case === k && x.couleur === col)));
  pres('1batiment', 1, 'd’un bâtiment, peu importe lequel', (c, k) => c.batiments.some((x) => x.case === k));
  pres('1route', 1, 'de l’autoroute', (c, k) => c.route.includes(k));
  pres('2route', 2, 'de l’autoroute', (c, k) => c.route.includes(k));
  ajouter('bord', 'Il est à 1 case maximum du bord de la carte', 'Il est à plus de 1 case du bord de la carte', (c, i) => {
    const l = Math.floor(i / LARGEUR), k = i % LARGEUR;
    return l <= 1 || l >= HAUTEUR - 2 || k <= 1 || k >= LARGEUR - 2;
  });
  ajouter('melange', 'En comptant sa case et celles qui la touchent, il y a au moins 3 terrains différents', 'En comptant sa case et celles qui la touchent, il y a 1 ou 2 terrains différents',
    (c, i) => new Set([i, ...VOISINES[i]].map((k) => c.terrains[k])).size >= 3);
  // Pas de version à l'envers : « pas en haut » voudrait dire « en bas ».
  ajouter('haut', 'Il est en haut de la carte, lignes 1 à 6', null, (c, i) => i < NB / 2);
  ajouter('bas', 'Il est en bas de la carte, lignes 7 à 12', null, (c, i) => i >= NB / 2);
  ajouter('gauche', 'Il est à gauche de la carte, colonnes A à D', null, (c, i) => i % LARGEUR <= 3);
  ajouter('droite', 'Il est à droite de la carte, colonnes F à I', null, (c, i) => i % LARGEUR >= 5);
  return liste;
}

const croiser = (listes) => listes.reduce((a, b) => a.filter((i) => b.includes(i)));

/** Une carte + n indices : ensemble ils ne laissent qu'une case, et aucun n'est inutile. */
export function creerEnigme(n, difficile, rand = Math.random, recents = []) {
  for (let essai = 0; essai < 500; essai++) {
    const carte = creerCarte(rand);
    const indices = tousLesIndices(difficile)
      .map(({ id, texte, test }) => ({ id, texte, cases: TOUTES.filter((i) => test(carte, i)) }))
      .filter((x) => x.cases.length >= 12 && x.cases.length <= 80 && !recents.includes(x.id));
    for (let k = 0; k < 400; k++) {
      const choix = melanger(indices, rand).slice(0, n);
      const reste = croiser(choix.map((x) => x.cases));
      if (reste.length !== 1) continue;
      // Les indices très larges passent plus souvent le test : on en écarte une partie pour que tout sorte à peu près autant.
      if (choix.some((x) => x.cases.length > 60) && rand() < 0.6) continue;
      if (choix.every((x) => croiser(choix.filter((y) => y !== x).map((y) => y.cases)).length >= 3)) return { carte, choix, solution: reste[0] };
    }
  }
  throw new Error('Carte introuvable');
}

// ————— Le jeu —————
export const bus = {
  id: 'bus',
  famille: 'Réflexion',
  vainqueurs: (etat) => (etat.gagnant ? [etat.gagnant] : []),
  nom: 'Où est le bus ?',
  resume: 'Le bus est caché sur la carte. Chacun a un indice : devine ceux des autres pour le trouver en premier.',
  min: 3,
  max: 5,
  equipes: false,
  regles: [
    'Chacun reçoit un indice secret sur la position du bus. Tous les indices réunis ne laissent qu’une seule case possible.',
    'À ton tour, choisis une case, puis une des deux actions.',
    'Demander : tu choisis un joueur. Si son indice accepte cette case, un rond de sa couleur apparaît. Sinon, c’est une croix, et tu dois poser toi aussi une croix, là où ton indice dit non.',
    'Proposer : tu penses que le bus est ici. Tu poses ton rond, puis chacun répond dans l’ordre. Au premier non, ça s’arrête et tu poses aussi une croix ailleurs.',
    'Si tout le monde répond oui, le bus est là et tu as gagné.',
    'Une case qui porte une croix est éliminée : on ne peut plus la choisir.',
    'Le site répond pour chacun d’après son indice, donc personne ne peut se tromper ni mentir.',
  ],

  reglages(r = {}) {
    return {
      depart: entier(r.depart, 0, 2, 1), // croix posées par chacun avant de commencer
      tempsTour: entier(r.tempsTour, 0, 180, 0), // 0 = sans chrono
      difficile: r.difficile === true,
    };
  },

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 3) refuser('Il faut au moins 3 joueurs.');
    if (joueurs.length > 5) refuser('5 joueurs au maximum pour ce jeu.');
    const s = this.reglages(reglages);
    if (ctx.local) s.tempsTour = 0;
    // Les indices des deux dernières parties du groupe ne reviennent pas tout de suite.
    const recents = (ctx.vus ?? []).filter((x) => x.startsWith('bus|')).slice(-2 * joueurs.length).map((x) => x.split('|')[2]);
    const { carte, choix, solution } = creerEnigme(joueurs.length, s.difficile, ctx.rand, recents);
    const ordre = joueurs.map((j) => j.id), cle = String(Math.floor(Math.random() * 1e9));
    const etat = {
      jeu: 'bus', cle, reglages: s, local: !!ctx.local,
      joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre, partis: [],
      carte, solution, indices: Object.fromEntries(ordre.map((p, i) => [p, choix[i]])),
      marques: [], journal: [], manche: 1, actif: ordre[0], vus: choix.map((x) => `bus|${cle}|${x.id}`),
      lus: [], // un seul téléphone : ceux qui ont déjà découvert leur indice
      reste: Object.fromEntries(ordre.map((p) => [p, s.depart])),
      phase: s.depart || ctx.local ? 'depart' : 'tour', fin: null, gagnant: null,
    };
    chrono(etat, ctx);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    const monTour = (phase) => {
      if (etat.phase !== phase) refuser('Trop tard, la partie a avancé.');
      if (pid !== etat.actif) refuser('Ce n’est pas ton tour.');
    };
    const laCase = () => {
      if (!Number.isInteger(a.case) || a.case < 0 || a.case >= NB) refuser('Choisis une case.');
      if (etat.marques.some((m) => m.case === a.case && !m.oui)) refuser('Cette case porte déjà une croix, le bus n’y est pas.');
      return a.case;
    };
    const actions = {
      croix() { // au départ, ou après un « non »
        if (etat.phase === 'depart') {
          if (!etat.reste[pid]) refuser('Tu as déjà posé ta croix.');
        } else monTour('penalite');
        const c = laCase();
        if (accepte(etat, pid, c)) {
          if (!etat.local || etat.phase === 'depart') refuser('Ton indice accepte cette case. Pose ta croix là où il dit non.');
          // Plateau au milieu : tout le monde a vu l'erreur, elle devient une information publique.
          if (etat.marques.some((m) => m.case === c && m.joueur === pid)) refuser('Il y a déjà ton rond ici. Choisis une autre case.');
          marquer(etat, pid, c, true);
          return noter(etat, { type: 'erreur', par: pid, case: c, oui: true });
        }
        poserCroix(etat, pid, c, ctx);
      },
      demander() {
        monTour('tour');
        const c = laCase();
        if (!etat.indices[a.a] || a.a === pid) refuser('Choisis à qui tu demandes.');
        if (etat.marques.some((m) => m.case === c && m.joueur === a.a)) refuser('Tu connais déjà sa réponse sur cette case.');
        const oui = accepte(etat, a.a, c);
        marquer(etat, a.a, c, oui);
        noter(etat, { type: 'question', par: pid, a: a.a, case: c, oui });
        if (oui) passer(etat, ctx); else penalite(etat, ctx);
      },
      proposer() {
        monTour('tour');
        const c = laCase();
        if (!accepte(etat, pid, c)) {
          if (!etat.local) refuser('Ton propre indice dit non ici. Choisis une autre case.');
          marquer(etat, pid, c, false);
          noter(etat, { type: 'erreur', par: pid, case: c, oui: false });
          return passer(etat, ctx);
        }
        marquer(etat, pid, c, true);
        const k = etat.ordre.indexOf(pid), reponses = [];
        for (const p of [...etat.ordre.slice(k + 1), ...etat.ordre.slice(0, k)]) {
          const oui = accepte(etat, p, c);
          marquer(etat, p, c, oui);
          reponses.push({ joueur: p, oui });
          if (!oui) break;
        }
        const gagne = reponses.every((r) => r.oui);
        noter(etat, { type: 'proposition', par: pid, case: c, reponses, gagne });
        if (gagne) Object.assign(etat, { phase: 'fin', fin: null, gagnant: pid });
        else penalite(etat, ctx);
      },
      lu() { // un seul téléphone : j'ai retenu mon indice, au suivant
        if (etat.phase !== 'depart' || etat.reste[pid] || etat.lus.includes(pid)) return;
        etat.lus.push(pid);
        finDuDepart(etat, ctx);
      },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        echeance(etat, ctx);
      },
    };
    (Object.hasOwn(actions, a?.type) ? actions[a.type] : () => refuser('Action inconnue.'))();
  },

  tic(etat, ctx) {
    if (etat.fin && ctx.maintenant >= etat.fin) { echeance(etat, ctx); return true; }
    if (!ctx.enLigne || ctx.enLigne.size === 0) return false;
    // Quelqu'un a perdu le réseau : on joue pour lui au départ, on saute son tour ensuite.
    if (etat.phase === 'depart') {
      const absents = etat.ordre.filter((p) => etat.reste[p] && !ctx.enLigne.has(p));
      absents.forEach((p) => poserAuHasard(etat, p, ctx));
      return absents.length > 0;
    }
    const presents = etat.ordre.filter((p) => ctx.enLigne.has(p) && !etat.partis.includes(p));
    if ((etat.phase === 'tour' || etat.phase === 'penalite') && presents.length && !ctx.enLigne.has(etat.actif)) { echeance(etat, ctx); return true; }
    return false;
  },

  arriver(etat, joueur) { // les indices sont déjà distribués : il regarde jusqu'à la prochaine partie
    etat.joueurs.push({ id: joueur.id, nom: joueur.nom });
  },

  partir(etat, pid, ctx) { // son indice reste en jeu, le site répond à sa place
    if (!etat.indices[pid] || etat.phase === 'fin' || etat.partis.includes(pid)) return;
    etat.partis.push(pid);
    if (etat.ordre.length - etat.partis.length < 2) {
      Object.assign(etat, { phase: 'fin', fin: null, motif: 'Il ne reste plus assez de joueurs.' });
    } else if (etat.phase === 'depart') poserAuHasard(etat, pid, ctx);
    else if (pid === etat.actif) echeance(etat, ctx);
  },

  vue(etat, pid) {
    const mien = etat.indices[pid], fini = etat.phase === 'fin';
    const v = {
      jeu: 'bus', cle: etat.cle, phase: etat.phase, fin: etat.fin, local: etat.local, moi: pid,
      role: mien ? 'joueur' : 'spectateur', joueurs: etat.joueurs, ordre: etat.ordre, partis: etat.partis,
      actif: etat.actif, manche: etat.manche, carte: etat.carte, marques: etat.marques, journal: etat.journal.slice(-12),
      reste: etat.reste, lus: etat.lus, difficile: etat.reglages.difficile, motif: etat.motif,
    };
    if (mien) v.indice = { texte: mien.texte, cases: mien.cases };
    if (fini) {
      v.gagnant = etat.gagnant;
      v.solution = etat.solution;
      v.indices = etat.ordre.map((p) => ({ joueur: p, texte: etat.indices[p].texte }));
    }
    return v;
  },
};

// ————— Rouages —————
const accepte = (etat, pid, c) => etat.indices[pid].cases.includes(c);

function marquer(etat, joueur, c, oui) {
  if (!etat.marques.some((m) => m.case === c && m.joueur === joueur)) etat.marques.push({ case: c, joueur, oui });
}

function noter(etat, e) { etat.journal.push(e); }

function chrono(etat, ctx) {
  const s = etat.reglages.tempsTour;
  etat.fin = s ? ctx.maintenant + s * 1000 : null;
}

const casesPourCroix = (etat, pid) => TOUTES.filter((c) => !accepte(etat, pid, c) && !etat.marques.some((m) => m.case === c && !m.oui));

function poserCroix(etat, pid, c, ctx) {
  marquer(etat, pid, c, false);
  noter(etat, { type: 'croix', par: pid, case: c });
  if (etat.phase !== 'depart') return passer(etat, ctx);
  etat.reste[pid]--;
  finDuDepart(etat, ctx);
}

function finDuDepart(etat, ctx) {
  if (etat.ordre.some((p) => etat.reste[p] || (etat.local && !etat.lus.includes(p)))) return;
  etat.phase = 'tour';
  chrono(etat, ctx);
  sauterPartis(etat, ctx);
}

function poserAuHasard(etat, pid, ctx) {
  const tirer = () => melanger(casesPourCroix(etat, pid))[0];
  if (etat.phase === 'penalite') return poserCroix(etat, pid, tirer(), ctx);
  while (etat.reste[pid]) poserCroix(etat, pid, tirer(), ctx);
}

function penalite(etat, ctx) {
  if (!casesPourCroix(etat, etat.actif).length) return passer(etat, ctx);
  etat.phase = 'penalite';
  chrono(etat, ctx);
}

function passer(etat, ctx) {
  const k = etat.ordre.indexOf(etat.actif) + 1;
  if (k >= etat.ordre.length) etat.manche++;
  etat.actif = etat.ordre[k % etat.ordre.length];
  etat.phase = 'tour';
  chrono(etat, ctx);
  sauterPartis(etat, ctx);
}

function sauterPartis(etat, ctx) { if (etat.partis.includes(etat.actif)) passer(etat, ctx); }

function echeance(etat, ctx) {
  if (etat.phase === 'depart') etat.ordre.forEach((p) => poserAuHasard(etat, p, ctx));
  else if (etat.phase === 'penalite') poserAuHasard(etat, etat.actif, ctx);
  else if (etat.phase === 'tour') { noter(etat, { type: 'passe', par: etat.actif }); passer(etat, ctx); }
}
