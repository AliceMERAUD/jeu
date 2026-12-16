// Choisir un jeu : d'abord ceux qu'on peut lancer à ce nombre de joueurs, puis ceux où il manque du monde.
import { html, Regles, liste, pluriel, useEffect } from '../ui.js';
import { JEUX, FAMILLES } from '../jeux/index.js';
import { Demo, Icone } from '../images.js';

export const jouable = (jeu, nb) => nb >= jeu.min && nb <= jeu.max;

/** vote : { votes, moi, joueurs } en ligne. Sans « onChoix », toucher un jeu vote pour lui (onVote). */
export function ChoixJeu({ choix, nb, onChoix, onVote, vote }) {
  const tous = Object.values(JEUX), ok = tous.filter((j) => jouable(j, nb));
  const bientot = tous.filter((j) => nb < j.min).sort((a, b) => a.min - b.min), trop = tous.filter((j) => nb > j.max).sort((a, b) => b.max - a.max);
  const electeurs = (id) => (vote ? vote.joueurs.filter((j) => vote.votes[j.id] === id).map((j) => j.nom) : []);
  const carte = (j) => {
    const voix = electeurs(j.id), moi = vote?.votes[vote.moi] === j.id, choisi = choix === j.id;
    const role = onChoix ? { role: 'radio', 'aria-checked': choisi, 'aria-label': j.nom } : { 'aria-pressed': moi, 'aria-label': `Voter pour ${j.nom}` };
    return html`<button key=${j.id} type="button" class=${'carte-jeu' + (choisi ? ' choisi' : '') + (!onChoix && moi ? ' vote' : '')} ...${role} onClick=${() => (onChoix ?? onVote)(j.id)}>
      <${Icone} id=${j.id} /><strong>${j.nom}</strong>
      ${choisi && !onChoix && html`<em>Choix de l’hôte</em>`}
      ${voix.length > 0 ? html`<small class="voix-jeu">${pluriel(voix.length, 'vote')} : ${liste(voix)}</small>` : html`<small>${j.min} à ${j.max} joueurs</small>`}</button>`;
  };
  const ligne = (j, texte) => html`<li key=${j.id}><${Icone} id=${j.id} /><strong>${j.nom}</strong><span>${texte}</span></li>`;
  return html`<div class="choix-jeu" role=${onChoix ? 'radiogroup' : 'group'} aria-label="Jeu">
    ${FAMILLES.map((f) => { const js = ok.filter((j) => j.famille === f); return js.length > 0 && html`<div key=${f}><h3>${f}</h3><div class="cartes-jeux">${js.map(carte)}</div></div>`; })}
    ${bientot.length > 0 && html`<div class="plus-tard"><h3>${ok.length ? 'Il faut être plus nombreux' : 'Il manque du monde'}</h3><ul>${bientot.map((j) => ligne(j, `encore ${j.min - nb}`))}</ul></div>`}
    ${trop.length > 0 && html`<div class="plus-tard"><h3>Vous êtes trop nombreux</h3><ul>${trop.map((j) => ligne(j, `${j.max} au plus`))}</ul></div>`}
  </div>`;
}

/** Le jeu le plus demandé, pour aider l'hôte à trancher. */
export function plusVote(votes) {
  const n = {};
  for (const id of Object.values(votes)) n[id] = (n[id] ?? 0) + 1;
  const max = Math.max(0, ...Object.values(n));
  return max ? { jeux: Object.keys(n).filter((id) => n[id] === max).map((id) => JEUX[id].nom), voix: max } : null;
}

/** Présentation d'un jeu : animation, résumé, règles. */
export const FicheJeu = ({ jeu, id }) => html`<section class="fiche-choisie" id=${id}><h2>${jeu.nom}</h2><p>${jeu.resume}</p><${Demo} id=${jeu.id} /><${Regles} jeu=${jeu} /></section>`;

/** Les règles par-dessus l'écran, avec l'animation. Sert avant la partie comme pendant. */
export function PanneauRegles({ jeu, fermer }) {
  useEffect(() => { const f = (e) => { if (e.key === 'Escape') fermer(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  return html`<div class="par-dessus panneau-regles" role="dialog" aria-label=${`Règles : ${jeu.nom}`}>
    <div class="fiche"><h2>${jeu.nom}</h2><button class="croix" aria-label="Fermer" onClick=${fermer}>×</button></div>
    <p>${jeu.resume}</p><${Demo} id=${jeu.id} /><ol class="suite-regles">${jeu.regles.map((r) => html`<li>${r}</li>`)}</ol>
    <footer class="barre-bas"><button class="principal large" onClick=${fermer}>J’ai compris</button></footer></div>`;
}
