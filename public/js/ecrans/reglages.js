import { html, duree, pluriel } from '../ui.js';
import { CATEGORIES, TOUS_LES_MOTS } from '../jeux/mots.js';
import { JEUX } from '../jeux/index.js';

const Curseur = ({ nom, v, min, max, pas = 1, dire = String, onChange }) => html`<label class="curseur">
  <span>${nom}</span><output>${dire(v)}</output>
  <input type="range" min=${min} max=${max} step=${pas} value=${v} onInput=${(e) => onChange(Number(e.target.value))} />
</label>`;

const Case = ({ nom, aide, v, onChange }) => html`<label class="case">
  <input type="checkbox" checked=${v} onChange=${(e) => onChange(e.target.checked)} />
  <span><strong>${nom}</strong><small>${aide}</small></span>
</label>`;

export const ChoixJeu = ({ choix, onChange }) => html`<div class="segments" role="radiogroup" aria-label="Jeu">
  ${Object.values(JEUX).map((j) => html`<button key=${j.id} type="button" role="radio" aria-checked=${choix === j.id} onClick=${() => onChange(j.id)}>${j.nom}</button>`)}
</div>`;

export function Reglages({ jeu, r, onChange, local }) {
  const mettre = (cle) => (v) => onChange({ [cle]: v });
  const sansChrono = (s) => (s ? duree(s) : 'sans chrono');
  const theme = (id) => onChange({ themes: r.themes.includes(id) ? r.themes.filter((t) => t !== id) : [...r.themes, id] });
  const nb = r.themes?.length ? CATEGORIES.filter((c) => r.themes.includes(c.id)).reduce((n, c) => n + c.mots.length, 0) : TOUS_LES_MOTS.length;

  return html`<section class="reglages">
    <h2>Réglages</h2>
    ${jeu === 'pieges' ? html`
      <${Curseur} nom="Temps pour choisir les pièges" v=${r.tempsPieges} min=${30} max=${180} pas=${15} dire=${duree} onChange=${mettre('tempsPieges')} />
      <${Curseur} nom="Temps pour faire deviner" v=${r.tempsDevine} min=${30} max=${300} pas=${15} dire=${duree} onChange=${mettre('tempsDevine')} />
      <${Curseur} nom="Nombre de mots pièges" v=${r.nbPieges} min=${3} max=${8} onChange=${mettre('nbPieges')} />
      <${Curseur} nom="Manches par équipe" v=${r.manches} min=${1} max=${10} onChange=${mettre('manches')} />
      ${!local && html`
        <${Case} nom="Arbitre automatique" v=${r.arbitre} onChange=${mettre('arbitre')}
          aide="Un piège écrit sans faute arrête la manche tout seul. Sinon, c’est aux piégeurs de le voir." />
        <${Case} nom="On parle à voix haute" v=${r.oral} onChange=${mettre('oral')}
          aide="Vous êtes côte à côte : les piégeurs peuvent signaler un mot entendu, et le meneur dire que c’est trouvé." />`}
    ` : jeu === 'bus' ? html`
      <${Curseur} nom="Croix posées par chacun au départ" v=${r.depart} min=${0} max=${2} onChange=${mettre('depart')} />
      ${!local && html`<${Curseur} nom="Temps par tour" v=${r.tempsTour} min=${0} max=${180} pas=${15} dire=${sansChrono} onChange=${mettre('tempsTour')} />`}
      <${Case} nom="Mode difficile" v=${r.difficile} onChange=${mettre('difficile')}
        aide="Ajoute les indices à l’envers, comme « Il n’est ni en ville ni en forêt ». 60 indices possibles au lieu de 32." />
    ` : jeu === 'boite' ? html`
      <${Curseur} nom="Jokers en plus pour le chauffeur" v=${r.jokers} min=${0} max=${2} onChange=${mettre('jokers')} />
      <${Curseur} nom="Temps d’enquête" v=${r.tempsEnquete} min=${0} max=${900} pas=${60} dire=${sansChrono} onChange=${mettre('tempsEnquete')} />
    ` : html`
      <${Curseur} nom="Nombre de cartes" v=${r.cartes} min=${5} max=${13} onChange=${mettre('cartes')} />
      ${!local && html`
        <${Curseur} nom="Temps pour écrire un indice" v=${r.tempsIndices} min=${0} max=${180} pas=${15} dire=${sansChrono} onChange=${mettre('tempsIndices')} />
        <${Curseur} nom="Temps pour répondre" v=${r.tempsReponse} min=${0} max=${180} pas=${15} dire=${sansChrono} onChange=${mettre('tempsReponse')} />`}
    `}
    ${r.themes && html`<details class="themes">
      <summary>Mots : ${r.themes.length ? pluriel(r.themes.length, 'thème') : 'tous les thèmes'}, ${nb + r.perso.length} mots</summary>
      <div class="puces">
        ${CATEGORIES.map((c) => html`<button key=${c.id} type="button" aria-pressed=${r.themes.includes(c.id)} onClick=${() => theme(c.id)}>${c.nom}</button>`)}
      </div>
      <p class="note">Aucun thème choisi : on joue avec tout.</p>
      <label for="perso">Vos mots à vous, séparés par des virgules</label>
      <textarea id="perso" rows="3" placeholder="prénoms, profs, private jokes…"
        onChange=${(e) => onChange({ perso: e.target.value.split(/[,\n]/) })}>${r.perso.join(', ')}</textarea>
    </details>`}
  </section>`;
}

export const Resume = ({ jeu, r }) => html`<p class="note">${jeu === 'pieges'
  ? `${pluriel(r.manches, 'manche')} par équipe, ${r.nbPieges} pièges, ${duree(r.tempsPieges)} pour piéger, ${duree(r.tempsDevine)} pour deviner.`
  : jeu === 'bus' ? `${r.difficile ? 'Mode difficile' : 'Mode normal'}, ${r.tempsTour ? duree(r.tempsTour) + ' par tour' : 'sans chrono'}.`
    : jeu === 'boite' ? `Enquête ${r.tempsEnquete ? `de ${duree(r.tempsEnquete)}` : 'sans chrono'}${r.jokers ? `, ${pluriel(r.jokers, 'joker')} en plus` : ''}.`
    : `${r.cartes} cartes, ${r.tempsIndices ? duree(r.tempsIndices) + ' par indice' : 'indices sans chrono'}.`}</p>`;
