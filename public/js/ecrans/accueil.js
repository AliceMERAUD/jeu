import { html, Girouette, Regles, useState } from '../ui.js';
import { memoire } from '../liaison.js';
import { JEUX } from '../jeux/index.js';

export function Accueil({ l, codeLien, local, enCours }) {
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
    <div class="pare-brise">
      <${Girouette} texte="Fond du bus" titre />
      <p>Des jeux à plusieurs pour le trajet</p>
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
      ${Object.values(JEUX).map((j) => html`<article key=${j.id}>
        <h3>${j.nom}</h3>
        <p>${j.resume}</p>
        <p class="note">De ${j.min} à ${j.max} joueurs</p>
        <${Regles} jeu=${j} />
      </article>`)}
    </section>
  </main>`;
}
