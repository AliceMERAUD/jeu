// Page Commentaires : une idée, une proposition pour un jeu, un problème. Pas besoin de compte : le serveur les garde.
import { html, Bandeau, useEffect, useState } from '../ui.js';
import { memoire } from '../liaison.js';
import { SUJETS as JEUX } from '../jeux/index.js';

const TYPES = [['idee', 'Une idée'], ['proposition', 'Une proposition'], ['probleme', 'Un problème'], ['jeu', 'Un nouveau jeu'], ['autre', 'Autre chose']];
// Les jeux où l'on peut proposer des questions, des catégories, des thèmes…
const OUVERTS = Object.values(JEUX).filter((j) => j.ajouts), pluriels = (quoi) => quoi.replace(/^(\S+)/, '$1s');

/** dessus : en panneau par-dessus la page en cours (partie, salon…), sans la quitter. sujet : le jeu en cours. */
export function Commentaires({ quitter, dessus, sujet = '' }) {
  useEffect(() => { if (!dessus) return undefined; const f = (e) => { if (e.key === 'Escape') quitter(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const [type, choisir] = useState('idee'), [jeu, viser] = useState(sujet && JEUX[sujet] ? sujet : ''), [texte, ecrire] = useState(() => memoire.lire('fdb.commentaire', '')), [nom, nommer] = useState(() => memoire.lire('fdb.nom', ''));
  const [etat, mettre] = useState('libre'), [erreur, dire] = useState(null), [lien, garder] = useState(null); // libre | envoi | merci
  const propose = type === 'proposition', cible = propose ? (JEUX[jeu]?.ajouts ? JEUX[jeu] : OUVERTS[0]) : null;
  const choisirType = (t) => { choisir(t); if (t === 'proposition' && !JEUX[jeu]?.ajouts) viser(OUVERTS[0].id); };
  const noter = (t) => { ecrire(t); memoire.ecrire('fdb.commentaire', t || null); };
  const envoyer = async (e) => {
    e.preventDefault(); dire(null);
    if (texte.trim().length < (propose ? 3 : 5)) { dire(propose ? `Écris au moins une ${cible.ajouts.quoi === 'thème' ? 'idée' : cible.ajouts.quoi} d’abord.` : 'Écris ton commentaire d’abord.'); return; }
    mettre('envoi');
    try {
      const r = await fetch('/api/commentaire', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, jeu: propose ? cible.id : jeu, texte, nom }) }), v = await r.json();
      if (!r.ok) { dire(v.erreur); mettre('libre'); return; }
      garder(v.lien ?? null); noter(''); mettre('merci');
    } catch { dire('Pas de réseau. Ton texte est gardé, réessaie plus tard.'); mettre('libre'); }
  };
  const contenu = html`
    ${etat === 'merci' ? html`<section class="resultat bon"><h2>Merci, c’est envoyé !</h2><p>${propose ? 'Tes propositions sont bien arrivées. Les meilleures seront ajoutées au jeu, pour tout le monde.' : 'Ton message est bien arrivé chez la personne qui fait le site.'}</p></section>${lien && html`<p class="note">Tu as un compte GitHub ? Tu peux aussi le mettre dans les issues du site.</p><a class="principal large" href=${lien} target="_blank" rel="noopener noreferrer">Le mettre sur GitHub</a>`}<button class="simple large" onClick=${() => mettre('libre')}>En écrire un autre</button>`
    : html`<p>Une idée pour améliorer un jeu ? Une question à ajouter ? Un truc qui ne marche pas ? Dis-le ici, ça arrive directement chez la personne qui fait le site. Pas besoin de compte.</p>
      <form class="commentaire" onSubmit=${envoyer}>
        <p class="titre-champ">C’est…</p><div class="puces">${TYPES.map(([id, t]) => html`<button key=${id} type="button" aria-pressed=${type === id} onClick=${() => choisirType(id)}>${t}</button>`)}</div>
        ${propose ? html`<label for="sujet">Pour quel jeu ?</label><select id="sujet" value=${cible.id} onChange=${(e) => viser(e.target.value)}>${OUVERTS.map((j) => html`<option key=${j.id} value=${j.id}>${j.nom} : des ${pluriels(j.ajouts.quoi)}</option>`)}</select>`
          : type !== 'jeu' && html`<label for="sujet">À propos de</label><select id="sujet" value=${jeu} onChange=${(e) => viser(e.target.value)}><option value="">Tout le site</option>${Object.values(JEUX).map((j) => html`<option key=${j.id} value=${j.id}>${j.nom}</option>`)}</select>`}
        <label for="commentaire">${propose ? `Tes ${pluriels(cible.ajouts.quoi)}, une par ligne` : 'Ton commentaire'}</label><textarea id="commentaire" rows="6" maxlength="2000" value=${texte} placeholder=${propose ? cible.ajouts.exemple : 'Ce serait bien si…'} onInput=${(e) => noter(e.target.value)}></textarea>
        ${propose && html`<p class="note">Les meilleures seront ajoutées au jeu pour tout le monde. Pour jouer avec tout de suite, ajoute-les juste avant de lancer la partie.</p>`}
        <label for="signature">Ton prénom, si tu veux</label><input id="signature" maxlength="30" value=${nom} onInput=${(e) => nommer(e.target.value)} />
        <p class="note">Les commentaires sont publiés sur la page GitHub du site, que tout le monde peut lire : n’écris rien de personnel.</p>
        ${erreur && html`<p class="erreur" role="alert">${erreur}</p>`}
        <button class="principal large" disabled=${etat === 'envoi'}>${etat === 'envoi' ? 'Envoi…' : 'Envoyer'}</button>
      </form>`}
    <button class="lien" onClick=${quitter}>${dessus ? 'Fermer' : 'Retour à l’accueil'}</button>`;
  return dessus
    ? html`<div class="par-dessus feuille commentaires" role="dialog" aria-label="Tes idées ou commentaires"><div class="fiche"><h2>Tes idées</h2><button class="croix" aria-label="Fermer" onClick=${quitter}>×</button></div>${contenu}</div>`
    : html`<main class="preparation"><${Bandeau} texte="Commentaires" titre /><div class="corps">${contenu}</div></main>`;
}
