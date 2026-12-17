// Retrouve ton trajet
import { html, Relais, liste, nomDe, pluriel, useState } from '../ui.js';
import { couleur, etoiles, lignesDe, possibles } from '../jeux/cinq.js';
import { memoire } from '../liaison.js';
import { Classement, Ecran, Suivant, gagnants } from './commun.js';

/** Pastels : [vif, clair, nom]. Le vif sert aux bus, le clair aux numéros encore possibles. */
export const TEINTES_CINQ = [['#BDE89A', '#E6F7D8', 'vert'], ['#AED0F8', '#DEECFD', 'bleu'], ['#F6BAD6', '#FDE6F1', 'rose'], ['#FFE07F', '#FFF4CF', 'jaune'], ['#CDBBF2', '#ECE4FC', 'violet']];
const rang = (i) => (i ? `${i + 1}e` : '1er');
const direPoints = (n) => pluriel(n, 'point');
const Points = ({ n }) => html`<i class="points-cinq" role="img" aria-label=${direPoints(n)}>${Array.from({ length: n }, (_, k) => html`<u key=${k}></u>`)}</i>`;
const teinte = (c) => ({ background: TEINTES_CINQ[c][0] });

/** Ce que chacun a barré reste sur son téléphone, même s'il recharge la page. */
const FICHE = 'fdb.fiche';
function useFiche(v, pid) {
  const [, maj] = useState(0), f = memoire.lire(FICHE), b = f?.cle === v.cle ? f.b : {}, barres = new Set(b[pid] ?? []);
  return [barres, (l) => { const tout = l.every((n) => barres.has(n)); for (const n of l) if (tout) barres.delete(n); else barres.add(n); memoire.ecrire(FICHE, { cle: v.cle, b: { ...b, [pid]: [...barres] } }); maj((x) => x + 1); }];
}

function direReponse(v, q) {
  if (!q) return 'Tu as passé cet arrêt.';
  if (q.quoi === 'place') return `Le ${q.n} passe ${q.r === 0 ? 'avant ton 1er bus' : q.r === 5 ? 'après ton 5e bus' : `entre ton ${rang(q.r - 1)} et ton ${rang(q.r)} bus`}.`;
  return q.r ? `Oui, ton ${rang(q.i)} bus a ${direPoints(q.e)}, comme le ${q.n}.` : `Non, ton ${rang(q.i)} bus n’a pas ${direPoints(q.e)}.`;
}

const numerosVus = (v, pid) => [...v.panneau, ...Object.entries(v.trajets).filter(([p]) => p !== pid).flatMap(([, t]) => t)];
/** La feuille : une colonne par bus. En haut, ce qu'on sait déjà ; dessous, les numéros. Rien n'est barré à la place du joueur, sauf avec l'aide. */
function Feuille({ v, pid, barres, barrer, choix, choisir }) {
  const aide = v.aide && possibles(v, pid), miennes = new Set(v.couleurs.flatMap((c) => lignesDe(v.plan, c))), ailleurs = aide ? [] : numerosVus(v, pid).filter((n) => miennes.has(n) && !barres.has(n));
  const encoche = (g) => { const l = v.reponses.filter((q) => q.quoi === 'place' && q.r === g).map((q) => q.n).sort((a, b) => a - b); return l.length > 2 ? [l[0], l.at(-1)] : l; }; // seuls les deux bouts comptent
  return html`<section class="feuille-cinq"><h2>${choix ? 'Touche un numéro par colonne' : 'Mon trajet'}</h2>
    ${!choix && (ailleurs.length ? html`<button type="button" class="ailleurs-cinq" onClick=${() => barrer(ailleurs, null)}>Barrer les ${ailleurs.length > 1 ? `${ailleurs.length} bus` : 'bus'} que je vois ailleurs</button>` : html`<p class="note">Touche un numéro pour le barrer.</p>`)}
    <div class="encoches-cinq" aria-label="Bus déjà placés">${[0, 1, 2, 3, 4, 5].map((g) => html`<span key=${g}>${encoche(g).map((n) => html`<b key=${n}>${n}</b>`)}</span>`)}</div>
    <div class="colonnes-cinq">${v.couleurs.map((c, i) => { const q = v.reponses.filter((x) => x.quoi === 'etoiles' && x.i === i), oui = q.find((x) => x.r)?.e; return html`<div key=${i} style=${{ '--vif': TEINTES_CINQ[c][0], '--clair': TEINTES_CINQ[c][1] }}>
      <p class="tuile-cinq"><strong>${choix?.[i] ?? '?'}</strong><small>${rang(i)}</small></p>
      <div class="savoir-cinq">${[1, 2, 3].map((e) => { const l = lignesDe(v.plan, c).filter((n) => etoiles(v.plan, n) === e && (!aide || aide[i].includes(n))), non = oui ? oui !== e : q.some((x) => x.e === e); return html`<button key=${e} type="button" disabled=${!!choix || !l.length} class=${oui === e ? 'oui' : non ? 'non' : ''} aria-label=${`Barrer les bus à ${direPoints(e)} de cette colonne${oui === e ? ' (c’est le bon nombre)' : non ? ' (ce n’est pas ce nombre)' : ''}`} onClick=${() => barrer(l, null)}><${Points} n=${e} /></button>`; })}</div>
      ${lignesDe(v.plan, c).map((n) => { const mort = aide && !aide[i].includes(n), barre = !mort && barres.has(n); return html`<button key=${n} type="button" disabled=${mort} aria-pressed=${choix ? choix[i] === n : barre} aria-label=${`${n}, ${direPoints(etoiles(v.plan, n))}${mort || barre ? ', barré' : ''}`} class=${mort || barre ? 'barre' : ''} onClick=${() => (choix ? choisir(i, n) : barrer([n], barre ? null : { i, n }))}>${n}<${Points} n=${etoiles(v.plan, n)} /></button>`; })}</div>`; })}</div></section>`;
}

/** Les suites des autres, toujours sous les yeux. */
const Autres = ({ v, sauf, titre = 'Les trajets des autres' }) => { const l = v.ordre.filter((p) => p !== sauf && v.trajets[p]); return html`<section class="autres-cinq"><h2>${titre}</h2><ul class=${l.length > 1 ? 'deux' : ''}>${l.map((p) => html`<li key=${p} class=${v.essais[p] ? '' : 'sorti'}><strong>${nomDe(v, p)}${v.essais[p] ? '' : ' (éliminé)'}</strong><div>${v.trajets[p].map((n) => html`<span key=${n} style=${teinte(couleur(v.plan, n))}>${n}</span>`)}</div></li>`)}</ul>${sauf && html`<p class="note">Eux ne les voient pas. Ne leur dis rien !</p>`}</section>`; };

/** Les deux questions, en grand. */
const Tuile = ({ x, c }) => html`<rect x=${x} y="9" width="17" height="22" rx="4" fill=${TEINTES_CINQ[c][0]} stroke="#10261A" stroke-width="2" />`;
const QUESTIONS = [
  ['place', 'Où se place ce bus ?', 'Entre quels bus de mon trajet', html`<${Tuile} x="4" c=${0} /><${Tuile} x="59" c=${2} /><path d="M40 4v20M33 17l7 8 7-8" fill="none" stroke="#10261A" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" />`],
  ['etoiles', 'A-t-il autant de points ?', 'Que l’un de mes bus, oui ou non', html`<${Tuile} x="10" c=${1} /><${Tuile} x="53" c=${3} /><g fill="#10261A"><circle cx="15.500" cy="20" r="2.200" /><circle cx="21.500" cy="20" r="2.200" /><circle cx="58.500" cy="20" r="2.200" /><circle cx="64.500" cy="20" r="2.200" /></g><path d="M35 17h10M35 23h10" stroke="#10261A" stroke-width="3" stroke-linecap="round" />`],
];
const Bus = ({ v, n, ...p }) => html`<button type="button" style=${teinte(couleur(v.plan, n))} ...${p}>${n}<${Points} n=${etoiles(v.plan, n)} /></button>`;

/** pose : j'ai déjà posé ma question à cet arrêt. apres : ce qu'on affiche ensuite (attente, ou passer le téléphone). */
function Jeu({ v, pid, agir, pose, apres }) {
  const [barres, marquer] = useFiche(v, pid), [suite, suivre] = useState(null), [choix, choisir] = useState(null), [q, questionner] = useState({}), reste = v.essais[pid];
  const barrer = (l, apresCoup) => { marquer(l); suivre(apresCoup); }, demande = !pose && !choix;
  // Un numéro barré : on propose d'un coup tous les plus petits, ou tous les plus grands, de la même colonne.
  const libres = suite ? lignesDe(v.plan, v.couleurs[suite.i]).filter((x) => !barres.has(x)) : [], petits = libres.filter((x) => x < suite.n), grands = libres.filter((x) => x > suite.n);
  const rafale = !choix && (petits.length > 0 || grands.length > 0) && html`<div class="rafale-cinq">${petits.length > 0 && html`<button type="button" onClick=${() => barrer(petits, null)}>Barrer les plus petits (${petits.length})</button>`}${grands.length > 0 && html`<button type="button" onClick=${() => barrer(grands, null)}>Barrer les plus grands (${grands.length})</button>`}</div>`;
  const seul = (c) => { const l = lignesDe(v.plan, c).filter((x) => !barres.has(x)); return l.length === 1 ? l[0] : null; };
  const complet = choix?.every((x) => x !== null), croissant = complet && choix.every((x, i) => !i || x > choix[i - 1]);
  // La question : une des deux, un bus du panneau, et pour les points, un de mes bus. Dans l'ordre qu'on veut.
  const n = v.panneau.includes(q.n) ? q.n : null, i = q.quoi === 'etoiles' ? q.i ?? null : null, changer = (x) => { suivre(null); questionner({ ...q, ...x }); };
  const dejaPlace = (x) => v.reponses.some((r) => r.quoi === 'place' && r.n === x), connu = (k, x) => v.reponses.some((r) => r.quoi === 'etoiles' && r.i === k && (r.r || (x && r.e === etoiles(v.plan, x))));
  const su = n && (q.quoi === 'place' ? dejaPlace(n) : i !== null && connu(i, n)), prete = q.quoi && n && (q.quoi === 'place' || i !== null) && !su, commence = demande && (q.quoi || n);
  const phrase = su ? 'Tu as déjà cette réponse. Change de bus.' : !q.quoi ? `Que veux-tu savoir sur le ${n} ?` : !n ? 'Choisis un bus du panneau.' : q.quoi === 'place' ? `Où se place le ${n} dans mon trajet ?` : i === null ? `Compare le ${n} à l’un de tes bus.` : `Le ${n} a-t-il autant de points que mon ${rang(i)} bus ?`;
  const autres = html`<${Autres} v=${v} sauf=${pid} />`, foule = v.ordre.length > 5; // à beaucoup, leurs suites prennent de la place : les questions passent devant
  return html`
    ${v.dernier?.arret === v.arret && html`<p class="annonce mauvais" key=${v.dernier.n}>${v.dernier.qui === pid ? 'Ce n’est pas ton trajet.' : `${nomDe(v, v.dernier.qui)} s’est trompé.`} ${v.dernier.sorti ? (v.dernier.qui === pid ? '' : 'Éliminé !') : v.dernier.qui === pid ? `Il te reste ${pluriel(reste, 'essai')}.` : ''}</p>`}
    ${!choix && !foule && autres}
    ${!choix && html`<section class="question-cinq"><h2>${pose ? 'Panneau d’affichage' : 'Ma question'}</h2>
      ${demande && html`<div class="types-cinq">${QUESTIONS.map(([id, titre, detail, dessin]) => html`<button key=${id} type="button" aria-pressed=${q.quoi === id} onClick=${() => changer({ quoi: q.quoi === id ? null : id })}><svg viewBox="0 0 80 34" aria-hidden="true">${dessin}</svg><strong>${titre}</strong><small>${detail}</small></button>`)}</div><h3>Le bus du panneau</h3>`}
      <div class="panneau-cinq">${v.panneau.map((x, k) => html`<${Bus} key=${x} v=${v} n=${x} disabled=${pose} aria-pressed=${demande && n === x} class=${(v.arret > 1 && k === v.panneau.length - 1 ? 'neuf' : '') + (demande && q.quoi === 'place' && dejaPlace(x) ? ' su' : '')} onClick=${() => changer({ n: n === x ? null : x })} />`)}</div>
      ${demande && q.quoi === 'etoiles' && html`<h3>À comparer avec mon…</h3><div class="cinq-boutons">${v.couleurs.map((c, k) => html`<button key=${k} type="button" disabled=${connu(k, n)} aria-pressed=${i === k} style=${teinte(c)} onClick=${() => changer({ i: i === k ? null : k })}>${rang(k)}</button>`)}</div>`}</section>`}
    ${!choix && foule && autres}
    <${Feuille} v=${v} pid=${pid} barres=${barres} barrer=${barrer} choix=${choix} choisir=${(k, x) => choisir(choix.map((y, m) => (m === k ? (y === x ? null : x) : y)))} />
    <footer class="barre-bas cinq">${choix ? html`<p role="status">${!complet ? `${choix.filter((x) => x !== null).length} numéros sur 5` : croissant ? html`<strong>${choix.join(', ')}</strong> ? ${reste === 1 ? 'C’est ton dernier essai.' : `Tu as ${reste} essais.`}` : 'Les numéros vont du plus petit au plus grand.'}</p>
        <div class="duo"><button class="simple" onClick=${() => choisir(null)}>Annuler</button><button class="principal" disabled=${!croissant} onClick=${() => { agir('annoncer', { suite: choix }); choisir(null); }}>C’est mon trajet !</button></div>`
      : commence && !rafale ? html`<p role="status"><strong>${phrase}</strong></p><div class="duo"><button class="simple" onClick=${() => questionner({})}>Annuler</button><button class="principal" disabled=${!prete} onClick=${() => { agir('demander', { quoi: q.quoi, n, ...(q.quoi === 'etoiles' && { i }), arret: v.arret }); questionner({}); }}>Demander</button></div>`
      : html`${rafale || html`<p role="status">${pose ? html`<strong>${direReponse(v, v.reponses.at(-1))}</strong>` : 'Choisis une des deux questions.'}</p>`}
        ${pose && apres}<div class=${pose ? '' : 'duo'}>${!pose && html`<button class="simple" onClick=${() => agir('passer', { arret: v.arret })}>Passer</button>`}<button class="simple large" onClick=${() => choisir(v.couleurs.map(seul))}>J’ai trouvé !</button></div>`}</footer>`;
}

const cadre = (v, decalage, corps, cle = '') => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `Arrêt ${v.arret}`} texte=${v.phase === 'jeu' ? (v.total > 1 ? `Manche ${v.manche}` : 'Ton trajet') : 'Terminus'} etape=${v.phase + v.manche + cle}>${corps}<//>`;
const Bilan = ({ v, children }) => html`<section class=${'resultat ' + (v.gagnant ? 'bon' : 'faux')}><h2>${v.motif ? 'Partie arrêtée' : v.gagnant ? `${nomDe(v, v.gagnant)} a retrouvé son trajet !` : 'Personne n’est rentré'}</h2>
  <p>${v.motif ?? { trouve: `Trouvé au ${rang(v.arret - 1)} arrêt.`, dernier: 'Tous les autres se sont trompés.', personne: 'Aucun trajet trouvé.' }[v.cause]}</p>${children}</section>
  <${Autres} v=${v} titre="Tous les trajets" />`;
const Final = ({ v, children }) => { const g = gagnants(v, v.points); return html`<${Bilan} v=${v}>${v.total > 1 && html`<p>${g.length ? `${liste(g)} ${g.length > 1 ? 'gagnent' : 'gagne'} la partie.` : ''}</p>`}${children}${v.total > 1 && html`<${Classement} v=${v} points=${v.points} unite="trajet" />`}<//>`; };
const Regarder = ({ v }) => html`<p class="attente">${v.role === 'sorti' ? 'Tu as utilisé tous tes essais. Voilà ton trajet, et ceux des autres.' : 'Tu joueras à la prochaine manche. En attendant, regarde.'}</p><${Autres} v=${v} titre="Tous les trajets" /><p class="note">Arrêt ${v.arret}, ${v.panneau.length} bus au panneau.</p>`;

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
