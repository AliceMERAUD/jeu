// Mouton mouton : écrire la même réponse que son voisin, puis décider de mettre la cagnotte à l'abri.
import { html, Saisie, liste, nomDe, pluriel } from '../ui.js';
import { Ecran, Suivant } from './commun.js';

const cadre = (v, decalage, corps) => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `${v.carte}/${v.total}`}
  texte=${{ reponse: 'Mouton mouton', revele: 'Pareil ?', fin: 'Terminus' }[v.phase]} etape=${v.phase + v.carte}>${corps}<//>`;
const noms = (v, e) => liste(e.joueurs.map((p) => (p === v.moi ? 'Toi' : nomDe(v, p))));
const Question = ({ v }) => html`<p class="question-mouton">${v.question}</p>`;
const Score = ({ e }) => html`<span class="score-mouton"><b>${e.abri}</b> à l’abri${e.pot ? html`, <b>${e.pot}</b> en jeu` : ''}</span>`;

/** Les équipes, la mienne en premier. */
const rangees = (v) => [...v.equipes].sort((a, b) => (b.i === v.monEquipe) - (a.i === v.monEquipe));

function Equipe({ v, e, jeu, local }) {
  const mienne = e.i === v.monEquipe, ok = local ? e.pareil : e.ok, jeSuis = local || mienne, combien = e.joueurs.length;
  return html`<li class=${'equipe-mouton' + (mienne ? ' mienne' : '') + (ok ? ' ok' : local ? '' : ' rate')}>
    <p class="qui">${noms(v, e)} <${Score} e=${e} /></p>
    ${!local && html`<div class="reponses-mouton">${e.joueurs.map((p) => html`<span key=${p}><small>${p === v.moi ? 'Toi' : nomDe(v, p)}</small><strong>${e.reponses[p] || '—'}</strong></span>`)}</div>`}
    ${local ? html`<div class="deux-boutons"><button type="button" class=${ok ? 'principal' : 'simple'} aria-pressed=${!!ok} onClick=${() => jeu('pareil', { equipe: e.i })}>${ok ? 'Pareil !' : 'C’était pareil ?'}</button>
        ${ok && html`<button type="button" class="simple" aria-pressed=${e.abriChoix.length > 0} onClick=${() => jeu('abri', { equipe: e.i })}>${e.abriChoix.length ? 'À l’abri ✓' : 'Mettre à l’abri'}</button>`}</div>
        <p class="note">${ok ? `La cagnotte passe à ${e.pot + 1}${e.abriChoix.length ? ' et sera mise à l’abri.' : '. Elle reste en jeu.'}` : e.pot ? `Si ce n’était pas pareil, la cagnotte de ${e.pot} est perdue.` : 'Touchez « Pareil » si vous avez dit la même chose.'}</p>`
      : ok ? html`<p class="verdict">Pareil ! La cagnotte passe à ${e.pot + 1}.</p>
        ${jeSuis && html`<button type="button" class=${e.abriChoix.includes(v.moi) ? 'principal' : 'simple'} aria-pressed=${e.abriChoix.includes(v.moi)} onClick=${() => jeu('abri')}>${e.abriChoix.includes(v.moi) ? 'À l’abri ✓' : 'Mettre à l’abri'}</button>
          <p class="note">${e.abriChoix.length}/${combien} ${combien > 1 ? 'veulent' : 'veut'} mettre à l’abri. Il faut tout le monde, sinon vous continuez.</p>`}`
        : html`<p class="verdict">${e.pot ? `Différent… la cagnotte de ${e.pot} est perdue.` : 'Différent.'}</p>
        ${jeSuis && html`<button type="button" class="simple" aria-pressed=${e.pareilPar.includes(v.moi)} onClick=${() => jeu('pareil')}>${e.pareilPar.includes(v.moi) ? 'C’est pareil ✓' : 'En fait, c’est pareil'}</button>
          ${e.pareilPar.length > 0 && html`<p class="note">${e.pareilPar.length}/${combien} disent que c’est pareil. Il faut tout le monde.</p>`}`}`}
  </li>`;
}

function Classement({ v }) {
  const r = [...v.equipes].sort((a, b) => b.abri + b.pot - (a.abri + a.pot));
  return html`<ul class="classement-mouton">${r.map((e) => html`<li key=${e.i} class=${e.i === v.monEquipe ? 'moi' : ''}><span>${noms(v, e)}</span><${Score} e=${e} /></li>`)}</ul>`;
}

function Fin({ v, children }) {
  const r = [...v.equipes].sort((a, b) => b.abri - a.abri), max = r[0]?.abri ?? 0, g = r.filter((e) => e.abri === max && max > 0);
  return html`<section class="resultat bon"><h2>${!g.length ? 'Aucun point à l’abri…' : g.length === 1 ? `${noms(v, g[0])} ${g[0].joueurs.includes(v.moi) ? 'gagnez' : 'gagnent'} avec ${pluriel(max, 'point')} !` : `Égalité à ${pluriel(max, 'point')} : ${g.map((e) => noms(v, e)).join(' / ')}`}</h2>${children}</section><${Classement} v=${v} />`;
}

export function MoutonSalon({ v, jeu, decalage, boutonsFin, salon }) {
  const hote = salon.hote === salon.moi, mienne = v.equipes[v.monEquipe];
  return cadre(v, decalage, {
    reponse: () => html`${mienne ? html`<p class="partenaire-mouton">Ton équipe : <b>${noms(v, mienne)}</b>. Écris la même chose !</p>` : html`<p class="attente">Tu regardes : les équipes sont déjà faites.</p>`}
      <${Question} v=${v} /><p class="attente">${v.maReponse ? `Ta réponse : « ${v.maReponse} ». Tu peux encore changer.` : 'Sans parler à ton partenaire !'}</p>
      <ul class="suivi-mouton">${v.equipes.map((e) => html`<li key=${e.i}>${noms(v, e)} : ${e.ontRepondu}/${e.joueurs.length}</li>`)}</ul>
      <footer class="barre-bas">${mienne && html`<${Saisie} key=${v.carte} auto label="Ta réponse" max=${60} bouton="Valider" onEnvoi=${(texte) => { jeu('repondre', { texte }); }} />`}
        ${hote && html`<button class="simple large" onClick=${() => jeu('reveler')}>Révéler</button>`}</footer>`,
    revele: () => html`<${Question} v=${v} /><ul class="equipes-mouton">${rangees(v).map((e) => html`<${Equipe} key=${e.i} v=${v} e=${e} jeu=${jeu} />`)}</ul>
      <footer class="barre-bas"><${Suivant} v=${v} onClick=${() => jeu('suivant', { carte: v.carte })}>${v.carte < v.total ? 'Carte suivante' : 'Voir le classement'}<//></footer>`,
    fin: () => html`<${Fin} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

export function MoutonLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), un = v.ordre[0], faire = (type, a) => agir(un, type, a);
  return cadre(v, 0, {
    reponse: () => html`<${Question} v=${v} /><p class="note">Chaque équipe compte « 3, 2, 1 » et dit sa réponse à voix haute, en même temps. Les équipes : ${v.equipes.map((e) => noms(v, e)).join(' · ')}.</p>
      <footer class="barre-bas"><button class="principal large" onClick=${() => faire('reveler')}>C’est dit !</button></footer>`,
    revele: () => html`<${Question} v=${v} /><p class="note">Touchez les équipes qui ont dit pareil. Elles peuvent mettre leur cagnotte à l’abri.</p>
      <ul class="equipes-mouton">${v.equipes.map((e) => html`<${Equipe} key=${e.i} v=${v} e=${e} jeu=${faire} local />`)}</ul>
      <footer class="barre-bas"><button class="principal large" onClick=${() => faire('suivant', { carte: v.carte })}>${v.carte < v.total ? 'Carte suivante' : 'Voir le classement'}</button></footer>`,
    fin: () => html`<${Fin} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}
