// Le manuel des guides : met en français les règles tirées par modules.js.
import { html, useState } from '../ui.js';
import { BANDES, FEUX, MODULES, MORSE, ORDRES, VERSION, dire, direTerme, manuel, passage } from '../jeux/modules.js';
import { CABLES, Etoile, Lampe, Panneau, Plan, TEINTES, nomPanneau } from './tableau.js';

const Pastille = ({ c }) => html`<i class="pastille-ia" style=${{ background: TEINTES[c] }}></i>`;
const sinon = (c) => { const t = dire(c); return t.startsWith('il') ? `s’${t}` : `si ${t}`; }, si = (c) => { const t = sinon(c); return 'S' + t.slice(1); };
const nieme = (n) => (n === 1 ? '1er' : `${n}e`);
const ET = (t) => html`<p class="note">${t}</p>`;
/** « Si…, fais… ». La première phrase vraie gagne. */
const Suite = ({ l, faire }) => html`<ol class="suite-ia">${l.map((x, i) => html`<li key=${i}>${x.si ? html`${si(x.si)}, ` : 'Sinon, '}<b>${faire(x)}</b>.</li>`)}</ol>`;
const PREMIERE = 'Lis dans l’ordre et arrête-toi à la première phrase vraie.';
/** Destinations barrées par ce guide. Gardées quand il change de page ou passe le téléphone, oubliées au manuel suivant. */
const barres = { graine: null, mots: new Set() };
const PLACES = ['en haut à gauche', 'en haut à droite', 'au milieu à gauche', 'au milieu à droite', 'en bas à gauche', 'en bas à droite'];

const PAGES = {
  fils(R) {
    const [n, choisir] = useState(null);
    return html`${ET('Combien de fils y a-t-il ? Le 1er fil est celui du haut.')}<div class="puces">${Object.keys(R).map((x) => html`<button key=${x} type="button" aria-pressed=${n === x} onClick=${() => choisir(x)}>${x} fils</button>`)}</div>
      ${n && html`<p class="note">${PREMIERE}</p><${Suite} l=${R[n]} faire=${({ alors: a }) => (a.k === 'n' ? `coupe le ${nieme(a.n)} fil` : a.seul ? `coupe le fil ${a.c}` : `coupe le dernier fil ${a.c}`)} />`}`;
  },
  leviers: (R) => html`${ET('Le levier 1 est à gauche. S’il y a moins de 5 leviers, ignore les dernières lignes.')}<ol class="suite-ia">${R.map((c, i) => html`<li key=${i}><b>Levier ${i + 1}</b> : en haut ${sinon(c)}. Sinon, en bas.</li>`)}</ol>`,
  panneaux: (R) => html`${ET('Trouve la seule colonne qui contient les quatre panneaux du pilote. Il doit les toucher de haut en bas, dans l’ordre de cette colonne.')}<div class="colonnes-ia" style=${{ '--n': R.length }}>${R.map((c, i) => html`<ol key=${i} aria-label=${`Colonne ${i + 1}`}>${c.map((s) => html`<li key=${s} aria-label=${nomPanneau(s)}><${Panneau} s=${s} /></li>`)}</ol>`)}</div>`,
  soute: (R) => html`${ET(`${PREMIERE} Le pilote touche ensuite les valises dans cet ordre.`)}<${Suite} l=${R} faire=${(x) => `charge ${ORDRES[x.ordre]}`} />`,
  bouton: (R) => html`${ET(PREMIERE)}<${Suite} l=${R.regles} faire=${(x) => (x.geste === 'bref' ? 'appuie et relâche aussitôt' : 'garde le doigt appuyé')} />
    <h3>S’il faut garder appuyé</h3>${ET('Une lumière s’allume sous le bouton. Le pilote relâche quand le chrono contient le bon chiffre, n’importe où.')}
    <ul class="lumieres-ia">${BANDES.map((c) => html`<li key=${c}><${Pastille} c=${c} /><span>Lumière ${{ blanc: 'blanche', bleu: 'bleue' }[c] ?? c}</span><b>un ${R.bandes[c]}</b></li>`)}</ul>`,
  girouette(R) {
    const [, maj] = useState(0), l = barres.mots, reste = R.filter((m) => !l.has(m)), changer = (f) => { f(); maj((n) => n + 1); };
    return html`${ET('Une seule de ces destinations peut s’écrire avec les lettres du pilote. Demande-lui toutes les lettres de la première colonne, puis de la deuxième. Touche un mot impossible pour le barrer, et encore une fois pour le remettre.')}
      <div class="mots-ia">${R.map((m) => html`<button key=${m} type="button" aria-pressed=${l.has(m)} aria-label=${`${m}${l.has(m) ? ', barré' : ''}`} onClick=${() => changer(() => { if (!l.delete(m)) l.add(m); })}>${m}</button>`)}</div>
      <p class="reste-mots" role="status">${reste.length === 1 ? html`Il ne reste que <b>${reste[0]}</b>.` : reste.length ? `Il reste ${reste.length} mots sur ${R.length}.` : 'Tu as tout barré : il y a une erreur quelque part.'}</p>
      ${l.size > 0 && html`<button type="button" class="simple large" onClick=${() => changer(() => l.clear())}>Tout remettre</button>`}`;
  },
  clignotants: (R, erreurs) => html`${ET(`Pour chaque couleur qui clignote, le pilote en touche une autre. La colonne surlignée suit vos erreurs : elle change à chaque fois.`)}
    ${[['oui', si(R.si)], ['non', 'Sinon']].map(([k, t]) => html`<h3>${t} :</h3><table class="table-ia feux"><thead><tr><th>Il voit</th>${['0 erreur', '1 erreur', '2 ou plus'].map((t2, i) => html`<th class=${i === Math.min(2, erreurs) ? 'ici' : ''}>${t2}</th>`)}</tr></thead><tbody>${FEUX.map((c) => html`<tr key=${c}><th><${Pastille} c=${c} />${c}</th>${R[k].map((t2, i) => html`<td class=${i === Math.min(2, erreurs) ? 'ici' : ''}><${Pastille} c=${t2[c]} />${t2[c]}</td>`)}</tr>`)}</tbody></table>`)}`,
  composteur: (R) => html`${ET('Le ticket est écrit sur le module du pilote. Si un résultat dépasse 9, garde seulement le chiffre de droite (14 donne 4).')}<ol class="suite-ia">${R.map((l, i) => html`<li key=${i}><b>${nieme(i + 1)} chiffre</b> : ${direTerme(l.a)}${l.b ? ` plus ${direTerme(l.b)}` : ''}${l.plus ? ` plus ${l.plus}` : ''}.${l.si ? html` ${si(l.si)}, ajoute ${l.bonus}.` : ''}</li>`)}</ol>`,
  annonces(R) {
    const [a, lireEcran] = useState(null), [m, lireBouton] = useState(null), p = R.lire[a];
    return html`${ET('Le pilote a un mot sur un écran noir, et six boutons avec un mot chacun. Tu dois trouver sur lequel il appuie, en trois étapes. Attention, beaucoup de mots se prononcent pareil : il doit les épeler.')}
      <h3>1. Quel mot est sur l’écran noir ?</h3><div class="puces">${Object.keys(R.lire).map((x) => html`<button key=${x} type="button" aria-pressed=${a === x} onClick=${() => { lireEcran(x); lireBouton(null); }}>${x}</button>`)}</div>
      ${a && html`<div class="dire-ia" aria-live="polite"><span class="six-ia" aria-hidden="true">${PLACES.map((_, i) => html`<i key=${i} class=${i === p ? 'ici' : ''}></i>`)}</span><p>Dis au pilote : « N’appuie pas encore. Épelle-moi le bouton <b>${PLACES[p]}</b>. »</p></div>
        <h3>2. Quel mot est sur ce bouton ?</h3><div class="puces">${Object.keys(R.listes).map((x) => html`<button key=${x} type="button" aria-pressed=${m === x} onClick=${() => lireBouton(x)}>${x}</button>`)}</div>`}
      ${a && m && html`<h3>3. Lis-lui cette liste, dans l’ordre</h3>${ET('Épelle le premier mot. S’il l’a sur un de ses boutons, il appuie dessus et c’est fini. Sinon, passe au mot suivant.')}<ol class="priorites-ia" aria-live="polite">${R.listes[m].map((x) => html`<li key=${x}>${x}</li>`)}</ol>
        <button type="button" class="simple large" onClick=${() => { lireEcran(null); lireBouton(null); }}>Il a appuyé, annonce suivante</button>`}`;
  },
  gps(R) {
    const [k, choisir] = useState(null);
    if (k !== null) return html`<${Plan} t=${R[k].t} reperes=${R[k].reperes} murs=${(a, b) => !passage(R[k], a, b)} /><p class="note">Les traits noirs sont des murs. Demande où sont le bus et le drapeau.</p><button class="simple large" onClick=${() => choisir(null)}>Revoir tous les plans</button>`;
    return html`${ET('Le pilote voit deux cercles roses. Trouve le plan avec les mêmes cercles et touche-le pour l’agrandir.')}<div class="plans-ia">${R.map((g, i) => html`<button key=${i} type="button" aria-label=${`Plan ${i + 1}`} onClick=${() => choisir(i)}><${Plan} t=${g.t} reperes=${g.reperes} murs=${(a, b) => !passage(g, a, b)} /></button>`)}</div>`;
  },
  sieges: (R) => html`${ET('Regarde le grand chiffre sur l’écran du pilote. Position 1 = siège de gauche. Notez la position et le numéro à chaque étape.')}${R.map((e, i) => html`<h3>Étape ${i + 1}</h3><table class="table-ia"><tbody>${[1, 2, 3, 4].map((d) => html`<tr key=${d}><th>Écran ${d}</th><td>${{ place: () => `le siège en position ${e[d].n}`, numero: () => `le siège numéro ${e[d].n}`, memePlace: () => `la même position qu’à l’étape ${e[d].e}`, memeNumero: () => `le même numéro qu’à l’étape ${e[d].e}` }[e[d].k]()}</td></tr>`)}</tbody></table>`)}`,
  cables: (R) => html`${ET('Pour chaque câble, trouve la lettre, puis ce qu’elle veut dire.')}<table class="table-ia lettres"><thead><tr><th>Câble</th><th>rien</th><th><${Etoile} /></th><th><${Lampe} on /></th><th><${Etoile} /><${Lampe} on /></th></tr></thead><tbody>${R.cases.map((l, i) => html`<tr key=${i}><th>${CABLES[i]}</th>${l.map((x) => html`<td><b>${x}</b></td>`)}</tr>`)}</tbody></table>
    <ul class="suite-ia lettres"><li><b>C</b> : coupe.</li><li><b>N</b> : ne coupe pas.</li><li><b>P</b> : coupe ${sinon({ k: R.pair ? 'paire' : 'impaire' })}.</li><li><b>S</b> : coupe ${sinon({ k: 'valises', n: R.valises })}.</li><li><b>V</b> : coupe ${sinon({ k: 'voyant', n: R.voyant })}.</li></ul>`,
  phares: (R) => html`${ET('Le phare épelle une ville en morse : éclat court • ou long ▬. Trouve la ville, puis donne son numéro de ligne.')}<table class="table-ia serree"><tbody>${Object.entries(R).map(([v, n]) => html`<tr key=${v}><th>${v}</th><td>ligne ${n}</td></tr>`)}</tbody></table>
    <ul class="morse-ia">${Object.entries(MORSE).map(([l, m]) => html`<li key=${l}><b>${l}</b><span>${m.replaceAll('.', '•').replaceAll('-', '▬')}</span></li>`)}</ul>`,
};

function Page({ id, R, erreurs }) { const P = PAGES[id]; return html`<article class="page-ia"><h2>${MODULES[id].nom}</h2>${P(R, erreurs)}</article>`; }

export function Manuel({ v }) {
  const { graine, pages, version, partage } = v.manuel, [ouverte, ouvrir] = useState(pages[0]), page = pages.includes(ouverte) ? ouverte : pages[0];
  if (version !== VERSION) return html`<section class="page-ia"><h2>Ton manuel est trop vieux</h2><p>Le site a été mis à jour. Recharge la page, ta place est gardée.</p><button class="principal large" onClick=${() => location.reload()}>Recharger la page</button></section>`;
  if (barres.graine !== graine) Object.assign(barres, { graine, mots: new Set() });
  return html`${partage && html`<p class="note">Vous vous partagez le manuel : les autres guides ont d’autres pages.</p>`}
    <div class="onglets-ia" role="tablist" aria-label="Pages du manuel">${pages.map((id) => html`<button key=${id} type="button" role="tab" aria-selected=${page === id} onClick=${() => ouvrir(id)}>${MODULES[id].court}</button>`)}</div>
    <${Page} key=${`${v.essai}-${page}`} id=${page} R=${manuel(graine, v.niveau)[page]} erreurs=${v.erreurs} />`;
}
