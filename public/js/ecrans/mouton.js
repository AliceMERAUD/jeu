// Le voisin de siège : chaque équipe joue à son tour, écrit la même réponse que son voisin, puis composte ou continue.
import { html, Saisie, liste, nomDe, pluriel, useState } from '../ui.js';
import { Ecran, Suivant } from './commun.js';

const cadre = (v, decalage, corps) => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `Tour ${v.manche}/${v.tours}`}
  texte=${{ reponse: { serie: '4 à la suite', expression: 'Expression à compléter' }[v.sorte] ?? 'Le voisin de siège', revele: 'Pareil ?', bilan: 'Fin du tour', fin: 'Terminus' }[v.phase]} etape=${v.phase + v.carte}>${corps}<//>`;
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
const tickets = (n) => (n > 1 ? `les ${n} tickets en poche s’envolent` : 'le ticket en poche s’envole');

/** Qui joue, et où il en est dans son tour. */
function Bandeau({ v }) {
  const q = v.equipes[v.joue], moi = v.joue === v.monEquipe;
  return html`<p class=${'tour-mouton' + (moi ? ' a-moi' : '')}><span>${moi ? html`À vous : <b>${noms(v, q)}</b>` : html`Au tour de <b>${noms(v, q)}</b>`}</span>
    <small>Carte ${v.carteTour}${q.pot ? ` · ${pluriel(q.pot, 'ticket')} en poche` : ''}</small></p>`;
}

/** Qui joue après (ou la fin de la partie). */
const apres = (v) => (v.joue === v.equipes.length - 1 && v.manche >= v.tours ? 'Voir le classement' : `Au tour de ${noms(v, v.equipes[(v.joue + 1) % v.equipes.length])}`);

function Classement({ v }) {
  const r = [...v.equipes].sort((a, b) => b.abri - a.abri);
  return html`<ul class="classement-mouton">${r.map((e) => html`<li key=${e.i} class=${(e.i === v.monEquipe ? 'moi' : '') + (e.i === v.joue && v.phase !== 'fin' ? ' joue' : '')}><span>${noms(v, e)}</span><${Score} e=${e} /></li>`)}</ul>`;
}

/** Ce que l'équipe a fait de son tour. */
function Bilan({ v }) {
  const b = v.bilan, e = v.equipes[b.equipe], nous = b.equipe === v.monEquipe, qui = noms(v, e);
  return b.comment === 'composte'
    ? html`<section class="resultat bon"><h2>${qui} ${nous ? 'compostez' : 'compostent'} ${pluriel(b.n, 'ticket')} !</h2><p>En ${pluriel(b.cartes, 'carte')}.</p></section>`
    : html`<section class="resultat"><h2>Raté !${b.n ? ` ${b.n > 1 ? `Les ${b.n} tickets en poche s’envolent.` : 'Le ticket en poche s’envole.'}` : ''}</h2><p>${qui} ${nous ? 'n’avez' : 'n’ont'} pas écrit la même chose.</p></section>`;
}

/** Le résultat de la carte pour l'équipe qui joue, et son choix : composter ou continuer. */
function Carte({ v, jeu }) {
  const e = v.equipes[v.joue], nous = v.joue === v.monEquipe, combien = e.joueurs.length, mien = e.choix?.[v.moi];
  const autre = nous && Object.entries(e.choix ?? {}).find(([p, c]) => c && p !== v.moi && c !== mien);
  return html`<div class=${'equipe-mouton mienne' + (e.ok ? ' ok' : ' rate')}>
    <${Reponses} v=${v} e=${e} />
    ${e.ok ? html`<p class="verdict">Pareil ! ${pluriel(e.pot + v.gain, 'ticket')} en poche.</p>
        ${nous ? html`<div class="deux-boutons"><button type="button" class=${mien === 'composter' ? 'principal' : 'simple'} aria-pressed=${mien === 'composter'} onClick=${() => jeu('choisir', { choix: 'composter' })}>Composter</button>
          <button type="button" class=${mien === 'continuer' ? 'principal' : 'simple'} aria-pressed=${mien === 'continuer'} onClick=${() => jeu('choisir', { choix: 'continuer' })}>Continuer</button></div>
          <p class="note">${autre ? `${nomDe(v, autre[0])} veut ${autre[1]}. Mettez-vous d’accord !` : mien ? 'Ton voisin doit choisir pareil.' : 'Composter : les tickets sont gagnés, et votre tour s’arrête. Continuer : une autre carte, pour en gagner plus… ou tout perdre.'}</p>`
          : html`<p class="note">Ils choisissent : composter, ou continuer…</p>`}`
      : html`<p class="verdict">${e.pot ? `Différent… ${tickets(e.pot)}.` : 'Différent.'}</p>
        ${nous ? html`<div class="deux-boutons"><button type="button" class="simple" aria-pressed=${e.pareilPar.includes(v.moi)} onClick=${() => jeu('pareil')}>${e.pareilPar.includes(v.moi) ? 'C’est pareil ✓' : 'En fait, c’est pareil'}</button>
          <button type="button" class="principal" onClick=${() => jeu('perdre')}>Fin du tour</button></div>
          ${e.pareilPar.length > 0 && html`<p class="note">${e.pareilPar.length}/${combien} disent que c’est pareil. Il faut tout le monde.</p>`}`
          : html`<p class="note">Ils vérifient…</p>`}`}
  </div>`;
}

function Fin({ v, children }) {
  const r = [...v.equipes].sort((a, b) => b.abri - a.abri), max = r[0]?.abri ?? 0, g = r.filter((e) => e.abri === max && max > 0);
  return html`<section class="resultat bon"><h2>${!g.length ? 'Aucun ticket composté…' : g.length === 1 ? `${noms(v, g[0])} ${g[0].joueurs.includes(v.moi) ? 'gagnez' : 'gagnent'} avec ${pluriel(max, 'ticket')} !` : `Égalité à ${pluriel(max, 'ticket')} : ${g.map((e) => noms(v, e)).join(' / ')}`}</h2>${children}</section><${Classement} v=${v} />`;
}

export function MoutonSalon({ v, jeu, decalage, boutonsFin, salon }) {
  const hote = salon.hote === salon.moi, nous = v.joue === v.monEquipe, q = v.equipes[v.joue];
  return cadre(v, decalage, {
    reponse: () => html`<${Bandeau} v=${v} />
      ${v.sorte === 'serie' && nous ? '' : html`<${Question} v=${v} />`}
      <p class="attente">${!nous ? 'Regarde, et joue dans ta tête : tu aurais dit pareil que ton voisin ?'
        : v.sorte === 'serie' ? (v.maReponse ? 'C’est envoyé. Tu peux encore changer.' : 'Écris les quatre fins, sans parler.')
        : v.maReponse ? `Ta réponse : « ${v.maReponse[0]} ». Tu peux encore changer.` : 'Sans parler à ton voisin !'}</p>
      ${nous && v.sorte === 'serie' && html`<${SaisieSerie} key=${v.carte} v=${v} jeu=${jeu} />`}
      ${!nous && html`<p class="note">${q.ontRepondu}/${q.joueurs.length} ont répondu.</p>`}
      <${Classement} v=${v} />
      <footer class="barre-bas">${nous && v.sorte !== 'serie' && html`<${Saisie} key=${v.carte} auto label=${v.sorte === 'expression' ? 'La fin de l’expression' : 'Ta réponse'} max=${60} bouton="Valider" onEnvoi=${(texte) => { jeu('repondre', { texte }); }} />`}
        ${hote && html`<button class="simple large" onClick=${() => jeu('reveler')}>Révéler</button>`}</footer>`,
    revele: () => html`<${Bandeau} v=${v} /><${Question} v=${v} /><${Carte} v=${v} jeu=${jeu} /><${Classement} v=${v} />
      ${hote && !nous && html`<footer class="barre-bas"><button class="simple large" onClick=${() => jeu('forcer')}>Passer (ils ne répondent plus)</button></footer>`}`,
    bilan: () => html`<${Bilan} v=${v} /><${Classement} v=${v} />
      <footer class="barre-bas"><${Suivant} v=${v} onClick=${() => jeu('suivant', { carte: v.carte })}>${apres(v)}<//></footer>`,
    fin: () => html`<${Fin} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

export function MoutonLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), un = v.ordre[0], faire = (type, a) => agir(un, type, a), q = v.equipes[v.joue];
  return cadre(v, 0, {
    reponse: () => html`<${Bandeau} v=${v} /><${Question} v=${v} />
      <p class="note">${v.sorte === 'serie' ? `${noms(v, q)} : dites les quatre fins, une par une. « 3, 2, 1 » à chaque fois, à voix haute, en même temps.` : `${noms(v, q)} : comptez « 3, 2, 1 » et dites votre réponse à voix haute, en même temps.`}</p>
      <${Classement} v=${v} />
      <footer class="barre-bas"><button class="principal large" onClick=${() => faire('reveler')}>C’est dit !</button></footer>`,
    revele: () => html`<${Bandeau} v=${v} /><${Question} v=${v} />
      ${q.ok ? html`<p class="attente">Pareil ! ${pluriel(q.pot + v.gain, 'ticket')} en poche.</p>
          <p class="note">Composter : les tickets sont gagnés, et le tour passe. Continuer : une autre carte… au risque de tout perdre.</p>
          <footer class="barre-bas"><div class="deux-boutons"><button class="simple large" onClick=${() => faire('choisir', { choix: 'composter' })}>Composter</button>
            <button class="principal large" onClick=${() => faire('choisir', { choix: 'continuer' })}>Continuer</button></div></footer>`
        : html`<p class="attente">${v.gain > 1 ? 'Vos quatre fins étaient les mêmes ?' : 'Vous avez dit la même chose ?'}</p>
          ${q.pot ? html`<p class="note">Si c’est différent, ${tickets(q.pot)}.</p>` : ''}
          <footer class="barre-bas"><div class="deux-boutons"><button class="simple large" onClick=${() => faire('perdre')}>Différent</button>
            <button class="principal large" onClick=${() => faire('pareil')}>Pareil !</button></div></footer>`}`,
    bilan: () => html`<${Bilan} v=${v} /><${Classement} v=${v} />
      <footer class="barre-bas"><button class="principal large" onClick=${() => faire('suivant', { carte: v.carte })}>${apres(v)}</button></footer>`,
    fin: () => html`<${Fin} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}
