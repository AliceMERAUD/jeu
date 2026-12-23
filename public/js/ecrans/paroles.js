// Les paroles du bus : le début du passage, la suite à écrire (ou à chanter), les jokers, puis la correction mot par mot.
import { html, Saisie, liste, nomDe, useEffect, useState } from '../ui.js';
import { useSon, Egaliseur } from './blind.js';
import { Classement, Ecran, gagnants, Suivant } from './commun.js';
import { JOKERS, POINTS_PAROLES, mots } from '../jeux/paroles.js';

const cadre = (v, decalage, corps) => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `${v.manche}/${v.total}`} texte=${v.phase === 'fin' ? 'Terminus' : v.phase === 'resultat' ? 'La suite' : 'Et la suite ?'} etape=${v.phase + v.manche}>${corps}<//>`;

/** L'extrait Deezer de la chanson : on cherche « titre » (ou « artiste - titre ») une fois, puis on le garde. */
const extraits = new Map();
function useExtrait(titre, actif) {
  const [id, poser] = useState(extraits.get(titre) ?? null);
  useEffect(() => {
    if (!actif || !titre) return;
    if (extraits.has(titre)) { poser(extraits.get(titre)); return; }
    let fini = false;
    fetch(`/api/titres?q=${encodeURIComponent(titre.replace(/\s[-–—]\s/g, ' '))}`).then((r) => (r.ok ? r.json() : [])).then((l) => { const x = l[0]?.id ?? null; extraits.set(titre, x); if (!fini) poser(x); }, () => {});
    return () => { fini = true; };
  }, [titre, actif]);
  return actif ? id : null;
}

/** Le lecteur : la musique démarre avec la manche ; le premier toucher autorise le son sur le téléphone. */
function Musique({ v, ici }) {
  const id = useExtrait(v.titre, v.son && ici && v.phase !== 'fin');
  const s = useSon({ source: id ? `/api/extrait?id=${id}` : null, joue: !!id && v.phase === 'ecriture', garde: v.phase === 'resultat' });
  if (!v.son || !ici || !id) return null;
  return html`<div class="musique-paroles"><${Egaliseur} actif=${s.etat === 'joue'} />
    ${s.etat === 'erreur' ? html`<p class="erreur">L’extrait ne se charge pas. Jouez sans musique.</p>` : html`<button type="button" class="simple" onClick=${s.etat === 'muet' ? s.activer : s.lancer}>${s.etat === 'muet' ? '▶ Écouter l’extrait' : s.etat === 'joue' ? '↺ Réécouter du début' : '▶ Réécouter'}</button>`}</div>`;
}

/** Le début du passage, puis le trou (ou l'aide des jokers). */
const Passage = ({ v }) => html`<section class="passage-paroles"><p class="titre-chanson">${v.titre}</p>
  ${v.avant.map((l, i) => html`<p key=${i} class="vers">${l}</p>`)}
  ${v.phase === 'resultat' ? html`<p class="vers a-trouver juste">${v.vers}</p>` : html`<p class="vers a-trouver" aria-label=${v.aide ? `Aide : ${v.aide}` : `La suite, en ${v.nbMots} mots environ`}>${v.aide ?? '…'}</p>`}</section>`;

function Jokers({ v, agir }) {
  return html`<div class="jokers-paroles" role="group" aria-label="Jokers">${Object.entries(JOKERS).map(([k, nom]) => html`<button key=${k} type="button" class="simple" disabled=${v.jokers[k] !== 'libre'} onClick=${() => agir('joker', { sorte: k })}>
    <small>${v.jokers[k] === 'libre' ? 'Joker' : v.jokers[k] === 'ici' ? 'Utilisé ici' : 'Déjà pris'}</small>${nom}</button>`)}</div>`;
}

/** La réponse de quelqu'un, mot par mot : vert si juste. */
const Note = ({ v, p }) => {
  const n = v.notes[p];
  return html`<li key=${p}><strong>${p === v.moi ? 'Toi' : nomDe(v, p)}</strong><span>${n?.texte || html`<em>pas de réponse</em>`}</span><b>${n?.points ? `+${n.points}` : '0'}</b>
    <span class="mots-justes">${mots(v.vers).map((m, i) => html`<i key=${i} class=${n?.bons[i] ? 'bon' : ''}>${m}</i>`)}</span></li>`;
};

function Final({ v, children }) {
  const g = gagnants(v, v.points);
  return html`<section class="resultat bon"><h2>${g.length ? `${liste(g)} ${g.length > 1 ? 'gagnent' : 'gagne'} !` : 'Fin du tour de chant'}</h2>${children}<${Classement} v=${v} points=${v.points} />
    <ul class="souvenirs">${v.historique.map((h, i) => html`<li key=${i}><strong>${h.titre}</strong> ${h.vers}</li>`)}</ul></section>`;
}

export function ParolesSalon({ v, jeu, decalage, boutonsFin, salon }) {
  const hote = salon.hote === salon.moi, joue = v.ordre.includes(v.moi);
  return cadre(v, decalage, {
    ecriture: () => html`<${Musique} v=${v} ici=${hote || v.tous} /><${Passage} v=${v} />${joue && html`<${Jokers} v=${v} agir=${jeu} />`}
      <p class="attente">${v.maReponse ? `Ta réponse : « ${v.maReponse} ». Tu peux encore la changer.` : 'Écris le vers qui suit.'} ${v.ontRepondu.length} sur ${v.ordre.length} ${v.ontRepondu.length > 1 ? 'ont répondu' : 'a répondu'}.</p>
      <footer class="barre-bas">${joue && html`<${Saisie} key=${v.manche} auto label="La suite des paroles" max=${200} bouton="Valider" onEnvoi=${(texte) => { jeu('repondre', { texte }); }} />`}
        ${hote && html`<button class="simple large" onClick=${() => jeu('reveler')}>Révéler la suite</button>`}</footer>`,
    resultat: () => html`<${Passage} v=${v} /><p class="note">Tous les mots : ${POINTS_PAROLES.juste} points. La moitié : ${POINTS_PAROLES.presque} point.</p>
      <ul class="notes-paroles">${v.ordre.map((p) => html`<${Note} key=${p} v=${v} p=${p} />`)}</ul><${Classement} v=${v} points=${v.points} />
      <footer class="barre-bas"><${Suivant} v=${v} onClick=${() => jeu('suivant', { manche: v.manche })}>${v.manche < v.total ? 'Chanson suivante' : 'Voir le classement'}<//></footer>`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

export function ParolesLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), un = v.ordre[0], faire = (type, a) => agir(un, type, a);
  const trouves = v.ordre.filter((p) => v.trouves?.[p]);
  return cadre(v, 0, {
    ecriture: () => html`<${Musique} v=${v} ici /><${Passage} v=${v} /><${Jokers} v=${v} agir=${faire} /><p class="note">Chantez la suite à voix haute ! Les jokers sont pour tout le groupe.</p>
      <footer class="barre-bas"><button class="principal large" onClick=${() => faire('reveler')}>Voir la suite</button></footer>`,
    resultat: () => html`<${Passage} v=${v} /><section><h2>Qui avait tous les mots ?</h2><p class="note">${POINTS_PAROLES.juste} points chacun. Touche encore pour annuler.</p>
      <div class="choix-joueur">${v.ordre.map((p) => html`<button key=${p} type="button" class="simple" aria-pressed=${!!v.trouves[p]} onClick=${() => faire('attribuer', { qui: p })}>${nomDe(v, p)}</button>`)}</div></section>
      ${trouves.length > 0 && html`<p class="attente">${liste(trouves.map((p) => nomDe(v, p)))} : +${POINTS_PAROLES.juste}</p>`}<${Classement} v=${v} points=${v.points} />
      <footer class="barre-bas"><${Suivant} v=${v} onClick=${() => faire('suivant', { manche: v.manche })}>${v.manche < v.total ? 'Chanson suivante' : 'Voir le classement'}<//></footer>`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}
