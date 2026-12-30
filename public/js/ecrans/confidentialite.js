// Confidentialité et mentions légales : ce que le site garde, où, combien de temps, et comment tout effacer.
import { html, useEffect, useState, Retour } from '../ui.js';
import { CREATRICE, GITHUB, HEBERGEUR } from '../jeux/credits.js';

/** Efface tout ce que le Fou du bus a mis sur ce téléphone (prénom, partie en cours, brouillons, fichiers hors ligne). */
async function toutEffacer() {
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('fdb')) localStorage.removeItem(k); } catch { /* navigation privée */ }
  try { for (const k of await caches.keys()) await caches.delete(k); } catch { /* pas de cache */ }
}

export function Confidentialite({ quitter, commenter }) {
  useEffect(() => { const f = (e) => { if (e.key === 'Escape') quitter(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const [efface, effacer] = useState(false);
  return html`<main class="credits confidentialite">
    <div class="haut-page"><${Retour} onClick=${quitter} nom="Retour à l’accueil" /><h1>Confidentialité</h1></div>
    <section class="createur"><strong class="moyen">Pas de pub, pas de pistage, pas de cookies.</strong>
      <p>C’est pour ça qu’il n’y a pas de bandeau « J’accepte les cookies » : il n’y a rien à accepter.</p></section>

    <h2>Sur ton téléphone</h2>
    <p>Le site garde seulement ce qui sert à jouer : ton prénom (pour ne pas le retaper), la partie en cours (pour la reprendre si l’écran se ferme), tes brouillons de commentaire, et les fichiers du site pour jouer sans réseau. Rien n’est envoyé ailleurs.</p>
    ${efface ? html`<p class="verdict">C’est effacé.</p>` : html`<button class="simple large" onClick=${async () => { await toutEffacer(); effacer(true); }}>Effacer ce que le site garde sur ce téléphone</button>`}

    <h2>Pendant une partie</h2>
    <p>Les prénoms et les réponses passent par le serveur le temps de la partie. Ils ne sont écrits nulle part : tout disparaît quand le salon est vide (au plus tard 2 heures après, ou 12 heures pour les jeux qui durent tout le trajet).</p>
    <p>Photos : le site n’a jamais accès à ta galerie. Une photo prise pour le bingo reste le temps de la partie, puis elle est effacée.</p>
    <p>Le serveur compte combien de parties sont jouées à chaque jeu, sans savoir qui joue. L’adresse de ta connexion sert seulement à bloquer les abus ; elle n’est pas enregistrée.</p>

    <h2>Musique</h2>
    <p>Les extraits des jeux de musique viennent de Deezer : ton téléphone les télécharge directement chez Deezer, qui voit donc ton adresse de connexion. Voir <a href="https://www.deezer.com/legal/personal-datas" target="_blank" rel="noopener">la page de Deezer sur les données</a>.</p>

    <h2>Commentaires</h2>
    <p>Ce que tu écris dans « Tes idées » est publié sur la page GitHub du site, que tout le monde peut lire, avec ton prénom si tu en mets un. N’y écris rien de personnel. Pour faire retirer un commentaire, demande-le dans un nouveau commentaire.</p>

    <h2>Tes droits</h2>
    <p>Tu peux demander à voir, corriger ou effacer ce qui te concerne : <button class="lien" onClick=${commenter}>écris-nous ici</button>. Si ça ne va pas, tu peux te plaindre auprès de la <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener">CNIL</a>.</p>

    <h2>Mentions légales</h2>
    <p>Site non commercial créé par ${CREATRICE} (<a href=${GITHUB} target="_blank" rel="noopener">GitHub</a>).</p>
    <p>Hébergement : ${HEBERGEUR}.</p>
    <button class="principal large" onClick=${quitter}>Retour à l’accueil</button>
  </main>`;
}
