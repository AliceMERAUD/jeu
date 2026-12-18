// Page Commentaires : une idée ou un problème, envoyé sur le GitHub du site.
import { html, Bandeau, useEffect, useState } from '../ui.js';
import { memoire } from '../liaison.js';
import { JEUX } from '../jeux/index.js';

const TYPES = [['idee', 'Une idée'], ['probleme', 'Un problème'], ['jeu', 'Un nouveau jeu'], ['autre', 'Autre chose']];

/** dessus : en panneau par-dessus la page en cours (partie, salon…), sans la quitter. sujet : le jeu en cours. */
export function Commentaires({ quitter, dessus, sujet = '' }) {
  useEffect(() => { if (!dessus) return undefined; const f = (e) => { if (e.key === 'Escape') quitter(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const [type, choisir] = useState('idee'), [jeu, viser] = useState(sujet && JEUX[sujet] ? sujet : ''), [texte, ecrire] = useState(() => memoire.lire('fdb.commentaire', '')), [nom, nommer] = useState(() => memoire.lire('fdb.nom', ''));
  const [etat, mettre] = useState('libre'), [erreur, dire] = useState(null), [lien, garder] = useState(null); // libre | envoi | merci | lien
  const noter = (t) => { ecrire(t); memoire.ecrire('fdb.commentaire', t || null); };
  const envoyer = async (e) => {
    e.preventDefault(); dire(null);
    if (texte.trim().length < 5) { dire('Écris ton commentaire d’abord.'); return; }
    mettre('envoi');
    try {
      const r = await fetch('/api/commentaire', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, jeu, texte, nom }) }), v = await r.json();
      if (!r.ok) { dire(v.erreur); mettre('libre'); return; }
      if (v.lien) { garder(v.lien); mettre('lien'); return; }
      noter(''); mettre('merci');
    } catch { dire('Pas de réseau. Ton texte est gardé, réessaie plus tard.'); mettre('libre'); }
  };
  const contenu = html`
    ${etat === 'merci' ? html`<section class="resultat bon"><h2>Merci, c’est envoyé !</h2><p>Ton commentaire est arrivé sur le GitHub du site.</p></section><button class="simple large" onClick=${() => mettre('libre')}>En écrire un autre</button>`
    : etat === 'lien' ? html`<section><h2>Encore une étape</h2><p>Ton texte est déjà rempli sur GitHub. Il reste à l’envoyer là-bas, et il faut un compte GitHub.</p></section><a class="principal large" href=${lien} target="_blank" rel="noopener noreferrer">Ouvrir GitHub</a><button class="simple large" onClick=${() => mettre('libre')}>Modifier mon texte</button>`
    : html`<p>Une idée pour améliorer un jeu ? Un truc qui ne marche pas ? Dis-le ici, ça arrive directement chez la personne qui fait le site.</p>
      <form class="commentaire" onSubmit=${envoyer}>
        <p class="titre-champ">C’est…</p><div class="puces">${TYPES.map(([id, t]) => html`<button key=${id} type="button" aria-pressed=${type === id} onClick=${() => choisir(id)}>${t}</button>`)}</div>
        ${type !== 'jeu' && html`<label for="sujet">À propos de</label><select id="sujet" value=${jeu} onChange=${(e) => viser(e.target.value)}><option value="">Tout le site</option>${Object.values(JEUX).map((j) => html`<option key=${j.id} value=${j.id}>${j.nom}</option>`)}</select>`}
        <label for="commentaire">Ton commentaire</label><textarea id="commentaire" rows="6" maxlength="2000" value=${texte} placeholder="Ce serait bien si…" onInput=${(e) => noter(e.target.value)}></textarea>
        <label for="signature">Ton prénom, si tu veux</label><input id="signature" maxlength="30" value=${nom} onInput=${(e) => nommer(e.target.value)} />
        <p class="note">Les commentaires sont publics sur GitHub : n’écris rien de personnel.</p>
        ${erreur && html`<p class="erreur" role="alert">${erreur}</p>`}
        <button class="principal large" disabled=${etat === 'envoi'}>${etat === 'envoi' ? 'Envoi…' : 'Envoyer'}</button>
      </form>`}
    <button class="lien" onClick=${quitter}>${dessus ? 'Fermer' : 'Retour à l’accueil'}</button>`;
  return dessus
    ? html`<div class="par-dessus feuille commentaires" role="dialog" aria-label="Tes idées ou commentaires"><div class="fiche"><h2>Tes idées</h2><button class="croix" aria-label="Fermer" onClick=${quitter}>×</button></div>${contenu}</div>`
    : html`<main class="preparation"><${Bandeau} texte="Commentaires" titre /><div class="corps">${contenu}</div></main>`;
}
