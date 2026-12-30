// Le voisin de siège (d'après Mouton Mouton, ATM Gaming) : un jeu à l'oral. Réponds exactement comme ton partenaire, la personne assise à côté de toi.
// Les équipes se font avec les voisins de siège, dans l'ordre de la liste, et jouent chacune leur tour. L'équipe d'après lit les cartes à voix
// haute ; l'équipe qui joue répond en même temps, après « 3, 2, 1 ». Chaque réponse pareille met des tickets « en poche » (pot) : on composte
// (abri : gagné pour de bon, le tour s'arrête) ou on continue… et à la première différence, la poche s'envole et le tour passe.
import { refuser, entier, melanger, faire, lignesValides } from './commun.js';
import { QUESTIONS } from './questions.js';
import { EXPRESSIONS } from './expressions.js';

export const mouton = {
  id: 'mouton',
  famille: 'Ambiance',
  nom: 'Le voisin de siège',
  resume: 'Un jeu à l’oral : réponds exactement comme ton voisin de siège. L’équipe d’après lit les cartes. Chaque réponse pareille met un ticket en poche : composte pour les garder, ou continue pour en gagner plus… au risque de tout perdre.',
  min: 4,
  max: 16,
  equipes: false,
  ordreFixe: true, // les équipes se font avec ses voisins : on garde l'ordre de la liste
  ajouts: { bouton: 'Ajouter', label: 'Ta question', exemple: 'Un objet qu’on oublie dans le bus', quoi: 'question' },
  regles: [
    '## Le principe',
    'Un jeu à l’oral, en équipes de deux : ton partenaire, c’est la personne assise à côté de toi. Les équipes se font dans l’ordre de la liste des joueurs : 1 avec 2, 3 avec 4… Placez-vous dans le bus dans cet ordre. Si vous êtes un nombre impair, la dernière équipe a trois joueurs.',
    'Le but : dire exactement la même chose que ton partenaire.',
    '## Chacun son tour',
    'Les équipes jouent l’une après l’autre. C’est l’équipe qui joue juste après qui lit les cartes à voix haute : « Un fruit jaune », « Une pizza sans… ».',
    'L’équipe qui joue compte « 3, 2, 1 » et répond en même temps, sans se concerter. Les lecteurs disent si c’était pareil.',
    'Pareil : 1 ticket en poche. Puis l’équipe choisit :',
    '- Composter : les tickets en poche sont gagnés pour de bon, et le tour s’arrête.',
    '- Continuer : une nouvelle carte, pour avoir encore plus de tickets en poche.',
    'Différent : tous les tickets en poche s’envolent, et le tour s’arrête. Ceux qui sont compostés restent.',
    '## Les expressions',
    'Certaines cartes sont des expressions à compléter : « Avoir le cœur sur la… ». Dites la fin, la même que ton voisin.',
    'Les cartes « 4 à la suite » ont quatre expressions d’affilée : les lecteurs les lisent une par une, et l’équipe répond à chaque fois. Si les quatre sont pareilles, 4 tickets en poche ! Une seule différence, et la poche s’envole.',
    '## Fin de la partie',
    'Quand chaque équipe a joué tous ses tours, l’équipe qui a composté le plus de tickets gagne.',
    'Sur un seul téléphone, passez le téléphone à l’équipe qui lit. En ligne, la carte s’affiche sur les téléphones des lecteurs.',
  ],

  reglages(r = {}) {
    return { tours: entier(r.tours, 1, 6, 3), expressions: r.expressions !== false, perso: lignesValides(r.perso, 90) };
  },

  creer(joueurs, reglages, ctx) {
    const s = this.reglages(reglages), ids = joueurs.map((j) => j.id);
    if (ids.length < 4) refuser('Il faut au moins 4 joueurs : deux équipes, une qui joue et une qui lit.');
    const equipes = [];
    for (let i = 0; i < ids.length; i += 2) equipes.push({ joueurs: ids.slice(i, i + 2), abri: 0, pot: 0 });
    if (equipes.at(-1).joueurs.length === 1) { const seul = equipes.pop().joueurs[0]; equipes.at(-1).joueurs.push(seul); } // impair : un trio
    const deja = new Set(ctx.vus ?? []), base = melanger(QUESTIONS.map((x) => x.q).filter((q) => !s.perso.includes(q)), ctx.rand);
    const paquet = [...melanger(s.perso, ctx.rand), ...base.filter((q) => !deja.has('q|' + q)), ...base.filter((q) => deja.has('q|' + q))]; // les questions déjà posées passent en dernier
    const exprs = melanger(EXPRESSIONS, ctx.rand), expressions = [...exprs.filter((x) => !deja.has('e|' + x.q)), ...exprs.filter((x) => deja.has('e|' + x.q))];
    const etat = { jeu: 'mouton', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: ids, equipes, paquet, expressions,
      joue: 0, manche: 1, tours: s.tours, carte: 0, carteTour: 0, bilan: null, historique: [], vus: [], phase: 'lecture' };
    nouvelleCarte(etat, ctx);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    const e = equipeDe(etat, pid), joueuse = etat.equipes[etat.joue], lectrice = etat.equipes[lecteurs(etat)];
    const doit = (...qui) => { if (!etat.local && !ctx.hote && !qui.some((q) => q === e)) refuser(qui[0] === lectrice ? 'Ce sont les lecteurs qui disent si c’était pareil.' : 'C’est à l’équipe qui joue de choisir.'); };
    faire({
      pareil() { // les lecteurs ont entendu deux fois la même réponse
        if (etat.phase !== 'lecture') refuser('Ce n’est pas le moment.');
        doit(lectrice);
        etat.historique.push({ equipe: etat.joue, question: etat.question, ok: true });
        joueuse.pot += etat.lignes.length; etat.phase = 'choix';
      },
      different() { // deux réponses différentes : la poche s'envole, le tour passe
        if (etat.phase !== 'lecture') refuser('Ce n’est pas le moment.');
        doit(lectrice);
        etat.historique.push({ equipe: etat.joue, question: etat.question, ok: false });
        finirTour(etat, 'perdu');
      },
      choisir() { // l'équipe qui joue (ou les lecteurs, qui lui ont demandé) : « composter » ou « continuer »
        if (etat.phase !== 'choix') refuser('Ce n’est pas le moment.');
        doit(joueuse, lectrice);
        if (a.choix === 'composter') finirTour(etat, 'composte'); else nouvelleCarte(etat, ctx);
      },
      suivant() { if (etat.phase === 'bilan' && a.carte === etat.carte) equipeSuivante(etat, ctx); },
      forcer() { if (!ctx.hote) refuser('Seul l’hôte peut faire ça.'); if (etat.phase === 'bilan') equipeSuivante(etat, ctx); },
    }, a);
  },

  passage: (etat) => (etat.phase === 'bilan' && !etat.local ? { type: 'suivant', carte: etat.carte } : null),

  tic: () => false, // pas de chrono : on joue à l'oral, à son rythme
  partir() {},
  arriver(etat, j) { if (!etat.joueurs.some((x) => x.id === j.id)) etat.joueurs.push({ id: j.id, nom: j.nom }); }, // il regarde : les équipes sont faites

  vainqueurs(etat) {
    if (etat.phase !== 'fin') return [];
    const max = Math.max(...etat.equipes.map((e) => e.abri));
    return max > 0 ? etat.equipes.filter((e) => e.abri === max).flatMap((e) => e.joueurs) : [];
  },

  vue(etat, pid) {
    const { phase, local, joueurs, ordre, carte, carteTour, joue, manche, tours, sorte, lignes, question, bilan } = etat, mien = equipeDe(etat, pid);
    const monEquipe = mien ? etat.equipes.indexOf(mien) : null, lit = lecteurs(etat);
    const cache = !local && monEquipe === joue && phase === 'lecture'; // l'équipe qui joue entend la carte, elle ne la lit pas
    return { jeu: 'mouton', phase, local, moi: pid, joueurs, ordre, carte, carteTour, joue, lit, manche, tours, sorte, gain: lignes.length, bilan, monEquipe,
      lignes: cache ? null : lignes, question: cache ? null : question,
      equipes: etat.equipes.map((e, i) => ({ i, joueurs: e.joueurs, abri: e.abri, pot: e.pot })), historique: phase === 'fin' ? etat.historique : [] };
  },
};

const equipeDe = (etat, pid) => etat.equipes.find((e) => e.joueurs.includes(pid));
/** Les lecteurs : l'équipe qui joue juste après. */
const lecteurs = (etat) => (etat.joue + 1) % etat.equipes.length;

/** Une carte : surtout des questions, quelques expressions et des « 4 à la suite » (jamais la toute première). */
function nouvelleCarte(etat, ctx) {
  if (!etat.paquet.length) etat.paquet = melanger(QUESTIONS.map((x) => x.q), ctx.rand);
  etat.carte++; etat.carteTour++;
  const r = (ctx.rand ?? Math.random)();
  const sorte = !etat.reglages.expressions || etat.carte === 1 ? 'question' : r < 0.12 ? 'serie' : r < 0.32 ? 'expression' : 'question';
  if (sorte === 'question') {
    const question = etat.paquet.shift();
    Object.assign(etat, { sorte, question, lignes: [question], vus: [...(etat.vus ?? []), 'q|' + question] });
  } else {
    if (etat.expressions.length < 4) etat.expressions.push(...melanger(EXPRESSIONS, ctx.rand));
    const x = etat.expressions.splice(0, sorte === 'serie' ? 4 : 1);
    Object.assign(etat, { sorte, question: x.map((y) => y.q + '…').join(' / '), lignes: x.map((y) => y.q + '…'), vus: [...(etat.vus ?? []), ...x.map((y) => 'e|' + y.q)] });
  }
  Object.assign(etat, { phase: 'lecture', bilan: null });
}

/** Fin du tour de l'équipe : elle composte sa poche, ou la perd. */
function finirTour(etat, comment) {
  const e = etat.equipes[etat.joue], n = e.pot;
  if (comment === 'composte') e.abri += n;
  e.pot = 0;
  Object.assign(etat, { phase: 'bilan', bilan: { equipe: etat.joue, comment, n, cartes: etat.carteTour } });
}

/** Au tour de l'équipe suivante (ou fin de la partie quand tout le monde a joué tous ses tours). */
function equipeSuivante(etat, ctx) {
  etat.joue = (etat.joue + 1) % etat.equipes.length; etat.carteTour = 0;
  if (etat.joue === 0) etat.manche++;
  if (etat.manche > etat.tours) { Object.assign(etat, { phase: 'fin' }); return; }
  nouvelleCarte(etat, ctx);
}

export { equipeDe as equipeMouton };
