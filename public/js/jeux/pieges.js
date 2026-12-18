// Mots piégés : deux équipes. Le meneur fait deviner un mot, l'équipe d'en face a posé des mots pièges.
import { refuser, paquet, entier, themesValides, persoValides } from './commun.js';
import { chercher, comparer, estConnu, estTrouve, estVide, propre, tropProche } from './texte.js';
import { creerDuo, agirDuo, partirDuo, vueDuo, reglesDuo, resumeDuo } from './duo.js';

const DUREE_VOTE = 25_000;

export const pieges = {
  id: 'pieges',
  famille: 'Mots',
  vainqueurs(etat) { if (etat.mode === 'duo') return []; const [a, b] = etat.equipes; return a.score === b.score ? [] : (a.score > b.score ? a : b).joueurs; },
  nom: 'Sens interdit',
  resume: 'Deux équipes. Fais deviner ton mot sans dire les mots interdits posés sur ta route par l’équipe d’en face.',
  min: 4,
  max: 16,
  equipes: true,
  duo: { resume: resumeDuo, regles: reglesDuo, demo: 'piegesDuo' }, // à 2 : la version coopérative (duo.js)
  regles: [
    'À chaque manche, le meneur d’une équipe reçoit un mot à faire deviner.',
    'L’équipe d’en face voit ce mot. Elle discute, propose des mots pièges et vote : les plus votés deviennent les pièges.',
    'Le chrono démarre. Le meneur donne tous les indices qu’il veut, son équipe fait autant de propositions qu’elle veut.',
    'Si le meneur dit un mot piège, même mal écrit, la manche s’arrête et l’équipe d’en face marque 1 point.',
    'Si son équipe trouve le mot à temps, elle marque 1 point. Si le temps est écoulé, personne ne marque.',
    'Ensuite, c’est à l’autre équipe de jouer.',
    'À deux, Sens interdit se joue en équipe, avec une grille de 25 mots : ses règles s’affichent quand vous êtes deux.',
  ],

  reglages(r = {}) {
    return {
      tempsPieges: entier(r.tempsPieges, 30, 180, 120),
      tempsDevine: entier(r.tempsDevine, 30, 300, 120),
      nbPieges: entier(r.nbPieges, 3, 8, 5),
      manches: entier(r.manches, 1, 10, 3), // par équipe
      arbitre: r.arbitre !== false,
      oral: r.oral === true,
      themes: themesValides(r.themes),
      perso: persoValides(r.perso),
    };
  },

  /** joueurs : [{ id, nom, equipe: 0|1 }] */
  creer(joueurs, reglages, ctx) {
    const s = this.reglages(reglages);
    if (joueurs.length === 2) return creerDuo(joueurs, s, ctx);
    const equipes = [0, 1].map((e) => ({
      nom: ctx.nomsEquipes?.[e] || ['Côté fenêtre', 'Côté couloir'][e],
      joueurs: joueurs.filter((j) => j.equipe === e).map((j) => j.id),
      score: 0,
      prochain: 0,
    }));
    if (equipes.some((e) => e.joueurs.length < 2)) refuser('Il faut au moins 2 joueurs dans chaque équipe.');
    const etat = {
      jeu: 'pieges', reglages: s, local: !!ctx.local,
      joueurs: joueurs.map(({ id, nom }) => ({ id, nom })),
      equipes, tour: -1, total: s.manches * 2, active: 1,
      deck: paquet(s, ctx.vus, ctx.rand), vus: [], historique: [], seq: 1,
    };
    nouvelleManche(etat);
    return etat;
  },

  passage: (etat) => (etat.mode !== 'duo' && etat.phase === 'resultat' ? { type: 'suivant', tour: etat.tour } : null),

  agir(etat, pid, a, ctx) {
    if (etat.mode === 'duo') return agirDuo(etat, pid, a, ctx);
    const role = roleDe(etat, pid);
    const actions = {
      changer() {
        if (etat.phase !== 'pret' || role !== 'meneur') refuser('Seul le meneur peut changer de mot.');
        if (!etat.changements) refuser('Tu as déjà changé de mot 2 fois.');
        etat.changements--;
        piocher(etat);
      },
      pret() {
        if (etat.phase === 'pret' && role === 'meneur') etat.phase = etat.local ? 'passage' : lancerPieges(etat, ctx);
        else if (etat.phase === 'passage') etat.phase = lancerPieges(etat, ctx);
        else if (etat.phase === 'pieges-poses') lancerDevine(etat, ctx);
      },

      // — Choix des pièges —
      proposer() {
        exigerPiegeur(etat, role, 'pieges');
        const mot = propre(a.mot, 30);
        if (estVide(mot)) refuser('Choisis un vrai mot : « le », « de » ou « pour » ne comptent pas.');
        if (mot.split(/[\s'’-]+/).length > 4) refuser('Un piège, c’est un mot ou une expression courte.');
        if (tropProche(mot, etat.mot)) refuser('Trop proche du mot à deviner : le meneur n’a déjà pas le droit de le dire.');
        const deja = etat.props.find((p) => comparer(p.mot, mot) === 'exact');
        if (deja) {
          if (!deja.votes.includes(pid)) deja.votes.push(pid);
          return;
        }
        if (etat.props.length >= 30) refuser('30 propositions, c’est le maximum. Votez !');
        etat.props.push({ id: etat.seq++, mot, par: pid, votes: [pid], plus: 0 });
        etat.prets = [];
      },
      voter() {
        exigerPiegeur(etat, role, 'pieges');
        const p = etat.props.find((x) => x.id === a.id) ?? refuser('Ce mot a été retiré.');
        if (etat.local) p.plus = entier(p.plus + (a.n < 0 ? -1 : 1), -1, 15, 0);
        else p.votes = p.votes.includes(pid) ? p.votes.filter((v) => v !== pid) : [...p.votes, pid];
      },
      retirer() {
        exigerPiegeur(etat, role, 'pieges');
        const p = etat.props.find((x) => x.id === a.id);
        if (p && p.par !== pid && !etat.local) refuser('Seul son auteur peut retirer ce mot. Tu peux enlever ton vote.');
        etat.props = etat.props.filter((x) => x.id !== a.id);
      },
      discuter() {
        exigerPiegeur(etat, role, 'pieges');
        const texte = propre(a.texte, 200);
        if (texte) etat.chat = [...etat.chat, { id: etat.seq++, par: pid, texte }].slice(-100);
      },
      valider() {
        exigerPiegeur(etat, role, 'pieges');
        if (!retenus(etat).length) refuser('Pose au moins un piège.');
        if (etat.local) return poserPieges(etat, ctx);
        etat.prets = etat.prets.includes(pid) ? etat.prets.filter((p) => p !== pid) : [...etat.prets, pid];
        verifierPrets(etat, ctx);
      },

      // — Le mot à deviner —
      parler() {
        if (etat.phase !== 'devine') refuser('Le chrono ne tourne pas.');
        const texte = propre(a.texte, 160);
        if (!texte) return;
        if (role === 'meneur') return indice(etat, pid, texte, ctx);
        if (role !== 'devineur') refuser('Les piégeurs écoutent, ils ne parlent pas !');
        const juste = estTrouve(texte, etat.mot);
        etat.fil = [...etat.fil, { id: etat.seq++, par: pid, role, texte, juste }].slice(-250);
        if (juste) terminer(etat, { type: 'trouve', par: pid });
      },
      trouve() { // réponse donnée à voix haute
        if (etat.phase !== 'devine') return;
        if (!etat.local && !etat.reglages.oral) refuser('À l’écrit, la bonne réponse est détectée toute seule.');
        if (!etat.local && role !== 'meneur') refuser('Seul le meneur peut dire que c’est trouvé.');
        terminer(etat, { type: 'trouve' });
      },
      accuser() {
        exigerPiegeur(etat, role, 'devine');
        const piege = etat.pieges.find((p) => p.id === a.piege && !p.grille) ?? refuser('Ce piège n’est plus en jeu.');
        if (etat.local) return terminer(etat, { type: 'piege', piege: piege.mot });
        const msg = a.msg ? etat.fil.find((m) => m.id === a.msg && m.role === 'meneur') : null;
        if (!msg && !etat.reglages.oral) refuser('Touche d’abord le message du meneur.');
        if (msg) {
          const r = chercher(msg.texte, piege.mot);
          if (r && (r.niveau === 'exact' || (r.niveau === 'faute' && !estConnu(r.extrait)))) {
            return terminer(etat, { type: 'piege', piege: piege.mot, texte: msg.texte, par: pid });
          }
        }
        etat.accusation = { par: pid, piege: piege.id, mot: piege.mot, texte: msg?.texte ?? null, votes: { [pid]: true }, restant: etat.fin - ctx.maintenant };
        etat.phase = 'vote';
        etat.fin = ctx.maintenant + DUREE_VOTE;
      },
      juger() {
        if (etat.phase !== 'vote' || role === 'spectateur') return;
        etat.accusation.votes[pid] = a.oui === true;
        verifierVote(etat, ctx);
      },

      suivant() {
        if (etat.phase === 'resultat' && a.tour === etat.tour) nouvelleManche(etat);
      },
      forcer() { // l'hôte débloque une partie figée
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'pret') terminer(etat, { type: 'passe' });
        else if (etat.phase === 'resultat') nouvelleManche(etat);
        else echeance(etat, ctx);
      },
    };
    (Object.hasOwn(actions, a?.type) ? actions[a.type] : () => refuser('Action inconnue.'))();
  },

  /** À appeler régulièrement : renvoie vrai si un chrono est arrivé au bout. */
  tic(etat, ctx) {
    if (etat.mode === 'duo') return false;
    if (etat.fin && ctx.maintenant >= etat.fin) {
      echeance(etat, ctx);
      return true;
    }
    // Quelqu'un a perdu le réseau : on n'attend plus sa validation.
    const avant = etat.phase;
    if (etat.phase === 'pieges') verifierPrets(etat, ctx);
    else if (etat.phase === 'vote') verifierVote(etat, ctx);
    return etat.phase !== avant;
  },

  arriver(etat, joueur) {
    etat.joueurs.push({ id: joueur.id, nom: joueur.nom });
    if (etat.mode === 'duo') return undefined; // à deux, on regarde
    const [a, b] = etat.equipes;
    const e = joueur.equipe ?? (a.joueurs.length <= b.joueurs.length ? 0 : 1);
    etat.equipes[e].joueurs.push(joueur.id);
    return e;
  },

  partir(etat, pid, ctx) {
    if (etat.mode === 'duo') return partirDuo(etat, pid);
    const e = etat.equipes.find((x) => x.joueurs.includes(pid));
    if (!e || etat.phase === 'fin') return;
    const i = e.joueurs.indexOf(pid);
    e.joueurs.splice(i, 1);
    if (i < e.prochain) e.prochain--;
    if (e.joueurs.length < 2) {
      Object.assign(etat, { phase: 'fin', fin: null, motif: `Il ne reste plus assez de monde dans l’équipe « ${e.nom} ».` });
    } else if (pid === etat.meneur && etat.phase !== 'resultat') {
      etat.tour--; etat.active = 1 - etat.active; // on rejoue la manche avec un autre meneur
      nouvelleManche(etat);
    } else if (etat.phase === 'pieges') {
      etat.prets = etat.prets.filter((p) => p !== pid);
      verifierPrets(etat, ctx);
    }
  },

  /** Ce que le joueur a le droit de voir. Les secrets ne quittent jamais le serveur. */
  vue(etat, pid) {
    if (etat.mode === 'duo') return vueDuo(etat, pid);
    const role = roleDe(etat, pid);
    const piegeur = role === 'piegeur';
    const fini = etat.phase === 'resultat' || etat.phase === 'fin';
    const v = {
      jeu: 'pieges', phase: etat.phase, fin: etat.fin, tour: etat.tour, total: etat.total, active: etat.active,
      equipes: etat.equipes.map(({ nom, joueurs, score }) => ({ nom, joueurs, score })),
      joueurs: etat.joueurs, meneur: etat.meneur, role, moi: pid, local: etat.local,
      reglages: { ...etat.reglages, perso: undefined, themes: undefined },
      historique: etat.historique, motif: etat.motif,
      fil: (etat.fil ?? []).map(({ suspects, ...m }) => (piegeur ? { ...m, suspects } : m)),
      grilles: etat.pieges.filter((p) => p.grille).map((p) => p.mot),
    };
    if (role === 'meneur' || fini || (piegeur && etat.phase !== 'pret')) v.mot = etat.mot;
    if (role === 'meneur') v.changements = etat.changements;
    if (piegeur && etat.phase === 'pieges') {
      Object.assign(v, { props: etat.props.map((p) => ({ ...p, total: voix(p) })), retenus: retenus(etat).map((p) => p.id), chat: etat.chat, prets: etat.prets });
    }
    if (piegeur || fini) v.pieges = etat.pieges;
    if (etat.phase === 'vote') {
      const { par, mot, texte, votes } = etat.accusation;
      v.accusation = { par, mot, texte, votes, monVote: votes[pid] };
    }
    if (fini) v.resultat = etat.resultat;
    return v;
  },
};

// ————— Rouages —————

function roleDe(etat, pid) {
  if (pid === etat.meneur) return 'meneur';
  if (etat.equipes[etat.active].joueurs.includes(pid)) return 'devineur';
  return etat.equipes[1 - etat.active].joueurs.includes(pid) ? 'piegeur' : 'spectateur';
}

function exigerPiegeur(etat, role, phase) {
  if (etat.phase !== phase) refuser('Trop tard, la partie a avancé.');
  if (role !== 'piegeur') refuser('Réservé à l’équipe des piégeurs.');
}

const tousLesActifs = (etat) => etat.equipes.flatMap((e) => e.joueurs);
const enLigne = (etat, ctx, liste = tousLesActifs(etat)) => (ctx.enLigne ? liste.filter((p) => ctx.enLigne.has(p)) : liste);

function piocher(etat) {
  if (!etat.deck.length) { etat.deck = etat.vus; etat.vus = []; }
  etat.mot = etat.deck.shift();
  etat.vus.push(etat.mot);
}

function nouvelleManche(etat) {
  if (etat.tour + 1 >= etat.total) {
    etat.phase = 'fin'; etat.fin = null;
    return;
  }
  etat.tour++;
  etat.active = 1 - etat.active;
  const e = etat.equipes[etat.active];
  etat.meneur = e.joueurs[e.prochain % e.joueurs.length];
  e.prochain = (e.prochain + 1) % e.joueurs.length;
  Object.assign(etat, { phase: 'pret', fin: null, changements: 2, props: [], chat: [], prets: [], pieges: [], fil: [], accusation: null, resultat: null });
  piocher(etat);
}

function lancerPieges(etat, ctx) {
  etat.fin = ctx.maintenant + etat.reglages.tempsPieges * 1000;
  return 'pieges';
}

const voix = (p) => p.votes.length + p.plus;
const retenus = (etat) => etat.props.filter((p) => voix(p) > 0)
  .sort((a, b) => voix(b) - voix(a) || a.id - b.id).slice(0, etat.reglages.nbPieges);

function verifierPrets(etat, ctx) {
  const piegeurs = enLigne(etat, ctx, etat.equipes[1 - etat.active].joueurs);
  if (piegeurs.length && piegeurs.every((p) => etat.prets.includes(p))) poserPieges(etat, ctx);
}

function poserPieges(etat, ctx) {
  etat.pieges = retenus(etat).map((p) => ({ id: p.id, mot: p.mot, grille: false }));
  if (etat.local) { etat.phase = 'pieges-poses'; etat.fin = null; } else lancerDevine(etat, ctx);
}

function lancerDevine(etat, ctx) {
  etat.phase = 'devine';
  etat.fin = ctx.maintenant + etat.reglages.tempsDevine * 1000;
}

function indice(etat, pid, texte, ctx) {
  const interdit = tropProche(texte, etat.mot);
  if (interdit) refuser(`« ${interdit} » est trop proche du mot à deviner. Message non envoyé.`);
  const suspects = [];
  let touche = null;
  for (const p of etat.pieges) {
    if (p.grille) continue;
    const r = chercher(texte, p.mot);
    if (!r) continue;
    suspects.push({ piege: p.id, niveau: r.niveau, extrait: r.extrait });
    if (r.niveau === 'exact') touche ??= p;
  }
  etat.fil = [...etat.fil, { id: etat.seq++, par: pid, role: 'meneur', texte, suspects }].slice(-250);
  if (touche && etat.reglages.arbitre) terminer(etat, { type: 'piege', piege: touche.mot, texte });
}

function verifierVote(etat, ctx) {
  if (enLigne(etat, ctx).every((p) => p in etat.accusation.votes)) conclureVote(etat, ctx);
}

function conclureVote(etat, ctx) {
  const { votes, piege, mot, texte, par, restant } = etat.accusation;
  const oui = Object.values(votes).filter(Boolean).length;
  const non = Object.values(votes).length - oui;
  if (oui > non) return terminer(etat, { type: 'piege', piege: mot, texte, par, vote: [oui, non] });
  etat.pieges.find((p) => p.id === piege).grille = true; // tout le monde l'a vu : il ne sert plus
  etat.accusation = null;
  etat.phase = 'devine';
  etat.fin = ctx.maintenant + Math.max(restant, 3000);
}

function echeance(etat, ctx) {
  if (etat.phase === 'pieges') poserPieges(etat, ctx);
  else if (etat.phase === 'devine') terminer(etat, { type: 'temps' });
  else if (etat.phase === 'vote') conclureVote(etat, ctx);
  else etat.fin = null;
}

function terminer(etat, resultat) {
  const gagnante = resultat.type === 'trouve' ? etat.active : resultat.type === 'piege' ? 1 - etat.active : null;
  if (gagnante !== null) etat.equipes[gagnante].score++;
  etat.resultat = { ...resultat, gagnante };
  etat.historique.push({ mot: etat.mot, active: etat.active, meneur: etat.meneur, type: resultat.type, gagnante });
  etat.phase = 'resultat';
  etat.fin = null;
  etat.accusation = null;
}
