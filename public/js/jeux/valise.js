// La valise piégée : dis un mot du thème et passe la valise avant qu'elle explose.
import { ideesChoisies, ideesValides } from './contenus.js';
import { refuser, entier, lignesValides, nouveautes, faire } from './commun.js';

export const valise = {
  id: 'valise',
  famille: 'Ambiance',
  nom: 'La valise piégée',
  resume: 'Dis un mot du thème et passe vite la valise. Celui qui la tient quand elle explose perd une vie.',
  min: 3,
  max: 16,
  equipes: false,
  ordreFixe: true,
  ajouts: { bouton: 'Ajouter', label: 'Ton thème', exemple: 'Des excuses pour un retard', quoi: 'thème' },
  regles: [
    'Un thème s’affiche, par exemple « Des choses qui puent ». La valise commence à faire tic-tac.',
    'Celui qui la tient dit un mot du thème à voix haute, puis la passe à son voisin.',
    'Interdit de répéter un mot déjà dit. Si un mot ne va pas, les autres renvoient la valise.',
    'Personne ne sait quand elle explose. Celui qui la tient à ce moment-là perd une vie.',
    'Plus de vie, tu descends du bus. Le dernier passager a gagné.',
  ],

  reglages(r = {}) { return { vies: entier(r.vies, 1, 5, 2), nerveuse: r.nerveuse === true, perso: lignesValides(r.perso, 80), ...ideesValides('valise', r) }; },

  creer(joueurs, reglages, ctx) {
    if (joueurs.length < 3) refuser('Il faut au moins 3 joueurs.');
    const s = this.reglages(reglages), ordre = joueurs.map((j) => j.id);
    if (!s.perso.length && !ideesChoisies('valise', s).length) refuser('Coche au moins un thème.');
    const etat = {
      jeu: 'valise', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre, vies: Object.fromEntries(ordre.map((p) => [p, s.vies])),
      deck: [...nouveautes(s.perso, ctx.vus, ctx.rand), ...nouveautes(ideesChoisies('valise', s), ctx.vus, ctx.rand)], vus: [], porteur: ordre[Math.floor((ctx.rand ?? Math.random)() * ordre.length)], manche: 0, fin: null, sortis: [],
    };
    armer(etat);
    return etat;
  },

  passage: (etat) => (etat.phase === 'boum' ? { type: 'suivant', manche: etat.manche } : null),

  agir(etat, pid, a, ctx) {
    faire({
      ouvrir() {
        if (etat.phase !== 'pret') return;
        if (!etat.local && pid !== etat.porteur && !ctx.hote) refuser('C’est à celui qui tient la valise de commencer.');
        etat.phase = 'tictac';
        // Durée secrète : jamais envoyée aux téléphones.
        const [min, max] = etat.reglages.nerveuse ? [8, 25] : [18, 55];
        etat.boum = ctx.maintenant + (min + (ctx.rand ?? Math.random)() * (max - min)) * 1000;
      },
      passer() {
        if (etat.phase !== 'tictac' || a.n !== etat.passages) return; // double appui
        if (!etat.local && pid !== etat.porteur) refuser('Ce n’est pas toi qui as la valise.');
        Object.assign(etat, { avant: etat.porteur, porteur: voisin(etat, etat.porteur), passages: etat.passages + 1 });
      },
      renvoyer() {
        if (etat.phase !== 'tictac' || !etat.avant || a.n !== etat.passages) return;
        if (!etat.local && pid === etat.avant) refuser('Tu ne peux pas la reprendre toi-même.');
        Object.assign(etat, { porteur: etat.avant, avant: null, passages: etat.passages + 1 });
      },
      theme() { if (etat.phase === 'pret' && (etat.local || pid === etat.porteur || ctx.hote)) piocher(etat); },
      suivant() { if (etat.phase === 'boum' && a.manche === etat.manche) armer(etat); },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'tictac') this.sauter(); else if (etat.phase === 'boum') armer(etat); else piocher(etat);
      },
      sauter() { if (ctx.hote && etat.phase === 'tictac') Object.assign(etat, { avant: null, porteur: voisin(etat, etat.porteur), passages: etat.passages + 1 }); },
    }, a);
  },

  tic(etat, ctx) {
    if (etat.phase !== 'tictac' || ctx.maintenant < etat.boum) return false;
    etat.vies[etat.porteur]--;
    Object.assign(etat, { phase: 'boum', perdant: etat.porteur, avant: null });
    if (!etat.vies[etat.porteur]) etat.sortis.push(etat.porteur);
    return true;
  },

  arriver(etat, j) { etat.joueurs.push({ id: j.id, nom: j.nom }); }, // regarde jusqu'à la prochaine partie

  partir(etat, pid) {
    if (!etat.ordre.includes(pid) || etat.phase === 'fin') return;
    const suite = voisin(etat, pid);
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    delete etat.vies[pid];
    if (etat.porteur === pid) Object.assign(etat, { porteur: suite, avant: null });
    if (etat.avant === pid) etat.avant = null;
    if (vivants(etat).length < 2) finir(etat);
  },

  vainqueurs: (etat) => (etat.gagnant ? [etat.gagnant] : []),

  vue(etat, pid) {
    const { phase, local, joueurs, ordre, vies, theme, porteur, avant, manche, passages, perdant, gagnant, sortis } = etat;
    return { jeu: 'valise', phase, fin: null, local, moi: pid, joueurs, ordre, vies, viesMax: etat.reglages.vies, theme, porteur, avant, manche, passages, perdant, gagnant, sortis, suivant: phase === 'tictac' ? voisin(etat, porteur) : null };
  },
};

const vivants = (etat) => etat.ordre.filter((p) => etat.vies[p] > 0);
function voisin(etat, p) {
  const k = etat.ordre.indexOf(p);
  for (let i = 1; i <= etat.ordre.length; i++) { const q = etat.ordre[(k + i) % etat.ordre.length]; if (etat.vies[q] > 0) return q; }
  return p;
}
function piocher(etat) {
  if (!etat.deck.length) etat.deck = nouveautes([...etat.reglages.perso, ...ideesChoisies('valise', etat.reglages)], etat.vus.slice(-3));
  etat.theme = etat.deck.shift();
  etat.vus.push(etat.theme);
}
function armer(etat) {
  if (vivants(etat).length < 2) return finir(etat);
  if (!(etat.vies[etat.porteur] > 0)) etat.porteur = voisin(etat, etat.porteur);
  piocher(etat);
  return Object.assign(etat, { phase: 'pret', manche: etat.manche + 1, passages: 0, avant: null, boum: null });
}
function finir(etat) { Object.assign(etat, { phase: 'fin', gagnant: vivants(etat)[0] ?? null, boum: null }); }
