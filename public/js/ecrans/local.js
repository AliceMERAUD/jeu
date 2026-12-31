// Mode « un seul téléphone » : le jeu tourne entièrement ici, sans serveur.
import { html, coin, Confirmer, Bandeau, Saisie, pluriel, useEcranAllume, useEffect, useRef, useState } from '../ui.js';
import { memoire } from '../liaison.js';
import { JEUX, besoinPlaylist, jouableLocal } from '../jeux/index.js';
import { Refus, melanger } from '../jeux/commun.js';
import { Reglages } from './reglages.js';
import { FicheJeu, GrilleJeux, INFOS, PanneauRegles, jouable } from './choix.js';
import { RejouerBlind } from './salon.js';
import { PiegesLocal } from './pieges-local.js';
import { UniqueLocal } from './unique-local.js';
import { BusLocal } from './bus-local.js';
import { BoiteLocal } from './boite-local.js';
import { QuiLocal } from './qui.js';
import { BilletLocal } from './billet.js';
import { DixLocal } from './dix.js';
import { AccesBingo, PanneauBingoLocal } from './bingo.js';
import { agirBingo, creerBingo, partirBingo, vueBingo } from '../jeux/bingo.js';
import { BlindLocal } from './blind.js';
import { SonLocal } from './son.js';
import { ValiseLocal } from './valise.js';
import { BacLocal } from './bac.js';
import { CodeLocal } from './code.js';
import { IaLocal } from './ia.js';
import { CinqLocal } from './cinq.js';
import { ReseauLocal } from './reseau.js';
import { MeuhteLocal } from './meuhte.js';
import { MoutonLocal } from './mouton.js';
import { ParolesLocal } from './paroles.js';
import { PharesLocal } from './phares.js';
import { EncheresLocal } from './encheres.js';
import { DernierLocal } from './dernier.js';
import { ImposteurLocal } from './imposteur.js';
import { AccesTrajet, PanneauTrajet } from './trajet.js';
import { AccesKiller, PanneauKiller } from './killer.js';
import { agirKiller, creerKiller, partirKiller, vueKiller } from '../jeux/killer.js';
import { agirTrajet, creerTrajet, fermerProchain, reglerProchain, rouvrirProchain, ticTrajet } from '../jeux/trajet.js';

const CLE = 'fdb.local';
const ECRANS = { pieges: PiegesLocal, reseau: ReseauLocal, meuhte: MeuhteLocal, mouton: MoutonLocal, paroles: ParolesLocal, phares: PharesLocal, encheres: EncheresLocal, dernier: DernierLocal, unique: UniqueLocal, bus: BusLocal, boite: BoiteLocal, qui: QuiLocal, billet: BilletLocal, dix: DixLocal, blind: BlindLocal, son: SonLocal, valise: ValiseLocal, bac: BacLocal, code: CodeLocal, ia: IaLocal, cinq: CinqLocal, imposteur: ImposteurLocal };
const EQUIPES = ['Côté fenêtre', 'Côté couloir'];

/** voulu : le jeu touché sur l'accueil. On y va dès que les joueurs sont là. */
export function Local({ avertir, quitter, voulu }) {
  const etat = useRef(null);
  etat.current ??= { joueurs: [], suivant: 1, choix: 'pieges', reglages: {}, partie: null, vus: [], pistes: [], trajet: null, killer: null, bingo: null, ...memoire.lire(CLE, {}) };
  const [, maj] = useState(0), [paris, montrerParis] = useState(false), [traque, montrerKiller] = useState(false), [fenetre, montrerBingo] = useState(false), [parieur, choisirParieur] = useState(null), [regles, montrerRegles] = useState(false);
  const e = etat.current;
  if (e.partie?.jeu === 'bus' && !e.partie.lus) e.partie = null; // partie d'une ancienne version du jeu
  if (e.partie && !JEUX[e.partie.jeu]) e.partie = null; // jeu qui n'existe plus (le bingo tourne maintenant en fond)
  if (!JEUX[e.choix]) e.choix = 'pieges';
  const [but, viser] = useState(voulu), [page, aller] = useState(e.joueurs.length < 2 || voulu ? 'joueurs' : 'jeux');
  const jeu = JEUX[e.choix];
  coin.regles = e.partie && e.partie.phase !== 'fin' ? () => montrerRegles(true) : null;
  useEffect(() => () => { coin.regles = null; }, []);
  useEffect(() => { scrollTo(0, 0); }, [page, !!e.partie]);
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
    if (e.partie) e.vus = [...new Set([...e.vus, ...(e.partie.vus ?? [])])].slice(-1500);
    e.partie = null;
  };
  /** Les réglages du jeu ; sans réseau, Les paroles du bus prennent les chansons du jeu au lieu d'une playlist Deezer. */
  const reglagesDe = (j) => { const x = j.reglages(e.reglages[j.id]); return navigator.onLine === false && x.source === 'deezer' ? { ...x, source: 'textes' } : x; };
  const lancer = () => essayer(() => {
    const finie = e.partie;
    ranger();
    try { e.partie = jeu.creer(jeu.ordreFixe ? e.joueurs : melanger(e.joueurs), reglagesDe(jeu), ctx()); } catch (err) { e.partie = finie; throw err; }
    if (e.trajet && !jeu.coop) fermerProchain(e.trajet);
    try { navigator.sendBeacon?.('/api/stat', JSON.stringify({ jeu: e.choix, n: e.joueurs.length })); } catch { /* sans réseau, tant pis */ } // pour les chiffres de l'espace admin, sans les prénoms
  });
  const moi = e.joueurs.some((j) => j.id === parieur) ? parieur : e.joueurs[0]?.id;
  const acces = (compact) => html`<${AccesTrajet} t=${e.trajet} moi=${e.joueurs.length > 1 ? moi : null} compact=${compact} peut=${e.joueurs.length > 1} ouvrir=${() => montrerParis(true)} demarrer=${(minutes) => essayer(() => { e.trajet = creerTrajet({ minutes }, ctxTrajet()); montrerParis(true); })} />
    <${AccesKiller} k=${e.killer && vueKiller(e.killer, null)} compact=${compact} peut nb=${e.joueurs.length} ouvrir=${() => montrerKiller(true)} demarrer=${(r) => essayer(() => { e.killer = creerKiller(r, ctxTrajet()); montrerKiller(true); })} />
    <${AccesBingo} b=${e.bingo && vueBingo(e.bingo, null)} compact=${compact} peut local nb=${e.joueurs.length} ouvrir=${() => montrerBingo(true)} demarrer=${(r) => essayer(() => { e.bingo = creerBingo(r, { ...ctxTrajet(), local: true }); montrerBingo(true); })} />
    ${fenetre && e.bingo && html`<${PanneauBingoLocal} b=${vueBingo(e.bingo, null)} agir=${(type, a = {}) => essayer(() => agirBingo(e.bingo, null, { ...a, type }, ctxTrajet()))} fermer=${() => montrerBingo(false)} />`}
    ${traque && e.killer && html`<${PanneauKiller} k=${vueKiller(e.killer, null)} vueDe=${(p) => vueKiller(e.killer, p)} agirPour=${(p, type, a = {}) => essayer(() => agirKiller(e.killer, p, { ...a, type }, ctxTrajet()))} joueurs=${e.joueurs} fermer=${() => montrerKiller(false)} />`}`;
  const panneau = paris && e.trajet && moi && html`<${PanneauTrajet} t=${e.trajet} moi=${moi} qui=${choisirParieur} local agir=${(type, a = {}) => essayer(() => agirTrajet(e.trajet, moi, { ...a, type }, ctxTrajet()))} joueurs=${e.joueurs} fermer=${() => montrerParis(false)} />`;

  const playlist = async (m) => {
    try {
      const rep = m.liste ? await fetch('/api/liste', { method: 'POST', body: m.liste }) : await fetch('/api/playlist?lien=' + encodeURIComponent(m.lien));
      const p = await rep.json();
      if (!rep.ok) { avertir(p.erreur); return false; }
      e.pistes = p.pistes;
      for (const id of ['blind', 'paroles']) e.reglages[id] = JEUX[id].reglages({ ...e.reglages[id], playlist: p });
      sauver();
      return false;
    } catch { avertir('Pas de réseau : il en faut pour une playlist.'); return false; }
  };

  if (e.partie) {
    const Ecran = ECRANS[e.choix];
    return html`<${Partie}>
      <${Ecran} vueDe=${(p) => jeu.vue(e.partie, p)} agir=${(p, type, a = {}) => essayer(() => { const avant = e.partie.phase; jeu.agir(e.partie, p, { ...a, type }, ctx()); suivreTrajet(avant); })}
        boutonsFin=${html`${e.choix === 'blind' ? html`<${RejouerBlind} r=${jeu.reglages(e.reglages.blind)} local playlist=${playlist} regler=${(c) => { e.reglages.blind = jeu.reglages({ ...e.reglages.blind, ...c }); sauver(); }} rejouer=${lancer} />` : html`<button class="principal large" onClick=${lancer}>Rejouer</button>`}
          <button class="simple large" onClick=${() => { ranger(); aller('jeux'); sauver(); }}>Changer de jeu ou de joueurs</button>`} />
      ${acces(true)}${panneau}
      ${regles && html`<${PanneauRegles} jeu=${jeu} nb=${e.partie?.mode === 'duo' ? 2 : undefined} fermer=${() => montrerRegles(false)} />`}
      ${e.partie.phase !== 'fin' && html`<div class="sortie"><${Confirmer} classe="lien" question="Vraiment arrêter ?" onOui=${() => { ranger(); if (e.trajet) rouvrirProchain(e.trajet); aller('jeux'); sauver(); }}>Arrêter la partie<//></div>`}
    <//>`;
  }

  const ajouter = (nom) => essayer(() => {
    nom = nom.slice(0, 16);
    if (e.joueurs.some((j) => j.nom.toLowerCase() === nom.toLowerCase())) throw new Refus(`Il y a déjà ${nom}. Ajoute une initiale.`);
    const nb = (x) => e.joueurs.filter((j) => j.equipe === x).length;
    e.joueurs.push({ id: 'j' + e.suivant++, nom, equipe: nb(0) <= nb(1) ? 0 : 1 });
  });
  const nb = e.joueurs.length, possible = jouableLocal(jeu, nb);
  const r = reglagesDe(jeu);

  const ouvrirJeu = (id, ok) => { if (!ok) return montrerRegles(id); e.choix = id; sauver(); return aller('fiche'); };
  const feuille = regles && html`<${PanneauRegles} key=${regles} jeu=${INFOS[regles === true ? jeu.id : regles]} nb=${nb} ecrit=${regles === true} fermer=${() => montrerRegles(false)} />`;

  // 3. Un jeu : son animation, ses réglages, et on lance.
  if (page === 'fiche' && possible) return html`<main class="preparation">
    <${Bandeau} retour=${() => aller('jeux')} texte="" />
    <div class="corps">
      <${FicheJeu} key=${jeu.id} jeu=${jeu} nb=${nb} />
      ${navigator.onLine === false && jeu.playlist && html`<p class="note">Pas de réseau : on joue avec les chansons du jeu, sans musique.</p>`}
      ${jeu.ordreFixe && html`<p class="note">Le jeu suit l’ordre de votre liste : mettez-la dans l’ordre des sièges. <button class="lien" onClick=${() => aller('joueurs')}>Voir la liste</button></p>`}
      ${jeu.equipes && !(jeu.duo && nb === 2) && html`<section><h2>Les équipes</h2><p class="note">Touche une équipe pour en changer.</p><ul class="joueurs">${e.joueurs.map((j) => html`<li key=${j.id}><strong>${j.nom}</strong>
        <button class=${`badge eq${j.equipe}`} aria-label=${`${j.nom} : ${EQUIPES[j.equipe]}, changer d’équipe`} onClick=${() => { j.equipe = 1 - j.equipe; sauver(); }}>${EQUIPES[j.equipe]}</button></li>`)}</ul>
        <button class="simple large" onClick=${() => { melanger(e.joueurs).forEach((j, i) => { j.equipe = i % 2; }); sauver(); }}>Mélanger les équipes</button></section>`}
      <${Reglages} key=${`r${jeu.id}`} jeu=${e.choix} r=${r} local nb=${nb} playlist=${playlist} onChange=${(c) => { e.reglages[e.choix] = jeu.reglages({ ...r, ...c }); sauver(); }} />
      ${feuille}
      <footer class="barre-bas">
        <button class="principal large" disabled=${besoinPlaylist(jeu, r)} onClick=${lancer}>${besoinPlaylist(jeu, r) ? 'Choisissez une playlist' : 'Lancer la partie'}</button>
        <button class="lien" onClick=${() => montrerRegles(true)}>Règles détaillées</button>
      </footer>
    </div></main>`;

  // 2. Tous les jeux sur un écran. Ceux qui ne vont pas avec votre nombre sont grisés.
  if (page !== 'joueurs' && nb >= 2) return html`<main class="preparation">
    <${Bandeau} retour=${quitter} texte="On joue à quoi ?" titre />
    <div class="corps">
      <button class="simple joueurs-court" onClick=${() => aller('joueurs')}><strong>${pluriel(nb, 'joueur')}</strong><span>${e.joueurs.map((j) => j.nom).join(', ')}</span></button>
      <${GrilleJeux} nb=${nb} local onJeu=${ouvrirJeu} />
      <section class="a-cote"><h3>Pendant tout le trajet</h3>${acces(false)}</section>${panneau}${feuille}
      <div class="bout"></div>
    </div></main>`;

  // 1. Qui joue ?
  const suite = () => { const j = JEUX[but]; viser(null); if (j) ouvrirJeu(j.id, jouableLocal(j, nb)); if (!j || !jouableLocal(j, nb)) aller('jeux'); };
  return html`<main class="preparation">
    <${Bandeau} retour=${quitter} texte="Qui joue ?" titre />
    <div class="corps">
      <ul class="joueurs">
        ${e.joueurs.map((j) => html`<li key=${j.id}><strong>${j.nom}</strong>
          <button class="croix" aria-label=${`Retirer ${j.nom}`} onClick=${() => { e.joueurs = e.joueurs.filter((x) => x !== j); if (e.bingo) partirBingo(e.bingo, j.id, ctxTrajet()); if (e.killer) partirKiller(e.killer, j.id, ctxTrajet()); sauver(); }}>×</button></li>`)}
      </ul>
      ${nb < 2 && html`<p class="note">Ajoutez tous les prénoms, dans l’ordre où vous êtes assis si vous pouvez.</p>`}
      <footer class="barre-bas">
        <${Saisie} label="Prénom" placeholder="Ajouter un prénom" max=${16} bouton="Ajouter" onEnvoi=${ajouter} />
        <button class="principal large" disabled=${nb < 2} onClick=${suite}>${nb < 2 ? 'Il faut être au moins deux' : but ? `Continuer avec ${JEUX[but].nom}` : 'Choisir un jeu'}</button>
      </footer>
    </div></main>`;
}

function Partie({ children }) {
  useEcranAllume();
  return html`<main class="partie">${children}</main>`;
}
