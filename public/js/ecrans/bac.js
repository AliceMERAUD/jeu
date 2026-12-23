// Petit bac du bus
import { html, liste, nomDe, useEffect, useRef, useState } from '../ui.js';
import { ChoixJoueur, Classement, Ecran, gagnants, Suivant } from './commun.js';

const Lettre = ({ l }) => html`<p class="lettre" aria-label=${`Lettre ${l}`}>${l}</p>`;
const Final = ({ v, children }) => { const g = gagnants(v, v.points); return html`<section class="resultat bon"><h2>${g.length ? `${liste(g)} ${g.length > 1 ? 'gagnent' : 'gagne'} !` : 'Terminus'}</h2>${children}<${Classement} v=${v} points=${v.points} /></section>`; };
const cadre = (v, decalage, corps) => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `${v.manche}/${v.total}`} texte=${{ ecriture: `En ${v.lettre}`, correction: 'Correction', devoile: 'Qui a écrit quoi', cri: 'Petit bac', fin: 'Terminus' }[v.phase]} etape=${v.phase + v.manche}>${corps}<//>`;

/** Une case : la réponse part au serveur pendant qu'on écrit, pour ne rien perdre à la fin du chrono. */
function Case({ i, nom, depart, envoyer }) {
  const [texte, ecrire] = useState(depart), minuteur = useRef(), dernier = useRef(depart);
  const partir = (t) => { clearTimeout(minuteur.current); if (t !== dernier.current) { dernier.current = t; envoyer(i, t); } };
  useEffect(() => () => clearTimeout(minuteur.current), []);
  return html`<div><label for=${`bac${i}`}>${nom}</label><input id=${`bac${i}`} maxlength="40" autocomplete="off" value=${texte} onBlur=${() => partir(texte)} onInput=${(e) => { const t = e.target.value; ecrire(t); clearTimeout(minuteur.current); minuteur.current = setTimeout(() => partir(t), 350); }} /></div>`;
}

/** Les réponses de chaque catégorie. Sans prénom tant qu'on n'a pas dit « tout est bon ». */
const Copies = ({ v, jeu, peut }) => v.categories.map((c, i) => html`<section key=${i} class="copies"><h3>${c}</h3><ul>${v.copies[i].map((x) => html`<li key=${x.cle}>
  <button class=${(x.points ? '' : 'nulle') + (x.moi ? ' mienne' : '')} disabled=${x.moi || !x.texte || !peut} aria-pressed=${x.conteste} onClick=${() => jeu('contester', { cle: x.cle, i })}>
    <span>${x.moi ? 'Toi' : x.joueur ? nomDe(v, x.joueur) : ''}</span><strong>${x.texte || 'rien'}</strong><small>${[x.raison, x.contre > 0 && x.raison !== 'contestée' && `${x.contre} contre`].filter(Boolean).join(', ')}</small><b>${x.points}</b></button></li>`)}</ul></section>`);

export function BacSalon({ v, jeu, decalage, boutonsFin }) {
  const joue = v.ordre.includes(v.moi);
  return cadre(v, decalage, {
    ecriture: () => html`<${Lettre} l=${v.lettre} />${v.stop && html`<p class="attente">${v.stop === v.moi ? 'Tu as crié stop !' : `${nomDe(v, v.stop)} crie stop !`} Plus que 10 secondes.</p>`}
      ${joue && html`<div class="indices-form" key=${v.manche}>${v.categories.map((c, i) => html`<${Case} key=${i} i=${i} nom=${c} depart=${v.miennes[i] ?? ''} envoyer=${(k, texte) => jeu('ecrire', { i: k, texte })} />`)}</div>
        ${!v.stop && html`<footer class="barre-bas"><button class="stop large" onClick=${() => setTimeout(() => jeu('stop'), 80)}>Stop, j’ai tout !</button></footer>`}`}`,
    correction: () => html`<${Lettre} l=${v.lettre} /><p class="note">${v.valide ? 'Tu as dit que tout était bon : voici qui a écrit quoi. Tu ne peux plus contester.' : '2 points si tu es seul à l’avoir, 1 point si elle est partagée. Touche une réponse douteuse pour la contester : personne ne voit qui l’a écrite.'}</p>
      <${Copies} v=${v} jeu=${jeu} peut=${joue && !v.valide} />
      <footer class="barre-bas"><${Suivant} v=${v} onClick=${() => jeu('suivant', { manche: v.manche })}>${v.manche < v.total ? 'Tout est bon, lettre suivante' : 'Tout est bon, voir le classement'}<//></footer>`,
    devoile: () => html`<${Lettre} l=${v.lettre} /><p class="note">Tout le monde est d’accord. Voici qui a écrit quoi, ${v.manche < v.total ? 'avant la lettre suivante' : 'avant le classement'}.</p><${Copies} v=${v} jeu=${jeu} peut=${false} />`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

export function BacLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), donner = (qui) => agir(v.ordre[0], 'donner', { qui });
  return cadre(v, 0, {
    cri: () => html`<p class="grande-question">${v.categories[0]}</p><${Lettre} l=${v.lettre} /><p class="note">Le premier qui crie une bonne réponse marque le point. Qui l’a eue ?</p>
      <${ChoixJoueur} v=${v} onChoix=${donner} /><button class="simple large" onClick=${() => donner(null)}>Personne, on passe</button><${Classement} v=${v} points=${v.points} />`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}
