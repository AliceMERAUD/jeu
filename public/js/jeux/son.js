// Qui a mis ce son ? (d'après Music Match, Moon Éditions) Chaque manche, deux thèmes. En secret, certains reçoivent les deux thèmes
// (une chanson pour chacun), les autres un seul : personne ne sait combien de chansons chacun a mis, le suspense dure jusqu'à la dernière.
// Puis les chansons passent dans le désordre : tout le monde vote (même celui qui l'a mise, pour brouiller les pistes) : qui, et pour quel thème.
import { refuser, entier, melanger, presents, faire, meilleurs, lignesValides } from './commun.js';
import { propre } from './texte.js';

const AVANCE = 4000; // le temps que l'extrait se charge sur un réseau de bus
// Ceux qui devinent : 2 si personne et thème, 1 si un seul. Celui qui a mis la chanson : +1 si on l'a reconnu, -1 si personne ne trouve rien.
export const POINTS_SON = { qui: 1, theme: 1, trouve: 1, rate: -1 };

export const THEMES_SON = [
  'Une chanson à chanter à tue-tête dans le bus', 'La chanson de ton enfance', 'Une chanson pour un road trip', 'Une chanson qui rend triste',
  'Une chanson qui te fait danser direct', 'Une chanson un peu honteuse que tu adores', 'Une chanson pour un mariage', 'Une chanson d’été',
  'Une chanson pour réviser', 'Une chanson pour se réveiller le matin', 'Une chanson en anglais que tu chantes faux', 'Le générique d’un dessin animé',
  'Une chanson de rupture', 'Une chanson de film', 'Une chanson que tes parents écoutent', 'Une chanson pour faire du sport',
  'Une chanson pour s’endormir', 'Une chanson de fin de soirée', 'Une chanson d’amour', 'Une chanson pour un jour de pluie',
  'Une chanson qui rend nostalgique', 'Une chanson qui passe trop à la radio', 'Une chanson parfaite pour un karaoké', 'Une chanson pour un trajet de nuit',
  'Une chanson pour faire le ménage', 'Une chanson que personne ne connaît', 'Une chanson pour le dernier jour des vacances', 'Une chanson qui donne la pêche',
  'Une chanson d’il y a plus de 20 ans', 'La chanson idéale pour le chauffeur du bus', 'Une chanson qui te ressemble', 'Une chanson pour un premier rendez-vous',
  'Une chanson pour danser un slow', 'Une chanson pour un anniversaire', 'Une chanson pour un repas de famille', 'Une chanson pour gagner un match',
  'Une chanson qui reste dans la tête', 'Une chanson d’un artiste qui chante en français', 'Une chanson pour un jour de neige', 'Une chanson pour un trajet en retard',
];

export const son = {
  id: 'son',
  famille: 'Ambiance',
  nom: 'Qui a mis ce son ?',
  resume: 'Deux thèmes, des chansons choisies en secret. Écoutez-les et devinez qui l’a choisie, et pour quel thème. Il faut du réseau.',
  min: 3,
  max: 12,
  equipes: false,
  reseau: true,
  ajouts: { bouton: 'Ajouter', label: 'Ton thème', exemple: 'Une chanson pour un trajet de nuit', quoi: 'thème' },
  regles: [
    '## Le principe',
    'À chaque manche, il y a deux thèmes, par exemple « La chanson de ton enfance » et « Une chanson pour un road trip ». Tout le monde voit les deux.',
    'En secret, le jeu tire au hasard : certains ont les deux thèmes (une chanson pour chacun), les autres un seul. Personne ne sait combien de chansons les autres ont mis : impossible de deviner la dernière par élimination !',
    'Cherche une chanson qui va avec ton thème… et avec toi : tu veux que les autres te reconnaissent. Pas deux fois la même chanson.',
    '## L’écoute',
    'Les chansons passent une par une, dans le désordre. Pendant l’extrait, tout le monde vote : qui l’a choisie, et pour quel thème ? Si c’est ta chanson, vote quand même pour quelqu’un d’autre, pour brouiller les pistes.',
    '## Les points',
    'La bonne personne et le bon thème : 2 points. Un seul des deux : 1 point.',
    'Celui qui a mis la chanson gagne 1 point si au moins une personne l’a reconnu. Mais si personne ne trouve ni la personne ni le thème, il perd 1 point.',
    'Sur un seul téléphone : on se passe le téléphone pour choisir ses chansons en secret. À la fin de chaque extrait, comptez « 3, 2, 1 » : chacun pointe du doigt la personne, et montre 1 ou 2 doigts pour le thème. Puis on révèle, et on touche ceux qui ont trouvé.',
    'Après la dernière manche, le plus de points gagne.',
    'Une enceinte ou un écouteur partagé, c’est mieux pour les autres passagers.',
  ],

  reglages(r = {}) {
    return { manches: entier(r.manches, 1, 5, 2), duree: entier(r.duree, 15, 30, 30), tous: r.tous === true, perso: lignesValides(r.perso, 90) };
  },

  creer(joueurs, reglages, ctx) {
    const s = this.reglages(reglages);
    if (joueurs.length < 3) refuser('Il faut au moins 3 joueurs.');
    const themes = [...melanger(s.perso, ctx.rand), ...melanger(THEMES_SON.filter((t) => !s.perso.includes(t)), ctx.rand)];
    const etat = {
      jeu: 'son', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id),
      paquet: themes, manche: 0, total: s.manches, points: {}, historique: [], phase: 'choix', fin: null,
    };
    mancheSon(etat, ctx);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    faire({
      choisir() {
        if (etat.phase !== 'choix') refuser('Le choix des chansons est fini.');
        const mes = etat.secret[pid];
        if (!mes) refuser('Tu as rejoint en route : tu choisiras à la prochaine manche.');
        const t = mes.length === 1 ? mes[0] : Number(a.theme);
        if (!mes.includes(t)) refuser('Choisis pour quel thème.');
        const id = String(a.piste?.id ?? ''), titre = propre(a.piste?.titre, 120), artiste = propre(a.piste?.artiste, 120);
        if (!/^\d{1,20}$/.test(id) || !titre) refuser('Choisis une chanson dans la liste.');
        const mien = (etat.choix[pid] ??= {});
        if (Object.entries(mien).some(([k, c]) => Number(k) !== t && c.id === id)) refuser('Tu as déjà mis cette chanson pour l’autre thème : choisis-en une autre.');
        mien[t] = { id, titre, artiste };
        verifierChoix(etat, ctx);
      },
      ecouter() {
        if (etat.phase !== 'pret') return;
        if (!etat.local && !ctx.hote) refuser('C’est l’hôte qui lance la musique.');
        Object.assign(etat, { phase: 'ecoute', fin: etat.local ? null : ctx.maintenant + AVANCE + etat.reglages.duree * 1000 });
      },
      attribuer() { // un seul téléphone : qui a trouvé la personne, qui a trouvé le thème (plusieurs possibles, re-toucher annule)
        if (etat.phase !== 'resultat' || !etat.local || !['qui', 'theme'].includes(a.cle)) return;
        const c = etat.file[etat.numero];
        if (!etat.ordre.includes(a.qui) || a.qui === c.par) return;
        const l = etat.trouves[a.cle], deja = l.includes(a.qui), n = POINTS_SON[a.cle] * (deja ? -1 : 1);
        etat.trouves[a.cle] = deja ? l.filter((p) => p !== a.qui) : [...l, a.qui];
        etat.points[a.qui] = (etat.points[a.qui] ?? 0) + n; etat.gains[a.qui] = (etat.gains[a.qui] ?? 0) + n;
        auteur(etat, etat.trouves.qui.length > 0, etat.trouves.theme.length > 0, true);
      },
      voter() {
        if (etat.phase !== 'ecoute') refuser(etat.phase === 'pret' ? 'Attends que la chanson démarre.' : 'Le vote est fini.');
        if (!etat.ordre.includes(pid)) refuser('Tu regardes cette partie.'); // celui qui a mis la chanson vote aussi : il brouille les pistes
        const mien = { ...(etat.votes[pid] ?? {}) };
        if (a.qui !== undefined) { if (a.qui === pid || !etat.file.some((f) => f.par === a.qui)) refuser('Choisis quelqu’un qui a mis une chanson.'); mien.qui = a.qui; }
        if (a.theme !== undefined) mien.theme = entier(a.theme, 0, 1, 0);
        etat.votes[pid] = mien;
        verifierVotes(etat, ctx);
      },
      reveler() { if (etat.phase === 'ecoute') { if (!etat.local && !ctx.hote) refuser('Seul l’hôte peut révéler.'); reveler(etat); } },
      suivant() { if (etat.phase === 'resultat' && a.numero === etat.numero + 1) apres(etat, ctx); }, // numéro affiché, à partir de 1
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'choix') { if (!Object.keys(etat.choix).length) refuser('Personne n’a encore choisi de chanson.'); lancerEcoute(etat, ctx); }
        else if (etat.phase === 'pret' || etat.phase === 'ecoute') reveler(etat);
        else if (etat.phase === 'resultat') apres(etat, ctx);
      },
    }, a);
  },

  passage: (etat) => (etat.phase === 'resultat' ? { type: 'suivant', numero: etat.numero + 1 } : null),

  tic(etat, ctx) {
    if (etat.local) return false;
    const avant = etat.phase + etat.numero;
    if (etat.phase === 'ecoute' && ctx.maintenant >= etat.fin) reveler(etat);
    else if (etat.phase === 'choix') verifierChoix(etat, ctx);
    else if (etat.phase === 'ecoute') verifierVotes(etat, ctx);
    return etat.phase + etat.numero !== avant;
  },

  arriver(etat, j) { if (!etat.joueurs.some((x) => x.id === j.id)) etat.joueurs.push({ id: j.id, nom: j.nom }); if (!etat.ordre.includes(j.id)) etat.ordre.push(j.id); },
  partir(etat, pid, ctx) {
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    if (etat.ordre.length < 2) { etat.phase = 'fin'; return; }
    if (etat.phase === 'choix') verifierChoix(etat, ctx); else if (etat.phase === 'ecoute') verifierVotes(etat, ctx);
  },

  vainqueurs: (etat) => (etat.phase === 'fin' ? meilleurs(etat.ordre, etat.points) : []),

  vue(etat, pid) {
    const { phase, fin, joueurs, ordre, manche, total, points, themes } = etat;
    const v = { jeu: 'son', phase, fin, local: etat.local, moi: pid, joueurs, ordre, manche, total, points, themes, tous: etat.reglages.tous, duree: etat.reglages.duree };
    if (phase === 'choix') Object.assign(v, { mesThemes: etat.secret[pid] ?? null, mesChoix: etat.choix[pid] ?? {}, ontChoisi: etat.ordre.filter((p) => fini(etat, p)) });
    if (['pret', 'ecoute', 'resultat'].includes(phase)) {
      const c = etat.file[etat.numero];
      Object.assign(v, { numero: etat.numero + 1, nbChansons: etat.file.length, piste: { id: c.id, titre: c.titre, artiste: c.artiste }, maChanson: c.par === pid,
        candidats: [...new Set(etat.file.map((f) => f.par))].filter((p) => p !== pid), monVote: etat.votes[pid] ?? null, ontVote: Object.keys(etat.votes).filter((p) => etat.votes[p].qui !== undefined && etat.votes[p].theme !== undefined) });
      if (phase === 'resultat') Object.assign(v, { par: c.par, theme: c.theme, votes: etat.votes, gains: etat.gains, trouves: etat.trouves });
    }
    if (phase === 'fin') v.historique = etat.historique;
    return v;
  },
};

function mancheSon(etat, ctx) {
  etat.manche++;
  if (etat.paquet.length < 2) etat.paquet.push(...melanger(THEMES_SON, ctx.rand));
  const themes = etat.paquet.splice(0, 2), secret = {}, r = ctx.rand ?? Math.random, ordre = melanger(etat.ordre, r), n = ordre.length;
  // au hasard : au moins un joueur a les deux thèmes, au moins un n'en a qu'un ; les autres se répartissent les deux thèmes
  const doubles = n < 2 ? n : 1 + Math.floor(r() * (n - 1));
  let k = Math.floor(r() * 2);
  ordre.forEach((p, i) => { secret[p] = i < doubles ? [0, 1] : [k++ % 2]; });
  Object.assign(etat, { themes, secret, choix: {}, file: [], numero: 0, votes: {}, gains: {}, phase: 'choix', fin: null });
}

/** A-t-il choisi une chanson pour chacun de ses thèmes ? */
const fini = (etat, p) => !!etat.secret[p] && etat.secret[p].every((t) => etat.choix[p]?.[t]);

function verifierChoix(etat, ctx) {
  const doivent = etat.ordre.filter((p) => etat.secret[p]), la = presents(doivent, ctx);
  if (la.length && la.every((p) => fini(etat, p))) lancerEcoute(etat, ctx);
}

function lancerEcoute(etat, ctx) {
  etat.file = melanger(Object.entries(etat.choix).filter(([p]) => etat.ordre.includes(p))
    .flatMap(([par, c]) => (etat.secret[par] ?? []).filter((t) => c[t]).map((t) => ({ ...c[t], par, theme: t }))), ctx.rand);
  if (!etat.file.length) { apres(etat, ctx); return; }
  Object.assign(etat, { numero: 0, votes: {}, gains: {}, trouves: { qui: [], theme: [] }, phase: 'pret', fin: null });
}

function verifierVotes(etat, ctx) {
  const la = presents(etat.ordre, ctx); // tout le monde vote, même celui qui a mis la chanson
  if (la.length && la.every((p) => etat.votes[p]?.qui !== undefined && etat.votes[p]?.theme !== undefined)) reveler(etat);
}

function reveler(etat) {
  const c = etat.file[etat.numero], gains = {};
  const ajouter = (p, n) => { gains[p] = (gains[p] ?? 0) + n; etat.points[p] = (etat.points[p] ?? 0) + n; };
  let qui = false, theme = false;
  for (const [p, v] of Object.entries(etat.votes)) { // sur un seul téléphone, pas de votes : on touche ensuite ceux qui ont trouvé
    if (!etat.ordre.includes(p) || p === c.par) continue; // son propre vote ne rapporte rien : il sert à brouiller les pistes
    if (v.qui === c.par) { ajouter(p, POINTS_SON.qui); qui = true; }
    if (v.theme === c.theme) { ajouter(p, POINTS_SON.theme); theme = true; }
  }
  etat.historique.push({ titre: c.titre, artiste: c.artiste, par: c.par, theme: etat.themes[c.theme] });
  const votants = Object.keys(etat.votes).filter((p) => p !== c.par && etat.ordre.includes(p)).length;
  Object.assign(etat, { gains, bonus: 0, phase: 'resultat', fin: null });
  auteur(etat, qui, theme, etat.local || votants > 0); // si personne n'a voté à temps (en ligne), il ne perd rien
}

/** Les points de celui qui a mis la chanson : +1 si quelqu'un l'a reconnu, -1 si personne n'a trouvé ni lui ni le thème.
 *  Sur un seul téléphone, on recalcule à chaque fois qu'on touche quelqu'un. */
function auteur(etat, qui, theme, peutPerdre) {
  const c = etat.file[etat.numero];
  if (!etat.ordre.includes(c.par)) return;
  const n = qui ? POINTS_SON.trouve : !theme && peutPerdre ? POINTS_SON.rate : 0, d = n - (etat.bonus ?? 0);
  etat.points[c.par] = (etat.points[c.par] ?? 0) + d; etat.gains[c.par] = n; etat.bonus = n;
}

function apres(etat, ctx) {
  if (etat.numero + 1 < etat.file.length) { Object.assign(etat, { numero: etat.numero + 1, votes: {}, gains: {}, trouves: { qui: [], theme: [] }, phase: 'pret', fin: null }); return; }
  if (etat.manche >= etat.total) { Object.assign(etat, { phase: 'fin', fin: null }); return; }
  mancheSon(etat, ctx);
}
