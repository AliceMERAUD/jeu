// Les crédits : qui a créé le Fou du bus, et les jeux de société dont chaque jeu s'inspire.
import { html, useEffect, Retour } from '../ui.js';
import { CREDITS, CREATRICE, GITHUB, CODE } from '../jeux/credits.js';
import { INFOS, Inspire } from './choix.js';
import { Icone } from '../images.js';

export function Credits({ quitter }) {
  useEffect(() => { const f = (e) => { if (e.key === 'Escape') quitter(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const ids = Object.keys(INFOS).filter((id) => CREDITS[id]);
  const originaux = ids.filter((id) => CREDITS[id].jeu), autres = ids.filter((id) => !CREDITS[id].jeu);
  const Ligne = ({ id }) => html`<li key=${id}><${Icone} id=${id} /><div><strong>${INFOS[id].nom}</strong><${Inspire} id=${id} aussi /></div></li>`;
  return html`<main class="credits">
    <div class="haut-page"><${Retour} onClick=${quitter} nom="Retour à l’accueil" /><h1>Crédits</h1></div>
    <section class="createur"><p>Le Fou du bus a été imaginé par</p><strong>${CREATRICE}</strong><p>Des jeux à plusieurs, pour rendre les trajets plus courts.</p>
      <p class="liens-createur"><a href=${GITHUB} target="_blank" rel="noopener">Son GitHub</a><a href=${CODE} target="_blank" rel="noopener">Le code du site</a></p></section>
    <section><h2>Les jeux derrière nos jeux</h2>
      <p>Beaucoup de jeux du bus s’inspirent de jeux que nous adorons. Si l’un d’eux vous plaît ici, offrez-vous l’original : il est encore meilleur en vrai, et c’est la meilleure façon de remercier ses auteurs.</p>
      <ul class="liste-credits">${originaux.map((id) => html`<${Ligne} key=${id} id=${id} />`)}</ul></section>
    <section><h2>Jeux traditionnels et idées maison</h2><ul class="liste-credits">${autres.map((id) => html`<${Ligne} key=${id} id=${id} />`)}</ul></section>
    <section class="petit"><p>Les extraits de musique viennent de Deezer. Le code a été écrit avec l’aide de Claude, une IA d’Anthropic.</p></section>
    <button class="principal large" onClick=${quitter}>Retour à l’accueil</button>
  </main>`;
}
