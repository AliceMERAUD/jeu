// Le voisin de siège (d'après Mouton Mouton, ATM Gaming) : réponds exactement comme ton partenaire, la personne assise à côté de toi.
// Les équipes se font avec les voisins de siège, dans l'ordre de la liste, et jouent chacune leur tour. Pendant son tour, une équipe enchaîne
// les cartes : chaque réponse pareille met des tickets « en poche » (pot). Elle s'arrête quand elle veut en compostant (abri : gagné pour
// de bon)… mais à la première différence, les tickets en poche s'envolent et le tour passe.
import { refuser, entier, melanger, presents, faire, lignesValides } from './commun.js';
import { propre } from './texte.js';
import { QUESTIONS, pareil, reponseRobot } from './questions.js';
import { EXPRESSIONS } from './expressions.js';

export const mouton = {
  id: 'mouton',
  famille: 'Ambiance',
  nom: 'Le voisin de siège',
  resume: 'Réponds exactement comme ton voisin de siège. Chaque réponse pareille met un ticket en poche : composte pour les garder, ou continue pour en gagner plus… au risque de tout perdre.',
  min: 3,
  max: 16,
  equipes: false,
  ordreFixe: true, // les équipes se font avec ses voisins : on garde l'ordre de la liste
  ajouts: { bouton: 'Ajouter', label: 'Ta question', exemple: 'Un objet qu’on oublie dans le bus', quoi: 'question' },
  regles: [
    '## Le principe',
    'Vous jouez en équipes de deux : ton partenaire, c’est la personne assise à côté de toi. Les équipes se font dans l’ordre de la liste des joueurs : 1 avec 2, 3 avec 4… Placez-vous dans le bus dans cet ordre. Si vous êtes un nombre impair, la dernière équipe a trois joueurs.',
    'Une question s’affiche : « Un fruit jaune », « Une pizza sans… ». Sans vous parler, écrivez chacun votre réponse. Le but : écrire exactement la même chose que ton partenaire.',
    '## Chacun son tour',
    'Les équipes jouent l’une après l’autre. Pendant votre tour, vous enchaînez les cartes. Les autres regardent (et peuvent jouer dans leur tête !).',
    'Réponses pareilles : vous gagnez 1 ticket, que vous gardez en poche. Puis vous choisissez :',
    '- Composter : vos tickets en poche sont gagnés pour de bon, et votre tour s’arrête.',
    '- Continuer : une nouvelle carte, pour avoir encore plus de tickets en poche.',
    'Réponses différentes : tous les tickets en poche s’envolent, et votre tour s’arrête. Ceux qui sont compostés restent.',
    'Pour composter ou continuer, les deux voisins doivent choisir la même chose.',
    '## Pareil ou pas ?',
    'Le jeu accepte les petites fautes, les accents, les articles et le pluriel. Si le jeu dit « différent » alors que c’est pareil (« coca » et « coca-cola »), touchez tous les deux « C’est pareil ».',
    '## Les expressions',
    'Certaines cartes sont des expressions à compléter : « Avoir le cœur sur la… ». Écrivez la fin, la même que ton voisin.',
    'Les cartes « 4 à la suite » ont quatre expressions d’affilée. Vous écrivez les quatre fins, puis on compare tout : si les quatre sont pareilles, vous gagnez 4 tickets en poche. Une seule différence, et la poche s’envole !',
    '## Fin de la partie',
    'Quand chaque équipe a joué tous ses tours, l’équipe qui a composté le plus de tickets gagne.',
    'Un seul téléphone : l’équipe dont c’est le tour compte « 3, 2, 1 » et dit sa réponse à voix haute, en même temps. Puis touchez « Pareil » ou « Différent ».',
  ],

  reglages(r = {}) {
    return { tours: entier(r.tours, 1, 6, 3), duree: entier(r.duree, 10, 45, 20), expressions: r.expressions !== false, perso: lignesValides(r.perso, 90) };
  },

  creer(joueurs, reglages, ctx) {
    const s = this.reglages(reglages), ids = joueurs.map((j) => j.id);
    if (ids.length < 3) refuser('Il faut au moins 3 joueurs.');
    const equipes = [];
    for (let i = 0; i < ids.length; i += 2) equipes.push({ joueurs: ids.slice(i, i + 2), abri: 0, pot: 0 });
    if (equipes.at(-1).joueurs.length === 1) { const seul = equipes.pop().joueurs[0]; equipes.at(-1).joueurs.push(seul); } // impair : un trio
    const deja = new Set(ctx.vus ?? []), base = melanger(QUESTIONS.map((x) => x.q).filter((q) => !s.perso.includes(q)), ctx.rand);
    const paquet = [...melanger(s.perso, ctx.rand), ...base.filter((q) => !deja.has('q|' + q)), ...base.filter((q) => deja.has('q|' + q))]; // les questions déjà posées passent en dernier
    const exprs = melanger(EXPRESSIONS, ctx.rand), expressions = [...exprs.filter((x) => !deja.has('e|' + x.q)), ...exprs.filter((x) => deja.has('e|' + x.q))];
    const etat = { jeu: 'mouton', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: ids, equipes, paquet, expressions,
      joue: 0, manche: 1, tours: s.tours, carte: 0, carteTour: 0, bilan: null, historique: [], vus: [], phase: 'reponse', fin: null };
    nouvelleCarte(etat, ctx);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    const e = equipeDe(etat, pid), q = etat.equipes[etat.joue], aLui = e === q;
    const membre = () => { if (!etat.local && !aLui) refuser(e ? 'Ce n’est pas ton tour : regarde, et joue dans ta tête !' : 'Tu regardes cette partie.'); };
    faire({
      repondre() {
        if (etat.phase !== 'reponse' || etat.local) refuser('Trop tard pour répondre.');
        membre();
        const t = (Array.isArray(a.textes) ? a.textes : [a.texte]).slice(0, etat.lignes.length).map((x) => propre(x, 60));
        if (t.length < etat.lignes.length || t.some((x) => !x)) refuser(etat.lignes.length > 1 ? 'Écris les quatre fins.' : 'Écris ta réponse.');
        etat.reponses[pid] = t; verifier(etat, ctx);
      },
      pareil() { // en ligne : chacun dit « c'est pareil » (re-toucher pour annuler) ; un seul téléphone : l'équipe a dit pareil
        if (etat.phase !== 'revele') refuser('Ce n’est pas le moment.');
        membre();
        if (etat.local) { q.ok = true; return; }
        q.pareilPar = q.pareilPar.includes(pid) ? q.pareilPar.filter((p) => p !== pid) : [...q.pareilPar, pid]; majOk(etat);
      },
      perdre() { // c'était différent : la poche s'envole, le tour passe
        if (etat.phase !== 'revele') return;
        if (!(etat.local || aLui || ctx.hote)) refuser('Ce n’est pas ton tour.');
        if (q.ok && !etat.local) refuser('C’était pareil !');
        finirTour(etat, 'perdu');
      },
      choisir() { // « composter » ou « continuer » : les voisins doivent choisir la même chose
        if (etat.phase !== 'revele' || !q.ok) refuser('Ce n’est pas le moment.');
        membre();
        const c = a.choix === 'composter' ? 'composter' : 'continuer';
        if (etat.local) q.choix = Object.fromEntries(q.joueurs.map((p) => [p, c])); else q.choix[pid] = q.choix[pid] === c ? undefined : c;
        const v = q.joueurs.map((p) => q.choix[p]);
        if (v.every((x) => x === 'composter')) { q.pot += etat.lignes.length; finirTour(etat, 'composte'); }
        else if (v.every((x) => x === 'continuer')) { q.pot += etat.lignes.length; garder(etat); nouvelleCarte(etat, ctx); }
      },
      reveler() { if (etat.phase === 'reponse') { if (!etat.local && !ctx.hote && !aLui) refuser('Seule l’équipe qui joue, ou l’hôte, peut révéler.'); reveler(etat); } },
      suivant() { if (etat.phase === 'bilan' && a.carte === etat.carte) equipeSuivante(etat, ctx); },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'reponse') reveler(etat);
        else if (etat.phase === 'revele') { if (q.ok) { q.pot += etat.lignes.length; finirTour(etat, 'composte'); } else finirTour(etat, 'perdu'); }
        else if (etat.phase === 'bilan') equipeSuivante(etat, ctx);
      },
    }, a);
  },

  passage: (etat) => (etat.phase === 'bilan' && !etat.local ? { type: 'suivant', carte: etat.carte } : null),

  tic(etat, ctx) {
    if (etat.phase !== 'reponse' || etat.local) return false;
    if (ctx.maintenant >= etat.fin) reveler(etat); else verifier(etat, ctx);
    return etat.phase !== 'reponse';
  },

  /** Robot : il répond (la fin la plus connue pour une expression), suit son voisin humain, sinon composte à partir de 3 tickets. */
  robot(etat, pid, rand = Math.random, ctx = {}) {
    const e = equipeDe(etat, pid);
    if (!e || e !== etat.equipes[etat.joue]) return null;
    if (etat.phase === 'reponse' && !etat.reponses[pid]) {
      if (etat.sorte === 'question') return { type: 'repondre', texte: reponseRobot(etat.question, rand) };
      return { type: 'repondre', textes: etat.attendus.map((r) => (rand() < 0.85 ? r[0] : r[Math.floor(rand() * r.length)])) };
    }
    if (etat.phase !== 'revele') return null;
    const autres = e.joueurs.filter((p) => p !== pid), robots = ctx.robots ?? new Set(), seulsRobots = autres.every((p) => robots.has(p));
    if (!e.ok) {
      if (e.pareilPar.some((p) => p !== pid) && !e.pareilPar.includes(pid)) return { type: 'pareil' }; // il suit son voisin
      return seulsRobots ? { type: 'perdre' } : null; // sinon, c'est l'humain qui touche « Fin du tour »
    }
    const leur = autres.map((p) => e.choix[p]).find(Boolean);
    const voulu = leur ?? (e.pot + etat.lignes.length >= 3 || rand() < 0.25 ? 'composter' : 'continuer');
    return e.choix[pid] === voulu ? null : { type: 'choisir', choix: voulu };
  },

  arriver(etat, j) { if (!etat.joueurs.some((x) => x.id === j.id)) etat.joueurs.push({ id: j.id, nom: j.nom }); }, // il regarde : les équipes sont faites
  partir(etat, pid, ctx) { if (etat.phase === 'reponse' && !etat.local) verifier(etat, ctx); },

  vainqueurs(etat) {
    if (etat.phase !== 'fin') return [];
    const max = Math.max(...etat.equipes.map((e) => e.abri));
    return max > 0 ? etat.equipes.filter((e) => e.abri === max).flatMap((e) => e.joueurs) : [];
  },

  vue(etat, pid) {
    const { phase, fin, local, joueurs, ordre, carte, carteTour, joue, manche, tours, question, sorte, lignes, bilan } = etat, mien = equipeDe(etat, pid);
    const equipes = etat.equipes.map((e, i) => ({
      i, joueurs: e.joueurs, abri: e.abri, pot: e.pot,
      ...(i === joue && phase === 'revele' && { reponses: Object.fromEntries(e.joueurs.map((p) => [p, etat.reponses[p] ?? []])), lignesOk: e.lignesOk, auto: e.auto, ok: e.ok, pareilPar: e.pareilPar, choix: e.choix }),
      ...(i === joue && phase === 'reponse' && { ontRepondu: e.joueurs.filter((p) => etat.reponses[p]).length }),
    }));
    return { jeu: 'mouton', phase, fin, local, moi: pid, joueurs, ordre, carte, carteTour, joue, manche, tours, question, sorte, lignes, gain: lignes.length, bilan, equipes,
      monEquipe: mien ? etat.equipes.indexOf(mien) : null, maReponse: etat.reponses?.[pid] ?? null, historique: phase === 'fin' ? etat.historique : [] };
  },
};

const equipeDe = (etat, pid) => etat.equipes.find((e) => e.joueurs.includes(pid));

/** Une carte pour l'équipe qui joue : surtout des questions, quelques expressions et des « 4 à la suite » (jamais la toute première). */
function nouvelleCarte(etat, ctx) {
  if (!etat.paquet.length) etat.paquet = melanger(QUESTIONS.map((x) => x.q), ctx.rand);
  etat.carte++; etat.carteTour++;
  const q = etat.equipes[etat.joue];
  Object.assign(q, { pareilPar: [], choix: {}, auto: false, ok: false, lignesOk: [] });
  const r = (ctx.rand ?? Math.random)();
  const sorte = !etat.reglages.expressions || etat.carte === 1 ? 'question' : r < 0.12 ? 'serie' : r < 0.32 ? 'expression' : 'question';
  if (sorte === 'question') {
    const question = etat.paquet.shift();
    Object.assign(etat, { sorte, question, lignes: [question], attendus: null, vus: [...(etat.vus ?? []), 'q|' + question] });
  } else {
    if (etat.expressions.length < 4) etat.expressions.push(...melanger(EXPRESSIONS, ctx.rand));
    const x = etat.expressions.splice(0, sorte === 'serie' ? 4 : 1);
    Object.assign(etat, { sorte, question: x.map((y) => y.q + '…').join(' / '), lignes: x.map((y) => y.q + '…'), attendus: x.map((y) => y.r), vus: [...(etat.vus ?? []), ...x.map((y) => 'e|' + y.q)] });
  }
  Object.assign(etat, { reponses: {}, phase: 'reponse', bilan: null, fin: etat.local ? null : ctx.maintenant + etat.reglages.duree * 1000 * (sorte === 'serie' ? 2 : 1) });
}

/** Seules les réponses de l'équipe qui joue comptent. */
function verifier(etat, ctx) {
  const la = presents(etat.equipes[etat.joue].joueurs, ctx);
  if (la.length && la.every((p) => etat.reponses[p])) reveler(etat);
}

/** Les réponses s'affichent : le jeu dit si l'équipe a répondu pareil (elle peut corriger). */
function reveler(etat) {
  const e = etat.equipes[etat.joue], r = e.joueurs.map((p) => etat.reponses[p] ?? []);
  e.lignesOk = etat.lignes.map((_, k) => r.every((x) => x[k]) && r.every((x) => pareil(x[k], r[0][k])));
  e.auto = !etat.local && e.lignesOk.every(Boolean);
  e.ok = e.auto;
  Object.assign(etat, { phase: 'revele', fin: null });
  etat.local || majOk(etat);
}
const majOk = (etat) => { const e = etat.equipes[etat.joue]; e.ok = e.auto || e.joueurs.every((p) => e.pareilPar.includes(p)); };

const garder = (etat) => etat.historique.push({ equipe: etat.joue, question: etat.question, reponses: etat.local ? null : { ...etat.reponses }, ok: etat.equipes[etat.joue].ok });

/** Fin du tour de l'équipe : elle composte sa poche, ou la perd. */
function finirTour(etat, comment) {
  const e = etat.equipes[etat.joue]; garder(etat);
  const n = e.pot;
  if (comment === 'composte') e.abri += n;
  e.pot = 0;
  Object.assign(etat, { phase: 'bilan', fin: null, bilan: { equipe: etat.joue, comment, n, cartes: etat.carteTour } });
}

/** Au tour de l'équipe suivante (ou fin de la partie quand tout le monde a joué tous ses tours). */
function equipeSuivante(etat, ctx) {
  etat.joue = (etat.joue + 1) % etat.equipes.length; etat.carteTour = 0;
  if (etat.joue === 0) etat.manche++;
  if (etat.manche > etat.tours) { Object.assign(etat, { phase: 'fin', fin: null }); return; }
  nouvelleCarte(etat, ctx);
}

export { equipeDe as equipeMouton, majOk };
