// Bingo de la fenêtre
import { html, Confirmer, liste, nomDe, useEffect, useRef, useState } from '../ui.js';
import { liaison } from '../liaison.js';
import { SANS_PHOTO } from '../jeux/contenus.js';
import { ChoixJoueur, Classement, Ecran, gagnants } from './commun.js';
import { AppareilPhoto, photoPossible } from './photo.js';

const couleur = (v, p) => `hsl(${Math.round((v.ordre.indexOf(p) * 360) / Math.max(v.ordre.length, 1) + 215) % 360} 70% 36%)`;
const cadre = (v, corps) => html`<${Ecran} v=${v} texte=${v.phase === 'fin' ? 'Terminus' : v.phase === 'bingo' ? 'Bingo !' : 'Ouvre l’œil'} etape=${v.phase}>${corps}<//>`;

/** photo(i) renvoie l'adresse d'une photo à mettre en fond de case, ou rien. */
const Grille = ({ v, cases, classe, style, toucher, photo }) => html`<div class="bingo" style=${{ '--t': v.taille }}>
  ${cases.map((c, i) => {
    const url = photo?.(i);
    return html`<button key=${i} type="button" disabled=${!toucher} class=${classe(i) + (url ? ' photo' : '') + (c.length > 30 ? ' long' : '')} aria-pressed=${classe(i).includes('vu')}
      style=${{ ...style?.(i), ...(url && { backgroundImage: `linear-gradient(#10261A66, #10261ACC), url("${url}")` }) }} onClick=${() => toucher(i)}>${c}</button>`;
  })}</div>`;

/** Album : toutes les photos, chacune supprimable par n'importe qui du groupe. */
const Album = ({ v, photos, adresse, effacer, note }) => photos.length > 0 && html`<section class="album"><h3>Les photos du trajet</h3>
  <p class="note">${note}</p>
  <ul>${photos.map((x) => html`<li key=${x.photo}><img src=${adresse(x.photo)} alt=${x.chose} loading="lazy" /><p>${x.chose}<span>${nomDe(v, x.par)}</span></p>
    <${Confirmer} classe="lien" question="Supprimer pour tous ?" onOui=${() => effacer(x)}>Supprimer<//></li>`)}</ul></section>`;

/** Ce qu'on peut faire d'une case : la cocher, avec ou sans photo, ou la décocher. */
const Feuille = ({ titre, fermer, children }) => html`<section class="panneau"><div class="fiche"><p><strong>${titre}</strong></p><button class="croix" aria-label="Fermer" onClick=${fermer}>×</button></div>${children}</section>`;

async function envoyerPhoto(salon, i, image) {
  try {
    const r = await fetch(`/api/photo?salon=${salon.code}&i=${i}`, { method: 'POST', body: image, headers: { 'X-Jeton': liaison.session()?.jeton ?? '' } });
    return r.ok || (await r.json()).erreur;
  } catch { return 'Pas de réseau pour l’instant. Garde la photo ouverte et réessaie.'; }
}

export function BingoSalon({ v, jeu, boutonsFin, salon }) {
  const [ouverte, ouvrir] = useState(null), [vise, viser] = useState(null), [grande, agrandir] = useState(null);
  const adresse = (id) => `/api/photo?salon=${salon.code}&id=${id}`;
  const photo = (photos) => (i) => photos[i] && adresse(photos[i]);
  const effacer = (x) => { agrandir(null); jeu('effacer', { par: x.par, i: x.i }); };
  const cocher = (i) => { jeu('cocher', { i }); ouvrir(null); };
  const toucher = (i) => (v.modePhotos === 'non' && !v.coches.includes(i) ? cocher(i) : ouvrir(i));
  useEffect(() => { if (v.phase !== 'jeu') { ouvrir(null); viser(null); } }, [v.phase]);

  const inconnus = ouverte !== null && SANS_PHOTO.has(v.grille?.[ouverte]);
  const feuille = ouverte !== null && v.grille && html`<${Feuille} titre=${v.grille[ouverte]} fermer=${() => ouvrir(null)}>
    ${v.coches.includes(ouverte) ? html`<button class="simple large" onClick=${() => cocher(ouverte)}>Décocher${v.photos[ouverte] ? ' et effacer la photo' : ''}</button>` : html`
      ${inconnus && html`<p class="note">Pas de photo ici : on ne photographie pas des inconnus.</p>`}
      ${!inconnus && photoPossible() && html`<button class="principal large" onClick=${() => viser(ouverte)}>Prendre une photo</button>`}
      ${(inconnus || v.modePhotos === 'libre') && html`<button class=${inconnus ? 'principal large' : 'simple large'} onClick=${() => cocher(ouverte)}>${inconnus ? 'Je l’ai vu' : 'Cocher sans photo'}</button>`}
      ${!inconnus && !photoPossible() && html`<p class="note">L’appareil photo n’est pas disponible ici. Il faut ouvrir le site en https, avec un navigateur récent.</p>`}`}<//>`;

  return cadre(v, {
    jeu: () => html`<p class="note">${v.plein ? 'Remplis toute la grille pour gagner.' : 'Une ligne, une colonne ou une diagonale pour gagner.'}</p>
      ${v.grille && html`<${Grille} v=${v} cases=${v.grille} photo=${photo(v.photos)} classe=${(i) => (v.coches.includes(i) ? 'vu' : '') + (ouverte === i ? ' ouverte' : '')} toucher=${toucher} />`}
      ${feuille}
      <section><h2>Le groupe</h2><div class="avancees">${v.avancees.map((a) => html`<span key=${a.joueur}>${nomDe(v, a.joueur)} <b>${a.cases}</b></span>`)}</div>
        <ul class="vues" aria-live="polite">${[...v.journal].reverse().slice(0, 5).map((e) => html`<li key=${e.par + e.i}>${e.photo && html`<button aria-label=${`Voir la photo : ${e.chose}`} onClick=${() => agrandir(e)}><img src=${adresse(e.photo)} alt="" /></button>`}<p><strong>${nomDe(v, e.par)}</strong> ${e.chose}</p></li>`)}</ul></section>
      ${vise !== null && v.grille && html`<${AppareilPhoto} chose=${v.grille[vise]} onPhoto=${(image) => envoyerPhoto(salon, vise, image)} onFermer=${() => { viser(null); ouvrir(null); }} />`}
      ${grande && html`<div class="appareil" role="dialog" aria-label="Photo"><p class="legende-photo">${grande.chose}</p><div class="viseur"><img src=${adresse(grande.photo)} alt=${grande.chose} /></div>
        <${Confirmer} classe="simple large" question="Supprimer pour tout le monde ?" onOui=${() => effacer(grande)}>Supprimer cette photo<//><button class="principal large" onClick=${() => agrandir(null)}>Fermer</button></div>`}`,
    bingo: () => html`<p class="attente">${v.vedette.joueur === v.moi ? 'Bingo ! Les autres vérifient ta grille.' : `${nomDe(v, v.vedette.joueur)} crie bingo !`}</p>
      <${Grille} v=${v} cases=${v.vedette.grille} photo=${photo(v.vedette.photos)} classe=${(i) => (v.vedette.ligne.includes(i) ? 'vu gagne' : v.vedette.coches.includes(i) ? 'vu' : '')} />
      ${v.vedette.joueur !== v.moi && html`<footer class="barre-bas"><button class="principal large" onClick=${() => jeu('valider')}>C’est bon, tout était vrai</button>
        <${Confirmer} classe="simple large" question="Décocher sa dernière case ?" onOui=${() => jeu('contester')}>Contester<//></footer>`}`,
    fin: () => html`<section class="resultat bon"><h2>${v.gagnant ? `${nomDe(v, v.gagnant)} gagne !` : 'Fin du trajet'}</h2>
      ${v.vedette && html`<${Grille} v=${v} cases=${v.vedette.grille} photo=${photo(v.vedette.photos)} classe=${(i) => (v.vedette.ligne.includes(i) ? 'vu gagne' : v.vedette.coches.includes(i) ? 'vu' : '')} />`}
      ${boutonsFin}<${Album} v=${v} photos=${v.album} adresse=${adresse} effacer=${effacer} note="Elles s’effacent pour tout le monde quand l’hôte quitte cette page, ou au bout de 10 minutes." /></section>`,
  }[v.phase]());
}

export function BingoLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), un = v.ordre[0], [ouverte, ouvrir] = useState(null), [vise, viser] = useState(false), g = gagnants(v, v.points);
  // Les photos restent dans la mémoire de cette page : ni serveur, ni sauvegarde. Fermer ou recharger la page les efface.
  const photos = useRef({}), [, maj] = useState(0);
  const oublier = (i) => { if (photos.current[i]) { URL.revokeObjectURL(photos.current[i]); delete photos.current[i]; maj((n) => n + 1); } };
  useEffect(() => () => { Object.values(photos.current).forEach((u) => URL.revokeObjectURL(u)); photos.current = {}; }, [v.cle]);

  const grille = html`<${Grille} v=${v} cases=${v.grille} photo=${(i) => v.trouves[i] && photos.current[i]} classe=${(i) => (v.trouves[i] ? 'vu a' : '') + (ouverte === i ? ' ouverte' : '')}
    style=${(i) => (v.trouves[i] ? { backgroundColor: couleur(v, v.trouves[i]), boxShadow: photos.current[i] ? `inset 0 0 0 4px ${couleur(v, v.trouves[i])}` : undefined } : {})} toucher=${v.phase === 'jeu' && ouvrir} />`;
  const fermer = () => { if (!v.trouves[ouverte]) oublier(ouverte); ouvrir(null); };
  const donner = (qui) => { if (!qui) oublier(ouverte); agir(un, 'donner', { i: ouverte, qui }); ouvrir(null); };
  const permise = v.modePhotos !== 'non' && photoPossible() && !SANS_PHOTO.has(v.grille[ouverte]);
  const prete = photos.current[ouverte], manque = v.modePhotos === 'obligatoire' && permise && !prete && !v.trouves[ouverte];
  const album = v.trouves.map((par, i) => ({ par, i, photo: par && photos.current[i], chose: v.grille[i] })).filter((x) => x.photo);

  return cadre(v, {
    jeu: () => html`<p class="note">Le premier qui voit une chose la crie. Touchez la case, puis son prénom.</p>${grille}
      ${ouverte !== null ? html`<${Feuille} titre=${v.grille[ouverte]} fermer=${fermer}>
          ${permise && html`<button class=${manque ? 'principal large' : 'simple large'} onClick=${() => (prete ? oublier(ouverte) : viser(true))}>${prete ? 'Effacer la photo' : 'Prendre une photo'}</button>`}
          ${!manque && html`<p class="sous-titre">Qui l’a vu en premier ?</p><${ChoixJoueur} v=${v} choisi=${v.trouves[ouverte]} onChoix=${donner} />`}
          ${v.trouves[ouverte] && html`<button class="lien" onClick=${() => donner(null)}>Finalement, personne</button>`}<//>`
        : html`<div class="avancees">${v.ordre.map((p) => html`<span key=${p}><i class="jeton" style=${{ background: couleur(v, p) }}></i>${nomDe(v, p)} <b>${v.points[p] ?? 0}</b></span>`)}</div>
          <${Confirmer} classe="simple large" question="Compter les points ?" onOui=${() => agir(un, 'finir')}>On arrive : finir la partie<//>`}
      ${vise && html`<${AppareilPhoto} chose=${v.grille[ouverte]} onPhoto=${async (image) => { oublier(ouverte); photos.current[ouverte] = URL.createObjectURL(image); maj((n) => n + 1); return true; }} onFermer=${() => viser(false)} />`}`,
    fin: () => html`<section class="resultat bon"><h2>${g.length ? `${liste(g)} ${g.length > 1 ? 'gagnent' : 'gagne'} !` : 'Fin du trajet'}</h2><${Classement} v=${v} points=${v.points} />${boutonsFin}${grille}
      <${Album} v=${v} photos=${album} adresse=${(u) => u} effacer=${(x) => oublier(x.i)} note="Elles n’existent que sur cette page. Quittez-la ou fermez-la, et elles sont effacées." /></section>`,
  }[v.phase]());
}
