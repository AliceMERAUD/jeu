// Les enchères du dépôt : les bus mis en vente, les mises, puis la revente en secret contre des chèques.
import { html, Bandeau, Relais, nomDe, liste, useHaut, useState } from '../ui.js';
import { BUS, euros } from '../jeux/encheres.js';

/** Un bus du dépôt : son numéro (sa valeur) et son nom. */
export const CarteBus = ({ n, petite, choisie, onClick }) => {
  const corps = html`<strong>${n}</strong><span>${BUS[n - 1]}</span>`, classe = `carte-bus g${Math.ceil(n / 10)}${petite ? ' petite' : ''}${choisie ? ' choisie' : ''}`;
  return onClick ? html`<button type="button" class=${classe} aria-pressed=${!!choisie} onClick=${onClick}>${corps}</button>` : html`<span class=${classe}>${corps}</span>`;
};
const Cheque = ({ k }) => html`<span class="cheque"><small>Chèque</small><strong>${euros(k)}</strong></span>`;
const qui = (v, id) => (id === v.moi ? 'Toi' : nomDe(v, id));

/** Les joueurs : argent, mise ou bus pris, et qui doit jouer. */
function Joueurs({ v }) {
  return html`<ul class="joueurs-encheres">${v.autres.map((a) => {
    const etat = v.phase === 'achat' ? (v.tour === a.id ? 'à son tour' : v.encore.includes(a.id) ? (v.mises[a.id] ? `mise ${euros(v.mises[a.id])}` : 'pas encore misé') : v.pris[a.id] ? `a pris le ${v.pris[a.id]}` : 'a passé')
      : v.phase === 'vente' ? (a.vend ? 'a choisi' : 'choisit…') : '';
    return html`<li key=${a.id} class=${(a.id === v.moi ? 'moi ' : '') + (v.tour === a.id ? 'joue' : '')}><span>${qui(v, a.id)}</span><small>${etat}</small><b>${euros(a.argent)}</b>
      ${a.bus.length > 0 && html`<div class="bus-de">${a.bus.map((n) => html`<i key=${n}>${n}</i>`)}</div>`}</li>`;
  })}</ul>`;
}

/** À mon tour : monter l'enchère ou passer. */
function Miser({ v, agir }) {
  const haut = Math.max(0, ...Object.values(v.mises)), moi = v.autres.find((a) => a.id === v.moi), ma = v.mises[v.moi] ?? 0;
  const [m, choisir] = useState(haut + 1), mise = Math.min(Math.max(m, haut + 1), moi.argent), peut = moi.argent > haut;
  return html`<section class="miser"><h3>À toi : tu mises plus, ou tu passes ?</h3>
    ${peut && html`<div class="pas-a-pas"><button type="button" class="simple" aria-label="1 000 € de moins" disabled=${mise <= haut + 1} onClick=${() => choisir(mise - 1)}>−</button><output>${euros(mise)}</output><button type="button" class="simple" aria-label="1 000 € de plus" disabled=${mise >= moi.argent} onClick=${() => choisir(mise + 1)}>+</button></div>`}
    <div class="deux-boutons">${peut && html`<button class="principal" onClick=${() => agir('encherir', { montant: mise })}>Miser ${euros(mise)}</button>`}
      <button class="simple" onClick=${() => agir('passer')}>Passer</button></div>
    <p class="note">Si tu passes, tu prends le ${v.etal[0]} (le plus petit bus) et tu paies ${ma ? `${euros(ma - Math.floor(ma / 2))}, la moitié de ta mise` : 'rien'}.${!peut ? ' Tu n’as pas assez d’argent pour miser plus.' : ''}</p></section>`;
}

/** La revente : je choisis en secret le bus que je vends. */
function Vendre({ v, vendre }) {
  const moi = v.autres.find((a) => a.id === v.moi), [vise, viser] = useState(null), n = moi.bus.includes(vise) ? vise : null;
  return html`<section class="main-encheres"><h3>Tes bus : lequel vends-tu ?</h3>
    <div class="cartes">${moi.bus.map((b) => html`<${CarteBus} key=${b} n=${b} petite choisie=${b === (n ?? v.vendu)} onClick=${() => viser(b)} />`)}</div></section>
    <footer class="barre-bas">${v.vendu !== null && (n === null || n === v.vendu) ? html`<p class="attente">Tu vends le ${v.vendu}. Tu peux encore changer.</p>`
      : html`<button class="principal large" disabled=${n === null} onClick=${() => vendre(n)}>${n === null ? 'Choisis un bus' : `Vendre le ${n}`}</button>`}</footer>`;
}

const Bilan = ({ v }) => v.dernier?.length > 0 && html`<section class="bilan-arret" aria-label="Dernière vente"><h3>Dernière vente</h3><ul>${v.dernier.map((d) => html`<li key=${d.par}>
  <${CarteBus} n=${d.bus} petite /><span>${qui(v, d.par)}</span><small>${euros(d.cheque)}</small></li>`)}</ul></section>`;

const Entete = ({ v, decalage }) => {
  useHaut(`${v.phase}-${v.manche}`);
  return html`<${Bandeau} ligne=${v.phase === 'fin' ? null : `${v.manche}/${v.manches}`} texte=${v.phase === 'achat' ? 'Les enchères' : v.phase === 'vente' ? 'La revente' : 'Terminus'} decalage=${decalage} />`;
};

function Fin({ v, children }) {
  const rang = [...v.autres].sort((a, b) => b.total - a.total || b.argent - a.argent), [t] = rang, g = rang.filter((a) => a.total === t?.total && a.argent === t.argent);
  return html`<section class="resultat eq0"><h2>${liste(g.map((a) => nomDe(v, a.id)))} ${g.length > 1 ? 'gagnent' : 'gagne'} avec ${euros(t?.total ?? 0)}</h2>${children}</section>
    <ul class="joueurs-encheres fin">${rang.map((a) => html`<li key=${a.id}><span>${nomDe(v, a.id)}</span><small>${a.gains.length ? `chèques ${euros(a.gains.reduce((s, c) => s + c, 0))} + reste ${euros(a.argent)}` : ''}</small><b>${euros(a.total)}</b></li>`)}</ul>`;
}

/** Le haut de l'écran : ce qui est en vente (bus ou chèques), et la plus haute mise. */
const Etal = ({ v }) => (v.phase === 'achat' ? html`<section class="etal"><h3>À vendre <small>(les bus vont de 1 à 30)</small></h3><div class="cartes">${v.etal.map((n) => html`<${CarteBus} key=${n} n=${n} />`)}</div>
  <p class="haut">${v.haut && v.mises[v.haut] ? html`Plus haute mise : <b>${euros(v.mises[v.haut])}</b>, ${qui(v, v.haut)}` : 'Pas encore de mise.'}</p></section>`
  : html`<section class="etal"><h3>Les chèques de la manche <small>(de 0 à 15 000 €)</small></h3><div class="cartes">${v.cheques.map((k, i) => html`<${Cheque} key=${i} k=${k} />`)}</div>
  <p class="note">Le plus gros bus prend le plus gros chèque.</p></section>`);

export function EncheresSalon({ v, jeu, decalage, boutonsFin }) {
  if (v.phase === 'fin') return html`<${Entete} v=${v} decalage=${decalage} /><div class="corps"><${Fin} v=${v}>${boutonsFin}<//></div>`;
  const joue = v.ordre.includes(v.moi);
  return html`<${Entete} v=${v} decalage=${decalage} /><div class="corps"><${Etal} v=${v} />
    ${v.phase === 'achat' ? (v.tour === v.moi ? html`<${Miser} key=${`${v.manche}-${v.journal.length}`} v=${v} agir=${jeu} />` : html`<p class="attente">Au tour de ${nomDe(v, v.tour)}.</p>`)
      : joue ? html`<${Vendre} key=${v.manche} v=${v} vendre=${(bus) => jeu('vendre', { bus })} />` : ''}
    <${Bilan} v=${v} /><${Joueurs} v=${v} /></div>`;
}

export function EncheresLocal({ vueDe, agir, boutonsFin }) {
  const p = vueDe(null);
  if (p.phase === 'fin') return html`<${Entete} v=${p} /><div class="corps"><${Fin} v=${p}>${boutonsFin}<//></div>`;
  if (p.phase === 'achat') { // tout se voit : on se passe le téléphone sans se cacher
    const v = vueDe(p.tour);
    return html`<${Entete} v=${v} /><div class="corps"><${Etal} v=${v} /><p class="a-qui">À <b>${nomDe(v, v.tour)}</b> de jouer</p>
      <${Miser} key=${`${v.manche}-${v.journal.length}`} v=${v} agir=${(t, a) => agir(v.tour, t, a)} /><${Joueurs} v=${v} /></div>`;
  }
  const id = p.ordre.find((x) => !p.autres.find((a) => a.id === x).vend), v = vueDe(id), cle = `${p.manche}-${id}`;
  return html`<${Entete} v=${v} /><div class="corps">${id === p.ordre[0] && html`<${Bilan} v=${p} />`}
    <${Relais} key=${cle} cle=${cle} a=${nomDe(p, id)} detail="Choisis en secret le bus que tu vends.">
      <${Etal} v=${v} /><${Vendre} key=${cle} v=${v} vendre=${(bus) => agir(id, 'vendre', { bus })} /><${Joueurs} v=${v} />
    <//></div>`;
}
