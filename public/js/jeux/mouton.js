// Le voisin de siège (d'après Mouton Mouton, ATM Gaming) : réponds exactement comme ton partenaire, la personne assise à côté de toi.
// Les équipes se font avec les voisins de siège, dans l'ordre de la liste. Chaque réponse pareille donne un ticket « en poche » (pot) ;
// on le composte (abri : gagné pour de bon), ou on continue pour en gagner plus… et à la moindre différence, les tickets en poche s'envolent.
import { refuser, entier, melanger, presents, faire, lignesValides } from './commun.js';
import { propre } from './texte.js';
import { QUESTIONS, pareil, reponseRobot } from './questions.js';

export const mouton = {
  id: 'mouton',
  famille: 'Ambiance',
  nom: 'Le voisin de siège',
  resume: 'Réponds exactement comme ton voisin de siège. Chaque réponse pareille vous donne un ticket : compostez-les pour les garder, ou risquez-les pour en gagner plus.',
  min: 3,
  max: 16,
  equipes: false,
  ordreFixe: true, // les équipes se font avec ses voisins : on garde l'ordre de la liste
  ajouts: { bouton: 'Ajouter', label: 'Ta question', exemple: 'Un objet qu’on oublie dans le bus', quoi: 'question' },
  regles: [
    '## Le principe',
    'Vous jouez en équipes de deux : ton partenaire, c’est la personne assise à côté de toi. Les équipes se font dans l’ordre de la liste des joueurs : 1 avec 2, 3 avec 4… Placez-vous dans le bus dans cet ordre. Si vous êtes un nombre impair, la dernière équipe a trois joueurs.',
    'À chaque carte, une question s’affiche : « Un fruit jaune », « Une pizza sans… ». Sans vous parler, écrivez chacun votre réponse. Le but : écrire exactement la même chose que ton partenaire.',
    '## Les tickets',
    'Si vos réponses sont pareilles, vous gagnez 1 ticket, que vous gardez en poche. Vous pouvez alors composter vos tickets (ils sont gagnés pour de bon) ou continuer pour en avoir plus en poche.',
    'Mais si vos réponses sont différentes, tous les tickets en poche s’envolent ! Ceux qui sont compostés restent.',
    'Pour composter, les deux voisins doivent le choisir. Sinon, on continue.',
    '## Pareil ou pas ?',
    'Le jeu accepte les petites fautes, les accents, les articles et le pluriel. Si le jeu dit « différent » alors que c’est pareil (« coca » et « coca-cola »), touchez tous les deux « C’est pareil ».',
    '## Fin de la partie',
    'Après la dernière carte, les tickets en poche sont compostés. L’équipe qui a le plus de tickets gagne.',
    'Un seul téléphone : comptez « 3, 2, 1 » et dites votre réponse à voix haute en même temps que votre partenaire, puis touchez votre équipe si c’était pareil.',
  ],

  reglages(r = {}) {
    return { cartes: entier(r.cartes, 5, 25, 12), duree: entier(r.duree, 15, 60, 30), perso: lignesValides(r.perso, 90) };
  },

  creer(joueurs, reglages, ctx) {
    const s = this.reglages(reglages), ids = joueurs.map((j) => j.id);
    if (ids.length < 3) refuser('Il faut au moins 3 joueurs.');
    const equipes = [];
    for (let i = 0; i < ids.length; i += 2) equipes.push({ joueurs: ids.slice(i, i + 2), abri: 0, pot: 0 });
    if (equipes.at(-1).joueurs.length === 1) { const seul = equipes.pop().joueurs[0]; equipes.at(-1).joueurs.push(seul); } // impair : un trio
    const deja = new Set(ctx.vus ?? []), base = melanger(QUESTIONS.map((x) => x.q).filter((q) => !s.perso.includes(q)), ctx.rand);
    const paquet = [...melanger(s.perso, ctx.rand), ...base.filter((q) => !deja.has('q|' + q)), ...base.filter((q) => deja.has('q|' + q))]; // les questions déjà posées passent en dernier
    const etat = { jeu: 'mouton', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: ids, equipes, paquet, carte: 0, total: s.cartes, historique: [], vus: [], phase: 'reponse', fin: null };
    nouvelleCarte(etat, ctx);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    const e = equipeDe(etat, pid);
    faire({
      repondre() {
        if (etat.phase !== 'reponse' || etat.local) refuser('Trop tard pour répondre.');
        if (!e) refuser('Tu regardes cette partie.');
        const t = propre(a.texte, 60); if (!t) refuser('Écris ta réponse.');
        etat.reponses[pid] = t; verifier(etat, ctx);
      },
      pareil() { // en ligne : chacun dit « c'est pareil » (re-toucher pour annuler) ; un seul téléphone : l'équipe a dit pareil
        if (etat.phase !== 'revele') refuser('Ce n’est pas le moment.');
        if (etat.local) { const q = etat.equipes[entier(a.equipe, 0, 99, -1)]; if (!q) return; q.pareil = !q.pareil; if (!q.pareil) q.abri_choix = []; return; }
        if (!e) refuser('Tu regardes cette partie.');
        e.pareilPar = e.pareilPar.includes(pid) ? e.pareilPar.filter((p) => p !== pid) : [...e.pareilPar, pid]; majOk(etat);
      },
      abri() { // « on met à l'abri » (les partenaires doivent tous le choisir ; re-toucher pour annuler)
        if (etat.phase !== 'revele') refuser('Ce n’est pas le moment.');
        const q = etat.local ? etat.equipes[entier(a.equipe, 0, 99, -1)] : e; if (!q) return;
        const qui = etat.local ? 'groupe' : pid;
        q.abri_choix = q.abri_choix.includes(qui) ? q.abri_choix.filter((p) => p !== qui) : [...q.abri_choix, qui];
      },
      reveler() { if (etat.phase === 'reponse') { if (!etat.local && !ctx.hote) refuser('Seul l’hôte peut révéler.'); reveler(etat); } },
      suivant() { if (etat.phase === 'revele' && a.carte === etat.carte) conclure(etat, ctx); },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'reponse') reveler(etat); else if (etat.phase === 'revele') conclure(etat, ctx);
      },
    }, a);
  },

  passage: (etat) => (etat.phase === 'revele' && !etat.local ? { type: 'suivant', carte: etat.carte } : null),

  tic(etat, ctx) {
    if (etat.phase !== 'reponse' || etat.local) return false;
    if (ctx.maintenant >= etat.fin) reveler(etat); else verifier(etat, ctx);
    return etat.phase !== 'reponse';
  },

  /** Robot : il répond à la question, met à l'abri à partir de 2 points, et ne conteste jamais. */
  robot(etat, pid, rand = Math.random) {
    const e = equipeDe(etat, pid);
    if (!e) return null;
    if (etat.phase === 'reponse' && !etat.reponses[pid]) return { type: 'repondre', texte: reponseRobot(etat.question, rand) };
    if (etat.phase === 'revele' && e.ok && e.pot + 1 >= 2 && !e.abri_choix.includes(pid)) return { type: 'abri' };
    return null;
  },

  arriver(etat, j) { if (!etat.joueurs.some((x) => x.id === j.id)) etat.joueurs.push({ id: j.id, nom: j.nom }); }, // il regarde : les équipes sont faites
  partir(etat, pid, ctx) { if (etat.phase === 'reponse' && !etat.local) verifier(etat, ctx); },

  vainqueurs(etat) {
    if (etat.phase !== 'fin') return [];
    const max = Math.max(...etat.equipes.map((e) => e.abri));
    return max > 0 ? etat.equipes.filter((e) => e.abri === max).flatMap((e) => e.joueurs) : [];
  },

  vue(etat, pid) {
    const { phase, fin, local, joueurs, ordre, carte, total, question } = etat, mien = equipeDe(etat, pid);
    const equipes = etat.equipes.map((e, i) => ({
      i, joueurs: e.joueurs, abri: e.abri, pot: e.pot,
      ...(phase === 'revele' && { reponses: Object.fromEntries(e.joueurs.map((p) => [p, etat.reponses[p] ?? ''])), auto: e.auto, ok: e.ok, pareil: e.pareil, pareilPar: e.pareilPar, abriChoix: e.abri_choix }),
      ...(phase === 'reponse' && { ontRepondu: e.joueurs.filter((p) => etat.reponses[p]).length }),
    }));
    return { jeu: 'mouton', phase, fin, local, moi: pid, joueurs, ordre, carte, total, question, equipes, monEquipe: mien ? etat.equipes.indexOf(mien) : null, maReponse: etat.reponses?.[pid] ?? null, historique: phase === 'fin' ? etat.historique : [] };
  },
};

const equipeDe = (etat, pid) => etat.equipes.find((e) => e.joueurs.includes(pid));

function nouvelleCarte(etat, ctx) {
  if (etat.carte >= etat.total) { for (const e of etat.equipes) { e.abri += e.pot; e.pot = 0; } Object.assign(etat, { phase: 'fin', fin: null }); return; }
  if (!etat.paquet.length) etat.paquet = melanger(QUESTIONS.map((x) => x.q), ctx.rand);
  etat.carte++;
  for (const e of etat.equipes) Object.assign(e, { pareilPar: [], abri_choix: [], auto: false, ok: false, pareil: false });
  const question = etat.paquet.shift();
  Object.assign(etat, { question, reponses: {}, phase: 'reponse', vus: [...(etat.vus ?? []), 'q|' + question], fin: etat.local ? null : ctx.maintenant + etat.reglages.duree * 1000 });
}

function verifier(etat, ctx) {
  const la = presents(etat.equipes.flatMap((e) => e.joueurs), ctx);
  if (la.length && la.every((p) => etat.reponses[p])) reveler(etat);
}

/** Les réponses s'affichent : le jeu dit si chaque équipe a répondu pareil (les joueurs peuvent corriger). */
function reveler(etat) {
  for (const e of etat.equipes) {
    const r = e.joueurs.map((p) => etat.reponses[p] ?? '');
    e.auto = !etat.local && r.every((x) => x) && r.every((x) => pareil(x, r[0]));
    e.ok = e.auto;
  }
  Object.assign(etat, { phase: 'revele', fin: null });
  etat.local || majOk(etat);
}
const majOk = (etat) => { for (const e of etat.equipes) e.ok = e.auto || e.joueurs.every((p) => e.pareilPar.includes(p)); };

/** Fin de la carte : chaque équipe pareille gagne 1 ticket en poche (et composte tout si tous l'ont choisi) ; les autres perdent leur cagnotte. */
function conclure(etat, ctx) {
  for (const e of etat.equipes) {
    const ok = etat.local ? e.pareil : e.auto || e.joueurs.every((p) => e.pareilPar.includes(p));
    const abri = etat.local ? e.abri_choix.length > 0 : e.joueurs.every((p) => e.abri_choix.includes(p));
    if (ok) { e.pot++; if (abri) { e.abri += e.pot; e.pot = 0; } } else e.pot = 0;
  }
  etat.historique.push({ question: etat.question, reponses: etat.local ? null : { ...etat.reponses } });
  nouvelleCarte(etat, ctx);
}

export { equipeDe as equipeMouton, majOk };
