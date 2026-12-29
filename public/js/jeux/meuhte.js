// Comme tout le bus (d'après Meuhte / Herd Mentality, de Dan Penn et Rich Coombes) : réponds comme la majorité du bus.
// La plus grosse réponse (sans égalité) rapporte 1 point à chacun de ceux qui l'ont donnée. Celui qui est seul avec sa réponse
// prend le strapontin : tant qu'il l'a, il ne peut pas gagner.
import { refuser, entier, melanger, presents, faire, lignesValides } from './commun.js';
import { propre } from './texte.js';
import { QUESTIONS, pareil, reponseRobot } from './questions.js';

export const meuhte = {
  id: 'meuhte',
  famille: 'Ambiance',
  nom: 'Comme tout le bus',
  resume: 'Pense comme tout le bus : la réponse la plus donnée rapporte des points. Mais si tu es seul avec ta réponse, tu prends le strapontin.',
  min: 3,
  max: 20,
  equipes: false,
  ajouts: { bouton: 'Ajouter', label: 'Ta question', exemple: 'Le meilleur goûter de trajet ?', quoi: 'question' },
  regles: [
    '## Le principe',
    'Une question s’affiche, par exemple « Le meilleur parfum de glace ». Chacun écrit sa réponse en secret. Le but n’est pas d’avoir raison : il faut répondre comme la majorité.',
    '## Les points',
    'La réponse donnée par le plus de monde rapporte 1 point à chacun de ceux qui l’ont écrite. S’il y a égalité pour la première place, personne ne marque.',
    'Le jeu regroupe les réponses pareilles (accents, articles, pluriel, petites fautes). L’hôte peut aussi regrouper deux réponses qui veulent dire la même chose : il touche l’une, puis l’autre.',
    '## Le strapontin',
    'Si une seule personne a une réponse que personne d’autre n’a donnée, elle prend le strapontin, le petit siège pliant tout seul près de la porte. Elle le garde jusqu’à ce que quelqu’un d’autre se retrouve seul à son tour.',
    'Tant que tu es sur le strapontin, tu peux marquer des points, mais tu ne peux pas gagner.',
    '## Gagner',
    'Le premier qui atteint le nombre de points choisi (8 de base) sans être sur le strapontin gagne.',
    'Un seul téléphone : on se passe le téléphone pour écrire chacun sa réponse en secret.',
  ],

  reglages(r = {}) {
    return { but: entier(r.but, 4, 15, 8), duree: entier(r.duree, 20, 90, 45), perso: lignesValides(r.perso, 90) };
  },

  creer(joueurs, reglages, ctx) {
    const s = this.reglages(reglages), ids = joueurs.map((j) => j.id);
    if (ids.length < 3) refuser('Il faut au moins 3 joueurs.');
    const deja = new Set(ctx.vus ?? []), base = melanger(QUESTIONS.map((x) => x.q).filter((q) => !s.perso.includes(q)), ctx.rand);
    const paquet = [...melanger(s.perso, ctx.rand), ...base.filter((q) => !deja.has('q|' + q)), ...base.filter((q) => deja.has('q|' + q))]; // les questions déjà posées passent en dernier
    const etat = { jeu: 'meuhte', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: ids, paquet, manche: 0, points: {}, vache: null, historique: [], vus: [], phase: 'reponse', fin: null };
    nouvelle(etat, ctx);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    faire({
      repondre() {
        if (etat.phase !== 'reponse') refuser('Trop tard pour répondre.');
        const qui = etat.local ? a.qui : pid; // un seul téléphone : on dit qui écrit
        if (!etat.ordre.includes(qui)) refuser('Tu regardes cette partie.');
        const t = propre(a.texte, 60); if (!t) refuser('Écris ta réponse.');
        etat.reponses[qui] = t; verifier(etat, ctx);
      },
      fusionner() { // l'hôte regroupe deux réponses qui veulent dire la même chose
        if (etat.phase !== 'revele') refuser('Ce n’est pas le moment.');
        if (!etat.local && !ctx.hote) refuser('Seul l’hôte peut regrouper les réponses.');
        const x = entier(a.a, 0, 99, -1), y = entier(a.b, 0, 99, -1), g = etat.groupes;
        if (!g[x] || !g[y] || x === y) return;
        g[y].joueurs.push(...g[x].joueurs); g.splice(x, 1); trier(g);
      },
      separer() { // l'hôte défait un regroupement : chacun reprend sa propre réponse
        if (etat.phase !== 'revele') refuser('Ce n’est pas le moment.');
        if (!etat.local && !ctx.hote) refuser('Seul l’hôte peut faire ça.');
        etat.groupes = grouper(etat);
      },
      reveler() { if (etat.phase === 'reponse') { if (!etat.local && !ctx.hote) refuser('Seul l’hôte peut révéler.'); reveler(etat); } },
      suivant() { if (etat.phase === 'revele' && a.manche === etat.manche) conclure(etat, ctx); },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'reponse') reveler(etat); else if (etat.phase === 'revele') conclure(etat, ctx);
      },
    }, a);
  },

  passage: (etat) => (etat.phase === 'revele' && !etat.local ? { type: 'suivant', manche: etat.manche } : null),

  tic(etat, ctx) {
    if (etat.phase !== 'reponse' || etat.local) return false;
    if (ctx.maintenant >= etat.fin) reveler(etat); else verifier(etat, ctx);
    return etat.phase !== 'reponse';
  },

  robot(etat, pid, rand = Math.random) {
    if (etat.phase === 'reponse' && !etat.reponses[pid] && etat.ordre.includes(pid)) return { type: 'repondre', texte: reponseRobot(etat.question, rand) };
    return null;
  },

  arriver(etat, j) { if (!etat.joueurs.some((x) => x.id === j.id)) etat.joueurs.push({ id: j.id, nom: j.nom }); if (!etat.ordre.includes(j.id)) etat.ordre.push(j.id); },
  partir(etat, pid, ctx) {
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    if (etat.vache === pid) etat.vache = null;
    if (etat.ordre.length < 2) etat.phase = 'fin'; else if (etat.phase === 'reponse' && !etat.local) verifier(etat, ctx);
  },

  vainqueurs: (etat) => (etat.phase === 'fin' ? etat.gagnants ?? [] : []),

  vue(etat, pid) {
    const { phase, fin, local, joueurs, ordre, manche, question, points, vache } = etat;
    const v = { jeu: 'meuhte', phase, fin, local, moi: pid, joueurs, ordre, manche, question, points, vache, but: etat.reglages.but, maReponse: etat.reponses?.[pid] ?? null };
    if (phase === 'reponse') v.ontRepondu = Object.keys(etat.reponses);
    if (phase === 'revele') Object.assign(v, { groupes: etat.groupes.map((g) => ({ texte: g.texte, joueurs: g.joueurs, reponses: Object.fromEntries(g.joueurs.map((p) => [p, etat.reponses[p]])) })), issue: issue(etat) });
    if (phase === 'fin') Object.assign(v, { historique: etat.historique, gagnants: etat.gagnants ?? [] });
    return v;
  },
};

const trier = (g) => g.sort((a, b) => b.joueurs.length - a.joueurs.length);
/** Les réponses pareilles ensemble, de la plus donnée à la moins donnée. */
function grouper(etat) {
  const g = [];
  for (const p of etat.ordre) {
    const r = etat.reponses[p]; if (!r) continue;
    const x = g.find((y) => pareil(y.texte, r));
    if (x) x.joueurs.push(p); else g.push({ texte: r, joueurs: [p] });
  }
  return trier(g);
}

/** Qui marque (la plus grosse réponse, sans égalité, d'au moins 2 personnes) et qui prend le strapontin (seul avec sa réponse). */
function issue(etat) {
  const g = etat.groupes, [a, b] = g;
  const gagnants = a && a.joueurs.length >= 2 && (!b || b.joueurs.length < a.joueurs.length) ? [...a.joueurs] : [];
  const seuls = g.filter((x) => x.joueurs.length === 1);
  const vache = seuls.length === 1 && g.length > 1 ? seuls[0].joueurs[0] : null;
  return { gagnants, vache };
}

function nouvelle(etat, ctx) {
  if (!etat.paquet.length) etat.paquet = melanger(QUESTIONS.map((x) => x.q), ctx.rand);
  etat.manche++;
  Object.assign(etat, { vus: [...(etat.vus ?? []), 'q|' + etat.paquet[0]], question: etat.paquet.shift(), reponses: {}, groupes: [], phase: 'reponse', fin: etat.local ? null : ctx.maintenant + etat.reglages.duree * 1000 });
}

function verifier(etat, ctx) {
  const la = etat.local ? etat.ordre : presents(etat.ordre, ctx);
  if (la.length && la.every((p) => etat.reponses[p])) reveler(etat);
}

function reveler(etat) { Object.assign(etat, { groupes: grouper(etat), phase: 'revele', fin: null }); }

function conclure(etat, ctx) {
  const { gagnants, vache } = issue(etat);
  for (const p of gagnants) etat.points[p] = (etat.points[p] ?? 0) + 1;
  if (vache) etat.vache = vache;
  etat.historique.push({ question: etat.question, reponse: gagnants.length ? etat.groupes[0].texte : null, nb: gagnants.length });
  const fini = etat.ordre.filter((p) => (etat.points[p] ?? 0) >= etat.reglages.but && p !== etat.vache);
  if (fini.length || etat.manche >= 60) {
    const max = Math.max(0, ...fini.map((p) => etat.points[p]));
    Object.assign(etat, { phase: 'fin', fin: null, gagnants: fini.filter((p) => etat.points[p] === max) });
    return;
  }
  nouvelle(etat, ctx);
}
