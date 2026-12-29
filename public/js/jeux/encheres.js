// Les enchères du dépôt : on achète des bus aux enchères, puis on les revend au meilleur prix (d'après For Sale).
// 1re partie, à tour de rôle : on monte l'enchère ou on passe. 2e partie, en secret et en même temps : chacun vend un bus.
import { refuser, melanger, entier, faire, presents } from './commun.js';

/** Les 30 bus du dépôt, du pire au meilleur. */
export const BUS = ['Trottinette rouillée', 'Vélo sans selle', 'Caddie à roulettes', 'Tracteur de papi', 'Voiturette de golf', 'Mobylette qui fume', 'Petit train de plage', 'Calèche', 'Camion de glaces', 'Minibus de colo',
  'Bus scolaire', 'Navette d’aéroport', 'Bus de ville', 'Car de vacances', 'Bus de nuit', 'Bus à soufflet', 'Tramway', 'Trolleybus', 'Bus électrique', 'Car grand luxe',
  'Bus à étage', 'Bus des stars', 'Bus-couchettes', 'Bus amphibie', 'Bus-piscine', 'Bus-cinéma', 'Bus volant', 'Bus spatial', 'Bus en or', 'Bus de légende'];
/** Les 30 chèques de la revente, en milliers d'euros : deux de 0, puis deux de chaque de 2 à 15. */
export const CHEQUES = [0, 0, ...Array.from({ length: 14 }, (_, i) => [i + 2, i + 2]).flat()];
/** Argent de départ (en milliers d'euros) et nombre de bus enlevés du jeu, selon le nombre de joueurs. */
export const DEPART = { 3: [18, 6], 4: [18, 2], 5: [14, 0], 6: [14, 0] };

export const encheres = {
  id: 'encheres',
  famille: 'Bluff',
  nom: 'Les enchères du dépôt',
  resume: 'Achetez des bus aux enchères, du vieux tacot au bus de légende, puis revendez-les au meilleur prix. Le plus riche à la fin gagne.',
  min: 3,
  max: 6,
  equipes: false,
  regles: [
    '## Le but',
    'Finir le plus riche. Pour ça, on achète des bus sans trop dépenser, puis on les revend le plus cher possible.',
    '## 1re partie : acheter des bus',
    'Chacun commence avec 18 000 € (14 000 € à 5 ou 6 joueurs). Chaque bus a un numéro, de 1 (la trottinette rouillée) à 30 (le bus de légende). Plus le numéro est grand, mieux il se revendra.',
    'À chaque manche, on met en vente autant de bus que de joueurs : chacun repartira avec un bus.',
    'On joue chacun son tour. À ton tour, tu as deux choix.',
    'Miser : tu proposes plus que la plus haute mise. Puis c’est au suivant.',
    'Passer : tu t’arrêtes pour cette manche. Tu prends tout de suite le plus petit bus qui reste, et tu paies seulement la moitié de ta mise. Si tu n’avais rien misé, c’est gratuit.',
    'Exemple : tu avais misé 4 000 € et tu passes. Tu prends le plus petit bus et tu paies 2 000 €.',
    'On continue jusqu’à ce qu’il ne reste qu’un joueur. Lui prend le plus gros bus et paie toute sa mise. C’est lui qui commence la manche suivante.',
    '## 2e partie : revendre ses bus',
    'Quand tous les bus sont achetés, on les revend. À chaque manche, il y a autant de chèques que de joueurs, de 0 à 15 000 €.',
    'Chacun choisit en secret un de ses bus. Quand tout le monde a choisi, on les montre : le plus gros numéro prend le plus gros chèque, le deuxième prend le deuxième chèque, et ainsi de suite.',
    'Exemple : les chèques sont de 0 €, 6 000 € et 12 000 €. Tu vends le 27, Léa le 14 et Max le 3. Tu gagnes 12 000 €, Léa 6 000 € et Max 0 €.',
    '## Gagner',
    'Quand tous les bus sont revendus, chacun compte ses chèques plus l’argent qui lui reste. Le plus riche gagne. À égalité, c’est celui qui a gardé le plus d’argent.',
    'Astuce : payer très cher un gros bus ne rapporte pas toujours. Ce qui compte, c’est ce que tu gagnes à la fin.',
  ],


  reglages() { return {}; },
  vainqueurs(etat) {
    if (!etat.ordre.length) return [];
    const [premier] = classer(etat), t = total(etat, premier);
    return etat.ordre.filter((p) => total(etat, p) === t && etat.argent[p] === etat.argent[premier]);
  },

  creer(joueurs, reglages, ctx) {
    const n = joueurs.length;
    if (n < 3 || n > 6) refuser('Il faut de 3 à 6 joueurs.');
    const rand = ctx.rand ?? Math.random, [argent, enleves] = DEPART[n];
    const etat = {
      jeu: 'encheres', reglages: {}, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id),
      pioche: melanger(Array.from({ length: 30 }, (_, i) => i + 1), rand).slice(enleves), cheques: melanger(CHEQUES, rand).slice(enleves),
      argent: Object.fromEntries(joueurs.map((j) => [j.id, argent])), bus: Object.fromEntries(joueurs.map((j) => [j.id, []])), gains: Object.fromEntries(joueurs.map((j) => [j.id, []])),
      manche: 0, manches: (30 - enleves) / n, premier: joueurs[0].id, journal: [], fin: null, vus: [],
    };
    mancheAchat(etat);
    return etat;
  },

  /** Robot : il mise tant que l'écart entre les bus vaut le coup, puis revend ses gros bus quand les chèques sont gros. */
  robot(etat, pid, rand = Math.random) {
    if (etat.phase === 'achat' && etat.tour === pid) {
      const haut = Math.max(0, ...Object.values(etat.mises)), ecart = etat.etal.at(-1) - etat.etal[0];
      const limite = Math.min(etat.argent[pid], Math.round(ecart / (3 + rand() * 2)));
      return haut + 1 <= limite ? { type: 'encherir', montant: haut + 1 } : { type: 'passer' };
    }
    if (etat.phase === 'vente' && etat.ventes?.[pid] === undefined && etat.bus[pid]?.length) return { type: 'vendre', bus: busPourCheques(etat.bus[pid], etat.chequesManche, rand) };
    return null;
  },

  agir(etat, pid, a, ctx) {
    faire({
      encherir() {
        aSonTour(etat, pid);
        const m = entier(a.montant, 0, 999, -1), haut = Math.max(0, ...Object.values(etat.mises));
        if (m <= haut) refuser(`Il faut miser plus de ${euros(haut)}.`);
        if (m > etat.argent[pid]) refuser('Tu n’as pas assez d’argent.');
        etat.mises[pid] = m; etat.haut = pid;
        etat.journal.push({ type: 'mise', par: pid, montant: m });
        etat.tour = prochain(etat, pid);
      },
      passer() { aSonTour(etat, pid); passe(etat, pid); },
      vendre() {
        if (etat.phase !== 'vente') refuser('Ce n’est pas le moment de vendre.');
        const n = entier(a.bus, 1, 30, 0);
        if (!etat.bus[pid]?.includes(n)) refuser('Tu n’as pas ce bus.');
        etat.ventes[pid] = n; // on peut changer d'avis tant que tout le monde n'a pas choisi
        verifierVente(etat, ctx);
      },
      forcer() { // l'hôte n'attend plus : on passe à la place de celui qui doit jouer, ou il vend son plus petit bus
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'achat') passe(etat, etat.tour);
        else if (etat.phase === 'vente') { for (const p of etat.ordre) etat.ventes[p] ??= Math.min(...etat.bus[p]); verifierVente(etat, ctx); }
      },
    }, a);
  },

  tic(etat, ctx) {
    const avant = `${etat.phase}${etat.manche}${etat.tour}`;
    if (etat.phase === 'vente' && !etat.local) verifierVente(etat, ctx);
    return `${etat.phase}${etat.manche}${etat.tour}` !== avant;
  },

  arriver(etat, joueur) { etat.joueurs.push({ id: joueur.id, nom: joueur.nom }); }, // on regarde jusqu'à la prochaine partie

  partir(etat, pid, ctx) {
    if (!etat.ordre.includes(pid) || etat.phase === 'fin') return;
    const tour = etat.tour === pid, apres = etat.phase === 'achat' ? prochain(etat, pid) : null;
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    if (etat.ordre.length < 2) { etat.phase = 'fin'; return; }
    if (etat.phase === 'achat') { // ses bus ne sont plus en jeu : on refait la manche sans lui
      etat.encore = etat.encore.filter((p) => p !== pid);
      delete etat.mises[pid];
      if (etat.premier === pid) etat.premier = etat.ordre[0];
      if (etat.encore.length === 1) prendre(etat, etat.encore[0], false);
      else if (tour) etat.tour = apres;
    } else { delete etat.ventes[pid]; verifierVente(etat, ctx); }
  },

  vue(etat, pid) {
    const fini = etat.phase === 'fin';
    return {
      jeu: 'encheres', phase: etat.phase, local: etat.local, joueurs: etat.joueurs, moi: pid, ordre: etat.ordre, manche: etat.manche, manches: etat.manches,
      etal: etat.etal, tour: etat.tour ?? null, mises: etat.mises ?? {}, pris: etat.pris ?? {}, encore: etat.encore ?? [], haut: etat.haut ?? null, cheques: etat.chequesManche ?? [],
      vendu: etat.ventes?.[pid] ?? null, dernier: etat.dernier, journal: etat.journal.slice(-6), fin: null,
      // l'argent de chacun et les bus achetés se voient ; les chèques gagnés restent cachés jusqu'à la fin
      autres: etat.ordre.map((p) => ({ id: p, argent: etat.argent[p], bus: etat.bus[p], vend: etat.ventes?.[p] !== undefined, ...((fini || p === pid) && { gains: etat.gains[p], total: total(etat, p) }) })),
    };
  },
};

export const euros = (k) => (k ? `${k} 000 €` : '0 €');
const total = (etat, p) => etat.argent[p] + etat.gains[p].reduce((s, c) => s + c, 0);
const classer = (etat) => [...etat.ordre].sort((a, b) => total(etat, b) - total(etat, a) || etat.argent[b] - etat.argent[a]);
const prochain = (etat, p) => { const i = etat.ordre.indexOf(p); for (let k = 1; k <= etat.ordre.length; k++) { const q = etat.ordre[(i + k) % etat.ordre.length]; if (etat.encore.includes(q)) return q; } return null; };

function aSonTour(etat, pid) {
  if (etat.phase !== 'achat') refuser('Les enchères sont finies.');
  if (etat.tour !== pid) refuser('Ce n’est pas ton tour.');
}

function mancheAchat(etat) {
  etat.manche++;
  const n = etat.ordre.length;
  Object.assign(etat, { phase: 'achat', etal: etat.pioche.splice(0, n).sort((x, y) => x - y), mises: {}, pris: {}, haut: null, encore: [...etat.ordre], tour: etat.ordre.includes(etat.premier) ? etat.premier : etat.ordre[0] });
}

/** pid passe : il prend le plus petit bus. S'il ne reste qu'un joueur, il prend le plus gros. */
function passe(etat, pid) {
  prendre(etat, pid, true);
  if (etat.phase === 'achat' && etat.encore.length === 1) prendre(etat, etat.encore[0], false);
}

/** pid prend un bus : le plus petit s'il passe (il récupère la moitié de sa mise), le plus gros s'il est le dernier (il paie tout). */
function prendre(etat, pid, passe) {
  const mise = etat.mises[pid] ?? 0, n = passe ? etat.etal.shift() : etat.etal.pop(), paye = passe ? mise - Math.floor(mise / 2) : mise;
  const apres = prochain(etat, pid);
  etat.argent[pid] -= paye; etat.bus[pid].push(n); etat.bus[pid].sort((x, y) => x - y);
  etat.encore = etat.encore.filter((p) => p !== pid); delete etat.mises[pid]; etat.pris[pid] = n;
  etat.journal.push({ type: passe ? 'passe' : 'gagne', par: pid, bus: n, paye });
  if (passe) { if (apres && apres !== pid) etat.tour = apres; return; }
  etat.premier = pid; // le gagnant de la manche ouvre la suivante
  if (etat.pioche.length >= etat.ordre.length) mancheAchat(etat);
  else mancheVente(etat);
}

function mancheVente(etat) {
  const n = etat.ordre.length;
  if (etat.phase === 'achat') etat.manche = 0;
  etat.manche++;
  Object.assign(etat, { phase: 'vente', tour: null, etal: [], mises: {}, encore: [], chequesManche: etat.cheques.splice(0, n).sort((x, y) => x - y), ventes: {} });
}

function verifierVente(etat, ctx) {
  const la = etat.local ? etat.ordre : presents(etat.ordre, ctx);
  if (!la.length || !la.every((p) => etat.ventes[p] !== undefined)) return;
  const vendus = etat.ordre.filter((p) => etat.ventes[p] !== undefined).map((p) => ({ par: p, bus: etat.ventes[p] })).sort((x, y) => y.bus - x.bus), cheques = [...etat.chequesManche].sort((x, y) => y - x);
  etat.dernier = vendus.map((v, i) => {
    const c = cheques[i] ?? 0;
    etat.bus[v.par] = etat.bus[v.par].filter((b) => b !== v.bus); etat.gains[v.par].push(c);
    return { ...v, cheque: c };
  });
  if (etat.ordre.some((p) => etat.bus[p].length)) mancheVente(etat);
  else Object.assign(etat, { phase: 'fin', ventes: {}, chequesManche: [] });
}

/** Pour un robot : un bus d'autant plus gros que les chèques de la manche sont gros. */
export function busPourCheques(bus, cheques, rand = Math.random) {
  const b = [...bus].sort((x, y) => x - y), force = Math.max(0, ...cheques) / 15;
  return b[Math.max(0, Math.min(b.length - 1, Math.floor(force * b.length * (0.6 + rand() * 0.6))))];
}
