// Les 15 mini-jeux, côté écran. Chacun reçoit le tirage (d), l'aide (vrai pour l'imposteur) et appelle fini(score).
import { html, pluriel, useEffect, useRef, useState } from '../ui.js';
import { miniDe } from '../jeux/minis.js';

const vibrer = (n) => { try { navigator.vibrate?.(n); } catch { /* pas grave */ } };

/** Appelle f(temps écoulé en ms) à chaque image tant que actif est vrai. */
function useImages(actif, f) {
  const ref = useRef(f);
  ref.current = f;
  useEffect(() => {
    if (!actif) return undefined;
    const debut = performance.now();
    let n = requestAnimationFrame(function boucle(t) { if (ref.current(Math.max(0, t - debut)) !== false) n = requestAnimationFrame(boucle); });
    return () => cancelAnimationFrame(n);
  }, [actif]);
}
/** Compte à rebours de s secondes, puis fin(). Renvoie la part restante de 1 à 0. */
function useRebours(s, fin) {
  const [reste, dire] = useState(1), f = useRef(fin);
  f.current = fin;
  useImages(true, (t) => { const r = 1 - t / (s * 1000); dire(Math.max(0, r)); if (r <= 0) { f.current(); return false; } return true; });
  return reste;
}
const Jauge = ({ v }) => html`<div class="jauge"><i style=${{ transform: `scaleX(${v})` }}></i></div>`;
const Etapes = ({ n, total }) => html`<p class="note">${n} sur ${total}</p>`;

function Reflexe({ d, aide, fini }) {
  const [tour, aller] = useState(0), [feu, mettre] = useState('rouge'), [temps, noter] = useState([]), [faux, rater] = useState(0), vert = useRef(0);
  useEffect(() => {
    if (feu !== 'rouge') return undefined;
    const a = aide && setTimeout(() => mettre('presque'), d.delais[tour] - 350), b = setTimeout(() => { vert.current = performance.now(); mettre('vert'); }, d.delais[tour]);
    return () => { clearTimeout(a); if (feu !== 'presque') clearTimeout(b); };
  }, [tour, faux]);
  useEffect(() => { // « presque » ne doit pas annuler le passage au vert
    if (feu !== 'presque') return undefined;
    const b = setTimeout(() => { vert.current = performance.now(); mettre('vert'); }, 350);
    return () => clearTimeout(b);
  }, [feu]);
  const taper = () => {
    if (feu === 'bilan') return;
    const t = feu === 'vert' ? Math.round(performance.now() - vert.current) : null, suite = t === null ? temps : [...temps, t];
    if (t === null) { vibrer(80); mettre('trop tôt'); setTimeout(() => { mettre('rouge'); rater(faux + 1); }, 700); return; }
    noter(suite); mettre('bilan');
    setTimeout(() => { if (suite.length >= 5) fini((suite.reduce((a, b) => a + b) + faux * 1000) / 5); else { aller(tour + 1); mettre('rouge'); } }, 600);
  };
  return html`<${Etapes} n=${tour + 1} total=${5} /><button class=${'feu ' + (feu === 'presque' ? 'rouge presque' : feu === 'vert' || feu === 'bilan' ? 'vert' : 'rouge')} disabled=${feu === 'trop tôt'} onPointerDown=${taper}>
    ${{ rouge: 'Attends…', presque: 'Attends…', vert: 'Tape !', bilan: `${temps.at(-1)} ms`, 'trop tôt': 'Trop tôt ! +200 ms' }[feu]}</button>`;
}

function Chrono({ d, aide, fini }) {
  const [tour, aller] = useState(0), [etat, mettre] = useState('pret'), [t, dire] = useState(0), [total, cumuler] = useState(0), cible = d.cibles[tour] * 1000, vrai = useRef(0);
  useImages(etat === 'court', (x) => { vrai.current = x; dire(x); if (x > cible + 8000) { stop(); return false; } return true; });
  const stop = () => { const e = Math.abs(vrai.current - cible); dire(vrai.current); mettre('bilan'); cumuler(total + e); };
  const visible = etat !== 'court' || t < 2000 || (aide && t < cible - 1000);
  return html`<${Etapes} n=${tour + 1} total=${2} /><p class="attente">Arrête à ${d.cibles[tour]} secondes pile.</p>
    <p class="grand-chiffre">${visible ? (t / 1000).toFixed(2).replace('.', ',') : '· · ·'}</p>
    ${etat === 'pret' && html`<button class="principal large geant" onPointerDown=${() => mettre('court')}>Démarrer</button>`}
    ${etat === 'court' && html`<button class="stop large geant" onPointerDown=${stop}>Stop</button>`}
    ${etat === 'bilan' && html`<button class="principal large" onClick=${() => { if (tour) fini(total); else { aller(1); dire(0); mettre('pret'); } }}>${tour ? 'Valider' : 'Deuxième essai'}</button>`}`;
}

function Nombre({ fini, unite, placeholder = 'Ta réponse' }) {
  const [x, ecrire] = useState('');
  return html`<form class="saisie" onSubmit=${(e) => { e.preventDefault(); if (x !== '') fini(Number(x)); }}><input inputmode="numeric" autofocus aria-label=${placeholder} placeholder=${unite || placeholder} value=${x} onInput=${(e) => ecrire(e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6))} /><button class="principal">Valider</button></form>`;
}

function Compte({ d, aide, fini }) {
  const [tour, aller] = useState(0), [voit, montrer] = useState(true), [total, cumuler] = useState(0), t = d.tours[tour];
  useEffect(() => { montrer(true); const x = setTimeout(() => montrer(false), 2600); return () => clearTimeout(x); }, [tour]);
  const repondre = (n) => { const e = total + Math.min(60, Math.abs(n - t.n)); if (tour >= 2) fini(e); else { cumuler(e); aller(tour + 1); } };
  return html`<${Etapes} n=${tour + 1} total=${3} /><div class="foule">${voit && t.places.map(([x, y], i) => html`<i key=${i} style=${{ left: `${x}%`, top: `${y}%` }}></i>`)}${!voit && html`<p>Combien étaient-ils ?</p>`}</div>
    ${aide && html`<p class="aide-secrete">Entre ${t.n - t.decalage} et ${t.n - t.decalage + 2}</p>`}
    ${!voit && html`<${Nombre} key=${tour} fini=${repondre} placeholder="Nombre de passagers" />`}`;
}

function Suite({ d, aide, fini }) {
  const [niveau, monter] = useState(1), [allume, allumer] = useState(-1), [pos, avancer] = useState(-1); // pos -1 : démonstration
  useEffect(() => {
    if (pos !== -1) return undefined;
    const ts = [];
    d.suite.slice(0, niveau).forEach((s, i) => { ts.push(setTimeout(() => allumer(s), 500 + i * 480), setTimeout(() => allumer(-1), 500 + i * 480 + 330)); });
    ts.push(setTimeout(() => avancer(0), 500 + niveau * 480));
    return () => ts.forEach(clearTimeout);
  }, [niveau, pos]);
  const toucher = (s) => {
    if (pos < 0) return;
    if (s !== d.suite[pos]) { vibrer(150); fini(niveau - 1); return; }
    allumer(s); setTimeout(() => allumer(-1), 150);
    if (pos + 1 < niveau) avancer(pos + 1); else if (niveau >= d.suite.length) fini(niveau); else { monter(niveau + 1); avancer(-1); }
  };
  return html`<p class="attente">${pos < 0 ? 'Regarde bien…' : 'À toi !'}</p><p class="note">Suite de ${niveau}</p><div class="sieges-jeu">${[0, 1, 2, 3, 4, 5].map((s) => html`<button key=${s} aria-label=${`Siège ${s + 1}`} class=${`s${s}` + (allume === s ? ' allume' : '') + (aide && pos >= 0 && d.suite[pos] === s ? ' souffle' : '')} onPointerDown=${() => toucher(s)}></button>`)}</div>`;
}

const VALISES = ['#D9480F', '#1557D6', '#B3176C', '#1D7312', '#111111', '#E0A800'], MOTIFS = ['●', '▲', '■', '★', '✚', '♥'];
function Paires({ d, aide, fini }) {
  const [ouvertes, ouvrir] = useState([]), [trouvees, trouver] = useState([]), [apercu, montrer] = useState(aide), debut = useRef(performance.now()), erreurs = useRef(0);
  useEffect(() => { if (!aide) return undefined; const t = setTimeout(() => { debut.current = performance.now(); montrer(false); }, 3000); return () => clearTimeout(t); }, []);
  const toucher = (i) => {
    if (apercu || ouvertes.length === 2 || ouvertes.includes(i) || trouvees.includes(i)) return;
    const o = [...ouvertes, i]; ouvrir(o);
    if (o.length < 2) return;
    if (d.cartes[o[0]] === d.cartes[o[1]]) { const t = [...trouvees, ...o]; trouver(t); ouvrir([]); if (t.length === 12) fini(performance.now() - debut.current + erreurs.current * 500); } else { erreurs.current++; setTimeout(() => ouvrir([]), 600); }
  };
  return html`<p class="note">${pluriel(trouvees.length / 2, 'paire')} sur 6</p><div class="valises">${d.cartes.map((c, i) => { const v = apercu || ouvertes.includes(i) || trouvees.includes(i); return html`<button key=${i} aria-label=${v ? `Valise ${c + 1}` : 'Valise fermée'} class=${v ? 'ouverte' : ''} style=${v ? { background: VALISES[c] } : {}} onPointerDown=${() => toucher(i)}>${v ? MOTIFS[c] : ''}</button>`; })}</div>`;
}

function Calcul({ d, aide, fini }) {
  const [i, aller] = useState(0), score = useRef(0), [flash, dire] = useState(''), reste = useRebours(25, () => fini(score.current)), q = d.questions[i % d.questions.length];
  const choisir = (x) => { const ok = x === q.bon; score.current += ok ? 1 : -1; dire(ok ? 'juste' : 'rate'); if (!ok) vibrer(60); aller(i + 1); };
  return html`<${Jauge} v=${reste} /><p class=${`grand-chiffre ${flash}`} key=${i}>${q.t}</p><div class="quatre">${q.choix.map((x) => html`<button key=${x} class=${'simple' + (aide && x === q.bon ? ' gros' : '')} onPointerDown=${() => choisir(x)}>${x}</button>`)}</div><p class="note">${pluriel(score.current, 'point')}</p>`;
}

function Intrus({ d, aide, fini }) {
  const [i, aller] = useState(0), score = useRef(0), reste = useRebours(25, () => fini(score.current)), q = d.tours[i % d.tours.length];
  const choisir = (k) => { if (k === q.i) { score.current++; aller(i + 1); } else { score.current--; vibrer(60); aller(i + 1); } };
  return html`<${Jauge} v=${reste} /><div key=${i} class="couleurs" style=${{ '--t': q.t }}>${Array.from({ length: q.t * q.t }, (_, k) => html`<button key=${k} aria-label=${`Case ${k + 1}`} class=${aide && k === q.i ? 'fremit' : ''} style=${{ background: `hsl(${q.teinte} 60% ${k === q.i ? 50 + q.ecart : 50}%)` }} onPointerDown=${() => choisir(k)}></button>`)}</div><p class="note">${pluriel(score.current, 'trouvé')}</p>`;
}

function Klaxons({ d, aide, fini }) {
  const PAS = 760, [i, aller] = useState(-1), [pris, prendre] = useState(null), score = useRef(0);
  useEffect(() => { const t = setTimeout(() => { if (i + 1 >= d.suite.length) fini(score.current); else { aller(i + 1); prendre(null); } }, i < 0 ? 700 : PAS); return () => clearTimeout(t); }, [i]);
  const q = d.suite[i], suivant = d.suite[i + 1];
  const toucher = (c) => { if (pris !== null || !q || c !== q.c) { if (q && pris === null) score.current--; return; } prendre(c); score.current += q.rouge ? -2 : 1; vibrer(q.rouge ? 150 : 20); };
  return html`<${Jauge} v=${1 - Math.max(0, i) / d.suite.length} /><div class="klaxons">${Array.from({ length: 9 }, (_, c) => html`<button key=${c} aria-label=${q?.c === c ? (q.rouge ? 'Klaxon rouge' : 'Klaxon vert') : 'Vide'} class=${(q?.c === c && pris !== c ? (q.rouge ? 'rouge' : 'vert') : '') + (aide && suivant?.c === c && q?.c !== c ? (suivant.rouge ? ' ombre non' : ' ombre') : '')} onPointerDown=${() => toucher(c)}>${q?.c === c && pris !== c ? (q.rouge ? '✕' : '!') : ''}</button>`)}</div><p class="note">${pluriel(score.current, 'point')}</p>`;
}

function Frein({ d, aide, fini }) {
  const [n, aller] = useState(0), [x, bouger] = useState(0), [etat, mettre] = useState('pret'), total = useRef(0), pos = useRef(0), a = d.arrets[n], duree = a.duree * (aide ? 1.33 : 1);
  useImages(etat === 'roule', (t) => { pos.current = Math.min(100, (t / duree) * 100); bouger(pos.current); if (pos.current >= 100) { freiner(); return false; } return true; });
  const freiner = () => { total.current += Math.abs(pos.current - a.x); mettre('bilan'); setTimeout(() => { if (n >= 4) fini(total.current / 5); else { aller(n + 1); pos.current = 0; bouger(0); mettre('pret'); } }, 900); };
  return html`<${Etapes} n=${n + 1} total=${5} /><div class="route-frein"><b style=${{ left: `${a.x}%` }}></b><i style=${{ left: `${x}%` }}></i></div>
    <p class="attente">${etat === 'bilan' ? `${Math.round(Math.abs(x - a.x))} m de l’arrêt` : 'Arrête l’avant du bus sur le panneau.'}</p>
    ${etat === 'pret' ? html`<button class="principal large geant" onPointerDown=${() => mettre('roule')}>Rouler</button>` : html`<button class="stop large geant" disabled=${etat !== 'roule'} onPointerDown=${freiner}>Freiner</button>`}`;
}

function Slalom({ d, aide, fini }) {
  const [voie, changer] = useState(1), [p, avancer] = useState(0), jeu = useRef({ voie: 1, p: 0, t: 0, vu: -1, vie: aide ? 1 : 0, choc: 0 }), [touche, choquer] = useState(false);
  jeu.current.voie = voie;
  useImages(true, (t) => {
    const j = jeu.current, dt = Math.min(60, t - j.t); j.t = t;
    j.p += (dt / 1000) * Math.min(4.6, 1.7 + j.p * 0.055); // rangées par seconde, de plus en plus vite
    const i = Math.floor(j.p - 3);
    if (i > j.vu) { j.vu = i; if (d.rangs[i]?.[j.voie]) { vibrer(120); if (!j.vie) { fini(Math.round(j.p * 8)); return false; } j.vie--; choquer(true); setTimeout(() => choquer(false), 500); } }
    if (j.p >= d.rangs.length) { fini(Math.round(j.p * 8)); return false; }
    avancer(j.p); return true;
  });
  const aller = (k) => changer((v) => Math.min(2, Math.max(0, v + k)));
  return html`<p class="note">${Math.round(p * 8)} m</p><div class="slalom" onPointerDown=${(e) => { const r = e.currentTarget.getBoundingClientRect(); aller(e.clientX - r.left < r.width / 2 ? -1 : 1); }}>
    ${d.rangs.map((r, i) => { const y = p - i; return y > -0.6 && y < 4.4 && r.map((c, v) => c && html`<b key=${`${i}-${v}`} style=${{ left: `${v * 33.33}%`, top: `${(y / 4) * 100 - 12}%` }}></b>`); })}
    <i class=${touche ? 'touche' : ''} style=${{ left: `${voie * 33.33}%` }}></i></div><p class="note">Touche à gauche ou à droite pour changer de voie.</p>`;
}

function Doigts({ aide, fini }) {
  const [parti, partir] = useState(false), [n, compter] = useState(0), vrai = useRef(0), f = useRef(0);
  const reste = useRef(1), [r, dire] = useState(1);
  useImages(parti, (t) => { reste.current = 1 - t / 8000; dire(Math.max(0, reste.current)); if (reste.current <= 0) { fini(vrai.current); return false; } return true; });
  const taper = () => { if (!parti) partir(true); f.current++; vrai.current += aide && f.current % 4 === 0 ? 2 : 1; compter(vrai.current); };
  return html`<${Jauge} v=${r} /><button class="feu vert" onPointerDown=${taper}>${parti ? n : 'Tape pour commencer'}</button>`;
}

function Ordre({ d, aide, fini }) {
  const [n, aller] = useState(1), debut = useRef(performance.now()), [rate, rater] = useState(0);
  const toucher = (x) => { if (x !== n) { if (x > n) { rater(x); vibrer(60); debut.current -= 1000; } return; } if (n === 16) fini(performance.now() - debut.current); else { aller(n + 1); rater(0); } };
  return html`<p class="note">Prochain : ${n}. Une erreur coûte une seconde.</p><div class="numeros-jeu">${d.places.map((x) => html`<button key=${x} class=${(x < n ? 'fait' : '') + (rate === x ? ' rate' : '') + (aide && x === n ? ' gras' : '')} onPointerDown=${() => toucher(x)}>${x}</button>`)}</div>`;
}

function Estime({ d, aide, fini }) {
  const [i, aller] = useState(0), [total, cumuler] = useState(0), q = d.questions[i];
  const repondre = (x) => { const e = total + Math.min(100, q.annee ? Math.abs(x - q.n) : (Math.abs(x - q.n) / q.n) * 100); if (i >= 2) fini(e / 3); else { cumuler(e); aller(i + 1); } };
  return html`<${Etapes} n=${i + 1} total=${3} /><p class="grande-question">${q.texte}</p>${aide && html`<p class="aide-secrete">Entre ${q.fourchette[0]} et ${q.fourchette[1]}</p>`}<${Nombre} key=${i} fini=${repondre} unite=${q.unite ? `en ${q.unite}` : 'une année'} placeholder="Ton estimation" />`;
}

const ENCRES = [['Rouge', '#CF2A1B'], ['Bleu', '#1557D6'], ['Vert', '#1D8A12'], ['Jaune', '#E0A800']];
function Couleurs({ d, aide, fini }) {
  const [i, aller] = useState(0), score = useRef(0), reste = useRebours(20, () => fini(score.current)), q = d.mots[i % d.mots.length];
  const choisir = (c) => { if (c === q.encre) score.current++; else { score.current--; vibrer(60); } aller(i + 1); };
  return html`<${Jauge} v=${reste} /><p class="mot-encre" style=${{ color: ENCRES[q.encre][1] }}>${ENCRES[q.mot][0]}</p><div class="quatre encres">${q.ordre.map((c) => html`<button key=${c} style=${{ background: ENCRES[c][1] }} class=${aide && c === q.encre ? 'point-coin' : ''} onPointerDown=${() => choisir(c)}>${ENCRES[c][0]}</button>`)}</div><p class="note">${pluriel(score.current, 'point')}</p>`;
}

function Chemin({ d, aide, fini }) {
  const [n, aller] = useState(0), [vu, montrer] = useState(0), [pos, avancer] = useState(0), [faux, rater] = useState(null), total = useRef(0), c = d.niveaux[n], PAS = 260 - n * 25;
  useEffect(() => { const ts = Array.from({ length: 6 }, (_, i) => setTimeout(() => montrer(i + 1), 400 + i * PAS)); ts.push(setTimeout(() => montrer(7), 400 + 6 * PAS + 500)); return () => ts.forEach(clearTimeout); }, [n]);
  const fin = () => setTimeout(() => { if (n >= 3) fini(total.current); else { montrer(0); avancer(0); rater(null); aller(n + 1); } }, 700);
  const toucher = (ligne, col) => { if (vu < 7 || faux || pos >= 6 || ligne !== pos) return; if (c[ligne] === col) { total.current++; avancer(pos + 1); if (pos === 5) fin(); } else { vibrer(120); rater([ligne, col]); fin(); } };
  return html`<${Etapes} n=${n + 1} total=${4} /><p class="attente">${vu < 7 ? 'Regarde le chemin…' : 'À toi, de bas en haut.'}</p><div class="chemin">${[5, 4, 3, 2, 1, 0].map((l) => [0, 1, 2, 3, 4].map((x) => {
    const bon = c[l] === x; return html`<button key=${`${l}-${x}`} aria-label=${`Ligne ${l + 1}, case ${x + 1}`} class=${((vu < 7 && bon && l < vu) || (bon && (l < pos || (faux && l <= pos))) ? 'plein' : '') + (faux?.[0] === l && faux[1] === x ? ' faux' : '') + (vu >= 7 && l === pos && !faux ? ' rang' : '') + (aide && vu >= 7 && bon ? ' voile' : '')} onPointerDown=${() => toucher(l, x)}></button>`; }))}</div>`;
}

const ECRANS = { reflexe: Reflexe, chrono: Chrono, compte: Compte, suite: Suite, paires: Paires, calcul: Calcul, intrus: Intrus, klaxons: Klaxons, frein: Frein, slalom: Slalom, doigts: Doigts, ordre: Ordre, estime: Estime, couleurs: Couleurs, chemin: Chemin };

/** Carte de consigne, puis le mini-jeu. La carte a la même forme avec ou sans aide. */
export function Mini({ id, tirage, aide, fini }) {
  const [etape, aller] = useState('carte'), envoye = useRef(false), m = miniDe(id), Jeu = ECRANS[id];
  const finir = (x) => { if (!envoye.current) { envoye.current = true; fini(x); } };
  if (etape === 'jeu') return html`<div class="mini"><${Jeu} d=${tirage} aide=${aide} fini=${finir} /></div>`;
  return html`<h2>${m.nom}</h2><p>${m.consigne}</p>
    <div class="mot-secret"><p>${aide ? 'C’est toi l’imposteur. Ton aide :' : 'Tu joues sans aide'}</p><strong class="long">${aide ? m.aide : 'Quelqu’un d’autre triche. Observe bien les scores.'}</strong></div>
    <footer class="barre-bas"><button class="principal large" onClick=${() => aller('jeu')}>Jouer</button></footer>`;
}
