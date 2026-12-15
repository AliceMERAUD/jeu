// Salon en ligne : salle d'attente, puis la partie.
import { html, Confirmer, Bandeau, Regles, Saisie, useEcranAllume, useState } from '../ui.js';
import { JEUX } from '../jeux/index.js';
import { ChoixJeu, Reglages, Resume } from './reglages.js';
import { PiegesSalon } from './pieges.js';
import { UniqueSalon } from './unique.js';
import { BusSalon } from './bus.js';
import { BoiteSalon } from './boite.js';
import { QuiSalon } from './qui.js';
import { BilletSalon } from './billet.js';
import { DixSalon } from './dix.js';
import { BingoSalon } from './bingo.js';
import { BlindSalon } from './blind.js';
import { ValiseSalon } from './valise.js';
import { BacSalon } from './bac.js';
import { CodeSalon } from './code.js';
import { ImposteurSalon } from './imposteur.js';
import { AccesTrajet, PanneauTrajet } from './trajet.js';

const ECRANS = { pieges: PiegesSalon, unique: UniqueSalon, bus: BusSalon, boite: BoiteSalon, qui: QuiSalon, billet: BilletSalon, dix: DixSalon, bingo: BingoSalon, blind: BlindSalon, valise: ValiseSalon, bac: BacSalon, code: CodeSalon, imposteur: ImposteurSalon };

async function inviter(code, avertir) {
  const url = `${location.origin}/${code}`;
  try {
    if (navigator.share) await navigator.share({ title: 'Fond du bus', text: `Rejoins-nous, code ${code}`, url });
    else { await navigator.clipboard.writeText(url); avertir('Lien copié. Envoie-le aux autres.'); }
  } catch (e) { if (e.name !== 'AbortError') avertir(`Donne-leur cette adresse : ${url}`); }
}

export function Salon({ l }) {
  useEcranAllume();
  const s = l.salon, hote = s.hote === s.moi, jeu = JEUX[s.choix];
  const [paris, montrerParis] = useState(false);
  const acces = (compact) => html`<${AccesTrajet} t=${l.trajet} moi=${s.moi} compact=${compact} peut=${hote} ouvrir=${() => montrerParis(true)} demarrer=${(minutes) => { l.parier('demarrer', { minutes }); montrerParis(true); }} />`;
  const panneau = paris && l.trajet && html`<${PanneauTrajet} t=${l.trajet} moi=${s.moi} hote=${hote} decalage=${l.decalage} agir=${(type, a) => { l.parier(type, a); }} joueurs=${s.joueurs} fermer=${() => montrerParis(false)} />`;
  const coupure = l.statut !== 'ok' && html`<p class="coupure" role="status">Réseau perdu, reconnexion en cours. Ta place est gardée.</p>`;

  if (l.partie) {
    const Ecran = ECRANS[l.partie.jeu];
    const fin = l.partie.phase === 'fin';
    return html`<main class="partie">
      ${coupure}
      <${Ecran} v=${l.partie} salon=${s} jeu=${l.jeu} decalage=${l.decalage} boutonsFin=${hote ? html`
        <button class="principal large" onClick=${() => l.agir('rejouer')}>Rejouer</button>
        <button class="simple large" onClick=${() => l.agir('retour')}>Changer de jeu ou d’équipes</button>` : html`<p class="note">L’hôte peut relancer une partie.</p>`} />
      ${acces(true)}${panneau}
      <details class="menu">
        <summary>Salon ${s.code}</summary>
        <${Joueurs} l=${l} s=${s} hote=${hote} />
        <div class="actions">
          ${hote && !fin && html`<${Confirmer} question="Passer cette étape ?" onOui=${() => l.jeu('forcer')}>Débloquer : passer l’étape<//>`}
          ${hote && !fin && html`<${Confirmer} question="Arrêter pour tout le monde ?" onOui=${() => l.agir('retour')}>Arrêter la partie<//>`}
          <${Confirmer} question="Vraiment quitter ?" onOui=${() => l.quitter()}>Quitter le salon<//>
        </div>
      </details>
    </main>`;
  }

  const connectes = s.joueurs.filter((j) => j.connecte);
  const manque = jeu.min - connectes.length, trop = connectes.length > jeu.max;
  const desequilibre = jeu.equipes && [0, 1].some((e) => connectes.filter((j) => j.equipe === e).length < 2);
  return html`<main class="preparation">
    ${coupure}
    <${Bandeau} ligne=${s.code} texte="Départ" titre />
    <div class="corps">
      <div class="invitation">
        <p>Code du salon <strong>${s.code}</strong></p>
        <button class="simple" onClick=${() => inviter(s.code, l.avertir)}>Inviter</button>
      </div>
      ${acces(false)}${panneau}
      ${hote ? html`<${ChoixJeu} choix=${s.choix} onChange=${(id) => l.agir('choisir', { jeu: id })} />` : html`<h2>${jeu.nom}</h2>`}
      <p>${jeu.resume}</p>
      <${Regles} jeu=${jeu} />
      <section>
        <h2>${jeu.equipes ? 'Les équipes' : 'Les joueurs'}</h2>
        ${jeu.equipes ? html`<div class="equipes">
          ${[0, 1].map((e) => html`<div key=${e} class=${`equipe eq${e}`}>
            <h3>${s.nomsEquipes[e]}</h3>
            <${Joueurs} l=${l} s=${s} hote=${hote} equipe=${e} />
            ${s.joueurs.find((j) => j.id === s.moi).equipe !== e && html`<button class="simple" onClick=${() => l.agir('equipe', { equipe: e })}>M’asseoir ici</button>`}
          </div>`)}
        </div>` : html`<${Joueurs} l=${l} s=${s} hote=${hote} />`}
        ${jeu.equipes && hote && s.joueurs.length > 2 && html`<button class="lien" onClick=${() => l.agir('melanger')}>Mélanger les équipes</button>`}
      </section>
      ${jeu.ajouts && html`<section><h2>Ajouter ${jeu.ajouts.quoi === 'thème' ? 'un thème' : `une ${jeu.ajouts.quoi}`}</h2>
        <p class="note">Tout le monde peut en proposer, ça reste une surprise pour les autres. ${hote ? s.reglages.perso.length : s.reglages.nbPerso ?? 0} pour l’instant.</p>
        <${Saisie} label=${jeu.ajouts.label} placeholder=${jeu.ajouts.exemple} max=${140} bouton=${jeu.ajouts.bouton} onEnvoi=${(texte) => { l.agir('ajouter', { texte }); }} /></section>`}
      ${hote ? html`<${Reglages} key=${s.choix} jeu=${s.choix} r=${s.reglages} nb=${connectes.length} playlist=${(m) => l.playlist(m)} avis=${l.avis?.n} onChange=${(reglages) => l.agir('regler', { reglages })} />` : html`<${Resume} jeu=${s.choix} r=${s.reglages} />`}
      <footer class="barre-bas">
        ${hote ? html`<button class="principal large" disabled=${manque > 0 || trop || desequilibre || (jeu.reseau && !s.reglages.playlist)} onClick=${() => l.agir('lancer')}>
          ${trop ? `${jeu.max} joueurs au maximum pour ce jeu` : manque > 0 ? `Encore ${manque} joueur${manque > 1 ? 's' : ''} à inviter` : desequilibre ? 'Il faut 2 joueurs par équipe' : jeu.reseau && !s.reglages.playlist ? 'Choisis une playlist' : 'Lancer la partie'}
        </button>` : html`<p class="attente">L’hôte va lancer la partie.</p>`}
        <${Confirmer} classe="lien" question="Vraiment quitter ?" onOui=${() => l.quitter()}>Quitter le salon<//>
      </footer>
    </div>
  </main>`;
}

const Joueurs = ({ l, s, hote, equipe }) => html`<ul class="joueurs">
  ${s.joueurs.filter((j) => equipe === undefined || j.equipe === equipe).map((j) => html`<li key=${j.id} class=${j.connecte ? '' : 'absent'}>
    <strong>${j.nom}</strong>
    <small>${[j.id === s.moi && 'toi', j.id === s.hote && 'hôte', !j.connecte && 'hors ligne'].filter(Boolean).join(', ')}</small>
    ${hote && j.id !== s.moi && html`<${Confirmer} classe="croix" question="Retirer ?" onOui=${() => l.agir('exclure', { id: j.id })}>×<//>`}
  </li>`)}
</ul>`;
