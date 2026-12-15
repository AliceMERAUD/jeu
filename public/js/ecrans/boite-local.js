// La boîte à gants sur un téléphone : le téléphone est la boîte, on se la passe pour de vrai.
import { html, Relais, Secret, nomDe } from '../ui.js';
import { Cachette, EnTete, Enquete, Final, Memo, Ouvrir, Questions } from './boite.js';

export function BoiteLocal({ vueDe, agir, boutonsFin }) {
  const tous = vueDe(null), { phase, chauffeur, ordre, tient, rang } = tous, c = nomDe(tous, chauffeur);
  const corps = {
    cachette: () => html`<${Relais} key="c" cle="c" a=${c} detail="Tu es le chauffeur. Prépare ta boîte à gants en secret.">
      <${Cachette} v=${vueDe(chauffeur)} agir=${(t, a) => agir(chauffeur, t, a)} /><//>`,
    passage: () => html`<${Relais} key=${rang} cle=${rang} a=${nomDe(tous, tient)} bouton="Ouvrir la boîte" detail="Voici la boîte à gants. Ouvre-la sans que personne ne voie.">
      <${Ouvrir} v=${vueDe(tient)} agir=${(t, a) => agir(tient, t, a)} /><//>`,
    retour: () => html`<${Relais} key="r" cle="r" a=${c} bouton="Compter mes tickets" detail="La boîte te revient, chauffeur. Regarde ce qu’il manque.">
      <${Memo} v=${vueDe(chauffeur)} />
      <footer class="barre-bas"><button class="principal large" onClick=${() => agir(chauffeur, 'enquete')}>Commencer l’enquête</button></footer><//>`,
    enquete: () => html`
      <p class="note">${c}, garde le téléphone et interroge tout le monde à voix haute.</p>
      <${Enquete} v=${tous} accuser=${(qui) => agir(chauffeur, 'accuser', { qui })} />
      <${Secret} bouton="Revoir mon secret" joueurs=${[chauffeur, ...ordre].map((id) => ({ id, nom: nomDe(tous, id) }))} contenu=${(p) => html`<${Memo} v=${vueDe(p)} />`} />
      <${Questions} />`,
    fin: () => html`<${Final} v=${tous}>${boutonsFin}<//>`,
  }[phase];
  return html`<${EnTete} v=${tous} decalage=${0} /><div class="corps aere">${corps()}</div>`;
}
