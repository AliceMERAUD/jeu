// Icônes des jeux, et petites animations qui expliquent les règles.
// Une animation = quelques images qui tournent en boucle, comme un GIF, mais nette, légère et disponible sans réseau.
import { html, useEffect, useState } from './ui.js';

const E = '#17211B', V = '#74D124', J = '#FFD45C', R = '#CC4536', B = '#3D6FDB', M = '#A94A86', O = '#F0A860', W = '#fff', G = '#B9C7B5', P = '#F4F6F2';

// ————— Pictos des jeux, au trait —————
// Dessins de Lucide (lucide.dev), licence ISC, Copyright (c) Lucide Contributors.
const ICONES = {
  pieges: html`<circle cx="12" cy="12" r="10" /><path d="M4.929 4.929 19.07 19.071" />`,
  unique: html`<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" /><path d="M13 5v2" /><path d="M13 17v2" /><path d="M13 11v2" />`,
  bac: html`<path d="M13 21h8" /><path d="m15 5 4 4" /><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />`,
  imposteur: html`<path d="M18 11c-1.5 0-2.5.5-3 2" /><path d="M4 6a2 2 0 0 0-2 2v4a5 5 0 0 0 5 5 8 8 0 0 1 5 2 8 8 0 0 1 5-2 5 5 0 0 0 5-5V8a2 2 0 0 0-2-2h-3a8 8 0 0 0-5 2 8 8 0 0 0-5-2z" /><path d="M6 11c1.5 0 2.5.5 3 2" />`,
  boite: html`<rect width="20" height="5" x="2" y="3" rx="1" /><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" /><path d="M10 12h4" />`,
  billet: html`<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" /><path d="m9.5 14.5 5-5" /><path d="m9.5 9.5 5 5" />`,
  bus: html`<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /><circle cx="12" cy="10" r="3" />`,
  cinq: html`<path d="M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15" /><circle cx="18" cy="19" r="3" /><circle cx="6" cy="5" r="3" />`,
  ia: html`<path d="M12 8V4H8" /><rect width="16" height="12" x="4" y="8" rx="2" /><path d="M2 14h2" /><path d="M20 14h2" /><path d="M15 13v2" /><path d="M9 13v2" />`,
  code: html`<circle cx="12" cy="16" r="1" /><rect x="3" y="10" width="18" height="12" rx="2" /><path d="M7 10V7a5 5 0 0 1 10 0v3" />`,
  qui: html`<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><path d="M16 3.128a4 4 0 0 1 0 7.744" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><circle cx="9" cy="7" r="4" />`,
  dix: html`<path d="M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3" /><path d="M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z" /><path d="M5 18v2" /><path d="M19 18v2" />`,
  valise: html`<path d="M6 20a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2" /><path d="M8 18V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v14" /><path d="M10 20h4" /><circle cx="16" cy="20" r="2" /><circle cx="8" cy="20" r="2" />`,
  bingo: html`<rect width="18" height="18" x="3" y="3" rx="2" /><path d="M3 9h18" /><path d="M3 15h18" /><path d="M9 3v18" /><path d="M15 3v18" />`,
  blind: html`<path d="M21 16V3a1 1 0 0 0-1.28-.96l-10 2.917a1 1 0 0 0-.72.96V19" /><circle cx="18" cy="16" r="3" /><circle cx="6" cy="19" r="3" />`,
  killer: html`<circle cx="12" cy="12" r="10" /><line x1="22" x2="18" y1="12" y2="12" /><line x1="6" x2="2" y1="12" y2="12" /><line x1="12" x2="12" y1="6" y2="2" /><line x1="12" x2="12" y1="22" y2="18" />`,
  trajet: html`<path d="M13.744 17.736a6 6 0 1 1-7.48-7.48" /><path d="M15 6h1v4" /><path d="m6.134 14.768.866-.5 2 3.464" /><circle cx="16" cy="8" r="6" />`,
};
/** Une couleur par jeu, jamais deux pareilles côte à côte dans la grille de 4. Dessin blanc, ou encre sur le jaune et le vert clair. */
const TEINTES = {
  qui: '#FFCB3D', dix: '#3D6FDB', valise: '#E26E1B', bingo: '#12868A',
  blind: '#D6478F', imposteur: '#7A55D6', boite: '#74D124', billet: '#3D6FDB',
  pieges: '#DB4A39', unique: '#FFCB3D', bac: '#D6478F', bus: '#2C9440',
  cinq: '#12868A', ia: '#74D124', code: '#7A55D6', trajet: '#FFCB3D',
  killer: '#DB4A39',
};
const CLAIRES = ['#FFCB3D', '#74D124'];
export const Icone = ({ id }) => html`<svg class="icone" viewBox="0 0 24 24" aria-hidden="true" style=${{ '--teinte': TEINTES[id], '--dessin': CLAIRES.includes(TEINTES[id]) ? E : W }}>${ICONES[id]}</svg>`;

// ————— Briques des animations (cadre de 240 × 130) —————
const T = (x, y, t, { c = E, s = 13, a = 'middle', g = 650 } = {}) => html`<text x=${x} y=${y} fill=${c} font-size=${s} text-anchor=${a} font-weight=${g}>${t}</text>`;
const en = (x, y, s = 1) => ({ transform: `translate(${x}px, ${y}px) scale(${s})` });
const si = (v) => ({ opacity: v ? 1 : 0 });
const Bloc = (x, y, w, h, f, r = 6, k = {}) => html`<rect x=${x} y=${y} width=${w} height=${h} rx=${r} fill=${f} ...${k} />`;
/** Le doigt qui touche l'écran. tape : il appuie. */
const Doigt = (x, y, tape) => html`<g class="bouge" style=${en(x, y)}><circle r="13" fill="none" stroke=${E} stroke-width="3" style=${si(tape)} /><path d="M-3 0a4 4 0 0 1 8 0v11l9 3q5 2 4 7l-2 10H1L-8 19q-2-4 2-5l3 2z" fill=${E} stroke=${W} stroke-width="2" stroke-linejoin="round" /></g>`;
const Bus = (x, y, s = 1, c = V) => html`<g class="bouge" style=${en(x, y, s)}><path d="M-34-24q0-6 6-6h46q7 0 9 6l4 10V0q0 3-3 3h-59q-3 0-3-3z" fill=${c} /><path d="M-28-21q0-3 3-3h7q3 0 3 3v5q0 3-3 3h-7q-3 0-3-3zM-11-21q0-3 3-3h7q3 0 3 3v5q0 3-3 3h-7q-3 0-3-3zM6-21q0-3 3-3h7q3 0 4 3l3 8H9q-3 0-3-3z" fill=${W} /><circle cx="-18" cy="3" r="6" fill=${E} /><circle cx="16" cy="3" r="6" fill=${E} /><circle cx="-18" cy="3" r="2.200" fill=${W} /><circle cx="16" cy="3" r="2.200" fill=${W} /></g>`;
const Tete = (x, y, c = G, s = 1) => html`<g class="bouge" style=${en(x, y, s)}><circle cy="-15.500" r="9.500" fill=${c} /><path d="M-17 13c0-9 7-15 17-15s17 6 17 15q0 4-4 4h-26q-4 0-4-4z" fill=${c} /></g>`;
const Bulle = (x, y, t, { w = 12 + t.length * 7.4, f = W, c = E, vu = true, p = 0 } = {}) => html`<g class="fond" style=${si(vu)}><path d=${`M${x + p - 5} ${y + 9}l5 8 5-8z`} fill=${f} /><rect x=${x - w / 2} y=${y - 13} width=${w} height="24" rx="9" fill=${f} />${T(x, y + 4, t, { c })}</g>`;
const Siege = (x, y, c, s = 1) => html`<g style=${en(x, y, s)}><path d="M-14 12V-8q0-9 9-9H5q9 0 9 9v20q0 5-5 5H-9q-5 0-5-5z" fill=${c} /><path d="M-9 6H9" stroke=${W} stroke-width="2.500" stroke-linecap="round" opacity=".8" /></g>`;
const Plus = (x, y, t = '+1', vu = true, c = V) => html`<g class="saute" style=${{ ...si(vu), ...en(x, y, vu ? 1 : 0.4) }}><circle r="14" fill=${c} />${T(0, 5, t, { s: 13, c: c === R ? W : E })}</g>`;
const Valise = (x, y, c = O, s = 1) => html`<g class="bouge" style=${en(x, y, s)}><path d="M-8-13v-4q0-4 4-4h8q4 0 4 4v4" fill="none" stroke=${E} stroke-width="3" /><rect x="-20" y="-13" width="40" height="27" rx="6" fill=${c} /></g>`;
const Ticket = (x, y, t, { f = W, dechire, vu = true } = {}) => html`<g class="bouge" style=${{ ...en(x, y), ...si(vu) }}><rect x="-31" y="-14" width="62" height="28" rx="5" fill=${f} />${T(0, 5, t)}${dechire && html`<path d="M-28-12L28 12M28-12L-28 12" stroke=${R} stroke-width="4" stroke-linecap="round" />`}</g>`;
const Croix = (x, y, s = 1, c = R) => html`<path d="M-8-8L8 8M8-8L-8 8" stroke=${c} stroke-width="5" stroke-linecap="round" style=${en(x, y, s)} />`;
const Coche = (x, y, c = E, s = 1) => html`<path d="M-7 0l5 6L8-6" fill="none" stroke=${c} stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style=${en(x, y, s)} />`;

const Couronne = (x, y, vu) => html`<g class="saute" style=${{ ...si(vu), ...en(x, y, vu ? 1 : 0.4) }}><path d="M-11 6L-13-7l7 5 6-9 6 9 7-5-2 13z" fill=${J} /></g>`;
const Fleche = (x1, y1, x2, y2, vu = true, c = E) => { const a = Math.atan2(y2 - y1, x2 - x1), p = (d) => `${x2 - 9 * Math.cos(a + d)} ${y2 - 9 * Math.sin(a + d)}`; return html`<path class="fond" style=${si(vu)} d=${`M${x1} ${y1}L${x2} ${y2}M${p(0.6)}L${x2} ${y2}L${p(-0.6)}`} fill="none" stroke=${c} stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" />`; };

/** La boîte à gants, image par image. 15 tickets : le chauffeur en cache 2, la passagère bleue en vole 5. */
function dessinBoite(k) {
  const X = [34, 100, 160, 214], accuse = { 7: 1, 8: 1, 9: 2 }[k], [bx, by, s] = { 2: [67, 92, 0.34], 3: [172, 46, 0.9], 4: [66, 46, 0.9], 5: [74, 48, 0.8], 9: [74, 46, 0.8], 10: [120, 42, 0.78] }[k] ?? [120, 48, 1], boite = k < 6 || k === 9 || k === 10, ouverte = k !== 2;
  const lieu = (i) => (i < 2 && k > 0 && k !== 10 ? [X[0] - 6 + i * 12, 133, 1] : i >= 2 && i < 7 && (k === 4 || (k > 4 && k !== 9 && k !== 10)) ? [X[2] - 16 + (i - 2) * 8, 133, 1] : [bx + (-42 + (i % 5) * 15) * s, by + (-11 + Math.floor(i / 5) * 12) * s, s]);
  const jeton = k < 3 ? [bx + 43 * s, by - 10 * s, s] : [X[1], 132, 1];
  return html`${X.map((x, i) => Tete(x, 122, k === 11 ? (i === 2 ? V : G) : k === 10 ? (i < 2 ? V : G) : k === 9 && i === 2 ? G : accuse === i && k === 7 ? R : [V, J, B, M][i], 0.92))}
    <path d="M-13-18q0-11 13-11t13 11zM10-18h10" fill=${E} stroke=${E} stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round" transform=${`translate(${X[0]} 122) scale(.92)`} />
    <g class="bouge" style=${{ ...en(bx, by, s), ...si(boite) }}><g class="fond" style=${si(ouverte)}><path d="M-56-22l6-18h100l6 18z" fill="#3E6650" /></g><rect x="-58" y="-22" width="116" height="48" rx="8" fill="#2C4A38" /><g style=${si(ouverte)}>${[[43, 4, M], [43, 18, W]].map(([x, y, c]) => html`<circle cx=${x} cy=${y} r="6" fill=${c} />`)}</g></g>
    ${Array.from({ length: 15 }, (_, i) => { const [x, y, z] = lieu(i), dans = y !== 133; return html`<rect key=${i} class="bouge" x="-6" y="-4.500" width="12" height="9" rx="2" fill=${J} stroke="#C08A1E" stroke-width="1.200" style=${{ ...en(x, y, z), ...si(dans ? boite && ouverte : true) }} />`; })}
    <g class="bouge" style=${{ ...en(...jeton), ...si(k !== 2 && (k > 2 || boite)) }}><circle r="6.500" fill=${V} /></g><g class="bouge" style=${{ ...en(bx, by, s), ...si(boite && !ouverte) }}><rect x="-60" y="-26" width="120" height="20" rx="7" fill="#3E6650" /><rect x="-12" y="-12" width="24" height="10" rx="4" fill=${W} /></g>
    <g class="fond" style=${si(k === 2)}>${Fleche(52, 70, 92, 70)}${Fleche(108, 70, 150, 70)}${Fleche(168, 70, 206, 70)}${Bulle(120, 32, 'Chut ! On regarde seul.', { f: E, c: W, w: 178, vu: k === 2 })}</g>
    <g class="fond" style=${si(k === 1)}>${Fleche(64, 78, 42, 92, k === 1)}</g>
    <g class="fond" style=${si(k === 3)}>${Fleche(130, 74, 110, 90, k === 3)}${Bloc(8, 34, 100, 22, V, 7)}${T(58, 49, 'Passager modèle', { s: 12 })}</g><g class="fond" style=${si(k === 4)}>${Fleche(122, 74, 148, 90, k === 4)}${Bloc(138, 34, 72, 22, B, 7)}${T(174, 49, 'Fraudeur', { s: 13, c: W })}</g>
    ${Bulle(184, 46, 'Il en manque 5 !', { vu: k === 5, f: R, c: W, w: 104, p: 0 })}
    ${Bulle(106, 22, 'Il restait combien de tickets ?', { vu: k === 6, w: 196, p: -68 })}${Bulle(100, 74, 'Treize.', { vu: k === 6, f: J })}${Bulle(178, 74, 'Euh… huit !', { vu: k === 6, f: B, c: W, w: 80, p: -14 })}
    ${Bulle(78, 54, 'Toi, vide tes poches !', { vu: k === 7, f: R, c: W, w: 138, p: -38 })}
    <g class="bouge" style=${{ ...en(k === 8 ? 100 : 40, k === 8 ? 72 : 92), ...si(k === 8) }}><rect x="-22" y="-13" width="44" height="26" rx="5" fill=${V} />${T(0, 4, 'joker', { s: 12 })}</g><g class="fond" style=${si(k === 8)}>${Fleche(50, 72, 72, 72, k === 8)}${Bulle(150, 36, 'J’ai rien volé, moi !', { vu: k === 8, w: 136, p: -44 })}</g>
    <g class="fond" style=${si(k === 9)}>${Fleche(150, 92, 122, 72, k === 9)}${Bulle(186, 74, 'Bon, OK…', { vu: k === 9, p: -18 })}</g>
    ${Couronne(34, 86, k === 10)}${Couronne(100, 86, k === 10)}${Couronne(160, 86, k === 11)}${Bulle(150, 50, 'Merci pour les tickets !', { vu: k === 11, f: B, c: W, w: 156, p: 10 })}`;
}

/** Retrouve ton trajet. Les cinq bus en haut, le panneau en bas, puis la colonne du 4e bus. */
function dessinCinq(k) {
  const [pv, pb, pm, pj, pl] = ['#BDE89A', '#AED0F8', '#F6BAD6', '#FFE07F', '#CDBBF2'], X = [32, 76, 120, 164, 208], N = [8, 19, 27, 41, 56], C = [pv, pb, pm, pj, pl], su = (i) => k === 0 || k === 10 || (k > 7 && i === 3), col = k === 7 || k === 8, mil = k > 1 && k < 7, y = col ? 30 : k === 1 ? 32 : 46;
  const points = (x, yy, n, c = E, r = 1.9) => Array.from({ length: n }, (_, i) => html`<circle cx=${x + (i - (n - 1) / 2) * 5.5} cy=${yy} r=${r} fill=${c} />`);
  const ligne = (n, e, x, yy, c, o = {}) => html`<g class="bouge" style=${{ ...en(x, yy), ...si(o.vu ?? true) }}>${Bloc(-19, -15, 38, 30, c, 7, o.pris ? { stroke: E, 'stroke-width': 3 } : {})}${T(0, 3, n, { s: 15 })}${points(0, 9.5, e)}</g>`;
  const autre = (nom, l, yy) => html`${T(34, yy + 4, nom, { s: 12 })}${l.map((n, i) => html`${Bloc(64 + i * 33, yy - 11, 29, 22, [pj, pl, pb, pv, pm][(i + yy) % 5], 5)}${T(78.5 + i * 33, yy + 5, n, { s: 13 })}`)}`;
  return html`${X.map((x, i) => html`<g class="bouge" style=${en(x, y)}>${Bloc(-19, -20, 38, 40, C[i], 8, { stroke: E, 'stroke-width': col && i === 3 ? 3 : 0 })}${T(0, 4, su(i) ? N[i] : '?', { s: 18 })}${T(0, 16, i ? `${i + 1}e` : '1er', { s: 9 })}</g>`)}
    <g class="fond" style=${si(k === 1)}>${Bloc(8, 62, 224, 90, W, 10)}${T(120, 78, 'Les trajets des autres', { s: 12 })}${autre('Léa', [3, 14, 22, 35, 49], 97)}${autre('Tom', [11, 16, 33, 44, 58], 128)}</g>
    <g class="fond" style=${si(mil)}>${Bloc(20, 92, 200, 58, '#E9E4F8', 10)}${T(32, 104, k === 2 ? 'La pioche' : 'Le milieu', { s: 11, a: 'start' })}</g>
    ${ligne(12, 1, 60, 130, pb, { vu: mil && k > 2 })}${ligne(52, 3, 120, 130, pv, { vu: mil && k > 2 })}
    ${C.map((c, i) => html`<g class="fond" style=${si(k === 2)}>${Bloc(34 + i * 36, 112, 30, 32, E, 6)}${Bloc(34 + i * 36, 109, 30, 32, c, 6)}${T(49 + i * 36, 131, '?', { s: 16 })}</g>`)}
    ${ligne(30, 2, ...(k < 3 ? [121, 130] : k === 4 || k === 5 ? [142, 84] : [180, 130]), pm, { vu: mil && k > 2 && k < 6, pris: k === 3 || k === 5 })}
    <g class="fond" style=${si(k === 4)}>${Fleche(142, 66, 142, 40, k === 4)}</g>${k === 2 ? Doigt(134, 132, true) : k === 3 ? Doigt(202, 128, false) : ''}<g class="fond" style=${si(k === 6)}><rect x="161" y="115" width="38" height="30" rx="7" fill="none" stroke="#8CA093" stroke-width="2" stroke-dasharray="5 4" />${T(180, 135, '30', { c: '#8CA093', s: 14 })}<path d="M166 140l28-20" stroke=${R} stroke-width="3" stroke-linecap="round" /></g>
    <g class="fond" style=${si(k === 5)}>${T(172, 89, '=', { s: 15 })}${points(187, 84, 2, E, 2.6)}${T(202, 89, '?', { s: 15 })}</g>
    ${[[24, 1], [34, 2], [41, 3], [47, 2]].map(([n, e], i) => { const mort = k === 8 ? n !== 41 : e === 2, c = mort ? '#8CA093' : E; return html`<g class="fond" style=${si(col)}>${Bloc(124, 56 + i * 25, 80, 22, mort ? 'none' : '#FFF4CF', 6, { stroke: pj, 'stroke-width': mort ? 0 : 2.5 })}${T(150, 72 + i * 25, n, { s: 14, c })}${points(181, 67 + i * 25, e, c, 2.3)}${mort ? html`<path d=${`M134 ${67 + i * 25}h60`} stroke=${R} stroke-width="2.500" stroke-linecap="round" />` : ''}</g>`; })}
    <g class="fond" style=${si(k === 7)}>${T(62, 92, 'Pas 2 points !', { s: 13 })}</g><g class="fond" style=${si(k === 8)}>${T(62, 84, 'Plus grand', { s: 13 })}${T(62, 100, 'que 30 !', { s: 13 })}</g>
    <g class="fond" style=${si(k === 9)}>${Bloc(20, 98, 96, 32, W, 16, { stroke: '#C9D6C4', 'stroke-width': 2 })}${T(68, 118.5, 'J’ai trouvé !', { s: 12.5 })}${Bloc(124, 98, 96, 32, V, 16)}${T(172, 118.5, 'Au suivant', { s: 13 })}</g>${k === 9 ? Doigt(206, 130, true) : ''}
    <g class="fond" style=${si(k === 10)}>${Tete(120, 130, pv, 1.05)}${T(120, 86, 'Trouvé !', { s: 17 })}</g>${Couronne(120, 100, k === 10)}`;
}

/** Les dix sièges. D'abord la table, puis l'écran du placeur avec ses vrais boutons. */
function dessinDix(k) {
  const N = ['Léa', 'Tom', 'Zoé'], num = [8, 2, 5], X = [48, 120, 192], C = [R, B, J], table = k < 3, fin = k === 9, rate = k === 8;
  const ordre = rate ? [1, 0, 2] : [1, 2, 0], places = k < 6 || fin ? 0 : k === 6 ? 1 : 3, choix = { 4: 1, 5: 1, 6: 2 }[k];
  return html`<g class="fond" style=${si(table)}>${Bloc(20, 6, 200, 40, E, 9)}${T(120, 22, 'Tu croises un ours !', { c: W, s: 14 })}${T(30, 39, '1 : calme', { c: J, s: 11, a: 'start' })}${T(210, 39, '10 : panique', { c: J, s: 11, a: 'end' })}</g>
    <g class="fond" style=${si(table || fin)}>${X.map((x, i) => html`${Tete(x, 122, fin ? V : C[i], 1)}${T(x, 153, N[i], { s: 12 })}`)}</g>
    ${X.map((x, i) => html`<g class="saute" style=${{ ...si(k === 1), ...en(x, 76, k === 1 ? 1 : 0.3) }}>${Bloc(-15, -15, 30, 30, W, 7)}${T(0, 7, num[i], { s: 18 })}</g>`)}
    ${Bulle(54, 78, 'AU SECOURS !', { vu: k === 2, f: R, c: W, w: 94, p: -6 })}${Bulle(134, 78, 'Tiens.', { vu: k === 2, w: 50, p: -14 })}${Bulle(196, 78, 'Oh, zut.', { vu: k === 2, w: 66 })}
    <g class="fond" style=${si(!table && !fin)}>${T(120, 16, 'Du plus petit au plus grand', { s: 13 })}${X.map((x, i) => html`${Bloc(x - 32, 24, 64, 40, 'none', 9, { stroke: '#8CA093', 'stroke-width': 2, 'stroke-dasharray': '5 4' })}${T(x, 49, i ? `${i + 1}e` : '1er', { c: '#8CA093', s: 14 })}`)}</g>
    ${N.map((n, i) => { const r = ordre.indexOf(i), la = r < places, x = la ? X[r] : X[i], y = la ? 44 : 92, pris = choix === i; return html`<g key=${n} class="bouge" style=${{ ...en(x, y), ...si(!table && !fin) }}>${Bloc(-33, -21, 66, 42, la ? (rate && r === 2 ? R : V) : pris ? E : W, 9)}${T(0, la ? -3 : 5, n, { c: (pris && !la) || (rate && r === 2) ? W : E, s: 14 })}${la ? T(0, 13, `n° ${num[i]}`, { c: rate && r === 2 ? W : E, s: 13 }) : ''}</g>`; })}
    <g class="fond" style=${si([4, 5, 6].includes(k))}>${Bloc(16, 122, 98, 30, W, 9)}${T(65, 142, 'Annuler', { s: 14 })}${Bloc(126, 122, 98, 30, V, 9)}${T(165, 142, 'Valider', { s: 14 })}</g>
    <g class="fond" style=${si([4, 5, 6].includes(k))}>${Doigt(k === 4 ? 148 : k === 5 ? 208 : 220, k === 5 ? 129 : 98, k === 5)}</g>
    <g class="fond" style=${si(rate)}>${T(120, 100, '5 vient après 8 : − 1 jeton', { c: R, s: 14 })}</g>
    <g class="fond" style=${si(fin)}>${Array.from({ length: 8 }, (_, i) => html`<circle cx=${50 + i * 20} cy="40" r="7" fill=${i < 5 ? V : 'none'} stroke=${i < 5 ? V : '#8CA093'} stroke-width="2.500" />`)}${T(120, 76, 'Il reste 5 jetons : gagné !', { s: 15 })}</g>`;
}

/** Le slalom : le doigt se pose sur la route, sur la voie où l'on veut aller. */
function dessinSlalom(k) {
  const V3 = [60, 120, 180], bus = [1, 1, 2, 0, 0][k], visee = { 1: 2, 2: 2, 3: 0 }[k], camion = (v, y) => html`<g class="bouge" style=${en(V3[v], y)}>${Bloc(-16, -14, 32, 28, R, 6)}${Bloc(-11, 4, 22, 5, E, 2)}</g>`;
  return html`${Bloc(30, 4, 180, 122, '#3D4A44', 10)}<g class="fond" style=${si(visee !== undefined)}>${Bloc(V3[visee ?? 2] - 28, 6, 56, 118, V, 8, { opacity: 0.45 })}</g><path d="M90 8v114M150 8v114" stroke=${W} stroke-width="3" stroke-dasharray="10 9" />
    ${k < 3 ? html`${camion(0, [20, 34, 100][k])}${camion(1, [20, 34, 66][k] + (k === 2 ? 34 : 0))}` : html`${camion(1, k === 3 ? 34 : 76)}${camion(2, k === 3 ? 34 : 76)}${k === 4 ? camion(1, 24) : ''}`}
    <g class="bouge" style=${en(V3[bus], 102)}>${Bloc(-16, -16, 32, 32, V, 7, { stroke: W, 'stroke-width': 2.5 })}${Bloc(-11, -11, 22, 7, E, 2)}</g>
    ${k === 3 ? Fleche(176, 66, 84, 66, true, W) : ''}<g class="fond" style=${si(k > 0 && k < 4)}>${Doigt(V3[k === 3 ? 0 : 2], k === 3 ? 62 : 56, k !== 2)}</g>`;
}

/** La valise piégée. vies : ce qu'il reste à chacun à cette image. */
function dessinValise(k) {
  const X = [32, 91, 150, 209], porte = [0, 0, 0, 1, 1, 3, 2, 2, 2, 2, 0][k], vies = k < 7 ? [2, 2, 2, 2] : k < 9 ? [2, 2, 1, 2] : k === 9 ? [2, 2, 0, 2] : [1, 0, 0, 0], boum = k === 7 || k === 9, theme = k < 8 ? 'Des fruits' : k < 10 ? 'Des marques' : '';
  return html`<g class="fond" style=${si(k < 10)}>${Bloc(66, 5, 108, 25, E, 8)}${T(120, 22, theme, { c: k === 0 || k === 8 ? J : W, s: 14 })}</g>
    ${X.map((x, i) => html`<g class="fond" style=${{ opacity: vies[i] ? 1 : 0.4 }}>${Tete(x, 108, k === 10 && i ? G : boum && i === 2 ? R : k === 10 ? V : [V, B, M, J][i], 0.92)}</g>${[0, 1].map((n) => html`<circle class="fond" cx=${x - 6 + n * 12} cy="141" r="4" fill=${n < vies[i] ? R : 'none'} stroke=${n < vies[i] ? R : '#8CA093'} stroke-width="2" />`)}`)}
    <g class="fond" style=${si(k < 10)}>${Valise(X[porte], 119, boum ? R : O, 0.82)}</g>
    <g class="fond" style=${si(k === 1)}>${T(12, 74, 'tic, tac…', { s: 15, a: 'start' })}${T(120, 50, 'Dans 18 secondes ? Dans 55 ?', { s: 13 })}</g>
    ${Bulle(48, 60, 'Pomme !', { vu: k === 2, f: V, p: -14 })}<g class="fond" style=${si(k === 3)}>${Bloc(10, 38, 92, 27, R, 8)}${T(48, 56, 'C’est dit !', { c: W, s: 14 })}${Fleche(50, 96, 72, 96, k === 3)}</g>${k === 3 ? Doigt(93, 52, true) : ''}
    ${Bulle(91, 60, 'Kiwi !', { vu: k === 4, f: V })}${Bulle(150, 60, 'Pomme !', { vu: k === 5, f: R, c: W })}<g class="fond" style=${si(k === 5)}>${Fleche(168, 96, 190, 96, k === 5)}</g>
    ${Bulle(64, 60, 'Déjà dit !', { vu: k === 6, p: -14 })}<g class="fond" style=${si(k === 6)}>${Fleche(192, 96, 170, 96, k === 6, R)}</g>
    <g class="saute" style=${{ ...si(boum), ...en(150, 59, boum ? 1 : 0.2) }}><path d="M0-34l8 18 19-9-9 19 18 8-19 7 8 19-18-9-8 19-7-19-19 8 9-18-18-8 18-8-8-18 18 8z" fill=${J} stroke=${R} stroke-width="3" transform="scale(.84)" />${T(0, 5, 'BOUM', { s: 12 })}</g>
    <g class="fond" style=${si(k === 7)}>${T(196, 66, '− 1 vie', { c: R, s: 15, a: 'start' })}</g><g class="fond" style=${si(k === 9)}>${T(196, 66, 'Salut !', { c: R, s: 14, a: 'start' })}</g>${Bulle(150, 62, 'À moi de lancer.', { vu: k === 8, w: 112 })}
    ${Couronne(32, 72, k === 10)}${Bulle(116, 44, 'Le bus est à moi !', { vu: k === 10, f: V, w: 124, p: -46 })}`;
}

/** id → [phrases courtes, une par image ; dessin(k) ; hauteur du cadre si ce n'est pas 130]. */
const DEMOS = {
  // ————— Les jeux —————
  pieges: [['Ton mot : « plage ».', 'L’autre équipe interdit des mots.', 'Fais-le deviner sans les dire.', 'Trouvé : 1 point !', 'Un mot interdit ? C’est perdu.'], (k) => html`
    ${Tete(45, 100, B)}${Tete(120, 100, k === 3 ? V : G)}${Tete(195, 100, M)}
    <g class="fond" style=${si(k < 2)}>${Bloc(62, 14, 116, 32, E, 9)}${T(120, 36, 'PLAGE', { c: V, s: 18 })}</g>
    <g class="fond" style=${si(k === 1)}>${Bloc(82, 54, 36, 18, R)}${T(100, 67, 'mer', { c: W, s: 12 })}${Bloc(124, 54, 44, 18, R)}${T(146, 67, 'sable', { c: W, s: 12 })}</g>
    ${Bulle(68, 48, 'serviette, été…', { vu: k === 2, p: -20 })}${Bulle(120, 48, 'Plage !', { vu: k === 3, f: V })}${Plus(160, 34, '+1', k === 3)}${Bulle(56, 48, 'sable…', { vu: k === 4, f: R, c: W, p: -10 })}
    <g class="saute" style=${{ ...si(k === 4), ...en(120, 42, k === 4 ? 1 : 0.4) }}><circle r="21" fill=${R} /><rect x="-13" y="-5" width="26" height="10" rx="2" fill=${W} /></g>`],
  unique: [['Le devin ne voit pas le mot.', 'Chacun écrit un indice.', 'Deux tickets pareils : déchirés !', 'Il devine avec ce qui reste.'], (k) => html`
    ${Tete(40, 100, k === 3 ? V : J)}${T(40, 60, k === 3 ? '' : '?', { s: 20 })}<g class="fond" style=${si(k < 3)}>${Bloc(102, 10, 86, 26, E, 8)}${T(145, 29, 'NEIGE', { c: V, s: 16 })}</g>
    ${Ticket(120, 62, 'froid', { vu: k > 0 && k < 3, dechire: k === 2 })}${Ticket(190, 62, 'froid', { vu: k > 0 && k < 3, dechire: k === 2 })}${Ticket(k === 3 ? 120 : 155, k === 3 ? 76 : 100, 'ski', { vu: k > 0, f: k > 1 ? V : W })}${Bulle(52, 46, 'Neige !', { vu: k === 3, f: V, p: -10 })}${Plus(190, 60, '+1', k === 3)}`],
  bac: [['Une lettre est tirée.', 'Trouve un mot par catégorie.', 'Seul à l’avoir : 2 points.', 'Même mot qu’un autre : 1 point.'], (k) => html`
    ${Bloc(14, 32, 62, 66, V, 14)}${T(45, 83, 'B', { s: 48, g: 900 })}
    ${[['Animal', 'Baleine', 2], ['Ville', 'Bordeaux', 1]].map(([c, r, n], i) => html`${T(92, 34 + i * 48, c, { a: 'start', s: 12, g: 600 })}${Bloc(90, 40 + i * 48, 106, 25, W, 7)}<g class="fond" style=${si(k > 0)}>${T(99, 57 + i * 48, r, { a: 'start', s: 14 })}</g>${Plus(212, 52 + i * 48, `+${n}`, k >= 2 + i, n === 2 ? V : J)}`)}`],
  imposteur: [['Tous au même mini-jeu.', 'Un imposteur a une aide secrète.', 'Le classement donne des points.', 'Vote : qui a triché ?'], (k) => html`
    ${[40, 93, 146, 199].map((x, i) => html`${Tete(x, 104, i === 2 && k === 3 ? R : [B, V, J, M][i], 0.9)}`)}
    <g class="fond" style=${si(k === 1)}><path d="M134 88q12-5 24 0v2q-4 6-9 2-3-2-6 0-5 4-9-2z" fill=${E} />${Bulle(146, 50, 'Pssst : l’astuce', { f: E, c: V })}</g>
    <g class="fond" style=${si(k === 0)}>${[40, 93, 146, 199].map((x) => html`${Bloc(x - 13, 34, 26, 38, E, 5)}${Bloc(x - 9, 39, 18, 26, V, 2)}`)}</g>
    <g class="fond" style=${si(k === 2)}>${[[40, '+20'], [93, '+30'], [146, '+40'], [199, '+10']].map(([x, t]) => T(x, 66, t, { s: 16 }))}</g>
    <g class="fond" style=${si(k === 3)}>${[40, 93, 199].map((x) => html`<path d=${`M${x} 60Q${(x + 146) / 2} 22 ${x < 146 ? 138 : 154} 58`} fill="none" stroke=${R} stroke-width="3.500" stroke-dasharray="6 5" stroke-linecap="round" />`)}</g>`],
  boite: [['Dans la boîte du chauffeur : 15 tickets d’or et des jetons de rôle.', 'Le chauffeur peut cacher des tickets dans sa poche.', 'La boîte passe de siège en siège. Chacun l’ouvre en secret.', 'Tu prends un jeton ? C’est ton rôle. Le modèle aide le chauffeur.', 'Tu voles des tickets ? Tu es fraudeur. Prends-en autant que tu veux.', 'La boîte revient au chauffeur. Des tickets ont disparu !', 'Il pose ses questions. Tout le monde a le droit de mentir.', 'Quand il est sûr de lui, il accuse quelqu’un.', 'C’est un innocent ? Il lui donne un joker. S’il n’en a plus, il a perdu.', 'C’est un fraudeur ? Il rend ses tickets et sort du jeu.', 'Tous les tickets retrouvés : le chauffeur et les modèles gagnent.', 'Sinon, c’est le plus gros fraudeur qui gagne !'], dessinBoite, 150],
  billet: [['Tous savent où va le bus… sauf un.', 'Posez-vous des questions.', 'Ses réponses sont louches…', 'Votez pour le démasquer !'], (k) => html`
    ${[38, 93, 148, 203].map((x, i) => html`${Tete(x, 106, i === 2 && k === 3 ? R : [B, V, J, M][i], 0.9)}`)}
    <g class="fond" style=${si(k === 0)}>${[38, 93, 203].map((x) => html`${Bloc(x - 25, 46, 50, 22, V)}${T(x, 61, 'plage', { s: 12 })}`)}${Bloc(130, 46, 36, 22, E)}${T(148, 62, '?', { c: J, s: 16 })}</g>
    ${Bulle(92, 46, 'Tu emportes quoi ?', { vu: k === 1 || k === 2, p: 0 })}${Bulle(168, 20, 'Euh… un manteau ?', { vu: k === 2, f: J, p: -16 })}
    <g class="fond" style=${si(k === 3)}>${[38, 93, 203].map((x) => html`<path d=${`M${x} 62Q${(x + 148) / 2} 24 ${x < 148 ? 140 : 156} 60`} fill="none" stroke=${R} stroke-width="3.500" stroke-dasharray="6 5" stroke-linecap="round" />`)}</g>`],
  bus: [['Le bus est caché sur la carte.', 'Ton indice : « il est en forêt ».', 'Demande aux autres : oui ou non ?', 'Trouve la bonne case en premier !'], (k) => html`
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => { const c = i % 4, l = Math.floor(i / 4), foret = [1, 5, 6, 10].includes(i); return Bloc(44 + c * 39, 10 + l * 37, 36, 34, foret ? '#3E8E2F' : ['#CDEBFF', '#F2E2A8', '#D5E0CE'][(c + l) % 3], 7, { stroke: k > 0 && foret ? E : 'none', 'stroke-width': 3 }); })}
    <g class="fond" style=${si(k >= 2)}>${Croix(101, 27)}<circle cx="140" cy="64" r="9" fill="none" stroke=${W} stroke-width="5" /></g>${k === 3 ? Bus(140, 73, 0.62) : T(140, 72, k < 2 ? '' : '', {})}${k === 2 ? Doigt(142, 70, true) : ''}`],
  cinq: [['Pour rentrer, tu dois prendre cinq bus, du plus petit numéro au plus grand.', 'Tu vois les trajets de tous les autres. Mais le tien, tu es le seul à ne pas le voir !', 'À ton tour, choisis une couleur et pioche un bus.', 'Il rejoint les autres au milieu. Prends celui que tu veux, pas forcément le tien.', 'Première question possible : « Où se place le 30 dans mon trajet ? » Entre ton 3e et ton 4e bus !', 'Deuxième question possible : « A-t-il autant de points que mon 4e bus ? »', 'Le bus que tu as utilisé quitte le milieu. Les autres ne peuvent plus le prendre.', 'On t’a répondu non ? Alors dans cette colonne, barre tous les bus à 2 points.', 'Barre aussi ceux qui sont trop petits. Il n’en reste qu’un…', 'Fini de barrer ? Touche « Au suivant ». En ligne, ça passe tout seul après 45 secondes.', 'Annonce tes cinq numéros avant les autres, et tu as gagné !'], dessinCinq, 160],
  ia: [['TURBO, l’IA du bus, a pris le volant.', 'Toi, tu vois les modules.', 'Les autres ont le manuel.', 'Parlez-vous !', 'Débranché. Au suivant !'], (k) => html`
    <g class="bouge" style=${en(k === 0 ? 120 : 62, k === 0 ? 62 : 60, k === 0 ? 1.25 : 1)}><rect x="-48" y="-40" width="96" height="66" rx="10" fill=${E} /><g class="fond" style=${si(k === 0)}><path d="M-28-22l14 7M28-22l-14 7M-20 4q20 14 40 0" fill="none" stroke=${J} stroke-width="6" stroke-linecap="round" /></g></g>
    <g class="fond" style=${si(k > 0)}>${Bloc(20, 26, 84, 54, P, 5)}${[[36, R], [53, B], [70, J]].map(([y, c], i) => html`<path d=${k === 4 && i === 1 ? `M20 ${y}h30M74 ${y}h30` : `M20 ${y}h84`} stroke=${c} stroke-width="7" />`)}</g>
    <g class="fond" style=${si(k > 1)}>${Bloc(142, 18, 78, 70, W, 5)}${T(181, 34, 'Manuel', { s: 12 })}${[44, 56, 68].map((y) => Bloc(152, y, y === 56 ? 58 : 46, 6, y === 56 && k >= 3 ? V : G, 3))}</g>
    ${k > 0 ? Tete(62, 122, B, 0.7) : ''}${k > 1 ? Tete(181, 122, V, 0.7) : ''}${Bulle(96, 14, '3 fils, un bleu', { vu: k === 3, w: 106, p: -26 })}${Bulle(176, 82, 'Coupe le bleu !', { vu: k === 3, f: V, w: 112 })}${k === 4 ? Doigt(64, 56, true) : ''}<g class="fond" style=${si(k === 4)}>${Coche(120, 52, '#1D7312', 1.5)}</g>`],
  code: [['Une serrure, 10 minutes.', 'Chacun voit un bout du code.', 'Parlez-vous !', 'Ouvert ! À la suivante.'], (k) => html`
    ${[34, 162].map((x, i) => html`${Bloc(x, 24, 44, 78, E, 9)}${Bloc(x + 5, 31, 34, 62, W, 4)}<g class="fond" style=${si(k > 0)}>${T(x + 22, 68, i ? '· · 4 2' : '7 1 · ·', { s: 12 })}</g>`)}
    <g class="bouge" style=${en(120, k === 3 ? 22 : 30)}><path d="M-13 20V4a13 13 0 0 1 26 0v16" fill="none" stroke=${E} stroke-width="6" transform=${k === 3 ? 'translate(13 0) rotate(18)' : ''} /></g>${Bloc(98, 48, 44, 38, k === 3 ? V : J, 8)}${T(120, 73, k >= 2 ? '7142' : '????', { s: 15 })}
    ${Bulle(64, 14, 'J’ai 7 et 1', { vu: k === 2, w: 78, p: -10 })}${Bulle(180, 14, 'Et moi 4, 2', { vu: k === 2, w: 80, p: 8 })}`],
  qui: [['« Qui ronflerait le plus fort ? »', 'Chacun vote en secret.', 'Comme la majorité : 1 point !'], (k) => html`
    ${Bloc(34, 8, 172, 26, E, 8)}${T(120, 26, 'Qui ronflerait le plus ?', { c: W, s: 13 })}${[45, 120, 195].map((x, i) => Tete(x, 108, i === 1 && k === 2 ? V : [B, J, M][i]))}
    <g class="fond" style=${si(k === 1)}>${[45, 120, 195].map((x) => html`${Bloc(x - 12, 52, 24, 16, W, 3)}${T(x, 64, '?', { s: 12 })}`)}</g>${T(160, 64, k === 2 ? 'Zzz…' : '', { s: 17 })}${Plus(45, 58, '+1', k === 2)}${Plus(195, 58, '+1', k === 2)}`],
  dix: [['Une question, avec une échelle de 1 à 10.', 'Chacun reçoit un numéro secret.', 'Plus ton numéro est grand, plus ta réponse est forte. Ne dis pas ton numéro !', 'Le placeur range les gens, du plus petit numéro au plus grand.', 'Il touche d’abord celui qui a le plus petit numéro, selon lui.', 'Il valide. S’il s’est trompé de bouton, il annule.', 'Le vrai numéro s’affiche. Il touche ensuite le suivant.', 'Et ainsi de suite, toujours dans l’ordre.', 'Un numéro plus petit que celui d’avant ? Un jeton perdu.', 'Encore un jeton à la fin ? Vous gagnez tous ensemble !'], dessinDix, 160],
  valise: [['Un thème s’affiche, et quelqu’un a la valise.', 'Tic, tac… Personne ne sait quand elle va exploser.', 'Tu as la valise ? Dis un mot du thème à voix haute.', 'Touche le bouton : la valise passe à ton voisin.', 'À lui de trouver un autre mot, et vite !', 'Un mot déjà dit, ou qui ne va pas ?', 'Les autres lui renvoient la valise.', 'Boum ! Celui qui la tient perd une vie.', 'Nouveau thème, et on recommence.', 'Plus de vie ? Tu descends du bus.', 'Le dernier dans le bus a gagné !'], dessinValise, 150],
  bingo: [['Regarde par la fenêtre.', 'Une vache ! Touche la case.', 'Une ligne entière : bingo !'], (k) => html`
    ${Bloc(12, 18, 98, 78, '#CDEBFF', 12, { stroke: W, 'stroke-width': 4 })}<path d="M14 76q24-18 48-8t46-4v20q0 10-10 10H24q-10 0-10-10z" fill="#7CC35A" />
    <g class="bouge" style=${{ ...en(k === 0 ? 104 : 60, 70), ...si(k > 0) }}><rect x="-17" y="-13" width="28" height="16" rx="6" fill=${W} /><circle cx="-7" cy="-6" r="4" fill=${E} /><rect x="8" y="-19" width="12" height="11" rx="4" fill=${W} /><path d="M-12 3v8M6 3v8" stroke=${E} stroke-width="3" /></g>
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const vu = [3, 5].includes(i) || (k > 0 && i === 4); return html`${Bloc(130 + (i % 3) * 33, 16 + Math.floor(i / 3) * 33, 30, 30, vu ? (k === 2 ? E : V) : W, 7)}${vu ? Coche(145 + (i % 3) * 33, 31 + Math.floor(i / 3) * 33, k === 2 ? V : E, 0.8) : ''}`; })}${k === 1 ? Doigt(180, 68, true) : ''}${T(60, 118, k === 2 ? 'BINGO !' : '', { s: 18 })}`],
  blind: [['Choisissez une playlist.', 'Écoute l’extrait.', 'Trouve le titre et l’artiste.', 'Le premier gagne un bonus.'], (k) => html`
    ${Bloc(18, 44, 92, 56, E, 12)}<circle cx="42" cy="72" r="15" fill=${V} /><circle cx="42" cy="72" r="5" fill=${E} />${Bloc(66, 54, 34, 14, J, 4)}${[0, 1, 2, 3].map((i) => html`<rect x=${66 + i * 9} y=${k === 1 ? 74 + ((i * 5) % 9) : 86} width="6" height=${k === 1 ? 18 - ((i * 5) % 9) : 6} rx="2" fill=${W} class="bouge" />`)}
    <g class="bouge" style=${{ ...en(k === 1 ? 72 : 58, k === 1 ? 22 : 40), ...si(k === 1) }}><path d="M-4 8V-10l14-3v17" fill="none" stroke=${M} stroke-width="3.500" /><circle cx="-8" cy="8" r="5" fill=${M} /><circle cx="6" cy="4" r="5" fill=${M} /></g>
    <g class="fond" style=${si(k === 0)}>${['Années 80', 'Rap', 'Dessins animés'].map((t, i) => html`${Bloc(126, 22 + i * 31, 104, 25, i === 1 ? V : W, 7)}${T(178, 39 + i * 31, t, { s: 12 })}`)}</g>${k > 0 ? Tete(178, 106, J) : ''}${Bulle(178, 46, 'Je sais !', { vu: k === 2, f: V })}${Plus(160, 48, '+1', k === 3)}${Plus(198, 48, '+1', k === 3, J)}`],
  killer: [['Tu reçois une cible et une mission.', 'Fais-la craquer, l’air de rien.', 'Elle a craqué : éliminée !', 'Tu récupères sa cible. Le dernier gagne.'], (k) => html`
    ${Tete(45, 104, V)}${Tete(120, 104, k >= 2 ? G : J)}${Tete(195, 104, M)}
    <g class="fond" style=${si(k === 0)}>${Bloc(14, 12, 150, 44, E, 9)}${T(89, 30, 'Cible : Léa', { c: V, s: 14 })}${T(89, 48, '« Fais-la bâiller »', { c: W, s: 12 })}</g>
    ${Bulle(60, 52, 'Aaaah…', { vu: k === 1, p: -14 })}${Bulle(134, 52, 'Aaaaaah !', { vu: k === 1 || k === 2, f: J, p: -14 })}
    <g class="saute" style=${{ ...si(k >= 2), ...en(120, 100, k >= 2 ? 1.5 : 0.5) }}>${Croix(0, 0, 1)}</g>
    <g class="bouge" style=${{ ...en(k === 3 ? 195 : 120, 92), ...si(k !== 2) }}><circle r="24" fill="none" stroke=${R} stroke-width="3.500" /><path d="M0-31v12M0 19v12M-31 0h12M19 0h12" stroke=${R} stroke-width="3.500" stroke-linecap="round" /></g>`],
  trajet: [['100 jetons chacun au départ.', 'Parie : on arrive à quelle heure ?', 'Jouez à autre chose en attendant.', 'À l’arrivée, on compte les jetons.'], (k) => html`
    <path d="M16 100h208" stroke=${E} stroke-width="4" stroke-linecap="round" />${Bus([46, 46, 126, 194][k], 92, 0.9)}<path d="M214 56h14l-4 7 4 7h-14z" fill=${V} /><path d="M214 100V56" stroke=${E} stroke-width="3" stroke-linecap="round" />
    <g class="fond" style=${si(k === 0 || k === 3)}>${[0, 1, 2, 3].map((i) => html`<ellipse cx=${k === 3 ? 60 : 130} cy=${50 - i * 8} rx="18" ry="7" fill=${J} stroke="#C08A1E" stroke-width="1.500" />`)}${T(k === 3 ? 108 : 178, 44, k === 3 ? '185' : '100', { s: 20 })}</g>${Bulle(80, 38, '18 h 12 !', { vu: k === 1, f: V })}${Bulle(160, 30, '18 h 40 !', { vu: k === 1, f: J })}${T(120, 42, k === 2 ? '♪  ?  ★' : '', { s: 24 })}`],

  // ————— Les mini-jeux —————
  reflexe: [['Rouge : attends…', 'Vert !', 'Tape vite !'], (k) => html`${Bloc(90, 8, 60, 110, E, 16)}<circle cx="120" cy="38" r="20" fill=${k ? '#4B5A50' : R} /><circle cx="120" cy="88" r="20" fill=${k ? V : '#4B5A50'} />${Doigt(k === 2 ? 122 : 178, k === 2 ? 88 : 92, k === 2)}`],
  chrono: [['Ouvre à 6 secondes pile.', 'Le chrono disparaît : compte !', 'Ouvre les portes !'], (k) => html`${Bloc(26, 14, 92, 102, E, 12)}${Bloc(34, 22, 76, 86, '#DDF4C6', 4)}<g><rect x="34" y="22" width="38" height="86" fill=${V} stroke=${W} stroke-width="2" class="bouge" style=${en(k === 2 ? -24 : 0, 0)} /><rect x="72" y="22" width="38" height="86" fill=${V} stroke=${W} stroke-width="2" class="bouge" style=${en(k === 2 ? 24 : 0, 0)} /></g>${T(178, 58, ['1,2 s', '· · ·', '6,0 s'][k], { s: 24 })}${Doigt(k === 2 ? 178 : 200, k === 2 ? 84 : 92, k === 2)}`],
  compte: [['Regarde bien…', 'Ils disparaissent.', 'Combien étaient-ils ?'], (k) => html`${Bloc(20, 10, 130, 110, E, 12)}<g class="fond" style=${si(k === 0)}>${[[45, 35], [80, 28], [120, 45], [60, 70], [100, 80], [130, 100], [40, 100]].map(([x, y]) => html`<circle cx=${x} cy=${y} r="8" fill=${V} />`)}</g>${T(85, 78, k ? '?' : '', { c: W, s: 40 })}${Bulle(192, 62, '7 !', { vu: k === 2, f: V })}`],
  suite: [['Les sièges s’allument…', 'Retiens l’ordre.', 'À toi : le même…', '… puis le suivant.'], (k) => html`${[0, 1, 2, 3, 4, 5].map((i) => Siege(60 + (i % 3) * 60, 38 + Math.floor(i / 3) * 56, (k === 0 && i === 1) || (k === 1 && i === 3) || (k === 2 && i === 1) || (k === 3 && i === 3) ? V : G, 1.2))}${k > 1 ? Doigt(k === 2 ? 120 : 60, k === 2 ? 36 : 92, true) : ''}`],
  paires: [['Ouvre une valise…', '… puis une autre.', 'Les mêmes : c’est une paire !'], (k) => html`${[0, 1, 2, 3, 4, 5].map((i) => { const o = (i === 0) || (i === 4 && k > 0); return html`${Valise(50 + (i % 3) * 70, 40 + Math.floor(i / 3) * 54, o ? (k === 2 ? V : J) : E, 1.1)}${o ? T(50 + (i % 3) * 70, 47 + Math.floor(i / 3) * 54, '★', { s: 18 }) : ''}`; })}${k < 2 ? Doigt(k ? 136 : 66, k ? 104 : 50, true) : ''}`],
  calcul: [['Le billet coûte 3 €.', 'On te donne 5 €.', 'Rends 2 € !'], (k) => html`${Bloc(24, 14, 88, 42, E, 9)}${T(68, 42, '3 €', { c: W, s: 22 })}<g class="fond" style=${si(k > 0)}>${Bloc(128, 14, 88, 42, V, 9)}${T(172, 42, '5 €', { s: 22 })}</g>${[1, 2, 4].map((n, i) => html`${Bloc(24 + i * 68, 74, 56, 36, k === 2 && n === 2 ? V : W, 9)}${T(52 + i * 68, 98, `${n} €`, { s: 17 })}`)}${k === 2 ? Doigt(138, 106, true) : ''}`],
  intrus: [['Un siège est d’une autre couleur.', 'Trouve-le et touche-le !'], (k) => html`${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => Siege(42 + (i % 4) * 52, 38 + Math.floor(i / 4) * 56, i === 6 ? '#6C9BF5' : B, 1.15))}${k ? Doigt(146, 94, true) : ''}`],
  klaxons: [['Vert : touche !', 'Un point.', 'Rouge : ne touche pas !'], (k) => html`${[0, 1, 2, 3, 4, 5].map((i) => Bloc(42 + (i % 3) * 54, 12 + Math.floor(i / 3) * 56, 48, 48, k < 2 && i === 1 ? V : k === 2 && i === 5 ? R : W, 12))}${T(120, 46, k < 2 ? '!' : '', { s: 26 })}${T(174, 101, k === 2 ? '✕' : '', { s: 24, c: W })}${k === 0 ? Doigt(138, 62, false) : k === 1 ? Doigt(134, 50, true) : Doigt(60, 96, false)}${Plus(196, 24, '+1', k === 1)}`],
  frein: [['Le bus roule…', 'Freine au panneau !', 'Le plus près gagne.'], (k) => html`<path d="M10 100h220" stroke=${E} stroke-width="6" stroke-linecap="round" /><path d="M168 98V34" stroke=${R} stroke-width="5" /><circle cx="168" cy="30" r="13" fill=${R} /><rect x="160" y="27" width="16" height="6" rx="1.500" fill=${W} />${Bus(k ? 130 : 46, 88)}${k === 1 ? Doigt(206, 60, true) : ''}${T(62, 44, k === 2 ? '1 m !' : '', { s: 22 })}`],
  slalom: [['Un camion arrive sur ta voie.', 'Touche la voie où tu veux aller, sur la route.', 'Ton bus y va tout de suite.', 'Tu peux aussi garder le doigt posé et glisser.', 'Et on continue, de plus en plus vite…'], dessinSlalom],
  doigts: [['Pompe !', 'Encore !', 'Le plus de coups en 8 secondes.'], (k) => html`<g class="bouge" style=${en(96, 112, [0.6, 0.8, 1][k])}><circle cy="-48" r="48" fill=${E} /><circle cy="-48" r="22" fill=${G} /></g>${Doigt(180, 72, k % 2 === 0)}${T(190, 36, [4, 19, 42][k], { s: 24 })}`],
  ordre: [['Touche le 1…', '… le 2…', '… le 3, et jusqu’à 16.'], (k) => html`${[3, 1, 5, 4, 6, 2].map((n, i) => html`${Bloc(42 + (i % 3) * 54, 12 + Math.floor(i / 3) * 56, 48, 48, n <= k + 1 ? V : W, 12)}${T(66 + (i % 3) * 54, 44 + Math.floor(i / 3) * 56, n, { s: 22 })}`)}${[Doigt(136, 50, true), Doigt(190, 100, true), Doigt(82, 50, true)][k]}`],
  estime: [['Paris – Lyon : combien de km ?', 'Dis un chiffre.', 'Le plus proche gagne.'], (k) => html`<path d="M36 70q80-50 168 0" fill="none" stroke=${E} stroke-width="4" stroke-dasharray="8 7" stroke-linecap="round" /><circle cx="36" cy="72" r="8" fill=${B} /><circle cx="204" cy="72" r="8" fill=${R} />${T(36, 98, 'Paris', { s: 14 })}${T(204, 98, 'Lyon', { s: 14 })}${Bulle(120, 80, '450 ?', { vu: k === 1, f: V, w: 60 })}<g class="fond" style=${si(k === 2)}>${T(120, 82, '465 km', { s: 20 })}${T(120, 104, 'Presque !', { s: 14, c: '#1D7312' })}</g>`],
  couleurs: [['Lis le mot sur le panneau.', 'C’est écrit « rouge ».', 'Touche le rouge, pas le bleu !'], (k) => html`${Bloc(56, 8, 128, 46, B, 10)}${T(120, 39, 'rouge', { c: W, s: 25 })}${k > 0 ? html`<path d="M88 46h64" stroke=${W} stroke-width="3" stroke-linecap="round" />` : ''}${[J, R, B, '#2FA31B'].map((c, i) => Bloc(20 + i * 52, 72, 44, 40, c, 10, { stroke: k === 2 && i === 1 ? E : 'none', 'stroke-width': 4 }))}${k === 2 ? Doigt(96, 96, true) : ''}`],
  chemin: [['Regarde bien la route.', 'Le GPS s’éteint !', 'Refais-la, du bas vers le haut.', 'Arrivé !'], (k) => html`${[0, 1, 2].map((l) => [0, 1, 2, 3].map((c) => { const bon = [2, 1, 1][l] === c, fait = bon && (k === 0 || k === 3 || (k === 2 && l === 2)); return Bloc(48 + c * 37, 10 + l * 38, 34, 34, fait ? V : W, 8); }))}${k === 2 ? Doigt(102, 104, true) : k === 3 ? Doigt(139, 28, true) : ''}`],
};

/** L'animation d'un jeu ou d'un mini-jeu, avec sa phrase. */
export function Demo({ id }) {
  const [phrases, dessin, haut = 130] = DEMOS[id], [k, aller] = useState(0), [auto, jouer] = useState(true), nb = phrases.length, i = Math.min(k, nb - 1), long = nb > 5;
  useEffect(() => { aller(0); jouer(true); }, [id]);
  useEffect(() => { if (!auto) return undefined; const t = setTimeout(() => aller((i + 1) % nb), Math.max(1900, 1100 + phrases[i].length * 42)); return () => clearTimeout(t); }, [id, i, auto]); // le temps de lire la phrase
  const tourner = (s) => { jouer(false); aller((i + s + nb) % nb); }, points = html`<div class="points" aria-hidden="true">${phrases.map((_, n) => html`<i key=${n} class=${n === i ? 'ici' : ''}></i>`)}</div>`;
  return html`<figure class="demo"><svg viewBox=${`0 0 240 ${haut}`} role="img" aria-label=${phrases.join(' ')}>${dessin(i)}</svg>
    <figcaption>${phrases.map((p, n) => html`<span key=${n} aria-hidden="true" class=${n === i ? 'ici' : ''}>${p}</span>`)}</figcaption>
    ${long ? html`<nav aria-label="Images"><button type="button" aria-label="Image précédente" onClick=${() => tourner(-1)}>‹</button>${points}<button type="button" aria-label="Image suivante" onClick=${() => tourner(1)}>›</button></nav>` : points}</figure>`;
}
export const aUneDemo = (id) => Object.hasOwn(DEMOS, id);
/** Les phrases seules, pour les tests. */
export const phrasesDe = (id) => DEMOS[id]?.[0];
export const dessinDe = (id, k) => DEMOS[id][1](k);
