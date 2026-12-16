// L'IA a pris le volant : coopératif. Une personne voit les modules, les autres ont le manuel. À chaque niveau, tout change.
import { refuser, entier, faire, melanger, presents } from './commun.js';
import { MODULES, VERSION, choisirModules, creerBus, manuel, nbModules, secondes } from './modules.js';

export const ERREURS_MAX = 3, NIVEAU_MAX = 20;
const PORTES = { des: 6, repit: [35_000, 60_000], delai: 20_000 }; // à partir du niveau 6, l'IA ouvre les portes de temps en temps

export const ia = {
  id: 'ia',
  famille: 'Réflexion',
  nom: 'L’IA a pris le volant',
  resume: 'TURBO, l’IA du bus, refuse de s’arrêter. Une personne est au tableau de bord, les autres ont le manuel. Parlez-vous pour la débrancher à temps.',
  min: 2,
  max: 10,
  equipes: false,
  coop: true,
  regles: [
    'Une personne est au tableau de bord : elle seule voit les modules de TURBO. Les autres ont le manuel. Personne ne montre son écran.',
    'Le pilote décrit ce qu’il voit. Les guides cherchent la bonne page et lui disent quoi faire.',
    'Beaucoup de règles parlent du bus : la plaque, la ligne, les valises en soute, les voyants. C’est écrit en haut du tableau de bord.',
    'Débranchez tous les modules avant la fin du chrono. À la troisième erreur, c’est perdu.',
    'Niveau réussi : le suivant a plus de modules, et de nouveaux types apparaissent jusqu’au niveau 8. Après, ça continue jusqu’au niveau 20.',
    'À chaque essai, TURBO réécrit tout le manuel. Impossible d’apprendre les réponses par cœur.',
    'Le pilote change à chaque niveau. Avant le départ, n’importe qui peut prendre sa place.',
  ],

  reglages(r = {}) { return { niveau: entier(r.niveau, 1, 10, 1), vitesse: ['tranquille', 'normal', 'rapide'].includes(r.vitesse) ? r.vitesse : 'normal', partage: r.partage === true }; },

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 2) refuser('Il faut au moins 2 joueurs.');
    const s = this.reglages(reglages), ordre = joueurs.map((j) => j.id);
    const etat = { jeu: 'ia', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre, vus: [], niveau: s.niveau, essai: 0, pilote: melanger(ordre, ctx.rand).at(-1), historique: [], erreurs: 0 };
    preparer(etat, ctx);
    return etat;
  },

  passage: (etat) => (etat.phase === 'pret' ? { type: 'commencer', essai: etat.essai } : etat.phase === 'bilan' ? { type: 'suivant', essai: etat.essai } : null),

  agir(etat, pid, a, ctx) {
    const dedans = etat.ordre.includes(pid);
    faire({
      piloter() { if (etat.phase === 'pret' && dedans) etat.pilote = pid; },
      commencer() {
        if (etat.phase !== 'pret' || a.essai !== etat.essai) return;
        if (!dedans && !ctx.hote) return;
        if (presents(etat.ordre, ctx).length < 2) refuser('Il faut au moins 2 joueurs connectés.');
        demarrer(etat, ctx);
      },
      module() {
        if (etat.phase !== 'jeu' || a.essai !== etat.essai || pid !== etat.pilote) return;
        const m = etat.modules[a.m];
        if (!m || m.fait) return;
        const R = manuel(etat.graine, etat.niveau)[m.type], x = MODULES[m.type].agir(m.d, a, R, { r: ctx.rand ?? Math.random, erreurs: etat.erreurs, reste: Math.max(0, Math.ceil((etat.fin - ctx.maintenant) / 1000)) });
        if (!x) return;
        noter(etat, x, a.m);
        if (x === 'faux') erreur(etat, m.type, ctx);
        else if (x === 'resolu') {
          m.fait = true;
          if (etat.modules.every((y) => y.fait)) terminer(etat, true, null, ctx);
        }
      },
      portes() {
        if (etat.phase !== 'jeu' || pid !== etat.pilote || !etat.portes?.limite) return;
        etat.portes = { prochaine: ctx.maintenant + repit(ctx) };
      },
      suivant() { if (etat.phase === 'bilan' && a.essai === etat.essai && (dedans || ctx.hote)) continuer(etat, ctx); },
      arreter() {
        if (!ctx.hote) refuser('Seul l’hôte peut arrêter.');
        if (etat.phase === 'bilan' || etat.phase === 'pret') Object.assign(etat, { phase: 'fin', fin: null });
      },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'pret') demarrer(etat, ctx); else if (etat.phase === 'bilan') continuer(etat, ctx); else if (etat.phase === 'jeu') etat.pilote = apres(etat, ctx); // le pilote a disparu : on passe le volant
      },
    }, a);
  },

  tic(etat, ctx) {
    if (etat.phase !== 'jeu') return false;
    if (ctx.maintenant >= etat.fin) { terminer(etat, false, 'temps', ctx); return true; }
    const p = etat.portes;
    if (!p) return false;
    if (p.limite && ctx.maintenant >= p.limite) { etat.portes = { prochaine: ctx.maintenant + repit(ctx) }; noter(etat, 'faux', null); erreur(etat, 'portes', ctx); return true; }
    if (p.prochaine && ctx.maintenant >= p.prochaine) { etat.portes = { limite: ctx.maintenant + PORTES.delai }; return true; }
    return false;
  },

  arriver(etat, j) { etat.joueurs.push({ id: j.id, nom: j.nom }); etat.ordre.push(j.id); }, // il devient guide tout de suite
  partir(etat, pid, ctx) {
    const suivant = etat.pilote === pid ? apres(etat, ctx) : etat.pilote;
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    etat.pilote = suivant;
    if (etat.ordre.length < 2 && etat.phase !== 'fin') Object.assign(etat, { phase: 'fin', fin: null });
  },
  vainqueurs: () => null,

  vue(etat, pid) {
    const { phase, fin, local, joueurs, ordre, niveau, essai, pilote, erreurs, historique, dernier, modules } = etat;
    const v = { jeu: 'ia', phase, fin, local, moi: pid, joueurs, ordre, niveau, essai, pilote, erreurs, max: ERREURS_MAX, historique, dernier, total: modules.length, faits: modules.filter((m) => m.fait).length };
    if (phase === 'pret') Object.assign(v, { secondes: duree(etat), neufs: niveau > 1 ? Object.entries(MODULES).filter(([, m]) => m.des === niveau).map(([, m]) => m.nom) : [], avecPortes: niveau === PORTES.des });
    if (phase === 'jeu' && pid === pilote) {
      Object.assign(v, { bus: etat.bus, modules: modules.map((m) => ({ type: m.type, fait: !!m.fait, d: MODULES[m.type].vue(m.d) })) });
      if (etat.portes?.limite) v.portes = etat.portes.limite;
    } else if (phase === 'jeu') {
      const pages = Object.keys(MODULES).filter((id) => MODULES[id].des <= niveau), guides = ordre.filter((p) => p !== pilote), k = guides.indexOf(pid);
      v.manuel = { version: VERSION, graine: etat.graine, pages: etat.reglages.partage && !local && k >= 0 ? pages.filter((_, i) => i % guides.length === k % pages.length) : pages, partage: etat.reglages.partage && !local && guides.length > 1 };
    }
    if (phase === 'bilan' || phase === 'fin') Object.assign(v, { gagne: etat.gagne, cause: etat.cause, reste: etat.reste, liste: modules.map((m) => ({ type: m.type, fait: !!m.fait })) });
    return v;
  },
};

// ————— Rouages —————
const repit = (ctx) => PORTES.repit[0] + Math.floor((ctx.rand ?? Math.random)() * (PORTES.repit[1] - PORTES.repit[0]));
const duree = (etat) => Math.round(secondes(etat.modules.map((m) => m.type), etat.niveau, etat.reglages.vitesse) * (etat.local ? 1.5 : 1)); // un seul téléphone : il faut le temps de se le passer

/** Le joueur suivant dans l'ordre, parmi ceux qui ont du réseau. */
function apres(etat, ctx) {
  const i = etat.ordre.indexOf(etat.pilote), suite = [...etat.ordre.slice(i + 1), ...etat.ordre.slice(0, i)];
  return presents(suite, ctx ?? {})[0] ?? suite[0] ?? etat.pilote;
}

/** Nouveau bus, nouveaux modules, nouveau manuel. Le chrono ne part que quand tout le monde est prêt. */
function preparer(etat, ctx) {
  const r = ctx.rand ?? Math.random;
  etat.essai++;
  etat.graine = Math.floor(r() * 2 ** 31);
  etat.bus = creerBus(r);
  const pages = manuel(etat.graine, etat.niveau);
  etat.modules = choisirModules(r, etat.niveau).map((type) => ({ type, fait: false, d: MODULES[type].creer(r, pages[type], etat.bus, etat.niveau) }));
  Object.assign(etat, { phase: 'pret', fin: null, erreurs: 0, dernier: null, portes: null, gagne: null, cause: null, reste: null, pilote: apres(etat, ctx) });
}

function demarrer(etat, ctx) {
  Object.assign(etat, { phase: 'jeu', fin: ctx.maintenant + duree(etat) * 1000, portes: etat.niveau >= PORTES.des ? { prochaine: ctx.maintenant + repit(ctx) } : null });
}

const noter = (etat, type, m) => { etat.dernier = { type, m, n: (etat.dernier?.n ?? 0) + 1 }; };

function erreur(etat, cause, ctx) {
  etat.erreurs++;
  for (const m of etat.modules) if (m.type === 'clignotants') m.d.saisie = 0; // la table dépend du nombre d'erreurs : on reprend la suite du début
  if (etat.erreurs >= ERREURS_MAX) terminer(etat, false, cause, ctx);
}

function terminer(etat, gagne, cause, ctx) {
  Object.assign(etat, { phase: 'bilan', gagne, cause, reste: Math.max(0, Math.round((etat.fin - ctx.maintenant) / 1000)), fin: null, portes: null });
  etat.historique.push({ niveau: etat.niveau, gagne, reste: etat.reste, erreurs: etat.erreurs, pilote: etat.pilote });
  etat.historique = etat.historique.slice(-60);
}

function continuer(etat, ctx) {
  if (etat.gagne) {
    if (etat.niveau >= NIVEAU_MAX) { etat.phase = 'fin'; return; }
    etat.niveau++;
  }
  preparer(etat, ctx);
}

export { nbModules };
