// Bingo de la fenêtre : un panneau qu'on ouvre par-dessus n'importe quel jeu, comme les paris et le killer.
import { html, Confirmer, liste, pluriel, useEffect, useState } from '../ui.js';
import { liaison } from '../liaison.js';
import { SANS_PHOTO } from '../jeux/contenus.js';
import { MIN, REGLES, POINTS, reglagesBingo } from '../jeux/bingo.js';
import { Demo } from '../images.js';
import { ReglagesBingo } from './reglages.js';
import { AppareilPhoto, photoPossible } from './photo.js';

const nom = (b, id) => b.joueurs.find((j) => j.id === id)?.nom ?? 'Quelqu’un';
const couleur = (b, p) => `hsl(${Math.round((b.ordre.indexOf(p) * 360) / Math.max(b.ordre.length, 1) + 215) % 360} 70% 36%)`;
const Regle = () => html`<details class="regles"><summary>Comment on joue</summary><${Demo} id="bingo" /><ol>${REGLES.map((r) => html`<li>${r}</li>`)}</ol></details>`;

/** photo(i) renvoie l'adresse d'une photo à mettre en fond de case, ou rien. */
const Grille = ({ taille, cases, classe, style, toucher, photo }) => html`<div class="bingo" style=${{ '--t': taille }}>
  ${cases.map((c, i) => {
    const url = photo?.(i);
    return html`<button key=${i} type="button" disabled=${!toucher} class=${classe(i) + (url ? ' photo' : '') + (c.length > 30 ? ' long' : '')} aria-pressed=${classe(i).includes('vu')}
      style=${{ ...style?.(i), ...(url && { backgroundImage: `linear-gradient(#17211B66, #17211BCC), url("${url}")` }) }} onClick=${() => toucher(i)}>${c}</button>`;
  })}</div>`;

/** Album : toutes les photos, chacune supprimable par n'importe qui du groupe. */
const Album = ({ b, photos, adresse, effacer, note }) => photos.length > 0 && html`<section class="album"><h3>Les photos du trajet</h3><p class="note">${note}</p>
  <ul>${photos.map((x) => html`<li key=${x.photo}><img src=${adresse(x.photo)} alt=${x.chose} loading="lazy" /><p>${x.chose}<span>${nom(b, x.par)}</span></p>
    <${Confirmer} classe="lien" question="Supprimer pour tous ?" onOui=${() => effacer(x)}>Supprimer<//></li>`)}</ul></section>`;

/** Ce qu'on peut faire d'une case : la cocher, avec ou sans photo, ou la décocher. */
const Feuille = ({ titre, fermer, children }) => html`<section class="panneau"><div class="fiche"><p><strong>${titre}</strong></p><button class="croix" aria-label="Fermer" onClick=${fermer}>×</button></div>${children}</section>`;

async function envoyerPhoto(code, i, image) {
  try {
    const r = await fetch(`/api/photo?salon=${code}&i=${i}`, { method: 'POST', body: image, headers: { 'X-Jeton': liaison.session()?.jeton ?? '' } });
    return r.ok || (await r.json()).erreur;
  } catch { return 'Pas de réseau pour l’instant. Garde la photo ouverte et réessaie.'; }
}

/** Le classement : points, cases et bingos de chacun. */
const Classement = ({ b, moi }) => html`<ol class="classement">${[...b.ordre].sort((x, y) => (b.points[y] ?? 0) - (b.points[x] ?? 0)).map((p) => {
  const a = b.avancees?.find((x) => x.joueur === p);
  return html`<li key=${p} class=${(b.gagnants?.includes(p) ? 'premier' : '') + (p === moi ? ' moi' : '')}><strong>${nom(b, p)}</strong>
    <span>${a ? `${pluriel(a.cases, 'case')}${a.bingos ? `, ${pluriel(a.bingos, 'bingo')}` : ''}` : ''}</span><b>${pluriel(b.points[p] ?? 0, 'point')}</b></li>`;
})}</ol>`;

/** Le bingo d'un autre, à vérifier. */
const Verif = ({ b, x, agir, adresse }) => html`<section class="accusation" role="alert"><h2>${nom(b, x.par)} crie bingo !</h2>
  <p>Regarde sa ligne. Tout était vrai ? Sans réponse au bout de 5 minutes, c’est validé.</p>
  <${Grille} taille=${b.taille} cases=${x.grille} photo=${(i) => x.photos[i] && adresse(x.photos[i])} classe=${(i) => (x.ligne.includes(i) ? 'vu gagne' : x.coches.includes(i) ? 'vu' : '')} />
  <div class="duo"><button class="principal" onClick=${() => agir('valider', { par: x.par })}>C’est bon</button>
    <${Confirmer} classe="simple" question="Décocher sa dernière case ?" onOui=${() => agir('contester', { par: x.par })}>Contester<//></div></section>`;

/** Chacun son téléphone. b : la vue de ce joueur. */
export function PanneauBingo({ b, moi, hote, agir, fermer, code }) {
  const [ouverte, ouvrir] = useState(null), [vise, viser] = useState(null), [grande, agrandir] = useState(null);
  const adresse = (id) => `/api/photo?salon=${code}&id=${id}`;
  const effacer = (x) => { agrandir(null); agir('effacer', { par: x.par, i: x.i }); };
  const cocher = (i) => { agir('cocher', { i }); ouvrir(null); };
  const toucher = (i) => (b.modePhotos === 'non' && !b.coches.includes(i) ? cocher(i) : ouvrir(i));
  useEffect(() => { if (b.fini) { ouvrir(null); viser(null); } }, [b.fini]);
  const inconnus = ouverte !== null && SANS_PHOTO.has(b.grille?.[ouverte]), bloquee = ouverte !== null && b.faites?.includes(ouverte);
  const feuille = ouverte !== null && b.grille && html`<${Feuille} titre=${b.grille[ouverte]} fermer=${() => ouvrir(null)}>
    ${b.coches.includes(ouverte) ? (bloquee ? html`<p class="note">Cette case compte dans un bingo validé.</p>` : html`<button class="simple large" onClick=${() => cocher(ouverte)}>Décocher${b.photos[ouverte] ? ' et effacer la photo' : ''}</button>`) : html`
      ${inconnus && html`<p class="note">Pas de photo ici : on ne photographie pas des inconnus.</p>`}
      ${!inconnus && photoPossible() && html`<button class="principal large" onClick=${() => viser(ouverte)}>Prendre une photo</button>`}
      ${(inconnus || b.modePhotos === 'libre') && html`<button class=${inconnus ? 'principal large' : 'simple large'} onClick=${() => cocher(ouverte)}>${inconnus ? 'Je l’ai vu' : 'Cocher sans photo'}</button>`}
      ${!inconnus && !photoPossible() && html`<p class="note">L’appareil photo n’est pas disponible ici. Il faut ouvrir le site en https, avec un navigateur récent.</p>`}`}<//>`;

  return html`<div class="par-dessus bingo-fond" role="dialog" aria-label="Bingo de la fenêtre">
    <div class="fiche"><h2>Bingo de la fenêtre</h2><button class="croix" aria-label="Fermer" onClick=${fermer}>×</button></div>
    ${b.fini ? html`<section class="resultat bon"><h2>${b.gagnants.length ? `${liste(b.gagnants.map((p) => nom(b, p)))} ${b.gagnants.length > 1 ? 'gagnent' : 'gagne'} le bingo !` : 'Fin du bingo'}</h2></section>
        <${Classement} b=${b} moi=${moi} /><${Album} b=${b} photos=${b.album} adresse=${adresse} effacer=${effacer} note="Elles s’effacent pour tout le monde au bout de 10 minutes." />`
      : html`
      ${b.aVerifier.length > 0 && html`<${Verif} b=${b} x=${b.aVerifier[0]} agir=${agir} adresse=${adresse} />`}
      ${b.dedans ? html`
        ${b.attend && html`<p class="annonce">Bingo ! Les autres vérifient ta ligne.</p>`}
        <p class="note">Touche une case quand tu la vois. Chaque ligne, colonne ou diagonale complète est un bingo.</p>
        <${Grille} taille=${b.taille} cases=${b.grille} photo=${(i) => b.photos[i] && adresse(b.photos[i])} classe=${(i) => (b.faites.includes(i) ? 'vu gagne' : b.coches.includes(i) ? 'vu' : '') + (ouverte === i ? ' ouverte' : '')} toucher=${toucher} />
        ${feuille}
        <p class="points-bingo">Tes points : <b>${b.points[moi] ?? 0}</b> <small>(1 par case, ${POINTS.ligne} par bingo)</small></p>`
        : html`<p>Le bingo a déjà commencé, mais tu peux y entrer avec ta grille.</p><button class="principal large" onClick=${() => agir('entrer')}>Entrer dans le bingo</button>`}
      <section><h2>Le groupe</h2><${Classement} b=${b} moi=${moi} />
        <ul class="vues" aria-live="polite">${[...b.journal].reverse().slice(0, 5).map((e) => html`<li key=${e.par + e.quand + (e.i ?? 'b')}>${e.photo && html`<button aria-label=${`Voir la photo : ${e.chose}`} onClick=${() => agrandir(e)}><img src=${adresse(e.photo)} alt="" /></button>`}<p><strong>${nom(b, e.par)}</strong> ${e.bingo ? 'a fait un bingo !' : e.chose}</p></li>`)}</ul></section>
      <${Regle} />
      ${hote && html`<div class="liens"><${Confirmer} classe="lien" question="Compter les points pour tout le monde ?" onOui=${() => agir('terminer')}>On arrive : terminer<//></div>`}
      ${vise !== null && b.grille && html`<${AppareilPhoto} chose=${b.grille[vise]} onPhoto=${(image) => envoyerPhoto(code, vise, image)} onFermer=${() => { viser(null); ouvrir(null); }} />`}
      ${grande && html`<div class="appareil" role="dialog" aria-label="Photo"><p class="legende-photo">${grande.chose}</p><div class="viseur"><img src=${adresse(grande.photo)} alt=${grande.chose} /></div>
        <${Confirmer} classe="simple large" question="Supprimer pour tout le monde ?" onOui=${() => effacer(grande)}>Supprimer cette photo<//><button class="principal large" onClick=${() => agrandir(null)}>Fermer</button></div>`}`}
    <button class="simple large" onClick=${fermer}>Retourner jouer</button></div>`;
}

// Un seul téléphone : les photos restent dans la mémoire de cette page, ni serveur ni sauvegarde. Recharger la page les efface.
const PHOTOS = { cle: null, urls: {} };

/** Un seul téléphone : la grille est commune, on donne chaque case à celui qui l'a vue en premier. */
export function PanneauBingoLocal({ b, agir, fermer }) {
  const [ouverte, ouvrir] = useState(null), [vise, viser] = useState(false), [, maj] = useState(0);
  if (PHOTOS.cle !== b.cle) { Object.values(PHOTOS.urls).forEach((u) => URL.revokeObjectURL(u)); Object.assign(PHOTOS, { cle: b.cle, urls: {} }); }
  const photos = PHOTOS.urls, oublier = (i) => { if (photos[i]) { URL.revokeObjectURL(photos[i]); delete photos[i]; maj((n) => n + 1); } };
  const fermerCase = () => { if (!b.trouves[ouverte]) oublier(ouverte); ouvrir(null); };
  const donner = (qui) => { if (!qui) oublier(ouverte); agir('donner', { i: ouverte, qui }); ouvrir(null); };
  const permise = ouverte !== null && b.modePhotos !== 'non' && photoPossible() && !SANS_PHOTO.has(b.grille[ouverte]);
  const prete = photos[ouverte], manque = b.modePhotos === 'obligatoire' && permise && !prete && !b.trouves[ouverte];
  const album = b.trouves.map((par, i) => ({ par, i, photo: par && photos[i], chose: b.grille[i] })).filter((x) => x.photo);
  const grille = html`<${Grille} taille=${b.taille} cases=${b.grille} photo=${(i) => b.trouves[i] && photos[i]} classe=${(i) => (b.trouves[i] ? 'vu a' : '') + (ouverte === i ? ' ouverte' : '')}
    style=${(i) => (b.trouves[i] ? { backgroundColor: couleur(b, b.trouves[i]), boxShadow: photos[i] ? `inset 0 0 0 4px ${couleur(b, b.trouves[i])}` : undefined } : {})} toucher=${!b.fini && ouvrir} />`;
  return html`<div class="par-dessus bingo-fond" role="dialog" aria-label="Bingo de la fenêtre">
    <div class="fiche"><h2>Bingo de la fenêtre</h2><button class="croix" aria-label="Fermer" onClick=${fermer}>×</button></div>
    ${b.fini ? html`<section class="resultat bon"><h2>${b.gagnants.length ? `${liste(b.gagnants.map((p) => nom(b, p)))} ${b.gagnants.length > 1 ? 'gagnent' : 'gagne'} le bingo !` : 'Fin du bingo'}</h2></section><${Classement} b=${b} />${grille}
        <${Album} b=${b} photos=${album} adresse=${(u) => u} effacer=${(x) => oublier(x.i)} note="Elles n’existent que sur cette page. Fermez-la, et elles sont effacées." />`
      : html`<p class="note">Le premier qui voit une chose la crie. Touchez la case, puis son prénom.</p>${grille}
      ${ouverte !== null ? html`<${Feuille} titre=${b.grille[ouverte]} fermer=${fermerCase}>
          ${permise && html`<button class=${manque ? 'principal large' : 'simple large'} onClick=${() => (prete ? oublier(ouverte) : viser(true))}>${prete ? 'Effacer la photo' : 'Prendre une photo'}</button>`}
          ${!manque && html`<p class="sous-titre">Qui l’a vu en premier ?</p><div class="choix-joueur">${b.ordre.map((p) => html`<button key=${p} class=${b.trouves[ouverte] === p ? 'principal' : 'simple'} onClick=${() => donner(p)}>${nom(b, p)}</button>`)}</div>`}
          ${b.trouves[ouverte] && html`<button class="lien" onClick=${() => donner(null)}>Finalement, personne</button>`}<//>`
        : html`<div class="avancees">${b.ordre.map((p) => html`<span key=${p}><i class="jeton" style=${{ background: couleur(b, p) }}></i>${nom(b, p)} <b>${b.points[p] ?? 0}</b></span>`)}</div>`}
      <${Regle} />
      <div class="liens"><${Confirmer} classe="lien" question="Compter les points ?" onOui=${() => agir('terminer')}>On arrive : terminer<//></div>
      ${vise && html`<${AppareilPhoto} chose=${b.grille[ouverte]} onPhoto=${async (image) => { oublier(ouverte); photos[ouverte] = URL.createObjectURL(image); maj((n) => n + 1); return true; }} onFermer=${() => viser(false)} />`}`}
    <button class="simple large" onClick=${fermer}>Retourner jouer</button></div>`;
}

/** Bouton d'accès, ou réglages et lancement si rien n'est en cours. */
export function AccesBingo({ b, moi, ouvrir, demarrer, peut, nb, compact, local }) {
  const [r, regler] = useState(() => reglagesBingo()), changer = (c) => regler((avant) => reglagesBingo({ ...avant, ...c }));
  const aVoir = b?.aVerifier?.length;
  if (b && !(b.fini && !compact)) return html`<button class=${'acces-trajet' + (aVoir ? ' urgent' : '')} onClick=${ouvrir}><strong>Bingo de la fenêtre</strong><span>${b.fini ? 'Résultat' : aVoir ? 'Vérifie !' : local || b.dedans ? `${pluriel(b.points[moi] ?? 0, 'point')}` : 'Entrer'}</span></button>`;
  if (compact) return null;
  return html`<details class="lancer-trajet"><summary>Bingo de la fenêtre</summary><p>Chacun a une grille de choses à voir dehors ou dans le bus. Ça dure tout le trajet, pendant que vous jouez à tout le reste : chaque ligne complète est un bingo.</p><${Regle} />
    ${peut ? html`<div class="reglages"><${ReglagesBingo} r=${r} changer=${changer} local=${local} />
        <button class="principal large" disabled=${nb < MIN} onClick=${() => demarrer(r)}>${nb < MIN ? `Il faut être au moins ${MIN}` : b?.fini ? 'Nouveau bingo' : local ? 'Afficher la grille' : 'Distribuer les grilles'}</button></div>` : html`<p class="note">L’hôte peut le lancer.</p>`}
    ${b?.fini && html`<button class="simple large" onClick=${ouvrir}>Revoir le dernier résultat</button>`}</details>`;
}
