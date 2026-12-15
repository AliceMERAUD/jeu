// Indice unique, chacun son téléphone. Les morceaux sont réutilisés par la version à un téléphone.
import { html, Girouette, Plan, Saisie, liste, nomDe, pluriel, useHaut, useState } from '../ui.js';
import { appreciation } from '../jeux/unique.js';
import { MotSecret } from './pieges.js';

const TITRES = { choix: 'Choix', indices: 'Indices', tri: 'Contrôle', reponse: 'Réponse', resultat: 'Arrêt', fin: 'Terminus' };
const ISSUES = { bon: 'bon', faux: 'faux', passe: 'nul', annules: 'nul' };

export function EnTete({ v, decalage }) {
  useHaut(`${v.numero}${v.phase}`);
  // Chaque erreur avale une carte : on la montre sur le plan de ligne.
  const arrets = v.historique.map((h) => ISSUES[h.type]);
  const jouees = v.phase === 'fin' ? arrets.length : v.numero;
  const total = Math.max(jouees + v.restantes, arrets.length);
  return html`
    <${Girouette} ligne=${v.phase === 'fin' ? null : v.numero} texte=${TITRES[v.phase]} fin=${v.fin} decalage=${decalage} />
    <div class="scores">
      <div class="score commun"><span>Mots trouvés</span><strong>${v.score}</strong></div>
      <div class="score commun"><span>Cartes restantes</span><strong>${v.restantes}</strong></div>
    </div>
    <${Plan} total=${total} courant=${v.phase === 'fin' || v.phase === 'resultat' ? -1 : v.numero - 1} arrets=${arrets} />`;
}

export const ChoixNumero = ({ v, choisir }) => html`
  <h2>Choisis un numéro</h2>
  <p class="note">${v.barres.length ? 'Quelqu’un ne connaissait pas ce mot. Prends un autre numéro.' : 'Chaque numéro cache un mot que tu devras deviner.'}</p>
  <div class="numeros">${[1, 2, 3, 4, 5].map((n) => html`<button key=${n} disabled=${v.barres.includes(n)} onClick=${() => choisir(n)}>${n}</button>`)}</div>`;

export function EcrireIndice({ v, envoyer, inconnu, deja = [] }) {
  const [textes, ecrire] = useState(deja.length ? deja : Array(v.parJoueur).fill(''));
  return html`
    <${MotSecret} mot=${v.mot}>${nomDe(v, v.devin)} doit deviner<//>
    <form class="indices-form" onSubmit=${(e) => { e.preventDefault(); envoyer(textes); }}>
      ${textes.map((t, i) => html`<div key=${i}>
        <label for=${'indice' + i}>${textes.length > 1 ? `Indice ${i + 1}` : 'Ton indice, en un seul mot'}</label>
        <input id=${'indice' + i} maxlength="30" autocomplete="off" autocapitalize="off" value=${t} autofocus=${i === 0}
          onInput=${(e) => ecrire(textes.map((x, k) => (k === i ? e.target.value : x)))} />
      </div>`)}
      <button class="principal large">${deja.length ? 'Remplacer mon indice' : 'Valider mon indice'}</button>
    </form>
    <p class="note">Si quelqu’un écrit la même chose que toi, vos indices disparaissent. Sois original.</p>
    <button class="simple large" onClick=${inconnu}>On ne connaît pas ce mot</button>`;
}

export function Tri({ v, basculer, montrer }) {
  const reste = v.indices.filter((i) => !i.annule).length;
  return html`
    <${MotSecret} mot=${v.mot}>${nomDe(v, v.devin)} doit deviner<//>
    <h2>On compare les indices</h2>
    <p class="note">Les doublons sont déjà barrés. Touche un indice pour l’annuler ou le remettre.</p>
    <ul class="ardoises">
      ${v.indices.map((i) => html`<li key=${i.id}><button class=${i.annule ? 'annule' : ''} aria-pressed=${i.annule} onClick=${() => basculer(i.id)}>
        <strong>${i.texte}</strong><span>${nomDe(v, i.par)}${i.annule ? `, ${i.raison}` : ''}</span>
      </button></li>`)}
    </ul>
    <footer class="barre-bas"><button class="principal large" onClick=${montrer}>${reste ? `Montrer ${pluriel(reste, 'indice')} à ${nomDe(v, v.devin)}` : 'Tout est annulé, carte suivante'}</button></footer>`;
}

const Ardoises = ({ v, indices }) => html`<ul class="ardoises">${indices.map((i) => html`<li key=${i.id}><div class=${i.annule ? 'annule' : ''}><strong>${i.texte}</strong><span>${nomDe(v, i.par)}</span></div></li>`)}</ul>`;

export const Repondre = ({ v, repondre, passer }) => html`
  <h2>Quel est le mot ?</h2>
  <${Ardoises} v=${v} indices=${v.indices} />
  ${v.annules > 0 && html`<p class="note">${v.annules > 1 ? `${v.annules} indices ont été annulés.` : '1 indice a été annulé.'}</p>`}
  <footer class="barre-bas">
    <${Saisie} auto label="Ta réponse" bouton="Répondre" onEnvoi=${repondre} />
    <button class="simple large" onClick=${passer}>Passer</button>
    <p class="note">Une seule réponse. Si elle est fausse, vous perdez aussi la carte suivante.</p>
  </footer>`;

export function Resultat({ v, accepter, suivant }) {
  const r = v.resultat;
  const titre = { bon: 'Trouvé !', faux: 'Raté', passe: 'Carte passée', annules: 'Tous les indices sont annulés' }[r.type];
  return html`<section class=${'resultat ' + ISSUES[r.type]}>
    <h2>${titre}</h2>
    ${r.reponse && html`<p>${nomDe(v, v.devin)} a répondu « ${r.reponse} ».</p>`}
    ${v.mot && html`<${MotSecret} mot=${v.mot}>Le mot était<//>`}
    ${v.indices.length > 0 && html`<${Ardoises} v=${v} indices=${v.indices} />`}
    <button class="principal large" onClick=${() => suivant({ numero: v.numero })}>${v.restantes ? 'Carte suivante' : 'Voir le score final'}</button>
    ${r.type === 'faux' && accepter && html`<button class="simple large" onClick=${accepter}>C’était assez proche, on compte le point</button>`}
  </section>`;
}

export const Final = ({ v, children }) => html`<section class="resultat bon">
  <h2>${pluriel(v.score, 'mot')} sur ${v.cartes}</h2>
  <p>${v.motif ?? appreciation(v.score, v.cartes)}</p>
  ${children}
  <table class="historique">
    <thead><tr><th>Mot</th><th>Devin</th><th>Résultat</th></tr></thead>
    <tbody>${v.historique.map((h) => html`<tr><td>${h.mot}</td><td>${nomDe(v, h.devin)}</td><td><i class=${`point ${ISSUES[h.type]}`}></i>${{ bon: 'trouvé', faux: 'raté', passe: 'passé', annules: 'annulé' }[h.type]}</td></tr>`)}</tbody>
  </table>
</section>`;

export function UniqueSalon({ v, jeu, decalage, boutonsFin }) {
  const devin = nomDe(v, v.devin);
  const [modifier, changer] = useState(null);
  const manquent = v.donneurs.filter((p) => !v.ontEcrit.includes(p)).map((p) => nomDe(v, p));
  const corps = {
    choix: () => (v.role === 'devin' ? html`<${ChoixNumero} v=${v} choisir=${(n) => jeu('choisir', { n })} />`
      : html`<p class="attente">${devin} est le devin et choisit un numéro.</p><p class="note">Dès que c’est fait, tu verras le mot et tu écriras ton indice.</p>`),
    indices: () => {
      const ecrit = v.ontEcrit.includes(v.moi), cle = `${v.numero}-${v.barres.length}`;
      if (v.role === 'donneur' && (!ecrit || modifier === cle)) {
        return html`<${EcrireIndice} key=${cle + ecrit} v=${v} deja=${v.mesIndices} inconnu=${() => jeu('inconnu')}
          envoyer=${(textes) => { jeu('indice', { textes }); changer(null); }} />`;
      }
      return html`
        ${ecrit && html`<${MotSecret} mot=${v.mot}>Ton indice : ${liste(v.mesIndices)}<//>`}
        <p class="attente">${v.role === 'devin' ? 'Les autres écrivent leurs indices.' : 'On attend les autres indices.'}</p>
        <p class="note">Encore ${liste(manquent)}.</p>
        ${ecrit && html`<button class="simple large" onClick=${() => changer(cle)}>Changer mon indice</button>`}`;
    },
    tri: () => (v.role === 'devin' ? html`<p class="attente">Les autres comparent leurs indices.</p><p class="note">Les doublons sont supprimés avant que tu les voies.</p>`
      : html`<${Tri} v=${v} basculer=${(id) => jeu('basculer', { id })} montrer=${() => jeu('montrer')} />`),
    reponse: () => (v.role === 'devin' ? html`<${Repondre} v=${v} repondre=${(texte) => { jeu('repondre', { texte }); }} passer=${() => jeu('passer')} />`
      : html`<${MotSecret} mot=${v.mot}>${devin} cherche<//><p class="note">Silence, on ne l’aide pas.</p><${Ardoises} v=${v} indices=${v.indices} />`),
    resultat: () => html`<${Resultat} v=${v} suivant=${(a) => jeu('suivant', a)} accepter=${v.role === 'donneur' && (() => jeu('accepter'))} />`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase];
  return html`<${EnTete} v=${v} decalage=${decalage} /><div class="corps">${corps()}</div>`;
}
