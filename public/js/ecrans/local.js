// Mode « un seul téléphone » : le jeu tourne entièrement ici, sans serveur.
import { html, Confirmer, Bandeau, Saisie, useEcranAllume, useEffect, useRef, useState } from '../ui.js';
import { memoire } from '../liaison.js';
import { JEUX } from '../jeux/index.js';
import { Refus, melanger } from '../jeux/commun.js';
import { Reglages } from './reglages.js';
import { ChoixJeu, FicheJeu, PanneauRegles, jouable } from './choix.js';
import { RejouerBlind } from './salon.js';
import { PiegesLocal } from './pieges-local.js';
import { UniqueLocal } from './unique-local.js';
import { BusLocal } from './bus-local.js';
import { BoiteLocal } from './boite-local.js';
import { QuiLocal } from './qui.js';
import { BilletLocal } from './billet.js';
import { DixLocal } from './dix.js';
import { BingoLocal } from './bingo.js';
import { BlindLocal } from './blind.js';
import { ValiseLocal } from './valise.js';
import { BacLocal } from './bac.js';
import { CodeLocal } from './code.js';
import { IaLocal } from './ia.js';
import { CinqLocal } from './cinq.js';
import { ImposteurLocal } from './imposteur.js';
import { AccesTrajet, PanneauTrajet } from './trajet.js';
import { AccesKiller, PanneauKiller } from './killer.js';
import { agirKiller, creerKiller, partirKiller, vueKiller } from '../jeux/killer.js';
import { agirTrajet, creerTrajet, fermerProchain, reglerProchain, rouvrirProchain, ticTrajet } from '../jeux/trajet.js';

const CLE = 'fdb.local';
const ECRANS = { pieges: PiegesLocal, unique: UniqueLocal, bus: BusLocal, boite: BoiteLocal, qui: QuiLocal, billet: BilletLocal, dix: DixLocal, bingo: BingoLocal, blind: BlindLocal, valise: ValiseLocal, bac: BacLocal, code: CodeLocal, ia: IaLocal, cinq: CinqLocal, imposteur: ImposteurLocal };
const EQUIPES = ['Côté fenêtre', 'Côté couloir'];

export function Local({ avertir, quitter }) {
  const etat = useRef(null);
  etat.current ??= { joueurs: [], suivant: 1, choix: 'pieges', reglages: {}, partie: null, vus: [], pistes: [], trajet: null, killer: null, ...memoire.lire(CLE, {}) };
  const [, maj] = useState(0), [paris, montrerParis] = useState(false), [traque, montrerKiller] = useState(false), [parieur, choisirParieur] = useState(null), [regles, montrerRegles] = useState(false);
  const e = etat.current;
  if (e.partie?.jeu === 'bus' && !e.partie.lus) e.partie = null; // partie d'une ancienne version du jeu
  const jeu = JEUX[e.choix];
  const sauver = () => { memoire.ecrire(CLE, e); maj((n) => n + 1); };
  const ctx = () => ({ maintenant: Date.now(), hote: true, local: true, vus: e.vus, pistes: e.pistes, nomsEquipes: EQUIPES });

  useEffect(() => {
    const i = setInterval(() => {
      const avant = e.partie?.phase;
      let neuf = e.partie && avant !== 'fin' && jeu.tic(e.partie, ctx());
      if (neuf) suivreTrajet(avant);
      if (e.trajet && ticTrajet(e.trajet, Date.now())) neuf = true;
      if (neuf) sauver();
    }, 250);
    return () => clearInterval(i);
  }, [e.choix]);

  // Le pari du trajet vit à côté de la partie, même quand on change de jeu.
  const ctxTrajet = () => ({ maintenant: Date.now(), local: true, hote: true, joueurs: e.joueurs.map(({ id, nom }) => ({ id, nom })) });
  const suivreTrajet = (avant) => {
    if (!e.trajet || !e.partie || avant === 'fin' || e.partie.phase !== 'fin') return;
    const g = jeu.vainqueurs(e.partie);
    if (g?.length) reglerProchain(e.trajet, g, jeu.nom, ctxTrajet()); else rouvrirProchain(e.trajet);
  };
  const essayer = (f) => {
    try { f(); sauver(); return true; } catch (err) {
      if (!(err instanceof Refus)) throw err;
      avertir(err.message);
      return false;
    }
  };
  const ranger = () => {
    if (e.partie) e.vus = [...new Set([...e.vus, ...e.partie.vus])].slice(-1500);
    e.partie = null;
  };
  const lancer = () => essayer(() => {
    const finie = e.partie;
    ranger();
    try { e.partie = jeu.creer(jeu.ordreFixe ? e.joueurs : melanger(e.joueurs), e.reglages[e.choix], ctx()); } catch (err) { e.partie = finie; throw err; }
    if (e.trajet && !jeu.coop) fermerProchain(e.trajet);
  });
  const moi = e.joueurs.some((j) => j.id === parieur) ? parieur : e.joueurs[0]?.id;
  const acces = (compact) => html`<${AccesTrajet} t=${e.trajet} moi=${e.joueurs.length > 1 ? moi : null} compact=${compact} peut=${e.joueurs.length > 1} ouvrir=${() => montrerParis(true)} demarrer=${(minutes) => essayer(() => { e.trajet = creerTrajet({ minutes }, ctxTrajet()); montrerParis(true); })} />
    <${AccesKiller} k=${e.killer && vueKiller(e.killer, null)} compact=${compact} peut nb=${e.joueurs.length} ouvrir=${() => montrerKiller(true)} demarrer=${(r) => essayer(() => { e.killer = creerKiller(r, ctxTrajet()); montrerKiller(true); })} />
    ${traque && e.killer && html`<${PanneauKiller} k=${vueKiller(e.killer, null)} vueDe=${(p) => vueKiller(e.killer, p)} agirPour=${(p, type, a = {}) => essayer(() => agirKiller(e.killer, p, { ...a, type }, ctxTrajet()))} joueurs=${e.joueurs} fermer=${() => montrerKiller(false)} />`}`;
  const panneau = paris && e.trajet && moi && html`<${PanneauTrajet} t=${e.trajet} moi=${moi} qui=${choisirParieur} local agir=${(type, a = {}) => essayer(() => agirTrajet(e.trajet, moi, { ...a, type }, ctxTrajet()))} joueurs=${e.joueurs} fermer=${() => montrerParis(false)} />`;

  const playlist = async (m) => {
    try {
      const rep = m.liste ? await fetch('/api/liste', { method: 'POST', body: m.liste }) : await fetch('/api/playlist?lien=' + encodeURIComponent(m.lien));
      const p = await rep.json();
      if (!rep.ok) { avertir(p.erreur); return false; }
      e.pistes = p.pistes;
      e.reglages.blind = JEUX.blind.reglages({ ...e.reglages.blind, playlist: p });
      sauver();
      return false;
    } catch { avertir('Pas de réseau : le blind test en a besoin.'); return false; }
  };

  if (e.partie) {
    const Ecran = ECRANS[e.choix];
    return html`<${Partie}>
      <${Ecran} vueDe=${(p) => jeu.vue(e.partie, p)} agir=${(p, type, a = {}) => essayer(() => { const avant = e.partie.phase; jeu.agir(e.partie, p, { ...a, type }, ctx()); suivreTrajet(avant); })}
        boutonsFin=${html`${e.choix === 'blind' ? html`<${RejouerBlind} r=${jeu.reglages(e.reglages.blind)} local playlist=${playlist} regler=${(c) => { e.reglages.blind = jeu.reglages({ ...e.reglages.blind, ...c }); sauver(); }} rejouer=${lancer} />` : html`<button class="principal large" onClick=${lancer}>Rejouer</button>`}
          <button class="simple large" onClick=${() => { ranger(); sauver(); }}>Changer de jeu ou de joueurs</button>`} />
      ${acces(true)}${panneau}
      ${regles && html`<${PanneauRegles} jeu=${jeu} fermer=${() => montrerRegles(false)} />`}
      ${e.partie.phase !== 'fin' && html`<div class="sortie"><button class="bouton-regles" onClick=${() => montrerRegles(true)}>Voir les règles</button><${Confirmer} classe="lien" question="Vraiment arrêter ?" onOui=${() => { ranger(); if (e.trajet) rouvrirProchain(e.trajet); sauver(); }}>Arrêter la partie<//></div>`}
    <//>`;
  }

  const ajouter = (nom) => essayer(() => {
    nom = nom.slice(0, 16);
    if (e.joueurs.some((j) => j.nom.toLowerCase() === nom.toLowerCase())) throw new Refus(`Il y a déjà ${nom}. Ajoute une initiale.`);
    const nb = (x) => e.joueurs.filter((j) => j.equipe === x).length;
    e.joueurs.push({ id: 'j' + e.suivant++, nom, equipe: nb(0) <= nb(1) ? 0 : 1 });
  });
  const nb = e.joueurs.length, possible = jouable(jeu, nb);
  const r = jeu.reglages(e.reglages[e.choix]);

  return html`<main class="preparation">
    <${Bandeau} texte="Un téléphone" titre />
    <div class="corps">
      <section>
        <h2>Qui joue ?</h2>
        <ul class="joueurs">
          ${e.joueurs.map((j) => html`<li key=${j.id}>
            <strong>${j.nom}</strong>
            ${possible && jeu.equipes && html`<button class=${`badge eq${j.equipe}`} aria-label=${`${j.nom} : ${EQUIPES[j.equipe]}, changer d’équipe`} onClick=${() => { j.equipe = 1 - j.equipe; sauver(); }}>${EQUIPES[j.equipe]}</button>`}
            <button class="croix" aria-label=${`Retirer ${j.nom}`} onClick=${() => { e.joueurs = e.joueurs.filter((x) => x !== j); if (e.killer) partirKiller(e.killer, j.id, ctxTrajet()); sauver(); }}>×</button>
          </li>`)}
        </ul>
        ${possible && jeu.ordreFixe && html`<p class="note">Ajoutez-vous dans l’ordre des sièges : le jeu suivra cette liste.</p>`}
        <${Saisie} label="Prénom" max=${16} bouton="Ajouter" onEnvoi=${ajouter} />
        ${possible && jeu.equipes && html`<button class="lien" onClick=${() => { melanger(e.joueurs).forEach((j, i) => { j.equipe = i % 2; }); sauver(); }}>Mélanger les équipes</button>`}
      </section>
      ${acces(false)}${panneau}
      <section><h2>À quoi on joue ?</h2>${nb < 2 && html`<p class="note">Ajoutez-vous d’abord : les jeux s’ouvrent selon votre nombre.</p>`}
        <${ChoixJeu} choix=${possible ? e.choix : null} nb=${nb} onChoix=${(id) => { e.choix = id; sauver(); }} onRegles=${montrerRegles} /></section>
      ${possible && html`<${FicheJeu} key=${jeu.id} jeu=${jeu} />
      <${Reglages} key=${`r${jeu.id}`} jeu=${e.choix} r=${r} local nb=${e.joueurs.length} playlist=${playlist} onChange=${(c) => { e.reglages[e.choix] = jeu.reglages({ ...r, ...c }); sauver(); }} />`}
      <button class="lien" onClick=${quitter}>Retour à l’accueil</button>
      ${regles && html`<${PanneauRegles} jeu=${JEUX[regles]} fermer=${() => montrerRegles(false)} />`}
      <footer class="barre-bas">
        <button class="simple large voir-regles" onClick=${() => montrerRegles(possible ? jeu.id : true)}>${possible ? `Voir les règles : ${jeu.nom}` : 'Voir les règles des jeux'}</button>
        <button class="principal large" disabled=${!possible || (jeu.reseau && !r.playlist)} onClick=${lancer}>${nb < 2 ? 'Ajoutez au moins deux prénoms' : !possible ? 'Choisissez un jeu' : jeu.reseau && !r.playlist ? 'Choisissez une playlist' : `Lancer ${jeu.nom}`}</button>
      </footer>
    </div>
  </main>`;
}

function Partie({ children }) {
  useEcranAllume();
  return html`<main class="partie">${children}</main>`;
}
