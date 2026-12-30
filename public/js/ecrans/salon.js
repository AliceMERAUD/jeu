// Salon en ligne : salle d'attente, puis la partie.
import { html, coin, Confirmer, Couronne, Bandeau, Saisie, liste, useEcranAllume, useEffect, useState } from '../ui.js';
import { JEUX, besoinPlaylist } from '../jeux/index.js';
import { Reglages, Resume } from './reglages.js';
import { FicheJeu, GrilleJeux, INFOS, PanneauRegles, jouable, plusVote } from './choix.js';
import { PiegesSalon } from './pieges.js';
import { UniqueSalon } from './unique.js';
import { BusSalon } from './bus.js';
import { BoiteSalon } from './boite.js';
import { QuiSalon } from './qui.js';
import { BilletSalon } from './billet.js';
import { DixSalon } from './dix.js';
import { AccesBingo, PanneauBingo } from './bingo.js';
import { BlindSalon } from './blind.js';
import { ValiseSalon } from './valise.js';
import { BacSalon } from './bac.js';
import { CodeSalon } from './code.js';
import { IaSalon } from './ia.js';
import { CinqSalon } from './cinq.js';
import { ImposteurSalon } from './imposteur.js';
import { PanneauPalmares, Podium } from './palmares.js';
import { couronnes } from '../jeux/palmares.js';
import { ArretsSalon } from './arrets.js';
import { ReseauSalon } from './reseau.js';
import { MeuhteSalon } from './meuhte.js';
import { MoutonSalon } from './mouton.js';
import { ParolesSalon } from './paroles.js';
import { SonSalon } from './son.js';
import { EncheresDuoSalon } from './encheresduo.js';
import { PharesSalon } from './phares.js';
import { EncheresSalon } from './encheres.js';
import { DernierSalon } from './dernier.js';
import { Chat, ReglagesChat } from './chat.js';
import { AccesTrajet, PanneauTrajet } from './trajet.js';
import { AccesKiller, PanneauKiller } from './killer.js';

const ECRANS = { pieges: PiegesSalon, arrets: ArretsSalon, reseau: ReseauSalon, meuhte: MeuhteSalon, mouton: MoutonSalon, paroles: ParolesSalon, son: SonSalon, encheresduo: EncheresDuoSalon, phares: PharesSalon, encheres: EncheresSalon, dernier: DernierSalon, unique: UniqueSalon, bus: BusSalon, boite: BoiteSalon, qui: QuiSalon, billet: BilletSalon, dix: DixSalon, blind: BlindSalon, valise: ValiseSalon, bac: BacSalon, code: CodeSalon, ia: IaSalon, cinq: CinqSalon, imposteur: ImposteurSalon };

async function inviter(code, avertir) {
  const url = `${location.origin}/${code}`;
  try {
    if (navigator.share) await navigator.share({ title: 'Fou du bus', text: `Rejoins-nous, code ${code}`, url });
    else { await navigator.clipboard.writeText(url); avertir('Lien copié. Envoie-le aux autres.'); }
  } catch (e) { if (e.name !== 'AbortError') avertir(`Donne-leur cette adresse : ${url}`); }
}

export function Salon({ l }) {
  useEcranAllume();
  const s = l.salon, hote = s.hote === s.moi, jeu = JEUX[s.choix];
  const [paris, montrerParis] = useState(false), [page, aller] = useState('salle'), [regles, montrerRegles] = useState(false), enPartie = !!l.partie;
  coin.regles = enPartie && l.partie.phase !== 'fin' ? () => montrerRegles(true) : null;
  coin.couronnes = couronnes(s.joueurs, s.palmares?.victoires);
  useEffect(() => () => { coin.regles = null; coin.couronnes = {}; }, []);
  const [palmares, montrerPalmares] = useState(false), podium = html`<${Podium} s=${s} ouvrir=${() => montrerPalmares(true)} />`, panneauPalmares = palmares && html`<${PanneauPalmares} s=${s} fermer=${() => montrerPalmares(false)} />`;
  useEffect(() => { aller('salle'); montrerRegles(false); montrerPalmares(false); }, [enPartie]);
  useEffect(() => { scrollTo(0, 0); }, [page]);
  // Le killer, en fond lui aussi. Si quelqu'un dit t'avoir eu, un bandeau s'affiche au-dessus du jeu en cours.
  const [traque, montrerKiller] = useState(false), k = l.killer, accuse = k?.accusation, nbLa = s.joueurs.filter((j) => j.connecte).length;
  useEffect(() => { if (accuse) try { navigator.vibrate?.([150, 80, 150]); } catch { /* pas grave */ } }, [accuse && accuse.par + accuse.quand]);
  const enPleinJeu = l.partie?.jeu === 'imposteur' && l.partie.phase === 'jeu'; // pas de bandeau qui décale l'écran pendant un mini-jeu
  const appel = accuse && !traque && !enPleinJeu && html`<button class="appel-killer" onClick=${() => montrerKiller(true)}>Killer : ${s.joueurs.find((j) => j.id === accuse.par)?.nom ?? 'quelqu’un'} dit t’avoir eu. Réponds !</button>`;
  // Le bingo de la fenêtre, en fond aussi. Quand quelqu'un crie bingo, un bandeau propose de vérifier sa ligne.
  const [fenetre, montrerBingo] = useState(false), b = l.bingo, crie = b?.aVerifier?.[0];
  useEffect(() => { if (crie) try { navigator.vibrate?.([100, 60, 100]); } catch { /* pas grave */ } }, [crie && crie.par + crie.quand]);
  const appelBingo = crie && !fenetre && !enPleinJeu && !appel && html`<button class="appel-killer" onClick=${() => montrerBingo(true)}>Bingo : ${s.joueurs.find((j) => j.id === crie.par)?.nom ?? 'quelqu’un'} crie bingo. Vérifie sa ligne !</button>`;
  const panneauBingo = fenetre && b && html`<${PanneauBingo} b=${b} moi=${s.moi} hote=${hote} code=${s.code} agir=${(type, a) => l.cocher(type, a)} fermer=${() => montrerBingo(false)} />`;
  const panneauKiller = traque && k && html`<${PanneauKiller} k=${k} moi=${s.moi} hote=${hote} agir=${(type, a) => l.tuer(type, a)} fermer=${() => montrerKiller(false)} />`;
  const acces = (compact) => html`<${AccesTrajet} t=${l.trajet} moi=${s.moi} compact=${compact} peut=${hote} ouvrir=${() => montrerParis(true)} demarrer=${(minutes) => { l.parier('demarrer', { minutes }); montrerParis(true); }} />
    <${AccesKiller} k=${k} compact=${compact} peut=${hote} nb=${nbLa} ouvrir=${() => montrerKiller(true)} demarrer=${(reglages) => { l.tuer('demarrer', { reglages }); montrerKiller(true); }} />${panneauKiller}
    <${AccesBingo} b=${b} moi=${s.moi} compact=${compact} peut=${hote} nb=${nbLa} ouvrir=${() => montrerBingo(true)} demarrer=${(reglages) => { l.cocher('demarrer', { reglages }); montrerBingo(true); }} />${panneauBingo}`;
  const panneau = paris && l.trajet && html`<${PanneauTrajet} t=${l.trajet} moi=${s.moi} hote=${hote} decalage=${l.decalage} agir=${(type, a) => { l.parier(type, a); }} joueurs=${s.joueurs} fermer=${() => montrerParis(false)} />`;
  const coupure = l.statut !== 'ok' && html`<p class="coupure" role="status">Réseau perdu, reconnexion en cours. Ta place est gardée.</p>`;

  if (l.partie) {
    const Ecran = ECRANS[l.partie.jeu];
    const fin = l.partie.phase === 'fin';
    return html`<main class="partie">
      ${coupure}${appel}${appelBingo}
      <${Ecran} v=${l.partie.passage ? { ...l.partie, passage: { ...l.partie.passage, decalage: l.decalage } } : l.partie} salon=${s} jeu=${l.jeu} decalage=${l.decalage} boutonsFin=${hote ? html`${podium}
        ${l.partie.jeu === 'blind' ? html`<${RejouerBlind} r=${s.reglages} playlist=${(m) => l.playlist(m)} avis=${l.avis?.n} regler=${(reglages) => l.agir('regler', { reglages })} rejouer=${() => l.agir('rejouer')} />` : html`<button class="principal large" onClick=${() => l.agir('rejouer')}>Rejouer</button>`}
        <button class="simple large" onClick=${() => l.agir('retour')}>Changer de jeu ou d’équipes</button>` : html`${podium}<p class="note">L’hôte peut relancer une partie.</p>`} />
      ${acces(true)}${panneau}<${Chat} occupe=${enPleinJeu && !!l.partie.depart && !l.partie.ontFini.includes(s.moi) && l.partie.ordre.includes(s.moi)} />
      ${panneauPalmares}${regles && html`<${PanneauRegles} jeu=${jeu} nb=${l.partie.mode === 'duo' ? 2 : undefined} fermer=${() => montrerRegles(false)} />`}
      <div class="menu"><details>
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
  const nb = connectes.length, possible = jouable(jeu, nb) && !(s.joueurs.some((j) => j.robot) && !jeu.robot), tete = plusVote(s.votes);
  const equipes = jeu.equipes && !(jeu.duo && nb === 2), desequilibre = (equipes && [0, 1].some((e) => connectes.filter((j) => j.equipe === e).length < 2)) || ((typeof jeu.pair === 'function' ? jeu.pair(nb) : jeu.pair) && nb % 2 === 1);
  const nomHote = s.joueurs.find((j) => j.id === s.hote)?.nom ?? 'L’hôte', electeurs = (id) => s.joueurs.filter((j) => s.votes[j.id] === id).map((j) => j.nom);
  // L'hôte touche un jeu : il le choisit. Les autres voient ses règles et peuvent voter pour lui.
  const toucher = (id, ok) => { if (hote && ok) { l.agir('choisir', { jeu: id }); aller('fiche'); } else montrerRegles(id); };
  const voter = (j) => (!j || hote || !JEUX[j.id] || !jouable(j, nb) ? null : s.votes[s.moi] === j.id ? { texte: 'C’est déjà ton vote', faire: () => montrerRegles(false) } : { texte: 'Voter pour ce jeu', faire: () => { l.agir('voter', { jeu: j.id }); montrerRegles(false); } });
  const feuille = regles && html`<${PanneauRegles} key=${regles} jeu=${INFOS[regles === true ? jeu.id : regles]} nb=${nb} ecrit=${regles === true} fermer=${() => montrerRegles(false)} action=${regles === true ? undefined : voter}
    note=${(j) => electeurs(j.id).length > 0 && html`<p class="note">${electeurs(j.id).length > 1 ? 'Ont voté' : 'A voté'} pour ce jeu : ${liste(electeurs(j.id))}.</p>`} />`;
  const commun = html`${panneau}<${Chat} />${feuille}${panneauPalmares}`;
  // Questions, catégories, thèmes… : tout le monde peut en ajouter au jeu choisi, pas seulement l'hôte.
  const nbAjouts = hote ? s.reglages.perso?.length ?? 0 : s.reglages.nbPerso ?? 0;
  const ajout = possible && jeu.ajouts && html`<section class="ajout-jeu"><h2>Ajouter ${jeu.ajouts.quoi === 'thème' ? 'un thème' : `une ${jeu.ajouts.quoi}`}${hote ? '' : html` à ${jeu.nom}`}</h2>
    <p class="note">Tout le monde peut en proposer, ça reste une surprise pour les autres. ${nbAjouts ? `${nbAjouts} pour l’instant.` : jeu.ajouts.quoi === 'thème' ? 'Aucun pour l’instant.' : 'Aucune pour l’instant.'}</p>
    <${Saisie} label=${jeu.ajouts.label} placeholder=${jeu.ajouts.exemple} max=${140} bouton=${jeu.ajouts.bouton} onEnvoi=${(texte) => { l.agir('ajouter', { texte }); }} /></section>`;

  if (page === 'fiche' && possible) return html`<main class="preparation">
    ${coupure}${appel}${appelBingo}
    <${Bandeau} retour=${() => aller('salle')} texte="" />
    <div class="corps">
      <${FicheJeu} key=${jeu.id} jeu=${jeu} nb=${nb} />${panneauKiller}
      ${equipes && html`<section><h2>Les équipes</h2>
        <div class="equipes">
          ${[0, 1].map((e) => html`<div key=${e} class=${`equipe eq${e}`}>
            <h3>${s.nomsEquipes[e]}</h3>
            <${Joueurs} l=${l} s=${s} hote=${hote} equipe=${e} />
            ${s.joueurs.find((j) => j.id === s.moi).equipe !== e && html`<button class="simple" onClick=${() => l.agir('equipe', { equipe: e })}>M’asseoir ici</button>`}
          </div>`)}
        </div>
        ${hote && s.joueurs.length > 2 && html`<button class="simple large" onClick=${() => l.agir('melanger')}>Mélanger les équipes</button>`}
      </section>`}
      ${ajout}
      ${hote ? html`<${Reglages} key=${s.choix} jeu=${s.choix} r=${s.reglages} nb=${nb} playlist=${(m) => l.playlist(m)} avis=${l.avis?.n} onChange=${(reglages) => l.agir('regler', { reglages })} />` : html`<${Resume} jeu=${s.choix} r=${s.reglages} nb=${nb} />`}
      ${commun}
      <footer class="barre-bas">
        ${hote ? html`<button class="principal large" disabled=${desequilibre || (besoinPlaylist(jeu, s.reglages))} onClick=${() => l.agir('lancer')}>
          ${desequilibre ? (jeu.pair ? 'Il faut un nombre pair de joueurs' : 'Il faut 2 joueurs par équipe') : besoinPlaylist(jeu, s.reglages) ? 'Choisis une playlist' : 'Lancer la partie'}
        </button>` : html`<p class="attente">${nomHote} va lancer la partie.</p>`}
        <button class="lien" onClick=${() => montrerRegles(true)}>Règles détaillées</button>
      </footer>
    </div></main>`;

  return html`<main class="preparation">
    ${coupure}${appel}${appelBingo}
    <${Bandeau} texte="On joue à quoi ?" titre />
    <div class="corps">
      <div class="invitation">
        <p>Code du salon <strong>${s.code}</strong></p>
        <button class="simple" onClick=${() => inviter(s.code, l.avertir)}>Inviter</button>
      </div>
      <details class="groupe"><summary><strong>${nb > 1 ? `Vous êtes ${nb}` : 'Tu es seul pour l’instant'}</strong><span>${liste(connectes.map((j) => j.nom))}</span></summary><${Joueurs} l=${l} s=${s} hote=${hote} /><div class="actions"><${ReglagesChat} s=${s} hote=${hote} agir=${l.agir} /><${Confirmer} question="Vraiment quitter ?" onOui=${() => l.quitter()}>Quitter le salon<//></div></details>
      ${podium}
      ${!hote && ajout}
      <p class="note">${hote ? (nb > 1 ? 'Les autres peuvent voter, et c’est toi qui décides.' : 'Invite du monde : les jeux s’ouvrent selon votre nombre.') : `Touche un jeu pour voir ses règles et voter. ${nomHote} décide à la fin.`}</p>
      ${tete && html`<p class="en-tete">${tete.jeux.length > 1 ? `Égalité entre ${liste(tete.jeux)}` : `En tête : ${tete.jeux[0]}`}, ${tete.voix > 1 ? `${tete.voix} votes` : '1 vote'}.</p>`}
      <${Robots} l=${l} s=${s} hote=${hote} />
      <${GrilleJeux} nb=${nb} onJeu=${toucher} choisi=${possible ? s.choix : null} voix=${electeurs} robots=${s.joueurs.some((j) => j.robot)} />
      <section class="a-cote"><h3>Pendant tout le trajet</h3>${acces(false)}</section>
      ${commun}
      <footer class="barre-bas">${possible ? html`<button class=${`${hote ? 'principal' : 'simple'} large`} onClick=${() => aller('fiche')}>${hote ? `Continuer avec ${jeu.nom}` : `Voir ${jeu.nom}, choisi par ${nomHote}`}</button>` : html`<p class="attente">${nb < 2 ? 'Invite au moins une personne.' : hote ? 'Choisis un jeu.' : `${nomHote} choisit le jeu.`}</p>`}</footer>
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

/** L'hôte peut ajouter jusqu'à 3 robots pour compléter le salon (on les retire avec la croix, dans la liste des joueurs). */
function Robots({ l, s, hote }) {
  const r = s.joueurs.filter((j) => j.robot);
  if (!r.length) return hote ? html`<button class="simple ajouter-robot" onClick=${() => l.agir('robot')}>Ajouter un robot</button>` : null;
  return html`<section class="robots"><p><b>${r.length} ${r.length > 1 ? 'robots jouent' : 'robot joue'} avec vous</b> : ${liste(r.map((j) => j.nom))}.</p>
    ${hote && html`<button class="simple large" disabled=${r.length >= 3} onClick=${() => l.agir('robot')}>${r.length >= 3 ? '3 robots, c’est le maximum' : 'Ajouter un robot'}</button>
      <p class="note">Pour en retirer un, ouvre la liste des joueurs et touche la croix.</p>`}
    <p class="note">Avec des robots, seuls les jeux marqués « avec robots » s’ouvrent.</p></section>`;
}

const Joueurs = ({ l, s, hote, equipe }) => html`<ul class="joueurs">
  ${s.joueurs.filter((j) => equipe === undefined || j.equipe === equipe).map((j) => html`<li key=${j.id} class=${j.connecte ? '' : 'absent'}>
    <strong>${j.nom}<${Couronne} id=${j.id} /></strong>
    <small>${[j.robot && 'robot', j.id === s.moi && 'toi', j.id === s.hote && 'hôte', !j.connecte && 'hors ligne'].filter(Boolean).join(', ')}</small>
    ${hote && j.id !== s.moi && html`<${Confirmer} classe="croix" question="Retirer ?" onOui=${() => l.agir('exclure', { id: j.id })}>×<//>`}
  </li>`)}
</ul>`;
