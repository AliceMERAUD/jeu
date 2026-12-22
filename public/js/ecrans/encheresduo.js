// Les enchères en duo : ma table pendant les enchères, la cagnotte de l'équipe, l'échange secret, puis la revente aux deux tables.
import { html, Bandeau, nomDe, liste, useHaut, useState } from '../ui.js';
import { BUS, euros } from '../jeux/encheres.js';
import { TABLES, MAX_DONS } from '../jeux/encheresduo.js';

const cle = (b) => `${b.n}-${b.t}`, pareil = (a, b) => a && b && a.n === b.n && a.t === b.t;
const qui = (v, id) => (id === v.moi ? 'Toi' : nomDe(v, id));
const equipeDe = (v, id) => v.equipes.find((e) => e.joueurs.includes(id));
const Table = ({ i }) => html`<span class=${`table-duo t${i}`}>table ${TABLES[i]}</span>`;

/** Un bus : son numéro, son nom, et la couleur de la table où il a été acheté. */
const Bus = ({ b, petite, choisie, onClick }) => {
  const corps = html`<strong>${b.n}</strong><span>${BUS[b.n - 1]}</span>`, classe = `carte-bus g${Math.ceil(b.n / 10)} t${b.t}${petite ? ' petite' : ''}${choisie ? ' choisie' : ''}`;
  return onClick ? html`<button type="button" class=${classe} aria-pressed=${!!choisie} aria-label=${`${b.n}, ${BUS[b.n - 1]}, table ${TABLES[b.t]}`} onClick=${onClick}>${corps}</button>` : html`<span class=${classe}>${corps}</span>`;
};
const Puces = ({ bus }) => bus.length > 0 && html`<div class="bus-de">${bus.map((b) => html`<i key=${cle(b)} class=${`t${b.t}`}>${b.n}</i>`)}</div>`;
const Cheque = ({ k }) => html`<span class="cheque"><small>Chèque</small><strong>${euros(k)}</strong></span>`;

/** En haut : mon équipe, mon partenaire et la cagnotte. */
function MonEquipe({ v }) {
  const e = equipeDe(v, v.moi);
  if (!e) return html`<p class="note">Tu regardes la partie.</p>`;
  return html`<section class="cagnotte-duo">
    <p><b>${e.nom}</b> : toi et ${nomDe(v, v.partenaire)}. Tu es à la <${Table} i=${v.maTable} />, ${nomDe(v, v.partenaire)} à la <${Table} i=${1 - v.maTable} />.</p>
    <p class="somme"><span>Cagnotte</span><b>${euros(e.cagnotte)}</b>${v.libre !== null && v.libre !== e.cagnotte && html`<small>${euros(v.libre)} de libre : le reste est misé</small>`}</p></section>`;
}

/** Les joueurs d'une table : leur équipe, la cagnotte de l'équipe, leur mise et leurs bus. */
function Joueurs({ v, i }) {
  const t = v.tables[i];
  return html`<ul class="joueurs-encheres">${t.ordre.map((p) => {
    const e = equipeDe(v, p), etat = v.phase === 'achat' ? (t.fini ? '' : t.tour === p ? 'à son tour' : t.encore.includes(p) ? (t.mises[p] ? `mise ${euros(t.mises[p])}` : 'pas encore misé') : t.pris[p] ? `a pris le ${t.pris[p]}` : 'a passé')
      : v.phase === 'vente' && t.bus[p].length ? (v.vendent.includes(p) ? 'a choisi' : 'choisit…') : '';
    return html`<li key=${p} class=${(p === v.moi ? 'moi ' : '') + (p === v.partenaire ? 'partenaire ' : '') + (t.tour === p && v.phase === 'achat' ? 'joue' : '')}>
      <span>${qui(v, p)} <small>${e.nom}</small></span><small>${etat}</small><b title="cagnotte de l’équipe">${euros(e.cagnotte)}</b><${Puces} bus=${t.bus[p]} /></li>`;
  })}</ul>`;
}

/** À mon tour : monter l'enchère (dans la limite de la cagnotte libre) ou passer. */
function Miser({ v, t, agir }) {
  const haut = Math.max(0, ...Object.values(t.mises)), ma = t.mises[v.moi] ?? 0, max = ma + v.libre;
  const [m, choisir] = useState(haut + 1), mise = Math.min(Math.max(m, haut + 1), max), peut = max > haut;
  return html`<section class="miser"><h3>À toi : tu mises plus, ou tu passes ?</h3>
    ${peut && html`<div class="pas-a-pas"><button type="button" class="simple" aria-label="1 000 € de moins" disabled=${mise <= haut + 1} onClick=${() => choisir(mise - 1)}>−</button><output>${euros(mise)}</output><button type="button" class="simple" aria-label="1 000 € de plus" disabled=${mise >= max} onClick=${() => choisir(mise + 1)}>+</button></div>`}
    <div class="deux-boutons">${peut && html`<button class="principal" onClick=${() => agir('encherir', { montant: mise })}>Miser ${euros(mise)}</button>`}
      <button class="simple" onClick=${() => agir('passer')}>Passer</button></div>
    <p class="note">Si tu passes, tu prends le ${t.etal[0]} (le plus petit bus) et l’équipe paie ${ma ? `${euros(ma - Math.floor(ma / 2))}, la moitié de ta mise` : 'rien'}.${!peut ? ' La cagnotte libre ne suffit pas pour miser plus.' : ''}</p></section>`;
}

const Etal = ({ t }) => html`<section class="etal"><h3>À vendre <small>(les bus vont de 1 à 30)</small></h3><div class="cartes">${t.etal.map((n) => html`<${Bus} key=${n} b=${{ n, t: t.i }} />`)}</div></section>`;

function Achat({ v, jeu }) {
  const i = v.maTable ?? 0, t = v.tables[i], autre = v.tables[1 - i];
  if (t.fini) return html`<p class="attente">Ta table a fini ses enchères. La <${Table} i=${1 - i} /> en est à la manche ${autre.manche} sur ${v.manches}.</p><${Joueurs} v=${v} i=${i} />`;
  const haut = t.haut && t.mises[t.haut];
  return html`<${Etal} t=${t} /><p class="haut">${haut ? html`Plus haute mise : <b>${euros(haut)}</b>, ${qui(v, t.haut)}` : 'Pas encore de mise.'}</p>
    ${t.tour === v.moi ? html`<${Miser} key=${`${t.manche}-${haut}-${v.libre}`} v=${v} t=${t} agir=${jeu} />` : html`<p class="attente">Au tour de ${qui(v, t.tour)}.${v.partenaire ? ' Pas un mot à ton partenaire !' : ''}</p>`}
    <${Joueurs} v=${v} i=${i} />`;
}

/** L'échange : chacun choisit jusqu'à 2 bus à donner, un contre un, puis les deux disent d'accord. */
function Echange({ v, jeu }) {
  const e = equipeDe(v, v.moi), [choix, choisir] = useState(null), dons = choix ?? v.dons[v.moi] ?? [], siens = v.dons[v.partenaire] ?? [];
  const change = choix !== null && (choix.length !== v.dons[v.moi].length || choix.some((b) => !v.dons[v.moi].some((d) => pareil(b, d))));
  const basculer = (b) => choisir(dons.some((d) => pareil(d, b)) ? dons.filter((d) => !pareil(d, b)) : dons.length < MAX_DONS ? [...dons, b] : dons);
  const prets = v.equipes.filter((x) => x.pret).length;
  if (!e) return html`<p class="attente">Les équipes échangent leurs bus en secret.</p>${[0, 1].map((i) => html`<h3 key=${i}>La <${Table} i=${i} /></h3><${Joueurs} v=${v} i=${i} />`)}`;
  const mien = v.tables[v.maTable].bus[v.moi], moiPret = v.prets[v.moi], luiPret = v.prets[v.partenaire];
  return html`<section class="echange-duo"><h3>L’échange secret</h3>
    <p class="note">Vous pouvez parler entre partenaires. Choisis jusqu’à ${MAX_DONS} bus à donner à ${nomDe(v, v.partenaire)}. Vous devez en donner autant l’un que l’autre.</p>
    <div class="cartes">${mien.map((b) => html`<${Bus} key=${cle(b)} b=${b} petite choisie=${dons.some((d) => pareil(d, b))} onClick=${moiPret ? null : () => basculer(b)} />`)}</div>
    <p class="donne">${nomDe(v, v.partenaire)} te donne : ${siens.length ? html`<${Puces} bus=${siens} />` : 'rien pour l’instant'}</p>
    ${moiPret ? html`<p class="attente">${luiPret ? `C’est bon pour vous. ${prets} équipe${prets > 1 ? 's' : ''} sur ${v.equipes.length} ${prets > 1 ? 'sont prêtes' : 'est prête'}.` : `Tu es d’accord. On attend ${nomDe(v, v.partenaire)}.`}</p><button class="simple large" onClick=${() => jeu('pret', { oui: false })}>Changer</button>`
      : change ? html`<button class="principal large" onClick=${() => { jeu('donner', { bus: dons }); choisir(null); }}>${dons.length ? `Donner ${liste(dons.map((b) => `le ${b.n}`))}` : 'Ne rien donner'}</button>`
        : html`<button class="principal large" disabled=${dons.length !== siens.length} onClick=${() => jeu('pret')}>${dons.length !== siens.length ? 'Il faut donner autant de bus chacun' : dons.length ? 'D’accord pour cet échange' : 'D’accord : pas d’échange'}</button>
          ${luiPret && html`<p class="note">${nomDe(v, v.partenaire)} est d’accord.</p>`}`}
  </section>${[0, 1].map((i) => html`<h3 key=${i} class="titre-table">La <${Table} i=${i} /></h3><${Joueurs} key=${`j${i}`} v=${v} i=${i} />`)}`;
}

/** La revente : les mêmes chèques aux deux tables, je choisis en secret. */
function Vente({ v, jeu }) {
  const i = v.maTable ?? 0, mien = v.tables[i].bus[v.moi] ?? [], [vise, viser] = useState(null), b = mien.some((x) => pareil(x, vise)) ? vise : null;
  return html`<section class="etal"><h3>Les chèques de la manche <small>(les mêmes aux deux tables)</small></h3><div class="cartes">${v.cheques.map((k, n) => html`<${Cheque} key=${n} k=${k} />`)}</div>
    <p class="note">À chaque table, le plus gros bus prend le plus gros chèque. Deux bus pareils : celui de la couleur de la table gagne.</p></section>
    ${mien.length > 0 && html`<section class="main-encheres"><h3>Tes bus, à la <${Table} i=${i} /> : lequel vends-tu ?</h3>
      <div class="cartes">${mien.map((x) => html`<${Bus} key=${cle(x)} b=${x} petite choisie=${pareil(x, b ?? v.vendu)} onClick=${() => viser(x)} />`)}</div></section>
      <footer class="barre-bas">${v.vendu && (!b || pareil(b, v.vendu)) ? html`<p class="attente">Tu vends le ${v.vendu.n}. Tu peux encore changer.</p>`
        : html`<button class="principal large" disabled=${!b} onClick=${() => jeu('vendre', { bus: b })}>${b ? `Vendre le ${b.n}` : 'Choisis un bus'}</button>`}</footer>`}
    <${Bilan} v=${v} />${[0, 1].map((t) => html`<h3 key=${t} class="titre-table">La <${Table} i=${t} /></h3><${Joueurs} key=${`j${t}`} v=${v} i=${t} />`)}`;
}

const Bilan = ({ v }) => v.dernier && html`<section class="bilan-arret" aria-label="Dernière vente"><h3>Dernière vente</h3>${v.dernier.map((l, i) => html`<p key=${i} class="titre-table"><${Table} i=${i} /></p><ul>${l.map((d) => html`<li key=${d.par}>
  <${Bus} b=${d.bus} petite /><span>${qui(v, d.par)}</span><small>${euros(d.cheque)}</small></li>`)}</ul>`)}</section>`;

function Fin({ v, children }) {
  const somme = (e, p) => e.gains[p].reduce((s, c) => s + c, 0), rang = [...v.equipes].sort((a, b) => b.total - a.total || b.cagnotte - a.cagnotte), [t] = rang;
  const g = rang.filter((e) => e.total === t.total && e.cagnotte === t.cagnotte);
  return html`<section class="resultat eq0"><h2>${liste(g.map((e) => e.nom))} ${g.length > 1 ? 'gagnent ensemble' : 'gagnent'} avec ${euros(t.total)}</h2>${children}</section>
    <ul class="joueurs-encheres fin">${rang.map((e) => html`<li key=${e.nom} class=${e.joueurs.includes(v.moi) ? 'moi' : ''}><span>${e.nom} <small>${liste(e.joueurs.map((p) => qui(v, p)))}</small></span>
      <small>cagnotte ${euros(e.cagnotte)} + chèques ${e.joueurs.map((p) => `${qui(v, p)} ${euros(somme(e, p))}`).join(', ')}</small><b>${euros(e.total)}</b></li>`)}</ul>`;
}

export function EncheresDuoSalon({ v, jeu, decalage, boutonsFin }) {
  const manche = v.phase === 'achat' ? v.tables[v.maTable ?? 0].manche : v.manche;
  useHaut(`${v.phase}-${manche}`);
  const texte = { achat: 'Les enchères', echange: 'L’échange', vente: 'La revente', fin: 'Terminus' }[v.phase];
  return html`<${Bandeau} ligne=${v.phase === 'achat' || v.phase === 'vente' ? `${manche}/${v.manches}` : null} texte=${texte} decalage=${decalage} />
    <div class="corps">${v.phase === 'fin' ? html`<${Fin} v=${v}>${boutonsFin}<//>` : html`<${MonEquipe} v=${v} />
      ${v.phase === 'achat' ? html`<${Achat} v=${v} jeu=${jeu} />` : v.phase === 'echange' ? html`<${Echange} key=${`${v.prets[v.moi]}`} v=${v} jeu=${jeu} />` : html`<${Vente} key=${v.manche} v=${v} jeu=${jeu} />`}`}</div>`;
}
