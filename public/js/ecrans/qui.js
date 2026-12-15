// Qui du bus… ?
import { html, Relais, liste, nomDe, pluriel } from '../ui.js';
import { ChoixJoueur, Classement, Ecran, VoteAuDoigt, gagnants } from './commun.js';

const Question = ({ v }) => html`<p class="grande-question">${v.question}</p>`;
const cadre = (v, decalage, corps) => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `${v.numero}/${v.total}`} texte=${v.phase === 'fin' ? 'Terminus' : 'Qui du bus… ?'} etape=${v.phase + v.numero}>${corps}<//>`;

function Resultat({ v, suivant }) {
  const { voix, elus, bons } = v.resultat, max = voix[0]?.[1] ?? 1;
  return html`<${Question} v=${v} />
    <section class="resultat bon"><h2>${elus.length ? `${liste(elus.map((p) => nomDe(v, p)))} !` : 'Personne en particulier'}</h2>
      ${voix.length > 0 && html`<ul class="voix">${voix.map(([p, n]) => html`<li key=${p}><span>${nomDe(v, p)}</span><i style=${{ width: `${(n / max) * 100}%` }}></i><b>${n}</b></li>`)}</ul>
        <p>${bons.length ? `1 point pour ${liste(bons.map((p) => nomDe(v, p)))}.` : 'Les voix sont trop éparpillées, personne ne marque.'}</p>`}
      <button class="principal large" onClick=${() => suivant({ numero: v.numero })}>${v.numero < v.total ? 'Question suivante' : 'Voir le bilan'}</button>
    </section>`;
}

function Final({ v, children }) {
  const g = gagnants(v, v.points), stars = gagnants(v, v.elections), comptes = v.ordre.some((p) => v.points[p]);
  return html`<section class="resultat bon"><h2>${comptes ? `${liste(g)} ${g.length > 1 ? 'connaissent' : 'connaît'} le mieux le groupe` : stars.length ? `${liste(stars)}, star${stars.length > 1 ? 's' : ''} du bus` : 'Terminus'}</h2>
    ${v.motif && html`<p>${v.motif}</p>`}${children}
    ${comptes && html`<${Classement} v=${v} points=${v.points} />`}
    <h3>Les plus désignés</h3><${Classement} v=${v} points=${v.elections} unite="fois" />
    <ul class="souvenirs">${v.historique.filter((h) => h.elus.length).map((h) => html`<li>${h.question} <strong>${liste(h.elus.map((p) => nomDe(v, p)))}</strong></li>`)}</ul>
  </section>`;
}

export function QuiSalon({ v, jeu, decalage, boutonsFin }) {
  return cadre(v, decalage, {
    vote: () => html`<${Question} v=${v} />
      ${v.ordre.includes(v.moi) ? html`<${ChoixJoueur} v=${v} choisi=${v.monVote} onChoix=${(pour) => jeu('voter', { pour })} />
        <p class="note">${v.monVote ? 'Vote enregistré, tu peux encore changer.' : 'Ton vote reste secret.'} ${pluriel(v.ontVote.length, 'vote')} sur ${v.ordre.length}.</p>` : html`<p class="note">Tu regardes cette question.</p>`}`,
    resultat: () => html`<${Resultat} v=${v} suivant=${(a) => jeu('suivant', a)} />`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

export function QuiLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), un = v.ordre[0], votant = v.ordre.find((p) => !v.ontVote.includes(p));
  return cadre(v, 0, {
    vote: () => (v.secret ? html`<${Relais} key=${v.numero + votant} cle=${v.numero + votant} a=${nomDe(v, votant)} detail="Vote en secret, puis passe le téléphone.">
        <${Question} v=${v} /><${ChoixJoueur} v=${v} onChoix=${(pour) => agir(votant, 'voter', { pour })} /><//>`
      : html`<${Question} v=${v} /><${VoteAuDoigt} key=${v.numero} v=${v} consigne="Lis la question à voix haute. À la fin du décompte, tout le monde pointe quelqu’un." onChoix=${(pour) => agir(un, 'designer', { pour })} />
        <button class="lien" onClick=${() => agir(un, 'passer')}>Passer cette question</button>`),
    resultat: () => html`<${Resultat} v=${v} suivant=${(a) => agir(un, 'suivant', a)} />`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}
