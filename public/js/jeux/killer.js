// Le killer du bus : chacun a une cible et une mission secrète. Comme les paris, il tourne à côté des autres jeux pendant tout le trajet.
// Les contrats ne sortent jamais d'ici : chacun ne voit que le sien, par vueKiller.
import { ideesChoisies, ideesValides } from './contenus.js';
import { refuser, melanger, lignesValides, meilleurs, faire } from './commun.js';

export const MIN = 3, MAX = 16, JOKERS = 2, DELAI_REPONSE = 5 * 60_000;
export const REGLES = [
  'Chacun reçoit en secret une cible du groupe et une mission, par exemple « Fais dire ananas à Léa ».',
  'Remplis ta mission l’air de rien, n’importe quand, même pendant un autre jeu. Personne ne doit deviner.',
  'Quand c’est fait, touche « C’est fait ! ». Ta cible confirme sur son téléphone. Sans réponse au bout de 5 minutes, c’est validé.',
  'Dernier survivant : ta cible est éliminée, et tu récupères la sienne avec une nouvelle mission. Le dernier en jeu gagne.',
  'Revanche : personne n’est éliminé. Tu marques 1 point et tu reçois une nouvelle cible. Le plus de points à l’arrivée gagne.',
  'Si ta cible dit que c’est faux, tu gardes la même cible mais tu reçois une autre mission.',
  'Tu peux changer de mission deux fois, et entrer dans le jeu en cours de route.',
  'On ne dérange ni le chauffeur ni les inconnus, et on ne force personne.',
];

/** Réglages choisis au lancement. Dans vos missions, « X » devient le prénom de la cible. */
export const reglagesKiller = (r = {}) => ({ mode: r.mode === 'revanche' ? 'revanche' : 'survivant', perso: lignesValides(r.perso, 90).slice(0, 30), ...ideesValides('killer', r) });
const missionsDe = (r) => [...new Set([...r.perso.map((m) => (/\{X\}/.test(m) ? m : m.replace(/(^|[^\p{L}\p{N}])X(?![\p{L}\p{N}])/u, '$1{X}'))), ...ideesChoisies('killer', r)])];

export function creerKiller(reglages, ctx) {
  const r = reglagesKiller(reglages), joueurs = ctx.joueurs.map(({ id, nom }) => ({ id, nom }));
  if (joueurs.length < MIN) refuser(`Il faut au moins ${MIN} joueurs pour le killer.`);
  if (joueurs.length > MAX) refuser(`${MAX} joueurs au maximum pour le killer.`);
  if (missionsDe(r).length < 5) refuser('Garde au moins 5 missions cochées.');
  const k = { v: 1, reglages: r, mode: r.mode, depart: ctx.maintenant, fini: null, joueurs, vivants: joueurs.map((j) => j.id), contrats: {}, jokers: {}, coups: {}, demandes: [], journal: [], refus: {} };
  const ronde = melanger(k.vivants, ctx.rand); // une grande ronde : chacun chasse le suivant, donc chacun est chassé une fois
  ronde.forEach((p, i) => { k.jokers[p] = JOKERS; contrat(k, p, ronde[(i + 1) % ronde.length], ctx); });
  return k;
}

export function agirKiller(k, pid, a, ctx) {
  const mien = k.contrats[pid], demande = k.demandes.find((d) => d.par === pid);
  if (k.fini) refuser('Ce killer est terminé.');
  faire({
    reussir() {
      if (!mien) refuser('Tu n’as pas de mission.');
      if (demande) return;
      if (ctx.local) toucher(k, pid, mien.cible, ctx); else k.demandes.push({ par: pid, cible: mien.cible, quand: ctx.maintenant });
      delete k.refus[pid];
    },
    annuler() { k.demandes = k.demandes.filter((d) => d !== demande); },
    repondre() {
      const d = k.demandes.find((x) => x.cible === pid && x.par === a.par);
      if (!d) return;
      if (a.vrai === true) { toucher(k, d.par, pid, ctx); return; }
      k.demandes = k.demandes.filter((x) => x !== d);
      k.refus[d.par] = true;
      contrat(k, d.par, pid, ctx); // la mission est grillée, il en reçoit une autre
    },
    changer() {
      if (!mien || demande) refuser('Pas maintenant.');
      if (!k.jokers[pid]) refuser('Tu as déjà changé deux fois.');
      k.jokers[pid]--;
      contrat(k, pid, mien.cible, ctx);
    },
    entrer() {
      const j = ctx.joueurs.find((x) => x.id === pid);
      if (!j || k.vivants.includes(pid)) return;
      if (k.joueurs.some((x) => x.id === pid)) refuser(k.mode === 'survivant' ? 'Tu es déjà hors jeu pour cette partie.' : 'Tu as déjà quitté cette partie.');
      if (k.vivants.length >= MAX) refuser('Il y a déjà beaucoup de monde dans ce killer.');
      k.joueurs.push({ id: j.id, nom: j.nom }); k.jokers[pid] = JOKERS;
      if (k.mode === 'revanche') { k.vivants.push(pid); contrat(k, pid, choisirCible(k, pid, null, ctx), ctx); return; }
      // On l'insère dans la ronde, derrière quelqu'un qui n'attend pas de réponse.
      const libres = k.vivants.filter((p) => !k.demandes.some((d) => d.par === p)), chasseur = melanger(libres.length ? libres : k.vivants, ctx.rand)[0], suivant = k.contrats[chasseur].cible;
      k.demandes = k.demandes.filter((d) => d.par !== chasseur);
      k.vivants.push(pid);
      contrat(k, chasseur, pid, ctx); contrat(k, pid, suivant, ctx);
    },
    sortir() { partirKiller(k, pid, ctx); },
    terminer() {
      if (!ctx.hote && !ctx.local) refuser('Seul l’hôte peut terminer.');
      finir(k, ctx);
    },
  }, a);
}

/** Les demandes restées sans réponse sont validées. Renvoie vrai s'il y a du neuf. */
export function ticKiller(k, ctx) {
  if (k.fini) return false;
  const vieille = k.demandes.find((d) => ctx.maintenant - d.quand >= DELAI_REPONSE);
  if (vieille) toucher(k, vieille.par, vieille.cible, ctx);
  return !!vieille;
}

/** Quelqu'un s'en va : ceux qui le chassaient changent de cible. */
export function partirKiller(k, pid, ctx) {
  if (k.fini || !k.vivants.includes(pid)) return;
  const sienne = k.contrats[pid]?.cible, chasseurs = k.vivants.filter((p) => p !== pid && k.contrats[p]?.cible === pid);
  retirer(k, pid);
  if (k.vivants.length < 2) { finir(k, ctx); return; }
  for (const c of chasseurs) contrat(k, c, k.mode === 'survivant' ? sienne : choisirCible(k, c, pid, ctx), ctx);
}

export function gagnantsKiller(k) {
  if (k.mode === 'revanche') return meilleurs(k.joueurs.map((j) => j.id), k.coups);
  if (k.vivants.length === 1) return [...k.vivants];
  const m = meilleurs(k.vivants, k.coups); // arrêté avant la fin : le survivant le plus efficace
  return m.length ? m : [...k.vivants];
}

const nomDans = (k, id) => k.joueurs.find((j) => j.id === id)?.nom ?? 'quelqu’un';
const enClair = (k, mission, cible) => (mission.includes('{X}') ? mission.replaceAll('{X}', nomDans(k, cible)) : mission);

/** Ce que pid a le droit de voir. Qui chasse qui reste secret jusqu'à la fin. */
export function vueKiller(k, pid) {
  const { mode, depart, fini, joueurs, vivants } = k, c = k.contrats[pid], d = k.demandes.find((x) => x.cible === pid);
  const v = { mode, depart, fini, joueurs, vivants, dedans: vivants.includes(pid), connu: joueurs.some((j) => j.id === pid), journal: k.journal.map(({ qui, quand }) => ({ qui, quand })) };
  if (c && !fini) v.contrat = { cible: c.cible, mission: enClair(k, c.mission, c.cible), jokers: k.jokers[pid] ?? 0, attend: k.demandes.some((x) => x.par === pid), refuse: !!k.refus[pid] };
  if (d && !fini) v.accusation = { par: d.par, mission: enClair(k, k.contrats[d.par].mission, pid), quand: d.quand };
  if (mode === 'revanche') v.coups = { [pid]: k.coups[pid] ?? 0 };
  if (fini) Object.assign(v, { gagnants: gagnantsKiller(k), coups: k.coups, journal: k.journal.map((x) => ({ ...x, mission: enClair(k, x.mission, x.qui) })) });
  return v;
}

/** Remet en route une copie scellée par le serveur. presents : ceux qui existent encore dans le salon. */
export function reprendreKiller(s, presents, ctx) {
  if (s?.v !== 1 || s.fini || !Array.isArray(s.vivants)) return null;
  for (const p of [...s.vivants]) if (!presents.includes(p)) partirKiller(s, p, ctx);
  for (const d of s.demandes) d.quand = ctx.maintenant; // pendant l'arrêt, personne ne pouvait répondre
  return s.fini ? null : s;
}

// ————— Rouages —————
function retirer(k, pid) {
  k.vivants = k.vivants.filter((p) => p !== pid);
  k.demandes = k.demandes.filter((d) => d.par !== pid && d.cible !== pid);
  delete k.contrats[pid]; delete k.refus[pid];
}

function finir(k, ctx) { k.fini = ctx.maintenant; k.demandes = []; }

/** Donne une cible et une mission, en évitant celles qui ont déjà servi. */
function contrat(k, par, cible, ctx) {
  const toutes = missionsDe(k.reglages), prises = new Set([...Object.values(k.contrats).map((c) => c.mission), ...k.journal.map((x) => x.mission)]), neuves = toutes.filter((m) => !prises.has(m));
  const avant = k.contrats[par]?.mission, choix = neuves.length ? neuves : toutes.filter((m) => m !== avant);
  k.contrats[par] = { cible, mission: melanger(choix, ctx.rand)[0] };
}

/** Revanche : la personne la moins chassée, au hasard, et si possible pas la même que juste avant. */
function choisirCible(k, par, avant, ctx) {
  const chasseurs = (p) => Object.values(k.contrats).filter((c) => c.cible === p).length, l = melanger(k.vivants.filter((p) => p !== par), ctx.rand);
  return l.sort((a, b) => (a === avant) - (b === avant) || chasseurs(a) - chasseurs(b))[0];
}

/** par a réussi sa mission sur qui. */
function toucher(k, par, qui, ctx) {
  const { mission } = k.contrats[par];
  k.coups[par] = (k.coups[par] ?? 0) + 1;
  k.journal.push({ qui, par, mission, quand: ctx.maintenant });
  delete k.refus[par];
  if (k.mode === 'revanche') {
    k.demandes = k.demandes.filter((d) => d.par !== par);
    delete k.contrats[par];
    contrat(k, par, choisirCible(k, par, qui, ctx), ctx);
    return;
  }
  const suivante = k.contrats[qui].cible;
  retirer(k, qui);
  if (k.vivants.length < 2) { finir(k, ctx); return; }
  contrat(k, par, suivante, ctx);
}
