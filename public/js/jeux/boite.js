// La boîte à gants : jeu de bluff d'après Mafia de Cuba. Le chauffeur fait passer sa boîte, puis cherche les fraudeurs.
import { refuser, entier } from './commun.js';
import { propre } from './texte.js';

export const TICKETS = 15;

export const ROLES = {
  chauffeur: { nom: 'Chauffeur', but: 'Retrouve tous les tickets volés.' },
  modele: { nom: 'Passager modèle', but: 'Tu gagnes avec le chauffeur, s’il retrouve tous ses tickets.' },
  controleur: { nom: 'Contrôleur', but: 'Fais-toi accuser par le chauffeur : tu gagnes tout seul.' },
  voisin: { nom: 'Voisin de siège', but: 'Tu gagnes si la personne qui t’a passé la boîte gagne.' },
  fraudeur: { nom: 'Fraudeur', but: 'Ne te fais pas prendre. Si le chauffeur échoue, le fraudeur qui a le plus de tickets gagne.' },
  clandestin: { nom: 'Passager clandestin', but: 'Tu gagnes si le chauffeur échoue. Sème le doute.' },
  absent: { nom: 'Descendu du bus', but: '' },
};
export const JETONS = ['modele', 'controleur', 'voisin'];

// Nombre de joueurs → [modèles, contrôleurs, voisins, jokers]. À partir de 6 : le tableau du jeu d'origine.
const PREPARATION = {
  5: [1, 1, 0, 0], 6: [1, 1, 1, 0], 7: [2, 1, 1, 0], 8: [3, 1, 1, 1], 9: [4, 1, 1, 1], 10: [4, 2, 1, 1], 11: [4, 2, 2, 2], 12: [5, 2, 2, 2],
};

export const boite = {
  id: 'boite',
  famille: 'Bluff',
  vainqueurs: (etat) => etat.issue?.gagnants ?? [],
  nom: 'La boîte à gants',
  resume: 'Le chauffeur fait passer sa boîte pleine de tickets d’or. Sers-toi ou reste honnête, puis mens bien.',
  min: 5,
  max: 12,
  equipes: false,
  ordreFixe: true, // la boîte passe de siège en siège, dans l'ordre de la liste
  regles: [
    'Le chauffeur a 15 tickets d’or dans sa boîte à gants, avec quelques jetons de rôle. Il peut en cacher jusqu’à 5 dans sa poche avant de la faire passer.',
    'Chacun ouvre la boîte en secret et prend soit des tickets (autant qu’il veut), soit un seul jeton. Retiens bien ce que tu as vu dedans.',
    'Le premier peut aussi écarter un jeton en secret. Le dernier a le droit de ne rien prendre. Si la boîte est vide, tu deviens passager clandestin.',
    'La boîte revient au chauffeur. Il pose toutes les questions qu’il veut, et tout le monde a le droit de mentir.',
    'Quand il est sûr de lui, il accuse quelqu’un : « Vide tes poches ! » Un fraudeur rend ses tickets et sort du jeu.',
    'S’il accuse un innocent, il lui donne un joker. S’il n’en a plus, il a perdu.',
    'Le chauffeur et les passagers modèles gagnent si tous les tickets sont retrouvés. Sinon, c’est le plus gros fraudeur, avec les clandestins.',
    'Un contrôleur accusé gagne tout seul. Le voisin de siège gagne si celui qui lui a passé la boîte gagne.',
  ],

  reglages(r = {}) {
    return {
      jokers: entier(r.jokers, 0, 2, 0), // en plus du nombre prévu
      tempsEnquete: entier(r.tempsEnquete, 0, 900, 0), // 0 = sans chrono
    };
  },

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 5) refuser('Il faut au moins 5 joueurs.');
    if (joueurs.length > 12) refuser('12 joueurs au maximum pour ce jeu.');
    const s = this.reglages(reglages), [modele, controleur, voisin, jokers] = PREPARATION[joueurs.length];
    const k = Math.floor((ctx.rand ?? Math.random)() * joueurs.length), ids = joueurs.map((j) => j.id);
    return {
      jeu: 'boite', reglages: s, local: !!ctx.local, vus: [],
      joueurs: joueurs.map(({ id, nom }) => ({ id, nom })),
      chauffeur: ids[k], ordre: [...ids.slice(k + 1), ...ids.slice(0, k)], rang: -1,
      boite: { tickets: TICKETS, modele, controleur, voisin },
      cache: 0, ecarte: null, secrets: {}, jokers: jokers + s.jokers, jokersDonnes: [],
      retrouves: 0, accuses: [], fil: [], seq: 1, partis: [],
      phase: 'cachette', fin: null, issue: null,
    };
  },

  agir(etat, pid, a, ctx) {
    const chauffeur = pid === etat.chauffeur;
    const actions = {
      cacher() {
        if (etat.phase !== 'cachette' || !chauffeur) refuser('Seul le chauffeur prépare la boîte.');
        etat.cache = entier(a.n, 0, 5, 0);
        etat.boite.tickets -= etat.cache;
        etat.depart = { ...etat.boite };
        etat.phase = 'passage';
        suivant(etat, ctx);
      },
      prendre() {
        if (etat.phase !== 'passage' || pid !== etat.ordre[etat.rang]) refuser('Ce n’est pas toi qui as la boîte.');
        const b = { ...etat.boite }, premier = etat.rang === 0, dernier = etat.rang === etat.ordre.length - 1;
        const recu = { ...b };
        if (a.ecarter) {
          if (!premier) refuser('Seul le premier peut écarter un jeton.');
          if (!JETONS.includes(a.ecarter) || !b[a.ecarter]) refuser('Ce jeton n’est pas dans la boîte.');
          b[a.ecarter]--;
        }
        let role, pris = 0;
        if (vide(b)) role = 'clandestin';
        else if (a.quoi === 'tickets') {
          pris = entier(a.n, 0, 99, 0);
          if (pris < 1 || pris > b.tickets) refuser('Il n’y a pas autant de tickets dans la boîte.');
          b.tickets -= pris;
          role = 'fraudeur';
        } else if (a.quoi === 'rien') {
          if (!dernier) refuser('Tu dois prendre quelque chose. Seul le dernier peut ne rien prendre.');
          role = 'clandestin';
        } else {
          if (!JETONS.includes(a.quoi) || !b[a.quoi]) refuser('Ce jeton n’est pas dans la boîte.');
          b[a.quoi]--;
          role = a.quoi;
        }
        etat.ecarte = a.ecarter ?? etat.ecarte;
        etat.boite = b;
        etat.secrets[pid] = { recu, role, pris, ecarte: a.ecarter ?? null };
        suivant(etat, ctx);
      },
      enquete() {
        if (etat.phase !== 'retour' || !chauffeur) refuser('C’est au chauffeur de lancer l’enquête.');
        etat.phase = 'enquete';
        const s = etat.reglages.tempsEnquete;
        etat.fin = s ? ctx.maintenant + s * 1000 : null;
        if (etat.retrouves >= voles(etat)) conclure(etat, 'retrouve');
      },
      dire() {
        if (etat.phase !== 'enquete') refuser('L’enquête n’a pas commencé.');
        if (!chauffeur && !etat.secrets[pid]) refuser('Tu regardes cette partie.');
        if (etat.accuses.some((x) => x.joueur === pid && x.sorti)) refuser('Tu es sorti du jeu, tu ne peux plus parler.');
        const texte = propre(a.texte, 200);
        if (texte) etat.fil = [...etat.fil, { id: etat.seq++, par: pid, texte }].slice(-200);
      },
      accuser() {
        if (etat.phase !== 'enquete' || !chauffeur) refuser('Seul le chauffeur peut accuser.');
        const x = etat.secrets[a.qui];
        if (!x || x.role === 'absent' || etat.accuses.some((y) => y.joueur === a.qui)) refuser('Cette personne a déjà vidé ses poches.');
        const coup = { joueur: a.qui, role: x.role, pris: x.pris, sorti: x.role === 'fraudeur' };
        etat.accuses.push(coup);
        if (x.role === 'controleur') return conclure(etat, 'controleur', a.qui);
        if (x.role === 'fraudeur') {
          etat.retrouves += x.pris;
          if (etat.retrouves >= voles(etat)) conclure(etat, 'retrouve');
        } else if (etat.jokers > 0) {
          etat.jokers--;
          coup.joker = true;
        } else conclure(etat, 'erreur');
      },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        debloquer(etat, ctx);
      },
    };
    (Object.hasOwn(actions, a?.type) ? actions[a.type] : () => refuser('Action inconnue.'))();
  },

  tic(etat, ctx) {
    if (etat.fin && ctx.maintenant >= etat.fin) { conclure(etat, 'temps'); return true; }
    if (!ctx.enLigne?.size || !['cachette', 'passage', 'retour'].includes(etat.phase)) return false;
    const tient = etat.phase === 'passage' ? etat.ordre[etat.rang] : etat.chauffeur;
    if (ctx.enLigne.has(tient)) return false;
    debloquer(etat, ctx); // la personne qui a la boîte n'a plus de réseau
    return true;
  },

  arriver(etat, joueur) { etat.joueurs.push({ id: joueur.id, nom: joueur.nom }); },

  partir(etat, pid, ctx) {
    if (etat.phase === 'fin' || etat.partis.includes(pid)) return;
    if (pid === etat.chauffeur) {
      Object.assign(etat, { phase: 'fin', fin: null, issue: { type: 'abandon', gagnants: [] } });
      return;
    }
    if (!etat.ordre.includes(pid)) return;
    etat.partis.push(pid);
    if (etat.phase === 'cachette') return;
    const x = etat.secrets[pid];
    if (etat.phase === 'passage' && pid === etat.ordre[etat.rang]) debloquer(etat, ctx);
    else if (x && etat.phase !== 'passage' && !etat.accuses.some((y) => y.joueur === pid)) { // il rend ses tickets en partant
      etat.retrouves += x.pris;
      etat.accuses.push({ joueur: pid, role: x.role, pris: x.pris, sorti: true, parti: true });
      if (etat.phase === 'enquete' && etat.retrouves >= voles(etat)) conclure(etat, 'retrouve');
    }
  },

  vue(etat, pid) {
    const fini = etat.phase === 'fin', chauffeur = pid === etat.chauffeur;
    const v = {
      jeu: 'boite', phase: etat.phase, fin: etat.fin, local: etat.local, moi: pid,
      role: chauffeur ? 'chauffeur' : etat.ordre.includes(pid) ? 'passager' : 'spectateur',
      joueurs: etat.joueurs, chauffeur: etat.chauffeur, ordre: etat.ordre, partis: etat.partis,
      tient: etat.phase === 'passage' ? etat.ordre[etat.rang] : null, rang: etat.rang,
      jokers: etat.jokers, retrouves: etat.retrouves, accuses: etat.accuses, fil: etat.fil,
    };
    if (chauffeur) {
      v.secret = { role: 'chauffeur', cache: etat.cache, depart: etat.depart };
      if (etat.phase === 'cachette') v.boite = etat.boite;
      if (['retour', 'enquete', 'fin'].includes(etat.phase)) Object.assign(v.secret, { retour: etat.boite, voles: voles(etat) });
    } else if (etat.secrets[pid]) v.secret = etat.secrets[pid];
    if (etat.phase === 'passage' && pid === etat.ordre[etat.rang]) {
      Object.assign(v, { boite: etat.boite, premier: etat.rang === 0, dernier: etat.rang === etat.ordre.length - 1 });
    }
    if (fini) {
      v.issue = etat.issue;
      v.bilan = { cache: etat.cache, ecarte: etat.ecarte, voles: etat.depart ? voles(etat) : 0, secrets: etat.ordre.filter((p) => etat.secrets[p]).map((p) => ({ joueur: p, ...etat.secrets[p] })) };
    }
    return v;
  },
};

// ————— Rouages —————
export const vide = (b) => !b.tickets && JETONS.every((j) => !b[j]);
const voles = (etat) => etat.depart.tickets - etat.boite.tickets;

function suivant(etat, ctx) {
  etat.rang++;
  if (etat.rang >= etat.ordre.length) etat.phase = 'retour';
  else if (etat.partis.includes(etat.ordre[etat.rang])) debloquer(etat, ctx);
}

/** Débloque l'étape en cours quand quelqu'un n'est plus là. */
function debloquer(etat, ctx) {
  const faire = (pid, a) => boite.agir(etat, pid, a, ctx);
  if (etat.phase === 'cachette') faire(etat.chauffeur, { type: 'cacher', n: 0 });
  else if (etat.phase === 'retour') faire(etat.chauffeur, { type: 'enquete' });
  else if (etat.phase === 'passage') { // il passe la boîte sans y toucher et ne joue pas
    etat.secrets[etat.ordre[etat.rang]] = { recu: { ...etat.boite }, role: 'absent', pris: 0, ecarte: null };
    suivant(etat, ctx);
  }
}

function conclure(etat, type, qui = null) {
  const sorti = (p) => etat.accuses.some((x) => x.joueur === p && x.sorti);
  const de = (role) => etat.ordre.filter((p) => etat.secrets[p].role === role && !sorti(p));
  let gagnants;
  if (type === 'controleur') gagnants = [qui];
  else if (type === 'retrouve') gagnants = [etat.chauffeur, ...de('modele')];
  else {
    const f = de('fraudeur'), max = Math.max(0, ...f.map((p) => etat.secrets[p].pris));
    gagnants = [...f.filter((p) => etat.secrets[p].pris === max), ...de('clandestin')];
  }
  // Le voisin suit celui qui lui a passé la boîte (qui peut être lui-même un voisin, d'où l'ordre).
  etat.ordre.forEach((p, i) => {
    if (etat.secrets[p].role === 'voisin' && !sorti(p) && gagnants.includes(i ? etat.ordre[i - 1] : etat.chauffeur)) gagnants.push(p);
  });
  Object.assign(etat, { phase: 'fin', fin: null, issue: { type, gagnants } });
}
