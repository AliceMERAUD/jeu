// Le classement du salon : les trois premiers en un coup d'œil, et la liste complète en touchant.
import { html, Couronne, pluriel, useEffect } from '../ui.js';
import { classer } from '../jeux/palmares.js';

export const Podium = ({ s, ouvrir }) => s.palmares?.parties > 0 && html`<button type="button" class="podium" aria-label="Voir le classement du salon" onClick=${ouvrir}>
  <span class="titre-podium">Classement du salon</span>
  <span class="marches">${classer(s.joueurs, s.palmares.victoires).filter((j) => j.rang).slice(0, 3).map((j) => html`<span key=${j.id} class="marche" style=${{ flexShrink: j.nom.length < 6 ? 0 : 1 }}><${Couronne} id=${j.id} /><strong>${j.nom}</strong><small>${j.n}</small></span>`)}</span>
</button>`;

export function PanneauPalmares({ s, fermer }) {
  useEffect(() => { const f = (e) => { if (e.key === 'Escape') fermer(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  return html`<div class="par-dessus feuille" role="dialog" aria-label="Classement du salon">
    <div class="fiche"><h2>Classement du salon</h2><button class="croix" aria-label="Fermer" onClick=${fermer}>×</button></div>
    <ol class="classement">${classer(s.joueurs, s.palmares.victoires).map((j) => html`<li key=${j.id} class=${j.rang === 1 ? 'premier' : ''}><span>${j.rang ?? ''}</span><strong>${j.nom}<${Couronne} id=${j.id} /></strong><b>${j.n ? pluriel(j.n, 'victoire') : 'pas encore'}</b></li>`)}</ol>
    <p class="note">Une partie gagnée, une victoire, même à égalité ou en équipe. Les jeux où on gagne tous ensemble ne comptent pas.</p>
  </div>`;
}
