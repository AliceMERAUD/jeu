// Qui a mis ce son ? Chaque manche, deux thèmes. Chacun reçoit l'un des deux en secret et choisit une chanson.
// Puis les chansons passent dans le désordre : tout le monde devine qui l'a choisie, et pour quel thème.
import { refuser, entier, melanger, presents, faire, meilleurs, lignesValides } from './commun.js';
import { propre } from './texte.js';

const AVANCE = 4000; // le temps que l'extrait se charge sur un réseau de bus
export const POINTS_SON = { qui: 1, theme: 1, trouve: 2 };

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
  resume: 'Deux thèmes, une chanson chacun en secret. Écoutez-les et devinez qui l’a choisie, et pour quel thème. Il faut du réseau.',
  min: 3,
  max: 12,
  equipes: false,
  enLigne: true, // chacun choisit sa chanson en secret
  reseau: true,
  ajouts: { bouton: 'Ajouter', label: 'Ton thème', exemple: 'Une chanson pour un trajet de nuit', quoi: 'thème' },
  regles: [
    '## Le principe',
    'À chaque manche, il y a deux thèmes, par exemple « La chanson de ton enfance » et « Une chanson pour un road trip ». Tout le monde voit les deux.',
    'Chacun reçoit l’un des deux en secret, et cherche une chanson qui va avec. Choisis-la bien : tu veux que les autres te reconnaissent !',
    '## L’écoute',
    'Les chansons passent une par une, dans le désordre. Pendant l’extrait, vote : qui l’a choisie, et pour quel thème ? Tu ne votes pas pour ta propre chanson.',
    '## Les points',
    '1 point si tu trouves la bonne personne, et 1 point de plus si tu trouves le bon thème.',
    'Celui qui a choisi la chanson gagne 2 points si au moins une personne l’a reconnu.',
    'Après la dernière manche, le plus de points gagne.',
    'Une enceinte ou un écouteur partagé, c’est mieux pour les autres passagers.',
  ],

  reglages(r = {}) {
    return { manches: entier(r.manches, 1, 5, 2), duree: entier(r.duree, 15, 30, 30), tous: r.tous === true, perso: lignesValides(r.perso, 90) };
  },

  creer(joueurs, reglages, ctx) {
    const s = this.reglages(reglages);
    const themes = [...melanger(s.perso, ctx.rand), ...melanger(THEMES_SON.filter((t) => !s.perso.includes(t)), ctx.rand)];
    const etat = {
      jeu: 'son', reglages: s, local: false, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id),
      paquet: themes, manche: 0, total: s.manches, points: {}, historique: [], phase: 'choix', fin: null,
    };
    mancheSon(etat, ctx);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    faire({
      choisir() {
        if (etat.phase !== 'choix') refuser('Le choix des chansons est fini.');
        if (etat.secret[pid] === undefined) refuser('Tu as rejoint en route : tu choisiras à la prochaine manche.');
        const id = String(a.piste?.id ?? ''), titre = propre(a.piste?.titre, 120), artiste = propre(a.piste?.artiste, 120);
        if (!/^\d{1,20}$/.test(id) || !titre) refuser('Choisis une chanson dans la liste.');
        etat.choix[pid] = { id, titre, artiste };
        verifierChoix(etat, ctx);
      },
      ecouter() {
        if (etat.phase !== 'pret') return;
        if (!ctx.hote) refuser('C’est l’hôte qui lance la musique.');
        Object.assign(etat, { phase: 'ecoute', fin: ctx.maintenant + AVANCE + etat.reglages.duree * 1000 });
      },
      voter() {
        if (etat.phase !== 'ecoute') refuser(etat.phase === 'pret' ? 'Attends que la chanson démarre.' : 'Le vote est fini.');
        const c = etat.file[etat.numero];
        if (pid === c.par) refuser('C’est ta chanson : fais comme si de rien n’était.');
        if (!etat.ordre.includes(pid)) refuser('Tu regardes cette partie.');
        const mien = { ...(etat.votes[pid] ?? {}) };
        if (a.qui !== undefined) { if (a.qui === pid || !etat.file.some((f) => f.par === a.qui)) refuser('Choisis quelqu’un qui a mis une chanson.'); mien.qui = a.qui; }
        if (a.theme !== undefined) mien.theme = entier(a.theme, 0, 1, 0);
        etat.votes[pid] = mien;
        verifierVotes(etat, ctx);
      },
      reveler() { if (etat.phase === 'ecoute') { if (!ctx.hote) refuser('Seul l’hôte peut révéler.'); reveler(etat); } },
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
    const v = { jeu: 'son', phase, fin, moi: pid, joueurs, ordre, manche, total, points, themes, tous: etat.reglages.tous, duree: etat.reglages.duree };
    if (phase === 'choix') Object.assign(v, { monTheme: etat.secret[pid] ?? null, monChoix: etat.choix[pid] ?? null, ontChoisi: Object.keys(etat.choix).filter((p) => etat.secret[p] !== undefined) });
    if (['pret', 'ecoute', 'resultat'].includes(phase)) {
      const c = etat.file[etat.numero];
      Object.assign(v, { numero: etat.numero + 1, nbChansons: etat.file.length, piste: { id: c.id, titre: c.titre, artiste: c.artiste }, maChanson: c.par === pid,
        candidats: etat.file.map((f) => f.par).filter((p) => p !== pid), monVote: etat.votes[pid] ?? null, ontVote: Object.keys(etat.votes).filter((p) => etat.votes[p].qui !== undefined && etat.votes[p].theme !== undefined) });
      if (phase === 'resultat') Object.assign(v, { par: c.par, theme: c.theme, votes: etat.votes, gains: etat.gains });
    }
    if (phase === 'fin') v.historique = etat.historique;
    return v;
  },
};

function mancheSon(etat, ctx) {
  etat.manche++;
  if (etat.paquet.length < 2) etat.paquet.push(...melanger(THEMES_SON, ctx.rand));
  const themes = etat.paquet.splice(0, 2), secret = {};
  melanger(etat.ordre, ctx.rand).forEach((p, i) => { secret[p] = i % 2; });
  Object.assign(etat, { themes, secret, choix: {}, file: [], numero: 0, votes: {}, gains: {}, phase: 'choix', fin: null });
}

function verifierChoix(etat, ctx) {
  const doivent = etat.ordre.filter((p) => etat.secret[p] !== undefined), la = presents(doivent, ctx);
  if (la.length && la.every((p) => etat.choix[p])) lancerEcoute(etat, ctx);
}

function lancerEcoute(etat, ctx) {
  etat.file = melanger(Object.entries(etat.choix).filter(([p]) => etat.ordre.includes(p)).map(([par, c]) => ({ ...c, par, theme: etat.secret[par] })), ctx.rand);
  if (!etat.file.length) { apres(etat, ctx); return; }
  Object.assign(etat, { numero: 0, votes: {}, gains: {}, phase: 'pret', fin: null });
}

function verifierVotes(etat, ctx) {
  const c = etat.file[etat.numero], la = presents(etat.ordre.filter((p) => p !== c.par), ctx);
  if (la.length && la.every((p) => etat.votes[p]?.qui !== undefined && etat.votes[p]?.theme !== undefined)) reveler(etat);
}

function reveler(etat) {
  const c = etat.file[etat.numero], gains = {};
  const ajouter = (p, n) => { gains[p] = (gains[p] ?? 0) + n; etat.points[p] = (etat.points[p] ?? 0) + n; };
  let trouve = false;
  for (const [p, v] of Object.entries(etat.votes)) {
    if (!etat.ordre.includes(p) || p === c.par) continue;
    if (v.qui === c.par) { ajouter(p, POINTS_SON.qui); trouve = true; }
    if (v.theme === c.theme) ajouter(p, POINTS_SON.theme);
  }
  if (trouve && etat.ordre.includes(c.par)) ajouter(c.par, POINTS_SON.trouve);
  etat.historique.push({ titre: c.titre, artiste: c.artiste, par: c.par, theme: etat.themes[c.theme] });
  Object.assign(etat, { gains, phase: 'resultat', fin: null });
}

function apres(etat, ctx) {
  if (etat.numero + 1 < etat.file.length) { Object.assign(etat, { numero: etat.numero + 1, votes: {}, gains: {}, phase: 'pret', fin: null }); return; }
  if (etat.manche >= etat.total) { Object.assign(etat, { phase: 'fin', fin: null }); return; }
  mancheSon(etat, ctx);
}
