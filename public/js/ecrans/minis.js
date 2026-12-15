// Les 15 mini-jeux, côté écran. Chacun reçoit le tirage (d), l'aide (vrai pour l'imposteur) et appelle fini(score, départage).
// avance(chiffre) montre aux autres où l'on en est, en ligne seulement.
// Le départage sert quand deux scores sont égaux : le plus petit passe devant. Sans lui, c'est le temps passé sur le mini-jeu.
import { html, liste, pluriel, useEffect, useRef, useState } from '../ui.js';
import { euros, miniDe } from '../jeux/minis.js';
import { useAvances } from '../liaison.js';
import { Demo } from '../images.js';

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
/** Temps de réflexion cumulé, en ms : il ne compte pas les démonstrations. */
function useChrono() {
  const r = useRef(null);
  r.current ??= { somme: 0, t: null, lancer() { this.t = performance.now(); }, arreter() { if (this.t !== null) this.somme += performance.now() - this.t; this.t = null; }, total() { return this.somme; } };
  return r.current;
}
/** Moment de la dernière réponse, en ms : à score égal, celui qui y est arrivé le plus tôt passe devant. */
function useDernier() {
  const r = useRef(null);
  if (!r.current) { const debut = performance.now(); r.current = { t: 0, noter() { this.t = performance.now() - debut; } }; }
  return r.current;
}
const Jauge = ({ v }) => html`<div class="jauge"><i style=${{ transform: `scaleX(${v})` }}></i></div>`;
const Etapes = ({ n, total }) => html`<p class="note">${n} sur ${total}</p>`;

function Reflexe({ d, aide, fini, avance }) {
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
  useEffect(() => avance(temps.length), [temps.length]);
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

function Chrono({ d, aide, fini, avance }) {
  const [tour, aller] = useState(0), [etat, mettre] = useState('pret'), [t, dire] = useState(0), [total, cumuler] = useState(0), cible = d.cibles[tour] * 1000, vrai = useRef(0);
  useImages(etat === 'court', (x) => { vrai.current = x; dire(x); if (x > cible + 8000) { stop(); return false; } return true; });
  const stop = () => { const e = Math.abs(vrai.current - cible); dire(vrai.current); mettre('bilan'); cumuler(total + e); };
  useEffect(() => avance(tour + (etat === 'bilan' ? 1 : 0)), [tour, etat]);
  const visible = etat !== 'court' || t < 2000 || (aide && t < cible - 1000);
  return html`<${Etapes} n=${tour + 1} total=${2} /><p class="attente">Ouvre les portes à ${d.cibles[tour]} secondes pile.</p>
    <div class=${'portes' + (etat === 'bilan' ? ' ouvertes' : '')} aria-hidden="true"><b></b><i></i><i></i></div>
    <p class="grand-chiffre">${visible ? (t / 1000).toFixed(2).replace('.', ',') : '· · ·'}</p>
    ${etat === 'pret' && html`<button class="principal large geant" onPointerDown=${() => mettre('court')}>Arriver à l’arrêt</button>`}
    ${etat === 'court' && html`<button class="stop large geant" onPointerDown=${stop}>Ouvrir les portes</button>`}
    ${etat === 'bilan' && html`<button class="principal large" onClick=${() => { if (tour) fini(total); else { aller(1); dire(0); mettre('pret'); } }}>${tour ? 'Valider' : 'Arrêt suivant'}</button>`}`;
}

function Nombre({ fini, unite, placeholder = 'Ta réponse' }) {
  const [x, ecrire] = useState('');
  return html`<form class="saisie" onSubmit=${(e) => { e.preventDefault(); if (x !== '') fini(Number(x)); }}><input inputmode="numeric" autofocus aria-label=${placeholder} placeholder=${unite || placeholder} value=${x} onInput=${(e) => ecrire(e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6))} /><button class="principal">Valider</button></form>`;
}

function Compte({ d, aide, fini, avance }) {
  const pense = useChrono(), [tour, aller] = useState(0), [voit, montrer] = useState(true), [total, cumuler] = useState(0), t = d.tours[tour];
  useEffect(() => { montrer(true); const x = setTimeout(() => { montrer(false); pense.lancer(); }, 2600); return () => clearTimeout(x); }, [tour]);
  useEffect(() => avance(tour), [tour]);
  const repondre = (n) => { const e = total + Math.min(60, Math.abs(n - t.n)); pense.arreter(); if (tour >= 2) fini(e, pense.total()); else { cumuler(e); aller(tour + 1); } };
  return html`<${Etapes} n=${tour + 1} total=${3} /><div class="foule">${voit && t.places.map(([x, y], i) => html`<i key=${i} style=${{ left: `${x}%`, top: `${y}%` }}></i>`)}${!voit && html`<p>Combien étaient-ils ?</p>`}</div>
    ${aide && html`<p class="aide-secrete">Entre ${t.n - t.decalage} et ${t.n - t.decalage + 2}</p>`}
    ${!voit && html`<${Nombre} key=${tour} fini=${repondre} placeholder="Nombre de passagers" />`}`;
}

function Suite({ d, aide, fini, avance }) {
  const pense = useChrono(), [niveau, monter] = useState(1), [allume, allumer] = useState(-1), [pos, avancer] = useState(-1); // pos -1 : démonstration
  useEffect(() => {
    if (pos !== -1) return undefined;
    const ts = [];
    d.suite.slice(0, niveau).forEach((s, i) => { ts.push(setTimeout(() => allumer(s), 500 + i * 480), setTimeout(() => allumer(-1), 500 + i * 480 + 330)); });
    ts.push(setTimeout(() => { avancer(0); pense.lancer(); }, 500 + niveau * 480));
    return () => ts.forEach(clearTimeout);
  }, [niveau, pos]);
  useEffect(() => avance(niveau - 1), [niveau]);
  const toucher = (s) => {
    if (pos < 0) return;
    if (s !== d.suite[pos]) { vibrer(150); pense.arreter(); fini(niveau - 1, pense.total()); return; }
    allumer(s); setTimeout(() => allumer(-1), 150);
    if (pos + 1 < niveau) { avancer(pos + 1); return; }
    pense.arreter();
    if (niveau >= d.suite.length) fini(niveau, pense.total()); else { monter(niveau + 1); avancer(-1); }
  };
  return html`<p class="attente">${pos < 0 ? 'Regarde bien…' : 'À toi !'}</p><p class="note">Suite de ${niveau}</p><div class="sieges-jeu">${[0, 1, 2, 3, 4, 5].map((s) => html`<button key=${s} aria-label=${`Siège ${s + 1}`} class=${`s${s}` + (allume === s ? ' allume' : '') + (aide && pos >= 0 && d.suite[pos] === s ? ' souffle' : '')} onPointerDown=${() => toucher(s)}></button>`)}</div>`;
}

const VALISES = ['#D9480F', '#1557D6', '#B3176C', '#1D7312', '#111111', '#E0A800'], MOTIFS = ['●', '▲', '■', '★', '✚', '♥'];
function Paires({ d, aide, fini, avance }) {
  const [ouvertes, ouvrir] = useState([]), [trouvees, trouver] = useState([]), [apercu, montrer] = useState(aide), debut = useRef(performance.now()), erreurs = useRef(0);
  useEffect(() => { if (!aide) return undefined; const t = setTimeout(() => { debut.current = performance.now(); montrer(false); }, 3000); return () => clearTimeout(t); }, []);
  useEffect(() => avance(trouvees.length / 2), [trouvees.length]);
  const toucher = (i) => {
    if (apercu || ouvertes.length === 2 || ouvertes.includes(i) || trouvees.includes(i)) return;
    const o = [...ouvertes, i]; ouvrir(o);
    if (o.length < 2) return;
    if (d.cartes[o[0]] === d.cartes[o[1]]) { const t = [...trouvees, ...o]; trouver(t); ouvrir([]); if (t.length === 12) fini(performance.now() - debut.current + erreurs.current * 500); } else { erreurs.current++; setTimeout(() => ouvrir([]), 600); }
  };
  return html`<p class="note">${pluriel(trouvees.length / 2, 'paire')} sur 6</p><div class="valises">${d.cartes.map((c, i) => { const v = apercu || ouvertes.includes(i) || trouvees.includes(i); return html`<button key=${i} aria-label=${v ? `Valise ${c + 1}` : 'Valise fermée'} class=${v ? 'ouverte' : ''} style=${v ? { background: VALISES[c] } : {}} onPointerDown=${() => toucher(i)}>${v ? MOTIFS[c] : ''}</button>`; })}</div>`;
}

function Calcul({ d, aide, fini, avance }) {
  const [i, aller] = useState(0), score = useRef(0), [flash, dire] = useState(''), dernier = useDernier(), reste = useRebours(25, () => fini(score.current, dernier.t)), q = d.questions[i % d.questions.length];
  useEffect(() => avance(score.current), [i]);
  const choisir = (x) => { const ok = x === q.bon; dernier.noter(); score.current += ok ? 1 : -1; dire(ok ? 'juste' : 'rate'); if (!ok) vibrer(60); aller(i + 1); };
  return html`<${Jauge} v=${reste} /><div class=${`monnaie ${flash}`} key=${i}><p class="billet-prix"><small>Billet de bus</small>${euros(q.prix)}</p><p class="recu"><small>On te donne</small>${euros(q.donne)}</p></div><p class="attente">Tu rends combien ?</p>
    <div class="quatre">${q.choix.map((x) => html`<button key=${x} class=${'simple' + (aide && x === q.bon ? ' gros' : '')} onPointerDown=${() => choisir(x)}>${euros(x)}</button>`)}</div><p class="note">${pluriel(score.current, 'point')}</p>`;
}

function Intrus({ d, aide, fini, avance }) {
  const [i, aller] = useState(0), score = useRef(0), dernier = useDernier(), reste = useRebours(25, () => fini(score.current, dernier.t)), q = d.tours[i % d.tours.length];
  useEffect(() => avance(score.current), [i]);
  const choisir = (k) => { dernier.noter(); if (k === q.i) score.current++; else { score.current--; vibrer(60); } aller(i + 1); };
  return html`<${Jauge} v=${reste} /><div key=${i} class="couleurs sieges-couleur" style=${{ '--t': q.t }}>${Array.from({ length: q.t * q.t }, (_, k) => html`<button key=${k} aria-label=${`Siège ${k + 1}`} class=${aide && k === q.i ? 'fremit' : ''} style=${{ background: `hsl(${q.teinte} 60% ${k === q.i ? 50 + q.ecart : 50}%)` }} onPointerDown=${() => choisir(k)}></button>`)}</div><p class="note">${pluriel(score.current, 'trouvé')}</p>`;
}

function Klaxons({ d, aide, fini, avance }) {
  const PAS = 760, pense = useChrono(), [i, aller] = useState(-1), [pris, prendre] = useState(null), score = useRef(0);
  useEffect(() => { const t = setTimeout(() => { pense.arreter(); if (i + 1 >= d.suite.length) fini(score.current, pense.total()); else { aller(i + 1); prendre(null); pense.lancer(); } }, i < 0 ? 700 : PAS); return () => clearTimeout(t); }, [i]);
  useEffect(() => avance(score.current), [i, pris]);
  const q = d.suite[i], suivant = d.suite[i + 1];
  const toucher = (c) => { if (pris !== null || !q || c !== q.c) { if (q && pris === null) score.current--; return; } prendre(c); if (!q.rouge) pense.arreter(); score.current += q.rouge ? -2 : 1; vibrer(q.rouge ? 150 : 20); };
  return html`<${Jauge} v=${1 - Math.max(0, i) / d.suite.length} /><div class="klaxons">${Array.from({ length: 9 }, (_, c) => html`<button key=${c} aria-label=${q?.c === c ? (q.rouge ? 'Klaxon rouge' : 'Klaxon vert') : 'Vide'} class=${(q?.c === c && pris !== c ? (q.rouge ? 'rouge' : 'vert') : '') + (aide && suivant?.c === c && q?.c !== c ? (suivant.rouge ? ' ombre non' : ' ombre') : '')} onPointerDown=${() => toucher(c)}>${q?.c === c && pris !== c ? (q.rouge ? '✕' : '!') : ''}</button>`)}</div><p class="note">${pluriel(score.current, 'point')}</p>`;
}

function Frein({ d, aide, fini, avance }) {
  const [n, aller] = useState(0), [x, bouger] = useState(0), [etat, mettre] = useState('pret'), total = useRef(0), pos = useRef(0), a = d.arrets[n], duree = a.duree * (aide ? 1.33 : 1);
  useImages(etat === 'roule', (t) => { pos.current = Math.min(100, (t / duree) * 100); bouger(pos.current); if (pos.current >= 100) { freiner(); return false; } return true; });
  useEffect(() => avance(n + (etat === 'bilan' ? 1 : 0)), [n, etat]);
  const freiner = () => { total.current += Math.abs(pos.current - a.x); mettre('bilan'); setTimeout(() => { if (n >= 4) fini(total.current / 5); else { aller(n + 1); pos.current = 0; bouger(0); mettre('pret'); } }, 900); };
  return html`<${Etapes} n=${n + 1} total=${5} /><div class="route-frein"><b style=${{ left: `${a.x}%` }}></b><i style=${{ left: `${x}%` }}></i></div>
    <p class="attente">${etat === 'bilan' ? `${Math.round(Math.abs(x - a.x))} m de l’arrêt` : 'Arrête l’avant du bus sur le panneau.'}</p>
    ${etat === 'pret' ? html`<button class="principal large geant" onPointerDown=${() => mettre('roule')}>Rouler</button>` : html`<button class="stop large geant" disabled=${etat !== 'roule'} onPointerDown=${freiner}>Freiner</button>`}`;
}

const vitesse = (p) => Math.min(7.5, 1.7 + p * 0.055); // rangées par seconde, de plus en plus vite
function Slalom({ d, aide, fini, avance, rivaux }) {
  const [voie, changer] = useState(1), [p, avancer] = useState(0), jeu = useRef({ voie: 1, p: 0, t: 0, vu: -1, vie: aide ? 1 : 0, coups: 0 }), [touche, choquer] = useState(false);
  jeu.current.voie = voie;
  const autres = useRef({}), recus = useRef({}); // les autres bus, sur la même route
  rivaux.forEach((r) => {
    if (!r.etat || r.etat[1] === undefined || recus.current[r.id] === r.etat) return;
    recus.current[r.id] = r.etat;
    const q = autres.current[r.id] ??= { p: p }, vise = r.etat[0] / 8 + (r.fini ? 0 : 0.3 * vitesse(r.etat[0] / 8)); // 0,3 s : le temps que le message arrive
    q.p = r.fini || Math.abs(q.p - vise) > 2 ? vise : q.p + (vise - q.p) * 0.3;
    q.voie = r.etat[1];
  });
  rivaux.forEach((r) => { const q = autres.current[r.id]; if (q && r.fini && !q.arret) { q.arret = true; if (r.etat) q.p = r.etat[0] / 8; } });
  useImages(true, (t) => {
    const j = jeu.current, dt = Math.min(60, t - j.t); j.t = t;
    j.p += (dt / 1000) * vitesse(j.p);
    const i = Math.floor(j.p - 3);
    if (i > j.vu) { j.vu = i; if (d.rangs[i]?.[j.voie]) { vibrer(120); if (!j.vie) { fini(Math.round(j.p * 8), j.coups); return false; } j.vie--; choquer(true); setTimeout(() => choquer(false), 500); } }
    if (j.p >= d.rangs.length) { fini(Math.round(j.p * 8), j.coups); return false; }
    avancer(j.p); avance(j.p * 8, j.voie);
    for (const q of Object.values(autres.current)) if (!q.arret) q.p += (dt / 1000) * vitesse(q.p); // entre deux messages, on prolonge
    return true;
  });
  const aller = (k) => { jeu.current.coups++; changer((v) => Math.min(2, Math.max(0, v + k))); };
  return html`<p class="note">${Math.round(p * 8)} m</p><div class="slalom" onPointerDown=${(e) => { const r = e.currentTarget.getBoundingClientRect(); aller(e.clientX - r.left < r.width / 2 ? -1 : 1); }}>
    ${d.rangs.map((r, i) => { const y = p - i; return y > -0.6 && y < 4.4 && r.map((c, v) => c && html`<b key=${`${i}-${v}`} style=${{ left: `${v * 33.33}%`, top: `${(y / 4) * 100 - 12}%` }}></b>`); })}
    ${rivaux.map((r, k) => { const q = autres.current[r.id], d2 = q && q.p - p; return q && q.voie !== undefined && d2 < 3.6 && d2 > -1.2 && html`<u key=${r.id} class=${q.arret ? 'arret' : ''} style=${{ left: `${q.voie * 33.33 + ((k % 3) - 1) * 2.5}%`, top: `${75 - d2 * 25 + (k % 2 ? 2.5 : -2.5)}%` }}><span>${r.nom.slice(0, 5)}</span></u>`; })}
    <i class=${touche ? 'touche' : ''} style=${{ left: `${voie * 33.33}%` }}></i></div><p class="note">Touche à gauche ou à droite pour changer de voie.</p>`;
}

function Doigts({ aide, fini, avance }) {
  const [parti, partir] = useState(false), [n, compter] = useState(0), vrai = useRef(0), f = useRef(0), t0 = useRef(0), dernier = useRef(0);
  const [r, dire] = useState(1);
  useImages(parti, (t) => { const reste = 1 - t / 8000; dire(Math.max(0, reste)); if (reste <= 0) { fini(vrai.current, dernier.current); return false; } return true; });
  const taper = () => { if (!parti) { partir(true); t0.current = performance.now(); } dernier.current = performance.now() - t0.current; f.current++; vrai.current += aide && f.current % 4 === 0 ? 2 : 1; compter(vrai.current); };
  useEffect(() => avance(n), [n]);
  const gonfle = 0.55 + 0.45 * (1 - Math.exp(-n / 35)); // toujours plus rond, sans jamais déborder
  return html`<${Jauge} v=${r} /><button class="pompe" onPointerDown=${taper}><span class="pneu" style=${{ transform: `scale(${0.8 + gonfle * 0.2}, ${gonfle})` }}><i></i></span><b>${parti ? n : 'Pompe pour commencer'}</b></button>`;
}

function Ordre({ d, aide, fini, avance }) {
  const [n, aller] = useState(1), debut = useRef(performance.now()), [rate, rater] = useState(0);
  useEffect(() => avance(n - 1), [n]);
  const toucher = (x) => { if (x !== n) { if (x > n) { rater(x); vibrer(60); debut.current -= 1000; } return; } if (n === 16) fini(performance.now() - debut.current); else { aller(n + 1); rater(0); } };
  return html`<p class="note">Prochain : ${n}. Une erreur coûte une seconde.</p><div class="numeros-jeu">${d.places.map((x) => html`<button key=${x} class=${(x < n ? 'fait' : '') + (rate === x ? ' rate' : '') + (aide && x === n ? ' gras' : '')} onPointerDown=${() => toucher(x)}>${x}</button>`)}</div>`;
}

function Estime({ d, aide, fini, avance }) {
  const debut = useRef(performance.now()), [i, aller] = useState(0), [total, cumuler] = useState(0), q = d.questions[i];
  useEffect(() => avance(i), [i]);
  const repondre = (x) => { const e = total + Math.min(100, q.annee ? Math.abs(x - q.n) : (Math.abs(x - q.n) / q.n) * 100); if (i >= 2) fini(e / 3, performance.now() - debut.current); else { cumuler(e); aller(i + 1); } };
  return html`<${Etapes} n=${i + 1} total=${3} /><p class="grande-question">${q.texte}</p>${aide && html`<p class="aide-secrete">Entre ${q.fourchette[0]} et ${q.fourchette[1]}</p>`}<${Nombre} key=${i} fini=${repondre} unite=${q.unite ? `en ${q.unite}` : q.annee ? 'une année' : 'un numéro'} placeholder="Ton estimation" />`;
}

const ENCRES = [['Rouge', '#CF2A1B', 'rouge'], ['Bleu', '#1557D6', 'bleue'], ['Vert', '#2FA31B', 'verte'], ['Jaune', '#FFC93C', 'jaune']];
function Couleurs({ d, aide, fini, avance }) {
  const [i, aller] = useState(0), score = useRef(0), dernier = useDernier(), reste = useRebours(20, () => fini(score.current, dernier.t)), q = d.mots[i % d.mots.length];
  useEffect(() => avance(score.current), [i]);
  const choisir = (c) => { dernier.noter(); if (c === q.mot) score.current++; else { score.current--; vibrer(60); } aller(i + 1); };
  return html`<${Jauge} v=${reste} /><p class="ligne-bus" style=${{ background: ENCRES[q.encre][1] }}><small>Ligne</small>${ENCRES[q.mot][2]}</p><div class="quatre encres">${q.ordre.map((c) => html`<button key=${c} aria-label=${ENCRES[c][0]} style=${{ background: ENCRES[c][1] }} class=${aide && c === q.mot ? 'point-coin' : ''} onPointerDown=${() => choisir(c)}></button>`)}</div><p class="note">${pluriel(score.current, 'point')}</p>`;
}

function Chemin({ d, aide, fini, avance }) {
  const pense = useChrono(), [n, aller] = useState(0), [vu, montrer] = useState(0), [pos, avancer] = useState(0), [faux, rater] = useState(null), total = useRef(0), c = d.niveaux[n], PAS = 260 - n * 25;
  useEffect(() => { const ts = Array.from({ length: 6 }, (_, i) => setTimeout(() => montrer(i + 1), 400 + i * PAS)); ts.push(setTimeout(() => { montrer(7); pense.lancer(); }, 400 + 6 * PAS + 500)); return () => ts.forEach(clearTimeout); }, [n]);
  const fin = () => { pense.arreter(); setTimeout(() => { if (n >= 3) fini(total.current, pense.total()); else { montrer(0); avancer(0); rater(null); aller(n + 1); } }, 700); };
  const toucher = (ligne, col) => { if (vu < 7 || faux || pos >= 6 || ligne !== pos) return; if (c[ligne] === col) { total.current++; avancer(pos + 1); if (pos === 5) fin(); } else { vibrer(120); rater([ligne, col]); fin(); } };
  useEffect(() => avance(total.current), [pos, n]);
  return html`<${Etapes} n=${n + 1} total=${4} /><p class="attente">${vu < 7 ? 'Retiens l’itinéraire…' : 'À toi, de bas en haut.'}</p><p class="borne">Arrivée</p><div class="chemin">${[5, 4, 3, 2, 1, 0].map((l) => [0, 1, 2, 3, 4].map((x) => {
    const bon = c[l] === x; return html`<button key=${`${l}-${x}`} aria-label=${`Ligne ${l + 1}, case ${x + 1}`} class=${((vu < 7 && bon && l < vu) || (bon && (l < pos || (faux && l <= pos))) ? 'plein' : '') + (faux?.[0] === l && faux[1] === x ? ' faux' : '') + (vu >= 7 && l === pos && !faux ? ' rang' : '') + (aide && vu >= 7 && bon ? ' voile' : '')} onPointerDown=${() => toucher(l, x)}></button>`; }))}</div><p class="borne">Départ</p>`;
}

const ECRANS = { reflexe: Reflexe, chrono: Chrono, compte: Compte, suite: Suite, paires: Paires, calcul: Calcul, intrus: Intrus, klaxons: Klaxons, frein: Frein, slalom: Slalom, doigts: Doigts, ordre: Ordre, estime: Estime, couleurs: Couleurs, chemin: Chemin };

/** La petite route : un bus par joueur, qui avance avec son chiffre. Trois couloirs au plus, et les bus ne se cachent jamais. */
export function Course({ mini, joueurs }) {
  const m = miniDe(mini);
  if (m.etapes) joueurs = joueurs.map((j) => (j.fini ? { ...j, n: m.but } : j));
  const but = Math.max(m.but, ...joueurs.map((j) => j.n ?? 0)), L = 23, n = Math.min(3, joueurs.length), places = {};
  for (let c = 0; c < n; c++) {
    const rang = joueurs.filter((_, i) => i % n === c).map((j) => [j.id, (Math.max(0, j.n ?? 0) / but) * (100 - L)]).sort((a, b) => a[1] - b[1]);
    for (let i = 1; i < rang.length; i++) rang[i][1] = Math.max(rang[i][1], rang[i - 1][1] + L);
    for (let i = rang.length - 1, max = 100 - L; i >= 0; i--) { rang[i][1] = Math.min(rang[i][1], max); max = rang[i][1] - L; }
    for (const [id, x] of rang) places[id] = [c, x];
  }
  return html`<ul class="course" aria-label="Avancée des joueurs" style=${{ '--n': n }}>${joueurs.map((j) => html`<li key=${j.id} class=${(j.moi ? 'moi' : '') + (j.fini ? ' fini' : '')} style=${{ left: `${places[j.id][1]}%`, top: `calc(${places[j.id][0]} * 1.55rem + .2rem)`, width: `${L}%` }}><span>${j.nom}</span><b>${j.fini && m.etapes ? '✓' : j.n ?? 0}</b></li>`)}</ul>`;
}

/** Les joueurs de la manche avec leur avancée. n : mon propre chiffre, sans attendre le serveur. */
export function useCourse(v, n) {
  const recu = useAvances(v.manche);
  return v.ordre.map((id) => ({ id, nom: v.joueurs.find((j) => j.id === id)?.nom ?? '?', moi: id === v.moi, etat: recu[id], n: (id === v.moi ? n : null) ?? recu[id]?.[0], fini: v.ontFini.includes(id) }));
}

const RYTHME = 350; // ms entre deux envois, pour ne pas manger le forfait
/** En ligne : la petite route au-dessus, puis le mini-jeu. */
function EnCourse({ v, envoyer, Jeu, ...props }) {
  const [moi, dire] = useState(0), r = useRef({ t: 0, attente: null }), joueurs = useCourse(v, moi);
  useEffect(() => () => { const c = r.current; if (c.attente) { clearTimeout(c.attente); envoyer(...c.a); } }, []); // en partant, on envoie le dernier chiffre
  const avance = (n, x) => {
    const c = r.current;
    c.a = [Math.round(n), x];
    if (c.attente || (c.b && c.b[0] === c.a[0] && c.b[1] === x)) return;
    c.attente = setTimeout(() => { c.attente = null; c.t = performance.now(); c.b = c.a; dire(c.a[0]); envoyer(...c.a); }, Math.max(0, RYTHME - (performance.now() - c.t)));
  };
  return html`<${Course} mini=${v.mini} joueurs=${joueurs} /><div class="mini"><${Jeu} ...${props} avance=${(n, x) => { avance(n, x); }} rivaux=${joueurs.filter((j) => !j.moi)} /></div>`;
}

function Decompte({ depart, decalage, parti }) {
  const reste = () => depart - Date.now() - decalage, [n, dire] = useState(() => Math.ceil(reste() / 1000)), fin = useRef(parti);
  fin.current = parti;
  useEffect(() => { const t = setInterval(() => { const r = reste(); if (r <= 0) { clearInterval(t); fin.current(); } else dire(Math.ceil(r / 1000)); }, 50); return () => clearInterval(t); }, [depart]);
  return html`<p class="decompte" role="timer">${Math.min(3, Math.max(1, n))}</p>`;
}

const DUREE_ESSAI = 20_000;
/** Un essai pour comprendre : un autre tirage, et rien ne compte. */
function Essai({ id, aide, finir }) {
  const m = miniDe(id), Jeu = ECRANS[id], d = useRef(null), fini = useRef(finir);
  d.current ??= m.creer(Math.random);
  fini.current = finir;
  useEffect(() => { const t = setTimeout(() => fini.current(null), DUREE_ESSAI); return () => clearTimeout(t); }, []);
  return html`<div class="bandeau-essai"><strong>Essai, ça ne compte pas</strong><button class="simple" onClick=${() => finir(null)}>J’ai compris</button></div>
    <div class="mini"><${Jeu} d=${d.current} aide=${aide} fini=${(x) => finir(x)} avance=${rien} rivaux=${[]} /></div>`;
}

/** Carte de consigne, puis le mini-jeu. La carte a la même forme avec ou sans aide.
 *  enLigne : { v, decalage, pret, avancer } quand chacun a son téléphone. Le départ est alors donné à tous en même temps. */
export function Mini({ id, tirage, aide, nb = 1, complices = [], fini, enLigne }) {
  const v = enLigne?.v, [etape, aller] = useState('carte'), [bilan, noter] = useState(null), envoye = useRef(false), m = miniDe(id), Jeu = ECRANS[id];
  const debut = useRef(0), finir = (x, d) => { if (!envoye.current) { envoye.current = true; fini(x, d ?? performance.now() - debut.current); } };
  const partir = () => { debut.current = performance.now(); aller('jeu'); };
  if (etape === 'jeu') return enLigne ? html`<${EnCourse} v=${v} envoyer=${enLigne.avancer} Jeu=${Jeu} d=${tirage} aide=${aide} fini=${finir} />` : html`<div class="mini"><${Jeu} d=${tirage} aide=${aide} fini=${finir} avance=${rien} rivaux=${[]} /></div>`;
  if (v?.depart) return html`<h2>${m.nom}</h2><p>${m.consigne}</p><${Decompte} depart=${v.depart} decalage=${enLigne.decalage} parti=${partir} />`;
  if (etape === 'essai') return html`<${Essai} id=${id} aide=${aide} finir=${(x) => { noter(x === null ? 'Essai terminé.' : `Ton essai : ${m.dire(Math.min(m.max, Math.max(m.min, x)))}.`); aller('carte'); scrollTo(0, 0); }} />`;
  const pret = v?.prets.includes(v.moi), manque = v ? v.ordre.length - v.prets.length : 0;
  return html`<h2>${m.nom}</h2><${Demo} id=${id} /><p class="consigne">${m.consigne}</p>
    <div class="mot-secret"><p>${!aide ? 'Tu joues sans aide' : complices.length ? `Tu es imposteur avec ${liste(complices)}. Votre aide :` : 'C’est toi l’imposteur. Ton aide :'}</p><strong class="long">${aide ? m.aide : nb > 1 ? `${nb} personnes trichent. Observe bien les scores.` : 'Quelqu’un d’autre triche. Observe bien les scores.'}</strong></div>
    <footer class="barre-bas">${(bilan || enLigne) && html`<p class="note">${pret ? `On attend encore ${pluriel(manque, 'joueur')}.` : bilan ?? 'Le départ est donné dès que tout le monde est prêt.'}</p>`}
      <div class="deux-boutons"><button class="simple" disabled=${pret} onClick=${() => aller('essai')}>${bilan ? 'Réessayer' : 'Faire un essai'}</button><button class="principal" disabled=${pret} onClick=${enLigne ? enLigne.pret : partir}>${!enLigne ? 'Jouer' : pret ? 'Tu es prêt' : 'Je suis prêt'}</button></div></footer>`;
}
const rien = () => {};
