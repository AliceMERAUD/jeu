// Bingo de la fenêtre
import { html, Confirmer, liste, nomDe, useState } from '../ui.js';
import { ChoixJoueur, Classement, Ecran, gagnants } from './commun.js';

const couleur = (v, p) => `hsl(${Math.round((v.ordre.indexOf(p) * 360) / Math.max(v.ordre.length, 1) + 215) % 360} 70% 36%)`;
const cadre = (v, corps) => html`<${Ecran} v=${v} texte=${v.phase === 'fin' ? 'Terminus' : v.phase === 'bingo' ? 'Bingo !' : 'Regarde dehors'} etape=${v.phase}>${corps}<//>`;

const Grille = ({ v, cases, classe, style, toucher }) => html`<div class="bingo" style=${{ '--t': v.taille }}>
  ${cases.map((c, i) => html`<button key=${i} type="button" disabled=${!toucher} class=${classe(i)} style=${style?.(i)} aria-pressed=${classe(i).includes('vu')} onClick=${() => toucher(i)}>${c}</button>`)}</div>`;
const Vedette = ({ v }) => html`<${Grille} v=${v} cases=${v.vedette.grille} classe=${(i) => (v.vedette.ligne.includes(i) ? 'vu gagne' : v.vedette.coches.includes(i) ? 'vu' : '')} />`;

export function BingoSalon({ v, jeu, boutonsFin }) {
  return cadre(v, {
    jeu: () => html`<p class="note">${v.plein ? 'Remplis toute la grille pour gagner.' : 'Une ligne, une colonne ou une diagonale pour gagner.'} Retouche une case pour la décocher.</p>
      ${v.grille && html`<${Grille} v=${v} cases=${v.grille} classe=${(i) => (v.coches.includes(i) ? 'vu' : '')} toucher=${(i) => jeu('cocher', { i })} />`}
      <section><h2>Dans le bus</h2><div class="avancees">${v.avancees.map((a) => html`<span key=${a.joueur}>${nomDe(v, a.joueur)} <b>${a.cases}</b></span>`)}</div>
        <div class="journal" aria-live="polite">${[...v.journal].reverse().slice(0, 4).map((e) => html`<p>${nomDe(v, e.par)} a vu : ${e.chose}</p>`)}</div></section>`,
    bingo: () => html`<p class="attente">${v.vedette.joueur === v.moi ? 'Bingo ! Les autres vérifient ta grille.' : `${nomDe(v, v.vedette.joueur)} crie bingo !`}</p><${Vedette} v=${v} />
      ${v.vedette.joueur !== v.moi && html`<footer class="barre-bas"><button class="principal large" onClick=${() => jeu('valider')}>C’est bon, tout était vrai</button>
        <${Confirmer} classe="simple large" question="Décocher sa dernière case ?" onOui=${() => jeu('contester')}>Contester<//></footer>`}`,
    fin: () => html`<section class="resultat bon"><h2>${v.gagnant ? `${nomDe(v, v.gagnant)} gagne !` : 'Fin du trajet'}</h2>${v.vedette && html`<${Vedette} v=${v} />`}${boutonsFin}</section>`,
  }[v.phase]());
}

export function BingoLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), un = v.ordre[0], [ouverte, ouvrir] = useState(null), g = gagnants(v, v.points);
  const grille = html`<${Grille} v=${v} cases=${v.grille} classe=${(i) => (v.trouves[i] ? 'vu a' : ouverte === i ? 'ouverte' : '')} style=${(i) => (v.trouves[i] ? { background: couleur(v, v.trouves[i]) } : null)} toucher=${v.phase === 'jeu' && ouvrir} />`;
  const donner = (qui) => { agir(un, 'donner', { i: ouverte, qui }); ouvrir(null); };
  return cadre(v, {
    jeu: () => html`<p class="note">Le premier qui voit une chose dehors la crie. Touchez la case, puis son prénom.</p>${grille}
      ${ouverte !== null ? html`<section class="panneau"><div class="fiche"><p><strong>${v.grille[ouverte]}</strong></p><button class="croix" aria-label="Fermer" onClick=${() => ouvrir(null)}>×</button></div>
          <p class="sous-titre">Qui l’a vu en premier ?</p><${ChoixJoueur} v=${v} choisi=${v.trouves[ouverte]} onChoix=${donner} />
          ${v.trouves[ouverte] && html`<button class="lien" onClick=${() => donner(null)}>Finalement, personne</button>`}</section>`
        : html`<div class="avancees">${v.ordre.map((p) => html`<span key=${p}><i class="jeton" style=${{ background: couleur(v, p) }}></i>${nomDe(v, p)} <b>${v.points[p] ?? 0}</b></span>`)}</div>
          <${Confirmer} classe="simple large" question="Compter les points ?" onOui=${() => agir(un, 'finir')}>On arrive : finir la partie<//>`}`,
    fin: () => html`<section class="resultat bon"><h2>${g.length ? `${liste(g)} ${g.length > 1 ? 'gagnent' : 'gagne'} !` : 'Fin du trajet'}</h2><${Classement} v=${v} points=${v.points} />${boutonsFin}${grille}</section>`,
  }[v.phase]());
}
