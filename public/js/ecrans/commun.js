// Morceaux d'écran partagés par plusieurs jeux.
import { html, Bandeau, Couronne, nomDe, useEffect, useHaut, useState, liste, pluriel, useReste } from '../ui.js';

/** Une grille de joueurs à toucher. */
export const ChoixJoueur = ({ v, ids = v.ordre, choisi, onChoix }) => html`<div class="choix-joueur">
  ${ids.map((p) => html`<button key=${p} type="button" class="simple" aria-pressed=${Array.isArray(choisi) ? choisi.includes(p) : choisi === p} onClick=${() => onChoix(p)}>${nomDe(v, p)}<${Couronne} id=${p} /></button>`)}
</div>`;

/** Classement, du meilleur au moins bon (ex aequo compris). */
export function Classement({ v, points, unite = 'point', rangs = points, detail }) { // rangs : valeur qui classe, si les points ne suffisent pas
  const r = (p) => rangs[p] ?? 0, liste = [...v.ordre].map((p) => [p, points[p] ?? 0]).sort((a, b) => r(b[0]) - r(a[0]));
  return html`<ol class="classement">${liste.map(([p, n]) => {
    const rang = liste.filter(([q]) => r(q) > r(p)).length + 1;
    return html`<li key=${p} class=${rang === 1 && n > 0 ? 'premier' : ''}><span>${rang}</span><strong>${nomDe(v, p)}<${Couronne} id=${p} />${detail && html`<small>${detail(p)}</small>`}</strong><b>${n} ${unite}${n > 1 && !unite.endsWith('s') ? 's' : ''}</b></li>`;
  })}</ol>`;
}

export const gagnants = (v, points) => {
  const max = Math.max(0, ...v.ordre.map((p) => points[p] ?? 0));
  return max ? v.ordre.filter((p) => points[p] === max).map((p) => nomDe(v, p)) : [];
};

/** « À 3, pointez quelqu'un » : compte à rebours, puis on touche la personne désignée. */
export function VoteAuDoigt({ v, consigne, onChoix }) {
  const [n, compter] = useState(null); // null → 3 → 2 → 1 → 0
  useEffect(() => {
    if (!n) return undefined;
    const t = setTimeout(() => compter(n - 1), 900);
    return () => clearTimeout(t);
  }, [n]);
  if (n === null) return html`<p class="note">${consigne}</p><button class="principal large" onClick=${() => compter(3)}>Lancer le 3, 2, 1</button>`;
  if (n > 0) return html`<p class="rebours" role="timer">${n}</p>`;
  return html`<h2>Qui est le plus montré du doigt ?</h2><${ChoixJoueur} v=${v} onChoix=${onChoix} /><button class="simple large" onClick=${() => onChoix(null)}>Égalité</button>`;
}

export function Ecran({ v, decalage, ligne, texte, etape, children }) {
  useHaut(etape);
  return html`<${Bandeau} ligne=${ligne} texte=${texte} fin=${v.fin} decalage=${decalage} /><div class="corps aere">${children}</div>`;
}

/** Bouton pour passer à la suite. En ligne, on attend tout le monde, ou la moitié après 30 s. Sur un seul téléphone, il passe tout de suite. */
export function Suivant({ v, onClick, children }) {
  const p = v.passage, reste = useReste(p?.moitie ?? null, p?.decalage);
  if (!p || p.attendus.length < 2) return html`<button class="principal large" onClick=${onClick}>${children}</button>`;
  const moi = p.prets.includes(v.moi), manque = p.attendus.filter((x) => !p.prets.includes(x)), n = p.attendus.length;
  return html`<div class="passage"><button class="principal large" disabled=${moi} onClick=${onClick}>${moi ? `C’est noté : ${p.prets.length} sur ${n}` : children}</button>
    ${p.prets.length > 0 && html`<p class="note" role="status">${moi ? `On attend ${manque.length > 3 ? pluriel(manque.length, 'joueur') : liste(manque.map((x) => nomDe(v, x)))}.` : `${p.prets.length} sur ${n} ${p.prets.length > 1 ? 'ont' : 'a'} fini.`} ${reste ? `Dans ${reste} s, la moitié suffira.` : 'La moitié suffit maintenant.'}</p>`}</div>`;
}
