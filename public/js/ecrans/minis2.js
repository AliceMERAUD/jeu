// Les 15 mini-jeux ajoutés, côté écran. Même contrat que minis.js : d (le tirage), aide (vrai pour l'imposteur),
// fini(score, départage) et avance(chiffre) pour montrer aux autres où l'on en est.
import { html, pluriel, useEffect, useRef, useState } from '../ui.js';
import { Etapes, Jauge, Nombre, useChrono, useDernier, useImages, useRebours, vibrer } from './minis-outils.js';
import { VILLES } from '../jeux/minis2.js';

const TEINTES = ['#3D6FDB', '#E26E1B', '#A94A86', '#2C9440', '#CC4536', '#7A55D6'];
const heure = (m) => `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
/** Quatre questions qui défilent pendant 25 secondes : +1 si juste, −1 sinon. */
function useQuiz(d, liste, fini, avance) {
  const [i, aller] = useState(0), score = useRef(0), [flash, dire] = useState(''), dernier = useDernier(), reste = useRebours(25, () => fini(score.current, dernier.t));
  useEffect(() => avance(score.current), [i]);
  const repondre = (ok) => { dernier.noter(); score.current += ok ? 1 : -1; dire(ok ? 'juste' : 'rate'); if (!ok) vibrer(60); aller(i + 1); };
  return { i, q: liste[i % liste.length], reste, flash, repondre, score: score.current };
}

function Pile({ d, aide, fini, avance }) {
  const [pile, poser] = useState([{ x: 25, w: 50 }]), [x, bouger] = useState(0), [tombe, faireTomber] = useState(null), pos = useRef(0), fin = useRef(false), t = useRef(0), debut = useRef(0);
  const n = pile.length - 1, haut = pile.at(-1), duree = d.durees[n] ?? 560, sens = d.sens[n] ?? 0;
  useImages(true, (ms) => { t.current = ms; if (fin.current) return false; const p = ((ms - debut.current) % (2 * duree)) / duree, u = p < 1 ? p : 2 - p; pos.current = (sens ? 1 - u : u) * (100 - haut.w); bouger(pos.current); return true; });
  const lacher = () => {
    if (fin.current) return;
    let g = Math.max(pos.current, haut.x), o = Math.min(pos.current + haut.w, haut.x + haut.w) - g;
    if (Math.abs(pos.current - haut.x) < 1.2) { g = haut.x; o = haut.w; } // pile poil : rien ne tombe
    if (o <= 0.5) { fin.current = true; faireTomber({ x: pos.current, w: haut.w }); vibrer(150); setTimeout(() => fini(n), 800); return; }
    const suite = [...pile, { x: g, w: o }];
    poser(suite); debut.current = t.current; vibrer(15); avance(n + 1);
    if (n + 1 >= 30) { fin.current = true; fini(30); }
  };
  const vues = pile.slice(-9), base = pile.length - vues.length;
  return html`<p class="note">${pluriel(n, 'valise')} empilée${n > 1 ? 's' : ''}</p><button type="button" class="pile-valises" aria-label="Lâcher la valise" onPointerDown=${lacher}>
    ${aide && html`<i class="bord" style=${{ left: `${haut.x}%` }}></i><i class="bord" style=${{ left: `${haut.x + haut.w}%` }}></i>`}
    ${vues.map((v, k) => html`<b key=${base + k} style=${{ left: `${v.x}%`, width: `${v.w}%`, bottom: `${k * 1.6}rem`, background: TEINTES[(base + k) % 6] }}></b>`)}
    ${!tombe ? html`<b class="mobile" style=${{ left: `${x}%`, width: `${haut.w}%`, bottom: `${(vues.length + 1.4) * 1.6}rem`, background: TEINTES[pile.length % 6] }}></b>` : html`<b class="tombe" style=${{ left: `${tombe.x}%`, width: `${tombe.w}%`, bottom: `${vues.length * 1.6}rem`, background: TEINTES[pile.length % 6] }}></b>`}
  </button><p class="note">Touche n’importe où pour lâcher.</p>`;
}

function Vitesse({ d, aide, fini, avance }) {
  const e = useRef({ v: 30, appui: false, dedans: 0, t: 0 }), [v, dire] = useState(30), [r, rester] = useState(1), zone = aide ? [d.centre - 10, d.centre + 10] : [d.centre - 5, d.centre + 5];
  useImages(true, (t) => {
    const s = e.current, dt = Math.min(0.06, (t - s.t) / 1000), pente = d.pentes[Math.min(15, Math.floor(t / 1000))];
    s.t = t; s.v = Math.min(90, Math.max(0, s.v + dt * ((s.appui ? 24 : -15) + pente * 5)));
    if (s.v >= zone[0] && s.v <= zone[1]) s.dedans += dt;
    dire(s.v); rester(Math.max(0, 1 - t / 15000));
    if (t >= 15000) { fini(Math.round((s.dedans / 15) * 1000) / 10); return false; }
    return true;
  });
  useEffect(() => { const i = setInterval(() => avance((e.current.dedans / 15) * 100), 400); return () => clearInterval(i); }, []);
  const appuyer = (x) => (ev) => { ev.preventDefault(); e.current.appui = x; }, pente = d.pentes[Math.min(15, Math.floor((1 - r) * 15))], dedans = v >= zone[0] && v <= zone[1];
  return html`<${Jauge} v=${r} /><p class=${'grand-chiffre' + (dedans ? '' : ' rate')}>${Math.round(v)}<small> km/h</small></p>
    <div class="compteur-vitesse" aria-hidden="true"><i style=${{ left: `${(zone[0] / 90) * 100}%`, width: `${((zone[1] - zone[0]) / 90) * 100}%` }}></i><b style=${{ left: `${(v / 90) * 100}%` }}></b></div>
    <p class="note">${pente > 0 ? 'Descente : le bus accélère tout seul.' : pente < 0 ? 'Montée : le bus ralentit.' : 'Route plate.'}</p>
    <button class="principal large geant" onPointerDown=${appuyer(true)} onPointerUp=${appuyer(false)} onPointerLeave=${appuyer(false)} onPointerCancel=${appuyer(false)} onContextMenu=${(ev) => ev.preventDefault()}>Accélérer</button>`;
}

function Lettres({ d, aide, fini, avance }) {
  const [m, aller] = useState(0), [pris, prendre] = useState([]), [rate, rater] = useState(null), debut = useRef(performance.now()), erreurs = useRef(0), q = d.mots[m];
  useEffect(() => avance(m), [m]);
  const prochain = q.lettres.findIndex((l, k) => !pris.includes(k) && l.c === q.mot[pris.length]);
  const toucher = (k) => {
    if (pris.includes(k) || pris.length === q.mot.length) return;
    if (q.lettres[k].c !== q.mot[pris.length]) { erreurs.current++; rater(k); vibrer(60); setTimeout(() => rater(null), 300); return; }
    const p = [...pris, k]; prendre(p);
    if (p.length === q.mot.length) setTimeout(() => { if (m >= 3) fini(performance.now() - debut.current + erreurs.current * 1000); else { aller(m + 1); prendre([]); } }, 400);
  };
  return html`<${Etapes} n=${m + 1} total=${4} /><p class="panneau-mot" aria-live="polite">${q.mot.split('').map((c, k) => html`<span key=${k}>${k < pris.length ? c : ''}</span>`)}</p>
    <div class="lettres-jeu">${q.lettres.map((l, k) => html`<button key=${`${m}-${k}`} class=${(pris.includes(k) ? 'fait' : '') + (rate === k ? ' rate' : '') + (aide && k === prochain ? ' gras' : '')} onPointerDown=${() => toucher(k)}>${l.c}</button>`)}</div><p class="note">Une erreur coûte une seconde.</p>`;
}

function Dejavu({ d, aide, fini, avance }) {
  const { i, q, reste, flash, repondre, score } = useQuiz(d, d.suite, fini, avance);
  return html`<${Jauge} v=${reste} /><p key=${i} class=${`panneau-arret ${flash}` + (aide && q.deja ? ' penche' : '')}><small>Prochain arrêt</small>${q.nom}</p>
    <div class="deux-boutons"><button class="simple large" onPointerDown=${() => repondre(!q.deja)}>Nouveau</button><button class="principal large" onPointerDown=${() => repondre(q.deja)}>Déjà vu</button></div><p class="note">${pluriel(score, 'point')}</p>`;
}

function Descendu({ d, aide, fini, avance }) {
  const pense = useChrono(), [tour, aller] = useState(0), [etape, mettre] = useState('voir'), [choix, choisir] = useState(null), bons = useRef(0), t = d.tours[tour];
  useEffect(() => { mettre('voir'); choisir(null); const a = setTimeout(() => mettre('portes'), 2400 + tour * 250), b = setTimeout(() => { mettre('trouver'); pense.lancer(); }, 3300 + tour * 250); return () => { clearTimeout(a); clearTimeout(b); }; }, [tour]);
  useEffect(() => avance(tour), [tour]);
  const toucher = (s) => {
    if (etape !== 'trouver' || choix !== null) return;
    pense.arreter(); choisir(s);
    if (s === t.part) bons.current++; else vibrer(120);
    setTimeout(() => { if (tour >= 4) fini(bons.current, pense.total()); else aller(tour + 1); }, 900);
  };
  return html`<${Etapes} n=${tour + 1} total=${5} /><p class="attente">${{ voir: 'Retiens bien…', portes: 'Arrêt ! Les portes s’ouvrent…', trouver: 'Qui est descendu ?' }[etape]}</p>
    <div class=${'sieges-descendu' + (etape === 'portes' ? ' cache' : '')}>${Array.from({ length: 12 }, (_, s) => {
      const k = t.occupes.indexOf(s), assis = k >= 0 && !(etape === 'trouver' && s === t.part && choix === null) && etape !== 'portes';
      return html`<button key=${`${tour}-${s}`} aria-label=${`Place ${s + 1}${assis ? ', occupée' : ''}`} class=${(choix !== null && s === t.part ? 'etait' : '') + (choix === s && s !== t.part ? ' faux' : '') + (aide && etape === 'voir' && s === t.part ? ' cligne' : '')} onPointerDown=${() => toucher(s)}>${assis || (choix !== null && s === t.part) ? html`<i style=${{ background: TEINTES[t.couleurs[k]] }}></i>` : ''}</button>`;
    })}</div>`;
}

function Compteur({ d, aide, fini, avance }) {
  const pense = useChrono(), [tour, aller] = useState(0), [k, montrer] = useState(-1), [total, cumuler] = useState(0), t = d.tours[tour], fin = k >= t.pas.length;
  useEffect(() => { montrer(-1); const ts = t.pas.map((_, i) => setTimeout(() => montrer(i), 1400 + i * 1150)); ts.push(setTimeout(() => { montrer(t.pas.length); pense.lancer(); }, 1400 + t.pas.length * 1150)); return () => ts.forEach(clearTimeout); }, [tour]);
  useEffect(() => avance(tour), [tour]);
  const repondre = (n) => { const e = total + Math.min(60, Math.abs(n - t.n)); pense.arreter(); if (tour >= 2) fini(e, pense.total()); else { cumuler(e); aller(tour + 1); } };
  const p = t.pas[k];
  return html`<${Etapes} n=${tour + 1} total=${3} /><div class=${'compteur-bus' + (p > 0 ? ' monte' : p < 0 ? ' descend' : '')} key=${`${tour}-${k}`}>
    ${k < 0 ? html`<small>Au départ</small><strong>${t.depart}</strong><small>passagers</small>` : fin ? html`<small>Terminus</small><strong>?</strong><small>Combien en reste-t-il ?</small>` : html`<small>Arrêt ${k + 1}</small><strong>${p > 0 ? `+${p}` : `−${-p}`}</strong><small>${p > 0 ? (p > 1 ? 'montent' : 'monte') : (p < -1 ? 'descendent' : 'descend')}</small>`}</div>
    ${fin && aide && html`<p class="aide-secrete">Entre ${t.n - t.decalage} et ${t.n - t.decalage + 2}</p>`}
    ${fin && html`<${Nombre} key=${tour} fini=${repondre} placeholder="Passagers à bord" />`}`;
}

function Feux({ d, aide, fini, avance }) {
  const [n, aller] = useState(0), [t, dire] = useState(0), tref = useRef(0), penal = useRef(0), [grille, griller] = useState(false), f = d.feux[Math.min(n, 5)];
  useImages(n < 6, (x) => { tref.current = x; dire(x); return true; });
  useEffect(() => avance(n), [n]);
  const periode = f.rouge + f.vert, phase = (t + f.decalage) % periode, rouge = phase < f.rouge, bientot = rouge && f.rouge - phase < 450;
  const passer = () => {
    if (n >= 6) return;
    if ((tref.current + f.decalage) % periode < f.rouge) { penal.current += 3000; vibrer(150); griller(true); setTimeout(() => griller(false), 600); }
    if (n === 5) fini(tref.current + penal.current);
    aller(n + 1);
  };
  return html`<${Etapes} n=${Math.min(n + 1, 6)} total=${6} /><div class="route-feux" aria-hidden="true">${d.feux.map((_, k) => html`<i key=${k} class=${k < n ? 'passe' : k === n ? 'ici' : ''}></i>`)}</div>
    <div class=${'feu-tricolore' + (grille ? ' grille' : '')} role="img" aria-label=${rouge ? 'Feu rouge' : 'Feu vert'}><i class=${rouge ? (aide && bientot ? 'orange' : 'rouge') : ''}></i><i class=${rouge ? '' : 'vert'}></i></div>
    <p class="note">${grille ? 'Feu grillé : 3 secondes de plus !' : 'Griller un feu rouge coûte 3 secondes.'}</p>
    <button class="principal large geant" onPointerDown=${passer}>Passer le feu</button>`;
}

function Tickets({ d, aide, fini, avance }) {
  const { i, q, reste, flash, repondre, score } = useQuiz(d, d.billets, fini, avance), bon = q === d.cible;
  return html`<${Jauge} v=${reste} /><p class="ligne-du-jour">Ligne du jour : <strong>${d.cible}</strong></p>
    <div key=${i} class=${`ticket-jeu ${flash}` + (aide && bon ? ' point-coin' : '')}><small>Ticket</small><strong>Ligne ${q}</strong></div>
    <div class="deux-boutons"><button class="stop large" onPointerDown=${() => repondre(!bon)}>Refuser</button><button class="principal large" onPointerDown=${() => repondre(bon)}>Laisser monter</button></div><p class="note">${pluriel(score, 'point')}</p>`;
}

function Horaires({ d, aide, fini, avance }) {
  const { i, q, reste, flash, repondre, score } = useQuiz(d, d.questions, fini, avance);
  // une seule fiche : les horaires sont les boutons (avant, ils apparaissaient deux fois)
  return html`<${Jauge} v=${reste} /><div key=${i} class=${`fiche-horaire ${flash}`}><p>Il est <strong>${heure(q.maintenant)}</strong>. Le prochain bus ?</p>
    <div class="horaires-boutons">${q.departs.map((x) => html`<button key=${x} class=${'simple' + (aide && x === q.bon ? ' gros' : '')} onPointerDown=${() => repondre(x === q.bon)}>${heure(x)}</button>`)}</div></div><p class="note">${pluriel(score, 'point')}</p>`;
}

function Lignes({ d, aide, fini, avance }) {
  const { i, q, reste, flash, repondre, score } = useQuiz(d, d.questions, fini, avance);
  return html`<${Jauge} v=${reste} /><p key=${i} class=${`grande-question ${flash}`}>Pour aller à <strong>${q.cible}</strong> ?</p>
    <div class="lignes-jeu">${q.lignes.map((l, k) => html`<button key=${`${i}-${k}`} class=${aide && k === q.bon ? 'fremit' : ''} style=${{ '--c': TEINTES[k] }} onPointerDown=${() => repondre(k === q.bon)}><b>Ligne ${'ABC'[k]}</b><span>${l.join(' · ')}</span></button>`)}</div><p class="note">${pluriel(score, 'point')}</p>`;
}

const Plaque = ({ p }) => html`<span class="plaque"><i>F</i>${p}<i></i></span>`;
function Plaques({ d, aide, fini, avance }) {
  const pense = useChrono(), [tour, aller] = useState(0), [voit, montrer] = useState(true), [choix, choisir] = useState(null), bons = useRef(0), t = d.tours[tour];
  useEffect(() => { montrer(true); choisir(null); const x = setTimeout(() => { montrer(false); pense.lancer(); }, aide ? 1800 : 900); return () => clearTimeout(x); }, [tour]);
  useEffect(() => avance(tour), [tour]);
  const toucher = (p) => { if (voit || choix) return; pense.arreter(); choisir(p); if (p === t.plaque) bons.current++; else vibrer(120); setTimeout(() => { if (tour >= 7) fini(bons.current, pense.total()); else aller(tour + 1); }, 800); };
  return html`<${Etapes} n=${tour + 1} total=${8} /><div class="passage-plaque">${voit ? html`<${Plaque} p=${t.plaque} />` : html`<p>Quelle était la plaque ?</p>`}</div>
    ${!voit && html`<div class="choix-plaques">${t.choix.map((p) => html`<button key=${p} class=${choix && p === t.plaque ? 'juste' : choix === p ? 'faux' : ''} onPointerDown=${() => toucher(p)}><${Plaque} p=${p} /></button>`)}</div>`}`;
}

function Sonnette({ d, aide, fini, avance }) {
  const pense = useChrono(), [tour, aller] = useState(0), [allume, allumer] = useState(false), [vus, compter] = useState(0), [etape, mettre] = useState('regarde'), [total, cumuler] = useState(0), t = d.tours[tour];
  useEffect(() => {
    mettre('regarde'); compter(0);
    const ts = []; let x = 1000;
    t.ecarts.forEach((e, i) => { ts.push(setTimeout(() => { allumer(true); compter(i + 1); }, x), setTimeout(() => allumer(false), x + 110)); x += 110 + e; });
    ts.push(setTimeout(() => { mettre('reponds'); pense.lancer(); }, x + 300));
    return () => ts.forEach(clearTimeout);
  }, [tour]);
  useEffect(() => avance(tour), [tour]);
  const repondre = (n) => { const e = total + Math.min(20, Math.abs(n - t.n)); pense.arreter(); if (tour >= 3) fini(e, pense.total()); else { cumuler(e); aller(tour + 1); } };
  return html`<${Etapes} n=${tour + 1} total=${4} /><p class="attente">${etape === 'regarde' ? 'Compte les coups…' : 'Combien de coups ?'}</p>
    <div class=${'sonnette' + (allume ? ' allume' : '')} aria-hidden="true"><span>STOP</span></div>
    ${aide && html`<p class="traits-sonnette" aria-hidden="true">${'|'.repeat(vus)}</p>`}
    ${etape === 'reponds' && html`<${Nombre} key=${tour} fini=${repondre} placeholder="Nombre de coups" />`}`;
}

function Places({ d, aide, fini, avance }) {
  const [g, aller] = useState(0), [pris, prendre] = useState([]), [rate, rater] = useState(null), debut = useRef(performance.now()), erreurs = useRef(0), q = d.grilles[g];
  useEffect(() => avance(g), [g]);
  const toucher = (k) => {
    if (pris.includes(k) || pris.length === q.libres.length) return;
    if (!q.libres.includes(k)) { erreurs.current++; rater(k); vibrer(60); setTimeout(() => rater(null), 300); return; }
    const p = [...pris, k]; prendre(p);
    if (p.length === q.libres.length) setTimeout(() => { if (g >= 3) fini(performance.now() - debut.current + erreurs.current * 1000); else { aller(g + 1); prendre([]); } }, 300);
  };
  return html`<${Etapes} n=${g + 1} total=${4} /><p class="note">${pluriel(q.libres.length - pris.length, 'place libre')} à trouver</p>
    <div class="places-jeu">${Array.from({ length: 30 }, (_, k) => { const libre = q.libres.includes(k); return html`<button key=${`${g}-${k}`} aria-label=${libre ? 'Place libre' : 'Place occupée'} class=${(pris.includes(k) ? 'prise' : '') + (rate === k ? ' rate' : '') + (libre && aide ? ' clair' : '')} onPointerDown=${() => toucher(k)}>${!libre && html`<i style=${{ background: TEINTES[q.couleurs[k]] }}></i>`}</button>`; })}</div>`;
}

const COULEURS_VILLES = ['#3D6FDB', '#E26E1B'];
function Tri({ d, aide, fini, avance }) {
  const { i, q, reste, flash, repondre, score } = useQuiz(d, d.bagages, fini, avance);
  return html`<${Jauge} v=${reste} /><div key=${i} class=${`bagage-jeu ${flash}`}><span class="etiquette" style=${{ background: COULEURS_VILLES[q.couleur] }}>${VILLES[q.ville]}${aide && html`<i>${q.ville ? '›' : '‹'}</i>`}</span></div>
    <div class="deux-boutons">${VILLES.map((v, k) => html`<button key=${v} class="large villes" style=${{ background: COULEURS_VILLES[k] }} onPointerDown=${() => repondre(k === q.ville)}>${k ? `${v} →` : `← ${v}`}</button>`)}</div><p class="note">${pluriel(score, 'point')}</p>`;
}

const K = 2, AMORTI = 0.4, POUSSE = 30, CHUTE = 45;
function Equilibre({ d, aide, fini, avance }) {
  const e = useRef({ a: 0, w: 0, t: 0, s: 0, fini: false }), [etat, dire] = useState({ a: 0, t: 0 }), perso = useRef();
  useImages(true, (t) => {
    const s = e.current, dt = Math.min(0.05, (t - s.t) / 1000);
    s.t = t;
    while (s.s < d.secousses.length && d.secousses[s.s].t <= t) { s.w += d.secousses[s.s].f; s.s++; vibrer(40); }
    s.w += (K * s.a - AMORTI * s.w) * dt; s.a += s.w * dt;
    if (perso.current) perso.current.style.transform = `rotate(${s.a}deg)`;
    if (Math.abs(s.a) >= CHUTE || t >= 20000) { s.fini = true; dire({ a: s.a, t }); setTimeout(() => fini(Math.min(20, Math.round(t / 100) / 10)), Math.abs(s.a) >= CHUTE ? 700 : 0); return false; }
    if (Math.floor(t / 250) !== Math.floor((t - dt * 1000) / 250)) dire({ a: s.a, t });
    return true;
  });
  useEffect(() => avance(Math.floor(etat.t / 1000)), [Math.floor(etat.t / 1000)]);
  const pousser = (sens) => (ev) => { ev.preventDefault(); if (!e.current.fini) e.current.w += sens * POUSSE; };
  const prochaine = d.secousses[e.current.s], alerte = aide && prochaine && prochaine.t - etat.t < 450 && prochaine.t > etat.t;
  return html`<p class="note">${(Math.min(20000, etat.t) / 1000).toFixed(1).replace('.', ',')} s debout${Math.abs(etat.a) >= CHUTE ? ' : tu es tombé !' : ''}</p>
    <div class="equilibre" aria-hidden="true"><div class="perso-debout" ref=${perso}><i></i><b></b></div>${alerte && html`<span class=${'alerte-secousse ' + (prochaine.f > 0 ? 'droite' : 'gauche')}>${prochaine.f > 0 ? '→' : '←'}</span>`}<span class="sol"></span></div>
    <div class="deux-boutons"><button class="simple large geant" onPointerDown=${pousser(-1)}>← Gauche</button><button class="simple large geant" onPointerDown=${pousser(1)}>Droite →</button></div>`;
}

export const ECRANS2 = { pile: Pile, vitesse: Vitesse, lettres: Lettres, dejavu: Dejavu, descendu: Descendu, compteur: Compteur, feux: Feux, tickets: Tickets, horaires: Horaires, lignes: Lignes, plaques: Plaques, sonnette: Sonnette, places: Places, tri: Tri, equilibre: Equilibre };
