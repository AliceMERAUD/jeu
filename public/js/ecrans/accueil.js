import { html, useEffect, useState } from '../ui.js';
import { memoire } from '../liaison.js';
import { INFOS, NB_JEUX, PanneauRegles, Tuile } from './choix.js';

/** Le petit bus, sur sa route. */
const Car = () => html`<svg class="car" viewBox="0 0 390 72" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <path d="M-400 64H800" stroke="#DDE3DA" stroke-width="2" />
  <g class="roule"><g transform="translate(176 4)">
    <path d="M6 10Q6 0 16 0H104Q118 0 122 11L128 30V46Q128 50 124 50H10Q6 50 6 46z" fill="#74D124" />
    <g fill="#fff"><rect x="15" y="10" width="20" height="17" rx="4" /><rect x="40" y="10" width="20" height="17" rx="4" /><rect x="65" y="10" width="20" height="17" rx="4" /><path d="M90 14Q90 10 94 10H105Q110 10 112 15L115 27H94Q90 27 90 23z" /></g>
    <g fill="#17211B"><circle cx="32" cy="50" r="9" /><circle cx="102" cy="50" r="9" /></g><g fill="#fff"><circle cx="32" cy="50" r="3.500" /><circle cx="102" cy="50" r="3.500" /></g>
  </g></g>
</svg>`;

const VITRINE = ['qui', 'dix', 'valise', 'imposteur', 'pieges', 'cinq', 'ia'];
const VITRINE_BOT = ['mouton', 'meuhte', 'qui', 'encheres', 'dernier', 'arrets', 'valise']; // les 6 jeux avec robots d'abord

export function Accueil({ l, codeLien, local, commenter, credits, bot, enCours }) {
  const [enLigne, ouvrir] = useState(!!codeLien), [regles, montrer] = useState(null); // regles : true pour la liste, ou l'id d'un jeu
  return html`<main class="accueil">
    <h1>Fou du bus</h1>
    <p>${bot ? 'La version avec robots : jusqu’à 3 robots jouent avec vous.' : 'Des jeux à plusieurs, le temps du trajet.'}</p>
    <${Car} />
    <nav class="grille-jeux" aria-label="Les jeux">${(bot ? VITRINE_BOT : VITRINE).map((id) => html`<${Tuile} key=${id} jeu=${INFOS[id]} onJeu=${montrer} />`)}
      <button type="button" class="tuile-jeu tous" onClick=${() => montrer(true)}><i aria-hidden="true">${NB_JEUX}</i><strong>Tous les jeux</strong></button></nav>
    <section class="modes" aria-label="Comment jouer">
      ${bot ? html`<p class="note bot-note">Crée un salon, puis ajoute jusqu’à 3 robots. Tu peux jouer seul avec eux, ou avec tes amis. Les jeux marqués « avec robots » sont ouverts.</p>`
        : html`<button class="principal clair large" onClick=${() => local()}>${enCours ? 'Reprendre la partie' : 'Un seul téléphone'}</button>`}
      <button class="principal large" onClick=${() => ouvrir(true)}>${bot ? 'Créer ou rejoindre un salon' : 'Chacun son téléphone'}</button>
    </section>
    <p class="signature">Une idée d’<b>Alice</b>, d’après des jeux de société qu’on adore. <button class="lien" onClick=${credits}>Voir les crédits</button></p>
    ${regles && html`<${PanneauRegles} jeu=${INFOS[regles]} fermer=${() => montrer(null)} action=${(j) => (j?.enLigne ? { texte: 'Jouer, chacun son téléphone', faire: () => { montrer(null); ouvrir(true); } } : j && !j.fond && !enCours ? { texte: 'Y jouer sur ce téléphone', faire: () => local(j.id) } : null)} note=${(j) => j.fond && html`<p class="note">Il se lance depuis l’écran où on choisit un jeu.</p>`} />`}
    ${enLigne && html`<${EnLigne} l=${l} codeLien=${codeLien} bot=${bot} fermer=${() => ouvrir(false)} />`}
  </main>`;
}

/** Chacun son téléphone : rejoindre un salon avec son code, ou en créer un. */
function EnLigne({ l, codeLien, bot, fermer }) {
  const [nom, nommer] = useState(memoire.lire('fdb.nom', '')), [code, coder] = useState(codeLien ?? ''), [manque, manquer] = useState(null), attente = l.statut === 'connexion';
  useEffect(() => { const f = (e) => { if (e.key === 'Escape') fermer(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const go = (f) => {
    if (!nom.trim()) { manquer('nom'); return document.getElementById('nom').focus(); }
    manquer(null);
    return f();
  };
  const rejoindre = (e) => {
    e.preventDefault();
    go(() => (code.length === 4 ? l.rejoindre(code, nom) : (manquer('code'), document.getElementById('code').focus())));
  };
  return html`<div class="par-dessus feuille" role="dialog" aria-label="Chacun son téléphone">
    <div class="fiche"><h2>Chacun son téléphone</h2><button class="croix" aria-label="Fermer" onClick=${fermer}>×</button></div>
    <form class="entree" onSubmit=${rejoindre}>
      <label for="nom">Ton prénom</label>
      <input id="nom" maxlength="16" value=${nom} autocomplete="given-name" aria-invalid=${manque === 'nom'} onInput=${(e) => nommer(e.target.value)} />
      ${manque === 'nom' && html`<p class="erreur">Écris ton prénom, les autres le verront.</p>`}
      <label for="code">Code du salon</label>
      <div class="saisie">
        <input id="code" class="code" maxlength="4" value=${code} placeholder="ABCD" autocapitalize="characters" autocomplete="off" aria-invalid=${manque === 'code'}
          onInput=${(e) => coder(e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} />
        <button class="principal" disabled=${attente}>Rejoindre</button>
      </div>
      ${manque === 'code' && html`<p class="erreur">Le code fait 4 lettres. Demande-le à celui qui a créé le salon.</p>`}
      <p class="note ou">Pas de code ? Crée un salon et invite les autres.</p>
      <button type="button" class="simple large" disabled=${attente} onClick=${() => go(() => l.creer(nom, bot))}>${bot ? 'Créer un salon avec robots' : 'Créer un nouveau salon'}</button>
      ${attente && html`<p class="note" role="status">Connexion… Si le serveur dormait, ça peut prendre une minute.</p>`}
    </form></div>`;
}
