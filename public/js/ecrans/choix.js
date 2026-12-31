// Choisir un jeu, et lire ses règles.
import { html, pluriel, useEffect, useState } from '../ui.js';
import { CREDITS, de } from '../jeux/credits.js';
import { JEUX, FAMILLES, jouable, selon, combien, surUnTelephone } from '../jeux/index.js';
import { REGLES } from '../jeux/killer.js';
import { REGLES as REGLES_BINGO } from '../jeux/bingo.js';
import { Demo, Icone } from '../images.js';

export { jouable, selon, combien };

/** Les jeux qui tournent en fond pendant tout le trajet. Ils se lancent à part. */
const EN_FOND = {
  trajet: {
    id: 'trajet', nom: 'Le pari du trajet', min: 2, max: 16, fond: true,
    resume: 'Lancez-le au départ, il tourne en fond pendant que vous jouez à autre chose. Chacun a 100 jetons pour parier sur l’heure d’arrivée, sur le gagnant du prochain jeu ou sur vos propres paris.',
    regles: ['Le premier à donner une réponse a la meilleure cote. Les suivants qui disent pareil gagnent de moins en moins.', 'On peut arriver en cours de route, mais miser tard rapporte moins.', 'Plus il y a de monde sur un pari, plus il rapporte : jusqu’au double.', 'Un pari que vous inventez ne rapporte qu’à partir de 3 parieurs. Sinon, les mises sont rendues.', 'À l’arrivée, celui qui a le plus de jetons gagne le trajet.'],
  },
  bingo: { id: 'bingo', nom: 'Bingo de la fenêtre', min: 2, max: 16, fond: true, resume: 'Chacun a une grille de choses à voir dehors ou dans le bus. Il tourne en fond pendant tout le trajet : chaque ligne complète est un bingo.', regles: REGLES_BINGO },
  killer: { id: 'killer', nom: 'Le killer du bus', min: 3, max: 16, fond: true, resume: 'Chacun a une cible et une mission secrète à lui faire faire, l’air de rien, pendant tout le trajet et au milieu des autres jeux.', regles: REGLES },
};
const TOUS = [...FAMILLES.flatMap((f) => Object.values(JEUX).filter((j) => j.famille === f)), ...Object.values(EN_FOND)];
export const INFOS = Object.fromEntries(TOUS.map((j) => [j.id, j]));
export const NB_JEUX = TOUS.length;

/** Un picto et un nom. petit : ce qu'on écrit dessous. ferme : on ne peut pas y jouer, mais on peut lire ses règles. */
export const Tuile = ({ jeu, onJeu, petit, ferme, choisi, voix = [] }) => html`<button type="button" class=${'tuile-jeu' + (ferme ? ' ferme' : '') + (choisi ? ' choisi' : '')} aria-label=${[jeu.nom, petit, choisi && 'choisi par l’hôte', voix.length && `${pluriel(voix.length, 'vote')} : ${voix.join(', ')}`].filter(Boolean).join(', ')} onClick=${() => onJeu(jeu.id, !ferme)}>
  <${Icone} id=${jeu.id} /><span>${jeu.nom}${petit && html`<small>${petit}</small>`}</span>${voix.length > 0 && html`<b>${voix.length}</b>`}</button>`;

/** Tous les jeux d'un coup. nb : le nombre de joueurs, pour griser ceux qui ne vont pas. onJeu(id, jouable). voix(id) : qui a voté pour lui. */
export const GrilleJeux = ({ nb, onJeu, choisi, voix, fond, local, robots }) => html`<nav class="grille-jeux" aria-label="Les jeux">${TOUS.filter((j) => (fond || !j.fond) && (!local || j.fond || surUnTelephone(j))).sort((a, b) => robots ? !!b.robot - !!a.robot : 0).map((j) => {
  const sansRobots = robots && !j.robot && !j.fond, sansReseau = j.reseau && navigator.onLine === false; // les jeux de musique ont besoin du réseau
  const ok = (nb === undefined || jouable(j, nb)) && !(local && (j.enLigne || (j.maxLocal && nb > j.maxLocal))) && !sansRobots && !sansReseau;
  return html`<${Tuile} key=${j.id} jeu=${j} onJeu=${onJeu} ferme=${!ok} choisi=${choisi === j.id} voix=${voix?.(j.id)} petit=${robots && j.robot && ok ? 'avec robots' : ok ? null : sansReseau ? 'il faut du réseau' : sansRobots ? 'sans robots' : local && (j.enLigne || (j.maxLocal && nb > j.maxLocal)) ? 'chacun son tél.' : j.duo && nb < j.min ? `2, ou dès ${j.min}` : nb < j.min ? `dès ${j.min}` : `${j.max} max`} />`;
})}</nav>`;

/** Le jeu le plus demandé, pour aider l'hôte à trancher. */
export function plusVote(votes) {
  const n = {};
  for (const id of Object.values(votes)) n[id] = (n[id] ?? 0) + 1;
  const max = Math.max(0, ...Object.values(n));
  return max ? { jeux: Object.keys(n).filter((id) => n[id] === max).map((id) => JEUX[id].nom), voix: max } : null;
}


/** Le jeu de société dont il s'inspire, mis en avant sur chaque fiche. */
export function Inspire({ id, aussi }) {
  const c = CREDITS[id];
  if (!c) return null;
  return html`<p class="inspire">${c.libre ? c.libre : html`D’après ${c.avant ? `${c.avant} ` : ''}<b>${c.jeu}</b>${c.par ? `, ${de(c.par)}${c.par}` : ''}${c.chez ? ` (${c.chez})` : ''}.`}${aussi && c.aussi ? ` ${c.aussi}` : ''}</p>`;
}

/** La page d'un jeu : l'animation d'abord, puis son nom. */
export const FicheJeu = ({ jeu: brut, nb }) => { const jeu = selon(brut, nb); return html`<${Demo} id=${jeu.demo ?? jeu.id} /><div class="titre-jeu"><h1>${jeu.nom}</h1><p>${jeu.combien ?? (jeu.demo ? 'À 2 joueurs, en équipe' : combien(jeu))}. ${jeu.resume}</p><${Inspire} id=${brut.id} /></div>`; };

/** Les règles, dans une feuille qui monte du bas. L'animation d'abord, le texte complet juste derrière.
 *  jeu : null pour la liste de tous les jeux. ecrit : ouvrir directement le texte. action : { texte, faire } pour le gros bouton. */
/** Les règles écrites, coupées en parties : une ligne « ## Titre » en ouvre une. */
const parties = (regles) => regles.reduce((t, r) => { if (r.startsWith('## ')) t.push({ titre: r.slice(3), l: [] }); else (t.at(-1) ?? t[t.push({ titre: null, l: [] }) - 1]).l.push(r); return t; }, []);

export function PanneauRegles({ jeu: depart, fermer, ecrit = false, action, note, nb }) {
  const [id, ouvrir] = useState(depart?.id ?? null), [texte, lire] = useState(ecrit), jeu = selon(INFOS[id], nb), a = action?.(jeu) ?? null;
  useEffect(() => { const f = (e) => { if (e.key === 'Escape') fermer(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const tete = (titre) => html`<div class="fiche"><h2>${titre}</h2><button class="croix" aria-label="Fermer" onClick=${fermer}>×</button></div>`;
  if (!jeu) return html`<div class="par-dessus feuille" role="dialog" aria-label="Tous les jeux">${tete('Tous les jeux')}<${GrilleJeux} nb=${nb} fond onJeu=${ouvrir} /></div>`;
  return html`<div key=${`${id}${texte}`} class="par-dessus feuille" role="dialog" aria-label=${`Règles : ${jeu.nom}`}>
    ${tete(jeu.nom)}
    ${texte ? parties(jeu.regles).map(({ titre, l }, i) => html`${titre && html`<h3 key=${`t${i}`} class="titre-regles">${titre}</h3>`}<ol key=${i} class=${'suite-regles' + (titre && l.length < 2 ? ' seule' : '')}>${l.map((r) => html`<li>${r}</li>`)}</ol>`) : html`<${Demo} id=${jeu.demo ?? jeu.id} /><p class="note">${jeu.combien ?? (jeu.demo ? 'À 2 joueurs, en équipe' : combien(jeu))}. ${jeu.resume}</p>`}<${Inspire} id=${id} aussi=${texte} />${note?.(jeu)}
    <footer class="barre-bas">${a ? html`<button class="principal large" onClick=${a.faire}>${a.texte}</button>` : html`<button class="principal large" onClick=${fermer}>J’ai compris</button>`}
      ${!ecrit && html`<button class="lien" onClick=${() => lire(!texte)}>${texte ? 'Revoir l’animation' : 'Règles détaillées'}</button>`}
      ${!depart && html`<button class="lien" onClick=${() => { lire(false); ouvrir(null); }}>Voir un autre jeu</button>`}</footer></div>`;
}
