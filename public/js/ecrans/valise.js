// La valise piégée
import { html, nomDe, useEffect, useRef } from '../ui.js';
import { Ecran } from './commun.js';

let audio = null; // le son n'est autorisé qu'après un toucher
const preparerSon = () => { try { audio ??= new AudioContext(); audio.resume(); } catch { /* sans son */ } };
function bip(frequence, duree, volume) {
  if (audio?.state !== 'running') return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = 'square'; o.frequency.setValueAtTime(frequence, t);
  g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + duree);
}

/** Tic-tac irrégulier : il ne dit rien du temps qu'il reste. */
function useTicTac(phase, fort) {
  const avant = useRef(phase);
  useEffect(() => {
    if (phase === 'boum' && avant.current === 'tictac') { bip(70, 0.9, 0.5); try { navigator.vibrate?.([400, 80, 400]); } catch { /* pas grave */ } }
    avant.current = phase;
    if (phase !== 'tictac') return undefined;
    let t, n = 0;
    const tic = () => { bip(n++ % 2 ? 900 : 1200, 0.05, fort ? 0.15 : 0.05); if (fort) try { navigator.vibrate?.(15); } catch { /* pas grave */ } t = setTimeout(tic, 300 + Math.random() * 350); };
    tic();
    return () => clearTimeout(t);
  }, [phase, fort]);
}

const Valise = ({ etat }) => html`<svg class=${'valise ' + etat} viewBox="0 0 120 92" aria-hidden="true"><path d="M44 20v-7q0-6 6-6h20q6 0 6 6v7" fill="none" stroke="#10261A" stroke-width="6" /><rect x="8" y="20" width="104" height="66" rx="12" /><path d="M28 20v66M92 20v66" stroke="#10261A" stroke-width="5" /><circle cx="60" cy="53" r="13" fill="#10261A" /><path d="M60 45v8l5 4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" /></svg>`;
const Vies = ({ v }) => html`<ul class="vies">${v.ordre.map((p) => html`<li key=${p} class=${(v.vies[p] ? '' : 'mort') + (p === v.porteur && v.phase !== 'fin' ? ' tient' : '')}><strong>${nomDe(v, p)}</strong><span aria-label=${`${v.vies[p]} vies`}>${'●'.repeat(v.vies[p])}${'○'.repeat(v.viesMax - v.vies[p])}</span></li>`)}</ul>`;

function Valises({ v, faire, moi, boutonsFin }) {
  const tiens = v.local || v.porteur === moi, p = nomDe(v, v.porteur);
  useTicTac(v.phase, tiens);
  useEffect(() => { addEventListener('pointerdown', preparerSon); return () => removeEventListener('pointerdown', preparerSon); }, []);
  return html`<${Ecran} v=${v} texte=${{ pret: 'La valise', tictac: 'Tic, tac…', boum: 'Boum !', fin: 'Terminus' }[v.phase]} etape=${v.phase + v.manche}>${{
    pret: () => html`<p class="note">${v.manche === 1 ? 'Asseyez-vous dans l’ordre de la liste : la valise passe au suivant.' : 'Nouveau thème.'}</p><p class="grande-question">${v.theme}</p><${Valise} etat="" />
      ${tiens ? html`<button class="principal large geant" onClick=${() => { preparerSon(); faire('ouvrir'); }}>${v.local ? `${p}, lance la valise` : 'Lancer la valise'}</button><button class="lien" onClick=${() => faire('theme')}>Changer de thème</button>` : html`<p class="attente">${p} va lancer la valise.</p>`}<${Vies} v=${v} />`,
    tictac: () => html`<p class="grande-question">${v.theme}</p><${Valise} etat="tic" /><p class="attente">${tiens && !v.local ? 'Vite, dis un mot !' : `${p} a la valise`}</p>
      ${tiens ? html`<button class="stop large geant" onPointerDown=${() => faire('passer', { n: v.passages })}>C’est dit, à ${nomDe(v, v.suivant)} !</button>` : ''}
      ${v.avant && (v.local || v.avant !== moi) && html`<button class="simple large" onClick=${() => faire('renvoyer', { n: v.passages })}>Mot refusé, retour à ${nomDe(v, v.avant)}</button>`}
      ${!v.local && html`<${Vies} v=${v} />`}`,
    boum: () => html`<section class="resultat faux"><h2>${nomDe(v, v.perdant)} explose !</h2><p>${v.vies[v.perdant] ? `Il lui reste ${v.vies[v.perdant] > 1 ? `${v.vies[v.perdant]} vies` : 'une vie'}.` : 'Plus de vie : descente du bus.'}</p><${Vies} v=${v} /><button class="principal large" onClick=${() => faire('suivant', { manche: v.manche })}>Continuer</button></section>`,
    fin: () => html`<section class="resultat bon"><h2>${v.gagnant ? `${nomDe(v, v.gagnant)} reste dans le bus !` : 'Terminus'}</h2>${boutonsFin}<${Vies} v=${v} /></section>`,
  }[v.phase]()}<//>`;
}
export const ValiseSalon = ({ v, jeu, boutonsFin }) => html`<${Valises} v=${v} faire=${jeu} moi=${v.moi} boutonsFin=${boutonsFin} />`;
export const ValiseLocal = ({ vueDe, agir, boutonsFin }) => { const v = vueDe(null); return html`<${Valises} v=${v} faire=${(t, a) => agir(v.porteur, t, a)} boutonsFin=${boutonsFin} />`; };
