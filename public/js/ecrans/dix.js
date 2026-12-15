// De 1 à 10
import { html, Relais, Saisie, Secret, nomDe, pluriel } from '../ui.js';
import { Ecran } from './commun.js';
import { JETONS_DIX } from '../jeux/dix.js';

const TITRES = { theme: 'Le thème', numeros: 'Numéros secrets', reponses: 'Chacun sa place', resultat: 'Arrêt', fin: 'Terminus' };
const cadre = (v, corps) => html`<${Ecran} v=${v} ligne=${v.phase === 'fin' ? null : `${v.manche}/${v.total}`} texte=${TITRES[v.phase]} etape=${v.phase + v.manche}>
  ${v.phase !== 'fin' && html`<div class="jetons" role="img" aria-label=${`${v.jetons} jetons sur ${JETONS_DIX}`}>${Array.from({ length: JETONS_DIX }, (_, i) => html`<i key=${i} class=${i < v.jetons ? '' : 'perdu'}></i>`)}</div>`}${corps}<//>`;

const Theme = ({ t, numero }) => html`<div class="theme"><p class="grande-question">${t.texte}</p>
  <div class="echelle"><div class="barre-echelle">${Array.from({ length: 10 }, (_, i) => html`<i class=${numero === i + 1 ? 'ici' : ''}>${i + 1}</i>`)}</div><div class="bornes"><span>${t.bas}</span><span>${t.haut}</span></div></div></div>`;
const Numero = ({ v }) => html`<div class="mot-secret"><p>Ton numéro secret</p><strong class="enorme">${v.numero}</strong><p>Invente une réponse de cette force, sans dire ton numéro.</p></div>`;

const ChoisirTheme = ({ v, choisir }) => html`<p class="attente">${v.local ? `${nomDe(v, v.capitaine)}, c’est toi qui places.` : 'C’est toi qui places.'} Choisis la question.</p>
  ${v.propositions.map((t, n) => html`<button key=${n} class="carte-theme" onClick=${() => choisir({ n })}><strong>${t.texte}</strong><span>de « ${t.bas} » à « ${t.haut} »</span></button>`)}`;

const Places = ({ v }) => v.places.length > 0 && html`<ol class="places">${v.places.map((x) => html`<li key=${x.joueur} class=${x.erreur ? 'erreur' : ''}><b>${x.numero}</b><span><strong>${nomDe(v, x.joueur)}</strong>${v.reponses[x.joueur] ?? ''}</span>${x.erreur && html`<em>plus petit que le précédent</em>`}</li>`)}</ol>`;

const AClasser = ({ v, placer }) => html`<section><h2>${v.places.length ? 'Et ensuite ?' : 'Qui a le plus petit numéro ?'}</h2>
  <div class="a-classer">${v.aPlacer.map((p) => html`<button key=${p} class="simple" onClick=${() => placer(p)}><strong>${nomDe(v, p)}</strong>${v.reponses[p] && html`<span>${v.reponses[p]}</span>`}</button>`)}</div></section>`;

const Resultat = ({ v, suivant }) => html`<section class=${'resultat ' + (v.jetons <= 0 ? 'faux' : 'bon')}>
  <h2>${v.jetons <= 0 ? 'Plus un seul jeton' : v.erreurs ? `${pluriel(v.erreurs, 'erreur')}, il reste ${pluriel(v.jetons, 'jeton')}` : 'Ordre parfait !'}</h2>
  <p>${v.theme.texte}</p><${Places} v=${v} />
  <button class="principal large" onClick=${() => suivant({ manche: v.manche })}>${v.jetons <= 0 || v.manche >= v.total ? 'Voir le bilan' : 'Manche suivante'}</button></section>`;

const Final = ({ v, children }) => html`<section class=${'resultat ' + (v.jetons > 0 && !v.motif ? 'bon' : 'faux')}>
  <h2>${v.motif ? 'Partie arrêtée' : v.jetons > 0 ? `Gagné avec ${pluriel(v.jetons, 'jeton')} !` : 'Perdu, tous les jetons sont partis'}</h2>${v.motif && html`<p>${v.motif}</p>`}${children}
  <ul class="souvenirs">${v.historique.map((h) => html`<li>${h.theme} <strong>${h.erreurs ? pluriel(h.erreurs, 'erreur') : 'parfait'}</strong></li>`)}</ul></section>`;

export function DixSalon({ v, jeu, boutonsFin }) {
  const c = nomDe(v, v.capitaine), capitaine = v.role === 'capitaine', place = v.places.some((x) => x.joueur === v.moi);
  return cadre(v, {
    theme: () => (capitaine ? html`<${ChoisirTheme} v=${v} choisir=${(a) => jeu('theme', a)} />` : html`<p class="attente">${c} place tout le monde ce tour-ci, et choisit la question.</p><p class="note">Ensuite, tu recevras un numéro secret de 1 à 10.</p>`),
    reponses: () => html`<${Theme} t=${v.theme} numero=${v.numero} />
      ${v.numero && !place && html`<${Numero} v=${v} />`}
      ${capitaine ? html`<p class="note">${v.numero ? 'Donne ta réponse en premier, à voix haute. Puis classe tout le monde, toi compris.' : 'Écoute toutes les réponses, puis classe-les.'}</p><${Places} v=${v} /><${AClasser} v=${v} placer=${(qui) => jeu('placer', { qui })} />`
        : html`<p class="note">Dis ta réponse à voix haute, ou écris-la. ${c} vous classera du plus petit au plus grand.</p><${Places} v=${v} />
          <ul class="souvenirs">${v.aPlacer.filter((p) => v.reponses[p]).map((p) => html`<li key=${p}><strong>${nomDe(v, p)}</strong> ${v.reponses[p]}</li>`)}</ul>`}
      ${v.numero && !place && html`<footer class="barre-bas"><${Saisie} label="Ta réponse" max=${140} bouton=${v.reponses[v.moi] ? 'Remplacer' : 'Envoyer'} onEnvoi=${(texte) => { jeu('repondre', { texte }); }} /></footer>`}`,
    resultat: () => html`<${Resultat} v=${v} suivant=${(a) => jeu('suivant', a)} />`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

export function DixLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), c = v.capitaine, qui = v.aPlacer.find((p) => !v.ontVu.includes(p));
  return cadre(v, {
    theme: () => html`<${ChoisirTheme} v=${vueDe(c)} choisir=${(a) => agir(c, 'theme', a)} />`,
    numeros: () => html`<${Relais} key=${v.manche + qui} cle=${v.manche + qui} a=${nomDe(v, qui)} detail="Découvre ton numéro secret.">
      <${Numero} v=${vueDe(qui)} /><${Theme} t=${v.theme} numero=${vueDe(qui).numero} /><footer class="barre-bas"><button class="principal large" onClick=${() => agir(qui, 'vu')}>J’ai retenu mon numéro</button></footer><//>`,
    reponses: () => html`<${Theme} t=${v.theme} />
      ${!v.places.length && html`<p class="note">Chacun donne sa réponse à voix haute, ${nomDe(v, c)} en premier. Ensuite, ${nomDe(v, c)} touche les noms du plus petit au plus grand numéro.</p>`}
      <${Places} v=${v} /><${AClasser} v=${v} placer=${(p) => agir(c, 'placer', { qui: p })} />
      <${Secret} bouton="Revoir mon numéro" joueurs=${v.aPlacer.map((id) => ({ id, nom: nomDe(v, id) }))} contenu=${(p) => html`<${Numero} v=${vueDe(p)} />`} />`,
    resultat: () => html`<${Resultat} v=${v} suivant=${(a) => agir(c, 'suivant', a)} />`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}
