// Comme tout le bus : répondre comme la majorité, les réponses regroupées, et le strapontin pour celui qui est seul.
import { html, Relais, Saisie, liste, nomDe, pluriel, useState } from '../ui.js';
import { Ecran, Suivant } from './commun.js';

const cadre = (v, decalage, corps) => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `${v.manche}`}
  texte=${{ reponse: 'Comme tout le bus', revele: 'Le bus a dit…', fin: 'Terminus' }[v.phase]} etape=${v.phase + v.manche}>${corps}<//>`;
const qui = (v, p) => (p === v.moi ? 'Toi' : nomDe(v, p));
/** Le strapontin : petit siège pliant, pour celui qui est seul avec sa réponse. */
const Vache = () => html`<span class="strapontin" title="strapontin" aria-label="strapontin"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="5" y="2" width="10" height="10" rx="2.500" fill="currentColor" /><rect x="3" y="11.500" width="14" height="4.500" rx="2" fill="currentColor" /><path d="M10 16v3" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" /></svg>strapontin</span>`;
const Question = ({ v }) => html`<p class="question-mouton">${v.question}</p>`;

function Points({ v }) {
  const r = [...v.ordre].sort((a, b) => (v.points[b] ?? 0) - (v.points[a] ?? 0));
  return html`<ul class="classement-mouton">${r.map((p) => html`<li key=${p} class=${p === v.moi ? 'moi' : ''}><span>${qui(v, p)} ${v.vache === p && html`<${Vache} />`}</span><span class="score-mouton"><b>${v.points[p] ?? 0}</b> / ${v.but}</span></li>`)}</ul>
    <p class="note">Le premier à ${v.but} points gagne, sauf s’il est sur le strapontin.</p>`;
}

/** Les réponses regroupées. L'hôte (ou le téléphone partagé) regroupe deux réponses : il touche l'une, puis l'autre. */
function Groupes({ v, jeu, peut }) {
  const [pris, prendre] = useState(null), { gagnants, vache } = v.issue;
  const toucher = (i) => { if (!peut) return; if (pris === null) prendre(i); else { if (pris !== i) jeu('fusionner', { a: pris, b: i }); prendre(null); } };
  return html`${peut && html`<p class="note">${pris === null ? 'Deux réponses veulent dire la même chose ? Touche l’une, puis l’autre.' : 'Touche la réponse avec laquelle la regrouper.'}</p>`}
    <ul class="groupes-meuhte">${v.groupes.map((g, i) => html`<li key=${i}><button type="button" disabled=${!peut} aria-pressed=${pris === i} class=${(i === 0 && gagnants.length ? 'gagne' : '') + (g.joueurs.length === 1 && g.joueurs[0] === vache ? ' seul' : '')} onClick=${() => toucher(i)}>
      <span class="nb">${g.joueurs.length}</span><span><strong>${g.texte}</strong><small>${g.joueurs.map((p) => `${qui(v, p)}${g.reponses[p] && g.reponses[p].toLowerCase() !== g.texte.toLowerCase() ? ` (${g.reponses[p]})` : ''}`).join(', ')}</small></span>
      ${i === 0 && gagnants.length ? html`<b>+1</b>` : g.joueurs[0] === vache && g.joueurs.length === 1 ? html`<${Vache} />` : ''}</button></li>`)}</ul>
    <p class="attente">${gagnants.length ? `La majorité : « ${v.groupes[0].texte} ». +1 pour ${liste(gagnants.map((p) => qui(v, p)))}.` : 'Égalité en tête : personne ne marque.'} ${vache ? `${qui(v, vache)} ${vache === v.moi ? 'prends' : 'prend'} le strapontin !` : ''}</p>
    ${peut && html`<button type="button" class="simple large" onClick=${() => { prendre(null); jeu('separer'); }}>Défaire les regroupements</button>`}`;
}

function Fin({ v, children }) {
  const g = v.gagnants;
  return html`<section class="resultat bon"><h2>${!g.length ? 'Personne ne gagne cette fois.' : g.length === 1 && g[0] === v.moi ? 'Tu gagnes !' : `${liste(g.map((p) => qui(v, p)))} ${g.length > 1 ? 'gagnent' : 'gagne'} !`}</h2>${children}</section><${Points} v=${v} />`;
}

export function MeuhteSalon({ v, jeu, decalage, boutonsFin, salon }) {
  const hote = salon.hote === salon.moi, joue = v.ordre.includes(v.moi);
  return cadre(v, decalage, {
    reponse: () => html`<${Question} v=${v} /><p class="attente">${v.maReponse ? `Ta réponse : « ${v.maReponse} ». Tu peux encore changer.` : 'Réponds comme la majorité !'} ${v.ontRepondu.length} sur ${v.ordre.length} ${v.ontRepondu.length > 1 ? 'ont répondu' : 'a répondu'}.</p>
      ${v.vache && html`<p class="note"><${Vache} /> ${v.vache === v.moi ? 'Tu es sur le strapontin' : `${nomDe(v, v.vache)} est sur le strapontin`}.</p>`}<${Points} v=${v} />
      <footer class="barre-bas">${joue && html`<${Saisie} key=${v.manche} auto label="Ta réponse" max=${60} bouton="Valider" onEnvoi=${(texte) => { jeu('repondre', { texte }); }} />`}
        ${hote && html`<button class="simple large" onClick=${() => jeu('reveler')}>Révéler</button>`}</footer>`,
    revele: () => html`<${Question} v=${v} /><${Groupes} v=${v} jeu=${jeu} peut=${hote} />
      <footer class="barre-bas"><${Suivant} v=${v} onClick=${() => jeu('suivant', { manche: v.manche })}>Question suivante<//></footer>`,
    fin: () => html`<${Fin} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

export function MeuhteLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), un = v.ordre[0], faire = (type, a) => agir(un, type, a);
  const reste = v.ordre.filter((p) => !v.ontRepondu?.includes(p)), suivant = reste[0];
  return cadre(v, 0, {
    reponse: () => html`<${Relais} key=${v.manche + suivant} cle=${v.manche + suivant} a=${nomDe(v, suivant)} detail="Écris ta réponse en secret.">
        <${Question} v=${v} /><p class="attente">Réponds comme la majorité !</p>
        <footer class="barre-bas"><${Saisie} key=${v.manche + suivant} auto label="Ta réponse" max=${60} bouton="Valider" onEnvoi=${(texte) => { faire('repondre', { qui: suivant, texte }); }} /></footer><//>`,
    revele: () => html`<${Question} v=${v} /><${Groupes} v=${v} jeu=${faire} peut />
      <footer class="barre-bas"><button class="principal large" onClick=${() => faire('suivant', { manche: v.manche })}>Question suivante</button></footer><${Points} v=${v} />`,
    fin: () => html`<${Fin} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}
