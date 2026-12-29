// Le voisin de siège : écrire la même réponse que son voisin, puis décider de composter ses tickets.
import { html, Saisie, liste, nomDe, pluriel, useState } from '../ui.js';
import { Ecran, Suivant } from './commun.js';

const cadre = (v, decalage, corps) => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `${v.carte}/${v.total}`}
  texte=${{ reponse: { serie: '4 à la suite', expression: 'Expression à compléter' }[v.sorte] ?? 'Le voisin de siège', revele: 'Pareil ?', fin: 'Terminus' }[v.phase]} etape=${v.phase + v.carte}>${corps}<//>`;
const noms = (v, e) => liste(e.joueurs.map((p) => (p === v.moi ? 'Toi' : nomDe(v, p))));
const Question = ({ v }) => v.sorte === 'serie'
  ? html`<ol class="question-mouton serie-mouton">${v.lignes.map((l, k) => html`<li key=${k}>${l}</li>`)}</ol>`
  : html`<p class=${'question-mouton' + (v.sorte === 'expression' ? ' expression-mouton' : '')}>${v.question}</p>`;

/** « 4 à la suite » : les quatre fins d'un coup. On garde ce qui est écrit, pour pouvoir changer. */
function SaisieSerie({ v, jeu }) {
  const [t, ecrire] = useState(() => v.lignes.map((_, k) => v.maReponse?.[k] ?? ''));
  const pret = t.every((x) => x.trim());
  return html`<form class="saisie-serie" onSubmit=${(ev) => { ev.preventDefault(); if (pret) jeu('repondre', { textes: t.map((x) => x.trim()) }); }}>
    ${v.lignes.map((l, k) => html`<label key=${k}><span>${l}</span><input value=${t[k]} maxlength="60" autocomplete="off" aria-label=${`Fin de « ${l} »`} autofocus=${k === 0}
      onInput=${(ev) => ecrire(t.map((x, j) => (j === k ? ev.target.value : x)))} enterkeyhint=${k < 3 ? 'next' : 'send'} /></label>`)}
    <button class="principal large" disabled=${!pret}>${v.maReponse ? 'Changer mes fins' : 'Valider les quatre'}</button></form>`;
}

/** Ce que chacun a écrit : une ligne, ou les quatre lignes de « 4 à la suite » avec ✓ / ✗. */
function Reponses({ v, e }) {
  const qui = (p) => (p === v.moi ? 'Toi' : nomDe(v, p));
  if (v.sorte !== 'serie') return html`<div class="reponses-mouton">${e.joueurs.map((p) => html`<span key=${p}><small>${qui(p)}</small><strong>${e.reponses[p]?.[0] || '—'}</strong></span>`)}</div>`;
  return html`<ol class="serie-reponses">${v.lignes.map((l, k) => html`<li key=${k} class=${e.lignesOk[k] ? 'ok' : 'rate'}><small>${l}</small>
    <span>${e.joueurs.map((p) => html`<strong key=${p} title=${qui(p)}>${e.reponses[p]?.[k] || '—'}</strong>`)}</span><b aria-label=${e.lignesOk[k] ? 'pareil' : 'différent'}>${e.lignesOk[k] ? '✓' : '✗'}</b></li>`)}</ol>`;
}
const Score = ({ e }) => html`<span class="score-mouton"><b>${e.abri}</b> ${e.abri > 1 ? 'compostés' : 'composté'}${e.pot ? html`, <b>${e.pot}</b> en poche` : ''}</span>`;

/** Les équipes, la mienne en premier. */
const rangees = (v) => [...v.equipes].sort((a, b) => (b.i === v.monEquipe) - (a.i === v.monEquipe));

function Equipe({ v, e, jeu, local }) {
  const mienne = e.i === v.monEquipe, ok = local ? e.pareil : e.ok, jeSuis = local || mienne, combien = e.joueurs.length;
  return html`<li class=${'equipe-mouton' + (mienne ? ' mienne' : '') + (ok ? ' ok' : local ? '' : ' rate')}>
    <p class="qui">${noms(v, e)} <${Score} e=${e} /></p>
    ${!local && html`<${Reponses} v=${v} e=${e} />`}
    ${local ? html`<div class="deux-boutons"><button type="button" class=${ok ? 'principal' : 'simple'} aria-pressed=${!!ok} onClick=${() => jeu('pareil', { equipe: e.i })}>${ok ? 'Pareil !' : 'C’était pareil ?'}</button>
        ${ok && html`<button type="button" class="simple" aria-pressed=${e.abriChoix.length > 0} onClick=${() => jeu('abri', { equipe: e.i })}>${e.abriChoix.length ? 'Composté ✓' : 'Composter'}</button>`}</div>
        <p class="note">${ok ? `${pluriel(e.pot + v.gain, 'ticket')} en poche${e.abriChoix.length ? ', qui seront compostés.' : '. Ils restent en jeu.'}` : e.pot ? `Si ce n’était pas pareil, ${e.pot > 1 ? `les ${e.pot} tickets en poche s’envolent` : 'le ticket en poche s’envole'}.` : v.gain > 1 ? 'Touchez « Pareil » si vos quatre fins étaient les mêmes.' : 'Touchez « Pareil » si vous avez dit la même chose.'}</p>`
      : ok ? html`<p class="verdict">Pareil ! ${pluriel(e.pot + v.gain, 'ticket')} en poche.</p>
        ${jeSuis && html`<button type="button" class=${e.abriChoix.includes(v.moi) ? 'principal' : 'simple'} aria-pressed=${e.abriChoix.includes(v.moi)} onClick=${() => jeu('abri')}>${e.abriChoix.includes(v.moi) ? 'Composté ✓' : 'Composter'}</button>
          <p class="note">${e.abriChoix.length}/${combien} ${combien > 1 ? 'veulent' : 'veut'} composter. Il faut tout le monde, sinon vous continuez.</p>`}`
        : html`<p class="verdict">${e.pot ? `Différent… ${e.pot > 1 ? `les ${e.pot} tickets en poche s’envolent` : 'le ticket en poche s’envole'}.` : 'Différent.'}</p>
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
  return html`<section class="resultat bon"><h2>${!g.length ? 'Aucun ticket composté…' : g.length === 1 ? `${noms(v, g[0])} ${g[0].joueurs.includes(v.moi) ? 'gagnez' : 'gagnent'} avec ${pluriel(max, 'ticket')} !` : `Égalité à ${pluriel(max, 'ticket')} : ${g.map((e) => noms(v, e)).join(' / ')}`}</h2>${children}</section><${Classement} v=${v} />`;
}

export function MoutonSalon({ v, jeu, decalage, boutonsFin, salon }) {
  const hote = salon.hote === salon.moi, mienne = v.equipes[v.monEquipe];
  return cadre(v, decalage, {
    reponse: () => html`${mienne ? html`<p class="partenaire-mouton">Ton équipe : <b>${noms(v, mienne)}</b>. Écris la même chose !</p>` : html`<p class="attente">Tu regardes : les équipes sont déjà faites.</p>`}
      ${v.sorte === 'serie' && mienne ? '' : html`<${Question} v=${v} />`}<p class="attente">${v.sorte === 'serie' ? (v.maReponse ? 'C’est envoyé. Tu peux encore changer.' : 'Écris les quatre fins, sans parler.')
        : v.maReponse ? `Ta réponse : « ${v.maReponse[0]} ». Tu peux encore changer.` : 'Sans parler à ton partenaire !'}</p>
      ${mienne && v.sorte === 'serie' && html`<${SaisieSerie} key=${v.carte} v=${v} jeu=${jeu} />`}
      <ul class="suivi-mouton">${v.equipes.map((e) => html`<li key=${e.i}>${noms(v, e)} : ${e.ontRepondu}/${e.joueurs.length}</li>`)}</ul>
      <footer class="barre-bas">${mienne && v.sorte !== 'serie' && (html`<${Saisie} key=${v.carte} auto label=${v.sorte === 'expression' ? 'La fin de l’expression' : 'Ta réponse'} max=${60} bouton="Valider" onEnvoi=${(texte) => { jeu('repondre', { texte }); }} />`)}
        ${hote && html`<button class="simple large" onClick=${() => jeu('reveler')}>Révéler</button>`}</footer>`,
    revele: () => html`<${Question} v=${v} /><ul class="equipes-mouton">${rangees(v).map((e) => html`<${Equipe} key=${e.i} v=${v} e=${e} jeu=${jeu} />`)}</ul>
      <footer class="barre-bas"><${Suivant} v=${v} onClick=${() => jeu('suivant', { carte: v.carte })}>${v.carte < v.total ? 'Carte suivante' : 'Voir le classement'}<//></footer>`,
    fin: () => html`<${Fin} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

export function MoutonLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), un = v.ordre[0], faire = (type, a) => agir(un, type, a);
  return cadre(v, 0, {
    reponse: () => html`<${Question} v=${v} /><p class="note">${v.sorte === 'serie' ? 'Chaque équipe dit les quatre fins, une par une : « 3, 2, 1 » à chaque fois, à voix haute, en même temps.' : 'Chaque équipe compte « 3, 2, 1 » et dit sa réponse à voix haute, en même temps.'} Les équipes : ${v.equipes.map((e) => noms(v, e)).join(' · ')}.</p>
      <footer class="barre-bas"><button class="principal large" onClick=${() => faire('reveler')}>C’est dit !</button></footer>`,
    revele: () => html`<${Question} v=${v} /><p class="note">Touchez les équipes qui ont dit pareil. Elles peuvent composter leurs tickets.</p>
      <ul class="equipes-mouton">${v.equipes.map((e) => html`<${Equipe} key=${e.i} v=${v} e=${e} jeu=${faire} local />`)}</ul>
      <footer class="barre-bas"><button class="principal large" onClick=${() => faire('suivant', { carte: v.carte })}>${v.carte < v.total ? 'Carte suivante' : 'Voir le classement'}</button></footer>`,
    fin: () => html`<${Fin} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}
