// Les paroles du bus : on lit le début d'un passage de chanson, il faut écrire la suite. Chacun a 2 jokers par partie.
import { refuser, entier, melanger, presents, faire, meilleurs } from './commun.js';
import { propre, distance, phonetique } from './texte.js';
import { CHANSONS } from './chansons.js';

export const POINTS_PAROLES = { juste: 3, presque: 1 };
export const JOKERS = { lettres: 'Les premières lettres', moitie: 'Un mot sur deux' };

export const paroles = {
  id: 'paroles',
  famille: 'Ambiance',
  nom: 'Les paroles du bus',
  resume: 'Le début d’une chanson s’affiche : écris la suite des paroles. Deux jokers pour t’aider.',
  min: 2,
  max: 16,
  equipes: false,
  ajouts: { bouton: 'Ajouter', label: 'Ton passage de chanson', exemple: 'Artiste - Titre : vers / vers / vers à trouver', quoi: 'chanson' },
  regles: [
    '## Le principe',
    'Le début d’un passage de chanson s’affiche. À toi d’écrire le vers qui suit, de mémoire.',
    'Chacun son téléphone : chacun écrit sa réponse en secret. Un seul téléphone : chantez la suite à voix haute, puis on regarde la réponse.',
    'Un extrait de 30 secondes de la chanson passe au début de chaque manche, pour avoir la mélodie en tête. Attention : c’est Deezer qui choisit le moment de l’extrait, ce n’est pas forcément le passage affiché. Il faut du réseau ; sans réseau, on joue sans musique.',
    '## Les points',
    `Tous les mots justes : ${POINTS_PAROLES.juste} points. Au moins la moitié des mots : ${POINTS_PAROLES.presque} point. Les petites fautes d’orthographe sont acceptées.`,
    '## Les 2 jokers',
    'Chacun a 2 jokers pour toute la partie, un de chaque :',
    '« Les premières lettres » montre la première lettre de chaque mot, et combien il y en a.',
    '« Un mot sur deux » montre un mot sur deux.',
    'Un seul téléphone : les 2 jokers sont pour tout le groupe.',
    '## Les chansons',
    'Le jeu contient des chansons traditionnelles. Vous pouvez ajouter les vôtres dans le salon, sous la forme « Artiste - Titre : vers / vers / vers à trouver ». Le dernier vers est celui à trouver. Avec l’artiste et le titre, le jeu retrouve le bon extrait.',
  ],

  reglages(r = {}) {
    return { manches: entier(r.manches, 3, 15, 8), duree: entier(r.duree, 20, 90, 45), son: r.son !== false, tous: r.tous === true, perso: (Array.isArray(r.perso) ? r.perso : []).map((t) => propre(t, 140)).filter((t) => passage(t)).slice(0, 60) };
  },

  creer(joueurs, reglages, ctx) {
    const s = this.reglages(reglages);
    const perso = melanger(s.perso.map(passage), ctx.rand), tout = melanger(CHANSONS, ctx.rand).map((c) => tirer(c, ctx.rand));
    const etat = {
      jeu: 'paroles', reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id),
      paquet: [...perso, ...tout], manche: 0, total: s.manches, points: {}, jokers: {}, historique: [], phase: 'ecriture', fin: null,
    };
    nouvelle(etat, ctx);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    faire({
      repondre() {
        if (etat.phase !== 'ecriture' || etat.local) refuser('Trop tard, la réponse est affichée.');
        if (!etat.ordre.includes(pid)) refuser('Tu regardes cette partie.');
        const texte = propre(a.texte, 200);
        if (!texte) refuser('Écris la suite d’abord.');
        etat.reponses[pid] = texte;
        verifier(etat, ctx);
      },
      joker() {
        if (etat.phase !== 'ecriture') refuser('Les jokers, c’est avant la réponse.');
        if (!JOKERS[a.sorte]) refuser('Ce joker n’existe pas.');
        const qui = etat.local ? 'groupe' : pid, mes = (etat.jokers[qui] ??= {});
        if (!etat.local && !etat.ordre.includes(pid)) refuser('Tu regardes cette partie.');
        if (mes[a.sorte]) refuser('Tu as déjà utilisé ce joker.');
        mes[a.sorte] = etat.manche;
      },
      reveler() { if (etat.phase === 'ecriture') { if (!etat.local && !ctx.hote) refuser('Seul l’hôte peut révéler.'); corriger(etat); } },
      attribuer() { // un seul téléphone : qui a trouvé (re-toucher pour annuler)
        if (etat.phase !== 'resultat' || !etat.local || !etat.ordre.includes(a.qui)) return;
        const deja = etat.trouves[a.qui];
        etat.trouves[a.qui] = !deja;
        etat.points[a.qui] = (etat.points[a.qui] ?? 0) + (deja ? -POINTS_PAROLES.juste : POINTS_PAROLES.juste);
      },
      suivant() { if (etat.phase === 'resultat' && a.manche === etat.manche) nouvelle(etat, ctx); },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'ecriture') corriger(etat); else if (etat.phase === 'resultat') nouvelle(etat, ctx);
      },
    }, a);
  },

  passage: (etat) => (etat.phase === 'resultat' && !etat.local ? { type: 'suivant', manche: etat.manche } : null),

  tic(etat, ctx) {
    if (etat.phase !== 'ecriture' || etat.local) return false;
    if (ctx.maintenant >= etat.fin) corriger(etat); else verifier(etat, ctx);
    return etat.phase !== 'ecriture';
  },

  arriver(etat, j) { if (!etat.joueurs.some((x) => x.id === j.id)) etat.joueurs.push({ id: j.id, nom: j.nom }); if (!etat.ordre.includes(j.id)) etat.ordre.push(j.id); },
  partir(etat, pid, ctx) {
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    if (!etat.ordre.length) etat.phase = 'fin'; else if (etat.phase === 'ecriture' && !etat.local) verifier(etat, ctx);
  },

  vainqueurs: (etat) => (etat.phase === 'fin' ? meilleurs(etat.ordre, etat.points) : []),

  vue(etat, pid) {
    const { phase, fin, local, joueurs, ordre, manche, total, points } = etat, c = etat.courant;
    const qui = local ? 'groupe' : pid, mes = etat.jokers[qui] ?? {};
    const v = { jeu: 'paroles', phase, fin, local, moi: pid, joueurs, ordre, manche, total, points, son: etat.reglages.son, tous: etat.reglages.tous };
    if (c) Object.assign(v, { titre: c.titre, avant: c.avant, nbMots: mots(c.vers).length, jokers: Object.fromEntries(Object.keys(JOKERS).map((k) => [k, mes[k] ? (mes[k] === manche ? 'ici' : 'pris') : 'libre'])) });
    if (c && phase === 'ecriture') Object.assign(v, { aide: aide(c.vers, mes, manche), maReponse: etat.reponses[pid] ?? null, ontRepondu: Object.keys(etat.reponses) });
    if (phase === 'resultat') Object.assign(v, { vers: c.vers, notes: etat.notes, trouves: etat.trouves });
    if (phase === 'fin') v.historique = etat.historique;
    return v;
  },
};

/** « Titre : vers / vers / vers à trouver » → un passage, ou null s'il ne va pas. */
export function passage(texte) {
  const t = propre(texte, 140), i = t.indexOf(':'), titre = i > 0 && i < 60 ? t.slice(0, i).trim() : 'Votre chanson', corps = i > 0 && i < 60 ? t.slice(i + 1) : t;
  const lignes = corps.split('/').map((l) => l.trim()).filter(Boolean);
  if (lignes.length < 2 || mots(lignes.at(-1)).length < 2) return null;
  return { titre, avant: lignes.slice(0, -1).slice(-3), vers: lignes.at(-1), perso: true };
}

/** Un passage dans une chanson : 1 à 3 vers affichés, puis le vers à trouver (au moins 3 mots, pas déjà affiché). */
export function tirer(c, rand = Math.random) {
  const possibles = c.lignes.map((l, i) => i).filter((i) => i >= 1 && mots(c.lignes[i]).length >= 3 && !c.lignes.slice(Math.max(0, i - 3), i).some((x) => simple(x) === simple(c.lignes[i])));
  const i = possibles.length ? possibles[Math.floor(rand() * possibles.length)] : c.lignes.length - 1;
  return { titre: c.titre, avant: c.lignes.slice(Math.max(0, i - 3), i), vers: c.lignes[i] };
}

const sansAccent = (s) => s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '');
/** Les mots d'un vers, en minuscules sans accent : « J’ai du bon tabac » → j, ai, du, bon, tabac. */
export const mots = (t) => sansAccent(String(t)).split(/[^a-z0-9]+/).filter(Boolean);
const simple = (t) => mots(t).join(' ');
const pareil = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && distance(a, b) <= 1) || (a.length >= 3 && phonetique(a) === phonetique(b) && phonetique(a).length >= 2);

/** Quels mots du vers sont dans la réponse, dans l'ordre (plus longue suite commune). */
export function comparer(vers, reponse) {
  const a = mots(vers), b = mots(reponse), n = a.length, m = b.length, t = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = pareil(a[i], b[j]) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const bons = new Array(n).fill(false);
  for (let i = 0, j = 0; i < n && j < m;) { if (pareil(a[i], b[j]) && t[i][j] === t[i + 1][j + 1] + 1) { bons[i] = true; i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++; }
  const justes = bons.filter(Boolean).length, points = justes === n ? POINTS_PAROLES.juste : justes * 2 >= n ? POINTS_PAROLES.presque : 0;
  return { bons, justes, points };
}

/** Ce que les jokers montrent : un trou par mot (« _ »), avec la première lettre ou le mot entier. */
function aide(vers, mes, manche) {
  const lettres = mes.lettres === manche, moitie = mes.moitie === manche;
  if (!lettres && !moitie) return null;
  return String(vers).split(/\s+/).filter(Boolean).map((m, i) => {
    if (moitie && i % 2 === 0) return m;
    const l = [...m].find((x) => /\p{L}|\d/u.test(x)) ?? '';
    return lettres ? l + '_'.repeat(Math.max(1, [...m].filter((x) => /\p{L}|\d/u.test(x)).length - 1)) : '_'.repeat(Math.max(2, [...m].length));
  }).join(' ');
}

function nouvelle(etat, ctx) {
  if (etat.manche >= etat.total) { Object.assign(etat, { phase: 'fin', fin: null, courant: null }); return; }
  if (!etat.paquet.length) etat.paquet = melanger(CHANSONS, ctx.rand).map((c) => tirer(c, ctx.rand));
  etat.manche++;
  Object.assign(etat, { courant: etat.paquet.shift(), reponses: {}, notes: {}, trouves: {}, phase: 'ecriture', fin: etat.local ? null : ctx.maintenant + etat.reglages.duree * 1000 });
}

function verifier(etat, ctx) {
  const la = presents(etat.ordre, ctx);
  if (la.length && la.every((p) => etat.reponses[p])) corriger(etat);
}

function corriger(etat) {
  const c = etat.courant;
  if (!etat.local) for (const p of etat.ordre) {
    const r = etat.reponses[p] ?? '', n = r ? comparer(c.vers, r) : { bons: mots(c.vers).map(() => false), justes: 0, points: 0 };
    etat.notes[p] = { texte: r, ...n };
    if (n.points) etat.points[p] = (etat.points[p] ?? 0) + n.points;
  }
  etat.historique.push({ titre: c.titre, vers: c.vers });
  Object.assign(etat, { phase: 'resultat', fin: null });
}
