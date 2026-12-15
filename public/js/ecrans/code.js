// Le code du chauffeur
import { html, Confirmer, Secret, liste, nomDe, pluriel, useEffect, useState } from '../ui.js';
import { Ecran } from './commun.js';

const FILS = { rouge: '#CF2A1B', bleu: '#1557D6', jaune: '#E0A800', vert: '#1D8A12', blanc: '#FFFFFF' };
const mmss = (ms) => `${Math.floor(ms / 60_000)} min ${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

/** Labyrinthe : soit la carte avec départ et arrivée, soit une partie des murs. */
function Grille({ g }) {
  const xy = (c) => [(c % 4) * 20 + 10, Math.floor(c / 4) * 20 + 10];
  return html`<svg class="plan-code" viewBox="-9 -9 98 98" role="img" aria-label="Plan du labyrinthe">
    ${[...'ABCD'].map((l, i) => html`<text x=${i * 20 + 10} y="-3">${l}</text><text x="-5" y=${i * 20 + 12.5}>${i + 1}</text>`)}
    <rect width="80" height="80" rx="2" fill="#fff" stroke="#10261A" stroke-width="2.500" /><path d="M20 0v80M40 0v80M60 0v80M0 20h80M0 40h80M0 60h80" stroke="#D3DFCD" stroke-width=".8" />
    ${(g.murs ?? []).map(([a, b]) => { const [x, y] = xy(a); return html`<path d=${b === a + 1 ? `M${x + 10} ${y - 10}v20` : `M${x - 10} ${y + 10}h20`} stroke="#CF2A1B" stroke-width="3" stroke-linecap="round" />`; })}
    ${g.depart !== undefined && html`<g transform=${`translate(${xy(g.depart).join(' ')})`}><rect x="-7" y="-5" width="14" height="10" rx="2.500" fill="#6FCF1F" stroke="#10261A" /><path d="M-5-3h10v3H-5z" fill="#10261A" /></g><path transform=${`translate(${xy(g.arrivee).join(' ')})`} d="M-4 7V-7l9 4-9 4" fill="#CF2A1B" stroke="#10261A" stroke-linejoin="round" />`}</svg>`;
}
const Morceau = ({ m }) => html`<div class="morceau">${m.texte && html`<p>${m.texte}</p>`}${m.grand && html`<p class="grand-symbole">${m.grand}</p>`}${m.lignes && html`<ul>${m.lignes.map((l) => html`<li>${l}</li>`)}</ul>`}
  ${m.fils && html`<ol class="fils">${m.fils.map((f) => html`<li><i style=${{ background: FILS[f] }}></i><span>${f}</span></li>`)}</ol>`}${m.grille && html`<${Grille} g=${m.grille} />`}</div>`;
const Morceaux = ({ v }) => html`<section><h2>Ce que tu es seul à voir</h2><div class="morceaux">${v.morceaux.map((m) => html`<${Morceau} m=${m} />`)}</div></section>`;

function Reponse({ v, envoyer }) {
  const { genre, n, options } = v.saisie, [x, ecrire] = useState(genre === 'ordre' ? [] : '');
  useEffect(() => { if (v.dernier?.type === 'faux') ecrire(genre === 'ordre' ? [] : ''); }, [v.erreurs]);
  if (genre === 'choix') return html`<div class="quatre">${options.map((o, i) => html`<${Confirmer} key=${i} question="Couper ?" onOui=${() => envoyer(i)}>${o}<//>`)}</div>`;
  if (genre === 'ordre') return html`<p class="suite-choisie">${x.length ? x.join(', ') : 'Touche les prénoms, de l’avant vers le fond.'}</p><div class="quatre">${options.map((o) => html`<button key=${o} class="simple" disabled=${x.includes(o)} onClick=${() => ecrire([...x, o])}>${o}</button>`)}</div>
    <div class="duo"><button class="simple" disabled=${!x.length} onClick=${() => ecrire(x.slice(0, -1))}>Effacer</button><button class="principal" disabled=${x.length < options.length} onClick=${() => envoyer(x)}>Valider</button></div>`;
  if (genre === 'fleches') return html`<p class="suite-choisie grand">${x || 'Dessine le trajet avec les flèches.'}</p><div class="fleches">${['←', '↑', '↓', '→'].map((f) => html`<button key=${f} class="simple" aria-label=${{ '←': 'gauche', '↑': 'haut', '↓': 'bas', '→': 'droite' }[f]} onClick=${() => ecrire((x + f).slice(0, 30))}>${f}</button>`)}</div>
    <div class="duo"><button class="simple" disabled=${!x} onClick=${() => ecrire(x.slice(0, -1))}>Effacer</button><button class="principal" disabled=${!x} onClick=${() => envoyer(x)}>Rouler</button></div>`;
  return html`<form class="saisie" onSubmit=${(e) => { e.preventDefault(); if (x.length === n) envoyer(x); }}><input class="code" aria-label="Réponse" inputmode=${genre === 'chiffres' ? 'numeric' : 'text'} autocomplete="off" maxlength=${n} placeholder=${genre === 'chiffres' ? '0'.repeat(n) : `${n} lettres`} value=${x}
    onInput=${(e) => ecrire(e.target.value = genre === 'chiffres' ? e.target.value.replace(/\D/g, '') : e.target.value.toUpperCase())} /><button class="principal" disabled=${x.length !== n}>Valider</button></form>`;
}

function Enigme({ v, faire, children }) {
  const d = v.dernier;
  return html`<p class="attente">${v.recit}</p><p>${v.consigne}</p>
    ${d && html`<p class=${'annonce ' + (d.type === 'bon' ? 'bon' : 'rate')}>${d.type === 'bon' ? `Serrure ouverte par ${nomDe(v, d.par)} !` : 'Raté, 20 secondes de moins.'}</p>`}
    ${children}
    ${v.indice && html`<p class="aide-secrete">${v.indice}</p>`}
    <section><h2>Votre réponse</h2><${Reponse} key=${v.etape} v=${v} envoyer=${(valeur) => faire('repondre', { etape: v.etape, valeur })} /></section>
    ${!v.indice && html`<${Confirmer} classe="lien" question="Payer 45 secondes ?" onOui=${() => faire('indice')}>Demander un indice<//>`}`;
}
const cadre = (v, decalage, corps) => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'enigme' ? `${v.etape + 1}/${v.total}` : null} texte=${v.phase === 'fin' ? 'Terminus' : v.histoire.nom} etape=${v.phase + v.etape}>${corps}<//>`;
const Intro = ({ v, faire }) => html`<p class="grande-question">${v.histoire.intro}</p><p>${v.local ? `Cinq serrures à ouvrir. À chacune, ${liste(v.ordre.map((p) => nomDe(v, p)))} regardez chacun votre morceau en secret, puis racontez-le.` : 'Cinq serrures à ouvrir. Chacun voit des informations que les autres n’ont pas : ne montrez pas vos écrans, parlez.'}</p>
  <footer class="barre-bas"><button class="principal large" onClick=${() => faire('commencer')}>Lancer le chrono</button></footer>`;
const Final = ({ v, children }) => html`<section class=${'resultat ' + (v.gagne ? 'bon' : 'faux')}><h2>${v.gagne ? 'Vous avez réussi !' : 'Temps écoulé'}</h2><p>${v.gagne ? v.histoire.fin : `Il restait ${pluriel(v.total - v.etape, 'serrure')}. ${v.bloque ?? ''}`}</p>
  <p>${v.gagne && v.reste !== null ? `Il restait ${mmss(v.reste)}. ` : ''}${v.erreurs ? pluriel(v.erreurs, 'erreur') : 'Aucune erreur'}, ${v.indices ? `${pluriel(v.indices, 'indice')} demandé${v.indices > 1 ? 's' : ''}` : 'aucun indice demandé'}.</p>${children}</section>`;

export const CodeSalon = ({ v, jeu, decalage, boutonsFin }) => cadre(v, decalage, {
  intro: () => html`<${Intro} v=${v} faire=${jeu} />`,
  enigme: () => html`<${Enigme} v=${v} faire=${jeu}>${v.morceaux && html`<${Morceaux} v=${v} />`}<//>`,
  fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
}[v.phase]());

export function CodeLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), faire = (t, a) => agir(v.ordre[0], t, a);
  return cadre(v, 0, {
    intro: () => html`<${Intro} v=${v} faire=${faire} />`,
    enigme: () => html`<${Enigme} v=${v} faire=${faire}><p class="note">Chacun regarde son morceau en secret, autant de fois qu’il veut. Le chrono tourne.</p><${Secret} bouton="Voir mon morceau" joueurs=${v.ordre.map((id) => ({ id, nom: nomDe(v, id) }))} contenu=${(p) => html`<${Morceaux} v=${vueDe(p)} />`} /><//>`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}
