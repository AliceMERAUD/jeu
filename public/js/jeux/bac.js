// Petit bac du bus : une lettre, des catégories, et les réponses identiques valent moins.
import { ideesChoisies, ideesValides } from './contenus.js';
import { refuser, entier, melanger, lignesValides, nouveautes, faire, meilleurs } from './commun.js';
import { cle, comparer, propre } from './texte.js';

const LETTRES = 'ABCDEFGHIJLMNOPRSTUV';
const SURSIS = 10_000;

export const bac = {
  id: 'bac',
  famille: 'Mots',
  nom: 'Petit bac du bus',
  resume: 'Une lettre, des catégories, un chrono. Sois rapide, et surtout original.',
  min: 2,
  max: 12,
  equipes: false,
  ajouts: { bouton: 'Ajouter', label: 'Ta catégorie', exemple: 'Une phrase de prof', quoi: 'catégorie' },
  regles: [
    'Une lettre est tirée au sort. Trouve une réponse qui commence par cette lettre dans chaque catégorie. « Le », « la » ou « un » ne comptent pas.',
    'Dès que tu as tout rempli, tu peux crier stop : les autres n’ont plus que 10 secondes.',
    'Une réponse que tu es seul à avoir vaut 2 points. Si quelqu’un a la même, elle vaut 1 point chacun.',
    'Une réponse douteuse ? Touche-la pour la contester. Les réponses sont affichées sans prénom et dans le désordre : on conteste le mot, pas la personne. Si la moitié des autres contestent, elle vaut zéro.',
    'Quand tu touches « Tout est bon », tu ne peux plus contester, et tu vois qui a écrit quoi. Quand tout le monde a fini, chacun voit les prénoms pendant 10 secondes, puis la lettre suivante arrive.',
    'Sur un seul téléphone : une lettre et une catégorie s’affichent, et le premier qui crie une bonne réponse marque le point.',
  ],

  // parCategorie : secondes données pour chaque catégorie. 6 catégories à 45 s font 4 min 30 par lettre.
  reglages(r = {}) { return { manches: entier(r.manches, 1, 8, 3), parCategorie: entier(r.parCategorie, 15, 90, 45), categories: entier(r.categories, 3, 10, 6), perso: lignesValides(r.perso, 60), ...ideesValides('bac', r) }; },

  creer(joueurs, reglages, ctx) {
    const s = this.reglages(reglages), perso = nouveautes(s.perso, ctx.vus, ctx.rand), base = nouveautes(ideesChoisies('bac', s).filter((c) => !perso.includes(c)), ctx.vus, ctx.rand);
    if (!ctx.local && perso.length + base.length < s.categories) refuser(`Garde au moins ${s.categories} catégories cochées.`);
    if (!perso.length && !base.length) refuser('Coche au moins une catégorie.');
    const etat = {
      jeu: 'bac', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id), points: {}, historique: [], vus: [],
      // Vos catégories passent en premier, réparties sur les manches.
      deck: [...perso, ...base], lettres: melanger([...LETTRES], ctx.rand), manche: 0, total: ctx.local ? s.manches * 5 : s.manches, fin: null,
    };
    nouvelleManche(etat, ctx);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    const joue = etat.ordre.includes(pid);
    faire({
      ecrire() {
        if (etat.phase !== 'ecriture' || !joue || !Number.isInteger(a.i) || a.i < 0 || a.i >= etat.categories.length) return;
        (etat.reponses[pid] ??= [])[a.i] = propre(a.texte, 40);
      },
      stop() {
        if (etat.phase !== 'ecriture' || !joue || etat.stop) return;
        if (!etat.categories.every((_, i) => bonneLettre(etat.reponses[pid]?.[i], etat.lettre))) refuser('Remplis d’abord toutes les cases avec la bonne lettre.');
        etat.stop = pid;
        etat.fin = Math.min(etat.fin, ctx.maintenant + SURSIS);
      },
      contester() { // a.cle : la réponse anonyme qu'on conteste (on ne sait pas de qui elle est)
        const qui = a.cle !== undefined ? etat.ordre.find((p) => anonyme(etat, a.i, p) === a.cle) : a.qui;
        if (etat.phase !== 'correction' || !joue || !qui || qui === pid) return;
        if (etat.valides?.includes(pid)) refuser('Tu as dit que tout était bon : tu ne peux plus contester.');
        const k = `${qui}/${a.i}`, l = (etat.contestes[k] ??= []);
        if (!etat.reponses[qui]?.[a.i]) return;
        if (l.includes(pid)) l.splice(l.indexOf(pid), 1); else l.push(pid);
      },
      donner() { // un seul téléphone : qui a crié en premier ?
        if (etat.phase !== 'cri' || !etat.local) return;
        if (etat.ordre.includes(a.qui)) etat.points[a.qui] = (etat.points[a.qui] ?? 0) + 1;
        etat.historique.push({ lettre: etat.lettre, categorie: etat.categories[0], qui: etat.ordre.includes(a.qui) ? a.qui : null });
        nouvelleManche(etat, ctx);
      },
      suivant() { if (etat.phase === 'correction' && a.manche === etat.manche) devoiler(etat, ctx); },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'ecriture') corriger(etat); else if (etat.phase === 'correction') devoiler(etat, ctx); else if (etat.phase === 'devoile' || etat.phase === 'cri') nouvelleManche(etat, ctx);
      },
    }, a);
  },

  passage: (etat) => (etat.phase === 'correction' ? { type: 'suivant', manche: etat.manche } : null),

  /** Quelqu'un a dit « tout est bon » : il ne conteste plus et voit qui a écrit quoi. */
  pret(etat, pid) { if (etat.phase === 'correction' && etat.ordre.includes(pid)) (etat.valides ??= []).includes(pid) || etat.valides.push(pid); },

  tic(etat, ctx) {
    if (!['ecriture', 'devoile'].includes(etat.phase) || ctx.maintenant < etat.fin) return false;
    if (etat.phase === 'ecriture') corriger(etat); else nouvelleManche(etat, ctx);
    return true;
  },

  arriver(etat, j) { etat.joueurs.push({ id: j.id, nom: j.nom }); etat.ordre.push(j.id); },
  partir(etat, pid) {
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    for (const l of Object.values(etat.contestes ?? {})) if (l.includes(pid)) l.splice(l.indexOf(pid), 1);
    if (etat.ordre.length < 2 && etat.phase !== 'fin') Object.assign(etat, { phase: 'fin', fin: null });
  },
  vainqueurs: (etat) => meilleurs(etat.ordre, etat.points),

  vue(etat, pid) {
    const { phase, fin, local, joueurs, ordre, points, manche, total, lettre, categories, historique } = etat;
    const v = { jeu: 'bac', phase, fin, local, moi: pid, joueurs, ordre, points, manche, total, lettre, categories, historique };
    if (phase === 'ecriture') Object.assign(v, { miennes: etat.reponses[pid] ?? [], stop: etat.stop, avancees: ordre.map((p) => ({ joueur: p, n: categories.filter((_, i) => etat.reponses[p]?.[i]).length })) });
    if (phase === 'correction' || phase === 'devoile') { // sans les prénoms, et mélangées : personne n'est visé, sauf une fois qu'on a dit « tout est bon »
      const voit = phase === 'devoile' || !!etat.valides?.includes(pid);
      v.valide = voit;
      v.copies = noter(etat).map((l, i) => l.map(({ joueur, texte, points, raison, contre, contestePar }) => ({ cle: anonyme(etat, i, joueur), moi: joueur === pid, ...(voit && { joueur }), texte, points, raison, contre, conteste: contestePar.includes(pid) }))
        .sort((x, y) => (y.moi - x.moi) || (x.cle < y.cle ? -1 : 1)));
    }
    return v;
  },
};

const ARTICLES = /^(l'|d'|(le|la|les|un|une|des|du|de|mon|ma|mes)\s+)/i;
/** La réponse commence-t-elle par la bonne lettre, sans compter l'article ? */
export function bonneLettre(reponse, lettre) {
  const t = propre(reponse, 40).replace(/’/g, "'");
  return [t, t.replace(ARTICLES, '')].some((x) => cle(x).toUpperCase().startsWith(lettre));
}

function nouvelleManche(etat, ctx) {
  Object.assign(etat, { fin: null, stop: null, reponses: {}, contestes: {}, valides: [], sel: Math.floor((ctx.rand ?? Math.random)() * 1e9).toString(36) });
  if (etat.manche >= etat.total) { etat.phase = 'fin'; return; }
  etat.manche++;
  const n = etat.local ? 1 : etat.reglages.categories;
  if (etat.deck.length < n) etat.deck.push(...melanger([...new Set([...ideesChoisies('bac', etat.reglages), ...etat.reglages.perso])].filter((c) => !etat.deck.includes(c)), ctx.rand));
  if (!etat.lettres.length) etat.lettres = melanger([...LETTRES], ctx.rand);
  etat.categories = etat.deck.splice(0, n);
  etat.lettre = etat.lettres.shift();
  etat.vus.push(...etat.categories);
  if (etat.local) etat.phase = 'cri';
  else Object.assign(etat, { phase: 'ecriture', fin: ctx.maintenant + etat.reglages.parCategorie * n * 1000 });
}

/** Un nom de code pour la réponse de p à la catégorie i, qui change à chaque manche. */
export function anonyme(etat, i, p) {
  let h = 2166136261; for (const ch of `${etat.sel ?? ''}|${etat.manche}|${i}|${p}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
}

export const DEVOILE = 10_000;
/** Tout le monde a dit « tout est bon » : on compte, et chacun voit les prénoms 10 secondes avant la lettre suivante. */
function devoiler(etat, ctx) { compter(etat); Object.assign(etat, { phase: 'devoile', fin: ctx.maintenant + DEVOILE }); }

function corriger(etat) { Object.assign(etat, { phase: 'correction', fin: null }); }

/** Points de chaque réponse : 2 si unique, 1 si partagée, 0 si vide, mauvaise lettre ou contestée. */
function noter(etat) {
  return etat.categories.map((_, i) => etat.ordre.map((p) => {
    const texte = etat.reponses[p]?.[i] ?? '', contre = (etat.contestes[`${p}/${i}`] ?? []).length;
    let points = 0, raison = '';
    if (!texte) raison = 'vide';
    else if (!bonneLettre(texte, etat.lettre)) raison = 'mauvaise lettre';
    else if (contre && contre >= (etat.ordre.length - 1) / 2) raison = 'contestée';
    else {
      const pareil = etat.ordre.some((q) => q !== p && etat.reponses[q]?.[i] && ['exact', 'faute'].includes(comparer(texte.replace(ARTICLES, ''), etat.reponses[q][i].replace(ARTICLES, ''))));
      points = pareil ? 1 : 2;
      raison = pareil ? 'partagée' : '';
    }
    return { joueur: p, texte, points, raison, contre, contestePar: etat.contestes[`${p}/${i}`] ?? [] };
  }));
}
function compter(etat) {
  for (const copies of noter(etat)) for (const c of copies) etat.points[c.joueur] = (etat.points[c.joueur] ?? 0) + c.points;
  etat.historique.push({ lettre: etat.lettre });
}
