// L'imposteur a triché : mini-jeu, classement, vote, révélation.
import { html, Relais, liste, nomDe, pluriel } from '../ui.js';
import { miniDe } from '../jeux/minis.js';
import { ChoixJoueur, Classement, Ecran, gagnants } from './commun.js';
import { Mini } from './minis.js';

const TITRES = { jeu: 'Mini-jeu', vote: 'Qui a triché ?', resultat: 'Démasqué ?', fin: 'Terminus' };
const cadre = (v, decalage, corps) => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `${v.manche}/${v.total}`} texte=${TITRES[v.phase]} etape=${v.phase + v.manche}>${corps}<//>`;
const Scores = ({ v }) => { const m = miniDe(v.mini); return html`<section><h2>${m.nom}</h2><ol class="classement">${v.classement.map((x) => html`<li key=${x.joueur} class=${x.place === 1 ? 'premier' : ''}><span>${x.place}</span><strong>${nomDe(v, x.joueur)}<small>${x.score === null ? 'pas joué' : m.dire(x.score)}</small></strong><b>+${x.points}</b></li>`)}</ol></section>`; };

function Resultat({ v, suivant }) {
  const r = v.resultat, i = nomDe(v, r.imposteur);
  return html`<section class=${'resultat ' + (r.echappe ? 'faux' : 'bon')}><h2>${i} avait l’aide !</h2>
    <p>Son aide : « ${miniDe(v.mini).aide.replace('Pour toi, ', '').replace(/^./, (c) => c.toLowerCase())} »</p>
    <p>${r.bons.length ? `${liste(r.bons.map((p) => nomDe(v, p)))} ${r.bons.length > 1 ? 'ont' : 'a'} trouvé et ${r.bons.length > 1 ? 'volent' : 'vole'} ${pluriel(r.vole, 'point')}${r.bons.length > 1 ? ' en tout' : ''}.` : 'Personne n’a trouvé.'}${r.bonus ? ` ${i} s’en tire et gagne ${pluriel(r.bonus, 'point')} de bonus.` : ''}</p>
    <${Classement} v=${v} points=${v.points} />
    <button class="principal large" onClick=${() => suivant({ manche: v.manche })}>${v.manche < v.total ? 'Mini-jeu suivant' : 'Voir le classement'}</button></section>`;
}
function Final({ v, children }) {
  const g = gagnants(v, v.points);
  return html`<section class="resultat bon"><h2>${g.length ? `${liste(g)} ${g.length > 1 ? 'gagnent' : 'gagne'} !` : 'Terminus'}</h2>${v.motif && html`<p>${v.motif}</p>`}${children}<${Classement} v=${v} points=${v.points} />
    <table class="historique"><thead><tr><th>Mini-jeu</th><th>Premier</th><th>Imposteur</th></tr></thead><tbody>${v.historique.map((h) => html`<tr><td>${miniDe(h.mini).nom}</td><td>${nomDe(v, h.gagnant)}</td><td>${nomDe(v, h.imposteur)}</td></tr>`)}</tbody></table></section>`;
}
const regle = (v) => html`<p class="note">Trouver l’imposteur rapporte ${pluriel(v.vol, 'point')}, pris dans sa poche. S’il échappe à plus de la moitié d’entre vous, il gagne ${pluriel(v.bonus, 'point')}.</p>`;

export function ImposteurSalon({ v, jeu, decalage, boutonsFin }) {
  const joue = v.role === 'joueur';
  return cadre(v, decalage, {
    jeu: () => (joue && !v.ontFini.includes(v.moi) ? html`<${Mini} key=${v.manche} id=${v.mini} tirage=${v.tirage} aide=${v.aide} fini=${(valeur) => jeu('score', { manche: v.manche, valeur })} />`
      : html`<p class="attente">${joue ? 'C’est fini pour toi. On attend les autres.' : 'Tu joueras à la prochaine manche.'}</p><p class="note">${v.ontFini.length} sur ${v.ordre.length} ont terminé.</p>`),
    vote: () => html`<${Scores} v=${v} />${regle(v)}
      ${joue && html`<section><h2>Qui avait l’aide ?</h2>${v.aide && html`<p class="note">Vote pour quelqu’un d’autre, l’air de rien.</p>`}<${ChoixJoueur} v=${v} ids=${v.ordre.filter((p) => p !== v.moi)} choisi=${v.monVote} onChoix=${(pour) => jeu('voter', { pour })} /></section>`}
      <p class="note">${v.ontVote.length} sur ${v.ordre.length} ont voté.</p>`,
    resultat: () => html`<${Resultat} v=${v} suivant=${(a) => jeu('suivant', a)} />`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

export function ImposteurLocal({ vueDe, agir, boutonsFin }) {
  const tous = vueDe(null), { phase, manche, ordre } = tous;
  const joueur = phase === 'jeu' ? ordre.find((p) => !tous.ontFini.includes(p)) : phase === 'vote' ? ordre.find((p) => !tous.ontVote.includes(p)) : ordre[0], v = vueDe(joueur), cle = `${phase}${manche}${joueur}`;
  return cadre(tous, 0, {
    jeu: () => html`<${Relais} key=${cle} cle=${cle} a=${nomDe(v, joueur)} detail=${`${miniDe(v.mini).nom}. Joue sans montrer l’écran.`}><${Mini} id=${v.mini} tirage=${v.tirage} aide=${v.aide} fini=${(valeur) => agir(joueur, 'score', { manche, valeur })} /><//>`,
    vote: () => html`${tous.ontVote.length === 0 && html`<${Scores} v=${tous} />`}
      <${Relais} key=${cle} cle=${cle} a=${nomDe(v, joueur)} bouton="Voter en secret" detail=${tous.ontVote.length ? 'Vote sans montrer l’écran.' : 'Regardez d’abord tous les scores, puis votez chacun votre tour.'}>
        <${Scores} v=${tous} />${regle(v)}<h2>Qui avait l’aide ?</h2>${v.aide && html`<p class="note">C’était toi. Vote pour quelqu’un d’autre, l’air de rien.</p>`}<${ChoixJoueur} v=${v} ids=${ordre.filter((p) => p !== joueur)} onChoix=${(pour) => agir(joueur, 'voter', { pour })} /><//>`,
    resultat: () => html`<${Resultat} v=${tous} suivant=${(a) => agir(ordre[0], 'suivant', a)} />`,
    fin: () => html`<${Final} v=${tous}>${boutonsFin}<//>`,
  }[phase]());
}
