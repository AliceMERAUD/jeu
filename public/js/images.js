// Icônes des jeux, et petites animations qui expliquent les règles.
// Une animation = quelques images qui tournent en boucle, comme un GIF, mais nette, légère et disponible sans réseau.
import { html, useEffect, useState } from './ui.js';

const E = '#17211B', V = '#74D124', J = '#FFD45C', R = '#CC4536', B = '#3D6FDB', M = '#A94A86', O = '#F0A860', W = '#fff', G = '#B9C7B5', P = '#F4F6F2';

// ————— Pictos des jeux —————
// Les dessins de la branche ancienne-da, avec leurs couleurs d'origine : [fond, dessin].
const ICONES = (({ E, V, J, R, B, M, O, W, G }) => ({
  pieges: [J, html`<circle cx="24" cy="24" r="15" fill=${R} /><rect x="14" y="20.500" width="20" height="7" rx="2" fill=${W} />`],
  unique: ['#CFE3FF', html`<g transform="rotate(-10 24 24)"><path d="M8 15h32v6a3.500 3.500 0 0 0 0 7v6H8v-6a3.500 3.500 0 0 0 0-7z" fill=${W} stroke=${E} stroke-width="2.500" stroke-linejoin="round" /><path d="M30 16v17" stroke=${E} stroke-width="2" stroke-dasharray="3 2.500" /><path d="M16 21l4-2.500V31" fill="none" stroke=${B} stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" /></g>`],
  bac: ['#FFE3B8', html`<rect x="11" y="9" width="26" height="31" rx="4" fill=${W} stroke=${E} stroke-width="2.500" /><path d="M17 6v6M24 6v6M31 6v6" stroke=${E} stroke-width="2.500" stroke-linecap="round" /><path d="M18 32l6-15 6 15M20.500 27h7" fill="none" stroke=${R} stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" />`],
  imposteur: ['#E3D6FF', html`<circle cx="24" cy="26" r="14" fill=${J} /><path d="M8 18q16-13 32 0l-3 3q-13-5-26 0z" fill=${E} /><path d="M11 23q13-5 26 0v3q-3 6-8 4-3-2-5-2t-5 2q-5 2-8-4z" fill=${E} /><circle cx="18.500" cy="25.500" r="2.200" fill=${W} /><circle cx="29.500" cy="25.500" r="2.200" fill=${W} /><path d="M19 35q5 3 10-1" fill="none" stroke=${E} stroke-width="2.500" stroke-linecap="round" />`],
  boite: ['#D9F3C4', html`<path d="M13 12h22v13H13z" fill=${J} stroke=${E} stroke-width="2" transform="rotate(8 24 18)" /><path d="M20 15l1.500 3 3.200.3-2.400 2.200.7 3.200-3-1.700-3 1.700.8-3.200L15.500 18.300l3-.3z" fill=${O} transform="translate(5 -1)" /><rect x="7" y="22" width="34" height="18" rx="5" fill="#2C4A38" stroke=${E} stroke-width="2.500" /><rect x="19" y="27" width="10" height="4" rx="2" fill=${W} />`],
  billet: ['#FFD9EC', html`<circle cx="24" cy="17" r="8" fill=${E} /><path d="M8 41q0-14 16-14t16 14z" fill=${E} /><path d="M21 15q0-3.500 3.200-3.500t3.200 3q0 2-2 3-1.200.7-1.200 2" fill="none" stroke=${J} stroke-width="2.400" stroke-linecap="round" /><circle cx="24.200" cy="22.300" r="1.400" fill=${J} /><path d="M29 31l10 10M39 31L29 41" stroke=${R} stroke-width="3.500" stroke-linecap="round" />`],
  bus: ['#CDEBFF', html`<path d="M5 34l12-5 14 5 12-5v10l-12 5-14-5-12 5z" fill=${G} /><path d="M24 35S11 24 11 16a13 13 0 0 1 26 0c0 8-13 19-13 19z" fill=${V} stroke=${E} stroke-width="2.500" stroke-linejoin="round" /><rect x="16.500" y="10" width="15" height="11" rx="2.500" fill=${W} stroke=${E} stroke-width="2" /><path d="M17 16h14" stroke=${E} stroke-width="1.800" /><circle cx="20" cy="21.500" r="2" fill=${E} /><circle cx="28" cy="21.500" r="2" fill=${E} />`],
  phares: ['#DCE6F2', html`<rect x="13" y="8" width="30" height="32" rx="3" fill="#1F2B24" stroke=${E} stroke-width="2.200" /><polygon points="27,14 37,14 37,24" fill=${B} /><rect x="17" y="27" width="9" height="9" fill=${R} /><path d="M4 19h28.500v17" fill="none" stroke=${J} stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round" /><circle cx="5" cy="19" r="3.500" fill=${J} stroke=${E} stroke-width="1.800" /><circle cx="32.500" cy="43" r="3.500" fill=${B} stroke=${E} stroke-width="1.800" />`],
  encheres: ['#FFEFC7', html`<rect x="4" y="36" width="24" height="7" rx="2.500" fill=${O} stroke=${E} stroke-width="2.200" /><g transform="rotate(-38 20 20)" stroke=${E} stroke-width="2.200"><rect x="17.500" y="16" width="5" height="22" rx="2" fill="#B5793A" /><rect x="9" y="7" width="22" height="11" rx="3" fill="#8C5A2B" /></g><circle cx="37" cy="33" r="8" fill=${J} stroke=${E} stroke-width="2.200" /><path d="M40 29.500q-2-1.500-4-1-3 1-3 4.500t3 4.500q2 .5 4-1M31.500 32h6M31.500 35h6" fill="none" stroke=${E} stroke-width="1.700" stroke-linecap="round" />`],
  dernier: ['#FFE3DC', html`<g stroke=${E} stroke-width="2.200"><rect x="5" y="12" width="15" height="21" rx="3" fill=${W} transform="rotate(-10 12 22)" /><rect x="16.500" y="10" width="15" height="21" rx="3" fill="#FFF1C2" /><rect x="28" y="12" width="15" height="21" rx="3" fill=${W} transform="rotate(10 35 22)" /></g><circle cx="24" cy="26" r="2" fill=${R} /><circle cx="19.500" cy="26" r="2" fill=${R} /><circle cx="28.500" cy="26" r="2" fill=${R} /><path d="M20 19h8" stroke=${E} stroke-width="2.500" stroke-linecap="round" /><path d="M6 41h36" stroke=${E} stroke-width="2.500" stroke-linecap="round" /><rect x="34" y="36" width="8" height="8" rx="2" fill=${R} />`],
  encheresduo: ['#DCE6FA', html`<g stroke=${E} stroke-width="2.200"><rect x="5" y="9" width="17" height="24" rx="3" fill=${W} /><rect x="26" y="9" width="17" height="24" rx="3" fill=${W} /></g><path d="M6.100 15V12.100a2 2 0 0 1 2-2h10.800a2 2 0 0 1 2 2V15z" fill=${B} /><path d="M27.100 15V12.100a2 2 0 0 1 2-2h10.800a2 2 0 0 1 2 2V15z" fill="#E8B820" /><g fill=${E} font-weight="800" text-anchor="middle" font-family="Figtree, system-ui, sans-serif" font-size="9"><text x="13.500" y="27">27</text><text x="34.500" y="27">27</text></g><circle cx="24" cy="38" r="7" fill=${J} stroke=${E} stroke-width="2.200" /><path d="M26.500 35.200q-1.500-1-3-.6-2.200.7-2.200 3.400t2.200 3.400q1.500.4 3-.6M20 37h4.500M20 39.200h4.500" fill="none" stroke=${E} stroke-width="1.400" stroke-linecap="round" />`],
  son: ['#FCE3EE', html`<path d="M18 33V12l17-4v20" fill="none" stroke=${E} stroke-width="2.800" stroke-linejoin="round" /><path d="M18 17l17-4" stroke=${E} stroke-width="2.800" /><ellipse cx="13.500" cy="33.500" rx="5.500" ry="4.300" fill=${M} stroke=${E} stroke-width="2.200" /><ellipse cx="30.500" cy="29" rx="5.500" ry="4.300" fill=${M} stroke=${E} stroke-width="2.200" /><circle cx="38" cy="38" r="7" fill=${J} stroke=${E} stroke-width="2.200" /><text x="38" y="41.800" text-anchor="middle" font-size="10.500" font-weight="800" fill=${E} font-family="Figtree, system-ui, sans-serif">?</text>`],
  paroles: ['#E6F0FF', html`<rect x="7" y="9" width="34" height="30" rx="6" fill=${W} stroke=${E} stroke-width="2.200" /><path d="M13 17h22M13 23h17" stroke=${E} stroke-width="2.600" stroke-linecap="round" /><path d="M13 31h5M21 31h5M29 31h5" stroke=${B} stroke-width="3" stroke-linecap="round" /><path d="M36 37l6 4-1-7" fill=${W} stroke=${E} stroke-width="2.200" stroke-linejoin="round" />`],
  mouton: ['#E3EEFF', html`<g stroke=${E} stroke-width="2.200" stroke-linejoin="round"><rect x="6" y="20" width="16" height="18" rx="4" fill=${B} /><rect x="26" y="20" width="16" height="18" rx="4" fill=${B} /><rect x="4" y="34" width="20" height="6" rx="2.500" fill=${B} /><rect x="24" y="34" width="20" height="6" rx="2.500" fill=${B} /><path d="M5 5h16v8h-9l-3 3v-3h-4zM27 5h16v8h-4v3l-3-3h-9z" fill=${W} /></g><path d="M9 9h10M29 9h10" stroke=${E} stroke-width="2" stroke-linecap="round" /><path d="M10 25h8M30 25h8" stroke=${W} stroke-width="2" stroke-linecap="round" />`],
  meuhte: ['#FFE9D6', html`<rect x="3" y="10" width="42" height="26" rx="6" fill=${V} stroke=${E} stroke-width="2.200" /><g fill=${W} stroke=${E} stroke-width="1.800"><rect x="7" y="14" width="10" height="11" rx="2" /><rect x="19" y="14" width="10" height="11" rx="2" /><rect x="31" y="14" width="10" height="11" rx="2" /></g><circle cx="12" cy="21" r="2.600" fill=${J} /><circle cx="24" cy="21" r="2.600" fill=${J} /><circle cx="36" cy="21" r="2.600" fill=${O} /><g fill=${W} stroke=${E} stroke-width="2.200"><circle cx="13" cy="37" r="4" /><circle cx="35" cy="37" r="4" /></g><path d="M8 6.500l3 3 5-5M20 6.500l3 3 5-5" fill="none" stroke=${E} stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" />`],
  arrets: ['#D6F0EE', html`<g stroke=${E} stroke-width="2.500" stroke-linejoin="round"><rect x="4.500" y="23" width="12" height="17" rx="3" fill=${W} /><rect x="18" y="15" width="12" height="25" rx="3" fill=${J} /><rect x="31.500" y="7" width="12" height="33" rx="3" fill=${V} /></g><g fill=${E} font-weight="800" text-anchor="middle" font-family="Figtree, system-ui, sans-serif"><text x="10.500" y="35" font-size="9">8</text><text x="24" y="31" font-size="9">23</text><text x="37.500" y="27" font-size="9">57</text></g>`],
  reseau: ['#E3ECFF', html`<rect x="5" y="5" width="38" height="38" rx="6" fill=${W} stroke=${E} stroke-width="2.500" /><path d="M5 24h11q8 0 8-8V5M24 43V31q0-7 7-7h12" fill="none" stroke="#56625A" stroke-width="7" /><path d="M5 24h11q8 0 8-8V5M24 43V31q0-7 7-7h12" fill="none" stroke=${J} stroke-width="1.800" stroke-dasharray="3 3" /><circle cx="35" cy="13" r="5.500" fill=${B} stroke=${W} stroke-width="2" /><circle cx="13" cy="35" r="5.500" fill=${B} stroke=${W} stroke-width="2" />`],
  cinq: ['#E9E4F8', html`<path d="M7 34h34" stroke=${E} stroke-width="3" /><g stroke=${E} stroke-width="2.500"><circle cx="7" cy="34" r="4.500" fill="#BDE89A" /><circle cx="15.500" cy="34" r="4.500" fill="#AED0F8" /><circle cx="24" cy="34" r="4.500" fill="#F6BAD6" /><circle cx="32.500" cy="34" r="4.500" fill="#FFE07F" /><circle cx="41" cy="34" r="4.500" fill="#CDBBF2" /></g><rect x="13" y="6" width="22" height="20" rx="5" fill=${E} /><text x="24" y="22" text-anchor="middle" font-size="17" font-weight="850" fill=${J}>?</text>`],
  ia: ['#FFE9A8', html`<rect x="6" y="8" width="36" height="24" rx="7" fill=${E} /><path d="M14 16l6 3M34 16l-6 3" stroke=${J} stroke-width="3.200" stroke-linecap="round" /><path d="M16 24q8 5 16 0" fill="none" stroke=${J} stroke-width="3.200" stroke-linecap="round" /><path d="M8 37h14" stroke=${R} stroke-width="4" stroke-linecap="round" /><path d="M28 39q6-8 12-2" fill="none" stroke=${R} stroke-width="4" stroke-linecap="round" /><path d="M24 34v9" stroke=${E} stroke-width="2.500" stroke-dasharray="2 3" />`],
  code: ['#FFD8D3', html`<path d="M15 22v-6a9 9 0 0 1 18 0v6" fill="none" stroke=${E} stroke-width="4" /><rect x="9" y="21" width="30" height="21" rx="5" fill=${J} stroke=${E} stroke-width="2.500" /><g fill=${E}>${[0, 1, 2, 3, 4, 5].map((i) => html`<rect x=${15 + (i % 3) * 7} y=${26 + Math.floor(i / 3) * 6.500} width="4.500" height="4.500" rx="1.200" />`)}</g>`],
  qui: ['#FFE9A8', html`<g fill=${G}><circle cx="11" cy="23" r="5" /><path d="M2 39q0-9 9-9t9 9z" /><circle cx="37" cy="23" r="5" /><path d="M28 39q0-9 9-9t9 9z" /></g><circle cx="24" cy="23" r="7" fill=${V} stroke=${E} stroke-width="2.500" /><path d="M11 41q0-11 13-11t13 11z" fill=${V} stroke=${E} stroke-width="2.500" stroke-linejoin="round" /><path d="M24 4v8M20.500 9l3.500 4 3.500-4" fill="none" stroke=${R} stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />`],
  dix: ['#D3F0E4', html`<path d="M13 8h16q4 0 4 4v17H13z" fill=${B} stroke=${E} stroke-width="2.500" stroke-linejoin="round" /><rect x="11" y="28" width="27" height="8" rx="4" fill=${B} stroke=${E} stroke-width="2.500" /><path d="M16 37v5M33 37v5" stroke=${E} stroke-width="3" stroke-linecap="round" /><circle cx="23" cy="18" r="7" fill=${W} /><path d="M20 15h6l-4 7.500" fill="none" stroke=${E} stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" />`],
  valise: ['#FFDDBB', html`<path d="M18 17v-3q0-4 4-4h4q4 0 4 4v3" fill="none" stroke=${E} stroke-width="3" /><rect x="7" y="17" width="34" height="23" rx="5" fill=${O} stroke=${E} stroke-width="2.500" /><path d="M14 18v21M34 18v21" stroke=${E} stroke-width="2" /><circle cx="24" cy="28.500" r="5.500" fill=${E} /><path d="M24 25.500v3l2 1.500" stroke=${W} stroke-width="1.800" fill="none" stroke-linecap="round" /><path d="M31 10q3-5 7-3" fill="none" stroke=${E} stroke-width="2" /><path d="M40 2v4M44 8h-3M44 3l-2.500 2.500" stroke=${R} stroke-width="2.400" stroke-linecap="round" />`],
  bingo: ['#CFEFFF', html`<rect x="7" y="7" width="34" height="34" rx="6" fill=${W} stroke=${E} stroke-width="2.500" /><path d="M18.500 8v32M29.500 8v32M8 18.500h32M8 29.500h32" stroke=${E} stroke-width="1.800" /><g fill=${V}><rect x="9" y="9" width="8.500" height="8.500" rx="2" /><rect x="19.700" y="19.700" width="8.600" height="8.600" rx="2" /><rect x="30.500" y="30.500" width="8.500" height="8.500" rx="2" /></g><path d="M11 13l2 2 3.500-4M21.700 24l2 2 3.500-4M32.500 34.500l2 2 3.500-4" fill="none" stroke=${E} stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" />`],
  blind: ['#FFD6E9', html`<rect x="5" y="19" width="38" height="21" rx="5" fill=${E} /><circle cx="14" cy="29.500" r="5.500" fill=${V} /><circle cx="14" cy="29.500" r="2" fill=${E} /><rect x="23" y="24" width="15" height="6" rx="2" fill=${J} /><path d="M24 35h3M30 35h3M36 35h2" stroke=${W} stroke-width="2.400" stroke-linecap="round" /><path d="M26 14V6l9-2v8" fill="none" stroke=${M} stroke-width="2.500" stroke-linejoin="round" /><circle cx="23.500" cy="14" r="3" fill=${M} /><circle cx="32.500" cy="12" r="3" fill=${M} />`],
  killer: ['#FFD3CC', html`<circle cx="24" cy="21" r="7" fill=${E} /><path d="M11 41q0-12 13-12t13 12z" fill=${E} /><circle cx="24" cy="24" r="15" fill="none" stroke=${R} stroke-width="3" /><path d="M24 4v9M24 35v9M4 24h9M35 24h9" stroke=${R} stroke-width="3" stroke-linecap="round" />`],
  trajet: ['#FFF0BF', html`<circle cx="19" cy="20" r="12" fill=${J} stroke=${E} stroke-width="2.500" /><path d="M19 13v14M15 17h6a2.500 2.500 0 0 1 0 5h-4" fill="none" stroke=${E} stroke-width="2.200" stroke-linecap="round" /><path d="M6 40h36" stroke=${E} stroke-width="3" stroke-linecap="round" stroke-dasharray="6 5" /><rect x="24" y="26" width="18" height="10" rx="3" fill=${V} stroke=${E} stroke-width="2" /><circle cx="29" cy="37" r="2.400" fill=${E} /><circle cx="38" cy="37" r="2.400" fill=${E} />`],
}))({ E: '#10261A', V: '#6FCF1F', J: '#FFC93C', R: '#CF2A1B', B: '#1557D6', M: '#B3176C', O: '#E8923A', W: '#fff', G: '#AFC2A6' });
export const Icone = ({ id }) => html`<svg class="icone" viewBox="0 0 48 48" aria-hidden="true" style=${{ background: ICONES[id][0] }}>${ICONES[id][1]}</svg>`;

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

/** Retrouve ton trajet. Un seul exemple du début à la fin : ton 4e bus (jaune) est le 41.
 * 0 ton trajet · 1 Léa et toi · 2 ta feuille · 3 la pioche · 4 le milieu · 5 placer OU comparer · 6-7 choix 1, placer le 30 · 8-9 choix 2, comparer au 52 · 10 au suivant · la feuille presque toute barrée · 11 trouvé */
function dessinCinq(n) {
  const k = [0, 1, 3, 5, 6, 8, 'tout', 11][n]; // les images gardées, dans la numérotation complète ci-dessus
  const C = ['#BDE89A', '#AED0F8', '#F6BAD6', '#FFE07F', '#CDBBF2'], [pv, pb, pm, pj, pl] = C, X = [32, 76, 120, 164, 208], N = [8, 19, 27, 41, 56], col = k === 2 || k === 7 || k === 9, mil = k === 4 || k === 6 || k === 8;
  const pts = (x, y, n, c = E, r = 1.9) => Array.from({ length: n }, (_, i) => html`<circle cx=${x + (i - (n - 1) / 2) * 5.5} cy=${y} r=${r} fill=${c} />`);
  const tuile = (n, e, x, y, c, o = {}) => html`<g class="bouge" style=${{ ...en(x, y), ...si(o.vu ?? true) }}>${Bloc(-19, -15, 38, 30, c, 7, o.pris ? { stroke: E, 'stroke-width': 3 } : {})}${T(0, 3, n, { s: 15 })}${pts(0, 9.5, e)}</g>`;
  const moi = (i) => (k === 'tout' ? [X[i], 74, false] : col ? [i === 3 ? 180 : X[i], 74, i === 3 && k !== 2] : [X[i], k === 0 ? 78 : k === 1 ? 118 : 46, true]);
  const LEA = [[3, pl], [14, pv], [22, pb], [35, pj], [49, pm]], TOUT = [[2, 5, 8, 11, 16, 23, 31], [6, 12, 15, 19, 22, 28, 39], [9, 17, 27, 30, 33, 44, 49], [13, 24, 35, 41, 47, 50, 58], [3, 20, 37, 45, 53, 56, 59]], TROUVES = { 2: [35], 7: [24, 35], 9: [24, 35, 47] }[k] ?? [];
  const choix = (vu, t) => html`<g class="fond" style=${si(vu)}>${Bloc(62, 3, 116, 19, E, 9.5)}${T(120, 16.5, t, { s: 11.5, c: W })}</g>`;
  return html`${X.map((_, i) => { const [x, y, vu] = moi(i); return html`<g class="bouge" style=${{ ...en(x, y), ...si(vu) }}>${Bloc(-19, -20, 38, 40, C[i], 8, { stroke: E, 'stroke-width': i === 3 && (k === 8 || col && k > 2) ? 3 : 0 })}${T(0, 4, k === 11 ? N[i] : '?', { s: 18 })}${T(0, 16, i ? `${i + 1}e` : '1er', { s: 9 })}</g>`; })}
    <g class="fond" style=${si(k === 'tout')}>${C.map((c, i) => html`${Bloc(X[i] - 19, 5, 38, 17, c, 6)}${T(X[i], 17.5, i ? `${i + 1}e` : '1er', { s: 10 })}${TOUT[i].map((x, r) => { const y = 27 + r * 19, bon = x === N[i]; return html`${Bloc(X[i] - 19, y, 38, 16, bon ? W : 'none', 5, bon ? { stroke: V, 'stroke-width': 2.5 } : {})}${T(X[i], y + 12, x, { s: 11.5, c: bon ? E : '#8CA093', g: bon ? 700 : 600 })}${bon ? '' : html`<path d=${`M${X[i] - 13} ${y + 8}h26`} stroke=${R} stroke-width="2" stroke-linecap="round" />`}`; })}`)}</g>
    <g class="fond" style=${si(k === 0)}>${T(120, 34, 'Ton trajet', { s: 14 })}${Fleche(26, 122, 214, 122)}${T(120, 145, 'du plus petit au plus grand', { s: 12, g: 550 })}</g>
    <g class="fond" style=${si(k === 1)}>${Bloc(6, 3, 228, 72, 'none', 12, { stroke: R, 'stroke-width': 2, 'stroke-dasharray': '5 4' })}
      ${T(30, 24, 'Léa', { s: 12 })}${LEA.map(([n, c], i) => html`${Bloc(56 + i * 34, 9, 29, 22, c, 5)}${T(70.5 + i * 34, 25, n, { s: 13 })}`)}
      ${T(30, 58, 'Milieu', { s: 12 })}${[[12, pb], [52, pv]].map(([n, c], i) => html`${Bloc(56 + i * 34, 43, 29, 22, c, 5)}${T(70.5 + i * 34, 59, n, { s: 13 })}`)}
      ${Bloc(128, 37, 98, 33, R, 10)}${T(177, 51, 'pas ton numéro', { s: 11.5, c: W })}${T(177, 64.5, 'de bus', { s: 11.5, c: W })}${T(120, 89, 'Ton trajet : tu ne le vois pas', { s: 12 })}</g>
    <g class="fond" style=${si(k === 2)}>${T(30, 27, 'Léa', { s: 12 })}${LEA.map(([n, c], i) => html`${Bloc(56 + i * 34, 10, 29, 22, c, 5, n === 35 ? { stroke: R, 'stroke-width': 2.5 } : {})}${T(70.5 + i * 34, 26, n, { s: 13 })}`)}${Fleche(170, 37, 116, 84, k === 2, R)}${T(170, 122, 'Un seul 35 :', { s: 13 })}${T(170, 139, 'il est à Léa', { s: 13 })}</g>
    <g class="fond" style=${si(col)}>${T(70, 46, 'Ton 4e bus', { s: 12 })}${[[24, 1], [35, 2], [41, 3], [47, 1]].map(([n, e], i) => { const y = 52 + i * 25, mort = TROUVES.includes(n), c = mort ? '#8CA093' : E, bon = k === 9 && n === 41; return html`${Bloc(30, y, 80, 22, mort ? 'none' : '#FFF4CF', 6, { stroke: bon ? V : pj, 'stroke-width': mort ? 0 : bon ? 3.5 : 2 })}${T(56, y + 16, n, { s: 14, c })}${pts(87, y + 11, e, c, 2.3)}${mort ? html`<path d=${`M40 ${y + 11}h60`} stroke=${R} stroke-width="2.500" stroke-linecap="round" />` : ''}`; })}</g>
    <g class="fond" style=${si(k === 7)}>${T(180, 122, 'Plus grand', { s: 13 })}${T(180, 139, 'que 30', { s: 13 })}</g><g class="fond" style=${si(k === 9)}>${T(180, 122, '3 points,', { s: 13 })}${T(180, 139, 'comme le 52', { s: 13 })}</g>
    ${choix(k === 6 || k === 7, 'Choix 1 : placer')}${choix(k === 8 || k === 9, 'Choix 2 : comparer')}
    <g class="fond" style=${si(k === 5)}>${Bloc(12, 74, 92, 82, W, 12)}${Bloc(136, 74, 92, 82, W, 12)}
      ${T(58, 93, 'Placer', { s: 14 })}${Bloc(31, 116, 20, 22, pm, 5)}${Bloc(65, 116, 20, 22, pj, 5)}${Fleche(58, 101, 58, 131)}${T(58, 151, 'Où va-t-il ?', { s: 10.5, g: 550 })}
      ${T(182, 93, 'Comparer', { s: 14 })}${Bloc(153, 110, 22, 26, pv, 5)}${pts(164, 129, 3, E, 1.6)}${T(164, 125, '52', { s: 10 })}${Bloc(189, 110, 22, 26, pj, 5)}${T(200, 127, '?', { s: 13 })}${T(182, 128, '=', { s: 14 })}${T(182, 151, 'Mêmes points ?', { s: 10.5, g: 550 })}
      <circle cx="120" cy="115" r="15" fill=${E} />${T(120, 119.5, 'ou', { s: 13, c: W })}</g>
    <g class="fond" style=${si(k === 3 || mil)}>${Bloc(20, 92, 200, 58, '#E9E4F8', 10)}${T(32, 106, k === 3 ? 'La pioche' : 'Le milieu', { s: 11, a: 'start' })}</g>
    ${C.map((c, i) => html`<g class="fond" style=${si(k === 3)}>${Bloc(34 + i * 36, 112, 30, 32, E, 6)}${Bloc(34 + i * 36, 109, 30, 32, c, 6)}${T(49 + i * 36, 131, '?', { s: 16 })}</g>`)}
    ${tuile(12, 1, 60, 128, pb, { vu: mil })}${tuile(52, 3, ...(k === 8 ? [164, 104] : [110, 128]), pv, { vu: mil, pris: k === 8 })}
    ${tuile(30, 2, ...(k < 4 ? [121, 128] : k === 6 ? [142, 86] : [170, 128]), pm, { vu: k === 4 || k === 6, pris: k === 6 })}
    <g class="fond" style=${si(k === 4)}>${T(170, 108, 'nouveau', { s: 10, g: 550 })}</g>${Fleche(142, 69, 142, 40, k === 6)}${k === 3 ? Doigt(134, 132, true) : ''}
    <g class="fond" style=${si(k === 8)}>${T(164, 82, '=', { s: 16 })}</g>${Bulle(209, 100, 'Oui !', { vu: k === 8, f: V, w: 46, p: -8 })}
    <g class="fond" style=${si(k === 10)}>${Bloc(20, 98, 96, 32, W, 16, { stroke: '#C9D6C4', 'stroke-width': 2 })}${T(68, 118.5, 'J’ai trouvé !', { s: 12.5 })}${Bloc(124, 98, 96, 32, V, 16)}${T(172, 118.5, 'Au suivant', { s: 13 })}</g>${k === 10 ? Doigt(206, 130, true) : ''}
    <g class="fond" style=${si(k === 11)}>${Tete(120, 130, pv, 1.05)}${T(120, 86, 'Trouvé !', { s: 17 })}</g>${Couronne(120, 100, k === 11)}`;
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
/** Sens interdit à deux. 0 vos grilles · 1 l'indice · 2 vert · 3 neutre ou interdit · 4 le but */
function dessinDuo(k) {
  const MOTS = ['plage', 'sable', 'train', 'pont', 'radio', 'été', 'pluie', 'quai', 'phare'], MOI = 'vnnxvnvnn', LUI = 'nvvnnxnvn';
  const case_ = (x, y, i, cle, o = {}) => { const c = cle[i], f = o.trouve ? V : c === 'v' ? '#EAF8DB' : c === 'x' ? '#FBE4E1' : W, b = o.trouve || c === 'v' ? V : c === 'x' ? R : '#E4E9E1'; return html`${Bloc(x, y, 30, 20, f, 5, { stroke: b, 'stroke-width': 2 })}${T(x + 15, y + 13.5, MOTS[i], { s: 8.5 })}${o.pastille ? html`<circle cx=${x + 2} cy=${y + 1} r="5" fill="#7E8A82" />${T(x + 2, y + 4, 'T', { s: 7, c: W })}` : ''}`; };
  const grille = (x0, y0, cle, o = {}) => MOTS.map((_, i) => case_(x0 + (i % 3) * 33, y0 + Math.floor(i / 3) * 23, i, cle, { trouve: o.trouves?.includes(i), pastille: o.neutre === i }));
  return html`<g class="fond" style=${si(k === 0)}>${T(64, 16, 'Toi', { s: 12 })}${grille(16, 24, MOI)}${T(176, 16, 'Léa', { s: 12 })}${grille(128, 24, LUI)}${T(120, 122, 'Chacun ses couleurs', { s: 12, g: 550 })}</g>
    <g class="fond" style=${si(k > 0)}>${T(64, 16, 'Tes couleurs', { s: 12 })}${grille(16, 24, MOI, { trouves: k >= 2 ? [0] : [], neutre: k >= 3 ? 5 : -1 })}</g>
    ${Bulle(178, 52, 'plage 2', { vu: k >= 1 && k < 4, f: J })}${T(178, 82, k === 1 ? 'Ton indice' : '', { s: 11, g: 550 })}
    <g class="fond" style=${si(k === 2)}>${T(178, 92, 'plage : vert !', { s: 12, c: '#3C7F0A' })}${T(178, 108, 'Léa continue', { s: 11, g: 550 })}</g>
    <g class="fond" style=${si(k === 3)}>${T(178, 92, 'été : neutre', { s: 12 })}${T(178, 108, 'le tour s’arrête', { s: 11, g: 550 })}${Bloc(146, 114, 64, 14, '#FBE4E1', 5, { stroke: R, 'stroke-width': 2 })}${T(178, 124.5, 'rouge : perdu', { s: 8.5 })}</g>
    ${k === 2 ? Doigt(31, 46, true) : k === 3 ? Doigt(97, 69, true) : ''}
    <g class="fond" style=${si(k === 4)}>${T(178, 60, '15 mots verts', { s: 14 })}${T(178, 78, 'en 9 tours', { s: 13 })}</g>${Couronne(178, 98, k === 4)}`;
}

/** Les arrêts dans l'ordre. 0 les numéros · 1 la pile · 2 poser · 3 trop tôt · 4 le frein · 5 les niveaux */
function dessinArrets(k) {
  const carte = (x, y, n, o = {}) => html`<g class="bouge" style=${{ ...en(x, y), ...si(o.vu ?? true) }}>${Bloc(-15, -20, 30, 40, o.f ?? W, 7, { stroke: o.b ?? E, 'stroke-width': 2.5 })}${T(0, 5, n, { s: 15, c: o.c ?? E })}${o.barre ? html`<path d="M-11 0h22" stroke=${R} stroke-width="3" stroke-linecap="round" />` : ''}</g>`;
  const coeurs = (n) => T(208, 20, '♥'.repeat(n), { s: 14, c: R, a: 'end' });
  return html`<g class="fond" style=${si(k === 0)}>${T(52, 22, 'Toi', { s: 12 })}${T(140, 22, 'Léa', { s: 12 })}${T(205, 22, 'Tom', { s: 12 })}${T(120, 118, 'Personne ne voit les numéros des autres', { s: 11, g: 550 })}</g>
    ${carte(36, 62, 23, { vu: k === 0, f: '#EAF8DB', b: V })}${carte(70, 62, 61, { vu: k === 0, f: '#EAF8DB', b: V })}${[124, 156, 194, 226].map((x) => carte(x - 8, 62, '?', { vu: k === 0, f: P }))}
    <g class="fond" style=${si(k >= 1 && k <= 4)}>${T(28, 20, 'La pile', { s: 12, a: 'start' })}${k <= 2 || k === 4 ? coeurs(3) : coeurs(2)}</g>
    ${[8, 23, 41].map((n, i) => carte(46 + i * 40, 62, n, { vu: k === 1 || k === 2 }))}${k === 1 ? Fleche(40, 100, 140, 100) : ''}
    ${carte(166, 62, 61, { vu: k === 2 || k === 3, f: k === 3 ? '#FBE4E1' : W, b: k === 3 ? R : E })}
    <g class="fond" style=${si(k === 2)}>${Bloc(100, 88, 116, 26, V, 13)}${T(146, 105.5, 'Poser mon 61', { s: 11.5 })}</g>${k === 2 ? Doigt(204, 101, true) : ''}
    <g class="fond" style=${si(k === 3)}>${T(70, 58, 'Léa avait', { s: 12 })}${T(70, 78, 'le 52 !', { s: 16, c: R })}${T(120, 116, 'Une vie en moins', { s: 12, g: 550 })}</g>
    <g class="fond" style=${si(k === 4)}>${Bloc(70, 30, 100, 26, P, 13, { stroke: E, 'stroke-width': 2 })}${T(120, 47.5, 'Frein (tous)', { s: 12 })}</g>
    ${[[60, 'Toi', 23], [120, 'Léa', 52], [180, 'Tom', 77]].map(([x, nom, n]) => html`<g class="fond" style=${si(k === 4)}>${T(x, 76, nom, { s: 11, g: 550 })}${Bloc(x - 15, 82, 30, 30, W, 7, { stroke: E, 'stroke-width': 2.5 })}${T(x, 102, n, { s: 14 })}<path d=${`M${x - 11} 97h22`} stroke=${R} stroke-width="3" stroke-linecap="round" /></g>`)}
    <g class="fond" style=${si(k === 5)}>${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => html`${Bloc(14 + (n - 1) * 27.5, 62, 22, 22, n <= 5 ? V : P, 6)}${T(25 + (n - 1) * 27.5, 77.5, n, { s: 11 })}`)}${T(120, 108, 'Niveau 5 : 5 numéros chacun', { s: 12, g: 550 })}</g>${Couronne(120, 40, k === 5)}`;
}

/** Le plan du réseau. 0 la carte · 1 les morceaux · 2 poser · 3 relier · 4 les bouts · 5 la fin */
function dessinReseau(k) {
  const X0 = 14, Y0 = 8, PAS = 28, route = '#56625A';
  const cel = (l, c) => [X0 + c * PAS, Y0 + l * PAS];
  const arret = (l, c, f, t) => { const [x, y] = cel(l, c); return html`<circle cx=${x + 7} cy=${y + 7} r="6" fill=${f} stroke=${W} stroke-width="1.500" />${T(x + 7, y + 10, t, { s: 7, c: f === J ? E : W })}`; };
  const morceau = (x, y, m, o = {}) => html`<g class="bouge" style=${{ ...en(x, y), ...si(o.vu ?? true) }}>${o.cadre ? Bloc(-1, -1, PAS, PAS, W, 4, { stroke: E, 'stroke-width': 1.5 }) : ''}<g stroke=${route} stroke-width="9">${[[1, 'M13 13V0'], [2, 'M13 13H26'], [4, 'M13 13V26'], [8, 'M13 13H0']].filter(([d]) => m & d).map(([, d]) => html`<path d=${d} />`)}</g><rect x="8.500" y="8.500" width="9" height="9" fill=${route} />${o.bout ? html`<circle cx=${o.bout[0]} cy=${o.bout[1]} r="3.500" fill=${R} stroke=${W} stroke-width="1.500" />` : ''}</g>`;
  const grille = html`${[0, 1, 2, 3].map((l) => [0, 1, 2, 3].map((c) => Bloc(cel(l, c)[0], cel(l, c)[1], PAS - 2, PAS - 2, W, 4)))}`;
  // la ligne qui relie les deux B : (0,0) → (0,1) → (1,1) → (2,1) → (2,2)
  const ligne = [[0, 0, 2], [0, 1, 12], [1, 1, 5], [2, 1, 3], [2, 2, 8]];
  const nPoses = k >= 4 ? 6 : k >= 3 ? 5 : k >= 2 ? 1 : 0;
  return html`<g class="fond" style=${si(k !== 1)}>${grille}${arret(0, 0, B, 'G')}${arret(2, 2, B, 'G')}${arret(1, 3, J, 'É')}${arret(3, 0, J, 'É')}</g>
    ${ligne.map(([l, c, m], i) => morceau(...cel(l, c), m, { vu: k !== 1 && i < nPoses }))}${morceau(...cel(3, 3), 7, { vu: k >= 4 && k !== 1, bout: [13, 2] })}
    <g class="fond" style=${si(k === 1)}>${T(120, 26, '3 lots : choisis-en un', { s: 12 })}</g>
    ${[[10, 3], [3, 7], [15, 10]].map((l, i) => html`<g class="fond" style=${si(k === 1)}>${Bloc(14 + i * 74, 38, 66, 42, i === 1 ? '#E7F7D8' : P, 9, { stroke: i === 1 ? V : G, 'stroke-width': i === 1 ? 2.5 : 1 })}</g>${l.map((m, j) => morceau(19 + i * 74 + j * 30, 46, m, { vu: k === 1, cadre: true }))}`)}
    <g class="fond" style=${si(k === 1)}>${T(120, 100, 'Chacun prend le sien', { s: 11, g: 550 })}</g>
    <g class="fond" style=${si(k === 2)}>${T(178, 36, 'Touche-le :', { s: 11.5 })}${T(178, 51, 'il tourne.', { s: 11.5, g: 500 })}${T(178, 72, 'Une autre case :', { s: 11.5 })}${T(178, 87, 'il bouge.', { s: 11.5, g: 500 })}</g>${k === 2 ? Doigt(...[X0 + 12, Y0 + 14], true) : ''}
    <g class="fond" style=${si(k === 3)}>${T(178, 48, 'Gare reliée', { s: 13, c: '#3C7F0A' })}${T(178, 66, '+6 points', { s: 15 })}</g>
    <g class="fond" style=${si(k === 4)}>${T(178, 48, 'Ce bout de route', { s: 11.5 })}${T(178, 63, 'ne mène nulle part', { s: 11.5 })}${T(178, 82, '−1 point', { s: 15, c: R })}</g>
    <g class="fond" style=${si(k === 5)}>${Bloc(132, 10, 96, 104, W, 10, { stroke: E, 'stroke-width': 1.5 })}${T(180, 30, 'Les 4 coins', { s: 12.5 })}${T(180, 45, 'une route dans', { s: 9.5, g: 500 })}${T(180, 56, 'chaque coin', { s: 9.5, g: 500 })}
      ${Bloc(140, 66, 80, 18, V, 9)}${T(180, 79, 'le 1er : +6', { s: 11 })}${Bloc(140, 89, 80, 18, P, 9, { stroke: G })}${T(180, 102, 'ensuite : +3', { s: 11 })}</g>
    <g class="fond" style=${si(k === 6)}>${T(178, 58, 'Après 12 manches', { s: 12 })}${T(178, 76, 'le meilleur gagne', { s: 12 })}</g>${Couronne(178, 30, k === 6)}`;
}

/** Le dernier arrêt, image par image : les lignes A, B, C ; Léa pose 70, toi 35. */
function dessinDernier(k) {
  const am = (n) => (n === 55 ? 7 : n % 11 === 0 ? 5 : n % 10 === 0 ? 3 : n % 5 === 0 ? 2 : 1), fonds = { 2: '#E3ECFF', 3: '#FFF1C2', 5: '#FFDDC7', 7: '#F9C9D6' };
  const carte = (n, x, y, { dos, vu = true, s = 1 } = {}) => html`<g class="bouge" style=${{ ...en(x, y, s), ...si(vu) }}>${Bloc(0, 0, 18, 26, dos ? V : fonds[am(n)] ?? W, 4, { stroke: E, 'stroke-width': 1.5 })}
    ${dos ? html`<path d="M5 8h8M5 13h8M5 18h8" stroke=${W} stroke-width="2" stroke-linecap="round" />` : html`${T(9, 13, n, { s: 9.5, g: 800 })}${Array.from({ length: am(n) }, (_, i) => html`<circle cx=${9 - (Math.min(am(n), 4) - 1) * 2 + (i % 4) * 4} cy=${18.500 + Math.floor(i / 4) * 4} r="1.400" fill=${R} />`)}`}</g>`;
  const X = (i) => 28 + i * 21, Y = [10, 46, 82], LA = [12, 30], LB = [41, 46, 50, 58, 64];
  const ramasse = k >= 3, toi = k < 2 ? [205, 64] : [X(2), Y[0]], lea = k < 3 ? [159, 64] : [X(0), Y[1]];
  return html`${['A', 'B', 'C'].map((l, i) => html`${Bloc(4, Y[i] + 3, 20, 20, ['#3C9A3C', '#3D6FDB', '#E07B22'][i], 5)}${T(14, Y[i] + 17.500, l, { s: 11, c: W, g: 800 })}${Bloc(X(5), Y[i], 18, 26, i === 1 && k < 3 ? '#FBE3DF' : P, 4)}${T(X(5) + 9, Y[i] + 17, '6', { s: 10, c: i === 1 && k < 3 ? R : '#8A968E' })}`)}
    ${LA.map((n, i) => carte(n, X(i), Y[0]))}${LB.map((n, i) => carte(n, ramasse ? 177 + i * 3 : X(i), ramasse ? 108 : Y[1], { s: ramasse ? 0.55 : 1 }))}${carte(80, X(0), Y[2])}
    ${Tete(168, 126, B, 0.62)}${Tete(214, 126, V, 0.62)}${T(168, 102, 'Léa', { s: 9, g: 600 })}${T(214, 102, 'Toi', { s: 9, g: 600 })}
    ${carte(70, ...lea, { dos: k === 0 })}${carte(35, ...toi, { dos: k === 0 })}
    <g class="fond" style=${si(k === 0)}>${T(192, 30, 'En secret…', { s: 12 })}</g>
    <g class="fond" style=${si(k === 1)}>${T(192, 24, 'On montre.', { s: 12 })}${T(192, 40, 'Le 35 d’abord', { s: 10.5, g: 500 })}</g>
    <g class="fond" style=${si(k === 2)}>${T(192, 24, '35 va', { s: 11.5 })}${T(192, 40, 'derrière 30', { s: 11.5 })}</g>
    <g class="fond" style=${si(k === 3)}>${T(194, 24, '70 : 6e carte', { s: 11 })}${T(194, 40, 'Léa ramasse', { s: 11, c: R })}</g>${Plus(214, 70, '+7', k === 3, R)}
    <g class="fond" style=${si(k === 4)}>${Bloc(150, 6, 86, 58, W, 10, { stroke: E, 'stroke-width': 1.5 })}${carte(55, 157, 22, { s: 1.15 })}${T(207, 26, 'Points', { s: 10.5 })}${T(207, 39, 'rouges :', { s: 10.5 })}${T(207, 52, 'amendes', { s: 10.5, c: R })}</g>${Couronne(214, 88, k === 4)}`;
}

/** Les enchères du dépôt, image par image : Léa, toi et Max ; les bus 3, 14 et 27. */
function dessinEncheres(k) {
  const H = [50, 120, 190], bus = (n, x, y, { s = 1, vu = true, dos } = {}) => html`<g class="bouge" style=${{ ...en(x, y, s), ...si(vu) }}>${Bloc(-15, -20, 30, 40, dos ? V : n > 20 ? '#FFE7A3' : n > 10 ? '#DDF3CB' : '#EEF0EC', 5, { stroke: E, 'stroke-width': 1.5 })}${dos ? html`<path d="M-8-6h16M-8 0h16M-8 6h16" stroke=${W} stroke-width="2.500" stroke-linecap="round" />` : T(0, 6, n, { s: 16, g: 800 })}</g>`;
  const cheque = (t, x, vu) => html`<g class="bouge" style=${{ ...en(x, 0), ...si(vu) }}>${Bloc(-26, 6, 52, 30, '#F1FAE8', 6, { stroke: '#3C7F0A', 'stroke-dasharray': '4 3', 'stroke-width': 1.5 })}${T(0, 18, 'chèque', { s: 8, c: '#3C7F0A' })}${T(0, 31, t, { s: 10.5, g: 800 })}</g>`;
  const vente = k >= 4, ou = { 3: k >= 2 && !vente ? [H[2], 80, 0.55] : vente ? [H[2], 72, 0.7] : [H[0], 28, 1], 14: k >= 3 && !vente ? [H[0], 80, 0.55] : vente ? [H[0], 72, 0.7] : [H[1], 28, 1], 27: k >= 3 && !vente ? [H[1], 80, 0.55] : vente ? [H[1], 72, 0.7] : [H[2], 28, 1] };
  return html`${H.map((x, i) => Tete(x, 112, [B, V, O][i], 0.62))}${H.map((x, i) => T(x, 129, ['Léa', 'Toi', 'Max'][i], { s: 9, g: 600 }))}
    ${[3, 14, 27].map((n) => bus(n, ou[n][0], ou[n][1], { s: ou[n][2], dos: k === 4 }))}
    ${cheque('0 €', k === 5 ? H[2] : H[0], vente)}${cheque('6 000 €', k === 5 ? H[0] : H[1], vente)}${cheque('12 000 €', k === 5 ? H[1] : H[2], vente)}
    <g class="fond" style=${si(k === 0)}>${H.map((x) => T(x, 70, '18 000 €', { s: 10, g: 600 }))}${T(120, 88, 'Les bus vont de 1 à 30', { s: 9.5, c: '#5D6B62' })}</g>
    ${Bulle(H[0], 66, '2 000 €', { vu: k === 1 })}${Bulle(H[1], 66, '4 000 €', { vu: k === 1, f: J })}
    <g class="fond" style=${si(k === 2)}>${T(H[2], 62, 'passe : gratuit', { s: 10, g: 700, c: '#3C7F0A' })}</g><g class="fond" style=${si(k === 3)}>${T(H[2], 62, 'gratuit', { s: 10, g: 700, c: '#3C7F0A' })}</g>
    <g class="fond" style=${si(k === 3)}>${T(H[0], 62, 'paie 1 000 €', { s: 10, g: 700 })}${T(H[1], 62, 'paie 4 000 €', { s: 10, g: 700, c: R })}${T(H[0], 46, 'mise 2 000 €', { s: 8.5, c: '#5D6B62' })}${T(H[1], 46, 'mise 4 000 €', { s: 8.5, c: '#5D6B62' })}</g>
    <g class="fond" style=${si(k === 4)}>${T(120, 96, 'En secret…', { s: 10, g: 600 })}${T(120, 50, 'Les chèques vont de 0 à 15 000 €', { s: 9.5, c: '#5D6B62' })}</g>
    <g class="fond" style=${si(k === 5)}>${[H[0], H[1], H[2]].map((x) => Fleche(x, 54, x, 44, true, '#3C7F0A'))}</g>${Couronne(H[1] + 22, 96, k === 5)}`;
}

/** Les enchères en duo, image par image : deux tables, une cagnotte au milieu, l'échange secret. */
function dessinEncheresDuo(k) {
  const J2 = '#E8B820', carte = (n, c, x, y, vu = true) => html`<g class="bouge" style=${{ ...en(x, y), ...si(vu) }}>${Bloc(-13, -17, 26, 34, n > 20 ? '#FFE7A3' : n > 10 ? '#DDF3CB' : '#EEF0EC', 5, { stroke: E, 'stroke-width': 1.5 })}<rect x="-12" y="-16" width="24" height="5" rx="2" fill=${c} />${T(0, 9, n, { s: 14, g: 800 })}</g>`;
  const etal = k < 3, apres = k >= 4, somme = ['36 000 €', '30 000 €', '24 000 €', '6 000 €', '6 000 €', '30 000 €'][k];
  return html`<path d="M120 22V128" stroke=${G} stroke-width="1.500" stroke-dasharray="4 4" />
    ${T(55, 14, 'table bleue', { s: 10, c: B })}${T(185, 14, 'table jaune', { s: 10, c: '#9A7400' })}
    ${carte(12, B, 38, 46, etal)}${carte(29, B, 72, 46, etal)}${carte(12, J2, 168, 46, etal)}${carte(29, J2, 202, 46, etal)}
    ${carte(15, B, 38, 46, !etal)}${carte(27, J2, 168, 46, !etal)}${carte(29, B, apres ? 202 : 72, 46, !etal)}${carte(10, J2, apres ? 72 : 202, 46, !etal)}
    ${Bloc(92, 30, 56, 32, W, 8, { stroke: E, 'stroke-width': 1.5 })}${T(120, 43, k === 5 ? 'total' : 'cagnotte', { s: 8.5, c: '#5D6B62' })}${T(120, 56, somme, { s: 10.5, g: 800 })}
    ${Tete(55, 108, V, 0.62)}${Tete(185, 108, O, 0.62)}${T(55, 128, 'Toi', { s: 9, g: 600 })}${T(185, 128, 'Léa', { s: 9, g: 600 })}
    ${Bulle(185, 76, 'mise 6 000 €', { vu: k === 1, f: J })}${Bulle(55, 76, 'Chut !', { vu: k === 2 })}${Bulle(185, 76, 'Chut !', { vu: k === 2 })}
    ${Fleche(86, 22, 154, 22, k === 3, B)}${Fleche(154, 72, 86, 72, k === 3, '#9A7400')}<g class="fond" style=${si(k === 3)}>${T(120, 88, 'un contre un', { s: 9.5, c: '#5D6B62' })}</g>
    <g class="fond" style=${si(k === 4)}>${T(185, 80, 'imbattables', { s: 10, g: 700, c: '#3C7F0A' })}${T(55, 80, 'à vendre petit', { s: 9.5, c: '#5D6B62' })}</g>
    ${Bulle(55, 76, '+9 000 €', { vu: k === 5, f: '#F1FAE8' })}${Bulle(185, 76, '+15 000 €', { vu: k === 5, f: '#F1FAE8' })}${Couronne(120, 24, k === 5)}`;
}

/** Qui a mis ce son ? : deux thèmes, des chansons, des votes. */
function dessinSon(k) {
  const theme = (x, t, c, vu = true) => html`<g class="fond" style=${si(vu)}>${Bloc(x - 52, 8, 104, 26, c, 8)}${T(x, 25, t, { s: 10.5, g: 700 })}</g>`;
  const gens = [[40, V], [96, O], [152, B], [208, M]];
  return html`${theme(66, 'Ton enfance', '#FCE3EE', k <= 1)}${theme(174, 'Un road trip', '#E6F0FF', k <= 1)}
    ${gens.map(([x, c], i) => html`${Tete(x, 104, c, 0.62)}`)}
    ${gens.map(([x], i) => html`<g key=${i} class="fond" style=${si(k === 0)}>${Bloc(x - 9, 58, 18, 18, i % 2 ? '#E6F0FF' : '#FCE3EE', 5)}${T(x, 71, i % 2 ? '2' : '1', { s: 11, g: 800 })}</g>`)}
    ${Bulle(96, 66, '♪ Ma chanson', { vu: k === 1, f: '#FCE3EE' })}
    <g class="fond" style=${si(k >= 2)}>${Bloc(78, 8, 84, 34, E, 10)}${T(120, 30, '♪ ♫ ♪', { s: 15, c: W })}</g>
    ${Bulle(40, 66, 'Léa ?', { vu: k === 2 })}${Bulle(152, 66, 'Tom ?', { vu: k === 2 })}${Bulle(208, 66, 'thème 1', { vu: k === 2 })}
    ${Plus(40, 62, '+1', k === 3)}${Plus(152, 62, '+1', k === 3)}${Plus(208, 62, '+1', k === 3)}
    ${Plus(96, 62, '+2', k === 4, J)}${T(120, 128, k === 4 ? 'Léa a été reconnue !' : '', { s: 10, c: '#5D6B62' })}`;
}

/** Les paroles du bus : le début, la suite à écrire, les jokers, les points. */
function dessinParoles(k) {
  return html`${Bloc(24, 8, 192, 92, W, 12, { stroke: E, 'stroke-width': 1.5 })}
    ${T(120, 26, 'Au clair de la lune', { s: 12 })}${T(120, 44, 'Mon ami Pierrot', { s: 12 })}
    <g class="fond" style=${si(k === 0)}>${T(120, 70, '…', { s: 20, c: B })}</g>
    <g class="fond" style=${si(k === 1 || k === 3)}>${Bloc(46, 56, 148, 26, k === 3 ? '#DDF3CB' : '#E6F0FF', 8)}${T(120, 74, 'Prête-moi ta plume', { s: 12, c: k === 3 ? '#2E6A0A' : B })}</g>
    <g class="fond" style=${si(k === 2)}>${T(120, 74, 'P____-m__ t_ p____', { s: 12.5, c: B })}${T(120, 92, 'joker : les premières lettres', { s: 9, c: '#5D6B62' })}</g>
    ${Tete(226, 116, V, 0.5)}${Bulle(178, 116, 'Joker !', { vu: k === 2, f: J })}${Plus(186, 116, '+3', k === 3)}`;
}

/** Le voisin de siège : deux voisins, la même réponse, les tickets. */
function dessinMouton(k) {
  const pareil = k !== 3;
  return html`${Bloc(56, 6, 128, 28, J, 8)}${T(120, 25, 'Un fruit jaune', { s: 13 })}
    ${Bloc(60, 96, 48, 28, B, 7)}${Bloc(132, 96, 48, 28, B, 7)}${Tete(84, 104, V, 0.55)}${Tete(156, 104, O, 0.55)}${Bloc(56, 120, 56, 7, B, 3)}${Bloc(128, 120, 56, 7, B, 3)}
    ${Bulle(84, 62, 'banane', { vu: k >= 1 })}${Bulle(156, 62, pareil ? 'banane' : 'citron', { vu: k >= 1 })}
    <g class="fond" style=${si(k === 2)}>${Plus(120, 64, '+1', k === 2)}${Bloc(176, 46, 58, 20, '#DDF3CB', 6)}${T(205, 60, 'Composter', { s: 10 })}${Bloc(176, 70, 58, 20, P, 6)}${T(205, 84, 'On continue', { s: 9.5 })}</g>
    <g class="fond" style=${si(k === 3)}>${Croix(120, 64, 1)}${T(120, 92, 'tickets envolés !', { s: 10.5, c: R, g: 750 })}</g>`;
}

/** Comme tout le bus : tout le monde répond, la majorité marque, le seul prend le strapontin. */
function dessinMeuhte(k) {
  const gens = [[34, V, 'vanille'], [92, O, 'vanille'], [150, B, 'fraise'], [208, M, 'menthe']];
  return html`${Bloc(36, 6, 168, 28, '#FFE9D6', 8)}${T(120, 25, 'Le meilleur parfum de glace', { s: 12 })}
    ${gens.map(([x, c]) => Tete(x, 112, c, 0.55))}
    ${gens.map(([x, , t], i) => Bulle(x, 66, t, { vu: k >= 1, f: k >= 2 && i < 2 ? '#DDF3CB' : W }))}
    ${Plus(34, 92, '+1', k === 2)}${Plus(92, 92, '+1', k === 2)}
    <g class="fond" style=${si(k === 3)}>${Bloc(176, 84, 64, 20, '#FFE3CC', 6)}${T(208, 98, 'strapontin', { s: 9.5, g: 700, c: '#9A4508' })}${T(120, 128, 'seul avec sa réponse', { s: 9.5, c: '#5D6B62' })}</g>`;
}

/** Les phares du dépôt, image par image : un petit dépôt de 6 × 4 cases, un bus bleu en biais et un bus rouge carré. */
function dessinPhares(k) {
  const X0 = 14, Y0 = 22, S = 20, cx = (c) => X0 + c * S + S / 2, cy = (l) => Y0 + l * S + S / 2, vus = k >= 2 && k !== 4;
  const rayon = (pts, c, vu) => html`<polyline class="fond" style=${si(vu)} points=${pts.map((p) => p.join(',')).join(' ')} fill="none" stroke=${c} stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 0" />`;
  const porte = (x, y, f, vu = true) => html`<circle class="fond" style=${si(vu)} cx=${x} cy=${y} r="5.500" fill=${f} stroke=${f === W ? '#8A968E' : E} stroke-width="1.300" />`;
  return html`${Bloc(X0 - 2, Y0 - 2, 6 * S + 4, 4 * S + 4, '#1F2B24', 4)}
    ${Array.from({ length: 24 }, (_, i) => Bloc(X0 + (i % 6) * S + 1, Y0 + Math.floor(i / 6) * S + 1, S - 2, S - 2, '#2E3D34', 2))}
    <g class="fond" style=${si(k < 2 || k === 4)}>${[[1, 1], [4, 2], [2, 3]].map(([c, l]) => T(cx(c), cy(l) + 5, '?', { s: 14, c: '#8A968E' }))}</g>
    <g class="fond" style=${si(vus)}><polygon class="bouge" style=${en(k === 6 ? 2 * S : 0, 0)} points=${`${X0 + 2 * S},${Y0} ${X0 + 3 * S},${Y0} ${X0 + 3 * S},${Y0 + S}`} fill=${B} /><rect x=${X0 + 4 * S} y=${Y0 + 2 * S} width=${S} height=${S} fill=${R} /></g>
    ${rayon([[6, cy(1)], [142, cy(1)]], J, k === 1)}${porte(6, cy(1), P, k === 1)}${porte(142, cy(1), W, k === 1)}
    ${rayon([[6, cy(0)], [cx(2), cy(0)], [cx(2), 110]], J, k === 2 || k === 5)}${porte(6, cy(0), B, k === 2 || k === 5)}${porte(cx(2), 110, B, k === 2 || k === 5)}
    ${rayon([[6, cy(0)], [cx(4), cy(0)], [cx(4), Y0 + 2 * S - 2]], J, k === 6)}${porte(6, cy(0), '#8B4FC8', k === 6)}
    <g class="fond" style=${si(k === 5 || k === 6)}>${T(X0 + 3 * S, 12, 'Ton plan secret', { s: 10.5 })}</g>
    ${rayon([[142, cy(2)], [X0 + 5 * S, cy(2)]], J, k === 3)}${porte(142, cy(2), R, k === 3)}
    <g class="fond" style=${si(k === 0)}>${T(194, 30, '4 bus cachés', { s: 11.5 })}${[[0, 164, 44], [1, 206, 44], [2, 164, 76], [3, 206, 76]].map(([p, x, y]) => html`<g transform=${`translate(${x} ${y}) scale(.42)`}>${[[[0, 0, 'C'], [1, 0, 'SO']], [[0, 0, 'SE'], [1, 0, 'SO']], [[0, 0, 'C'], [0, 1, 'C'], [1, 1, 'C']], [[0, 0, 'SO'], [0, 1, 'C'], [1, 1, 'SO']]][p].map(([a, b, t]) => (t === 'C' ? html`<rect x=${a * 40} y=${b * 40} width="40" height="40" fill=${[R, J, B, W][p]} stroke=${E} stroke-width="3" />` : html`<polygon transform=${`translate(${a * 40} ${b * 40})`} points=${{ SO: '0,0 0,40 40,40', SE: '40,0 40,40 0,40' }[t]} fill=${[R, J, B, W][p]} stroke=${E} stroke-width="3" />`))}</g>`)}</g>
    <g class="fond" style=${si(k === 1)}>${T(194, 46, 'Rien touché :', { s: 11 })}${T(194, 62, 'elle ressort en face,', { s: 10, g: 500 })}${T(194, 76, 'sans couleur', { s: 10, g: 500 })}</g>
    <g class="fond" style=${si(k === 2)}>${T(194, 46, 'En biais :', { s: 11.5 })}${T(194, 62, 'quart de tour', { s: 11.5, g: 500 })}${T(194, 84, 'Lumière bleue', { s: 10.5, c: B })}</g>
    <g class="fond" style=${si(k === 3)}>${T(194, 46, 'Côté droit :', { s: 11.5 })}${T(194, 62, 'demi-tour', { s: 11.5, g: 500 })}${T(194, 84, 'Lumière rouge', { s: 10.5, c: R })}</g>
    <g class="fond" style=${si(k === 4)}>${[[R, 0], [J, 1]].map(([f, i]) => html`<circle cx=${158 + i * 32} cy="36" r="8" fill=${f} stroke=${E} stroke-width="1.300" />`)}${T(174, 40.500, '+', { s: 12 })}${T(209, 40.500, '=', { s: 12 })}<circle cx="226" cy="36" r="8" fill=${O} stroke=${E} stroke-width="1.300" />
      ${[[R, W, '#F7A6B4'], [J, B, '#3CA03C']].map(([a, b, c], i) => html`<circle cx="158" cy=${64 + i * 26} r="8" fill=${a} stroke=${E} stroke-width="1.300" />${T(174, 68.500 + i * 26, '+', { s: 12 })}<circle cx="190" cy=${64 + i * 26} r="8" fill=${b} stroke=${E} stroke-width="1.300" />${T(209, 68.500 + i * 26, '=', { s: 12 })}<circle cx="226" cy=${64 + i * 26} r="8" fill=${c} stroke=${E} stroke-width="1.300" />`)}</g>
    <g class="fond" style=${si(k === 5 || k === 6)}>${T(194, 28, 'Vraie lumière :', { s: 10 })}<circle cx="160" cy="44" r="6" fill=${B} stroke=${E} stroke-width="1.200" />${T(170, 48, 'bleue, en bas', { s: 10, g: 550, a: 'start' })}${T(194, 74, 'Sur ton plan :', { s: 10 })}</g>
    <g class="fond" style=${si(k === 5)}>${T(156, 94, 'pareil', { s: 11, g: 650, a: 'start', c: '#3C7F0A' })}${Coche(214, 90, '#3C7F0A', 0.8)}</g>
    <g class="fond" style=${si(k === 6)}><circle cx="160" cy="90" r="6" fill="#8B4FC8" stroke=${E} stroke-width="1.200" />${T(170, 94, 'violette', { s: 11, g: 650, a: 'start', c: R })}${Croix(222, 90, 0.6)}</g>
    <g class="fond" style=${si(k === 7)}>${T(194, 56, 'Tout est coché ?', { s: 11 })}${T(194, 74, 'Propose ton plan', { s: 11, c: '#3C7F0A' })}</g>${Couronne(194, 34, k === 7)}`;
}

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
  cinq: [['Le but : retrouver tes cinq bus.', 'Chaque bus est unique : ceux de Léa et du milieu ne sont pas tes numéros de bus.', 'À ton tour, pioche un bus.', 'Puis UN seul indice : placer ou comparer.', 'Placer : le 30 va entre ton 3e et ton 4e bus.', 'Comparer : le 52 a autant de points que ton 4e bus.', 'Barre les numéros impossibles, jusqu’à un par colonne.', 'Touche « J’ai trouvé ! ». Le premier juste gagne.'], dessinCinq, 160],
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
  bingo: [['Regarde par la fenêtre, même pendant un autre jeu.', 'Une vache ! Ouvre le bingo et touche la case.', 'Une ligne entière : bingo ! Les autres valident : +5 points.', 'On continue sur la même grille : chaque nouvelle ligne est un bingo, jusqu’à l’arrivée.'], (k) => html`
    ${Bloc(12, 18, 98, 78, '#CDEBFF', 12, { stroke: W, 'stroke-width': 4 })}<path d="M14 76q24-18 48-8t46-4v20q0 10-10 10H24q-10 0-10-10z" fill="#7CC35A" />
    <g class="bouge" style=${{ ...en(k === 0 ? 104 : 60, 70), ...si(k > 0) }}><rect x="-17" y="-13" width="28" height="16" rx="6" fill=${W} /><circle cx="-7" cy="-6" r="4" fill=${E} /><rect x="8" y="-19" width="12" height="11" rx="4" fill=${W} /><path d="M-12 3v8M6 3v8" stroke=${E} stroke-width="3" /></g>
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const vu = [3, 5].includes(i) || (k > 0 && i === 4) || (k === 3 && [1, 7].includes(i)), fort = (k >= 2 && [3, 4, 5].includes(i)) || (k === 3 && [1, 7].includes(i)); return html`${Bloc(130 + (i % 3) * 33, 16 + Math.floor(i / 3) * 33, 30, 30, vu ? (fort ? E : V) : W, 7)}${vu ? Coche(145 + (i % 3) * 33, 31 + Math.floor(i / 3) * 33, fort ? V : E, 0.8) : ''}`; })}${k === 1 ? Doigt(180, 68, true) : ''}${T(60, 118, k >= 2 ? (k === 3 ? 'Encore !' : 'BINGO !') : '', { s: 18 })}${Plus(112, 108, '+5', k >= 2)}`],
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
  piegesDuo: [['À deux, vous jouez ensemble. Chacun voit ses couleurs : ses mots verts, que l’autre doit trouver.', 'Donne un indice : un seul mot et un chiffre.', 'L’autre touche les mots. Vert : bravo, il continue.', 'Neutre : le tour s’arrête. Rouge, le sens interdit : perdu !', 'Trouvez les 15 mots verts en 9 tours.'], dessinDuo, 130],
  phares: [['Quatre bus de couleur sont cachés dans le dépôt, dans le noir. Leurs formes sont connues.', 'Allume tes phares à une porte : la lumière avance tout droit.', 'Sur un côté en biais, elle tourne d’un quart de tour, et prend la couleur du bus.', 'Sur un côté droit, elle repart d’où elle vient.', 'Si elle touche plusieurs bus, leurs couleurs se mélangent. Avec du blanc, c’est plus clair.', 'Sur ton plan secret, tu places les bus où tu crois qu’ils sont. Le jeu y essaie chaque lumière vue : si elle ressort pareil, coche verte.', 'Si elle ressort ailleurs ou d’une autre couleur : croix rouge. Un de tes bus n’est pas au bon endroit.', 'Tout est coché ? Propose ton plan à ton tour. S’il est juste partout, tu gagnes !'], dessinPhares, 130],
  encheres: [['1re partie, on achète. Chacun a 18 000 €. Les bus vont de 1 à 30, et il y en a autant à vendre que de joueurs.', 'Chacun son tour : tu mises plus que la plus haute mise… ou tu passes.', 'Max passe : il prend tout de suite le plus petit bus, le 3. Il n’avait rien misé : c’est gratuit.', 'Léa passe : elle prend le 14 et paie la moitié de sa mise. Toi, le dernier, tu prends le 27 et paies toute ta mise.', '2e partie, on revend. Les chèques vont de 0 à 15 000 €. Chacun choisit en secret un de ses bus.', 'Le plus gros numéro prend le plus gros chèque. À la fin, le plus riche gagne.'], dessinEncheres, 130],
  dernier: [['Tout le monde choisit une carte en secret.', 'On les montre. Elles se rangent de la plus petite à la plus grande.', 'Chaque carte va derrière le nombre le plus proche en dessous d’elle.', 'La 6e carte d’une ligne ramasse les 5 autres, avec leurs amendes.', 'Les points rouges sont les amendes. Le moins d’amendes gagne.'], dessinDernier, 130],
  encheresduo: [['Par équipes de deux. Deux tables, les mêmes bus : un partenaire à chaque table.', 'Une seule cagnotte pour l’équipe. Si Léa mise 6 000 €, tu as 6 000 € de moins pour miser.', 'Pendant les enchères, pas un mot ! Seule la cagnotte bouge.', 'Après les enchères, l’échange secret : jusqu’à 2 bus chacun, un contre un.', 'Regroupez vos gros bus là où ils battent tout le monde.', 'Revente aux deux tables. L’équipe gagne avec sa cagnotte plus tous ses chèques.'], dessinEncheresDuo, 130],
  son: [['Deux thèmes par manche. Chacun reçoit l’un des deux, en secret.', 'Chacun choisit une chanson qui va avec son thème.', 'Les chansons passent une par une. Qui l’a choisie ? Pour quel thème ?', '1 point pour la bonne personne, 1 point pour le bon thème.', 'Si quelqu’un te reconnaît, tu gagnes 2 points.'], dessinSon, 130],
  paroles: [['Le début d’une chanson s’affiche.', 'Écris la suite des paroles.', 'Deux jokers : les premières lettres, ou un mot sur deux.', 'Tous les mots justes : 3 points. La moitié : 1 point.'], dessinParoles, 130],
  mouton: [['Ton équipier, c’est ton voisin de siège. Une question s’affiche.', 'Chacun écrit sa réponse, sans parler.', 'Pareil ! Un ticket en poche : on composte, ou on continue ?', 'Différent ? Les tickets en poche s’envolent.'], dessinMouton, 130],
  meuhte: [['Une question pour tout le bus.', 'Chacun répond en secret, comme la majorité.', 'La réponse la plus donnée : +1 pour chacun.', 'Seul avec ta réponse ? Tu prends le strapontin.'], dessinMeuhte, 130],
  arrets: [['Chacun reçoit des numéros d’arrêt secrets, de 1 à 100.', 'Sans parler, posez-les tous dans l’ordre, du plus petit au plus grand.', 'Pas de tour : pose ton plus petit numéro quand tu le sens.', 'Trop tôt ? Quelqu’un avait plus petit : une vie en moins.', 'Bloqués ? Le frein : chacun retire son plus petit numéro.', 'À chaque niveau, un numéro de plus chacun. Passez-les tous !'], dessinArrets, 130],
  reseau: [['Chacun a sa carte de la ville, avec les mêmes arrêts : 4 paires de couleurs.', 'À chaque manche, 3 lots de 2 morceaux de route. Chacun choisit le sien.', 'Pose tes 2 morceaux. Touche un morceau posé pour le tourner ou le déplacer.', 'Relie les deux arrêts de même couleur : 6 points.', 'Chaque bout de route qui ne mène nulle part coûte 1 point.', '3 objectifs communs : le premier qui en remplit un gagne 6 points, les suivants 3.', 'Après 12 manches, le meilleur réseau gagne.'], dessinReseau, 130],
  pile: [['Une valise va et vient au-dessus de la pile.', 'Touche pour la lâcher : ce qui dépasse tombe.', 'Empile-en le plus possible.'], (k) => { const c = ['#3D6FDB', '#E26E1B', '#A94A86', '#2C9440', '#CC4536']; return html`${Bloc(40, 118, 160, 4, G, 2)}${[0, 1, 2, ...(k === 2 ? [3, 4] : [])].map((i) => Bloc(80 + (i % 2) * 3, 102 - i * 16, 80 - i * 3, 14, c[i % 5], 3))}
  <g class="bouge" style=${en(k === 0 ? 40 : 92, k === 2 ? 0 : 30)}>${Bloc(0, 0, 77, 14, c[3], 3)}</g>${k === 0 ? html`${Fleche(70, 20, 30, 20)}${Fleche(150, 20, 190, 20)}` : ''}
  <g class="fond" style=${si(k === 1)}>${Bloc(160, 58, 8, 14, R, 2)}${T(195, 52, 'tombe', { s: 11, c: R })}</g>${k === 1 ? Doigt(120, 92, true) : ''}${T(200, 112, k === 2 ? '5 valises' : '', { s: 12 })}`; }],
  vitesse: [['Garde le doigt appuyé pour accélérer, lâche pour ralentir.', 'Reste dans la zone verte le plus longtemps possible.'], (k) => html`${T(120, 34, k ? '52 km/h' : '38 km/h', { s: 22, c: k ? '#3C7F0A' : R })}${Bloc(24, 48, 192, 14, P, 7)}${Bloc(112, 48, 40, 14, '#B8E68F', 7)}<g class="bouge" style=${en(k ? 134 : 100, 0)}>${Bloc(-2, 42, 5, 26, E, 2)}</g>${T(132, 80, 'zone verte', { s: 10, g: 550 })}
  ${Bloc(60, 92, 120, 30, V, 15)}${T(120, 112, 'Accélérer', { s: 13 })}${k === 0 ? Doigt(150, 110, true) : ''}`],
  lettres: [['Les lettres du panneau sont mélangées.', 'Touche-les dans l’ordre pour écrire le nom de l’arrêt.'], (k) => html`${Bloc(50, 10, 140, 36, '#1E5BB8', 6)}${T(120, 35, k ? 'PLA _ _' : '_ _ _ _ _', { s: 18, c: W })}${['A', 'E', 'P', 'G', 'L'].map((l, i) => html`${Bloc(32 + i * 36, 70, 30, 34, ['P', 'L', 'A'].includes(l) && k ? P : W, 7, { stroke: E, 'stroke-width': 2 })}${T(47 + i * 36, 93, l, { s: 16, c: ['P', 'L', 'A'].includes(l) && k ? G : E })}`)}${k ? Doigt(83, 98, true) : ''}`],
  dejavu: [['Des noms d’arrêts défilent, un par un.', 'Déjà passé ? Touche « Déjà vu ». Sinon, « Nouveau ».'], (k) => html`${Bloc(50, 10, 140, 50, '#1E5BB8', 8)}${T(120, 26, 'Prochain arrêt', { s: 10, c: W, g: 500 })}${T(120, 48, k ? 'Gare' : 'Mairie', { s: 18, c: W })}${T(120, 76, k ? 'Gare, déjà passée…' : '', { s: 11, g: 550 })}
  ${Bloc(26, 90, 90, 30, P, 15)}${T(71, 110, 'Nouveau', { s: 12 })}${Bloc(124, 90, 90, 30, V, 15)}${T(169, 110, 'Déjà vu', { s: 12 })}${k ? Doigt(184, 108, true) : ''}`],
  descendu: [['Retiens qui est assis où.', 'Les portes s’ouvrent : quelqu’un descend.', 'Touche la place de celui qui est parti.'], (k) => { const occ = [0, 2, 3, 5, 6, 9], c = ['#3D6FDB', '#E26E1B', '#A94A86', '#2C9440', '#CC4536', '#7A55D6']; return html`${Array.from({ length: 12 }, (_, s) => { const x = 40 + (s % 4) * 42, y = 12 + Math.floor(s / 4) * 38, assis = occ.includes(s) && !(k === 2 && s === 5); return html`${Bloc(x, y, 34, 32, P, 7)}${assis && k !== 1 ? html`<circle cx=${x + 17} cy=${y + 16} r="10" fill=${c[occ.indexOf(s)]} />` : ''}`; })}
  <g class="fond" style=${si(k === 1)}>${Bloc(36, 8, 172, 118, '#56625AE6', 10)}${T(120, 72, 'Arrêt…', { s: 18, c: W })}</g>${k === 2 ? Doigt(141, 66, true) : ''}`; }],
  compteur: [['Au départ, 12 passagers.', 'À chaque arrêt, certains montent, d’autres descendent.', 'Combien en reste-t-il ? Ici : 12 + 5 − 3 = 14.'], (k) => html`${Bloc(60, 14, 120, 76, k === 1 ? '#EAF8DB' : P, 14)}${T(120, 36, k === 0 ? 'Au départ' : k === 1 ? 'Arrêt 1' : 'Terminus', { s: 11, g: 550 })}${T(120, 68, k === 0 ? '12' : k === 1 ? '+5' : '?', { s: 30, c: k === 1 ? '#3C7F0A' : E })}
  ${T(120, 112, k === 1 ? 'puis −3 à l’arrêt 2' : k === 2 ? 'Réponse : 14' : 'passagers', { s: 12, g: 550 })}`],
  feux: [['Six feux t’attendent sur la route.', 'Passe au vert. Griller un rouge coûte 3 secondes.'], (k) => html`${Array.from({ length: 6 }, (_, i) => html`<circle cx=${50 + i * 28} cy="18" r="6" fill=${i < (k ? 2 : 0) ? V : G} />`)}${Bloc(96, 32, 48, 80, E, 12)}<circle cx="120" cy="54" r="14" fill=${k ? '#4B5A50' : R} /><circle cx="120" cy="90" r="14" fill=${k ? V : '#4B5A50'} />
  ${T(190, 66, k ? 'Vert : passe !' : 'Rouge : attends', { s: 12, c: k ? '#3C7F0A' : R })}${k ? Doigt(194, 90, true) : ''}`],
  tickets: [['La ligne du jour est affichée en haut.', 'Ligne 42 : laisse monter. Ligne 24 : refuse !'], (k) => html`${T(120, 20, 'Ligne du jour : 42', { s: 13 })}${Bloc(70, 32, 100, 50, '#FFF4CF', 8, { stroke: E, 'stroke-width': 2, 'stroke-dasharray': '5 4' })}${T(120, 50, 'Ticket', { s: 10, g: 550 })}${T(120, 72, k ? 'Ligne 24' : 'Ligne 42', { s: 16 })}
  ${Bloc(26, 94, 90, 28, R, 14)}${T(71, 113, 'Refuser', { s: 12, c: W })}${Bloc(124, 94, 90, 28, V, 14)}${T(169, 113, 'Laisser monter', { s: 11 })}${Doigt(k ? 76 : 176, 112, true)}`],
  horaires: [['Il est 14h41. Regarde la fiche horaire.', 'Le prochain bus ? Celui de 14h52.'], (k) => html`${T(120, 20, 'Il est 14h41', { s: 15 })}${['14h05', '14h20', '14h37', '14h52', '15h10', '15h25'].map((h, i) => html`${Bloc(28 + (i % 3) * 64, 32 + Math.floor(i / 3) * 30, 56, 24, h === '14h52' && k ? V : P, 6)}${T(56 + (i % 3) * 64, 49 + Math.floor(i / 3) * 30, h, { s: 12 })}`)}${T(120, 116, k ? 'Prochain : 14h52' : 'Lequel part ensuite ?', { s: 12, g: 550 })}`],
  lignes: [['Trois lignes passent par des arrêts différents.', 'Pour aller à la Piscine ? Touche la bonne ligne.'], (k) => html`${T(120, 18, 'Pour aller à Piscine ?', { s: 13 })}${[['A', '#3D6FDB', 'Gare · Port · Lycée'], ['B', '#E26E1B', 'Stade · Piscine · Parc'], ['C', '#A94A86', 'Mairie · Phare · Moulin']].map(([l, c, a], i) => html`${Bloc(22, 30 + i * 32, 196, 26, k && i === 1 ? '#EAF8DB' : P, 8)}${Bloc(26, 34 + i * 32, 52, 18, c, 9)}${T(52, 47 + i * 32, `Ligne ${l}`, { s: 10, c: W })}${T(84, 47 + i * 32, a, { s: 10, a: 'start', g: 550 })}`)}${k ? Doigt(200, 74, true) : ''}`],
  plaques: [['Une plaque passe très vite…', 'Retrouve-la parmi quatre presque pareilles.'], (k) => { const p = (x, y, t, ok) => html`${Bloc(x, y, 92, 24, W, 4, { stroke: ok ? V : E, 'stroke-width': ok ? 3 : 2 })}${Bloc(x, y, 10, 24, '#1E5BB8', 3)}${T(x + 50, y + 17, t, { s: 11.5 })}`; return k ? html`${p(20, 14, 'AB-123-CD', true)}${p(128, 14, 'AB-128-CD')}${p(20, 50, 'AR-123-CD')}${p(128, 50, 'AB-123-GD')}${Doigt(76, 34, true)}` : html`${p(74, 50, 'AB-123-CD')}${Fleche(40, 62, 66, 62)}${Fleche(174, 62, 200, 62)}`; }],
  sonnette: [['Le bouton d’arrêt s’allume plusieurs fois, très vite.', 'Compte les coups, puis donne le nombre.'], (k) => html`<circle cx="120" cy="56" r="38" fill=${k ? '#7A2A22' : R} stroke=${E} stroke-width="4" />${T(120, 63, 'STOP', { s: 16, c: W })}${k ? '' : html`<circle cx="120" cy="56" r="46" fill="none" stroke=${J} stroke-width="5" />`}${T(120, 118, k ? '7 coups' : 'un…  deux…  trois…', { s: 13 })}`],
  places: [['Le bus est presque plein.', 'Touche vite toutes les places libres.'], (k) => { const libres = [3, 8, 13], c = ['#3D6FDB', '#E26E1B', '#A94A86', '#2C9440', '#CC4536', '#7A55D6']; return html`${Array.from({ length: 18 }, (_, s) => { const x = 30 + (s % 6) * 31, y = 14 + Math.floor(s / 6) * 34, libre = libres.includes(s); return html`${Bloc(x, y, 27, 28, libre && k ? '#EAF8DB' : P, 6, libre && k ? { stroke: V, 'stroke-width': 2 } : {})}${libre ? '' : html`<circle cx=${x + 13.5} cy=${y + 14} r="8" fill=${c[s % 6]} />`}`; })}${k ? Doigt(137, 64, true) : ''}${T(120, 124, k ? '3 places libres' : '', { s: 11, g: 550 })}`; }],
  tri: [['Lis la ville écrite sur l’étiquette.', 'Envoie le bagage de son côté, même si la couleur trompe !'], (k) => html`${Bloc(86, 10, 68, 54, '#8C6A3F', 10)}${Bloc(108, 4, 24, 10, E, 3)}${Bloc(92, 26, 56, 20, '#E26E1B', 4)}${T(120, 41, 'Paris', { s: 13, c: W })}
  ${Bloc(24, 84, 90, 30, '#3D6FDB', 15)}${T(69, 104, '← Paris', { s: 12, c: W })}${Bloc(126, 84, 90, 30, '#E26E1B', 15)}${T(171, 104, 'Lyon →', { s: 12, c: W })}${k ? Doigt(70, 102, true) : ''}${T(200, 40, k ? '' : 'orange, mais Paris', { s: 9, g: 550 })}`],
  equilibre: [['Le bus secoue : tu penches !', 'Touche du côté opposé pour te redresser.', 'Tiens 20 secondes sans tomber.'], (k) => html`${Bloc(40, 108, 160, 6, G, 3)}<g transform=${`translate(120 108) rotate(${k === 0 ? 22 : k === 1 ? 8 : 0})`}><path d="M0 0v-40" stroke=${E} stroke-width="10" stroke-linecap="round" /><circle cy="-52" r="11" fill=${E} /></g>
  ${k === 0 ? Fleche(150, 40, 190, 40, true, R) : ''}${Bloc(10, 70, 60, 26, k === 1 ? V : P, 13)}${T(40, 88, '← Gauche', { s: 10.5 })}${Bloc(170, 70, 60, 26, P, 13)}${T(200, 88, 'Droite →', { s: 10.5 })}${k === 1 ? Doigt(52, 88, true) : ''}${T(120, 24, k === 2 ? '20,0 s debout' : '', { s: 13 })}`],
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
