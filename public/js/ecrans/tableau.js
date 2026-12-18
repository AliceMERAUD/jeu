// Le tableau de bord du pilote : un dessin par module. Rien ici ne connaît les solutions.
import { html, useEffect, useRef, useState } from '../ui.js';
import { NB_SYMBOLES } from '../jeux/modules.js';

const E = '#17211B';
export const TEINTES = { rouge: '#CF2A1B', bleu: '#1557D6', jaune: '#FFC93C', noir: '#17211B', blanc: '#FFFFFF', vert: '#3FA516' };
export const CABLES = ['blanc', 'rouge', 'bleu', 'rouge et bleu'];

// ————— Les panneaux : 5 formes × 8 dessins = 40 panneaux qui n'existent sur aucune route —————
const FORMES = [
  [html`<circle cx="24" cy="24" r="20" fill="#1557D6" stroke=${E} stroke-width="2" />`, '#fff', 0],
  [html`<path d="M24 5L45 42H3z" fill="#fff" stroke="#CF2A1B" stroke-width="5" stroke-linejoin="round" />`, E, 5],
  [html`<path d="M24 2L46 24 24 46 2 24z" fill="#FFC93C" stroke=${E} stroke-width="2.500" stroke-linejoin="round" />`, E, 0],
  [html`<rect x="5" y="5" width="38" height="38" rx="5" fill="#B3176C" stroke=${E} stroke-width="2" />`, '#fff', 0],
  [html`<path d="M16 4h16l12 12v16L32 44H16L4 32V16z" fill="#74D124" stroke=${E} stroke-width="2.500" stroke-linejoin="round" />`, E, 0],
];
const DESSINS = [
  () => html`<path d="M-10 1q5-10 10 0t10 0" />`,
  () => html`<path d="M1 0c0-3 5-3 5 1s-6 6-10 3-3-10 3-12 11 2 11 9" />`,
  () => html`<path d="M3-10L-5 1H5L-3 10" />`,
  () => html`<path d="M0 10V0L-7-9M0 0L7-9" />`,
  (c) => html`<path d="M-10 0Q0-11 10 0 0 11-10 0z" /><circle r="3" fill=${c} stroke="none" />`,
  (c) => html`<path d="M4-9a9 9 0 1 0 0 18A8 10 0 0 1 4-9z" fill=${c} stroke-width="1.500" />`,
  () => html`<path d="M-5-9V3A5.500 5.500 0 0 0 6 3V-1M2 2L6-2 10 2" />`,
  (c) => html`<g fill=${c} stroke="none"><circle cy="-6" r="3.200" /><circle cx="-6.500" cy="5" r="3.200" /><circle cx="6.500" cy="5" r="3.200" /></g>`,
];
export function Panneau({ s }) {
  const [forme, c, y] = FORMES[Math.floor(s / 8) % 5];
  return html`<svg class="panneau-ia" viewBox="0 0 48 48" aria-hidden="true">${forme}<g transform=${`translate(24 ${24 + y}) scale(${y ? 0.78 : 1})`} fill="none" stroke=${c} stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round">${DESSINS[s % 8](c)}</g></svg>`;
}
export const nomPanneau = (s) => `${['rond', 'triangle', 'losange', 'carré', 'octogone'][Math.floor(s / 8) % 5]}, ${['vague', 'spirale', 'éclair', 'fourche', 'œil', 'lune', 'crochet', 'trois points'][s % 8]}`;
if (FORMES.length * DESSINS.length !== NB_SYMBOLES) throw new Error('Il manque des panneaux.');

// ————— Plans du GPS : avec les murs pour les guides, sans pour le pilote —————
export function Plan({ t, reperes, murs, pos, but }) {
  const c = 20, xy = (i) => [(i % t) * c + c / 2, Math.floor(i / t) * c + c / 2], w = t * c;
  return html`<svg class="plan-ia" viewBox=${`-9 -9 ${w + 12} ${w + 12}`} role="img" aria-label=${murs ? 'Plan avec les murs' : 'Carte du GPS'}>
    ${Array.from({ length: t }, (_, i) => html`<text x=${i * c + c / 2} y="-2.500">${'ABCDEF'[i]}</text><text x="-5" y=${i * c + c / 2 + 2.5}>${i + 1}</text>`)}
    <rect width=${w} height=${w} rx="2" fill="#fff" stroke=${E} stroke-width="2.500" />
    ${Array.from({ length: t * t }, (_, i) => html`<circle cx=${xy(i)[0]} cy=${xy(i)[1]} r="1.500" fill="#AFC2A6" />`)}
    ${reperes.map((r) => html`<circle cx=${xy(r)[0]} cy=${xy(r)[1]} r="7.500" fill="none" stroke="#B3176C" stroke-width="3" />`)}
    ${murs && Array.from({ length: t * t }, (_, i) => { const [x, y] = xy(i), h = c / 2; return html`${i % t < t - 1 && murs(i, i + 1) && html`<path d=${`M${x + h} ${y - h}v${c}`} stroke=${E} stroke-width="3" stroke-linecap="round" />`}${i + t < t * t && murs(i, i + t) && html`<path d=${`M${x - h} ${y + h}h${c}`} stroke=${E} stroke-width="3" stroke-linecap="round" />`}`; })}
    ${but !== undefined && html`<path transform=${`translate(${xy(but).join(' ')})`} d="M-3.500 6.500v-13l9 4-9 4" fill="#CF2A1B" stroke=${E} stroke-linejoin="round" />`}
    ${pos !== undefined && html`<g class="bouge" style=${{ transform: `translate(${xy(pos)[0]}px, ${xy(pos)[1]}px)` }}><rect x="-6.500" y="-5" width="13" height="9" rx="2" fill="#74D124" stroke=${E} /><path d="M-4.500-3h9v3h-9z" fill=${E} /><circle cx="-3.500" cy="4.500" r="1.800" fill=${E} /><circle cx="3.500" cy="4.500" r="1.800" fill=${E} /></g>`}
  </svg>`;
}

// ————— Un composant par module : d = ce que le serveur montre, jouer(action) —————
const Fil = ({ c, coupe, deux }) => html`<svg viewBox="0 0 200 30" preserveAspectRatio="none" aria-hidden="true">${[[E, 13], [c, 9]].map(([s, w]) => html`<path d=${coupe ? 'M0 15C30 8 50 22 82 12M118 20C150 10 170 22 200 15' : 'M0 15C50 2 130 28 200 15'} fill="none" stroke=${s} stroke-width=${w} />`)}${deux && html`<path d=${coupe ? 'M0 15C30 8 50 22 82 12M118 20C150 10 170 22 200 15' : 'M0 15C50 2 130 28 200 15'} fill="none" stroke=${deux} stroke-width="9" stroke-dasharray="14 14" />`}</svg>`;

const Fils = ({ d, jouer }) => html`<p class="consigne-ia">Touche un fil pour le couper.</p><ol class="fils-ia">${d.fils.map((c, i) => html`<li key=${i}><button type="button" disabled=${d.coupes.includes(i)} aria-label=${`Fil ${i + 1}, ${c}`} onClick=${() => jouer({ i })}><span>${c}</span><${Fil} c=${TEINTES[c]} coupe=${d.coupes.includes(i)} /></button></li>`)}</ol>`;

function Leviers({ d, jouer, note }) {
  const [x, mettre] = note('leviers', d.depart);
  return html`<p class="consigne-ia">Règle tous les leviers, puis valide.</p>
    <div class="leviers-ia" style=${{ '--n': d.couleurs.length }}>${d.couleurs.map((c, i) => html`<button key=${i} type="button" role="switch" aria-checked=${x[i]} aria-label=${`Levier ${i + 1}, ${c}`} onClick=${() => mettre(x.map((y, k) => (k === i ? !y : y)))}><span class="rail"><i style=${{ background: TEINTES[c] }}></i></span><b>${c}</b><small>${x[i] ? 'en haut' : 'en bas'}</small></button>`)}</div>
    <button class="principal large" onClick=${() => jouer({ valeur: x })}>Valider les leviers</button>`;
}

const Panneaux = ({ d, jouer }) => html`<p class="consigne-ia">Touche les quatre panneaux dans le bon ordre.</p><div class="panneaux-ia">${d.boutons.map((s, i) => html`<button key=${i} type="button" disabled=${d.faits.includes(s)} aria-label=${nomPanneau(s)} onClick=${() => jouer({ i })}><${Panneau} s=${s} />${d.faits.includes(s) && html`<b>${d.faits.indexOf(s) + 1}</b>`}</button>`)}</div>`;

const Soute = ({ d, jouer }) => html`<p class="consigne-ia">Charge les valises dans le bon ordre.</p><div class="soute-ia">${d.valises.map((v, i) => html`<button key=${i} type="button" class=${v.c} disabled=${d.faits.includes(i)} aria-label=${`Valise ${v.c}, étiquette ${v.e}, ${v.kg} kilos`} onClick=${() => jouer({ i })}><i style=${{ background: TEINTES[v.c] }}><strong>${v.e}</strong></i><b>${v.kg} kg</b><small>${d.faits.includes(i) ? `n° ${d.faits.indexOf(i) + 1}` : v.c}</small></button>`)}</div>`;

/** Appui bref ou long. Sur un seul téléphone (verrou), le bouton reste enfoncé tout seul : il faut le temps de passer le manuel.
 * Le doigt levé est aussi guetté sur toute la page : sur certains téléphones, le bouton le rate (appui long qui sélectionne le texte, écran redessiné). */
function Bouton({ d, jouer, affiche, verrou }) {
  const appui = useRef(null), guet = useRef(null), [bas, enfoncer] = useState(false), tenu = d.tenu;
  const arreterGuet = () => { if (guet.current) { removeEventListener('pointerup', guet.current); removeEventListener('pointercancel', guet.current); removeEventListener('touchend', guet.current); guet.current = null; } };
  useEffect(() => () => { clearTimeout(appui.current?.t); arreterGuet(); }, []);
  const presser = (e) => {
    e.preventDefault();
    if (appui.current) return;
    enfoncer(true);
    appui.current = { tenu: !!tenu, deja: !!tenu };
    if (!tenu) appui.current.t = setTimeout(() => { if (appui.current) { appui.current.tenu = true; jouer({ geste: 'tenir' }); } }, 500);
    arreterGuet();
    guet.current = (ev) => (ev.type === 'pointercancel' ? perdu() : lacher());
    addEventListener('pointerup', guet.current); addEventListener('pointercancel', guet.current); addEventListener('touchend', guet.current);
  };
  const lacher = () => {
    const a = appui.current;
    arreterGuet();
    if (!a) return;
    clearTimeout(a.t); appui.current = null; enfoncer(false);
    if (!a.tenu) jouer({ geste: 'bref' }); else if (!verrou || a.deja) jouer({ geste: 'relacher', affiche: affiche() });
  };
  // Appel entrant, doigt glissé : on ne compte pas d'erreur. S'il était déjà tenu, il reste enfoncé : on le touche pour le relâcher.
  const perdu = () => { arreterGuet(); clearTimeout(appui.current?.t); appui.current = null; enfoncer(false); };
  return html`<p class=${'consigne-ia' + (tenu && !bas ? ' enfonce' : '')}>${tenu ? (bas ? 'Regarde la lumière, et lâche au bon moment.' : 'Il reste enfoncé. Touche-le une fois pour le relâcher, au bon moment.') : 'Un appui bref, ou garder le doigt dessus ? Demande.'}</p>
    <div class="zone-bouton"><button type="button" class=${`bouton-ia${bas || tenu ? ' bas' : ''}`} style=${{ background: TEINTES[d.couleur], color: ['jaune', 'blanc'].includes(d.couleur) ? E : '#fff' }} aria-label=${`Bouton ${d.couleur}, ${d.mot}${tenu && !bas ? ', enfoncé' : ''}`}
      onPointerDown=${(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* pas grave */ } presser(e); }} onPointerUp=${lacher} onPointerCancel=${perdu} onContextMenu=${(e) => e.preventDefault()}
      onKeyDown=${(e) => { if ([' ', 'Enter'].includes(e.key) && !e.repeat) presser(e); }} onKeyUp=${(e) => { if ([' ', 'Enter'].includes(e.key)) lacher(); }}>${d.mot}</button>
      <div class="bande-ia" style=${{ background: tenu ? TEINTES[tenu] : '#52645A' }}></div></div>
    <p class="etat-ia">${tenu ? html`Lumière : <b>${tenu}</b>` : html`Bouton <b>${d.couleur}</b>, lumière éteinte`}</p>`;
}

function Girouette({ d, jouer, note }) {
  const [x, mettre] = note('girouette', d.colonnes.map(() => 0)), tourner = (i, s) => mettre(x.map((y, k) => (k === i ? (y + s + d.colonnes[i].length) % d.colonnes[i].length : y)));
  return html`<p class="consigne-ia">Fais tourner les lettres pour écrire la destination.</p>
    <div class="girouette-ia">${d.colonnes.map((c, i) => html`<div key=${i}><button type="button" aria-label=${`Colonne ${i + 1}, lettre d’avant`} onClick=${() => tourner(i, -1)}>▲</button><strong>${c[x[i]]}</strong><button type="button" aria-label=${`Colonne ${i + 1}, lettre d’après`} onClick=${() => tourner(i, 1)}>▼</button></div>`)}</div>
    <button class="principal large" onClick=${() => jouer({ valeur: x.map((k, i) => d.colonnes[i][k]).join('') })}>Afficher cette destination</button>`;
}

function Clignotants({ d, jouer }) {
  const [allume, allumer] = useState(null), pause = useRef(0);
  useEffect(() => { // la suite rejoue en boucle, et se tait un moment quand le pilote touche une couleur
    let k = -2, t;
    const tour = () => {
      if (Date.now() < pause.current) { k = -2; allumer(null); t = setTimeout(tour, 300); return; }
      k++;
      if (k > d.suite.length * 2 + 2) k = -1;
      allumer(k >= 0 && k % 2 === 0 ? d.suite[k / 2] ?? null : null);
      t = setTimeout(tour, k >= 0 && k % 2 === 0 ? 600 : 280);
    };
    tour();
    return () => clearTimeout(t);
  }, [d.suite.join()]);
  return html`<p class="consigne-ia">Regarde la suite, puis touche les bonnes couleurs. Ce ne sont pas les mêmes !</p>
    <div class="feux-ia">${['rouge', 'bleu', 'vert', 'jaune'].map((c) => html`<button key=${c} type="button" class=${allume === c ? 'allume' : ''} style=${{ '--c': TEINTES[c] }} onClick=${() => { pause.current = Date.now() + 2500; allumer(null); jouer({ c }); }}>${c}</button>`)}</div>
    <p class="etat-ia">Suite de ${d.suite.length} sur ${d.total}${d.saisie ? ` : ${d.saisie} touchée${d.saisie > 1 ? 's' : ''}` : ''}</p>`;
}

function Composteur({ d, jouer, note }) {
  const [x, mettre] = note('composteur', '');
  return html`<p class="consigne-ia">Calcule les trois chiffres à composter.</p><p class="ticket-ia">Ticket <strong>${d.ticket}</strong></p>
    <div class="cases-ia" aria-live="polite">${[0, 1, 2].map((i) => html`<span key=${i}>${x[i] ?? ''}</span>`)}</div>
    <div class="pave-ia">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => html`<button key=${n} type="button" disabled=${x.length > 2} onClick=${() => mettre(x + n)}>${n}</button>`)}</div>
    <div class="duo"><button class="simple" disabled=${!x} onClick=${() => mettre(x.slice(0, -1))}>Effacer</button><button class="principal" disabled=${x.length < 3} onClick=${() => { jouer({ valeur: x }); mettre(''); }}>Composter</button></div>`;
}

const Annonces = ({ d, jouer }) => html`<ol class="etapes-ia"><li>Épelle à ton guide le mot de l’écran noir.</li><li>Il te demande le mot d’un de tes boutons : épelle-le, sans appuyer.</li><li>Il te lit une liste. Appuie sur le premier mot que tu as.</li></ol>
  <p class="led-ia grand">${d.affiche}</p>
  <div class="annonces-ia">${d.boutons.map((m, i) => html`<button key=${m} type="button" onClick=${() => jouer({ i })}>${m}</button>`)}</div><p class="etat-ia">Annonce ${d.etape + 1} sur ${d.total}${d.etape ? '. Tous les mots ont changé, on recommence.' : ''}</p>`;

const Gps = ({ d, jouer }) => html`<p class="consigne-ia">Amène le bus au drapeau. Tu ne vois pas les murs, et les toucher est une erreur.</p><${Plan} ...${d} />
  <div class="croix-ia">${[['haut', '▲'], ['gauche', '◀'], ['droite', '▶'], ['bas', '▼']].map(([sens, f]) => html`<button key=${sens} type="button" class=${sens} aria-label=${sens} onClick=${() => jouer({ sens })}>${f}</button>`)}</div>`;

const Sieges = ({ d, jouer }) => html`<p class="consigne-ia">Retiens la position et le numéro de chaque siège touché. Une erreur : retour à l’étape 1.</p><p class="led-ia grand">${d.affiche}</p>
  <div class="sieges-ia">${d.boutons.map((n, i) => html`<button key=${i} type="button" aria-label=${`Position ${i + 1}, siège numéro ${n}`} onClick=${() => jouer({ i })}>${n}</button>`)}</div><p class="etat-ia">Étape ${d.etape + 1} sur ${d.total}</p>`;

export const Etoile = () => html`<svg class="signe-ia" viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-10l3 6.500 7 .8-5.200 4.800L6.300 9 0 5.500-6.300 9l1.500-6.900L-10-2.700l7-.8z" fill=${E} /></svg>`;
export const Lampe = ({ on }) => html`<svg class="signe-ia" viewBox="-12 -12 24 24" aria-hidden="true"><circle r="8" fill=${on ? '#FFC93C' : '#B9C6B1'} stroke=${E} stroke-width="2.500" />${on && html`<circle r="3.500" fill="#fff" />`}</svg>`;
const SIGNES = ['', ', étoile', ', lampe allumée', ', étoile et lampe allumée'];
const Cables = ({ d, jouer }) => html`<p class="consigne-ia">Coupe tous les câbles qu’il faut, et seulement ceux-là.</p><ol class="fils-ia cables">${d.cables.map((c, i) => html`<li key=${i}><button type="button" disabled=${d.coupes.includes(i)} aria-label=${`Câble ${i + 1}, ${CABLES[c.couleur]}${SIGNES[c.signe]}`} onClick=${() => jouer({ i })}>${c.signe % 2 ? html`<${Etoile} />` : html`<i class="signe-ia"></i>`}<${Fil} c=${[TEINTES.blanc, TEINTES.rouge, TEINTES.bleu, TEINTES.rouge][c.couleur]} deux=${c.couleur === 3 && TEINTES.bleu} coupe=${d.coupes.includes(i)} /><${Lampe} on=${c.signe > 1} /></button></li>`)}</ol>
  <p class="etat-ia">À gauche, une étoile ou rien. À droite, une lampe.</p>`;

const calme = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
function Phares({ d, jouer }) {
  const [on, allumer] = useState(false), [ou, aller] = useState(-1), fixe = calme();
  useEffect(() => {
    if (fixe) return undefined;
    const u = 350, pas = [[false, 1400, -1]]; // lent exprès : jamais plus de deux éclats par seconde
    d.morse.forEach((l, i) => { [...l].forEach((s) => pas.push([true, s === '.' ? u : u * 3, i], [false, u, i])); pas.push([false, u * 3, i]); });
    let k = 0, t;
    const tour = () => { const [a, ms, i] = pas[k % pas.length]; allumer(a); aller(i); k++; t = setTimeout(tour, ms); };
    tour();
    return () => clearTimeout(t);
  }, [d.morse.join()]);
  return html`<p class="consigne-ia">Court ou long ? Dicte le code, puis choisis le numéro de ligne.</p>
    ${fixe ? html`<p class="led-ia">${d.morse.join('   ').replaceAll('.', '•').replaceAll('-', '▬')}</p>` : html`<div class=${'phare-ia' + (on ? ' on' : '')} role="img" aria-label=${d.morse.join(' / ')}></div><ol class="lettres-ia">${d.morse.map((_, i) => html`<li key=${i} class=${i === ou ? 'ici' : ''}>${i + 1}</li>`)}</ol>`}
    <div class="lignes-ia">${d.lignes.map((n) => html`<button key=${n} type="button" onClick=${() => jouer({ valeur: n })}>${n}</button>`)}</div>`;
}

const VUES = { fils: Fils, leviers: Leviers, panneaux: Panneaux, soute: Soute, bouton: Bouton, girouette: Girouette, clignotants: Clignotants, composteur: Composteur, annonces: Annonces, gps: Gps, sieges: Sieges, cables: Cables, phares: Phares };
export const Module = ({ type, ...p }) => { const V = VUES[type]; return html`<${V} ...${p} />`; };
