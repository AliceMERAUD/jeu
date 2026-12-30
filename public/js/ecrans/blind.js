// Blind test : lecture des extraits, réponses et points.
import { html, Saisie, liste, nomDe, useEffect, useRef, useState } from '../ui.js';
import { Classement, ChoixJoueur, Ecran, gagnants, Suivant } from './commun.js';

// Un seul lecteur pour toute la partie : les téléphones n'autorisent le son qu'après un toucher, une fois par lecteur.
const son = new Audio();
son.preload = 'auto';
let autorise = false, charge = null;
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';

/** Joue l'extrait quand il faut, de debut à fin (en secondes ; fin = null : jusqu'au bout). Renvoie l'état du son et de quoi le lancer depuis un toucher. */
export function useSon({ source, joue, garde, debut = 0, fin = null }) {
  const [etat, dire] = useState(autorise ? 'pret' : 'muet'); // muet | pret | joue | erreur
  const borne = useRef(fin); borne.current = fin;
  useEffect(() => {
    const f = { playing: () => dire('joue'), ended: () => dire('pret'), error: () => { if (!son.src.startsWith('data:')) dire('erreur'); },
      timeupdate: () => { if (borne.current !== null && son.currentTime >= borne.current) { son.pause(); dire('pret'); } } };
    for (const [e, g] of Object.entries(f)) son.addEventListener(e, g);
    return () => { for (const [e, g] of Object.entries(f)) son.removeEventListener(e, g); son.pause(); };
  }, []);
  const lancer = (depart = debut, jusque = fin) => {
    if (!source) return;
    if (charge !== source) { son.src = source; charge = source; }
    borne.current = jusque;
    const caler = () => { try { son.currentTime = depart; } catch { /* pas encore prêt */ } };
    if (son.readyState >= 1) caler(); else if (depart) son.addEventListener('loadedmetadata', caler, { once: true }); // iPhone : on ne se place qu'une fois le fichier connu
    son.play().then(() => { autorise = true; }, (e) => { if (e.name === 'NotAllowedError') dire('muet'); else if (e.name !== 'AbortError') dire('erreur'); });
  };
  const activer = () => { son.src = SILENCE; charge = null; son.play().then(() => { autorise = true; dire('pret'); if (joue) lancer(); }, () => {}); };
  useEffect(() => { if (joue && autorise && son.paused) lancer(); else if (!joue && !garde) son.pause(); }, [joue, garde, source, debut, fin]);
  return { etat, lancer, activer };
}

export const Egaliseur = ({ actif }) => html`<div class=${'egaliseur' + (actif ? ' actif' : '')} aria-hidden="true">${[3, 6, 4, 8, 5, 7, 3, 6, 4].map((h, i) => html`<i style=${{ height: `${h * 10}%`, animationDelay: `${i * -0.13}s` }}></i>`)}</div>`;
const cadre = (v, decalage, corps) => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `${v.numero}/${v.total}`} texte=${v.phase === 'fin' ? 'Terminus' : 'Blind test'} etape=${v.phase + v.numero}>${corps}<//>`;
const Reponse = ({ v }) => html`<div class="mot-secret"><p>C’était</p><strong>${v.reponse.titre}</strong><p>${v.reponse.artiste}</p></div>`;
const ERREUR = html`<p class="erreur">L’extrait ne se charge pas. Vérifie le réseau, ou passez au suivant.</p>`;
const quoi = { deux: 'le titre et l’artiste', titre: 'le titre', artiste: 'l’artiste' };

function Final({ v, children }) {
  const g = gagnants(v, v.points);
  return html`<section class="resultat bon"><h2>${g.length ? `${liste(g)} ${g.length > 1 ? 'gagnent' : 'gagne'} !` : 'Fin de la playlist'}</h2>${children}<${Classement} v=${v} points=${v.points} />
    <ul class="souvenirs">${v.historique.map((h) => html`<li><strong>${h.titre}</strong> ${h.artiste}</li>`)}</ul></section>`;
}

export function BlindSalon({ v, jeu, decalage, boutonsFin, salon }) {
  const hote = salon.hote === salon.moi, sonIci = hote || v.tous;
  const s = useSon({ source: sonIci && v.phase !== 'fin' ? `/api/extrait?salon=${salon.code}&n=${v.numero}&p=${v.cle}` : null, joue: sonIci && v.phase === 'ecoute', garde: v.phase === 'resultat' });
  const trouve = (p) => ['titre', 'artiste'].filter((c) => v.trouves[p]?.[c]);
  const mien = trouve(v.moi), fini = mien.length === (v.quoi === 'deux' ? 2 : 1);
  const suivis = html`<ul class="suivis">${v.ordre.filter((p) => trouve(p).length).map((p) => html`<li key=${p}><strong>${nomDe(v, p)}</strong> a trouvé ${trouve(p).map((c) => quoi[c]).join(' et ')}</li>`)}</ul>`;
  const activer = sonIci && !hote && s.etat === 'muet' && html`<button class="simple large" onClick=${s.activer}>Activer le son sur ce téléphone</button>`;
  return cadre(v, decalage, {
    pret: () => html`<${Egaliseur} />
      ${hote ? html`<p class="attente">Prêts pour le morceau ${v.numero} ?</p><p class="note">${v.tous ? 'Le son sortira de tous les téléphones.' : 'Le son sort de ton téléphone. Monte le volume.'}</p>
        <button class="principal large" onClick=${() => { s.lancer(); jeu('ecouter'); }}>Lancer l’extrait</button>` : html`<p class="attente">${nomDe(v, salon.hote)} va lancer le morceau ${v.numero}.</p>${activer}`}
      ${v.numero > 1 && html`<${Classement} v=${v} points=${v.points} />`}`,
    ecoute: () => html`<${Egaliseur} actif />${s.etat === 'erreur' && ERREUR}${activer}
      <p class="attente">${fini ? 'Tout trouvé ! On attend les autres.' : mien.length ? `Bien joué. Et ${quoi[mien[0] === 'titre' ? 'artiste' : 'titre']} ?` : `Trouve ${quoi[v.quoi]}.`}</p>${suivis}
      <footer class="barre-bas">${!fini && html`<${Saisie} key=${v.numero} auto label="Titre ou artiste" max=${120} bouton="Répondre" onEnvoi=${(texte) => { jeu('repondre', { texte }); }} />`}
        ${hote && html`<button class="simple large" onClick=${() => jeu('reveler')}>Révéler la réponse</button>`}</footer>`,
    resultat: () => html`<${Reponse} v=${v} />${suivis}<${Classement} v=${v} points=${v.points} />
      <footer class="barre-bas"><${Suivant} v=${v} onClick=${() => jeu('suivant', { numero: v.numero })}>${v.numero < v.total ? 'Morceau suivant' : 'Voir le classement'}<//></footer>`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

export function BlindLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), un = v.ordre[0];
  const s = useSon({ source: v.piste ? `/api/extrait?id=${v.piste}` : null, joue: v.phase === 'ecoute', garde: v.phase === 'resultat' });
  const quiA = (c) => v.ordre.filter((p) => v.trouves[p]?.[c]); // plusieurs personnes peuvent avoir trouvé
  return cadre(v, 0, {
    pret: () => html`<${Egaliseur} /><p class="attente">Prêts pour le morceau ${v.numero} ?</p><p class="note">Montez le volume. Le premier qui trouve ${quoi[v.quoi]} le crie.</p>
      <button class="principal large" onClick=${() => { s.lancer(); agir(un, 'ecouter'); }}>Lancer l’extrait</button>${v.numero > 1 && html`<${Classement} v=${v} points=${v.points} />`}`,
    ecoute: () => html`<${Egaliseur} actif=${s.etat === 'joue'} />${s.etat === 'erreur' && ERREUR}<p class="attente">Trouvez ${quoi[v.quoi]} !</p>
      <footer class="barre-bas"><button class="principal large" onClick=${() => agir(un, 'reveler')}>Révéler la réponse</button><button class="simple large" onClick=${() => s.lancer()}>Réécouter du début</button></footer>`,
    resultat: () => html`<${Reponse} v=${v} />
      ${['titre', 'artiste'].filter((c) => v.quoi === 'deux' || v.quoi === c).map((c) => html`<section key=${c}><h2>Qui a trouvé ${quoi[c]} ?</h2><p class="note">Touche tous ceux qui ont trouvé.</p><${ChoixJoueur} v=${v} choisi=${quiA(c)} onChoix=${(qui) => agir(un, 'attribuer', { cle: c, qui })} /></section>`)}
      <footer class="barre-bas"><${Suivant} v=${v} onClick=${() => agir(un, 'suivant', { numero: v.numero })}>${v.numero < v.total ? 'Morceau suivant' : 'Voir le classement'}<//></footer>`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}
