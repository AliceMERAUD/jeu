// Le voisin de siège, à l'oral : l'équipe d'après lit la carte, l'équipe qui joue répond à voix haute, puis composte ou continue.
import { html, liste, nomDe, pluriel } from '../ui.js';
import { Ecran, Suivant } from './commun.js';

const cadre = (v, decalage, corps) => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `Tour ${v.manche}/${v.tours}`}
  texte=${{ lecture: { serie: '4 à la suite', expression: 'Expression à compléter' }[v.sorte] ?? 'Le voisin de siège', choix: 'Pareil !', bilan: 'Fin du tour', fin: 'Terminus' }[v.phase]} etape=${v.phase + v.carte}>${corps}<//>`;
const noms = (v, e) => liste(e.joueurs.map((p) => (p === v.moi ? 'Toi' : nomDe(v, p))));
const Question = ({ v }) => v.sorte === 'serie'
  ? html`<ol class="question-mouton serie-mouton">${v.lignes.map((l, k) => html`<li key=${k}>${l}</li>`)}</ol>`
  : html`<p class=${'question-mouton' + (v.sorte === 'expression' ? ' expression-mouton' : '')}>${v.question}</p>`;

const Score = ({ e }) => html`<span class="score-mouton"><b>${e.abri}</b> ${e.abri > 1 ? 'compostés' : 'composté'}${e.pot ? html`, <b>${e.pot}</b> en poche` : ''}</span>`;

/** Qui joue, qui lit, et où en est le tour. */
function Bandeau({ v }) {
  const q = v.equipes[v.joue], l = v.equipes[v.lit], joue = v.joue === v.monEquipe, lit = v.lit === v.monEquipe;
  return html`<div class=${'tour-mouton' + (joue ? ' a-moi' : '')}>
    <p><span>${joue ? html`À vous : <b>${noms(v, q)}</b>` : html`Au tour de <b>${noms(v, q)}</b>`}</span><small>Carte ${v.carteTour}${q.pot ? ` · ${pluriel(q.pot, 'ticket')} en poche` : ''}</small></p>
    <p class="lecteurs">${lit ? html`<b>C’est vous qui lisez</b>` : html`Lecteurs : ${noms(v, l)}`}</p></div>`;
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
    : html`<section class="resultat"><h2>Raté !${b.n ? ` ${b.n > 1 ? `Les ${b.n} tickets en poche s’envolent.` : 'Le ticket en poche s’envole.'}` : ''}</h2><p>${qui} ${nous ? 'n’avez' : 'n’ont'} pas dit la même chose.</p></section>`;
}

function Fin({ v, children }) {
  const r = [...v.equipes].sort((a, b) => b.abri - a.abri), max = r[0]?.abri ?? 0, g = r.filter((e) => e.abri === max && max > 0);
  return html`<section class="resultat bon"><h2>${!g.length ? 'Aucun ticket composté…' : g.length === 1 ? `${noms(v, g[0])} ${g[0].joueurs.includes(v.moi) ? 'gagnez' : 'gagnent'} avec ${pluriel(max, 'ticket')} !` : `Égalité à ${pluriel(max, 'ticket')} : ${g.map((e) => noms(v, e)).join(' / ')}`}</h2>${children}</section><${Classement} v=${v} />`;
}

const consigne = (v, q) => (v.sorte === 'serie'
  ? `Lis les quatre expressions une par une à ${q}. Après chacune : « 3, 2, 1 », et ils disent la fin en même temps.`
  : `Lis la carte à voix haute à ${q}. Puis « 3, 2, 1 » : ils répondent en même temps.`);
const pareilQuestion = (v) => (v.gain > 1 ? 'Les quatre fins étaient les mêmes ?' : 'Ils ont dit la même chose ?');

/** Les deux boutons des lecteurs. */
const Juger = ({ faire, v }) => html`<p class="attente">${pareilQuestion(v)}</p>
  <div class="deux-boutons"><button class="simple large" onClick=${() => faire('different')}>Différent</button><button class="principal large" onClick=${() => faire('pareil')}>Pareil !</button></div>`;

/** Composter ou continuer. */
const Choisir = ({ faire, v, q }) => html`<p class="attente">${q} : ${pluriel(v.equipes[v.joue].pot, 'ticket')} en poche. Composter ou continuer ?</p>
  <p class="note">Composter : les tickets sont gagnés, et le tour passe. Continuer : une autre carte, pour en gagner plus… ou tout perdre.</p>
  <div class="deux-boutons"><button class="simple large" onClick=${() => faire('choisir', { choix: 'composter' })}>Composter</button><button class="principal large" onClick=${() => faire('choisir', { choix: 'continuer' })}>Continuer</button></div>`;

export function MoutonSalon({ v, jeu, decalage, boutonsFin, salon }) {
  const joue = v.joue === v.monEquipe, lit = v.lit === v.monEquipe, hote = salon.hote === salon.moi, q = noms(v, v.equipes[v.joue]), l = noms(v, v.equipes[v.lit]);
  return cadre(v, decalage, {
    lecture: () => html`<${Bandeau} v=${v} />
      ${joue ? html`<section class="ecoute-mouton"><p class="grand">Écoutez la carte.</p><p>${l} ${v.equipes[v.lit].joueurs.length > 1 ? 'vont la lire' : 'va la lire'} à voix haute. Puis « 3, 2, 1 » : répondez en même temps que ton voisin, sans vous concerter.</p></section>`
        : html`<${Question} v=${v} /><p class="note">${lit ? consigne(v, q) : `${l} lisent la carte à ${q}. Joue dans ta tête : tu aurais dit pareil que ton voisin ?`}</p>
          ${(lit || hote) && html`<footer class="barre-bas"><${Juger} v=${v} faire=${jeu} /></footer>`}`}
      <${Classement} v=${v} />`,
    choix: () => html`<${Bandeau} v=${v} />
      ${joue || lit || hote ? html`<${Choisir} v=${v} q=${joue ? 'Vous' : q} faire=${jeu} />` : html`<p class="note">${q} choisissent : composter, ou continuer…</p>`}
      <${Classement} v=${v} />`,
    bilan: () => html`<${Bilan} v=${v} /><${Classement} v=${v} />
      <footer class="barre-bas"><${Suivant} v=${v} onClick=${() => jeu('suivant', { carte: v.carte })}>${apres(v)}<//></footer>`,
    fin: () => html`<${Fin} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

export function MoutonLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), un = v.ordre[0], faire = (type, a) => agir(un, type, a), q = noms(v, v.equipes[v.joue]), l = noms(v, v.equipes[v.lit]);
  return cadre(v, 0, {
    lecture: () => html`<${Bandeau} v=${v} />
      ${v.carteTour === 1 && html`<p class="passe-mouton">Passe le téléphone à <b>${l}</b> : ${v.equipes[v.lit].joueurs.length > 1 ? 'ils lisent' : 'il lit'} les cartes à ${q}.</p>`}
      <${Question} v=${v} /><p class="note">${consigne(v, q)}</p>
      <footer class="barre-bas"><${Juger} v=${v} faire=${faire} /></footer>`,
    choix: () => html`<${Bandeau} v=${v} /><footer class="barre-bas"><${Choisir} v=${v} q=${q} faire=${faire} /></footer>`,
    bilan: () => html`<${Bilan} v=${v} /><${Classement} v=${v} />
      <footer class="barre-bas"><button class="principal large" onClick=${() => faire('suivant', { carte: v.carte })}>${apres(v)}</button></footer>`,
    fin: () => html`<${Fin} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}
