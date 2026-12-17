// Éléments d'interface communs.
import { html, useEffect, useRef, useState } from '/vendor/preact-htm.js';
export { html, useEffect, useRef, useState };

export const nomDe = (v, id) => v.joueurs.find((j) => j.id === id)?.nom ?? 'Quelqu’un';
export const liste = (noms) => (noms.length < 2 ? noms.join('') : `${noms.slice(0, -1).join(', ')} et ${noms.at(-1)}`);
export const pluriel = (n, mot) => `${n} ${mot}${Math.abs(n) > 1 ? 's' : ''}`;
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export const duree = (s) => (s < 60 ? `${s} s` : s % 60 ? `${Math.floor(s / 60)} min ${s % 60}` : `${s / 60} min`);

const vibrer = (motif) => { try { navigator.vibrate?.(motif); } catch { /* pas grave */ } };

export function useReste(fin, decalage = 0) {
  const calcul = () => (fin ? Math.max(0, Math.ceil((fin - Date.now() - decalage) / 1000)) : null);
  const [, maj] = useState(0);
  useEffect(() => {
    if (!fin) return undefined;
    const i = setInterval(() => maj((n) => n + 1), 250);
    return () => clearInterval(i);
  }, [fin]);
  const reste = calcul();
  useEffect(() => { if (reste === 10) vibrer(80); else if (reste === 0) vibrer([200, 80, 200]); }, [reste]);
  return reste;
}

/** Revient en haut de l'écran à chaque nouvelle étape. */
export const useHaut = (etape) => useEffect(() => { scrollTo(0, 0); }, [etape]);

/** À droite du bandeau : le chat, et pendant une partie le bouton des règles. */
export const coin = { dessiner: null, regles: null, couronnes: {} }; // couronnes : joueur → 1, 2 ou 3, au classement du salon

/** La petite couronne des trois premiers du salon : or, argent, bronze. */
export const Couronne = ({ id }) => {
  const rang = coin.couronnes[id];
  return rang ? html`<svg class="couronne" viewBox="0 0 24 20" role="img" aria-label=${`, ${['premier', 'deuxième', 'troisième'][rang - 1]} du salon`}><path d="M4.500 17.500L2 5.500l6 4.200L12 2l4 7.700 6-4.200-2.500 12z" fill=${['#FFC93C', '#D5DDD8', '#E79A5B'][rang - 1]} stroke="#17211B" stroke-width="1.800" stroke-linejoin="round" /></svg>` : null;
};

export const Retour = ({ onClick, nom = 'Retour' }) => html`<button type="button" class="retour" aria-label=${nom} onClick=${onClick}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>`;

/** Bandeau du haut : où on en est, et le chrono. */
export function Bandeau({ ligne, texte, fin, decalage, titre, retour }) {
  const reste = useReste(fin, decalage);
  return html`<header class="bandeau">
    ${retour && html`<${Retour} onClick=${retour} />`}
    <div class="reperes">${ligne && html`<span class="ligne">${ligne}</span>`}${titre ? html`<h1 class="destination">${texte}</h1>` : html`<span class="destination">${texte}</span>`}</div>
    ${reste !== null && html`<span class=${'chrono' + (reste <= 10 ? ' presse' : '')} role="timer">${mmss(reste)}</span>`}
    ${coin.regles && html`<button type="button" class="bouton-regles" onClick=${coin.regles}>Règles</button>`}
    ${coin.dessiner?.()}
  </header>`;
}

/** Plan de ligne : un arrêt par manche. */
export function Plan({ total, courant, arrets }) {
  return html`<ol class="plan" aria-label=${`Manche ${courant + 1} sur ${total}`}>
    ${Array.from({ length: total }, (_, i) => html`<li key=${i} class=${[arrets[i] ?? '', i === courant ? 'ici' : ''].join(' ')}></li>`)}
  </ol>`;
}

/** Écran « passe le téléphone » : rien de secret n'est affiché tant qu'on n'a pas appuyé. */
export function Relais({ a, detail, bouton, equipe, cle, children }) {
  const [vu, voir] = useState(null);
  if (vu === cle) return children;
  return html`<section class=${'relais' + (equipe === undefined ? '' : ` eq${equipe}`)}>
    <div class="siege">
      <p>Passe le téléphone à</p>
      <h2>${a}</h2>
      ${detail && html`<p>${detail}</p>`}
    </div>
    <button class="principal" onClick=${() => voir(cle)}>${bouton ?? `C’est moi, ${a}`}</button>
  </section>`;
}

/** Un téléphone : bouton pour revoir son secret à l'abri des regards. contenu(id) dessine le secret. */
export function Secret({ bouton, joueurs, contenu }) {
  const [etape, aller] = useState(null); // null | 'choix' | id
  if (!etape) return html`<button class="simple large" onClick=${() => aller('choix')}>${bouton}</button>`;
  const nom = joueurs.find((j) => j.id === etape)?.nom;
  return html`<div class="par-dessus" role="dialog" aria-label=${bouton}>
    ${etape === 'choix' ? html`
      <h2>Qui veut regarder ?</h2>
      <div class="demandes">${joueurs.map((j) => html`<button key=${j.id} class="simple" onClick=${() => aller(j.id)}>${j.nom}</button>`)}</div>
      <button class="lien" onClick=${() => aller(null)}>Annuler</button>`
    : html`<${Relais} cle=${etape} a=${nom} detail="Les autres ne regardent pas.">
        ${contenu(etape)}
        <button class="principal large" onClick=${() => aller(null)}>Cacher</button>
      <//>`}
  </div>`;
}

/** Champ + bouton. onEnvoi renvoie false pour garder le texte. */
export function Saisie({ label, placeholder, bouton, onEnvoi, max = 40, second, auto, valeur = '' }) {
  const [texte, ecrire] = useState(valeur);
  const champ = useRef();
  const envoyer = (f) => {
    if (!texte.trim()) return champ.current.focus();
    if (f(texte.trim()) !== false) ecrire('');
    return champ.current.focus();
  };
  return html`<form class="saisie" onSubmit=${(e) => { e.preventDefault(); envoyer(onEnvoi); }}>
    <input ref=${champ} aria-label=${label} placeholder=${placeholder ?? label} maxlength=${max} value=${texte} autofocus=${auto}
      onInput=${(e) => ecrire(e.target.value)} autocomplete="off" enterkeyhint="send" />
    <button class="principal">${bouton}</button>
    ${second && html`<button type="button" class="simple" onClick=${() => envoyer(second.onEnvoi)}>${second.bouton}</button>`}
  </form>`;
}

/** Bouton qui demande un deuxième appui. */
export function Confirmer({ children, question, onOui, classe = 'simple' }) {
  const [arme, armer] = useState(false);
  useEffect(() => {
    if (!arme) return undefined;
    const t = setTimeout(() => armer(false), 4000);
    return () => clearTimeout(t);
  }, [arme]);
  return html`<button type="button" class=${classe + (arme ? ' arme' : '')} onClick=${() => { if (arme) { armer(false); onOui(); } else armer(true); }}>
    ${arme ? question : children}
  </button>`;
}

export function Avis({ avis }) {
  const [visible, voir] = useState(false);
  useEffect(() => {
    if (!avis) return undefined;
    voir(true); vibrer(40);
    const t = setTimeout(() => voir(false), 4500);
    return () => clearTimeout(t);
  }, [avis?.n]);
  return html`<div class="avis" role="status">${visible && avis && html`<p onClick=${() => voir(false)}>${avis.message}</p>`}</div>`;
}

/** Garde l'écran allumé pendant la partie. */
export function useEcranAllume() {
  useEffect(() => {
    let verrou = null;
    const demander = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((v) => { verrou = v; }, () => {}); };
    demander();
    document.addEventListener('visibilitychange', demander);
    return () => { document.removeEventListener('visibilitychange', demander); verrou?.release(); };
  }, []);
}
