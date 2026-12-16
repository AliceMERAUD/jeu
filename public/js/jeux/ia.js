// L'IA a pris le volant : coopératif. Une personne voit les modules, les autres ont le manuel. À chaque niveau, tout change.
import { refuser, entier, faire, melanger, presents } from './commun.js';
import { MODULES, VERSION, choisirModules, creerBus, manuel, nbModules, secondes } from './modules.js';

export const ERREURS_MAX = 3, NIVEAU_MAX = 20;
const PORTES = { des: 6, repit: [35_000, 60_000], delai: 20_000 }; // à partir du niveau 6, l'IA ouvre les portes de temps en temps

export const ia = {
  id: 'ia',
  famille: 'Réflexion',
  nom: 'L’IA a pris le volant',
  resume: 'TURBO, l’IA du bus, refuse de s’arrêter. Les uns voient ses modules, les autres ont le manuel. Parlez-vous pour la débrancher à temps.',
  min: 2,
  max: 10,
  equipes: false,
  coop: true,
  regles: [
    'De 2 à 4, une personne est au tableau de bord : elle seule voit les modules de TURBO. Les autres ont le manuel. Personne ne montre son écran.',
    'Le pilote décrit ce qu’il voit. Les guides cherchent la bonne page et lui disent quoi faire.',
    'Beaucoup de règles parlent du bus : la plaque, la ligne, les valises en soute, les voyants. C’est écrit en haut du tableau de bord.',
    'Débranchez tous les modules avant la fin du chrono. À la troisième erreur, c’est perdu.',
    'Niveau réussi : le suivant a plus de modules, et de nouveaux types apparaissent jusqu’au niveau 8. Après, ça continue jusqu’au niveau 20.',
    'À chaque essai, TURBO réécrit tout le manuel. Impossible d’apprendre les réponses par cœur.',
    'À 5 ou plus, il y a plusieurs tableaux de bord en même temps : 2 pilotes jusqu’à 6, 3 jusqu’à 9, 4 à 10. Chaque pilote ne voit qu’une partie des infos du bus, et chaque guide n’a qu’une partie du manuel. Il faut tout se demander.',
    'À plusieurs pilotes, vous avez droit à une erreur de plus par pilote en plus. Un pilote qui a fini reçoit tout le manuel et aide les autres.',
    'Les pilotes changent à chaque niveau. Avant le départ, n’importe qui peut prendre une place de pilote.',
  ],

  reglages(r = {}) { return { niveau: entier(r.niveau, 1, 10, 1), vitesse: ['tranquille', 'normal', 'rapide'].includes(r.vitesse) ? r.vitesse : 'normal', partage: r.partage === true }; },

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 2) refuser('Il faut au moins 2 joueurs.');
    const s = this.reglages(reglages), ordre = joueurs.map((j) => j.id);
    const etat = { jeu: 'ia', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre, vus: [], niveau: s.niveau, essai: 0, pilotes: [melanger(ordre, ctx.rand).at(-1)], absents: [], historique: [], erreurs: 0 };
    preparer(etat, ctx);
    return etat;
  },

  passage: (etat) => (etat.phase === 'pret' ? { type: 'commencer', essai: etat.essai } : etat.phase === 'bilan' ? { type: 'suivant', essai: etat.essai } : null),

  agir(etat, pid, a, ctx) {
    const dedans = etat.ordre.includes(pid);
    faire({
      piloter() { // prendre la place d'un pilote avant le départ
        if (etat.phase !== 'pret' || !dedans || etat.pilotes.includes(pid)) return;
        etat.pilotes[Math.max(0, etat.pilotes.indexOf(a.de))] = pid;
      },
      commencer() {
        if (etat.phase !== 'pret' || a.essai !== etat.essai) return;
        if (!dedans && !ctx.hote) return;
        if (presents(etat.ordre, ctx).length < 2) refuser('Il faut au moins 2 joueurs connectés.');
        demarrer(etat, ctx);
      },
      module() {
        if (etat.phase !== 'jeu' || a.essai !== etat.essai || !etat.pilotes.includes(pid)) return;
        const m = etat.modules[a.m];
        if (!m || m.fait || etat.pilotes[m.p] !== pid) return;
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
        if (etat.phase !== 'jeu' || !etat.portes?.limite || pid !== etat.pilotes[etat.portes.p]) return;
        etat.portes = { prochaine: ctx.maintenant + repit(ctx) };
      },
      suivant() { if (etat.phase === 'bilan' && a.essai === etat.essai && (dedans || ctx.hote)) continuer(etat, ctx); },
      arreter() {
        if (!ctx.hote) refuser('Seul l’hôte peut arrêter.');
        if (etat.phase === 'bilan' || etat.phase === 'pret') Object.assign(etat, { phase: 'fin', fin: null });
      },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'pret') demarrer(etat, ctx); else if (etat.phase === 'bilan') continuer(etat, ctx); else if (etat.phase === 'jeu') {
          if (etat.pilotes.length > 1) refuser('Un pilote sans réseau est remplacé tout seul au bout de 30 secondes.');
          etat.pilotes = [suivants(etat, ctx, etat.pilotes[0])[0] ?? etat.pilotes[0]]; // le pilote a disparu : on passe le volant
        }
      },
    }, a);
  },

  tic(etat, ctx) {
    if (etat.phase !== 'jeu') return false;
    if (ctx.maintenant >= etat.fin) { terminer(etat, false, 'temps', ctx); return true; }
    const change = ctx.enLigne ? veiller(etat, ctx) : false, p = etat.portes;
    if (!p) return change;
    if (p.limite && ctx.maintenant >= p.limite) { etat.portes = { prochaine: ctx.maintenant + repit(ctx) }; noter(etat, 'faux', null); erreur(etat, 'portes', ctx); return true; }
    if (p.prochaine && ctx.maintenant >= p.prochaine) { etat.portes = { limite: ctx.maintenant + PORTES.delai, p: Math.floor((ctx.rand ?? Math.random)() * etat.pilotes.length) }; return true; }
    return change;
  },

  arriver(etat, j) { etat.joueurs.push({ id: j.id, nom: j.nom }); etat.ordre.push(j.id); }, // il devient guide tout de suite
  partir(etat, pid, ctx) {
    const remplacant = suivants(etat, ctx, pid).find((p) => !etat.pilotes.includes(p));
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    if (etat.pilotes.includes(pid)) remplacer(etat, pid, remplacant);
    if (etat.ordre.length < 2 && etat.phase !== 'fin') Object.assign(etat, { phase: 'fin', fin: null });
  },
  vainqueurs: () => null,

  vue(etat, pid) {
    const { phase, fin, local, joueurs, ordre, niveau, essai, pilotes, erreurs, historique, dernier, modules } = etat, n = pilotes.length, k = pilotes.indexOf(pid);
    const v = { jeu: 'ia', phase, fin, local, moi: pid, joueurs, ordre, niveau, essai, pilotes, erreurs, max: erreursMax(etat), historique, dernier, total: modules.length, faits: modules.filter((m) => m.fait).length };
    if (phase === 'pret') Object.assign(v, { secondes: duree(etat), neufs: niveau > 1 ? Object.entries(MODULES).filter(([, m]) => m.des === niveau).map(([, m]) => m.nom) : [], avecPortes: niveau === PORTES.des });
    if (phase === 'jeu') {
      const pages = Object.keys(MODULES).filter((id) => MODULES[id].des <= niveau), guides = ordre.filter((p) => !pilotes.includes(p) && !etat.absents.includes(p)), g = guides.indexOf(pid);
      const partage = !local && guides.length > 1 && (etat.reglages.partage || n > 1), utiles = pages.filter((id) => modules.some((m) => m.type === id)), leurres = pages.filter((id) => !utiles.includes(id));
      // Chaque guide a au moins une page qui sert à ce niveau, même s'il faut la donner à deux personnes.
      const siennes = (x) => pages.filter((id) => (utiles.includes(id) ? utiles.indexOf(id) % guides.length === x % utiles.length : leurres.indexOf(id) % guides.length === x));
      const miens = modules.map((m, i) => ({ ...m, i })).filter((m) => m.p === k), fini = k >= 0 && miens.every((m) => m.fait);
      if (n > 1) v.infos = INFOS.map((quoi, i) => [quoi, pilotes[(i + essai) % n]]); // à qui demander quoi
      if (k >= 0) {
        v.bus = Object.fromEntries(INFOS.filter((_, i) => (i + essai) % n === k).map((x) => [x, etat.bus[x]]));
        if (etat.portes?.limite && etat.portes.p === k) v.portes = etat.portes.limite;
        if (!fini) v.modules = miens.map((m) => ({ type: m.type, fait: !!m.fait, i: m.i, d: MODULES[m.type].vue(m.d) }));
        if (partage) v.pagesDe = Object.fromEntries(pages.map((id) => [id, guides.filter((_, x) => siennes(x).includes(id))]));
      }
      if (k < 0 || fini) v.manuel = { version: VERSION, graine: etat.graine, pages: partage && g >= 0 ? siennes(g) : pages, partage: partage && g >= 0 };
    }
    if (phase === 'bilan' || phase === 'fin') Object.assign(v, { gagne: etat.gagne, cause: etat.cause, reste: etat.reste, liste: modules.map((m) => ({ type: m.type, fait: !!m.fait })) });
    return v;
  },
};

// ————— Rouages —————
const repit = (ctx) => PORTES.repit[0] + Math.floor((ctx.rand ?? Math.random)() * (PORTES.repit[1] - PORTES.repit[0]));
const duree = (etat) => Math.round(secondes(etat.modules.map((m) => m.type), etat.niveau, etat.reglages.vitesse, etat.pilotes.length) * (etat.local ? 1.5 : 1)); // un seul téléphone : il faut le temps de se le passer

/** De 2 à 4, un seul pilote. Au-delà, environ un pilote pour deux guides, pour que personne ne regarde sans rien faire. */
export const nbPilotes = (n) => (n <= 4 ? 1 : Math.ceil(n / 3));
export const INFOS = ['plaque', 'voyants', 'ligne', 'valises'];
const erreursMax = (etat) => ERREURS_MAX + etat.pilotes.length - 1;

/** Les joueurs qui viennent après quelqu'un, en tournant. Ceux qui ont du réseau d'abord. */
function suivants(etat, ctx, de) {
  const i = etat.ordre.indexOf(de), suite = [...etat.ordre.slice(i + 1), ...etat.ordre.slice(0, Math.max(0, i))], la = presents(suite, ctx ?? {});
  return [...la, ...suite.filter((p) => !la.includes(p))];
}

/** Un pilote s'en va : un guide prend ses modules. S'il ne reste pas assez de guides, un autre pilote les récupère. */
function remplacer(etat, pid, par) {
  const k = etat.pilotes.indexOf(pid), guides = etat.ordre.filter((p) => !etat.pilotes.includes(p) && !etat.absents.includes(p)).length;
  if (par && (guides > 1 || etat.pilotes.length === 1)) { etat.pilotes[k] = par; return; }
  if (etat.pilotes.length === 1) return;
  etat.pilotes.splice(k, 1);
  for (const m of etat.modules) m.p = m.p === k ? k % etat.pilotes.length : m.p > k ? m.p - 1 : m.p;
  if (etat.portes?.limite) etat.portes.p = etat.portes.p === k ? 0 : etat.portes.p > k ? etat.portes.p - 1 : etat.portes.p;
}

/** Réseau perdu depuis 30 s : les pages d'un guide vont aux autres, et un pilote est remplacé. */
function veiller(etat, ctx) {
  const la = presents(etat.ordre, ctx), absents = etat.ordre.filter((p) => !la.includes(p));
  if (la.length < 2 || absents.join() === etat.absents.join()) return false;
  etat.absents = absents;
  for (const p of etat.pilotes.filter((x) => absents.includes(x))) remplacer(etat, p, suivants(etat, ctx, p).find((x) => la.includes(x) && !etat.pilotes.includes(x)));
  return true;
}

/** Nouveau bus, nouveaux modules, nouveau manuel. Le chrono ne part que quand tout le monde est prêt. */
function preparer(etat, ctx) {
  const r = ctx.rand ?? Math.random;
  etat.essai++;
  etat.graine = Math.floor(r() * 2 ** 31);
  etat.bus = creerBus(r);
  const pages = manuel(etat.graine, etat.niveau);
  const la = presents(etat.ordre, ctx), n = etat.local ? 1 : nbPilotes(la.length), suite = suivants(etat, ctx, etat.pilotes.at(-1)), charge = Array(n).fill(0);
  etat.absents = etat.ordre.filter((p) => !la.includes(p));
  etat.pilotes = [...suite, etat.pilotes.at(-1)].slice(0, n);
  etat.modules = choisirModules(r, etat.niveau, n).map((type) => { // chaque module va au pilote le moins chargé
    const p = charge.indexOf(Math.min(...charge));
    charge[p] += MODULES[type].cout;
    return { type, fait: false, p, d: MODULES[type].creer(r, pages[type], etat.bus, etat.niveau) };
  });
  Object.assign(etat, { phase: 'pret', fin: null, erreurs: 0, dernier: null, portes: null, gagne: null, cause: null, reste: null });
}

function demarrer(etat, ctx) {
  Object.assign(etat, { phase: 'jeu', fin: ctx.maintenant + duree(etat) * 1000, portes: etat.niveau >= PORTES.des ? { prochaine: ctx.maintenant + repit(ctx) } : null });
}

const noter = (etat, type, m) => { etat.dernier = { type, m, n: (etat.dernier?.n ?? 0) + 1 }; };

function erreur(etat, cause, ctx) {
  etat.erreurs++;
  for (const m of etat.modules) if (m.type === 'clignotants') m.d.saisie = 0; // la table dépend du nombre d'erreurs : on reprend la suite du début
  if (etat.erreurs >= erreursMax(etat)) terminer(etat, false, cause, ctx);
}

function terminer(etat, gagne, cause, ctx) {
  Object.assign(etat, { phase: 'bilan', gagne, cause, reste: Math.max(0, Math.round((etat.fin - ctx.maintenant) / 1000)), fin: null, portes: null });
  etat.historique.push({ niveau: etat.niveau, gagne, reste: etat.reste, erreurs: etat.erreurs, pilotes: [...etat.pilotes] });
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
