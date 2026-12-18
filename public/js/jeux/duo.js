// Sens interdit à deux : la version coopérative, quand on n'est que deux (d'après Codenames Duet).
// 25 mots. Chacun voit ses couleurs à lui : 9 mots verts à faire trouver à l'autre, 3 sens interdits, le reste neutre.
// Les deux grilles se recoupent : 15 mots verts en tout, à trouver ensemble en 9 tours.
import { refuser, entier, melanger, paquet } from './commun.js';
import { propre, tropProche } from './texte.js';

/** Les 25 cases : [ma couleur, la sienne]. v vert, n neutre, x sens interdit. 3 verts communs, 15 verts en tout. */
const CASES = [
  ...Array(3).fill('vv'), ...Array(5).fill('vn'), 'vx', ...Array(5).fill('nv'), 'xv', 'xx', 'xn', 'nx', ...Array(7).fill('nn'),
];
export const VERTS = 15;

export const reglesDuo = [
  '## Le but',
  'Vous jouez ensemble, à deux. Retrouvez les 15 mots verts cachés dans la grille avant la fin du trajet, sans jamais toucher un sens interdit.',
  '## Ce que tu vois',
  'La grille a 25 mots. Tu vois tes couleurs à toi : en vert, les 9 mots que l’autre doit trouver grâce à tes indices. En rouge, 3 sens interdits. Le reste est neutre.',
  'L’autre a ses propres couleurs, différentes des tiennes. Certains mots sont verts pour vous deux. Ne montre pas ton écran !',
  '## Comment on joue',
  'À tour de rôle, l’un donne un indice : un seul mot et un chiffre, par exemple « plage 2 ». Le mot ne doit pas être dans la grille.',
  'L’autre touche les mots qu’il pense verts, un par un. Ce sont les couleurs de celui qui a donné l’indice qui comptent.',
  'Vert : bravo, il continue s’il veut. Neutre : le tour s’arrête. Sens interdit : vous avez perdu tous les deux.',
  'On peut s’arrêter quand on veut, après au moins un mot. Chaque indice prend un des 9 tours du trajet.',
  'Un mot neutre pour l’un peut être vert pour l’autre : il reste en jeu. Une petite pastille dit pour qui il est neutre.',
  '## Gagner',
  'Les 15 mots verts trouvés avant la fin du 9e tour : vous gagnez ensemble. Sinon, le bus est arrivé avant vous.',
  'Quand tous tes mots verts sont trouvés, tu ne donnes plus d’indice : c’est l’autre qui continue jusqu’au bout.',
];
export const resumeDuo = 'Chacun voit des mots verts différents. Donnez-vous des indices pour trouver les 15 mots verts en 9 tours, sans toucher un sens interdit.';

export function creerDuo(joueurs, s, ctx) {
  const rand = ctx.rand ?? Math.random, mots = [];
  for (const m of paquet(s, ctx.vus, rand)) {
    if (!mots.some((x) => tropProche(x, m) || tropProche(m, x))) mots.push(m);
    if (mots.length === 25) break;
  }
  if (mots.length < 25) refuser('Pas assez de mots pour la grille. Ajoutez des thèmes.');
  const cases = melanger(CASES, rand);
  return {
    jeu: 'pieges', mode: 'duo', reglages: s, local: !!ctx.local,
    joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), duo: joueurs.map((j) => j.id),
    mots, cles: [cases.map((c) => c[0]), cases.map((c) => c[1])],
    trouves: [], neutres: [[], []], donneur: Math.floor(rand() * 2), tour: 1, tours: 9,
    phase: 'indice', indice: null, essais: 0, historique: [], issue: null, fin: null, vus: mots,
  };
}

const camp = (etat, pid) => etat.duo.indexOf(pid);
const reste = (etat, k) => etat.cles[k].filter((c, i) => c === 'v' && !etat.trouves.includes(i)).length;

function finirTour(etat) {
  etat.historique.at(-1).fin = true;
  if (etat.tour >= etat.tours) return terminer(etat, { type: 'temps' });
  etat.tour++;
  const autre = 1 - etat.donneur;
  if (reste(etat, autre)) etat.donneur = autre; // celui qui n'a plus de mot vert à faire trouver ne donne plus d'indice
  Object.assign(etat, { phase: 'indice', indice: null, essais: 0 });
}

function terminer(etat, issue) {
  Object.assign(etat, { phase: 'fin', issue, fin: null });
}

export function agirDuo(etat, pid, a, ctx) {
  const k = camp(etat, pid), donne = k === etat.donneur;
  const actions = {
    indice() {
      if (etat.phase !== 'indice') refuser('Trop tard, la partie a avancé.');
      if (!donne && !etat.local) refuser('Ce n’est pas à toi de donner l’indice.');
      let mot = null, n = null;
      if (!etat.local || a.mot) {
        const m = /^(.+?)\s+(\d)$/.exec(propre(a.mot, 40));
        if (!m || /\s/.test(m[1])) refuser('Un seul mot, puis un chiffre. Par exemple : plage 2');
        mot = m[1]; n = Number(m[2]);
        const proche = etat.mots.find((x, i) => !etat.trouves.includes(i) && (tropProche(mot, x) || tropProche(x, mot)));
        if (proche) refuser(`« ${mot} » est trop proche de « ${proche} », un mot de la grille.`);
      }
      etat.indice = { mot, n };
      etat.historique.push({ donneur: etat.duo[etat.donneur], indice: etat.indice, choix: [] });
      etat.phase = 'devine';
    },
    toucher() {
      if (etat.phase !== 'devine') refuser('Attends l’indice.');
      if (donne && !etat.local) refuser('C’est à l’autre de toucher les mots.');
      const i = entier(a.i, 0, 24, -1);
      if (i < 0 || etat.trouves.includes(i)) refuser('Ce mot est déjà trouvé.');
      if (etat.neutres[etat.donneur].includes(i)) refuser('Ce mot est neutre pour celui qui donne l’indice.');
      const c = etat.cles[etat.donneur][i];
      etat.essais++;
      etat.historique.at(-1).choix.push({ i, c });
      if (c === 'x') return terminer(etat, { type: 'interdit', i, mot: etat.mots[i] });
      if (c === 'n') { etat.neutres[etat.donneur].push(i); return finirTour(etat); }
      etat.trouves.push(i);
      if (etat.trouves.length >= VERTS) terminer(etat, { type: 'gagne' });
    },
    stop() {
      if (etat.phase !== 'devine' || (donne && !etat.local)) return;
      if (!etat.essais) refuser('Touche au moins un mot avant de t’arrêter.');
      finirTour(etat);
    },
    forcer() { // l'hôte débloque une partie figée : on passe le tour
      if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
      if (etat.phase !== 'fin') { if (etat.phase === 'indice') etat.historique.push({ donneur: etat.duo[etat.donneur], indice: { mot: null, n: null }, choix: [] }); finirTour(etat); }
    },
  };
  if (k < 0 && !etat.local) refuser('Tu regardes cette partie.');
  (Object.hasOwn(actions, a?.type) ? actions[a.type] : () => refuser('Action inconnue.'))();
}

export function partirDuo(etat, pid) {
  if (camp(etat, pid) >= 0 && etat.phase !== 'fin') terminer(etat, { type: 'parti' });
}

export function vueDuo(etat, pid) {
  const k = camp(etat, pid), fini = etat.phase === 'fin';
  return {
    jeu: 'pieges', mode: 'duo', phase: etat.phase, local: etat.local, joueurs: etat.joueurs, moi: pid, duo: etat.duo,
    mots: etat.mots, cle: k >= 0 ? etat.cles[k] : null, autre: fini ? etat.cles : null, camp: k,
    trouves: etat.trouves, neutres: etat.neutres, donneur: etat.duo[etat.donneur], devineur: etat.duo[1 - etat.donneur],
    tour: etat.tour, tours: etat.tours, indice: etat.indice, essais: etat.essais, issue: etat.issue,
    historique: etat.historique.map(({ donneur, indice, choix }) => ({ donneur, indice, choix: choix.map(({ i }) => i) })),
    reglages: { ...etat.reglages, perso: undefined, themes: undefined }, fin: null, verts: VERTS,
  };
}
