// Sens interdit à deux : la grille de 25 mots, chacun avec ses couleurs.
import { html, Bandeau, Relais, Saisie, nomDe, pluriel, useHaut } from '../ui.js';

const initiale = (nom) => (nom ?? '?').trim().charAt(0).toUpperCase();

/** La grille. toucher(i) : seulement quand c'est à moi de deviner. */
function Grille({ v, toucher }) {
  const fini = v.phase === 'fin', k = v.duo.indexOf(v.donneur);
  return html`<div class="grille-duo" role="grid" aria-label="Les 25 mots">${v.mots.map((m, i) => {
    const trouve = v.trouves.includes(i), mienne = v.cle?.[i], couleurs = fini && v.autre ? [v.autre[0][i], v.autre[1][i]] : [mienne];
    const vert = !trouve && couleurs.includes('v'), interdit = couleurs.includes('x'), neutres = [0, 1].filter((c) => v.neutres[c].includes(i));
    const ferme = !trouve && v.neutres[k]?.includes(i), possible = toucher && !trouve && !ferme && !fini;
    const dit = [m, trouve && 'trouvé', vert && (fini ? 'vert' : 'vert pour toi'), interdit && (fini ? 'sens interdit' : 'sens interdit pour toi'), ...neutres.map((c) => `neutre pour ${nomDe(v, v.duo[c])}`)].filter(Boolean).join(', ');
    return html`<button key=${i} type="button" aria-label=${dit} disabled=${!possible} class=${[trouve && 'trouve', vert && 'vert', interdit && 'interdit', ferme && 'ferme', possible && 'possible'].filter(Boolean).join(' ')} onClick=${() => possible && toucher(i)}>
      <span>${m}</span>${neutres.map((c) => html`<i key=${c} class=${'pastille c' + c} aria-hidden="true">${initiale(nomDe(v, v.duo[c]))}</i>`)}</button>`;
  })}</div>
  <p class="legende-duo"><span class="vert">${fini ? 'Verts' : 'Tes verts'}</span><span class="interdit">${fini ? 'Sens interdits' : 'Tes sens interdits'}</span>${v.duo.map((p, c) => html`<span key=${p} class="neutre"><i class=${'pastille c' + c}>${initiale(nomDe(v, p))}</i>neutre pour ${p === v.moi ? 'toi' : nomDe(v, p)}</span>`)}</p>`;
}

const Compteur = ({ v }) => html`<div class="compteur-duo"><p><strong>${v.trouves.length}</strong> sur ${v.verts} mots verts</p><p><strong>${Math.max(0, v.tours - v.tour + (v.phase === 'fin' ? 0 : 1))}</strong> ${v.tours - v.tour + 1 > 1 ? 'tours restants' : 'tour restant'}</p></div>`;

/** Ce que vient de donner le dernier mot touché. */
function Dernier({ v }) {
  const h = v.historique.at(-1), i = h?.choix.at(-1);
  if (i === undefined || v.phase === 'fin') return null;
  const vert = v.trouves.includes(i);
  return html`<p class=${'dernier-duo ' + (vert ? 'oui' : 'non')} role="status">« ${v.mots[i]} » : ${vert ? 'vert !' : `neutre pour ${nomDe(v, h.donneur)}, tour suivant.`}</p>`;
}

const Indice = ({ v }) => v.indice && html`<div class="indice-duo"><small>Indice de ${nomDe(v, v.donneur)}</small><strong>${v.indice.mot ? `${v.indice.mot} ${v.indice.n}` : 'dit à voix haute'}</strong><small>${pluriel(v.essais, 'mot touché')}</small></div>`;

function Fin({ v, children }) {
  const i = v.issue ?? {}, reste = v.verts - v.trouves.length;
  const titre = { gagne: `Gagné ! Les ${v.verts} mots verts en ${pluriel(v.tour, 'tour')}`, interdit: `Sens interdit ! « ${i.mot} » était interdit`, temps: `Le bus est arrivé : il restait ${pluriel(reste, 'mot vert')}`, parti: 'Partie arrêtée : quelqu’un est parti' }[i.type] ?? 'Partie terminée';
  return html`<section class=${'resultat ' + (i.type === 'gagne' ? 'eq0' : 'nul')}><h2>${titre}</h2>${i.type === 'gagne' && html`<p>Bravo à vous deux.</p>`}${children}</section>`;
}

function Entete({ v, decalage }) {
  useHaut(`${v.tour}${v.phase}`);
  const texte = v.phase === 'fin' ? 'Terminus' : v.phase === 'indice' ? 'Indice' : 'Devine';
  return html`<${Bandeau} ligne=${v.phase === 'fin' ? null : `${v.tour}/${v.tours}`} texte=${texte} decalage=${decalage} />`;
}

/** Chacun son téléphone. jeu(type, données) envoie une action. */
export function DuoSalon({ v, jeu, decalage, boutonsFin }) {
  const donne = v.moi === v.donneur, devine = v.moi === v.devineur, autre = nomDe(v, donne ? v.devineur : v.donneur);
  const bas = {
    indice: () => (donne
      ? html`<p class="note">Un seul mot et un chiffre : combien de tes mots verts il relie. Pas un mot de la grille.</p><${Saisie} label="Ton indice" placeholder="Par exemple : plage 2" max=${40} bouton="Donner" onEnvoi=${(mot) => jeu('indice', { mot })} />`
      : html`<p class="attente">${nomDe(v, v.donneur)} cherche un indice…</p>`),
    devine: () => (devine
      ? html`<p class="note">Touche les mots verts de ${autre}, un par un.</p><button class="simple large" disabled=${!v.essais} onClick=${() => jeu('stop')}>${v.essais ? 'J’arrête là' : 'Touche au moins un mot'}</button>`
      : html`<p class="attente">${nomDe(v, v.devineur)} touche les mots…</p>`),
    fin: () => null,
  }[v.phase];
  return html`<${Entete} v=${v} decalage=${decalage} /><div class="corps"><${Compteur} v=${v} />
    ${v.phase === 'fin' ? html`<${Fin} v=${v}>${boutonsFin}<//>` : html`<${Indice} v=${v} /><${Dernier} v=${v} />`}
    <${Grille} v=${v} toucher=${devine && v.phase === 'devine' ? (i) => jeu('toucher', { i }) : null} />
    ${v.camp < 0 && v.phase !== 'fin' && html`<p class="note">Tu regardes : à deux, ce jeu se joue en équipe.</p>`}
    ${bas() && html`<footer class="barre-bas">${bas()}</footer>`}</div>`;
}

/** Un seul téléphone qu'on se passe : chacun ne voit ses couleurs qu'à son tour. */
export function DuoLocal({ vueDe, agir, boutonsFin }) {
  const p = vueDe(null), [a, b] = [p.donneur, p.devineur], nom = (id) => nomDe(p, id);
  if (p.phase === 'fin') { const v = vueDe(p.duo[0]); return html`<${Entete} v=${v} /><div class="corps"><${Compteur} v=${v} /><${Fin} v=${v}>${boutonsFin}<//><${Grille} v=${v} /></div>`; }
  if (p.phase === 'indice') {
    const v = vueDe(a);
    return html`<${Entete} v=${v} /><div class="corps"><${Compteur} v=${v} /><${Relais} key=${'i' + p.tour} cle=${'i' + p.tour} a=${nom(a)} detail=${`Tu vas voir tes couleurs : ${nom(b)} ne doit pas regarder.`}>
      <${Dernier} v=${v} /><${Grille} v=${v} />
      <footer class="barre-bas"><p class="note">Dis ton indice à voix haute : un seul mot et un chiffre. Puis passe le téléphone à ${nom(b)}.</p><button class="principal large" onClick=${() => agir(a, 'indice', {})}>J’ai dit mon indice</button></footer><//></div>`;
  }
  const v = vueDe(b);
  return html`<${Entete} v=${v} /><div class="corps"><${Compteur} v=${v} /><${Relais} key=${'d' + p.tour} cle=${'d' + p.tour} a=${nom(b)} detail=${`${nom(a)} t’a donné son indice. Tu vas toucher les mots, un par un.`}>
    <${Indice} v=${v} /><${Dernier} v=${v} /><${Grille} v=${v} toucher=${(i) => agir(b, 'toucher', { i })} />
    <footer class="barre-bas"><p class="note">Ce sont les couleurs de ${nom(a)} qui comptent.</p><button class="simple large" disabled=${!v.essais} onClick=${() => agir(b, 'stop')}>${v.essais ? 'J’arrête là' : 'Touche au moins un mot'}</button></footer><//></div>`;
}
