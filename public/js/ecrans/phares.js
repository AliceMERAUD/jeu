// Les phares du dépôt : le dépôt dans le noir, ses 28 portes, mon plan secret, et la lumière déjà vue.
import { html, Bandeau, Relais, Confirmer, nomDe, useHaut, useState } from '../ui.js';
import { L, H, PIECES, forme, garer, couleur } from '../jeux/phares.js';

const C = 40, M = 30, LARGE = L * C + 2 * M, HAUT = H * C + 2 * M;
const TEINTES = ['#E0453A', '#FFD23F', '#3D6FDB', '#FFFFFF'];
const COIN = { SO: '0,0 0,40 40,40', SE: '40,0 40,40 0,40', NO: '0,0 40,0 0,40', NE: '0,0 40,0 40,40' };
/** Où se trouve la porte e, autour du dépôt. */
const porte = (e) => (e <= L ? [M + (e - 1) * C + C / 2, M / 2] : e <= L + H ? [M + L * C + M / 2, M + (e - L - 1) * C + C / 2]
  : e <= 2 * L + H ? [M + (L - 1 - (e - L - H - 1)) * C + C / 2, M + H * C + M / 2] : [M / 2, M + (H - 1 - (e - 2 * L - H - 1)) * C + C / 2]);

/** Une case de bus : carré ou triangle, dans sa couleur. */
const Morceau = ({ t, p, x, y, choisi }) => html`<g transform=${`translate(${x} ${y})`}>${t === 'C' ? html`<rect width=${C} height=${C} fill=${TEINTES[p]} />` : html`<polygon points=${COIN[t]} fill=${TEINTES[p]} />`}
  ${choisi && html`<rect x="2" y="2" width=${C - 4} height=${C - 4} fill="none" stroke="#74D124" stroke-width="4" />`}</g>`;

/** Un bus seul, pour la réserve. */
export const Bus = ({ p, r = 0 }) => {
  const f = forme(p, r), w = Math.max(...f.map((c) => c[0])) + 1, h = Math.max(...f.map((c) => c[1])) + 1;
  return html`<svg viewBox=${`-2 -2 ${w * C + 4} ${h * C + 4}`} aria-hidden="true">${f.map(([x, y, t]) => html`<${Morceau} key=${`${x}-${y}`} t=${t} p=${p} x=${x * C} y=${y * C} />`)}
    ${f.map(([x, y, t]) => (t === 'C' ? html`<rect key=${`b${x}-${y}`} x=${x * C} y=${y * C} width=${C} height=${C} fill="none" stroke="#17211B" stroke-width="2" />` : html`<polygon key=${`b${x}-${y}`} points=${COIN[t]} transform=${`translate(${x * C} ${y * C})`} fill="none" stroke="#17211B" stroke-width="2" />`))}</svg>`;
};

/** Le dépôt : les portes (touchables à mon tour), les cases (mon plan se manipule au doigt), et la lumière déjà vue.
 *  fantome : le bus que je fais glisser, dessiné là où il atterrirait (vert s'il a la place, rouge sinon). */
function Depot({ plan, rayons, choisi, porteChoisie, toucherPorte, toucherCase, saisir, glisser, lacher, fantome }) {
  const g = garer(fantome ? plan.filter((b) => b.p !== fantome.p) : plan) ?? [], vues = {};
  for (const r of rayons) { vues[r.e] = r; vues[r.sortie] = r; }
  return html`<svg class=${'depot' + (saisir ? ' plan' : '')} viewBox=${`0 0 ${LARGE} ${HAUT}`} role="group" aria-label="Le dépôt" onPointerMove=${glisser} onPointerUp=${lacher} onPointerCancel=${lacher}>
    <rect x=${M - 3} y=${M - 3} width=${L * C + 6} height=${H * C + 6} rx="6" fill="#1F2B24" />
    ${Array.from({ length: L * H }, (_, i) => { const x = M + (i % L) * C, y = M + Math.floor(i / L) * C, k = g[i], cx = i % L, cy = Math.floor(i / L);
      return html`<g key=${i} class=${'case-depot' + (k ? ' occupee' : '')} onPointerDown=${k && saisir ? (e) => saisir(e, k.p, cx, cy) : undefined} onClick=${k && saisir ? undefined : () => toucherCase?.(cx, cy)}><rect x=${x + 1} y=${y + 1} width=${C - 2} height=${C - 2} rx="3" fill="#2E3D34" />
        ${k && html`<${Morceau} t=${k.t} p=${k.p} x=${x} y=${y} choisi=${choisi === k.p} />`}</g>`; })}
    ${fantome && html`<g class="fantome" opacity=".85">${forme(fantome.p, fantome.r).map(([dx, dy, t]) => html`<${Morceau} key=${`${dx}-${dy}`} t=${t} p=${fantome.p} x=${M + (fantome.x + dx) * C} y=${M + (fantome.y + dy) * C} />`)}
      ${forme(fantome.p, fantome.r).map(([dx, dy]) => html`<rect key=${`c${dx}-${dy}`} x=${M + (fantome.x + dx) * C + 2} y=${M + (fantome.y + dy) * C + 2} width=${C - 4} height=${C - 4} fill="none" stroke=${fantome.ok ? '#74D124' : '#E0453A'} stroke-width="4" />`)}</g>`}
    ${Array.from({ length: 2 * (L + H) }, (_, i) => { const e = i + 1, [x, y] = porte(e), r = vues[e], [nom, teinte] = r ? couleur(r.c) : [];
      const sombre = r && r.c && ['rouge', 'bleue', 'violette', 'verte', 'noire', 'orange'].includes(nom);
      return html`<g key=${e} class=${'porte' + (toucherPorte ? ' active' : '')} role=${toucherPorte ? 'button' : undefined} aria-label=${`Porte ${e}${r ? `, lumière ${nom}` : ''}`} onClick=${() => toucherPorte?.(e)}>
        <circle cx=${x} cy=${y} r="12.500" fill=${r ? teinte ?? '#fff' : '#F4F6F2'} stroke=${porteChoisie === e ? '#74D124' : r ? '#17211B' : '#C9D2C6'} stroke-width=${porteChoisie === e ? 4 : r ? 2 : 1.5} stroke-dasharray=${r && !r.c ? '3 2' : undefined} />
        <text x=${x} y=${y + 4} text-anchor="middle" font-size="11.500" font-weight="750" fill=${sombre ? '#fff' : '#17211B'}>${e}</text></g>`; })}
  </svg>`;
}

/** La case du dépôt sous le doigt (peut sortir du dépôt). */
function caseSous(svg, e) {
  const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
  const q = pt.matrixTransform(svg.getScreenCTM().inverse());
  return [Math.floor((q.x - M) / C), Math.floor((q.y - M) / C)];
}
const taille = (p, r) => { const f = forme(p, r); return [Math.max(...f.map((c) => c[0])) + 1, Math.max(...f.map((c) => c[1])) + 1]; };
const borner = (p, r, x, y) => { const [w, h] = taille(p, r); return [Math.max(0, Math.min(x, L - w)), Math.max(0, Math.min(y, H - h))]; };
/** La place libre la plus proche de (x, y) pour ce bus, ou null. */
function placeProche(plan, p, r, x, y, loin = 99) {
  const autres = plan.filter((b) => b.p !== p), essais = [];
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < L; xx++) { const d = Math.abs(xx - x) + Math.abs(yy - y); if (d <= loin) essais.push([d, xx, yy]); }
  essais.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
  for (const [, xx, yy] of essais) { const b = { p, x: xx, y: yy, r }; if (garer([...autres, b])) return b; }
  return null;
}

/** La lumière déjà vue, du plus récent au plus ancien, avec l'accord de mon plan. */
const Journal = ({ v }) => (v.rayons.length ? html`<ul class="journal-phares">${[...v.rayons].reverse().map((r) => { const [nom, teinte] = couleur(r.c);
  return html`<li key=${r.e}><i style=${{ background: teinte ?? 'transparent' }} class=${teinte ? '' : 'sans'}></i><span><b>${r.e} → ${r.sortie}</b>, ${nom}</span><small>${r.par === v.moi ? 'toi' : nomDe(v, r.par)}</small>
    ${r.accord !== undefined && html`<em class=${r.accord ? 'oui' : 'non'} title=${r.accord ? 'Ton plan donne la même lumière' : 'Ton plan ne donne pas cette lumière'}>${r.accord ? '✓' : '✗'}</em>`}</li>`; })}</ul>`
  : html`<p class="note">Personne n’a encore allumé ses phares.</p>`);

/** Mon plan : je pose les 4 bus. Un bus de la réserve se pose d'un geste ; sur le dépôt, on le fait glisser au doigt,
 *  on le touche pour le tourner, et les flèches le poussent d'une case. */
function Plateau({ v, agir, monTour }) {
  const [place, choisir] = useState(null), [porteChoisie, viser] = useState(null), [souci, dire] = useState(null), [prise, prendre] = useState(null), plan = v.plan;
  const changer = (nouveau) => { if (!garer(nouveau)) { dire('Pas la place : un bus dépasse ou en chevauche un autre.'); return false; } dire(null); agir('plan', { plan: nouveau }); return true; };
  const bus = (p) => plan.find((b) => b.p === p), choisiOk = place !== null && bus(place) ? place : null;
  const tourner = (p) => { const b = bus(p), r = (b.r + 1) % 4, [x, y] = borner(p, r, b.x, b.y), n = placeProche(plan, p, r, x, y, 3);
    if (!n) return dire('Pas la place pour le tourner ici. Fais-le glisser ailleurs.'); changer([...plan.filter((z) => z.p !== p), n]); };
  const pousser = (dx, dy) => { const b = bus(choisiOk); changer([...plan.filter((z) => z.p !== b.p), { ...b, x: b.x + dx, y: b.y + dy }]); };
  const sortir = (p) => { // de la réserve : posé tout de suite à la première place libre
    if (bus(p)) return choisir(p);
    const n = placeProche(plan, p, 0, 0, 0) ?? [1, 2, 3].map((r) => placeProche(plan, p, r, 0, 0)).find(Boolean);
    if (!n) return dire('Plus de place : déplace un autre bus d’abord.');
    if (changer([...plan, n])) choisir(p);
  };
  // glisser au doigt : la case tenue reste sous le doigt
  const saisir = (e, p, cx, cy) => { const b = bus(p), svg = e.currentTarget.ownerSVGElement; svg.setPointerCapture?.(e.pointerId); e.preventDefault();
    prendre({ p, r: b.r, dx: cx - b.x, dy: cy - b.y, depart: [cx, cy], x: b.x, y: b.y, bouge: false, ok: true }); };
  const glisser = (e) => { if (!prise) return; const [cx, cy] = caseSous(e.currentTarget, e);
    const bouge = prise.bouge || cx !== prise.depart[0] || cy !== prise.depart[1], [x, y] = borner(prise.p, prise.r, cx - prise.dx, cy - prise.dy);
    if (bouge !== prise.bouge || x !== prise.x || y !== prise.y) prendre({ ...prise, bouge, x, y, ok: !!garer([...plan.filter((b) => b.p !== prise.p), { p: prise.p, x, y, r: prise.r }]) }); };
  const lacher = () => { if (!prise) return; const { p, x, y, r, bouge, ok } = prise; prendre(null);
    if (!bouge) { if (choisiOk === p) tourner(p); else { choisir(p); dire(null); } return; }
    choisir(p); if (ok) changer([...plan.filter((b) => b.p !== p), { p, x, y, r }]); else dire('Pas la place ici : le bus est revenu.'); };
  const toucherCase = (x, y) => { if (choisiOk !== null) { const b = bus(choisiOk), [nx, ny] = borner(b.p, b.r, x, y); changer([...plan.filter((z) => z.p !== b.p), { ...b, x: nx, y: ny }]); } };
  const aide = prise ? (prise.ok ? 'Lâche pour garer le bus ici.' : 'Pas la place ici.') : plan.length < PIECES.length ? 'Touche un bus en dessous pour le poser, puis fais-le glisser avec le doigt.'
    : choisiOk !== null ? 'Fais-le glisser, touche-le pour le tourner, ou pousse-le avec les flèches.' : 'Ton plan est complet. Fais glisser un bus pour le déplacer, touche-le pour le tourner.';
  const peutProposer = monTour && plan.length === PIECES.length && !v.rates.includes(v.moi);
  const fleche = (dx, dy, signe, nom) => { const b = choisiOk !== null && bus(choisiOk), ok = b && garer([...plan.filter((z) => z.p !== b.p), { ...b, x: b.x + dx, y: b.y + dy }]);
    return html`<button type="button" class="simple" aria-label=${nom} disabled=${!ok} onClick=${() => pousser(dx, dy)}>${signe}</button>`; };
  return html`<${Depot} plan=${plan} rayons=${v.rayons} choisi=${choisiOk} fantome=${prise?.bouge ? prise : null} saisir=${saisir} glisser=${glisser} lacher=${lacher}
      porteChoisie=${monTour ? porteChoisie : null} toucherPorte=${monTour ? (e) => viser(e === porteChoisie ? null : e) : null} toucherCase=${toucherCase} />
    <p class=${souci && !prise ? 'erreur aide-phares' : 'note aide-phares'}>${(!prise && souci) || aide}</p>
    <div class="reserve-phares" role="group" aria-label="Les 4 bus">${PIECES.map((b, p) => { const pose = !!bus(p);
      return html`<button key=${p} type="button" class=${(pose ? 'pose' : '') + (choisiOk === p ? ' choisi' : '')} aria-label=${`Bus ${b.nom}${pose ? ', garé' : ''}`} onClick=${() => sortir(p)}><${Bus} p=${p} /></button>`; })}</div>
    ${choisiOk !== null && html`<div class="outils-phares">${fleche(-1, 0, '←', 'Une case à gauche')}${fleche(0, -1, '↑', 'Une case en haut')}${fleche(0, 1, '↓', 'Une case en bas')}${fleche(1, 0, '→', 'Une case à droite')}
      <button type="button" class="simple" aria-label="Tourner" onClick=${() => tourner(choisiOk)}>↻</button><button type="button" class="simple" onClick=${() => { changer(plan.filter((z) => z.p !== choisiOk)); choisir(null); }}>Reprendre</button></div>`}
    <h3 class="titre-journal">La lumière déjà vue</h3><${Journal} v=${v} />
    <footer class="barre-bas">${monTour ? html`
      <button class="principal large" disabled=${!porteChoisie} onClick=${() => { agir('phare', { e: porteChoisie }); viser(null); }}>${porteChoisie ? `Allumer les phares à la porte ${porteChoisie}` : 'Touche une porte pour allumer tes phares'}</button>
      ${peutProposer && html`<${Confirmer} question="Proposer ton plan ? Si c’est faux, tu ne pourras plus gagner." onOui=${() => agir('proposer')}>Proposer mon plan<//>`}`
      : html`<p class="attente">${v.phase === 'jeu' ? `Au tour de ${nomDe(v, v.tour)}. Prépare ton plan.` : ''}</p>`}</footer>`;
}

const Entete = ({ v, decalage }) => { useHaut(v.phase); return html`<${Bandeau} ligne=${v.phase === 'fin' ? null : `Phares : ${v.rayons.length}`} texte=${v.phase === 'fin' ? 'Terminus' : 'Les phares du dépôt'} decalage=${decalage} />`; };

const Nouvelle = ({ v }) => v.propose && !v.propose.ok && html`<p class="nouvelle-phares">${v.propose.par === v.moi ? 'Ton plan était faux : tu ne peux plus gagner, mais tu allumes encore des phares.' : `${nomDe(v, v.propose.par)} a proposé un plan faux.`}</p>`;

function Fin({ v, children }) {
  return html`<section class="resultat eq0"><h2>${v.gagnant ? `${nomDe(v, v.gagnant)} a retrouvé les bus !` : 'Personne n’a trouvé'}</h2><p>${v.gagnant ? `En ${v.rayons.length} ${v.rayons.length > 1 ? 'phares' : 'phare'}.` : 'Voici où ils étaient garés.'}</p>${children}</section>
    <h3 class="titre-journal">Le vrai dépôt</h3><${Depot} plan=${v.cache} rayons=${v.rayons} /><${Journal} v=${{ ...v, rayons: v.rayons.map(({ accord, ...r }) => r) }} />`;
}

export function PharesSalon({ v, jeu, decalage, boutonsFin }) {
  if (v.phase === 'fin') return html`<${Entete} v=${v} decalage=${decalage} /><div class="corps"><${Fin} v=${v}>${boutonsFin}<//></div>`;
  if (!v.ordre.includes(v.moi)) return html`<${Entete} v=${v} decalage=${decalage} /><div class="corps"><p class="attente">Tu regardes : tu joueras à la prochaine partie.</p><${Journal} v=${v} /></div>`;
  return html`<${Entete} v=${v} decalage=${decalage} /><div class="corps"><${Nouvelle} v=${v} /><${Plateau} v=${v} agir=${jeu} monTour=${v.tour === v.moi} /></div>`;
}

export function PharesLocal({ vueDe, agir, boutonsFin }) {
  const p = vueDe(null);
  if (p.phase === 'fin') return html`<${Entete} v=${p} /><div class="corps"><${Fin} v=${p}>${boutonsFin}<//></div>`;
  const v = vueDe(p.tour), cle = `${p.rayons.length}-${p.rates.length}-${p.tour}`;
  return html`<${Entete} v=${v} /><div class="corps"><${Nouvelle} v=${{ ...p, moi: null }} />
    <${Relais} key=${cle} cle=${cle} a=${nomDe(p, p.tour)} detail="Ton plan est secret. Allume tes phares, ou propose ton plan.">
      <${Plateau} v=${v} agir=${(t, a) => agir(p.tour, t, a)} monTour /><//></div>`;
}
