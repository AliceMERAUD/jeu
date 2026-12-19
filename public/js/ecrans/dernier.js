// Le dernier arrêt : les 4 lignes de bus, ma main de 10 cartes, et ce qui s'est passé au dernier tour.
import { html, Bandeau, Relais, nomDe, liste, pluriel, useHaut, useState } from '../ui.js';
import { amendes, PLEINE } from '../jeux/dernier.js';

const NOMS_LIGNES = ['A', 'B', 'C', 'D'];

/** Une carte : son numéro et ses amendes (les points rouges). */
export const Carte = ({ n, petite, choisie, onClick, desactive }) => {
  const a = amendes(n), corps = html`<strong>${n}</strong><span class="amendes" aria-hidden="true">${Array.from({ length: a }, (_, i) => html`<i key=${i}></i>`)}</span>`;
  const classe = `carte-arret a${a}${petite ? ' petite' : ''}${choisie ? ' choisie' : ''}`;
  return onClick ? html`<button type="button" class=${classe} aria-pressed=${!!choisie} disabled=${desactive} aria-label=${`${n}, ${pluriel(a, 'amende')}`} onClick=${onClick}>${corps}</button>`
    : html`<span class=${classe} role="img" aria-label=${`${n}, ${pluriel(a, 'amende')}`}>${corps}</span>`;
};

/** Les 4 lignes : jusqu'à 5 cartes, la 6e place est le terminus. */
const Lignes = ({ lignes, neuves = [] }) => html`<div class="lignes-arret">${lignes.map((l, i) => html`<div key=${i} class="ligne-arret">
  <b class=${`badge-ligne l${i}`} aria-label=${`Ligne ${NOMS_LIGNES[i]}`}>${NOMS_LIGNES[i]}</b>
  <div class="cartes">${Array.from({ length: PLEINE }, (_, k) => (l[k] ? html`<${Carte} key=${k} n=${l[k]} petite choisie=${neuves.includes(l[k])} />` : html`<span key=${k} class="place-vide"></span>`))}
    <span class=${'terminus' + (l.length >= PLEINE ? ' plein' : '')} title="La 6e carte ramasse la ligne" aria-hidden="true">6</span></div>
</div>`)}</div>`;

/** Ce qui s'est passé au dernier tour, dans l'ordre où les cartes se sont rangées. */
const Bilan = ({ v }) => v.dernier?.length > 0 && html`<section class="bilan-arret" aria-label="Dernier tour"><h3>Dernier tour</h3><ul>${v.dernier.map((d) => html`<li key=${d.par} class=${d.amendes ? 'aie' : ''}>
  <${Carte} n=${d.n} petite /><span>${d.par === v.moi ? 'Toi' : nomDe(v, d.par)}</span>
  <small>${d.pris.length ? `${d.petite ? 'trop petite : ' : '6e carte : '}ramasse la ligne ${NOMS_LIGNES[d.ligne]}, ${pluriel(d.amendes, 'amende')}` : `ligne ${NOMS_LIGNES[d.ligne]}`}</small>
</li>`)}</ul></section>`;

const Scores = ({ v }) => html`<ul class="scores-arret">${[...v.autres].sort((a, b) => a.amendes - b.amendes).map((a) => html`<li key=${a.id} class=${a.id === v.moi ? 'moi' : ''}>
  <span>${a.id === v.moi ? 'Toi' : nomDe(v, a.id)}</span><small>${v.phase === 'fin' ? '' : a.choisi ? 'a choisi' : 'choisit…'}</small><b>${pluriel(a.amendes, 'amende')}</b></li>`)}</ul>`;

/** Ma main : je touche une carte, puis je la pose. */
function Main({ v, jouer }) {
  const [vise, viser] = useState(null), n = v.main.includes(vise) ? vise : null;
  return html`<section class="main-arret" aria-label="Tes cartes"><h3>Tes cartes</h3>
    <div class="cartes">${v.main.map((c) => html`<${Carte} key=${c} n=${c} choisie=${c === (n ?? v.choix)} onClick=${() => viser(c)} />`)}</div></section>
    <footer class="barre-bas">${v.choix !== null && (n === null || n === v.choix) ? html`<p class="attente">Tu poses le ${v.choix}. Tu peux encore changer.</p>`
      : html`<button class="principal large" disabled=${n === null} onClick=${() => jouer(n)}>${n === null ? 'Choisis une carte' : `Poser le ${n}`}</button>`}</footer>`;
}

const Entete = ({ v, decalage }) => {
  useHaut(`${v.manche}-${v.phase}`);
  return html`<${Bandeau} ligne=${v.phase === 'fin' ? null : `${v.longue ? `Manche ${v.manche}, t` : 'T'}our ${v.tour}/10`} texte=${v.phase === 'fin' ? 'Terminus' : 'Le dernier arrêt'} decalage=${decalage} />`;
};

function Fin({ v, children }) {
  const rang = [...v.autres].sort((a, b) => a.amendes - b.amendes), min = rang[0]?.amendes, g = rang.filter((a) => a.amendes === min);
  return html`<section class="resultat eq0"><h2>${liste(g.map((a) => nomDe(v, a.id)))} ${g.length > 1 ? 'gagnent' : 'gagne'} avec ${pluriel(min ?? 0, 'amende')}</h2>${children}</section>
    <${Bilan} v=${v} /><${Scores} v=${v} />`;
}

export function DernierSalon({ v, jeu, decalage, boutonsFin }) {
  if (v.phase === 'fin') return html`<${Entete} v=${v} decalage=${decalage} /><div class="corps"><${Fin} v=${v}>${boutonsFin}<//></div>`;
  const neuves = (v.dernier ?? []).map((d) => d.n);
  return html`<${Entete} v=${v} decalage=${decalage} /><div class="corps">
    <${Lignes} lignes=${v.lignes} neuves=${neuves} />
    ${v.main ? html`<${Main} key=${`${v.manche}-${v.tour}`} v=${v} jouer=${(n) => jeu('jouer', { n })} />` : html`<p class="attente">Tu regardes : tu joueras à la prochaine partie.</p>`}
    <${Bilan} v=${v} /><${Scores} v=${v} /></div>`;
}

export function DernierLocal({ vueDe, agir, boutonsFin }) {
  const p = vueDe(null);
  if (p.phase === 'fin') return html`<${Entete} v=${p} /><div class="corps"><${Fin} v=${p}>${boutonsFin}<//></div>`;
  const qui = p.ordre.find((id) => !p.autres.find((a) => a.id === id).choisi), v = vueDe(qui), cle = `${p.manche}-${p.tour}-${qui}`;
  return html`<${Entete} v=${v} /><div class="corps">
    ${qui === p.ordre[0] && html`<${Bilan} v=${p} />`}
    <${Relais} key=${cle} cle=${cle} a=${nomDe(p, qui)} detail="Choisis ta carte en secret, puis passe le téléphone.">
      <${Lignes} lignes=${v.lignes} />
      <${Main} key=${cle} v=${v} jouer=${(n) => agir(qui, 'jouer', { n })} />
      <${Scores} v=${v} />
    <//></div>`;
}
