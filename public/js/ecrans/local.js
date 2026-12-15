// Mode « un seul téléphone » : le jeu tourne entièrement ici, sans serveur.
import { html, Confirmer, Bandeau, Regles, Saisie, useEcranAllume, useEffect, useRef, useState } from '../ui.js';
import { memoire } from '../liaison.js';
import { JEUX } from '../jeux/index.js';
import { Refus, melanger } from '../jeux/commun.js';
import { ChoixJeu, Reglages } from './reglages.js';
import { PiegesLocal } from './pieges-local.js';
import { UniqueLocal } from './unique-local.js';
import { BusLocal } from './bus-local.js';
import { BoiteLocal } from './boite-local.js';
import { QuiLocal } from './qui.js';
import { BilletLocal } from './billet.js';
import { DixLocal } from './dix.js';
import { BingoLocal } from './bingo.js';
import { BlindLocal } from './blind.js';

const CLE = 'fdb.local';
const ECRANS = { pieges: PiegesLocal, unique: UniqueLocal, bus: BusLocal, boite: BoiteLocal, qui: QuiLocal, billet: BilletLocal, dix: DixLocal, bingo: BingoLocal, blind: BlindLocal };
const EQUIPES = ['Côté fenêtre', 'Côté couloir'];

export function Local({ avertir, quitter }) {
  const etat = useRef(null);
  etat.current ??= { joueurs: [], suivant: 1, choix: 'pieges', reglages: {}, partie: null, vus: [], pistes: [], ...memoire.lire(CLE, {}) };
  const [, maj] = useState(0);
  const e = etat.current;
  if (e.partie?.jeu === 'bus' && !e.partie.lus) e.partie = null; // partie d'une ancienne version du jeu
  const jeu = JEUX[e.choix];
  const sauver = () => { memoire.ecrire(CLE, e); maj((n) => n + 1); };
  const ctx = () => ({ maintenant: Date.now(), hote: true, local: true, vus: e.vus, pistes: e.pistes, nomsEquipes: EQUIPES });

  useEffect(() => {
    const i = setInterval(() => { if (e.partie && e.partie.phase !== 'fin' && jeu.tic(e.partie, ctx())) sauver(); }, 250);
    return () => clearInterval(i);
  }, [e.choix]);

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
  const lancer = () => essayer(() => { ranger(); e.partie = jeu.creer(jeu.ordreFixe ? e.joueurs : melanger(e.joueurs), e.reglages[e.choix], ctx()); });

  if (e.partie) {
    const Ecran = ECRANS[e.choix];
    return html`<${Partie}>
      <${Ecran} vueDe=${(p) => jeu.vue(e.partie, p)} agir=${(p, type, a = {}) => essayer(() => jeu.agir(e.partie, p, { ...a, type }, ctx()))}
        boutonsFin=${html`<button class="principal large" onClick=${lancer}>Rejouer</button>
          <button class="simple large" onClick=${() => { ranger(); sauver(); }}>Changer de jeu ou de joueurs</button>`} />
      ${e.partie.phase !== 'fin' && html`<div class="sortie"><${Confirmer} classe="lien" question="Vraiment arrêter ?" onOui=${() => { ranger(); sauver(); }}>Arrêter la partie<//></div>`}
    <//>`;
  }

  const ajouter = (nom) => essayer(() => {
    nom = nom.slice(0, 16);
    if (e.joueurs.some((j) => j.nom.toLowerCase() === nom.toLowerCase())) throw new Refus(`Il y a déjà ${nom}. Ajoute une initiale.`);
    const nb = (x) => e.joueurs.filter((j) => j.equipe === x).length;
    e.joueurs.push({ id: 'j' + e.suivant++, nom, equipe: nb(0) <= nb(1) ? 0 : 1 });
  });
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
  const manque = jeu.min - e.joueurs.length, trop = e.joueurs.length - jeu.max;
  const r = jeu.reglages(e.reglages[e.choix]);

  return html`<main class="preparation">
    <${Bandeau} texte="Un téléphone" titre />
    <div class="corps">
      <${ChoixJeu} choix=${e.choix} onChange=${(id) => { e.choix = id; sauver(); }} />
      <p>${jeu.resume}</p>
      <${Regles} jeu=${jeu} />
      <section>
        <h2>Qui joue ?</h2>
        <ul class="joueurs">
          ${e.joueurs.map((j) => html`<li key=${j.id}>
            <strong>${j.nom}</strong>
            ${jeu.equipes && html`<button class=${`badge eq${j.equipe}`} aria-label=${`${j.nom} : ${EQUIPES[j.equipe]}, changer d’équipe`} onClick=${() => { j.equipe = 1 - j.equipe; sauver(); }}>${EQUIPES[j.equipe]}</button>`}
            <button class="croix" aria-label=${`Retirer ${j.nom}`} onClick=${() => { e.joueurs = e.joueurs.filter((x) => x !== j); sauver(); }}>×</button>
          </li>`)}
        </ul>
        ${jeu.ordreFixe && html`<p class="note">Ajoutez-vous dans l’ordre des sièges : la boîte suivra cette liste.</p>`}
        <${Saisie} label="Prénom" max=${16} bouton="Ajouter" onEnvoi=${ajouter} />
        ${jeu.equipes && e.joueurs.length > 1 && html`<button class="lien" onClick=${() => { melanger(e.joueurs).forEach((j, i) => { j.equipe = i % 2; }); sauver(); }}>Mélanger les équipes</button>`}
      </section>
      <${Reglages} jeu=${e.choix} r=${r} local playlist=${playlist} onChange=${(c) => { e.reglages[e.choix] = jeu.reglages({ ...r, ...c }); sauver(); }} />
      <footer class="barre-bas">
        <button class="principal large" disabled=${manque > 0 || trop > 0 || (jeu.reseau && !r.playlist)} onClick=${lancer}>${trop > 0 ? `${jeu.max} joueurs au maximum` : manque > 0 ? `Encore ${manque} joueur${manque > 1 ? 's' : ''} à ajouter` : jeu.reseau && !r.playlist ? 'Choisissez une playlist' : 'Lancer la partie'}</button>
        <button class="lien" onClick=${quitter}>Retour à l’accueil</button>
      </footer>
    </div>
  </main>`;
}

function Partie({ children }) {
  useEcranAllume();
  return html`<main class="partie">${children}</main>`;
}
