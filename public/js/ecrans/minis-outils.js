// Les outils partagés par les écrans des mini-jeux.
import { html, useEffect, useRef, useState } from '../ui.js';

export const vibrer = (n) => { try { navigator.vibrate?.(n); } catch { /* pas grave */ } };

/** Appelle f(temps écoulé en ms) à chaque image tant que actif est vrai. */
export function useImages(actif, f) {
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
export function useRebours(s, fin) {
  const [reste, dire] = useState(1), f = useRef(fin);
  f.current = fin;
  useImages(true, (t) => { const r = 1 - t / (s * 1000); dire(Math.max(0, r)); if (r <= 0) { f.current(); return false; } return true; });
  return reste;
}
/** Temps de réflexion cumulé, en ms : il ne compte pas les démonstrations. */
export function useChrono() {
  const r = useRef(null);
  r.current ??= { somme: 0, t: null, lancer() { this.t = performance.now(); }, arreter() { if (this.t !== null) this.somme += performance.now() - this.t; this.t = null; }, total() { return this.somme; } };
  return r.current;
}
/** Moment de la dernière réponse, en ms : à score égal, celui qui y est arrivé le plus tôt passe devant. */
export function useDernier() {
  const r = useRef(null);
  if (!r.current) { const debut = performance.now(); r.current = { t: 0, noter() { this.t = performance.now() - debut; } }; }
  return r.current;
}
export const Jauge = ({ v }) => html`<div class="jauge"><i style=${{ transform: `scaleX(${v})` }}></i></div>`;
export const Etapes = ({ n, total }) => html`<p class="note">${n} sur ${total}</p>`;


export function Nombre({ fini, unite, placeholder = 'Ta réponse' }) {
  const [x, ecrire] = useState('');
  return html`<form class="saisie" onSubmit=${(e) => { e.preventDefault(); if (x !== '') fini(Number(x)); }}><input inputmode="numeric" autofocus aria-label=${placeholder} placeholder=${unite || placeholder} value=${x} onInput=${(e) => ecrire(e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6))} /><button class="principal">Valider</button></form>`;
}
