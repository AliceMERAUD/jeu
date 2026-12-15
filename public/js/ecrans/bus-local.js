// Où est le bus ? sur un téléphone qu'on se passe : chacun joue son tour en cachette, puis tout le monde voit la carte.
import { html, Relais, nomDe } from '../ui.js';
import { Carte, EnTete, Evenement, Final, Jeton, Plateau } from './bus.js';

export function BusLocal({ vueDe, agir, boutonsFin }) {
  const tous = vueDe(null);
  const { phase, manche, ordre, reste, journal } = tous;
  if (phase === 'fin') return html`<${EnTete} v=${tous} /><div class="corps serre"><${Final} v=${tous}>${boutonsFin}<//></div>`;

  if (phase === 'bilan') {
    const suivant = ordre[(ordre.indexOf(tous.actif) + 1) % ordre.length];
    const k = journal.findLastIndex((e) => e.type !== 'croix'); // l'action du tour, puis la croix éventuelle
    const tour = journal.slice(k);
    return html`<${EnTete} v=${tous} /><div class="corps serre">
      <p class="note">Posez le téléphone au milieu, tout le monde peut regarder.</p>
      <${Carte} v=${tous} recent=${tour[0].case} />
      <div class="bilan">${tour.map((e) => html`<${Evenement} v=${tous} e=${e} />`)}</div>
      <div class="joueurs-bus">${ordre.map((p) => html`<span key=${p} class="qui"><${Jeton} v=${tous} id=${p} />${nomDe(tous, p)}</span>`)}</div>
      <footer class="barre-bas"><button class="principal large" onClick=${() => agir(tous.actif, 'suivant')}>Au tour de ${nomDe(tous, suivant)}</button></footer>
    </div>`;
  }

  const qui = phase === 'depart' ? ordre.find((p) => reste[p]) : tous.actif;
  const cle = phase === 'depart' ? `d-${qui}` : `${manche}-${qui}`;
  const v = vueDe(qui);
  return html`<${EnTete} v=${v} /><div class="corps serre">
    <${Relais} key=${cle} cle=${cle} a=${nomDe(v, qui)} detail=${phase === 'depart' ? 'Découvre ton indice et pose ta première croix, sans montrer l’écran.' : 'C’est ton tour. Ne montre pas ton indice.'}>
      <${Plateau} v=${v} agir=${(type, a) => agir(qui, type, a)} />
    <//>
  </div>`;
}
