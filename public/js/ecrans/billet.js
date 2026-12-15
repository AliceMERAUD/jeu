// Le passager sans billet
import { html, Confirmer, Relais, Secret, liste, nomDe, useState } from '../ui.js';
import { ChoixJoueur, Classement, Ecran, VoteAuDoigt, gagnants } from './commun.js';

const TITRES = { cartes: 'Les billets', discussion: 'Discussion', vote: 'Vote', chance: 'Dernière chance', resultat: 'Contrôle !', fin: 'Terminus' };
const cadre = (v, decalage, corps) => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `${v.manche}/${v.total}`} texte=${TITRES[v.phase]} etape=${v.phase + v.manche}>${corps}<//>`;

// Même couleur et même forme avec ou sans billet : de loin, les voisins ne doivent rien remarquer.
const Billet = ({ carte }) => (carte.intrus ? html`<div class="billet sans"><p>Tu n’as pas de billet !</p><strong>Destination inconnue</strong><p>Fais semblant de savoir, écoute bien, et devine où va le bus.</p></div>`
  : html`<div class="billet"><p>Ton billet</p><strong>${carte.lieu}</strong><p>Trouve qui n’a pas de billet, sans donner la destination.</p></div>`);

/** La liste des destinations : on raye en touchant, ou on choisit quand c'est le moment de deviner. */
function Destinations({ v, choisir }) {
  const [raye, rayer] = useState([]);
  return html`<section><h2>${choisir ? 'Où va le bus ?' : 'Destinations possibles'}</h2>
    ${!choisir && html`<p class="note">Touche pour rayer celles que tu élimines.</p>`}
    <div class="destinations">${v.liste.map((l) => (choisir
      ? html`<${Confirmer} key=${l} question=${`${l}, sûr ?`} onOui=${() => choisir(l)}>${l}<//>`
      : html`<button key=${l} type="button" class=${raye.includes(l) ? 'raye' : ''} aria-pressed=${raye.includes(l)} onClick=${() => rayer(raye.includes(l) ? raye.filter((x) => x !== l) : [...raye, l])}>${l}</button>`))}</div></section>`;
}

function Resultat({ v, suivant }) {
  const r = v.resultat, i = nomDe(v, v.intrus);
  const texte = {
    devine: `${i} a trouvé la destination${r.demasque ? ' juste après s’être fait démasquer' : ''}.`,
    rate: r.propose ? `${i} a proposé « ${r.propose} ». Raté !` : `${i} s’est fait démasquer et n’a pas trouvé.`,
    echappe: r.accuse ? `Vous avez accusé ${nomDe(v, r.accuse)}, qui avait bien un billet.` : 'Égalité au vote, le contrôle n’a rien donné.',
  }[r.type];
  return html`<section class=${'resultat ' + (r.intrusGagne ? 'faux' : 'bon')}>
    <h2>${r.intrusGagne ? `${i} voyageait sans billet et gagne 2 points` : 'Démasqué ! 1 point pour tous les autres'}</h2>
    <p>${texte}</p><div class="mot-secret"><p>Le bus allait ici</p><strong>${v.lieu}</strong></div>
    <${Classement} v=${v} points=${v.points} />
    <button class="principal large" onClick=${() => suivant({ manche: v.manche })}>${v.manche < v.total ? 'Manche suivante' : 'Voir le classement'}</button>
  </section>`;
}

function Final({ v, children }) {
  const g = gagnants(v, v.points);
  return html`<section class="resultat bon"><h2>${g.length ? `${liste(g)} ${g.length > 1 ? 'gagnent' : 'gagne'} !` : 'Terminus'}</h2>${v.motif && html`<p>${v.motif}</p>`}${children}
    <${Classement} v=${v} points=${v.points} />
    <ul class="souvenirs">${v.historique.map((h) => html`<li>${h.lieu} : ${nomDe(v, h.intrus)} ${h.intrusGagne ? 'a filé' : 's’est fait prendre'}</li>`)}</ul></section>`;
}

export function BilletSalon({ v, jeu, decalage, boutonsFin }) {
  const [cache, cacher] = useState(false), [devine, deviner] = useState(false);
  const intrus = v.carte?.intrus, spectateur = v.role === 'spectateur';
  const proposer = (lieu) => { deviner(false); jeu('deviner', { lieu }); };
  const corps = {
    cartes: () => html`${v.carte && html`<${Billet} carte=${v.carte} />`}
      ${v.ontVu.includes(v.moi) || spectateur ? html`<p class="attente">On attend que tout le monde ait vu son billet.</p><p class="note">${v.ontVu.length} sur ${v.ordre.length}</p>`
        : html`<button class="principal large" onClick=${() => jeu('vu')}>C’est vu</button>`}`,
    discussion: () => html`<p class="attente">${nomDe(v, v.premier)} pose la première question, à voix haute.</p>
      ${v.carte && (cache ? html`<button class="simple large" onClick=${() => cacher(false)}>Revoir mon billet</button>` : html`<${Billet} carte=${v.carte} /><button class="lien" onClick=${() => cacher(true)}>Cacher mon billet</button>`)}
      ${devine ? html`<${Destinations} v=${v} choisir=${proposer} /><button class="lien" onClick=${() => deviner(false)}>Annuler</button>` : html`<${Destinations} key=${v.manche} v=${v} />`}
      ${!spectateur && html`<footer class="barre-bas">
        ${!devine && html`<button class="principal large" onClick=${() => (intrus ? deviner(true) : jeu('deviner', {}))}>Je n’ai pas de billet : deviner</button>`}
        <button class="simple large" aria-pressed=${v.pretsAuVote.includes(v.moi)} onClick=${() => jeu('voter')}>Passer au vote (${v.pretsAuVote.length}/${Math.floor(v.ordre.length / 2) + 1})</button></footer>`}`,
    vote: () => html`<p class="attente">Qui n’a pas de billet ?</p>
      ${spectateur ? '' : html`<${ChoixJoueur} v=${v} ids=${v.ordre.filter((p) => p !== v.moi)} choisi=${v.monVote} onChoix=${(pour) => jeu('voter', { pour })} />`}
      <p class="note">${v.ontVote.length} sur ${v.ordre.length} ont voté. En cas d’égalité, le passager sans billet s’échappe.</p>`,
    chance: () => (intrus ? html`<p class="attente">Démasqué ! Il te reste une chance.</p><${Destinations} v=${v} choisir=${proposer} />`
      : html`<p class="attente">${nomDe(v, v.intrus)} n’avait pas de billet !</p><p class="note">Encore une chance de deviner la destination. Ne dites rien.</p>`),
    resultat: () => html`<${Resultat} v=${v} suivant=${(a) => jeu('suivant', a)} />`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]();
  return cadre(v, decalage, html`${spectateur && v.phase !== 'fin' && html`<p class="note">Tu joueras à la prochaine manche.</p>`}${corps}`);
}

export function BilletLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), un = v.ordre[0], [devine, deviner] = useState(false);
  const qui = v.ordre.find((p) => !v.ontVu.includes(p));
  const proposer = (lieu) => { deviner(false); agir(un, 'deviner', { lieu }); };
  return cadre(v, 0, {
    cartes: () => html`<${Relais} key=${v.manche + qui} cle=${v.manche + qui} a=${nomDe(v, qui)} detail="Découvre ton billet sans le montrer.">
      <${Billet} carte=${vueDe(qui).carte} /><footer class="barre-bas"><button class="principal large" onClick=${() => agir(qui, 'vu')}>C’est vu</button></footer><//>`,
    discussion: () => html`<p class="attente">${nomDe(v, v.premier)} pose la première question.</p><p class="note">Posez le téléphone au milieu. Celui qui répond pose la question suivante.</p>
      ${devine ? html`<${Destinations} v=${v} choisir=${proposer} /><button class="lien" onClick=${() => deviner(false)}>Annuler</button>` : html`
        <${Destinations} key=${v.manche} v=${v} />
        <${Secret} bouton="Revoir mon billet" joueurs=${v.ordre.map((id) => ({ id, nom: nomDe(v, id) }))} contenu=${(p) => html`<${Billet} carte=${vueDe(p).carte} />`} />
        <${Confirmer} classe="simple large" question="Te dévoiler devant tout le monde ?" onOui=${() => deviner(true)}>C’est moi, sans billet : je devine<//>
        <footer class="barre-bas"><button class="principal large" onClick=${() => agir(un, 'voter')}>Passer au vote</button></footer>`}`,
    vote: () => html`<${VoteAuDoigt} key=${v.manche} v=${v} consigne="À la fin du décompte, tout le monde pointe la personne qui n’a pas de billet." onChoix=${(pour) => agir(un, 'designer', { pour })} />`,
    chance: () => html`<p class="attente">${nomDe(v, v.intrus)} n’avait pas de billet !</p><p class="note">Dernière chance : donne-lui le téléphone pour deviner la destination.</p><${Destinations} v=${v} choisir=${proposer} />`,
    resultat: () => html`<${Resultat} v=${v} suivant=${(a) => agir(un, 'suivant', a)} />`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}
