// Le passager sans billet : tout le monde connaît la destination, sauf un.
import { ideesChoisies, ideesValides } from './contenus.js';
import { refuser, entier, melanger, lignesValides, nouveautes, presents, depouiller, faire, meilleurs } from './commun.js';

const CHANCE = 45_000;

export const billet = {
  id: 'billet',
  famille: 'Bluff',
  vainqueurs: (etat) => meilleurs(etat.ordre, etat.points),
  nom: 'Le passager sans billet',
  resume: 'Tout le monde sait où va le bus, sauf un. Posez-vous des questions pour le démasquer.',
  min: 3,
  max: 12,
  equipes: false,
  ajouts: { bouton: 'Ajouter', label: 'Ta destination', exemple: 'La maison de Léa', quoi: 'destination' },
  regles: [
    'Chacun découvre la destination du bus en secret. Un seul joueur n’a pas de billet : il ne sait pas où on va.',
    'À tour de rôle, on pose une question à quelqu’un, par exemple « Tu t’habilles comment là-bas ? ». Celui qui répond pose la question suivante.',
    'Sois assez précis pour prouver que tu sais, mais pas trop : le passager sans billet écoute et cherche la destination.',
    'À tout moment, il peut se dévoiler et dire où va le bus. S’il a juste, il gagne.',
    'À la fin du temps, ou quand vous êtes prêts, tout le monde vote. S’il est démasqué, il a encore une chance de deviner la destination.',
    'Le passager sans billet marque 2 points s’il gagne. Sinon, tous les autres marquent 1 point.',
  ],

  reglages(r = {}) {
    return { duree: entier(r.duree, 120, 900, 360), manches: entier(r.manches, 1, 10, 3), perso: lignesValides(r.perso, 40), ...ideesValides('billet', r) };
  },

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 3) refuser('Il faut au moins 3 joueurs.');
    const s = this.reglages(reglages), lieux = [...new Set([...s.perso, ...ideesChoisies('billet', s)])];
    if (lieux.length < 8) refuser('Garde au moins 8 destinations cochées, sinon c’est trop facile à deviner.');
    const etat = {
      jeu: 'billet', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id),
      deck: nouveautes(lieux, ctx.vus, ctx.rand), vus: [], manche: 0, points: {}, historique: [],
    };
    nouvelleManche(etat, ctx);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    const joue = etat.ordre.includes(pid);
    faire({
      vu() {
        if (etat.phase !== 'cartes' || !joue || etat.ontVu.includes(pid)) return;
        etat.ontVu.push(pid);
        verifierCartes(etat, ctx);
      },
      deviner() {
        const dernier = etat.phase === 'chance';
        if (etat.phase !== 'discussion' && !dernier) refuser('Ce n’est plus le moment.');
        if (pid !== etat.intrus && !etat.local) refuser('Tu as un billet, tu connais déjà la destination.');
        if (!etat.liste.includes(a.lieu)) refuser('Choisis une destination de la liste.');
        conclure(etat, a.lieu === etat.lieu ? 'devine' : 'rate', { propose: a.lieu, demasque: dernier });
      },
      voter() { // en discussion : demander à passer au vote ; pendant le vote : désigner quelqu'un
        if (!joue) refuser('Tu regardes cette manche.');
        if (etat.phase === 'discussion') {
          if (!etat.pretsAuVote.includes(pid)) etat.pretsAuVote.push(pid);
          if (etat.local || ctx.hote || etat.pretsAuVote.length > etat.ordre.length / 2) ouvrirVote(etat);
          return;
        }
        if (etat.phase !== 'vote') refuser('Le vote est fermé.');
        if (!etat.ordre.includes(a.pour) || a.pour === pid) refuser('Choisis quelqu’un d’autre que toi.');
        etat.votes[pid] = a.pour;
        verifierVotes(etat, ctx);
      },
      designer() {
        if (etat.phase !== 'vote' || !etat.local) refuser('Le vote est fermé.');
        designer(etat, etat.ordre.includes(a.pour) ? a.pour : null, ctx);
      },
      suivant() { if (etat.phase === 'resultat' && a.manche === etat.manche) nouvelleManche(etat, ctx); },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'cartes') { etat.ontVu = [...etat.ordre]; verifierCartes(etat, ctx); } else if (etat.phase === 'resultat') nouvelleManche(etat, ctx); else echeance(etat, ctx);
      },
    }, a);
  },

  passage: (etat) => (etat.phase === 'resultat' ? { type: 'suivant', manche: etat.manche } : null),

  tic(etat, ctx) {
    const avant = etat.phase;
    if (etat.fin && ctx.maintenant >= etat.fin) echeance(etat, ctx);
    else if (etat.phase === 'cartes' && !etat.local) verifierCartes(etat, ctx);
    else if (etat.phase === 'vote' && !etat.local) verifierVotes(etat, ctx);
    return etat.phase !== avant;
  },

  arriver(etat, j) { // jouera à la manche suivante
    etat.joueurs.push({ id: j.id, nom: j.nom });
    etat.attente = [...(etat.attente ?? []), j.id];
  },

  partir(etat, pid, ctx) {
    etat.attente = (etat.attente ?? []).filter((p) => p !== pid);
    if (!etat.ordre.includes(pid) || etat.phase === 'fin') return;
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    delete etat.votes[pid];
    for (const p of Object.keys(etat.votes)) if (etat.votes[p] === pid) delete etat.votes[p];
    if (etat.ordre.length + etat.attente.length < 3) Object.assign(etat, { phase: 'fin', fin: null, motif: 'Il ne reste plus assez de joueurs.' });
    else if (pid === etat.intrus && etat.phase !== 'resultat') { etat.manche--; nouvelleManche(etat, ctx); }
  },

  vue(etat, pid) {
    const { phase, fin, local, joueurs, ordre, manche, points, motif, liste, premier, historique } = etat;
    const joue = ordre.includes(pid), montre = phase === 'resultat' || phase === 'fin';
    const v = {
      jeu: 'billet', phase, fin, local, moi: pid, joueurs, ordre, manche, total: etat.reglages.manches, points, motif, liste, premier, historique,
      role: joue ? 'joueur' : 'spectateur', ontVu: etat.ontVu, pretsAuVote: etat.pretsAuVote, ontVote: Object.keys(etat.votes), monVote: etat.votes[pid] ?? null,
    };
    if (joue) v.carte = pid === etat.intrus ? { intrus: true } : { intrus: false, lieu: etat.lieu };
    if (montre || phase === 'chance') v.intrus = etat.intrus;
    if (montre) Object.assign(v, { lieu: etat.lieu, resultat: etat.resultat });
    return v;
  },
};

function nouvelleManche(etat, ctx) {
  etat.ordre.push(...(etat.attente ?? []));
  etat.attente = [];
  Object.assign(etat, { fin: null, ontVu: [], pretsAuVote: [], votes: {}, resultat: null });
  if (etat.manche >= etat.reglages.manches) { etat.phase = 'fin'; return; }
  etat.manche++;
  if (!etat.deck.length) etat.deck = melanger(etat.vus, ctx.rand);
  etat.lieu = etat.deck.shift();
  etat.vus.push(etat.lieu);
  // La liste affichée : la bonne destination, les vôtres, et d'autres au hasard.
  const autres = melanger([...new Set([...etat.reglages.perso, ...ideesChoisies('billet', etat.reglages)])].filter((l) => l !== etat.lieu), ctx.rand).slice(0, 23);
  etat.liste = [etat.lieu, ...autres].sort((a, b) => a.localeCompare(b, 'fr'));
  const r = ctx.rand ?? Math.random;
  etat.intrus = etat.ordre[Math.floor(r() * etat.ordre.length)];
  etat.premier = etat.ordre[Math.floor(r() * etat.ordre.length)];
  etat.phase = 'cartes';
}

function verifierCartes(etat, ctx) {
  const attendus = presents(etat.ordre, ctx);
  if (!attendus.length || !attendus.every((p) => etat.ontVu.includes(p))) return;
  etat.phase = 'discussion';
  etat.fin = ctx.maintenant + etat.reglages.duree * 1000;
}

function ouvrirVote(etat) { etat.phase = 'vote'; etat.fin = null; etat.votes = {}; }

function verifierVotes(etat, ctx) {
  const attendus = presents(etat.ordre, ctx);
  if (!attendus.length || !attendus.every((p) => etat.votes[p])) return;
  const { elus } = depouiller(etat.votes);
  designer(etat, elus.length === 1 ? elus[0] : null, ctx);
}

function designer(etat, p, ctx) {
  if (p !== etat.intrus) return conclure(etat, 'echappe', { accuse: p });
  etat.phase = 'chance';
  etat.fin = etat.local ? null : ctx.maintenant + CHANCE;
}

function echeance(etat, ctx) {
  etat.fin = null;
  if (etat.phase === 'discussion') ouvrirVote(etat);
  else if (etat.phase === 'chance') conclure(etat, 'rate', { propose: null, demasque: true });
  else if (etat.phase === 'vote') {
    const { elus } = depouiller(etat.votes);
    designer(etat, elus.length === 1 ? elus[0] : null, ctx);
  }
}

function conclure(etat, type, details) {
  const intrusGagne = type !== 'rate';
  for (const p of etat.ordre) {
    const gain = p === etat.intrus ? (intrusGagne ? 2 : 0) : intrusGagne ? 0 : 1;
    if (gain) etat.points[p] = (etat.points[p] ?? 0) + gain;
  }
  etat.resultat = { type, intrusGagne, ...details };
  etat.historique.push({ lieu: etat.lieu, intrus: etat.intrus, intrusGagne });
  etat.phase = 'resultat';
  etat.fin = null;
}
