// Le pari du trajet : il tourne en fond, du départ à l'arrivée, pendant qu'on joue à autre chose.
// Il ne dépend d'aucun jeu : le salon (ou le téléphone partagé) le garde à côté de la partie en cours.
import { refuser, entier } from './commun.js';
import { propre } from './texte.js';

export const SOLDE = 100, MISE_MAX = 50;
const MIN_5 = 5 * 60_000, HEURE = 3600_000;

/** Paris tout prêts. Les {minutes} limitent le temps pour miser. */
export const MODELES = [
  { id: 'pauses', type: 'nombre', texte: 'Combien de pauses jusqu’à l’arrivée ?' },
  { id: 'dort', type: 'joueur', texte: 'Qui s’endort en premier ?' },
  { id: 'quand', type: 'joueur', texte: 'Qui demande en premier « on arrive quand ? »' },
  { id: 'bouchon', type: 'ouinon', texte: 'Est-ce qu’on va se retrouver dans un bouchon ?' },
  { id: 'pluie', type: 'ouinon', texte: 'Est-ce qu’il va pleuvoir pendant le trajet ?' },
  { id: 'camions', type: 'nombre', texte: 'Combien de camions rouges dans les 10 prochaines minutes ?', minutes: 2 },
  { id: 'batterie', type: 'joueur', texte: 'Qui tombe en panne de batterie en premier ?' },
  { id: 'micro', type: 'nombre', texte: 'Combien d’annonces du chauffeur au micro ?' },
  { id: 'retard', type: 'choix', texte: 'On arrive comment ?', options: ['En avance', 'Pile à l’heure', 'En retard', 'Très en retard'] },
  { id: 'radio', type: 'choix', texte: 'Prochain véhicule qui nous double ?', options: ['Voiture', 'Moto', 'Camion', 'Un autre car'], minutes: 1 },
];

// ————— Cotes —————
/** Cote de départ : plus il y a de réponses possibles, plus c'est difficile, plus ça paie. */
const base = (p, nbJoueurs) => ({ ouinon: 2, nombre: 3, heure: 3 }[p.type] ?? Math.min(5, 1 + 0.6 * (p.type === 'joueur' ? nbJoueurs : p.options.length)));
/** Le premier à donner une réponse a toute la cote, les suivants de moins en moins. */
const RANGS = [1, 0.85, 0.72, 0.62, 0.55, 0.5, 0.47];
const rangDe = (n) => RANGS[n] ?? 0.45;
/** Miser tard rapporte moins : de 100 % au début à 40 % à la fin. */
const retardDe = (t, p, maintenant) => 1 - 0.6 * Math.min(1, Math.max(0, (maintenant - p.cree) / Math.max(1, t.arriveePrevue - p.cree)));
/** Plus il y a de monde sur un pari, plus il rapporte : +10 % par personne, jusqu'au double. */
export const foule = (p) => Math.min(2, 1 + 0.1 * Math.max(0, p.mises.length - 1));
const arrondi = (x) => Math.round(x * 100) / 100;
export const coteSi = (t, p, val, nbJoueurs, maintenant) => arrondi(base(p, nbJoueurs) * rangDe(p.mises.filter((m) => memeValeur(p, m.val, val)).length) * retardDe(t, p, maintenant));
const memeValeur = (p, a, b) => a === b;

export function creerTrajet({ minutes }, ctx) {
  const t = { v: 1, depart: ctx.maintenant, arriveePrevue: ctx.maintenant + entier(minutes, 20, 1440, 120) * 60_000, arrivee: null, joueurs: {}, paris: [], seq: 1, fini: false };
  for (const j of ctx.joueurs) inscrire(t, j);
  ajouter(t, { id: 'arrivee', type: 'heure', texte: 'À quelle heure on arrive ?', min: 2 }, null, ctx);
  ouvrirProchain(t, ctx);
  return t;
}

export function agirTrajet(t, pid, a, ctx) {
  const moi = ctx.joueurs.find((j) => j.id === pid) ?? refuser('Tu n’es plus dans ce groupe.');
  inscrire(t, moi);
  const pari = () => t.paris.find((p) => p.id === a.pari) ?? refuser('Ce pari n’existe plus.');
  const responsable = (p) => { if (!ctx.local && !ctx.hote && p.par !== pid) refuser('Seul l’hôte ou celui qui a créé ce pari peut faire ça.'); };
  const actions = {
    miser() {
      const p = pari(), mise = entier(a.mise, 5, MISE_MAX, 10), solde = t.joueurs[pid].solde;
      fermerSiBesoin(t, p, ctx.maintenant);
      if (t.fini || p.statut !== 'ouvert') refuser('Trop tard, les mises sont fermées pour ce pari.');
      if (p.mises.some((m) => m.pid === pid)) refuser('Tu as déjà misé sur ce pari.');
      if (mise > solde) refuser(`Il te reste ${solde} jetons.`);
      const val = valeur(p, a.val, ctx);
      if (p.type === 'joueur' && val === pid && p.id !== 'prochain') refuser('Tu ne peux pas parier sur toi-même ici, ce serait trop facile.');
      if (p.type === 'heure' && val < ctx.maintenant) refuser('Cette heure est déjà passée.');
      const cote = coteSi(t, p, val, ctx.joueurs.length, ctx.maintenant);
      t.joueurs[pid].solde -= mise;
      p.mises.push({ pid, val, mise, cote });
    },
    creer() {
      if (t.fini) refuser('Le trajet est fini.');
      if (t.paris.filter((p) => ['ouvert', 'ferme', 'propose'].includes(p.statut)).length >= 15) refuser('15 paris en même temps, c’est le maximum. Réglez-en un d’abord.');
      const m = MODELES.find((x) => x.id === a.modele);
      if (m) {
        if (t.paris.some((p) => p.modele === m.id && p.statut !== 'fini' && p.statut !== 'rembourse')) refuser('Ce pari est déjà ouvert.');
        return ajouter(t, { ...m, id: null, modele: m.id, min: 2 }, pid, ctx);
      }
      const texte = propre(a.texte, 120), type = ['nombre', 'joueur', 'ouinon', 'choix'].includes(a.genre) ? a.genre : 'ouinon';
      if (texte.length < 5) refuser('Écris la question de ton pari.');
      const options = type === 'choix' ? [...new Set((Array.isArray(a.options) ? a.options : []).map((o) => propre(o, 40)).filter(Boolean))].slice(0, 8) : undefined;
      if (type === 'choix' && options.length < 2) refuser('Donne au moins deux réponses possibles.');
      return ajouter(t, { type, texte, options, min: 3, perso: true }, pid, ctx); // un pari inventé ne paie qu'à partir de 3 personnes
    },
    fermer() { const p = pari(); responsable(p); if (p.statut === 'ouvert' && p.id !== 'prochain') p.statut = 'ferme'; },
    supprimer() { const p = pari(); responsable(p); if (p.id === 'arrivee' || p.id === 'prochain') refuser('Ce pari reste ouvert jusqu’au bout.'); if (['ouvert', 'ferme', 'propose'].includes(p.statut)) rembourser(t, p, 'Pari annulé'); },
    proposer() { // donner le résultat : quelqu'un d'autre doit confirmer, sauf sur un téléphone partagé
      const p = pari();
      if (p.id === 'arrivee' || p.id === 'prochain') refuser('Ce pari se règle tout seul.');
      if (!['ouvert', 'ferme', 'propose'].includes(p.statut)) refuser('Ce pari est déjà réglé.');
      p.propose = { val: valeur(p, a.val, ctx), par: pid };
      p.statut = 'propose';
      if (ctx.local) regler(t, p, p.propose.val);
    },
    confirmer() {
      const p = pari();
      if (p.statut !== 'propose') return;
      if (p.propose.par === pid) refuser('C’est à quelqu’un d’autre de confirmer.');
      regler(t, p, p.propose.val);
    },
    refuser() { const p = pari(); if (p.statut === 'propose') { p.statut = 'ferme'; p.propose = null; } },
    duree() { if (!ctx.hote && !ctx.local) refuser('Seul l’hôte peut changer ça.'); t.arriveePrevue = Math.max(ctx.maintenant + 60_000, t.depart + entier(a.minutes, 20, 1440, 120) * 60_000); },
    arriver() {
      if (!ctx.hote && !ctx.local) refuser('Seul l’hôte peut annoncer l’arrivée.');
      if (t.arrivee) return;
      t.arrivee = Math.round(ctx.maintenant / MIN_5) * MIN_5;
      regler(t, t.paris.find((p) => p.id === 'arrivee'), t.arrivee);
    },
    terminer() {
      if (!ctx.hote && !ctx.local) refuser('Seul l’hôte peut terminer.');
      if (!t.arrivee) refuser('Annonce d’abord l’arrivée.');
      for (const p of t.paris) if (!['fini', 'rembourse'].includes(p.statut)) rembourser(t, p, 'Pas réglé à temps');
      t.fini = true;
    },
  };
  (Object.hasOwn(actions, a?.type) ? actions[a.type] : () => refuser('Action inconnue.'))();
}

/** Ferme les paris dont le temps est passé. Renvoie vrai si quelque chose a changé. */
export function ticTrajet(t, maintenant) {
  let neuf = false;
  for (const p of t.paris) neuf = fermerSiBesoin(t, p, maintenant) || neuf;
  return neuf;
}

// ————— « Qui gagne la prochaine partie ? », réglé par le salon —————
export function ouvrirProchain(t, ctx) {
  if (t.fini || t.paris.some((p) => p.id === 'prochain')) return;
  ajouter(t, { id: 'prochain', type: 'joueur', texte: 'Qui gagne la prochaine partie ?', min: 2 }, null, ctx);
}
export function fermerProchain(t) { const p = t.paris.find((x) => x.id === 'prochain'); if (p) p.statut = 'ferme'; }
export function rouvrirProchain(t) { const p = t.paris.find((x) => x.id === 'prochain'); if (p?.statut === 'ferme') p.statut = 'ouvert'; }
export function reglerProchain(t, gagnants, nomJeu, ctx) {
  const p = t.paris.find((x) => x.id === 'prochain');
  if (!p) return;
  p.texte = `Qui gagne « ${nomJeu} » ?`;
  if (p.mises.length) regler(t, p, gagnants); else t.paris = t.paris.filter((x) => x !== p);
  p.id = 'p' + t.seq++;
  ouvrirProchain(t, ctx);
}

/** Les joueurs, du plus riche au moins riche. */
export const classementTrajet = (t) => Object.entries(t.joueurs).map(([id, j]) => ({ id, ...j })).sort((a, b) => b.solde - a.solde);

/** Reconstruit un trajet sauvegardé sur un téléphone, en ne gardant que ce qui est valide. */
export function reprendreTrajet(s) {
  if (!s || s.v !== 1 || !Array.isArray(s.paris)) return null;
  const n = (x, d = 0) => (Number.isFinite(x) ? x : d);
  const joueurs = Object.fromEntries(Object.entries(s.joueurs ?? {}).slice(0, 40).map(([id, j]) => [propre(id, 10), { nom: propre(j.nom, 16), solde: Math.max(0, Math.round(n(j.solde))), secours: n(j.secours) }]));
  const statuts = ['ouvert', 'ferme', 'propose', 'fini', 'rembourse'], types = ['nombre', 'heure', 'joueur', 'ouinon', 'choix'];
  const paris = s.paris.slice(-80).filter((p) => types.includes(p.type) && statuts.includes(p.statut)).map((p) => ({
    id: propre(p.id, 12), type: p.type, texte: propre(p.texte, 140), options: p.options?.map((o) => propre(o, 40)).slice(0, 8), min: n(p.min, 2), perso: p.perso === true, modele: p.modele && propre(p.modele, 12), par: p.par && propre(p.par, 10),
    cree: n(p.cree), limite: n(p.limite) || null, statut: p.statut, propose: p.propose ? { val: p.propose.val, par: propre(p.propose.par, 10) } : null, note: p.note && propre(p.note, 60), resultat: p.resultat ?? null,
    mises: (p.mises ?? []).slice(0, 40).filter((m) => joueurs[m.pid]).map((m) => ({ pid: m.pid, val: typeof m.val === 'string' ? propre(m.val, 10) : n(m.val), mise: entier(m.mise, 5, MISE_MAX, 5), cote: Math.min(6, n(m.cote, 1)), ...(Number.isFinite(m.gain) && { gain: m.gain }) })),
  }));
  return { v: 1, depart: n(s.depart), arriveePrevue: n(s.arriveePrevue), arrivee: n(s.arrivee) || null, joueurs, paris, seq: n(s.seq, 1000), fini: s.fini === true };
}

// ————— Rouages —————
function inscrire(t, j) { (t.joueurs[j.id] ??= { nom: j.nom, solde: SOLDE, secours: 0 }).nom = j.nom; }

function ajouter(t, p, par, ctx) {
  t.paris.push({ id: p.id ?? 'p' + t.seq++, type: p.type, texte: p.texte, options: p.options, min: p.min, perso: !!p.perso, modele: p.modele, par, cree: ctx.maintenant, limite: p.minutes ? ctx.maintenant + p.minutes * 60_000 : null, statut: 'ouvert', mises: [], propose: null, resultat: null });
  if (t.paris.length > 80) t.paris = t.paris.filter((x, i) => i >= t.paris.length - 80 || !['fini', 'rembourse'].includes(x.statut));
}

function fermerSiBesoin(t, p, maintenant) {
  if (p.statut !== 'ouvert') return false;
  // L'heure d'arrivée devient trop facile à deviner vers la fin : on ferme aux trois quarts du trajet.
  const limite = p.limite ?? (p.type === 'heure' ? t.depart + 0.75 * (t.arriveePrevue - t.depart) : Infinity);
  if (maintenant < limite) return false;
  p.statut = 'ferme';
  return true;
}

function valeur(p, v, ctx) {
  if (p.type === 'nombre') return Number.isFinite(Number(v)) && v !== '' && v !== null ? entier(v, 0, 99_999, 0) : refuser('Écris un nombre.');
  if (p.type === 'heure') return Number.isFinite(v) && Math.abs(v - ctx.maintenant) < 48 * HEURE ? Math.round(v / MIN_5) * MIN_5 : refuser('Choisis une heure.');
  if (p.type === 'joueur') return ctx.joueurs.some((j) => j.id === v) ? v : refuser('Choisis quelqu’un.');
  const n = p.type === 'ouinon' ? 2 : p.options.length;
  return Number.isInteger(v) && v >= 0 && v < n ? v : refuser('Choisis une réponse.');
}

function rembourser(t, p, note) {
  for (const m of p.mises) { t.joueurs[m.pid].solde += m.mise; m.gain = m.mise; }
  Object.assign(p, { statut: 'rembourse', note, propose: null });
}

function regler(t, p, resultat) {
  p.resultat = resultat;
  if (p.mises.length < p.min) return rembourser(t, p, `Moins de ${p.min} parieurs, mises rendues`);
  let gagne;
  if (p.type === 'nombre' || p.type === 'heure') { // le plus proche gagne, et viser pile rapporte moitié plus
    const ecart = Math.min(...p.mises.map((m) => Math.abs(m.val - resultat)));
    gagne = (m) => (Math.abs(m.val - resultat) === ecart ? (ecart ? 1 : 1.5) : 0);
  } else gagne = (m) => ([].concat(resultat).includes(m.val) ? 1 : 0);
  const f = foule(p);
  for (const m of p.mises) {
    const c = gagne(m);
    m.gain = c ? Math.max(Math.ceil(m.mise * 1.1), Math.round(m.mise * m.cote * f * c)) : 0;
    t.joueurs[m.pid].solde += m.gain;
  }
  Object.assign(p, { statut: 'fini', propose: null });
  // Plus un jeton et rien en jeu : un petit coup de pouce pour rester dans la course.
  for (const [pid, j] of Object.entries(t.joueurs)) {
    if (j.solde < 5 && j.secours < 5 && !t.paris.some((x) => ['ouvert', 'ferme', 'propose'].includes(x.statut) && x.mises.some((m) => m.pid === pid))) { j.solde += 20; j.secours++; }
  }
  return undefined;
}
