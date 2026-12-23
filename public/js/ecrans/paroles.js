// Les paroles du bus : le début du passage, la suite à écrire (ou à chanter), les jokers, puis la correction mot par mot.
import { html, Saisie, liste, nomDe, useEffect, useState } from '../ui.js';
import { useSon, Egaliseur } from './blind.js';
import { Classement, Ecran, gagnants, Suivant } from './commun.js';
import { JOKERS, JOKERS_DEEZER, POINTS_PAROLES, COUPE, mots } from '../jeux/paroles.js';

const cadre = (v, decalage, corps) => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `${v.manche}/${v.total}`} texte=${{ fin: 'Terminus', resultat: 'La suite', pret: 'Prêts ?', verif: 'On vérifie', devoile: 'Qui a écrit quoi' }[v.phase] ?? 'Et la suite ?'} etape=${v.phase + v.manche}>${corps}<//>`;

/** L'extrait Deezer de la chanson : on cherche « titre » (ou « artiste - titre ») une fois, puis on le garde. undefined : on cherche ; null : rien trouvé. */
const extraits = new Map();
function useExtrait(titre, actif) {
  const [id, poser] = useState(extraits.has(titre) ? extraits.get(titre) : undefined);
  useEffect(() => {
    if (!actif || !titre) return;
    if (extraits.has(titre)) { poser(extraits.get(titre)); return; }
    poser(undefined);
    let fini = false;
    fetch(`/api/titres?q=${encodeURIComponent(titre.replace(/\s[-–—]\s/g, ' '))}`).then((r) => (r.ok ? r.json() : [])).then((l) => { const x = l[0]?.id ?? null; extraits.set(titre, x); if (!fini) poser(x); }, () => { if (!fini) poser(null); });
    return () => { fini = true; };
  }, [titre, actif]);
  return actif ? id : null;
}

/** Le lecteur, sur tous les téléphones : il démarre tout seul chez l'hôte (ou partout si « son sur tous les téléphones »), et chacun peut l'écouter sur le sien. */
function Musique({ v, ici, hote }) {
  const id = useExtrait(v.titre, v.son && v.phase !== 'fin');
  const s = useSon({ source: id ? `/api/extrait?id=${id}` : null, joue: ici && !!id && v.phase === 'ecriture', garde: v.phase === 'resultat' });
  if (!v.son) return null;
  const texte = id === undefined ? 'On cherche l’extrait…' : id === null ? 'Pas d’extrait trouvé pour cette chanson.' : s.etat === 'erreur' ? 'L’extrait ne se charge pas. Vérifie le réseau.'
    : s.etat === 'joue' ? '' : ici ? '' : `Le son sort du téléphone de ${hote}.`;
  return html`<div class="musique-paroles"><${Egaliseur} actif=${s.etat === 'joue'} />
    ${id ? html`<button type="button" class="simple" onClick=${s.etat === 'muet' && ici ? s.activer : () => s.lancer()}>${s.etat === 'joue' ? '↺ Du début' : ici ? '▶ Écouter l’extrait' : '▶ Sur mon téléphone'}</button>` : ''}
    ${texte && html`<p class=${s.etat === 'erreur' ? 'erreur' : 'note'}>${texte}</p>`}</div>`;
}

/** Le début du passage, puis le trou (ou l'aide des jokers). */
const Passage = ({ v }) => html`<section class="passage-paroles"><p class="titre-chanson">${v.titre}</p>
  ${v.avant.map((l, i) => html`<p key=${i} class="vers">${l}</p>`)}
  ${v.phase === 'resultat' ? html`<p class="vers a-trouver juste">${v.vers}</p>` : html`<p class="vers a-trouver" aria-label=${v.aide ? `Aide : ${v.aide}` : `La suite, en ${v.nbMots} mots environ`}>${v.aide ?? '…'}</p>`}</section>`;

function Jokers({ v, agir, aussi }) {
  return html`<div class="jokers-paroles" role="group" aria-label="Jokers">${Object.entries(v.mode === 'deezer' ? JOKERS_DEEZER : JOKERS).map(([k, nom]) => html`<button key=${k} type="button" class="simple" disabled=${v.jokers[k] !== 'libre'} onClick=${() => { aussi?.(k); agir('joker', { sorte: k }); }}>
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

// ————— Avec une playlist Deezer : l'extrait se coupe à 20 s, on écrit la suite, puis on écoute la fin et on vérifie ensemble —————

/** Le son du mode playlist : 0 → 20 s pendant l'écriture, 20 → 30 s pendant la vérification (sur les téléphones « ici »). Les jokers jouent sur son propre téléphone. */
function useExtraitCoupe(v, ici) {
  const s = useSon({ source: v.piste ? `/api/extrait?id=${v.piste.id}` : null, joue: ici && (v.phase === 'ecriture' || v.phase === 'verif'), garde: v.phase === 'devoile', debut: v.phase === 'verif' ? COUPE : 0, fin: v.phase === 'ecriture' ? COUPE : null });
  const joker = (k) => (k === 'plus' ? s.lancer(COUPE - 5, COUPE + 5) : s.lancer(0, COUPE));
  return { ...s, joker };
}
const Chanson = ({ v, s }) => html`<div class="mot-secret"><p>Chanson ${v.manche} sur ${v.total}</p><strong class=${v.piste.titre.length > 22 ? 'long' : ''}>${v.piste.titre}</strong><p>${v.piste.artiste}</p>
  ${s && html`<${Egaliseur} actif=${s.etat === 'joue'} />`}</div>`;
const ERREUR = html`<p class="erreur">L’extrait ne se charge pas. Vérifie le réseau, ou passez à la suite.</p>`;

/** Les réponses à vérifier : sans prénom tant qu'on n'a pas fini, chacun coche celles qu'il trouve justes. */
const AVerifier = ({ v, jeu }) => html`<ul class="verif-paroles">${v.copies.map((x) => html`<li key=${x.cle}>
  <button type="button" class=${x.moi ? 'mienne' : ''} disabled=${x.moi || v.phase !== 'verif' || !v.ordre.includes(v.moi)} aria-pressed=${x.jeValide} onClick=${() => jeu('valider', { cle: x.cle })}>
    <span>${x.moi ? 'Toi' : x.joueur ? nomDe(v, x.joueur) : ''}</span><strong>${x.texte}</strong><small>${x.oui ? `${x.oui} ✓` : ''}</small>${v.phase === 'devoile' ? html`<b>${x.gain ? `+${x.gain}` : '0'}</b>` : html`<i aria-hidden="true">${x.jeValide ? '✓' : ''}</i>`}</button></li>`)}</ul>`;

function DeezerSalon({ v, jeu, decalage, boutonsFin, salon }) {
  const hote = salon.hote === salon.moi, joue = v.ordre.includes(v.moi), ici = hote || v.tous, s = useExtraitCoupe(v, ici);
  const activer = ici && !hote && s.etat === 'muet' && html`<button class="simple large" onClick=${s.activer}>Activer le son sur ce téléphone</button>`;
  return cadre(v, decalage, {
    pret: () => html`<${Chanson} v=${v} />${hote ? html`<p class="note">${v.tous ? 'Le son sortira de tous les téléphones.' : 'Le son sort de ton téléphone. Monte le volume.'} L’extrait se coupe à ${COUPE} secondes.</p>
      <button class="principal large" onClick=${() => { s.lancer(0, COUPE); jeu('ecouter'); }}>Lancer l’extrait</button>` : html`<p class="attente">${nomDe(v, salon.hote)} va lancer l’extrait.</p>${activer}`}
      ${v.manche > 1 && html`<${Classement} v=${v} points=${v.points} />`}`,
    ecriture: () => html`<${Chanson} v=${v} s=${s} />${s.etat === 'erreur' && ici && ERREUR}${activer}${!ici && html`<p class="note">Le son sort du téléphone de ${nomDe(v, salon.hote)}. L’hôte peut cocher « Son sur tous les téléphones » pour la prochaine partie.</p>`}
      <p class="attente">${s.etat === 'joue' && ici ? 'Écoute bien… ça va se couper.' : 'Écris ce qui est chanté juste après la coupure.'}</p>
      ${joue && html`<${Jokers} v=${v} agir=${jeu} aussi=${s.joker} />`}
      <p class="note">${v.maReponse ? `Ta réponse : « ${v.maReponse} ». Tu peux encore la changer.` : ''} ${v.ontRepondu.length} sur ${v.ordre.length} ${v.ontRepondu.length > 1 ? 'ont répondu' : 'a répondu'}.</p>
      <footer class="barre-bas">${joue && html`<${Saisie} key=${v.manche} auto label="La suite des paroles" max=${200} bouton="Valider" onEnvoi=${(texte) => { jeu('repondre', { texte }); }} />`}
        ${hote && html`<button class="simple large" onClick=${() => jeu('reveler')}>Écouter la suite</button>`}</footer>`,
    verif: () => html`<${Chanson} v=${v} s=${s} />${activer}<p class="note">Écoutez la fin de l’extrait, et coche les réponses qui sont justes. Personne ne voit qui les a écrites.</p>
      <button class="simple large" onClick=${() => s.lancer(COUPE, null)}>Réécouter la fin sur mon téléphone</button>
      ${v.copies.length ? html`<${AVerifier} v=${v} jeu=${jeu} />` : html`<p class="attente">Personne n’a répondu.</p>`}
      <footer class="barre-bas"><${Suivant} v=${v} onClick=${() => jeu('suivant', { manche: v.manche })}>C’est vérifié<//></footer>`,
    devoile: () => html`<${Chanson} v=${v} /><p class="note">La moitié des autres ou plus : ${POINTS_PAROLES.juste} points. Au moins un : ${POINTS_PAROLES.presque} point.</p><${AVerifier} v=${v} jeu=${jeu} /><${Classement} v=${v} points=${v.points} />`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

function DeezerLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), un = v.ordre[0], faire = (type, a) => agir(un, type, a), s = useExtraitCoupe(v, true);
  const trouves = v.ordre.filter((p) => v.trouves?.[p]);
  return cadre(v, 0, {
    pret: () => html`<${Chanson} v=${v} /><p class="note">Montez le volume. L’extrait se coupe à ${COUPE} secondes : chantez la suite !</p>
      <button class="principal large" onClick=${() => { s.lancer(0, COUPE); faire('ecouter'); }}>Lancer l’extrait</button>${v.manche > 1 && html`<${Classement} v=${v} points=${v.points} />`}`,
    ecriture: () => html`<${Chanson} v=${v} s=${s} />${s.etat === 'erreur' && ERREUR}<p class="attente">${s.etat === 'joue' ? 'Écoutez bien…' : 'Chantez la suite à voix haute !'}</p>
      <${Jokers} v=${v} agir=${faire} aussi=${s.joker} /><p class="note">Les jokers sont pour tout le groupe.</p>
      <footer class="barre-bas"><button class="principal large" onClick=${() => { s.lancer(COUPE, null); faire('reveler'); }}>Écouter la suite</button></footer>`,
    verif: () => html`<${Chanson} v=${v} s=${s} /><button class="simple large" onClick=${() => s.lancer(COUPE, null)}>Réécouter la fin</button>
      <section><h2>Qui avait la bonne suite ?</h2><p class="note">${POINTS_PAROLES.juste} points chacun. Touche encore pour annuler.</p>
      <div class="choix-joueur">${v.ordre.map((p) => html`<button key=${p} type="button" class="simple" aria-pressed=${!!v.trouves[p]} onClick=${() => faire('attribuer', { qui: p })}>${nomDe(v, p)}</button>`)}</div></section>
      ${trouves.length > 0 && html`<p class="attente">${liste(trouves.map((p) => nomDe(v, p)))} : +${POINTS_PAROLES.juste}</p>`}<${Classement} v=${v} points=${v.points} />
      <footer class="barre-bas"><${Suivant} v=${v} onClick=${() => faire('suivant', { manche: v.manche })}>${v.manche < v.total ? 'Chanson suivante' : 'Voir le classement'}<//></footer>`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

export function ParolesSalon(props) {
  return props.v.mode === 'deezer' ? html`<${DeezerSalon} ...${props} />` : html`<${TextesSalon} ...${props} />`;
}

function TextesSalon({ v, jeu, decalage, boutonsFin, salon }) {
  const hote = salon.hote === salon.moi, joue = v.ordre.includes(v.moi);
  return cadre(v, decalage, {
    ecriture: () => html`<${Musique} v=${v} ici=${hote || v.tous} hote=${nomDe(v, salon.hote)} /><${Passage} v=${v} />${joue && html`<${Jokers} v=${v} agir=${jeu} />`}
      <p class="attente">${v.maReponse ? `Ta réponse : « ${v.maReponse} ». Tu peux encore la changer.` : 'Écris le vers qui suit.'} ${v.ontRepondu.length} sur ${v.ordre.length} ${v.ontRepondu.length > 1 ? 'ont répondu' : 'a répondu'}.</p>
      <footer class="barre-bas">${joue && html`<${Saisie} key=${v.manche} auto label="La suite des paroles" max=${200} bouton="Valider" onEnvoi=${(texte) => { jeu('repondre', { texte }); }} />`}
        ${hote && html`<button class="simple large" onClick=${() => jeu('reveler')}>Révéler la suite</button>`}</footer>`,
    resultat: () => html`<${Passage} v=${v} /><p class="note">Tous les mots : ${POINTS_PAROLES.juste} points. La moitié : ${POINTS_PAROLES.presque} point.</p>
      <ul class="notes-paroles">${v.ordre.map((p) => html`<${Note} key=${p} v=${v} p=${p} />`)}</ul><${Classement} v=${v} points=${v.points} />
      <footer class="barre-bas"><${Suivant} v=${v} onClick=${() => jeu('suivant', { manche: v.manche })}>${v.manche < v.total ? 'Chanson suivante' : 'Voir le classement'}<//></footer>`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

export function ParolesLocal(props) {
  return props.vueDe(null).mode === 'deezer' ? html`<${DeezerLocal} ...${props} />` : html`<${TextesLocal} ...${props} />`;
}

function TextesLocal({ vueDe, agir, boutonsFin }) {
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
