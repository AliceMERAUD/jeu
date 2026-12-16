// Retrouve ton trajet
import { html, Relais, liste, nomDe, pluriel, useState } from '../ui.js';
import { couleur, etoiles, lignesDe, possibles } from '../jeux/cinq.js';
import { memoire } from '../liaison.js';
import { Classement, Ecran, Suivant, gagnants } from './commun.js';

export const TEINTES_CINQ = [['#6FCF1F', '#10261A', 'vert'], ['#1557D6', '#fff', 'bleu'], ['#B3176C', '#fff', 'rose'], ['#FFC93C', '#10261A', 'jaune'], ['#10261A', '#fff', 'noir']];
const rang = (i) => (i ? `${i + 1}e` : '1er');
const E = ({ n }) => html`<i class="etoiles-cinq" aria-label=${pluriel(n, 'étoile')}>${'★'.repeat(n)}</i>`;
const teinte = (c) => ({ background: TEINTES_CINQ[c][0], color: TEINTES_CINQ[c][1] });
const Ligne = ({ v, n }) => html`<span class="ligne-cinq" style=${teinte(couleur(v.plan, n))}>${n}<${E} n=${etoiles(v.plan, n)} /></span>`;

/** Ce que chacun a barré reste sur son téléphone, même s'il recharge la page. */
const FICHE = 'fdb.fiche';
function useFiche(v, pid) {
  const [, maj] = useState(0), f = memoire.lire(FICHE), b = f?.cle === v.cle ? f.b : {}, barres = new Set(b[pid] ?? []);
  return [barres, (l) => { const tout = l.every((n) => barres.has(n)); for (const n of l) if (tout) barres.delete(n); else barres.add(n); memoire.ecrire(FICHE, { cle: v.cle, b: { ...b, [pid]: [...barres] } }); maj((x) => x + 1); }];
}

function direReponse(v, q) {
  if (!q) return 'Tu as passé cet arrêt.';
  if (q.quoi === 'place') return `La ${q.n} passe ${q.r === 0 ? 'avant ton 1er bus' : q.r === 5 ? 'après ton 5e bus' : `entre ton ${rang(q.r - 1)} et ton ${rang(q.r)} bus`}.`;
  return q.r ? `Oui, ton ${rang(q.i)} bus a ${pluriel(q.e, 'étoile')}, comme la ${q.n}.` : `Non, ton ${rang(q.i)} bus n’a pas ${pluriel(q.e, 'étoile')}.`;
}

const numerosVus = (v, pid) => [...v.panneau, ...Object.entries(v.trajets).filter(([p]) => p !== pid).flatMap(([, t]) => t)];
/** La feuille : une colonne par bus. En haut, ce qu'on sait déjà ; dessous, les numéros encore possibles. */
function Feuille({ v, pid, barres, barrer, choix, choisir }) {
  const vus = new Set(numerosVus(v, pid)), aide = v.aide && possibles(v, pid);
  const encoche = (g) => { const l = v.reponses.filter((q) => q.quoi === 'place' && q.r === g).map((q) => q.n).sort((a, b) => a - b); return l.length > 2 ? [l[0], l.at(-1)] : l; }; // seuls les deux bouts comptent
  return html`<section class="feuille-cinq"><h2>${choix ? 'Touche un numéro par colonne' : 'Ton trajet'}</h2>
    <div class="encoches-cinq" aria-label="Lignes déjà placées">${[0, 1, 2, 3, 4, 5].map((g) => html`<span key=${g}>${encoche(g).map((n) => html`<b key=${n}>${n}</b>`)}</span>`)}</div>
    <div class="colonnes-cinq">${v.couleurs.map((c, i) => { const q = v.reponses.filter((x) => x.quoi === 'etoiles' && x.i === i), oui = q.find((x) => x.r)?.e; return html`<div key=${i}>
      <p class="tuile-cinq" style=${teinte(c)}><strong>${choix?.[i] ?? '?'}</strong><small>${rang(i)}</small></p>
      <div class="savoir-cinq">${[1, 2, 3].map((e) => { const l = lignesDe(v.plan, c).filter((n) => !vus.has(n) && etoiles(v.plan, n) === e); return html`<button key=${e} type="button" disabled=${!!choix || !l.length} class=${oui === e ? 'oui' : oui || q.some((x) => !x.r && x.e === e) ? 'non' : ''} aria-label=${`Barrer les bus à ${pluriel(e, 'étoile')} de cette colonne${oui === e ? ' (c’est le bon nombre)' : oui || q.some((x) => x.e === e) ? ' (ce n’est pas ce nombre)' : ''}`} onClick=${() => barrer(l, null)}>${e}★</button>`; })}</div>
      ${lignesDe(v.plan, c).map((n) => { const mort = vus.has(n) || (aide && !aide[i].includes(n)), barre = !mort && barres.has(n); return html`<button key=${n} type="button" disabled=${mort} aria-pressed=${choix ? choix[i] === n : barre} aria-label=${`${n}, ${pluriel(etoiles(v.plan, n), 'étoile')}${mort || barre ? ', barré' : ''}`} class=${barre ? 'barre' : ''} onClick=${() => (choix ? choisir(i, n) : barrer([n], barre ? null : { i, n }))}>${n}<${E} n=${etoiles(v.plan, n)} /></button>`; })}</div>`; })}</div></section>`;
}

const Autres = ({ v, sauf, ouvert, titre = 'Les trajets des autres' }) => html`<details class="autres-cinq" open=${ouvert}><summary>${titre}</summary><ul>${v.ordre.filter((p) => p !== sauf && v.trajets[p]).map((p) => html`<li key=${p} class=${v.essais[p] ? '' : 'sorti'}><strong>${nomDe(v, p)}${v.essais[p] ? '' : ' (éliminé)'}</strong><div>${v.trajets[p].map((n) => html`<${Ligne} key=${n} v=${v} n=${n} />`)}</div></li>`)}</ul>${sauf && html`<p class="note">Ils ne les voient pas. Ne leur dis rien !</p>`}</details>`;

/** pose : j'ai déjà posé ma question à cet arrêt. apres : ce qu'on affiche ensuite (attente, ou passer le téléphone). */
function Jeu({ v, pid, agir, pose, apres }) {
  const [barres, marquer] = useFiche(v, pid), [suite, suivre] = useState(null), [ligne, prendre] = useState(null), [choix, choisir] = useState(null), n = v.panneau.includes(ligne) && !pose ? ligne : null, dejaPlace = v.reponses.some((q) => q.quoi === 'place' && q.n === n);
  const vus = new Set(numerosVus(v, pid)), barrer = (l, apresCoup) => { marquer(l); suivre(apresCoup); };
  // Un numéro barré : on propose d'un coup tous les plus petits, ou tous les plus grands, de la même colonne.
  const libres = suite ? lignesDe(v.plan, v.couleurs[suite.i]).filter((x) => !vus.has(x) && !barres.has(x)) : [], petits = libres.filter((x) => x < suite.n), grands = libres.filter((x) => x > suite.n);
  const rafale = !choix && (petits.length > 0 || grands.length > 0) && html`<div class="rafale-cinq">${petits.length > 0 && html`<button type="button" onClick=${() => barrer(petits, null)}>Barrer les plus petits (${petits.length})</button>`}${grands.length > 0 && html`<button type="button" onClick=${() => barrer(grands, null)}>Barrer les plus grands (${grands.length})</button>`}</div>`;
  const seul = (c) => { const l = lignesDe(v.plan, c).filter((x) => !vus.has(x) && !barres.has(x)); return l.length === 1 ? l[0] : null; };
  const poser = (a) => { agir('demander', { ...a, arret: v.arret }); prendre(null); }, complet = choix?.every((x) => x !== null), croissant = complet && choix.every((x, i) => !i || x > choix[i - 1]), reste = v.essais[pid];
  const connu = (i) => v.reponses.some((q) => q.quoi === 'etoiles' && q.i === i && (q.r || q.e === etoiles(v.plan, n)));
  return html`
    ${v.dernier?.arret === v.arret && html`<p class="annonce mauvais" key=${v.dernier.n}>${v.dernier.qui === pid ? 'Ce n’est pas ton trajet.' : `${nomDe(v, v.dernier.qui)} s’est trompé.`} ${v.dernier.sorti ? (v.dernier.qui === pid ? '' : 'Éliminé !') : v.dernier.qui === pid ? `Il te reste ${pluriel(reste, 'essai')}.` : ''}</p>`}
    ${!choix && html`<section><h2>Panneau d’affichage</h2><div class="panneau-cinq">${v.panneau.map((x, i) => html`<button key=${x} type="button" disabled=${pose} aria-pressed=${n === x} style=${teinte(couleur(v.plan, x))} class=${v.arret > 1 && i === v.panneau.length - 1 ? 'neuf' : ''} onClick=${() => { suivre(null); prendre(n === x ? null : x); }}>${x}<${E} n=${etoiles(v.plan, x)} /></button>`)}</div></section>`}
    <${Feuille} v=${v} pid=${pid} barres=${barres} barrer=${barrer} choix=${choix} choisir=${(i, x) => choisir(choix.map((y, k) => (k === i ? (y === x ? null : x) : y)))} />
    ${!choix && html`<${Autres} v=${v} sauf=${pid} />`}
    <footer class="barre-bas cinq">${choix ? html`<p role="status">${!complet ? `${choix.filter((x) => x !== null).length} numéros sur 5` : croissant ? html`<strong>${choix.join(', ')}</strong> ? ${reste === 1 ? 'C’est ton dernier essai.' : `Tu as ${reste} essais.`}` : 'Les numéros vont du plus petit au plus grand.'}</p>
        <div class="duo"><button class="simple" onClick=${() => choisir(null)}>Annuler</button><button class="principal" disabled=${!croissant} onClick=${() => { agir('annoncer', { suite: choix }); choisir(null); }}>C’est mon trajet !</button></div>`
      : n ? html`<p>Une question avec la <strong>${n}</strong> (${pluriel(etoiles(v.plan, n), 'étoile')}) :</p><button class="principal large" disabled=${dejaPlace} onClick=${() => poser({ quoi: 'place', n })}>${dejaPlace ? 'Tu sais déjà où elle se place' : `Où se place la ${n} dans mon trajet ?`}</button>
        <p class="note">Ou : a-t-elle autant d’étoiles que mon…</p><div class="cinq-boutons">${v.couleurs.map((c, i) => html`<button key=${i} type="button" disabled=${connu(i)} style=${teinte(c)} onClick=${() => poser({ quoi: 'etoiles', n, i })}>${rang(i)}</button>`)}</div>`
      : html`${rafale || (pose ? html`<p role="status"><strong>${direReponse(v, v.reponses.at(-1))}</strong></p>` : html`<p>Choisis une ligne du panneau pour poser ta question.</p>`)}
        ${pose && apres}<div class=${pose ? '' : 'duo'}>${!pose && html`<button class="simple" onClick=${() => agir('passer', { arret: v.arret })}>Passer</button>`}<button class="simple large" onClick=${() => choisir(v.couleurs.map(seul))}>J’ai trouvé !</button></div>`}</footer>`;
}

const cadre = (v, decalage, corps, cle = '') => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `Arrêt ${v.arret}`} texte=${v.phase === 'jeu' ? (v.total > 1 ? `Manche ${v.manche}` : 'Ton trajet') : 'Terminus'} etape=${v.phase + v.manche + cle}>${corps}<//>`;
const Bilan = ({ v, children }) => html`<section class=${'resultat ' + (v.gagnant ? 'bon' : 'faux')}><h2>${v.motif ? 'Partie arrêtée' : v.gagnant ? `${nomDe(v, v.gagnant)} a retrouvé son trajet !` : 'Personne n’est rentré'}</h2>
  <p>${v.motif ?? { trouve: `Trouvé au ${rang(v.arret - 1)} arrêt.`, dernier: 'Tous les autres se sont trompés.', personne: 'Aucun trajet trouvé.' }[v.cause]}</p>${children}</section>
  <${Autres} v=${v} ouvert titre="Tous les trajets" />`;
const Final = ({ v, children }) => { const g = gagnants(v, v.points); return html`<${Bilan} v=${v}>${v.total > 1 && html`<p>${g.length ? `${liste(g)} ${g.length > 1 ? 'gagnent' : 'gagne'} la partie.` : ''}</p>`}${children}${v.total > 1 && html`<${Classement} v=${v} points=${v.points} unite="trajet" />`}<//>`; };
const Regarder = ({ v }) => html`<p class="attente">${v.role === 'sorti' ? 'Tu as utilisé tous tes essais. Voilà ton trajet, et ceux des autres.' : 'Tu joueras à la prochaine manche. En attendant, regarde.'}</p><${Autres} v=${v} ouvert titre="Tous les trajets" /><p class="note">Arrêt ${v.arret}, ${pluriel(v.panneau.length, 'ligne')} au panneau.</p>`;

export function CinqSalon({ v, jeu, decalage, boutonsFin }) {
  const n = v.ordre.filter((p) => v.essais[p]).length;
  return cadre(v, decalage, {
    jeu: () => (v.role === 'joueur' ? html`<${Jeu} key=${v.cle} v=${v} pid=${v.moi} agir=${jeu} pose=${v.pose.includes(v.moi)} apres=${html`<p class="note">On attend les autres : ${v.pose.length} sur ${n}. Tu peux barrer en attendant.</p>`} />` : html`<${Regarder} v=${v} />`),
    resultat: () => html`<${Bilan} v=${v}><${Suivant} v=${v} onClick=${() => jeu('suivant', { manche: v.manche })}>Manche suivante<//><//>`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

/** Un téléphone : chacun pose sa question, lit la réponse, barre, puis passe. */
export function CinqLocal({ vueDe, agir, boutonsFin }) {
  const tous = vueDe(null), [tour, donner] = useState(null), libre = tous.ordre.find((p) => tous.essais[p] && !tous.pose.includes(p)) ?? tous.ordre.find((p) => tous.essais[p]);
  const ici = tour?.cle === tous.cle && tous.essais[tour.pid] ? tour : { cle: tous.cle, pid: libre, arret: tous.arret }, v = vueDe(ici.pid), pose = tous.arret !== ici.arret || tous.pose.includes(ici.pid), cle = `${tous.cle}${ici.arret}${ici.pid}`;
  if (tour !== ici && tous.phase === 'jeu') donner(ici);
  return cadre(tous, 0, {
    jeu: () => html`<${Relais} key=${cle} cle=${cle} a=${nomDe(tous, ici.pid)} detail="Regarde ta feuille sans lire tout haut les numéros des autres.">
      <${Jeu} v=${v} pid=${ici.pid} agir=${(t, a) => agir(ici.pid, t, a)} pose=${pose} apres=${html`<button class="principal large" onClick=${() => donner({ cle: tous.cle, pid: libre, arret: tous.arret })}>Passer à ${nomDe(tous, libre)}</button>`} /><//>`,
    resultat: () => html`<${Bilan} v=${tous}><${Suivant} v=${tous} onClick=${() => agir(tous.ordre[0], 'suivant', { manche: tous.manche })}>Manche suivante<//><//>`,
    fin: () => html`<${Final} v=${tous}>${boutonsFin}<//>`,
  }[tous.phase](), cle);
}
