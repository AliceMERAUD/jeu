// Indice unique sur un téléphone qu'on se passe.
import { html, Relais, nomDe } from '../ui.js';
import { ChoixNumero, EcrireIndice, EnTete, Final, Repondre, Resultat, Tri } from './unique.js';

export function UniqueLocal({ vueDe, agir, boutonsFin }) {
  const { devin, phase, numero, donneurs, ontEcrit, barres } = vueDe(null);
  const ecrivain = donneurs.find((p) => !ontEcrit.includes(p));
  const qui = { choix: devin, indices: ecrivain, reponse: devin }[phase] ?? donneurs[0];
  const v = vueDe(qui);
  const nomDevin = nomDe(v, devin);
  const cle = `${numero}-${phase}-${qui}-${barres.length}`;
  const moi = (type) => (a) => agir(qui, type, a);

  const corps = {
    choix: () => html`<p class="attente">${nomDevin}, tu es le devin.</p><${ChoixNumero} v=${v} choisir=${(n) => agir(devin, 'choisir', { n })} />`,
    indices: () => html`<${Relais} key=${cle} cle=${cle} a=${nomDe(v, qui)} detail=${`${nomDevin} ne doit pas voir l’écran.`}>
      <${EcrireIndice} v=${v} envoyer=${(textes) => agir(qui, 'indice', { textes })} inconnu=${() => agir(qui, 'inconnu')} />
    <//>`,
    tri: () => html`<${Relais} key=${cle} cle=${cle} a="tout le monde" detail=${`Tout le monde sauf ${nomDevin}, qui ferme les yeux.`} bouton=${`${nomDevin} ne regarde pas`}>
      <${Tri} v=${v} basculer=${(id) => agir(qui, 'basculer', { id })} montrer=${moi('montrer')} />
    <//>`,
    reponse: () => html`<${Relais} key=${cle} cle=${cle} a=${nomDevin} detail="Les autres, plus un mot.">
      <${Repondre} v=${v} repondre=${(texte) => agir(devin, 'repondre', { texte })} passer=${() => agir(devin, 'passer')} />
    <//>`,
    resultat: () => html`<${Resultat} v=${v} suivant=${(a) => agir(qui, 'suivant', a)} accepter=${() => agir(qui, 'accepter')} />`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[phase];
  return html`<${EnTete} v=${v} decalage=${0} /><div class="corps">${corps()}</div>`;
}
