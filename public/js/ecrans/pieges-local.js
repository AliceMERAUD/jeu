// Mots piégés sur un téléphone qu'on se passe. On parle à voix haute, les piégeurs gardent le téléphone.
import { html, Confirmer, Relais, Saisie, liste, nomDe } from '../ui.js';
import { EnTete, Final, MotSecret, Resultat } from './pieges.js';
import { DuoLocal } from './duo.js';

export function PiegesLocal({ vueDe, agir, boutonsFin }) {
  if (vueDe(null).mode === 'duo') return html`<${DuoLocal} vueDe=${vueDe} agir=${agir} boutonsFin=${boutonsFin} />`;
  const public_ = vueDe(null);
  const { meneur, active, phase, tour } = public_;
  const adverse = public_.equipes[1 - active];
  const piegeur = adverse.joueurs[0];
  const v = vueDe(phase === 'pret' ? meneur : piegeur);
  const nomMeneur = nomDe(v, meneur);

  const corps = {
    pret: () => html`<${Relais} key=${'m' + tour} cle=${'m' + tour} a=${nomMeneur} equipe=${active} detail=${`Meneur pour « ${v.equipes[active].nom} ». Personne d’autre ne regarde.`}>
      <${MotSecret} mot=${v.mot} />
      <p class="note">Retiens-le bien. L’équipe d’en face va le voir et choisir ses pièges.</p>
      <footer class="barre-bas">
        <button class="principal large" onClick=${() => agir(meneur, 'pret')}>Je l’ai retenu</button>
        ${v.changements > 0 && html`<button class="simple large" onClick=${() => agir(meneur, 'changer')}>Changer de mot (${v.changements} fois)</button>`}
      </footer>
    <//>`,
    passage: () => html`<section class=${`relais eq${1 - active}`}>
      <div class="siege"><p>Passe le téléphone à l’équipe</p><h2>${adverse.nom}</h2><p>${liste(adverse.joueurs.map((p) => nomDe(v, p)))}, cachez l’écran et parlez tout bas.</p></div>
      <button class="principal" onClick=${() => agir(piegeur, 'pret')}>Lancer le chrono des pièges</button>
    </section>`,
    pieges: () => {
      const tries = [...v.props].sort((a, b) => b.total - a.total || a.id - b.id);
      return html`
        <${MotSecret} mot=${v.mot}>${nomMeneur} doit faire deviner<//>
        <p class="note">Proposez des mots, puis votez à main levée avec + et −. Les ${v.reglages.nbPieges} premiers deviennent des pièges.</p>
        <ul class="props local">
          ${tries.map((p) => html`<li key=${p.id} class=${v.retenus.includes(p.id) ? 'retenu' : ''}>
            <strong>${p.mot}</strong>
            <button aria-label=${`Un vote de moins pour ${p.mot}`} onClick=${() => agir(piegeur, 'voter', { id: p.id, n: -1 })}>−</button>
            <b>${p.total}</b>
            <button aria-label=${`Un vote de plus pour ${p.mot}`} onClick=${() => agir(piegeur, 'voter', { id: p.id, n: 1 })}>+</button>
          </li>`)}
        </ul>
        ${!tries.length && html`<p class="vide">Quels mots ${nomMeneur} va dire en premier ?</p>`}
        <footer class="barre-bas">
          <${Saisie} label="Mot piège" max=${30} bouton="Ajouter" onEnvoi=${(mot) => agir(piegeur, 'proposer', { mot })} />
          <button class="simple large" onClick=${() => agir(piegeur, 'valider')}>Poser ces pièges</button>
        </footer>`;
    },
    'pieges-poses': () => html`
      <h2>Vos pièges sont posés</h2>
      <ul class="etiquettes">${v.pieges.map((p) => html`<li key=${p.id}>${p.mot}</li>`)}</ul>
      ${!v.pieges.length && html`<p class="vide">Aucun piège : ${nomMeneur} peut tout dire.</p>`}
      <p>Gardez le téléphone. Quand ${nomMeneur} vous fait signe, lancez le chrono. Les indices et les réponses se donnent à voix haute.</p>
      <footer class="barre-bas"><button class="principal large" onClick=${() => agir(piegeur, 'pret')}>Lancer le chrono</button></footer>`,
    devine: () => html`
      <${MotSecret} mot=${v.mot}>${nomMeneur} fait deviner<//>
      <p class="note">Vous entendez un piège ? Appuyez dessus.</p>
      <div class="pieges">${v.pieges.map((p) => html`<${Confirmer} key=${p.id} classe="stop" question="C’est dit ?" onOui=${() => agir(piegeur, 'accuser', { piege: p.id })}>${p.mot}<//>`)}</div>
      <footer class="barre-bas"><button class="principal large" onClick=${() => agir(piegeur, 'trouve')}>Ils ont trouvé</button></footer>`,
    resultat: () => html`<${Resultat} v=${v} suivant=${(a) => agir(piegeur, 'suivant', a)} />`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[phase];
  return html`<${EnTete} v=${v} decalage=${0} /><div class="corps">${corps()}</div>`;
}
