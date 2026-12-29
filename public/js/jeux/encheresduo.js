// Les enchères en duo : deux tables jouent en même temps avec les mêmes bus et les mêmes chèques.
// Chaque équipe de deux a un joueur à chaque table et une seule cagnotte. Entre les enchères et la revente,
// les partenaires peuvent s'échanger jusqu'à 2 bus en secret. L'équipe la plus riche gagne.
import { refuser, melanger, entier, faire, presents } from './commun.js';
import { CHEQUES, DEPART, euros, encheres, busPourCheques } from './encheres.js';

export const TABLES = ['bleue', 'jaune'];
export const MAX_DONS = 2;
const NOMS = ['Les Klaxons', 'Les Phares', 'Les Rétros', 'Les Clignos', 'Les Essuie-glaces', 'Les Pare-chocs'];

export const encheresduo = {
  id: 'encheresduo',
  famille: 'Bluff',
  nom: 'Les enchères en duo',
  resume: 'Les enchères du dépôt par équipes de deux : une table chacun, les mêmes bus, une cagnotte commune et un échange secret avant la revente.',
  min: 6,
  max: 12,
  equipes: false,
  pair: true, // des équipes de deux
  enLigne: true, // deux tables en même temps : un téléphone chacun
  regles: [
    '## Le principe',
    'C’est Les enchères du dépôt, mais par équipes de deux. Il faut être un nombre pair : de 6 à 12 joueurs.',
    'Les partenaires sont tirés au hasard. Il y a deux tables, la bleue et la jaune, et chaque équipe a un joueur à chaque table. Tu ne joues jamais contre ton partenaire.',
    'Les deux tables jouent en même temps, avec les mêmes bus et les mêmes chèques, dans le même ordre.',
    '## La cagnotte commune',
    'Chaque équipe a une seule cagnotte : l’argent des deux partenaires réunis (36 000 € à des tables de 3 ou 4, 28 000 € à des tables de 5 ou 6).',
    'Quand tu mises, cet argent est bloqué pour ton partenaire, jusqu’à la fin de la manche. Exemple : la cagnotte a 20 000 €, ton partenaire mise 6 000 € à sa table. Toi, tu peux miser jusqu’à 14 000 €.',
    'Pendant les enchères, on ne se parle pas et on ne regarde pas l’écran de l’autre. Le seul indice, c’est la cagnotte : si elle fond, ton partenaire se bat pour un gros bus.',
    '## 1re partie : acheter des bus',
    'À chaque table, c’est comme d’habitude. À ton tour, tu mises plus que la plus haute mise, ou tu passes : tu prends le plus petit bus qui reste et tu paies la moitié de ta mise. Le dernier prend le plus gros bus et paie toute sa mise.',
    'Chaque bus garde la couleur de la table où il a été acheté.',
    '## L’échange secret',
    'Quand les deux tables ont fini, tout le monde voit les bus des deux tables. Là, vous pouvez parler entre partenaires.',
    'Chacun peut donner jusqu’à 2 bus à son partenaire, un contre un : vous donnez autant de bus l’un que l’autre. Les autres équipes échangent en même temps, en secret.',
    'Astuce : un bus moyen peut devenir le plus gros à l’autre table. Regroupez vos gros bus là où ils battent tout le monde.',
    '## 2e partie : revendre ses bus',
    'Aux deux tables, les mêmes chèques. Chacun choisit en secret un de ses bus. À chaque table, le plus gros numéro prend le plus gros chèque, et ainsi de suite.',
    'Égalité (deux bus 27 à la même table) : le bus de la couleur de la table gagne.',
    '## Gagner',
    'À la fin, chaque équipe additionne sa cagnotte et tous les chèques des deux partenaires. L’équipe la plus riche gagne. À égalité, celle qui a gardé la plus grosse cagnotte.',
  ],

  reglages() { return {}; },

  /** Robot : il mise avec la cagnotte libre, suit son partenaire à l'échange (autant de bus que lui, ses plus petits), puis revend. */
  robot(etat, pid, rand = Math.random) {
    const e = equipeDe(etat, pid); if (!e) return null;
    if (etat.phase === 'achat') {
      const t = etat.tables[tableDe(etat, pid)];
      if (t.fini || t.tour !== pid) return null;
      const haut = Math.max(0, ...Object.values(t.mises)), ecart = t.etal.at(-1) - t.etal[0], max = (t.mises[pid] ?? 0) + libre(etat, pid);
      const limite = Math.min(max, Math.round(ecart / (3 + rand() * 2)));
      return haut + 1 <= limite ? { type: 'encherir', montant: haut + 1 } : { type: 'passer' };
    }
    if (etat.phase === 'echange') {
      const part = e.joueurs.find((p) => p !== pid), k = (etat.dons[part] ?? []).length;
      if ((etat.dons[pid] ?? []).length !== k) return { type: 'donner', bus: [...etat.bus[pid]].sort((x, y) => x.n - y.n).slice(0, k) };
      return etat.prets[pid] ? null : { type: 'pret' };
    }
    if (etat.phase === 'vente' && !etat.ventes[pid] && etat.bus[pid].length) {
      const n = busPourCheques(etat.bus[pid].map((b) => b.n), etat.chequesManche, rand), b = etat.bus[pid].find((x) => x.n === n);
      return { type: 'vendre', bus: { n: b.n, t: b.t } };
    }
    return null;
  },
  vainqueurs(etat) {
    if (etat.phase !== 'fin') return [];
    const [premiere] = classer(etat);
    return etat.equipes.filter((e) => total(etat, e) === total(etat, premiere) && e.cagnotte === premiere.cagnotte).flatMap((e) => e.joueurs);
  },

  creer(joueurs, reglages, ctx) {
    const n = joueurs.length;
    if (n < 6 || n > 12) refuser('Il faut de 6 à 12 joueurs.');
    if (n % 2) refuser(`Il faut un nombre pair de joueurs : vous êtes ${n}.`);
    const rand = ctx.rand ?? Math.random, m = n / 2, [argent, enleves] = DEPART[m];
    const melange = melanger(joueurs.map((j) => j.id), rand), noms = melanger(NOMS, rand);
    const equipes = Array.from({ length: m }, (_, i) => ({ nom: noms[i], joueurs: [melange[2 * i], melange[2 * i + 1]], cagnotte: 2 * argent }));
    const pioche = melanger(Array.from({ length: 30 }, (_, i) => i + 1), rand).slice(enleves);
    const etat = {
      jeu: 'encheresduo', reglages: {}, local: false, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: melange, equipes,
      tables: [0, 1].map((t) => { const ordre = equipes.map((e) => e.joueurs[t]); return { ordre, pioche: [...pioche], manche: 0, premier: ordre[0], fini: false }; }),
      manches: (30 - enleves) / m, cheques: melanger(CHEQUES, rand).slice(enleves), bus: Object.fromEntries(melange.map((p) => [p, []])), gains: Object.fromEntries(melange.map((p) => [p, []])),
      phase: 'achat', dons: {}, prets: {}, ventes: {}, chequesManche: [], manche: 0, dernier: null, journal: [],
    };
    for (const t of etat.tables) mancheAchat(t);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    faire({
      encherir() {
        const t = aSonTour(etat, pid), m = entier(a.montant, 0, 999, -1), haut = Math.max(0, ...Object.values(t.mises));
        if (m <= haut) refuser(`Il faut miser plus de ${euros(haut)}.`);
        const max = (t.mises[pid] ?? 0) + libre(etat, pid);
        if (m > max) refuser(`La cagnotte n’a pas assez : tu peux miser jusqu’à ${euros(max)}.`);
        t.mises[pid] = m; t.haut = pid; etat.journal.push({ type: 'mise', par: pid, montant: m, table: tableDe(etat, pid) });
        t.tour = prochain(t, pid);
      },
      passer() { const t = aSonTour(etat, pid); passe(etat, t, pid); },
      donner() {
        if (etat.phase !== 'echange') refuser('Ce n’est pas le moment d’échanger.');
        const e = equipeDe(etat, pid); if (!e) refuser('Tu regardes cette partie.');
        if (!Array.isArray(a.bus)) refuser('Choisis des bus.');
        const dons = []; for (const b of a.bus) {
          const x = etat.bus[pid].find((y) => y.n === entier(b?.n, 1, 30, 0) && y.t === entier(b?.t, 0, 1, -1));
          if (!x) refuser('Tu n’as pas ce bus.');
          if (!dons.includes(x)) dons.push(x);
        }
        if (dons.length > MAX_DONS) refuser(`Tu peux donner ${MAX_DONS} bus au plus.`);
        etat.dons[pid] = dons.map(({ n, t }) => ({ n, t }));
        for (const p of e.joueurs) etat.prets[p] = false; // on a changé : chacun redit d'accord
      },
      pret() {
        if (etat.phase !== 'echange') refuser('Ce n’est pas le moment d’échanger.');
        const e = equipeDe(etat, pid); if (!e) refuser('Tu regardes cette partie.');
        if (a.oui === false) { etat.prets[pid] = false; return; }
        const [x, y] = e.joueurs.map((p) => etat.dons[p]?.length ?? 0);
        if (x !== y) refuser('Il faut donner autant de bus l’un que l’autre.');
        etat.prets[pid] = true; verifierEchange(etat);
      },
      vendre() {
        if (etat.phase !== 'vente') refuser('Ce n’est pas le moment de vendre.');
        const b = etat.bus[pid]?.find((y) => y.n === entier(a.bus?.n, 1, 30, 0) && y.t === entier(a.bus?.t, 0, 1, -1));
        if (!b) refuser('Tu n’as pas ce bus.');
        etat.ventes[pid] = { n: b.n, t: b.t }; // on peut changer d'avis tant que tout le monde n'a pas choisi
        verifierVente(etat, ctx);
      },
      forcer() { // l'hôte n'attend plus personne
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'achat') { for (const t of etat.tables) if (!t.fini && t.tour) passe(etat, t, t.tour); }
        else if (etat.phase === 'echange') { for (const e of etat.equipes) if (!e.joueurs.every((p) => etat.prets[p])) for (const p of e.joueurs) { etat.dons[p] = []; etat.prets[p] = true; } verifierEchange(etat); }
        else if (etat.phase === 'vente') { for (const p of etat.ordre) if (etat.bus[p].length) etat.ventes[p] ??= plusPetit(etat.bus[p]); verifierVente(etat, { ...ctx, enLigne: undefined }); }
      },
    }, a);
  },

  tic(etat, ctx) {
    if (etat.phase !== 'vente') return false;
    const avant = `${etat.phase}${etat.manche}`; verifierVente(etat, ctx);
    return `${etat.phase}${etat.manche}` !== avant;
  },

  arriver(etat, joueur) { if (!etat.joueurs.some((j) => j.id === joueur.id)) etat.joueurs.push({ id: joueur.id, nom: joueur.nom }); }, // il regarde

  partir(etat, pid, ctx) { // ses bus restent ; on ne l'attend plus
    if (!etat.ordre.includes(pid) || etat.phase === 'fin') return;
    if (etat.phase === 'achat') { const t = etat.tables[tableDe(etat, pid)]; if (!t.fini && t.tour === pid) passe(etat, t, pid); }
    else if (etat.phase === 'echange') { for (const p of equipeDe(etat, pid).joueurs) { etat.dons[p] = []; etat.prets[p] = true; } verifierEchange(etat); }
    else verifierVente(etat, ctx);
  },

  vue(etat, pid) {
    const e = equipeDe(etat, pid), fini = etat.phase === 'fin', ma = e ? tableDe(etat, pid) : null;
    const voitTout = etat.phase !== 'achat' || !e; // pendant les enchères, on ne voit que sa table
    const table = (i) => {
      const t = etat.tables[i];
      return {
        i, ordre: t.ordre, manche: t.manche, fini: t.fini,
        ...((voitTout || i === ma) && { etal: t.etal, tour: t.tour ?? null, mises: t.mises ?? {}, pris: t.pris ?? {}, encore: t.encore ?? [], haut: t.haut ?? null, bus: Object.fromEntries(t.ordre.map((p) => [p, etat.bus[p]])) }),
      };
    };
    return {
      jeu: 'encheresduo', phase: etat.phase, joueurs: etat.joueurs, moi: pid, ordre: etat.ordre, manches: etat.manches, maTable: ma,
      partenaire: e ? e.joueurs.find((p) => p !== pid) : null, libre: e && etat.phase === 'achat' ? libre(etat, pid) : null,
      equipes: etat.equipes.map((x) => ({
        nom: x.nom, joueurs: x.joueurs, cagnotte: x.cagnotte,
        ...((fini || x === e) && { gains: Object.fromEntries(x.joueurs.map((p) => [p, etat.gains[p]])), total: total(etat, x) }),
        ...(etat.phase === 'echange' && { pret: x.joueurs.every((p) => etat.prets[p]) }),
      })),
      tables: [table(0), table(1)],
      manche: etat.manche, cheques: etat.chequesManche, vendu: etat.ventes[pid] ?? null, vendent: etat.ordre.filter((p) => etat.ventes[p]), dernier: etat.dernier,
      dons: e ? Object.fromEntries(e.joueurs.map((p) => [p, etat.dons[p] ?? []])) : {}, prets: e ? Object.fromEntries(e.joueurs.map((p) => [p, !!etat.prets[p]])) : {},
      journal: etat.journal.filter((j) => j.table === ma).slice(-6), fin: null,
    };
  },
};

export const total = (etat, e) => e.cagnotte + e.joueurs.reduce((s, p) => s + etat.gains[p].reduce((a, c) => a + c, 0), 0);
const classer = (etat) => [...etat.equipes].sort((a, b) => total(etat, b) - total(etat, a) || b.cagnotte - a.cagnotte);
const equipeDe = (etat, pid) => etat.equipes.find((e) => e.joueurs.includes(pid));
export const tableDe = (etat, pid) => (etat.tables[0].ordre.includes(pid) ? 0 : 1);
/** Ce que l'équipe peut encore miser : la cagnotte moins les mises en cours des deux partenaires. */
export const libre = (etat, pid) => { const e = equipeDe(etat, pid); return e.cagnotte - e.joueurs.reduce((s, p) => s + (etat.tables[tableDe(etat, p)].mises?.[p] ?? 0), 0); };
/** À une table, x bat y : plus gros numéro ; à égalité, le bus acheté à cette table. */
export const bat = (x, y, table) => x.n > y.n || (x.n === y.n && x.t === table);
const plusPetit = (bus) => { const b = [...bus].sort((x, y) => x.n - y.n || x.t - y.t)[0]; return { n: b.n, t: b.t }; };
const trier = (bus) => bus.sort((x, y) => x.n - y.n || x.t - y.t);
const prochain = (t, p) => { const i = t.ordre.indexOf(p); for (let k = 1; k <= t.ordre.length; k++) { const q = t.ordre[(i + k) % t.ordre.length]; if (t.encore.includes(q)) return q; } return null; };

function aSonTour(etat, pid) {
  if (etat.phase !== 'achat') refuser('Les enchères sont finies.');
  if (!equipeDe(etat, pid)) refuser('Tu regardes cette partie.');
  const t = etat.tables[tableDe(etat, pid)];
  if (t.fini) refuser('Ta table a fini ses enchères.');
  if (t.tour !== pid) refuser('Ce n’est pas ton tour.');
  return t;
}

function mancheAchat(t) {
  t.manche++;
  Object.assign(t, { etal: t.pioche.splice(0, t.ordre.length).sort((x, y) => x - y), mises: {}, pris: {}, haut: null, encore: [...t.ordre], tour: t.premier });
}

function passe(etat, t, pid) {
  prendre(etat, t, pid, true);
  if (!t.fini && t.encore.length === 1) prendre(etat, t, t.encore[0], false);
}

/** pid prend un bus : le plus petit s'il passe (moitié de sa mise), le plus gros s'il reste le dernier (toute sa mise). */
function prendre(etat, t, pid, passe) {
  const mise = t.mises[pid] ?? 0, n = passe ? t.etal.shift() : t.etal.pop(), paye = passe ? mise - Math.floor(mise / 2) : mise, i = tableDe(etat, pid);
  const apres = prochain(t, pid);
  equipeDe(etat, pid).cagnotte -= paye; etat.bus[pid].push({ n, t: i }); trier(etat.bus[pid]);
  t.encore = t.encore.filter((p) => p !== pid); delete t.mises[pid]; t.pris[pid] = n;
  etat.journal.push({ type: passe ? 'passe' : 'gagne', par: pid, bus: n, paye, table: i });
  if (passe) { if (apres && apres !== pid) t.tour = apres; return; }
  t.premier = pid;
  if (t.pioche.length >= t.ordre.length) mancheAchat(t);
  else {
    Object.assign(t, { fini: true, tour: null, etal: [], encore: [], mises: {} });
    if (etat.tables.every((x) => x.fini)) Object.assign(etat, { phase: 'echange', dons: {}, prets: {} });
  }
}

function verifierEchange(etat) {
  if (!etat.equipes.every((e) => e.joueurs.every((p) => etat.prets[p]))) return;
  for (const e of etat.equipes) { // tous les échanges en même temps
    const [a, b] = e.joueurs, da = etat.dons[a] ?? [], db = etat.dons[b] ?? [];
    if (da.length !== db.length) continue;
    const sans = (bus, dons) => bus.filter((x) => !dons.some((d) => d.n === x.n && d.t === x.t));
    etat.bus[a] = trier([...sans(etat.bus[a], da), ...db]); etat.bus[b] = trier([...sans(etat.bus[b], db), ...da]);
    etat.echanges ??= []; etat.echanges.push({ equipe: e.nom, donnes: { [a]: da, [b]: db } });
  }
  mancheVente(etat);
}

function mancheVente(etat) {
  if (!etat.ordre.some((p) => etat.bus[p].length)) { Object.assign(etat, { phase: 'fin', ventes: {}, chequesManche: [] }); return; }
  etat.manche++;
  Object.assign(etat, { phase: 'vente', chequesManche: etat.cheques.splice(0, etat.tables[0].ordre.length).sort((x, y) => x - y), ventes: {} });
}

function verifierVente(etat, ctx) {
  const doivent = etat.ordre.filter((p) => etat.bus[p].length), la = presents(doivent, ctx);
  if (!la.length || !la.every((p) => etat.ventes[p])) return;
  const cheques = [...etat.chequesManche].sort((x, y) => y - x);
  etat.dernier = etat.tables.map((t, i) => t.ordre.filter((p) => etat.ventes[p]).map((p) => ({ par: p, bus: etat.ventes[p] }))
    .sort((x, y) => (bat(x.bus, y.bus, i) ? -1 : 1)).map((v, k) => {
      const c = cheques[k] ?? 0;
      etat.bus[v.par] = etat.bus[v.par].filter((b) => !(b.n === v.bus.n && b.t === v.bus.t)); etat.gains[v.par].push(c);
      return { ...v, cheque: c };
    }));
  mancheVente(etat);
}

/** Un seul jeu dans la liste : chacun pour soi de 3 à 6, en duo de 7 à 12 (ou à 6 si on le choisit). */
const enDuo = (e) => e?.jeu === 'encheresduo', moteur = (e) => (enDuo(e) ? encheresduo : encheres);
export const SEUIL_DUO = 7;
export const encheresTous = {
  ...encheres,
  max: 12,
  maxLocal: 6, // le duo se joue chacun sur son téléphone
  pair: (nb) => nb >= SEUIL_DUO, // en duo, il faut un nombre pair
  grand: { des: SEUIL_DUO, combien: 'De 7 à 12 joueurs, en duo, chacun son téléphone', resume: encheresduo.resume, regles: encheresduo.regles, demo: 'encheresduo' },
  regles: [...encheres.regles, '## À plus de 6 joueurs', 'Au-delà de 6, le jeu passe en duo : équipes de deux, deux tables, une cagnotte par équipe et un échange secret. Les règles du duo s’affichent quand vous êtes 7 ou plus.'],
  reglages: (r = {}) => ({ duo: r.duo === true }),
  creer(joueurs, reglages, ctx) {
    const n = joueurs.length, duo = n >= SEUIL_DUO || (n === 6 && reglages?.duo === true && !ctx.local);
    if (duo && ctx.local) refuser('À plus de 6, c’est la version en duo : jouez chacun sur son téléphone.');
    return duo ? encheresduo.creer(joueurs, {}, ctx) : encheres.creer(joueurs, {}, ctx);
  },
  agir: (e, ...r) => moteur(e).agir(e, ...r),
  tic: (e, ...r) => moteur(e).tic?.(e, ...r) ?? false,
  arriver: (e, ...r) => moteur(e).arriver(e, ...r),
  partir: (e, ...r) => moteur(e).partir(e, ...r),
  vue: (e, ...r) => moteur(e).vue(e, ...r),
  vainqueurs: (e) => moteur(e).vainqueurs(e),
  robot: (e, ...r) => moteur(e).robot(e, ...r),
};
