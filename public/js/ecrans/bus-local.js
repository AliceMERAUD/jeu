// Où est le bus ? sur un téléphone : chacun découvre son indice en cachette, puis le plateau reste au milieu.
import { html, Relais, Secret, nomDe } from '../ui.js';
import { Carte, EnTete, Final, Plateau } from './bus.js';

/** L'indice et les cases qu'il accepte. */
const Indice = ({ v }) => html`
  <div class="mot-secret"><p>Ton indice secret</p><strong class="long">${v.indice.texte}</strong></div>
  <p class="note">En clair, les cases où le bus peut être d’après toi.</p>
  <${Carte} v=${v} montrer=${v.indice.cases} />`;

export function BusLocal({ vueDe, agir, boutonsFin }) {
  const tous = vueDe(null);
  const { phase, ordre, reste, lus } = tous;
  if (phase === 'fin') return html`<${EnTete} v=${tous} /><div class="corps serre"><${Final} v=${tous}>${boutonsFin}<//></div>`;

  if (phase === 'depart') {
    const qui = ordre.find((p) => !lus.includes(p)), v = vueDe(qui);
    return html`<${EnTete} v=${v} /><div class="corps serre">
      <${Relais} key=${qui} cle=${qui} a=${nomDe(v, qui)} detail="Découvre ton indice. Personne d’autre ne regarde.">
        ${reste[qui] ? html`<${Plateau} v=${v} agir=${(type, a) => agir(qui, type, a)} />` : html`
          <${Indice} v=${v} />
          <footer class="barre-bas"><button class="principal large" onClick=${() => agir(qui, 'lu')}>J’ai retenu mon indice</button></footer>`}
      <//>
    </div>`;
  }

  const { indice, ...v } = vueDe(tous.actif); // plateau public : l'indice du joueur n'y apparaît jamais
  return html`<${EnTete} v=${v} /><div class="corps serre">
    <${Plateau} v=${v} agir=${(type, a) => agir(tous.actif, type, a)}>
      <${Secret} bouton="Revoir mon indice" joueurs=${ordre.map((id) => ({ id, nom: nomDe(v, id) }))} contenu=${(p) => html`<${Indice} v=${vueDe(p)} />`} />
    <//>
  </div>`;
}
