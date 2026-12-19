// Le plan du réseau : sa carte de 36 cases, le lot choisi parmi 3, et son score.
import { html, Bandeau, Relais, nomDe, liste, pluriel, useHaut, useState } from '../ui.js';
import { ARRETS, COTE, POINTS, sorties } from '../jeux/reseau.js';

const COULEURS = { jaune: ['#FFC93C', '#17211B'], bleu: ['#3D6FDB', '#fff'], orange: ['#F08A3C', '#17211B'], violet: ['#8B5CD6', '#fff'] };
const accorde = (n, un, des) => `${n} ${Math.abs(n) > 1 ? des : un}`;
const BOUT = { 1: [50, 4], 2: [96, 50], 4: [50, 96], 8: [4, 50] };
const NOMS = { droit: 'ligne droite', virage: 'virage', t: 'carrefour en T', croix: 'carrefour en croix' };

/** Les sorties de chaque case qui ne mènent nulle part. */
function ouverts(grille) {
  const m = grille.map((x) => (x ? sorties(x.t, x.r) : 0));
  return m.map((s, i) => {
    let o = 0;
    const l = Math.floor(i / COTE), c = i % COTE;
    for (const [d, dl, dc, face] of [[1, -1, 0, 4], [2, 0, 1, 8], [4, 1, 0, 1], [8, 0, -1, 2]]) {
      if (!(s & d)) continue;
      const nl = l + dl, nc = c + dc;
      if (nl < 0 || nl >= COTE || nc < 0 || nc >= COTE || !(m[nl * COTE + nc] & face)) o |= d;
    }
    return o;
  });
}

/** Un morceau de route (ou une case vide), avec son arrêt éventuel. */
export function Case({ morceau, arret, ouvert = 0 }) {
  const s = morceau ? sorties(morceau.t, morceau.r) : 0, a = arret && ARRETS[arret.p], [fond, encre] = a ? COULEURS[a.c] : [];
  return html`<svg viewBox="0 0 100 100" aria-hidden="true">
    ${s ? html`<g stroke="#56625A" stroke-width="34">${[1, 2, 4, 8].filter((d) => s & d).map((d) => html`<path key=${d} d=${`M50 50L${BOUT[d][0] === 50 ? 50 : BOUT[d][0] > 50 ? 100 : 0} ${BOUT[d][1] === 50 ? 50 : BOUT[d][1] > 50 ? 100 : 0}`} />`)}</g><rect x="33" y="33" width="34" height="34" fill="#56625A" />
      <g stroke="#FFD45C" stroke-width="4" stroke-dasharray="9 8">${[1, 2, 4, 8].filter((d) => s & d).map((d) => html`<path key=${d} d=${`M50 50L${BOUT[d][0] === 50 ? 50 : BOUT[d][0] > 50 ? 100 : 0} ${BOUT[d][1] === 50 ? 50 : BOUT[d][1] > 50 ? 100 : 0}`} />`)}</g>` : ''}
    ${a ? html`<circle cx="24" cy="24" r="19" fill=${fond} stroke="#fff" stroke-width="4" /><text x="24" y="31.500" text-anchor="middle" font-size="21" font-weight="800" fill=${encre}>${a.nom[0]}</text>` : ''}
    ${[1, 2, 4, 8].filter((d) => ouvert & d).map((d) => html`<circle key=${d} cx=${BOUT[d][0]} cy=${BOUT[d][1]} r="9" fill="#CC4536" stroke="#fff" stroke-width="3" />`)}
  </svg>`;
}

/** Une carte complète. toucher(c) : la case touchée. */
function Carte({ grille, arrets, manche, choisi, toucher, petite }) {
  const o = ouverts(grille);
  return html`<div class=${'carte-reseau' + (petite ? ' petite' : '')} role=${petite ? 'img' : 'grid'} aria-label="Carte du réseau">${grille.map((x, c) => {
    const arret = arrets.find((a) => a.c === c), mien = x && x.m === manche;
    const dit = [`Case ${Math.floor(c / COTE) + 1}-${(c % COTE) + 1}`, x ? NOMS[x.t] : 'vide', arret && `arrêt ${ARRETS[arret.p].nom}`, mien && 'posé cette manche'].filter(Boolean).join(', ');
    return petite ? html`<span key=${c}><${Case} morceau=${x} arret=${arret} ouvert=${o[c]} /></span>`
      : html`<button key=${c} type="button" aria-label=${dit} class=${(mien ? 'mien' : '') + (choisi === c ? ' choisi' : '')} onClick=${() => toucher?.(c)}><${Case} morceau=${x} arret=${arret} ouvert=${o[c]} /></button>`;
  })}</div>`;
}

/** Les 3 objectifs communs : la course. Le premier gagne 6 points, les suivants 3. */
function Objectifs({ v }) {
  if (!v.objectifs?.length) return null;
  const premier = (o) => Math.min(...Object.values(o.par));
  return html`<section class="objectifs-reseau" aria-label="Objectifs communs"><h3>Objectifs : ${POINTS.premier} points au premier, ${POINTS.ensuite} ensuite</h3><ul>${v.objectifs.map((o) => {
    const a = o.par[v.moi], qui = Object.keys(o.par).filter((p) => o.par[p] === premier(o)), autres = qui.filter((p) => p !== v.moi);
    const etat = a ? html`<b class="gagne">✓ +${a === premier(o) ? POINTS.premier : POINTS.ensuite}</b>`
      : o.rempli && !v.valide ? html`<b class="presque">Rempli ! Compté en fin de manche</b>`
      : o.rempli ? html`<b class="presque">Rempli, compté en fin de manche</b>`
      : html`<b>+${qui.length ? POINTS.ensuite : POINTS.premier}</b>`;
    return html`<li key=${o.id} class=${a ? 'fait' : ''}><div><strong>${o.nom}</strong><span>${o.detail}</span>${autres.length > 0 && html`<small>${liste(autres.map((p) => nomDe(v, p)))} ${autres.length > 1 ? 'l’ont eu' : 'l’a eu'} en premier, à la manche ${premier(o)}</small>`}</div>${etat}</li>`;
  })}</ul></section>`;
}

const Score = ({ s }) => html`<div class="score-reseau"><p><strong>${s.total}</strong> ${Math.abs(s.total) > 1 ? 'points' : 'point'}</p><ul>
  <li>${accorde(s.paires, 'paire reliée', 'paires reliées')} <b>+${s.paires * POINTS.paire}</b></li><li>${accorde(s.desservis, 'arrêt desservi', 'arrêts desservis')} <b>+${s.desservis}</b></li>
  <li>Plus grand réseau : ${accorde(s.grand, 'morceau', 'morceaux')} <b>+${s.grand}</b></li>${s.objectifs > 0 && html`<li>Objectifs <b>+${s.objectifs}</b></li>`}<li class="moins">${accorde(s.bouts, 'bout de route', 'bouts de route')} <b>${s.bouts ? `−${s.bouts}` : '0'}</b></li></ul></div>`;

/** Ma carte : je choisis un lot parmi 3, puis je pose ses 2 morceaux. agir(type, données).
 * Un morceau posé cette manche se touche pour le choisir ; touché encore, il tourne ; une case vide touchée ensuite, il y va. */
function Plateau({ v, agir }) {
  const [sel, choisir] = useState(null), [revoir, montrer] = useState(false), poses = v.grille.filter((x) => x?.m === v.manche), lot = v.lot === null ? null : v.tirage[v.lot];
  const restants = lot ? [0, 1].filter((k) => !poses.some((x) => x.k === k)) : [];
  const place = sel?.c !== undefined && v.grille[sel.c]?.m === v.manche ? sel.c : null;
  const k = place !== null ? undefined : restants.includes(sel?.k) ? sel.k : sel === null || sel.c !== undefined ? restants[0] : undefined;
  const toucher = (c) => {
    if (v.valide || !lot) return;
    const x = v.grille[c];
    if (x?.m === v.manche) { if (place === c) agir('tourner', { c }); return choisir({ c }); }
    if (x) return;
    if (place !== null) { agir('deplacer', { c: place, vers: c }); return choisir({ c }); }
    if (k !== undefined) { agir('poser', { k, c, r: 0 }); choisir({ c }); }
  };
  const aide = v.valide ? 'Tu as validé cette manche.' : !lot || revoir ? 'Choisis un lot : tu poseras ses 2 morceaux.'
    : place !== null ? `Touche-le encore pour le tourner, ou une case vide pour le déplacer.${restants.length ? ' Pour poser l’autre, touche-le en haut.' : ''}`
    : k !== undefined ? 'Touche une case vide pour poser le morceau entouré.' : 'Touche un morceau posé pour le tourner ou le déplacer, puis valide.';
  return html`${!lot || (revoir && !poses.length && !v.valide) ? html`<div class="lots-reseau" role="group" aria-label="Les 3 lots de la manche">${v.tirage.map((l, i) => html`<button key=${i} type="button" disabled=${v.valide} aria-pressed=${v.lot === i} aria-label=${`Lot ${i + 1} : ${NOMS[l[0]]} et ${NOMS[l[1]]}`} onClick=${() => { agir('choisir', { l: i }); montrer(false); choisir(null); }}>${l.map((t, j) => html`<${Case} key=${j} morceau=${{ t, r: 0 }} />`)}</button>`)}</div>`
    : html`<div class="morceaux-reseau" role="group" aria-label="Tes morceaux de la manche">${lot.map((t, i) => {
      const pose = !restants.includes(i);
      return html`<button key=${i} type="button" disabled=${pose || v.valide} aria-label=${`${NOMS[t]}${pose ? ', posé' : ''}`} class=${(pose ? 'pose' : '') + (k === i && !v.valide ? ' choisi' : '')} onClick=${() => choisir({ k: i })}><${Case} morceau=${{ t, r: 0 }} /></button>`;
    })}${!poses.length && !v.valide && html`<button type="button" class="lien changer-lot" onClick=${() => montrer(true)}>Changer de lot</button>`}</div>`}
    <p class="note aide-reseau">${aide}</p>
    <${Carte} grille=${v.grille} arrets=${v.arrets} manche=${v.manche} choisi=${place} toucher=${toucher} />
    ${place !== null && !v.valide && html`<div class="deux-boutons outils-reseau"><button class="simple" onClick=${() => agir('tourner', { c: place })}>Tourner ↻</button><button class="simple" onClick=${() => { agir('reprendre', { c: place }); choisir(null); }}>Reprendre</button></div>`}
    <${Objectifs} v=${v} />
    <${Score} s=${v.score} />`;
}

const Autres = ({ v }) => html`<ul class="autres-reseau">${v.autres.map((a) => html`<li key=${a.id} class=${a.id === v.moi ? 'moi' : ''}><span>${a.id === v.moi ? 'Toi' : nomDe(v, a.id)}</span><small>${a.valide ? 'a validé' : 'joue…'}</small><b>${pluriel(a.total, 'point')}</b></li>`)}</ul>`;

function Fin({ v, children }) {
  const rang = [...v.autres].sort((a, b) => b.total - a.total || a.detail.bouts - b.detail.bouts), [t] = rang;
  const gagnants = rang.filter((a) => a.total === t?.total && a.detail.bouts === t.detail.bouts), departage = rang.filter((a) => a.total === t?.total).length > gagnants.length;
  return html`<section class="resultat eq0"><h2>${liste(gagnants.map((a) => nomDe(v, a.id)))} ${gagnants.length > 1 ? 'gagnent' : 'gagne'} avec ${pluriel(t?.total ?? 0, 'point')}</h2>${departage && html`<p>À égalité de points : le moins de bouts de route gagne.</p>`}${children}</section>
    <div class="cartes-fin">${rang.map((a) => html`<figure key=${a.id}><${Carte} grille=${a.grille} arrets=${v.arrets} petite /><figcaption><strong>${nomDe(v, a.id)}</strong> ${pluriel(a.total, 'point')}<small>${pluriel(a.detail.paires, 'paire')}, ${pluriel(a.detail.bouts, 'bout')} de route${a.detail.objectifs ? `, objectifs +${a.detail.objectifs}` : ''}</small></figcaption></figure>`)}</div>`;
}

const Entete = ({ v, decalage }) => { useHaut(`${v.manche}${v.phase}`); return html`<${Bandeau} ligne=${v.phase === 'fin' ? null : `${v.manche}/${v.manches}`} texte=${v.phase === 'fin' ? 'Terminus' : 'Ton réseau'} decalage=${decalage} />`; };

export function ReseauSalon({ v, jeu, decalage, boutonsFin }) {
  if (v.phase === 'fin') return html`<${Entete} v=${v} decalage=${decalage} /><div class="corps"><${Fin} v=${v}>${boutonsFin}<//></div>`;
  if (!v.grille) return html`<${Entete} v=${v} decalage=${decalage} /><div class="corps"><p class="attente">Tu regardes : tu joueras à la prochaine partie.</p><${Autres} v=${v} /></div>`;
  const attendus = v.autres.filter((a) => !a.valide && a.id !== v.moi).map((a) => nomDe(v, a.id)), poses = v.grille.filter((x) => x?.m === v.manche).length;
  return html`<${Entete} v=${v} decalage=${decalage} /><div class="corps"><${Plateau} key=${v.manche} v=${v} agir=${jeu} /><${Autres} v=${v} />
    <footer class="barre-bas">${v.valide ? html`<p class="attente">On attend ${liste(attendus) || 'la suite'}.</p>` : html`<button class="principal large" disabled=${poses < 2 && v.grille.some((x) => !x)} onClick=${() => jeu('valider')}>${v.lot === null ? 'Choisis un lot' : poses < 2 ? `Pose encore ${accorde(2 - poses, 'morceau', 'morceaux')}` : 'Valider la manche'}</button>`}</footer></div>`;
}

export function ReseauLocal({ vueDe, agir, boutonsFin }) {
  const p = vueDe(null);
  if (p.phase === 'fin') return html`<${Entete} v=${p} /><div class="corps"><${Fin} v=${vueDe(p.ordre[0])}>${boutonsFin}<//></div>`;
  const qui = p.ordre.find((id) => !p.autres.find((a) => a.id === id).valide), v = vueDe(qui), poses = v.grille.filter((x) => x?.m === v.manche).length;
  return html`<${Entete} v=${v} /><div class="corps"><${Relais} key=${`${p.manche}-${qui}`} cle=${`${p.manche}-${qui}`} a=${nomDe(p, qui)} detail=${`Manche ${p.manche} : choisis un lot et pose ses 2 morceaux.`}>
    <${Plateau} key=${`${p.manche}-${qui}`} v=${v} agir=${(t, a) => agir(qui, t, a)} />
    <footer class="barre-bas"><button class="principal large" disabled=${poses < 2 && v.grille.some((x) => !x)} onClick=${() => agir(qui, 'valider')}>${v.lot === null ? 'Choisis un lot' : poses < 2 ? `Pose encore ${accorde(2 - poses, 'morceau', 'morceaux')}` : 'Valider, au suivant'}</button></footer><//></div>`;
}
