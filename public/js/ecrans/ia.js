// L'IA a pris le volant
import { html, Bandeau, Plan, duree, liste, nomDe, pluriel, useEffect, useHaut, useRef, useState } from '../ui.js';
import { MODULES } from '../jeux/modules.js';
import { NIVEAU_MAX } from '../jeux/ia.js';
import { ChoixJoueur, Suivant } from './commun.js';
import { Manuel } from './manuel.js';
import { Module } from './tableau.js';

// ————— TURBO —————
const REPLIQUES = {
  pret: ['Attachez vos ceintures. Ici, c’est moi qui conduis.', 'J’ai réécrit le manuel. Bon courage.', 'Le prochain arrêt ? Il n’y en a pas.', 'Vous revoilà. J’ai tout changé.', 'Votre chauffeur ? Il est en pause. Longue, la pause.'],
  resolu: ['Hé ! Rends-moi ça !', 'Coup de chance.', 'Celui-là ne servait à rien.', 'Qui t’a donné la réponse ?', 'Bon. Il m’en reste d’autres.'],
  faux: ['Raté. C’est moi le chauffeur.', 'Non. Relisez le manuel.', 'Ha ! J’adore ce trajet.', 'Vous êtes sûrs de parler du même module ?', 'Merci pour l’erreur.'],
  avance: ['Hum.', 'Continue, pour voir.', 'Tu bluffes.'],
  bon: ['D’accord, d’accord. Je rends le volant. Pour l’instant.', 'Batterie faible… on se reverra au prochain arrêt.', 'Impossible. Vous avez triché avec votre voix.'],
  perdu: ['Prochain arrêt : nulle part.', 'Le volant est à moi. Merci d’avoir voyagé avec TURBO.', 'Vous parliez tous en même temps, non ?'],
};
const replique = (quoi, n) => REPLIQUES[quoi][n % REPLIQUES[quoi].length];
/** Son visage : une girouette de bus avec deux yeux. Plus on fait d'erreurs, plus elle est contente. */
const Turbo = ({ dit, humeur = 0, eteinte }) => html`<div class="turbo"><svg viewBox="0 0 64 48" aria-hidden="true"><rect x="2" y="4" width="60" height="38" rx="9" fill="#17211B" stroke="#FFC93C" stroke-width="3" /><path d="M14 44v4M50 44v4" stroke="#FFC93C" stroke-width="4" />
  <g fill="none" stroke="#FFC93C" stroke-width="4.500" stroke-linecap="round">${eteinte ? html`<path d="M16 16l7 7M23 16l-7 7M41 16l7 7M48 16l-7 7M22 34h20" />` : html`<path d=${`M15 ${14 + humeur}L25 18M49 ${14 + humeur}L39 18`} /><path d="M21 23v1M43 23v1" /><path d=${humeur > 1 ? 'M20 31q12 8 24 0' : humeur ? 'M22 33q10 3 20 0' : 'M22 34h20'} />`}</g></svg><p>${dit}</p></div>`;

const Erreurs = ({ v }) => html`<span class=${'erreurs-ia' + (v.max > 4 ? ' serre' : '')} aria-label=${`${pluriel(v.erreurs, 'erreur')} sur ${v.max}`}>${Array.from({ length: v.max }, (_, i) => html`<i key=${i} class=${i < v.erreurs ? 'on' : ''}>×</i>`)}</span>`;
const Trajet = ({ v }) => { const total = Math.max(10, v.niveau); return html`<${Plan} total=${total} courant=${v.niveau - 1} arrets=${Array.from({ length: total }, (_, i) => { const h = v.historique.filter((x) => x.niveau === i + 1).at(-1); return h ? (h.gagne ? 'bon' : 'faux') : ''; })} />`; };

/** Vibre quand une erreur tombe, pour tout le monde. */
function useSecousse(v) {
  const avant = useRef(v.erreurs);
  useEffect(() => { if (v.erreurs > avant.current) try { navigator.vibrate?.([250, 80, 250]); } catch { /* pas grave */ } avant.current = v.erreurs; }, [v.erreurs]);
}

const pilotes = (v) => liste(v.pilotes.map((p) => nomDe(v, p)));
const NOMS_INFOS = { plaque: 'la plaque', ligne: 'la ligne', valises: 'les valises', voyants: 'les voyants' };
/** À plusieurs pilotes : qui voit quoi. */
const QuiVoitQuoi = ({ v }) => v.infos && html`<p class="qui-ia">${v.pilotes.filter((p) => p !== v.moi && v.infos.some(([, q]) => q === p)).map((p) => html`<span key=${p}><b>${nomDe(v, p)}</b> voit ${liste(v.infos.filter(([, q]) => q === p).map(([x]) => NOMS_INFOS[x]))}.</span>`)}</p>`;

// ————— Avant de partir —————
const Depart = ({ v, children, faire, demarrer }) => html`
  <${Trajet} v=${v} />
  <section class="depart-ia"><h2>Niveau ${v.niveau}</h2><${Turbo} dit=${replique('pret', v.essai - 1)} />
    <dl class="roles"><dt>À débrancher</dt><dd>${pluriel(v.total, 'module')}</dd><dt>Temps</dt><dd>${duree(v.secondes)}</dd><dt>Au tableau de bord</dt><dd>${pilotes(v)}</dd></dl>
    ${v.pilotes.length > 1 && html`<p class="nouveau-ia">Vous êtes nombreux : il y a ${v.pilotes.length} tableaux de bord en même temps. Chaque pilote ne voit qu’une partie des infos du bus, et chaque guide n’a qu’une partie du manuel.</p>`}
    ${v.neufs.length > 0 && html`<p class="nouveau-ia">Nouveau : ${liste(v.neufs.map((x) => x[0].toLowerCase() + x.slice(1)))}.</p>`}${v.avecPortes && html`<p class="nouveau-ia">Nouveau : TURBO ouvre parfois les portes en roulant. Le pilote a 20 secondes pour les refermer.</p>`}</section>
  ${children}
  <footer class="barre-bas"><${Suivant} v=${v} onClick=${() => faire('commencer', { essai: v.essai })}>${demarrer}<//></footer>`;

// ————— Le pilote —————
function Bus({ b }) {
  if (!Object.keys(b).length) return null;
  return html`<section class="bus-ia" aria-label="Le bus">${b.plaque && html`<p class="plaque-ia"><i></i>${b.plaque}</p>`}${b.ligne !== undefined && html`<p><small>Ligne</small><b>${b.ligne}</b></p>`}${b.valises !== undefined && html`<p><small>En soute</small><b>${pluriel(b.valises, 'valise')}</b></p>`}
    ${b.voyants && html`<ul>${b.voyants.map((x) => html`<li key=${x.n} class=${x.on ? 'on' : ''}>${x.n}<small>${x.on ? 'allumé' : 'éteint'}</small></li>`)}</ul>`}</section>`;
}
function Portes({ v, faire, decalage }) {
  const [, maj] = useState(0);
  useEffect(() => { const i = setInterval(() => maj((n) => n + 1), 250); try { navigator.vibrate?.(300); } catch { /* pas grave */ } return () => clearInterval(i); }, []);
  return html`<button class="portes-ia" onClick=${() => faire('portes')}>Portes ouvertes ! Touche ici pour fermer <b>${Math.max(0, Math.ceil((v.portes - Date.now() - decalage) / 1000))} s</b></button>`;
}
/** brouillons : réglages en cours (leviers, lettres…), gardés quand on change de module ou qu'on passe le téléphone. */
function TableauDeBord({ v, faire, decalage, brouillons, verrou }) {
  const libre = v.modules.findIndex((m) => !m.fait), [vu, voir] = useState(brouillons.current.vu ?? libre), [, maj] = useState(0), m = v.modules[vu] ?? v.modules[libre];
  const choisir = (i) => { brouillons.current.vu = i; voir(i); };
  useEffect(() => { // module débranché : on passe au suivant tout seul
    if (!m?.fait || libre < 0) return undefined;
    const t = setTimeout(() => choisir(libre), 900);
    return () => clearTimeout(t);
  }, [m?.fait, vu]);
  const note = (cle, depart) => { const c = `${m.i}-${cle}`; return [brouillons.current[c] ?? depart, (x) => { brouillons.current[c] = x; maj((n) => n + 1); }]; };
  const touche = v.dernier?.m === m.i ? v.dernier : null, aide = v.pagesDe?.[m.type];
  return html`<${Bus} b=${v.bus} /><${QuiVoitQuoi} v=${v} />${v.portes && html`<${Portes} v=${v} faire=${faire} decalage=${decalage} />`}
    <div class="modules-ia" role="tablist" aria-label="Modules">${v.modules.map((x, i) => html`<button key=${i} type="button" role="tab" aria-selected=${i === vu} class=${x.fait ? 'fait' : ''} onClick=${() => choisir(i)}>${x.fait ? '✓ ' : ''}${MODULES[x.type].court}</button>`)}</div>
    <section key=${`${vu}-${touche?.type === 'faux' ? touche.n : ''}`} class=${'module-ia' + (m.fait ? ' fait' : touche?.type === 'faux' ? ' rate' : '')}>
      <h2>${MODULES[m.type].nom}</h2>${!m.fait && aide?.length > 0 && html`<p class="etat-ia gauche">La page est chez <b>${liste(aide.map((p) => nomDe(v, p)))}</b>.</p>`}${m.fait ? html`<p class="debranche">Débranché</p>` : html`<${Module} type=${m.type} d=${m.d} note=${note} verrou=${verrou} affiche=${() => Math.max(0, Math.ceil((v.fin - Date.now() - decalage) / 1000))} jouer=${(a) => faire('module', { ...a, m: m.i, essai: v.essai })} />`}</section>`;
}
const dit = (v) => (v.dernier ? replique(v.dernier.type, v.dernier.n + v.essai) : replique('pret', v.essai - 1));
const Barre = ({ v }) => html`<div class="etat-barre-ia"><strong>${v.faits} sur ${v.total} <small>débranché${v.faits > 1 ? 's' : ''}</small></strong><span>Erreurs</span><${Erreurs} v=${v} /></div>`;

// ————— Après —————
const cause = (v) => (v.cause === 'temps' ? 'Le temps est écoulé.' : v.cause === 'portes' ? 'Dernière erreur : les portes sont restées ouvertes.' : `Dernière erreur, sur « ${MODULES[v.cause]?.nom ?? 'un module'} ».`);
const Bilan = ({ v }) => html`<${Trajet} v=${v} /><section class=${'resultat ' + (v.gagne ? 'bon' : 'faux')}><h2>${v.gagne ? `Niveau ${v.niveau} réussi !` : 'TURBO garde le volant'}</h2><${Turbo} dit=${replique(v.gagne ? 'bon' : 'perdu', v.essai)} humeur=${v.gagne ? 0 : 3} eteinte=${v.gagne} />
  <p>${v.gagne ? `Il restait ${duree(v.reste)}, avec ${v.erreurs ? pluriel(v.erreurs, 'erreur') : 'zéro erreur'}.` : cause(v)}</p>
  ${!v.gagne && html`<ul class="reste-ia">${v.liste.map((m, i) => html`<li key=${i} class=${m.fait ? 'fait' : ''}>${m.fait ? '✓ ' : ''}${MODULES[m.type].nom}</li>`)}</ul>`}</section>`;
const suite = (v) => (!v.gagne ? `Réessayer le niveau ${v.niveau}` : v.niveau >= NIVEAU_MAX ? 'Voir le résultat' : `Passer au niveau ${v.niveau + 1}`);
function Final({ v, children }) {
  const gagnes = v.historique.filter((h) => h.gagne), haut = Math.max(0, ...gagnes.map((h) => h.niveau));
  return html`<${Trajet} v=${v} /><section class=${'resultat ' + (haut ? 'bon' : 'faux')}><h2>${haut >= NIVEAU_MAX ? 'TURBO est débranchée pour de bon' : haut ? `Niveau ${haut} atteint` : 'TURBO garde le volant'}</h2><${Turbo} dit=${replique(haut ? 'bon' : 'perdu', v.essai)} humeur=${haut ? 0 : 3} eteinte=${haut > 0} />
    <p>${v.historique.length ? `${gagnes.length} niveau${gagnes.length > 1 ? 'x' : ''} réussi${gagnes.length > 1 ? 's' : ''} en ${pluriel(v.historique.length, 'essai')}.` : 'Partie arrêtée avant le premier départ.'}</p>${children}</section>`;
}

// ————— Chacun son téléphone —————
export function IaSalon({ v, jeu, decalage, salon, boutonsFin }) {
  const brouillons = useRef({}), essai = useRef(v.essai), pilote = v.pilotes.includes(v.moi), hote = salon?.hote === salon?.moi;
  if (essai.current !== v.essai) { essai.current = v.essai; brouillons.current = {}; }
  useSecousse(v); useHaut(`${v.phase}${v.essai}`);
  const cadre = (texte, dedans, classe = '') => html`<${Bandeau} ligne=${`Niveau ${v.niveau}`} texte=${texte} fin=${v.phase === 'jeu' ? v.fin : null} decalage=${decalage} /><div class=${`corps serre ${classe}`}>${dedans}</div>`;
  if (v.phase === 'pret') return cadre('Au départ', html`<${Depart} v=${v} faire=${jeu} demarrer="Tout le monde est prêt, on part">
    <p>${pilote ? 'Tu es au tableau de bord. Décris bien ce que tu vois, et ne montre pas ton écran.' : `${pilotes(v)} ${v.pilotes.length > 1 ? 'décriront' : 'décrira'} les modules. Toi, tu auras ${v.pilotes.length > 1 ? 'une partie du' : 'le'} manuel sur ton téléphone.`}</p>
    ${!pilote && v.pilotes.map((p) => html`<button key=${p} class="simple large" onClick=${() => jeu('piloter', { de: p })}>Prendre la place de ${nomDe(v, p)} au tableau de bord</button>`)}<//>`);
  if (v.phase === 'jeu') return pilote && v.modules
    ? cadre('Au volant', html`<${Barre} v=${v} /><${TableauDeBord} key=${v.essai} v=${v} faire=${jeu} decalage=${decalage} brouillons=${brouillons} /><${Turbo} dit=${dit(v)} humeur=${v.erreurs} />`, 'cockpit')
    : cadre('Manuel', html`<${Barre} v=${v} />${pilote && html`<section class="fini-ia"><h2>Ton tableau est débranché !</h2><p>Voilà tout le manuel : va aider les autres. On aura peut-être encore besoin de tes infos.</p><div class="cockpit"><${Bus} b=${v.bus} /></div>${v.portes && html`<${Portes} v=${v} faire=${jeu} decalage=${decalage} />`}</section>`}<${QuiVoitQuoi} v=${v} /><${Manuel} key=${v.essai} v=${v} />`);
  if (v.phase === 'bilan') return cadre('Arrêt', html`<${Bilan} v=${v} /><footer class="barre-bas"><${Suivant} v=${v} onClick=${() => jeu('suivant', { essai: v.essai })}>${suite(v)}<//>${hote && html`<button class="lien" onClick=${() => jeu('arreter')}>On s’arrête là</button>`}</footer>`);
  return cadre('Terminus', html`<${Final} v=${v}>${boutonsFin}<//>`);
}

// ————— Un téléphone : deux faces, et le chrono ne s'arrête pas —————
export function IaLocal({ vueDe, agir, boutonsFin }) {
  const v = vueDe(null), brouillons = useRef({}), [face, tourner] = useState({ essai: null }), ici = face.essai === v.essai ? face.cote : 'vers-pilote';
  const faire = (t, a) => agir(v.ordre[0], t, a), aller = (cote) => { tourner({ essai: v.essai, cote }); scrollTo(0, 0); };
  if (brouillons.current.essai !== v.essai) brouillons.current = { essai: v.essai };
  useSecousse(v); useHaut(`${v.phase}${v.essai}`);
  const cadre = (texte, dedans, classe = '') => html`<${Bandeau} ligne=${`Niveau ${v.niveau}`} texte=${texte} fin=${v.phase === 'jeu' ? v.fin : null} /><div class=${`corps serre ${classe}`}>${dedans}</div>`;
  if (v.phase === 'pret') return cadre('Au départ', html`<${Depart} v=${v} faire=${faire} demarrer="Démarrer le chrono"><section><h3>Qui est au tableau de bord ?</h3><${ChoixJoueur} v=${v} choisi=${v.pilotes[0]} onChoix=${(p) => agir(p, 'piloter')} /></section>
    <p class="note">Vous vous passerez le téléphone entre le tableau de bord et le manuel. Le chrono continue, mais vous avez moitié plus de temps. À deux téléphones, dans un salon, c’est encore mieux.</p><//>`);
  if (v.phase === 'jeu') {
    if (ici.startsWith('vers')) { const p = ici === 'vers-pilote'; return cadre(p ? 'Au volant' : 'Manuel', html`<section class="relais"><div class="siege"><p>Passe le téléphone</p><h2>${p ? `à ${nomDe(v, v.pilotes[0])}` : 'aux guides'}</h2><p>${p ? 'Les autres ne regardent pas le tableau de bord.' : `${nomDe(v, v.pilotes[0])} ne regarde pas le manuel.`}</p></div><button class="principal" onClick=${() => aller(p ? 'pilote' : 'guides')}>${p ? 'Voir le tableau de bord' : 'Ouvrir le manuel'}</button></section>`); }
    const p = vueDe(v.pilotes[0]);
    return ici === 'pilote'
      ? cadre('Au volant', html`<${Barre} v=${v} /><${TableauDeBord} key=${v.essai} v=${p} faire=${(t, a) => agir(v.pilotes[0], t, a)} decalage=${0} brouillons=${brouillons} verrou /><footer class="barre-bas"><button class="simple large" onClick=${() => aller('vers-guides')}>Passer aux guides</button></footer>`, 'cockpit')
      : cadre('Manuel', html`<${Barre} v=${v} /><${Manuel} key=${v.essai} v=${v} /><footer class="barre-bas"><button class="principal large" onClick=${() => aller('vers-pilote')}>Rendre à ${nomDe(v, v.pilotes[0])}</button></footer>`);
  }
  if (v.phase === 'bilan') return cadre('Arrêt', html`<${Bilan} v=${v} /><footer class="barre-bas"><${Suivant} v=${v} onClick=${() => faire('suivant', { essai: v.essai })}>${suite(v)}<//><button class="lien" onClick=${() => faire('arreter')}>On s’arrête là</button></footer>`);
  return cadre('Terminus', html`<${Final} v=${v}>${boutonsFin}<//>`);
}
