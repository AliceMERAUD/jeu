import { html, Regles, useState } from '../ui.js';
import { memoire } from '../liaison.js';
import { JEUX, FAMILLES } from '../jeux/index.js';
import { REGLES } from '../jeux/killer.js';
import { Demo, Icone } from '../images.js';

/** Le car, avec la bande du fond bien éclairée. */
const Car = () => html`<svg class="car" viewBox="0 0 360 112" aria-hidden="true">
  <path class="route" d="M0 103h360" />
  <g class="roule">
    <path d="M30 22q2-12 15-12h246q16 0 22 14l17 38q3 6 3 14v13q0 7-7 7H37q-9 0-9-9z" fill="#fff" />
    <path d="M28 74h305v15q0 7-7 7H37q-9 0-9-9z" fill="#10261A" />
    <path d="M41 24q1-5 6-5h64v37H38z" fill="#FFC93C" />
    <path d="M117 19h50v37h-50zM173 19h50v37h-50zM229 19h44v37h-44z" fill="#2C4A38" />
    <path d="M280 19h11q9 0 13 9l12 28h-36z" fill="#2C4A38" />
    <g fill="#10261A"><circle cx="56" cy="40" r="7" /><path d="M44 56q0-10 12-10t12 10z" /><circle cx="77" cy="37" r="7" /><path d="M65 56q0-13 12-13t12 13z" /><circle cx="98" cy="41" r="7" /><path d="M86 56q0-9 12-9t12 9z" /></g>
    <g fill="#10261A" stroke="#fff" stroke-width="4"><circle cx="85" cy="95" r="13" /><circle cx="274" cy="95" r="13" /></g>
    <circle cx="85" cy="95" r="4" fill="#fff" /><circle cx="274" cy="95" r="4" fill="#fff" />
    <rect x="322" y="78" width="10" height="6" rx="3" fill="#FFC93C" />
  </g>
</svg>`;

export function Accueil({ l, codeLien, local, commenter, enCours }) {
  const [ouvert, ouvrir] = useState(!!codeLien);
  const [nom, nommer] = useState(memoire.lire('fdb.nom', ''));
  const [code, coder] = useState(codeLien ?? '');
  const [manque, manquer] = useState(null);
  const attente = l.statut === 'connexion';
  const go = (f) => {
    if (!nom.trim()) { manquer('nom'); return document.getElementById('nom').focus(); }
    manquer(null);
    return f();
  };
  const rejoindre = (e) => {
    e.preventDefault();
    go(() => (code.length === 4 ? l.rejoindre(code, nom) : (manquer('code'), document.getElementById('code').focus())));
  };

  return html`<main class="accueil">
    <div class="hero">
      <h1>Fond du bus</h1>
      <p>Des jeux à plusieurs pour le trajet, à faire tourner de siège en siège.</p>
      <${Car} />
    </div>

    <section class="modes" aria-label="Comment jouer">
      <button class="mode" onClick=${local}>
        <strong>${enCours ? 'Reprendre la partie' : 'Un seul téléphone'}</strong>
        <span>${enCours ? 'Votre partie sur ce téléphone vous attend.' : 'On se le passe. Marche sans réseau, même dans un tunnel.'}</span>
      </button>
      <button class="mode" aria-expanded=${ouvert} onClick=${() => ouvrir(!ouvert)}>
        <strong>Chacun son téléphone</strong>
        <span>Un salon avec un code à 4 lettres. Il faut du réseau.</span>
      </button>
      ${ouvert && html`<form class="entree" onSubmit=${rejoindre}>
        <label for="nom">Ton prénom</label>
        <input id="nom" maxlength="16" value=${nom} autocomplete="given-name" aria-invalid=${manque === 'nom'}
          onInput=${(e) => nommer(e.target.value)} />
        ${manque === 'nom' && html`<p class="erreur">Écris ton prénom, les autres le verront.</p>`}
        <label for="code">Code du salon</label>
        <div class="saisie">
          <input id="code" class="code" maxlength="4" value=${code} placeholder="ABCD" autocapitalize="characters" autocomplete="off" aria-invalid=${manque === 'code'}
            onInput=${(e) => coder(e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} />
          <button class="principal" disabled=${attente}>Rejoindre</button>
        </div>
        ${manque === 'code' && html`<p class="erreur">Le code fait 4 lettres. Demande-le à celui qui a créé le salon.</p>`}
        <button type="button" class="simple large" disabled=${attente} onClick=${() => go(() => l.creer(nom))}>Créer un nouveau salon</button>
        ${attente && html`<p class="note" role="status">Connexion… Si le serveur dormait, ça peut prendre une minute.</p>`}
      </form>`}
    </section>

    <section class="jeux">
      <h2>Les jeux</h2>
      ${FAMILLES.map((f) => html`<div key=${f} class="famille"><h3>${f}</h3>${Object.values(JEUX).filter((j) => j.famille === f).map((j) => html`<${Fiche} key=${j.id} jeu=${j} />`)}</div>`)}
      <div class="famille"><h3>Pendant tout le trajet</h3><${Fiche} jeu=${TRAJET} /><${Fiche} jeu=${KILLER} /></div>
    </section>
    <section class="jeux avis-site"><h2>Une idée, un problème ?</h2><p>Dis-nous ce qui manque ou ce qui ne marche pas.</p><button class="simple large" onClick=${commenter}>Laisser un commentaire</button></section>
  </main>`;
}

const TRAJET = {
  id: 'trajet', nom: 'Le pari du trajet', min: 2, max: 16,
  resume: 'Lancez-le au départ, il tourne en fond pendant que vous jouez à autre chose. Chacun a 100 jetons pour parier sur l’heure d’arrivée, sur le gagnant du prochain jeu ou sur vos propres paris.',
  regles: ['Le premier à donner une réponse a la meilleure cote. Les suivants qui disent pareil gagnent de moins en moins.', 'On peut arriver en cours de route, mais miser tard rapporte moins.', 'Plus il y a de monde sur un pari, plus il rapporte : jusqu’au double.', 'Un pari que vous inventez ne rapporte qu’à partir de 3 parieurs. Sinon, les mises sont rendues.', 'À l’arrivée, celui qui a le plus de jetons gagne le trajet.'],
};
const KILLER = { id: 'killer', nom: 'Le killer du bus', min: 3, max: 16, resume: 'Chacun a une cible et une mission secrète à lui faire faire, l’air de rien, pendant tout le trajet et au milieu des autres jeux.', regles: REGLES };
/** L'animation ne tourne que si la fiche est ouverte. */
function Fiche({ jeu }) {
  const [ouverte, ouvrir] = useState(false);
  return html`<details class="fiche-jeu" onToggle=${(e) => ouvrir(e.currentTarget.open)}><summary><${Icone} id=${jeu.id} /><strong>${jeu.nom}</strong><span>${jeu.min} à ${jeu.max}</span></summary>
    ${ouverte && html`<p>${jeu.resume}</p><${Demo} id=${jeu.id} /><${Regles} jeu=${jeu} />`}</details>`;
}
