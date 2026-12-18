// Les arrêts dans l'ordre : chacun son téléphone, ses numéros secrets, et une pile commune.
import { html, Bandeau, nomDe, liste, pluriel, useHaut } from '../ui.js';

const Vies = ({ v }) => html`<div class="etat-arrets">
  <p aria-label=${pluriel(v.vies, 'vie')}><span class="coeurs" aria-hidden="true">${'♥'.repeat(v.vies)}</span> ${v.vies > 1 ? 'vies' : 'vie'}</p>
  <p>${pluriel(v.freins, 'frein')}</p></div>`;

/** La pile commune : le dernier numéro en grand, les précédents dessous. */
function Pile({ v }) {
  const dernier = v.pile.findLast((c) => !c.rate && !c.frein), trace = v.pile.filter((c) => c !== dernier);
  return html`<div class="pile-arrets" aria-live="polite">
    <p class="haut-pile">${dernier ? html`<small>Dernier arrêt posé</small><strong>${dernier.n}</strong><small>par ${nomDe(v, dernier.par)}</small>` : html`<small>La pile est vide</small><strong>·</strong><small>Le plus petit numéro commence</small>`}</p>
    ${trace.length > 0 && html`<ol class="trace-arrets">${trace.map((c, i) => html`<li key=${i} class=${c.rate ? 'rate' : c.frein ? 'freine' : ''}>${c.n}</li>`)}</ol>`}</div>`;
}

/** Ce qui vient de se passer : une erreur, un frein, un niveau réussi. */
function Nouvelle({ v }) {
  const d = v.dernier;
  if (!d) return null;
  if (d.reussi && v.phase === 'pret') return html`<p class="nouvelle-arrets oui" role="status">Niveau ${d.reussi} réussi !${d.bonus ? ` Vous gagnez ${d.bonus === 'vie' ? 'une vie' : 'un frein'}.` : ''}</p>`;
  if (d.type === 'erreur') { const qui = [...new Set(d.trop.map((t) => t.par))]; return html`<p class="nouvelle-arrets non" role="status">Trop tôt ! ${liste(qui.map((p) => `${nomDe(v, p)} avait ${liste(d.trop.filter((t) => t.par === p).map((t) => `le ${t.n}`))}`))}. Une vie en moins.</p>`; }
  if (d.type === 'frein') return html`<p class="nouvelle-arrets" role="status">Coup de frein : ${liste(d.montres.map((m) => `${m.n} (${nomDe(v, m.par)})`))} retirés.</p>`;
  return null;
}

const Autres = ({ v }) => html`<ul class="autres-arrets">${v.autres.map((a) => html`<li key=${a.id} class=${(a.id === v.moi ? 'moi' : '') + (v.phase === 'pret' && a.pret ? ' pret' : '') + (a.frein ? ' frein' : '')}>
  <span>${a.id === v.moi ? 'Toi' : nomDe(v, a.id)}</span><b aria-label=${pluriel(a.reste, 'numéro')}>${Array.from({ length: Math.min(a.reste, 12) }, (_, i) => html`<i key=${i}></i>`)}${a.reste > 12 ? `+${a.reste - 12}` : ''}</b>
  <small>${v.phase === 'pret' ? (a.pret ? 'prêt' : '…') : a.frein ? 'frein' : pluriel(a.reste, 'numéro')}</small></li>`)}</ul>`;

export function ArretsSalon({ v, jeu, decalage, boutonsFin }) {
  useHaut(`${v.niveau}${v.phase}`);
  const moi = v.autres.find((a) => a.id === v.moi), main = v.main ?? [], freine = moi?.frein;
  if (v.phase === 'fin') {
    const titre = { gagne: `Gagné ! Les ${v.max} niveaux, tous ensemble`, perdu: `Plus de vie : arrêt au niveau ${v.niveau} sur ${v.max}`, parti: 'Partie arrêtée : il ne reste qu’un joueur' }[v.issue];
    return html`<${Bandeau} texte="Terminus" decalage=${decalage} /><div class="corps"><section class=${'resultat ' + (v.issue === 'gagne' ? 'eq0' : 'nul')}><h2>${titre}</h2><${Nouvelle} v=${v} />${boutonsFin}</section><${Pile} v=${v} /></div>`;
  }
  const bas = v.phase === 'pret'
    ? html`<p class="note">Regardez-vous, respirez. Quand tout le monde est prêt, c’est parti, sans parler.</p><button class="principal large" disabled=${!main.length || moi?.pret} onClick=${() => jeu('pret', { niveau: v.niveau })}>${moi?.pret ? 'Tu es prêt' : 'Prêt'}</button>`
    : html`${main.length ? html`<button class="principal large geant poser-arret" onClick=${() => jeu('poser', { n: main[0] })}><small>Poser mon</small>${main[0]}</button>` : html`<p class="attente">Tu as tout posé. Attends les autres, sans rien dire.</p>`}
      <button class=${'simple large' + (freine ? ' actif' : '')} disabled=${!v.freins} onClick=${() => jeu('frein')}>${!v.freins ? 'Plus de frein' : freine ? `Frein demandé (${v.autres.filter((a) => a.frein).length}/${v.autres.length})` : 'Proposer le frein'}</button>`;
  return html`<${Bandeau} ligne=${`${v.niveau}/${v.max}`} texte=${v.phase === 'pret' ? 'Prêts ?' : 'Sans parler'} decalage=${decalage} />
    <div class="corps"><${Vies} v=${v} /><${Nouvelle} v=${v} />
      ${v.phase === 'pret' ? html`<div class="pile-arrets"><p class="haut-pile"><small>Niveau ${v.niveau}</small><strong>${pluriel(v.niveau, 'numéro')}</strong><small>chacun${v.bonus ? `, ${v.bonus === 'vie' ? 'une vie' : 'un frein'} à gagner` : ''}</small></p></div>` : html`<${Pile} v=${v} />`}
      <${Autres} v=${v} />
      ${main.length > 0 && html`<div class="main-arrets"><p class="note">Tes numéros</p><ol>${main.map((n, i) => html`<li key=${n} class=${i ? '' : 'prochain'}>${n}</li>`)}</ol></div>`}
      ${!v.main && html`<p class="note">Tu regardes cette partie.</p>`}
      ${v.main && html`<footer class="barre-bas">${bas}</footer>`}</div>`;
}
