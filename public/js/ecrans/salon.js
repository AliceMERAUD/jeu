// Salon en ligne : salle d'attente, puis la partie.
import { html, Confirmer, Bandeau, Saisie, liste, useEcranAllume, useEffect, useState } from '../ui.js';
import { JEUX } from '../jeux/index.js';
import { Reglages, Resume } from './reglages.js';
import { ChoixJeu, FicheJeu, PanneauRegles, jouable, plusVote } from './choix.js';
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
import { IaSalon } from './ia.js';
import { CinqSalon } from './cinq.js';
import { ImposteurSalon } from './imposteur.js';
import { Chat, ReglagesChat } from './chat.js';
import { AccesTrajet, PanneauTrajet } from './trajet.js';
import { AccesKiller, PanneauKiller } from './killer.js';

const ECRANS = { pieges: PiegesSalon, unique: UniqueSalon, bus: BusSalon, boite: BoiteSalon, qui: QuiSalon, billet: BilletSalon, dix: DixSalon, bingo: BingoSalon, blind: BlindSalon, valise: ValiseSalon, bac: BacSalon, code: CodeSalon, ia: IaSalon, cinq: CinqSalon, imposteur: ImposteurSalon };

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
  const [paris, montrerParis] = useState(false), [regarde, regarder] = useState(null), [regles, montrerRegles] = useState(false);
  useEffect(() => regarder(null), [s.choix]); // l'hôte change d'avis : on montre son choix
  // Le killer, en fond lui aussi. Si quelqu'un dit t'avoir eu, un bandeau s'affiche au-dessus du jeu en cours.
  const [traque, montrerKiller] = useState(false), k = l.killer, accuse = k?.accusation, nbLa = s.joueurs.filter((j) => j.connecte).length;
  useEffect(() => { if (accuse) try { navigator.vibrate?.([150, 80, 150]); } catch { /* pas grave */ } }, [accuse && accuse.par + accuse.quand]);
  const enPleinJeu = l.partie?.jeu === 'imposteur' && l.partie.phase === 'jeu'; // pas de bandeau qui décale l'écran pendant un mini-jeu
  const appel = accuse && !traque && !enPleinJeu && html`<button class="appel-killer" onClick=${() => montrerKiller(true)}>Killer : ${s.joueurs.find((j) => j.id === accuse.par)?.nom ?? 'quelqu’un'} dit t’avoir eu. Réponds !</button>`;
  const panneauKiller = traque && k && html`<${PanneauKiller} k=${k} moi=${s.moi} hote=${hote} agir=${(type, a) => l.tuer(type, a)} fermer=${() => montrerKiller(false)} />`;
  const acces = (compact) => html`<${AccesTrajet} t=${l.trajet} moi=${s.moi} compact=${compact} peut=${hote} ouvrir=${() => montrerParis(true)} demarrer=${(minutes) => { l.parier('demarrer', { minutes }); montrerParis(true); }} />
    <${AccesKiller} k=${k} compact=${compact} peut=${hote} nb=${nbLa} ouvrir=${() => montrerKiller(true)} demarrer=${(reglages) => { l.tuer('demarrer', { reglages }); montrerKiller(true); }} />${panneauKiller}`;
  const panneau = paris && l.trajet && html`<${PanneauTrajet} t=${l.trajet} moi=${s.moi} hote=${hote} decalage=${l.decalage} agir=${(type, a) => { l.parier(type, a); }} joueurs=${s.joueurs} fermer=${() => montrerParis(false)} />`;
  const coupure = l.statut !== 'ok' && html`<p class="coupure" role="status">Réseau perdu, reconnexion en cours. Ta place est gardée.</p>`;

  if (l.partie) {
    const Ecran = ECRANS[l.partie.jeu];
    const fin = l.partie.phase === 'fin';
    return html`<main class="partie">
      ${coupure}${appel}
      <${Ecran} v=${l.partie.passage ? { ...l.partie, passage: { ...l.partie.passage, decalage: l.decalage } } : l.partie} salon=${s} jeu=${l.jeu} decalage=${l.decalage} boutonsFin=${hote ? html`
        ${l.partie.jeu === 'blind' ? html`<${RejouerBlind} r=${s.reglages} playlist=${(m) => l.playlist(m)} avis=${l.avis?.n} regler=${(reglages) => l.agir('regler', { reglages })} rejouer=${() => l.agir('rejouer')} />` : html`<button class="principal large" onClick=${() => l.agir('rejouer')}>Rejouer</button>`}
        <button class="simple large" onClick=${() => l.agir('retour')}>Changer de jeu ou d’équipes</button>` : html`<p class="note">L’hôte peut relancer une partie.</p>`} />
      ${acces(true)}${panneau}<${Chat} occupe=${enPleinJeu && !!l.partie.depart && !l.partie.ontFini.includes(s.moi) && l.partie.ordre.includes(s.moi)} />
      ${regles && html`<${PanneauRegles} jeu=${jeu} fermer=${() => montrerRegles(false)} />`}
      <div class="menu"><button class="bouton-regles" onClick=${() => montrerRegles(true)}>Voir les règles</button><details>
        <summary>Salon ${s.code}</summary>
        <${Joueurs} l=${l} s=${s} hote=${hote} />
        <div class="actions">
          <${ReglagesChat} s=${s} hote=${hote} agir=${l.agir} />
          ${hote && !fin && html`<${Confirmer} question="Passer cette étape ?" onOui=${() => l.jeu('forcer')}>Débloquer : passer l’étape<//>`}
          ${hote && !fin && html`<${Confirmer} question="Arrêter pour tout le monde ?" onOui=${() => l.agir('retour')}>Arrêter la partie<//>`}
          <${Confirmer} question="Vraiment quitter ?" onOui=${() => l.quitter()}>Quitter le salon<//>
        </div>
      </details></div>
    </main>`;
  }

  const connectes = s.joueurs.filter((j) => j.connecte);
  const nb = connectes.length, possible = jouable(jeu, nb), montre = JEUX[regarde] ?? jeu, tete = plusVote(s.votes);
  const desequilibre = jeu.equipes && [0, 1].some((e) => connectes.filter((j) => j.equipe === e).length < 2);
  const voter = (id) => { if (s.votes[s.moi] !== id) regarder(id); l.agir('voter', { jeu: id }); };
  return html`<main class="preparation">
    ${coupure}${appel}
    <${Bandeau} ligne=${s.code} texte="Départ" titre />
    <div class="corps">
      <div class="invitation">
        <p>Code du salon <strong>${s.code}</strong></p>
        <button class="simple" onClick=${() => inviter(s.code, l.avertir)}>Inviter</button>
      </div>
      <details class="groupe"><summary>${nb > 1 ? `Vous êtes ${nb}` : 'Tu es seul pour l’instant'}<span>${liste(connectes.map((j) => j.nom))}</span></summary><${Joueurs} l=${l} s=${s} hote=${hote} /><div class="actions"><${ReglagesChat} s=${s} hote=${hote} agir=${l.agir} /></div></details>
      ${acces(false)}${panneau}<${Chat} />
      <section><h2>À quoi on joue ?</h2>
        <p class="note">${hote ? (nb > 1 ? 'Les autres peuvent voter, et c’est toi qui décides.' : 'Invite du monde : les jeux s’ouvrent selon votre nombre.') : `Touche un jeu pour voter. ${s.joueurs.find((j) => j.id === s.hote)?.nom ?? 'L’hôte'} décide à la fin.`}</p>
        ${tete && html`<p class="annonce bon">${tete.jeux.length > 1 ? `Égalité entre ${liste(tete.jeux)}` : `En tête : ${tete.jeux[0]}`}, ${tete.voix > 1 ? `${tete.voix} votes` : '1 vote'}.</p>`}
        <${ChoixJeu} choix=${possible ? s.choix : null} nb=${nb} onChoix=${hote ? (id) => l.agir('choisir', { jeu: id }) : undefined} onVote=${voter} vote=${{ votes: s.votes, moi: s.moi, joueurs: s.joueurs }} onRegles=${montrerRegles} /></section>
      ${(possible || regarde) && html`<${FicheJeu} key=${montre.id} jeu=${montre} />`}
      ${possible && html`
      ${jeu.equipes && html`<section><h2>${montre === jeu ? 'Les équipes' : `${jeu.nom} : les équipes`}</h2>
        <div class="equipes">
          ${[0, 1].map((e) => html`<div key=${e} class=${`equipe eq${e}`}>
            <h3>${s.nomsEquipes[e]}</h3>
            <${Joueurs} l=${l} s=${s} hote=${hote} equipe=${e} />
            ${s.joueurs.find((j) => j.id === s.moi).equipe !== e && html`<button class="simple" onClick=${() => l.agir('equipe', { equipe: e })}>M’asseoir ici</button>`}
          </div>`)}
        </div>
        ${hote && s.joueurs.length > 2 && html`<button class="lien" onClick=${() => l.agir('melanger')}>Mélanger les équipes</button>`}
      </section>`}
      ${jeu.ajouts && html`<section><h2>Ajouter ${jeu.ajouts.quoi === 'thème' ? 'un thème' : `une ${jeu.ajouts.quoi}`}</h2>
        <p class="note">Tout le monde peut en proposer, ça reste une surprise pour les autres. ${hote ? s.reglages.perso.length : s.reglages.nbPerso ?? 0} pour l’instant.</p>
        <${Saisie} label=${jeu.ajouts.label} placeholder=${jeu.ajouts.exemple} max=${140} bouton=${jeu.ajouts.bouton} onEnvoi=${(texte) => { l.agir('ajouter', { texte }); }} /></section>`}
      ${hote ? html`<${Reglages} key=${s.choix} jeu=${s.choix} r=${s.reglages} nb=${connectes.length} playlist=${(m) => l.playlist(m)} avis=${l.avis?.n} onChange=${(reglages) => l.agir('regler', { reglages })} />` : html`${montre !== jeu && html`<h2>${jeu.nom}, le choix de l’hôte</h2>`}<${Resume} jeu=${s.choix} r=${s.reglages} />`}`}
      <${Confirmer} classe="lien" question="Vraiment quitter ?" onOui=${() => l.quitter()}>Quitter le salon<//>
      ${regles && html`<${PanneauRegles} jeu=${JEUX[regles]} fermer=${() => montrerRegles(false)} />`}
      <footer class="barre-bas">
        <button class="simple large voir-regles" onClick=${() => montrerRegles(possible || regarde ? montre.id : true)}>${possible || regarde ? `Voir les règles : ${montre.nom}` : 'Voir les règles des jeux'}</button>
        ${hote ? html`<button class="principal large" disabled=${!possible || desequilibre || (jeu.reseau && !s.reglages.playlist)} onClick=${() => l.agir('lancer')}>
          ${nb < 2 ? 'Invite au moins une personne' : !possible ? 'Choisis un jeu' : desequilibre ? 'Il faut 2 joueurs par équipe' : jeu.reseau && !s.reglages.playlist ? 'Choisis une playlist' : `Lancer ${jeu.nom}`}
        </button>` : html`<p class="attente">${possible ? `${jeu.nom} : l’hôte va lancer la partie.` : 'L’hôte choisit le jeu.'}</p>`}
      </footer>
    </div>
  </main>`;
}

/** Blind test fini : avant de rejouer, on garde la playlist ou on en change. */
export function RejouerBlind({ r, playlist, avis, regler, rejouer, local }) {
  const [ouvert, ouvrir] = useState(false);
  if (!ouvert) return html`<button class="principal large" onClick=${() => ouvrir(true)}>Rejouer</button>`;
  return html`<div class="rejouer"><p class="note">Garde cette playlist, ou cherches-en une autre.</p><${Reglages} jeu="blind" r=${r} local=${local} playlist=${playlist} avis=${avis} onChange=${regler} />
    <button class="principal large" disabled=${!r.playlist} onClick=${rejouer}>C’est reparti</button></div>`;
}

const Joueurs = ({ l, s, hote, equipe }) => html`<ul class="joueurs">
  ${s.joueurs.filter((j) => equipe === undefined || j.equipe === equipe).map((j) => html`<li key=${j.id} class=${j.connecte ? '' : 'absent'}>
    <strong>${j.nom}</strong>
    <small>${[j.id === s.moi && 'toi', j.id === s.hote && 'hôte', !j.connecte && 'hors ligne'].filter(Boolean).join(', ')}</small>
    ${hote && j.id !== s.moi && html`<${Confirmer} classe="croix" question="Retirer ?" onOui=${() => l.agir('exclure', { id: j.id })}>×<//>`}
  </li>`)}
</ul>`;
