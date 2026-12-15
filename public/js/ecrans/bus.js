// Où est le bus ? La carte, le panneau d'action et la version « chacun son téléphone ».
import { html, Bandeau, nomDe, useEffect, useHaut, useRef, useState } from '../ui.js';
import { memoire } from '../liaison.js';
import { BATIMENTS, COULEURS, HAUTEUR, LARGEUR, NB, TERRAINS, ZONES, nomCase, tousLesIndices } from '../jeux/bus.js';

const TITRES = { depart: 'Départ', tour: 'Où est le bus ?', penalite: 'Pose une croix', fin: 'Trouvé !' };
const JOUEURS = ['#6D28D9', '#EA580C', '#DB2777', '#0B57D0', '#111111'];
const FONDS = { ville: '#C9CCD6', champs: '#F6DC7A', foret: '#5FA85B', montagne: '#B99B84', mer: '#8CCBEE' };
const TEINTES = { blanc: '#FFFFFF', jaune: '#FFD000', rouge: '#E0281B' };
const TRAITS = { travaux: { stroke: '#E25A00', 'stroke-dasharray': '2.6 1.5' }, bouchon: { stroke: '#8E1330' } };

export const couleurDe = (v, id) => JOUEURS[v.ordre.indexOf(id)] ?? '#555';
export const Jeton = ({ v, id }) => html`<i class="jeton" style=${{ background: couleurDe(v, id) }}></i>`;

// ————— Dessin —————
const R = 10, L = Math.sqrt(3) * R;
const centre = (i) => {
  const l = Math.floor(i / LARGEUR), c = i % LARGEUR;
  return [L * (c + 0.5 + (l & 1) / 2), R * (1.5 * l + 1)];
};
const coin = (k, r) => [r * Math.sin((k * Math.PI) / 3), -r * Math.cos((k * Math.PI) / 3)];
const hexagone = (r) => Array.from({ length: 6 }, (_, k) => coin(k, r).map((n) => n.toFixed(2)).join()).join(' ');
const PLEIN = hexagone(R - 0.35), BORD = hexagone(R - 1);
// Voisine de l'autre côté de l'arête k (entre le coin k et le coin k+1), dans le sens horaire depuis le haut à droite.
const voisine = (i, k) => {
  const l = Math.floor(i / LARGEUR), c = i % LARGEUR, d = l & 1;
  const [dl, dc] = [[-1, d], [0, 1], [1, d], [1, d - 1], [0, -1], [-1, d - 1]][k];
  return l + dl < 0 || l + dl >= HAUTEUR || c + dc < 0 || c + dc >= LARGEUR ? -1 : (l + dl) * LARGEUR + c + dc;
};

const MOTIFS = { // petit dessin par terrain, pour ne pas dépendre que des couleurs
  ville: 'M-4 3v-5h3v5M0 3v-8h4v8M-5 3h10',
  champs: 'M-5 3q2.500-2 5 0t5 0M-5 0q2.500-2 5 0t5 0M-5-3q2.500-2 5 0t5 0',
  foret: 'M-3 4v-2M-5.500 2l2.500-6 2.500 6zM3 3v-2M.8 1l2.200-5 2.200 5z',
  montagne: 'M-6 3.500l4-7 2.500 4 1.500-2 4 5z',
  mer: 'M-5-2q1.250-1.800 2.500 0t2.500 0 2.500 0 2.500 0M-5 2q1.250-1.800 2.500 0t2.500 0 2.500 0 2.500 0',
};

const Batiment = ({ type, couleur }) => html`<g fill=${TEINTES[couleur]} stroke="#10261A" stroke-width=".9" stroke-linejoin="round">
  ${type === 'gare' ? html`<path d="M-4.600 3.200v-4.400L0-5.400l4.600 4.200v4.400z" /><path d="M-1.300 3.200v-3h2.600v3" fill="#10261A" />`
    : html`<path d="M2.600-1.500h1.500v3.200q0 1.100-.9 1.100t-.9-1.100" fill="none" /><rect x="-4.200" y="-5" width="6.600" height="8.200" rx="1" /><rect x="-2.800" y="-3.600" width="3.800" height="2.500" fill="#10261A" stroke="none" />`}
</g>`;

/** Ronds et croix posés sur une case. */
function Marques({ v, marques, serre }) {
  const n = marques.length;
  const r = n === 1 && !serre ? 4.2 : n <= 2 ? 2.9 : 2.3;
  const y = serre ? 5 : 0;
  const places = n === 1 ? [[0, y]] : serre || n === 2 ? marques.map((_, k) => [(k - (n - 1) / 2) * Math.min(6.2, 14 / n), y])
    : marques.map((_, k) => [4.6 * Math.sin((2 * Math.PI * k) / n), -4.6 * Math.cos((2 * Math.PI * k) / n)]);
  return marques.map((m, k) => {
    const [x, yy] = places[k], c = couleurDe(v, m.joueur), d = r * 0.8;
    return html`<g transform=${`translate(${x.toFixed(2)} ${yy.toFixed(2)})`}>
      ${m.oui ? html`<circle r=${r} fill=${c} stroke="#fff" stroke-width="1" />`
        : html`<path d=${`M${-d} ${-d}L${d} ${d}M${d} ${-d}L${-d} ${d}`} stroke="#fff" stroke-width="4" stroke-linecap="round" /><path d=${`M${-d} ${-d}L${d} ${d}M${d} ${-d}L${-d} ${d}`} stroke=${c} stroke-width="2.300" stroke-linecap="round" />`}
    </g>`;
  });
}

export const decrire = (v, i) => [
  TERRAINS[v.carte.terrains[i]].nom,
  v.carte.zones[i] && ZONES[v.carte.zones[i]].nom,
  v.carte.route.includes(i) && 'autoroute',
  ...v.carte.batiments.filter((b) => b.case === i).map((b) => `${BATIMENTS[b.type].nom} ${COULEURS[b.couleur][1]}`),
].filter(Boolean).join(', ');

export function Carte({ v, choix, choisir, montrer, recent }) {
  const { terrains, zones, batiments, route } = v.carte;
  const trace = route.map((i) => centre(i).map((n) => n.toFixed(2)).join());
  trace.unshift(`-1,${centre(route[0])[1]}`);
  trace.push(`${(L * (LARGEUR + 0.5)).toFixed(1)},${centre(route.at(-1))[1]}`);
  const toucher = (e) => {
    const c = e.target.closest('[data-case]')?.dataset.case;
    if (c !== undefined) choisir?.(Number(c));
  };
  const clavier = (e) => {
    const k = { ArrowRight: 1, ArrowLeft: 4, ArrowUp: 0, ArrowDown: 2 }[e.key];
    if (k === undefined || !choisir) return;
    e.preventDefault();
    const n = choix === null ? 0 : voisine(choix, k);
    if (n >= 0) choisir(n);
  };
  const parCase = Map.groupBy ? Map.groupBy(v.marques, (m) => m.case) : v.marques.reduce((m, x) => m.set(x.case, [...(m.get(x.case) ?? []), x]), new Map());
  const halo = (i, classe) => { const [x, y] = centre(i); return html`<polygon class=${classe} points=${hexagone(R)} transform=${`translate(${x.toFixed(2)} ${y.toFixed(2)})`} />`; };

  return html`<svg class="carte" viewBox=${`-8 -8 ${(L * (LARGEUR + 0.5) + 9).toFixed(1)} ${R * (1.5 * HAUTEUR + 0.5) + 9}`} role="application" tabindex=${choisir ? 0 : -1}
    aria-label=${`Carte. ${choix !== null && choix !== undefined ? `Case ${nomCase(choix)}, ${decrire(v, choix)}` : 'Flèches pour choisir une case'}`} onClick=${toucher} onKeyDown=${clavier}>
    <g class="reperes">${[...'ABCDEFGHI'].map((c, i) => html`<text x=${centre(i)[0].toFixed(1)} y="-2.500">${c}</text>`)}
      ${Array.from({ length: HAUTEUR }, (_, l) => html`<text x="-4" y=${(centre(l * LARGEUR)[1] + 2).toFixed(1)}>${l + 1}</text>`)}</g>
    ${Array.from({ length: NB }, (_, i) => {
      const [x, y] = centre(i), z = zones[i], b = batiments.find((k) => k.case === i), m = parCase.get(i);
      return html`<g key=${i} data-case=${i} transform=${`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
        <polygon points=${PLEIN} fill=${FONDS[terrains[i]]} />
        ${!b && !m && html`<path d=${MOTIFS[terrains[i]]} fill="none" stroke="#10261A" stroke-opacity=".32" stroke-width=".9" stroke-linejoin="round" stroke-linecap="round" />`}
        ${z && [0, 1, 2, 3, 4, 5].filter((k) => zones[voisine(i, k)] !== z).map((k) => {
          const [a, c] = [coin(k, R - 1.2), coin(k + 1, R - 1.2)];
          return html`<line x1=${a[0].toFixed(2)} y1=${a[1].toFixed(2)} x2=${c[0].toFixed(2)} y2=${c[1].toFixed(2)} stroke-width="1.900" ...${TRAITS[z]} />`;
        })}
      </g>`;
    })}
    <g class="route" fill="none" stroke-linejoin="round"><polyline points=${trace.join(' ')} stroke="#fff" stroke-width="6.200" /><polyline points=${trace.join(' ')} stroke="#3D4A44" stroke-width="4.800" /><polyline points=${trace.join(' ')} stroke="#FFD000" stroke-width=".7" stroke-dasharray="3 2.200" /></g>
    ${Array.from({ length: NB }, (_, i) => {
      const [x, y] = centre(i), b = batiments.find((k) => k.case === i), m = parCase.get(i);
      if (!b && !m && !montrer) return null;
      return html`<g key=${'h' + i} pointer-events="none" transform=${`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
        ${montrer && !montrer.includes(i) && html`<polygon points=${PLEIN} fill="#10261A" fill-opacity=".55" />`}
        ${b && html`<g transform=${m ? 'translate(0 -2.5) scale(.8)' : 'scale(1.15)'}><${Batiment} ...${b} /></g>`}
        ${m && html`<${Marques} v=${v} marques=${m} serre=${!!b} />`}
      </g>`;
    })}
    ${recent !== undefined && recent !== null && halo(recent, 'recent')}
    ${choix !== null && choix !== undefined && halo(choix, 'choisie')}
    ${v.solution !== undefined && html`<g class="trouve" transform=${`translate(${centre(v.solution).map((n) => n.toFixed(2)).join(' ')})`}>
      <circle r="11" fill="#fff" stroke="#10261A" stroke-width="1.200" /><rect x="-7" y="-5" width="14" height="9" rx="2" fill="#6FCF1F" stroke="#10261A" /><path d="M-5-2.800h10v3H-5z" fill="#10261A" /><circle cx="-3.800" cy="4.300" r="1.700" fill="#10261A" /><circle cx="3.800" cy="4.300" r="1.700" fill="#10261A" />
    </g>`}
  </svg>`;
}

// ————— Textes —————
const etiquette = (v, p) => html`<span class="qui"><${Jeton} v=${v} id=${p} />${p === v.moi && !v.local ? 'toi' : nomDe(v, p)}</span>`;

export function Evenement({ v, e }) {
  const c = html`<b>${nomCase(e.case ?? 0)}</b>`;
  const par = nomDe(v, e.par);
  if (e.type === 'question') return html`<p>${par} demande à ${nomDe(v, e.a)} pour ${c} : <strong class=${e.oui ? 'oui' : 'non'}>${e.oui ? 'oui, possible' : 'non, impossible'}</strong>.</p>`;
  if (e.type === 'croix') return html`<p>${par} pose une croix en ${c}.</p>`;
  if (e.type === 'erreur') return html`<p>Erreur de ${par} : son indice dit <strong class=${e.oui ? 'oui' : 'non'}>${e.oui ? 'oui' : 'non'}</strong> en ${c}.${e.oui ? ' La croix reste à poser ailleurs.' : ''}</p>`;
  if (e.type === 'passe') return html`<p>Le tour de ${par} est passé.</p>`;
  const refus = e.reponses.find((r) => !r.oui);
  const oui = e.reponses.filter((r) => r.oui).map((r) => nomDe(v, r.joueur));
  return html`<p>${par} propose ${c}. ${e.gagne ? html`<strong class="oui">Tout le monde dit oui !</strong>`
    : html`${oui.length > 0 && `${oui.join(', ')} : oui. `}<strong class="non">${nomDe(v, refus.joueur)} dit non</strong>.`}</p>`;
}

export const Journal = ({ v, n = 4 }) => html`<div class="journal" aria-live="polite">${v.journal.slice(-n).reverse().map((e) => html`<${Evenement} v=${v} e=${e} />`)}</div>`;

const Legende = () => html`<details class="legende"><summary>Légende de la carte</summary><ul>
  ${Object.entries(TERRAINS).map(([t, { nom }]) => html`<li><svg viewBox="-10 -10 20 20"><polygon points=${PLEIN} fill=${FONDS[t]} /><path d=${MOTIFS[t]} fill="none" stroke="#10261A" stroke-opacity=".45" stroke-width="1" /></svg>${nom}</li>`)}
  ${Object.entries(ZONES).map(([z, { nom }]) => html`<li><svg viewBox="-10 -10 20 20"><polygon points=${BORD} fill="#fff" stroke-width="2" ...${TRAITS[z]} /></svg>zone de ${nom}</li>`)}
  <li><svg viewBox="-10 -10 20 20"><path d="M-10 3L10-3" stroke="#3D4A44" stroke-width="6" /><path d="M-10 3L10-3" stroke="#FFD000" stroke-dasharray="3 2" /></svg>autoroute</li>
  ${Object.entries(BATIMENTS).map(([b, { nom }]) => html`<li><svg viewBox="-7 -7 14 12"><${Batiment} type=${b} couleur="blanc" /></svg>${nom} (blanche, jaune ou rouge)</li>`)}
</ul></details>`;

/** Carnet : tous les indices possibles, à rayer pour chaque adversaire. Reste sur ce téléphone. */
function Carnet({ v }) {
  const cle = 'fdb.carnet';
  const [notes, ecrire] = useState(() => { const m = memoire.lire(cle); return m?.partie === v.cle ? m.notes : {}; });
  const autres = v.ordre.filter((p) => p !== v.moi);
  const changer = (id) => {
    const suite = { ...notes, [id]: { undefined: 'non', non: 'oui' }[notes[id]] };
    ecrire(suite);
    memoire.ecrire(cle, { partie: v.cle, notes: suite });
  };
  return html`<details class="carnet"><summary>Mon carnet de déductions</summary>
    <p class="note">Les seuls indices qui existent. Touche une fois pour rayer, deux fois pour confirmer. Personne d’autre ne voit tes notes.</p>
    <table><thead><tr><th>Indice</th>${autres.map((p) => html`<th><${Jeton} v=${v} id=${p} /><span>${nomDe(v, p).slice(0, 5)}</span></th>`)}</tr></thead>
    <tbody>${tousLesIndices(v.difficile).map((x) => html`<tr key=${x.id}><td>${x.texte}</td>${autres.map((p) => {
      const id = `${v.moi}/${p}/${x.id}`, n = notes[id];
      return html`<td><button class=${n ?? ''} aria-label=${`${nomDe(v, p)} : ${n === 'non' ? 'rayé' : n === 'oui' ? 'confirmé' : 'possible'}`} onClick=${() => changer(id)}>${{ non: '×', oui: '✓' }[n] ?? ''}</button></td>`;
    })}</tr>`)}</tbody></table>
  </details>`;
}

// ————— Panneau du joueur —————
export function Plateau({ v, agir, children }) {
  const [choix, choisir] = useState(null);
  const [montrer, voir] = useState(false);
  const monTour = v.actif === v.moi;
  const croix = (v.phase === 'depart' && v.reste[v.moi] > 0) || (v.phase === 'penalite' && monTour);
  const questions = v.phase === 'tour' && monTour;
  const ici = choix === null ? [] : v.marques.filter((m) => m.case === choix);
  const barree = ici.some((m) => !m.oui);
  const possible = choix !== null && !!v.indice?.cases.includes(choix); // d'après mon indice
  const prive = !!v.indice; // faux sur le plateau partagé : on n'y révèle rien
  const moi = nomDe(v, v.moi);
  const dernier = v.journal.findLast?.((e) => e.case !== undefined) ?? v.journal.at(-1);
  const faire = (type, a = {}) => { if (agir(type, { case: choix, ...a }) !== false) choisir(null); };
  const etape = `${v.phase}${v.actif}${v.manche}`;
  const premier = useRef(true);
  useEffect(() => { if (premier.current) premier.current = false; else if (!croix) choisir(null); }, [etape]);

  useEffect(() => { // la case choisie ne doit pas rester cachée derrière le panneau
    const c = document.querySelector('.carte .choisie')?.getBoundingClientRect(), p = document.querySelector('.panneau').getBoundingClientRect();
    if (c && c.bottom > p.top - 8) scrollBy({ top: c.bottom - p.top + 8, behavior: 'smooth' });
  }, [choix]);

  const consigne = croix ? (v.phase === 'depart' ? `Pour commencer, pose ${v.reste[v.moi] > 1 ? `${v.reste[v.moi]} croix` : 'une croix'} là où ton indice dit non.` : prive ? 'C’était non. Pose toi aussi une croix, là où ton indice dit non.' : `C’était non. ${moi}, pose aussi une croix, là où ton indice dit non.`)
    : questions ? (prive ? 'À toi ! Touche une case de la carte.' : `${moi}, à toi ! Touche une case de la carte.`)
      : v.phase === 'depart' ? 'Les autres posent leur première croix.' : `${nomDe(v, v.actif)} ${v.phase === 'penalite' ? 'doit poser une croix' : 'réfléchit'}.`;

  return html`
    ${prive && html`<div class="mon-indice"><p>${v.indice.texte}.</p>
      <button class="simple" aria-pressed=${montrer} onClick=${() => voir(!montrer)}>${montrer ? 'Carte normale' : 'Voir sur la carte'}</button></div>`}
    <${Carte} v=${v} choix=${choix} choisir=${choisir} montrer=${montrer && v.indice ? v.indice.cases : null} recent=${dernier?.case} />
    <div class="joueurs-bus">${v.ordre.map((p) => html`<span key=${p} class=${'qui' + (p === v.actif && v.phase !== 'depart' ? ' actif' : '') + (v.partis.includes(p) ? ' parti' : '')}><${Jeton} v=${v} id=${p} />${nomDe(v, p)}</span>`)}</div>
    <div class="panneau">
      ${choix === null ? html`<p class="consigne">${consigne}</p>` : html`
        <div class="fiche"><p><strong>${nomCase(choix)}</strong> ${decrire(v, choix)}</p><button class="croix" aria-label="Fermer" onClick=${() => choisir(null)}>×</button></div>
        ${ici.length > 0 && html`<p class="reponses">${ici.map((m) => html`${etiquette(v, m.joueur)} <span class=${m.oui ? 'oui' : 'non'}>${m.oui ? 'oui' : 'non'}</span>`)}</p>`}
        ${barree && (croix || questions) && html`<p class="note">Il y a déjà une croix ici. Choisis une autre case.</p>`}
        ${!barree && croix && (possible ? html`<p class="note">Ton indice accepte cette case. Ta croix doit aller là où il dit non.</p>`
          : html`<button class="principal large" onClick=${() => faire('croix')}>Poser ma croix ici</button>`)}
        ${!barree && questions && html`
          <p class="sous-titre">Le bus peut être ici ? Demander à</p>
          <div class="demandes">${v.ordre.filter((p) => p !== v.moi).map((p) => html`<button key=${p} class="simple" disabled=${ici.some((m) => m.joueur === p)} onClick=${() => faire('demander', { a: p })}><${Jeton} v=${v} id=${p} />${nomDe(v, p)}</button>`)}</div>
          ${possible || !prive ? html`<button class="principal large" onClick=${() => faire('proposer')}>Proposer : le bus est ici</button>`
            : html`<p class="note">Ton indice dit non ici, tu ne peux donc pas proposer cette case.</p>`}`}`}
    </div>
    ${children}
    ${!(v.local && v.phase === 'depart') && html`<${Journal} v=${v} />`}
    ${prive && !v.local && html`<${Carnet} v=${v} />`}
    <${Legende} />`;
}

export function EnTete({ v, decalage }) {
  useHaut(v.phase === 'fin' ? 'fin' : v.cle);
  return html`<${Bandeau} ligne=${v.phase === 'fin' ? null : `Tour ${v.manche}`} texte=${v.phase === 'fin' && v.gagnant === null ? 'Terminus' : TITRES[v.phase]} fin=${v.fin} decalage=${decalage} />`;
}

export const Final = ({ v, children }) => html`
  <section class="resultat bon">
    <h2>${v.gagnant ? `${nomDe(v, v.gagnant)} a trouvé le bus en ${nomCase(v.solution)}` : v.motif}</h2>
    <${Carte} v=${v} />
    ${!v.gagnant && html`<p>Le bus était en ${nomCase(v.solution)}.</p>`}
    <ul class="revelation">${v.indices.map((x) => html`<li><${Jeton} v=${v} id=${x.joueur} /><span><strong>${nomDe(v, x.joueur)} :</strong> ${x.texte}.</span></li>`)}</ul>
    ${children}
  </section>`;

export function BusSalon({ v, jeu, decalage, boutonsFin }) {
  return html`<${EnTete} v=${v} decalage=${decalage} /><div class="corps serre">
    ${v.phase === 'fin' ? html`<${Final} v=${v}>${boutonsFin}<//>` : html`
      ${v.role === 'spectateur' && html`<p class="note">Tu regardes cette partie. Tu joueras la prochaine.</p>`}
      <${Plateau} v=${v} agir=${jeu} />`}
  </div>`;
}
