// Retrouve ton trajet
import { html, Relais, liste, nomDe, pluriel, useEffect, useRef, useState } from '../ui.js';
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

/** La réponse à une question. qui : le nom du joueur quand ce n'est pas moi. */
function direReponse(q, qui) {
  const mon = qui ? 'son' : 'ton', debut = qui ? `${qui} : ` : '', L = qui ? 'le' : 'Le';
  if (q.quoi === 'place') return `${debut}${L} ${q.n} passe ${q.r === 0 ? `avant ${mon} 1er bus` : q.r === 5 ? `après ${mon} 5e bus` : `entre ${mon} ${rang(q.r - 1)} et ${mon} ${rang(q.r)} bus`}.`;
  const bus = `${mon} ${rang(q.i)} bus`;
  return `${debut}${qui ? '' : q.r ? 'Oui, ' : 'Non, '}${bus} ${q.r ? `a ${direPoints(q.e)}, comme le ${q.n}` : `n’a pas ${direPoints(q.e)}`}.`;
}

/** Entre deux bus, seuls comptent le plus petit et le plus grand des bus placés là. */
const encoche = (reponses, g) => { const l = reponses.filter((q) => q.quoi === 'place' && q.r === g).map((q) => q.n).sort((a, b) => a - b); return l.length > 2 ? [l[0], l.at(-1)] : l; };
/** Les points d'un bus, d'après les réponses : { oui } trouvé, { non } un seul nombre écarté, ou rien. */
export function pointsSus(reponses, i) {
  const q = reponses.filter((x) => x.quoi === 'etoiles' && x.i === i), non = [...new Set(q.filter((x) => !x.r).map((x) => x.e))], oui = q.find((x) => x.r)?.e ?? (non.length > 1 ? 6 - non[0] - non[1] : null);
  return oui ? { oui } : non.length ? { non: non[0] } : {};
}

const numerosVus = (v, pid) => [...v.panneau, ...v.joues, ...Object.entries(v.trajets).filter(([p]) => p !== pid).flatMap(([, t]) => t)];
/** La feuille : une colonne par bus. En haut, ce qu'on sait déjà ; dessous, les numéros. Rien n'est barré à la place du joueur, sauf avec l'aide. */
function Feuille({ v, pid, barres, barrer, choix, choisir }) {
  const aide = v.aide && possibles(v, pid), miennes = new Set(v.couleurs.flatMap((c) => lignesDe(v.plan, c))), ailleurs = aide ? [] : numerosVus(v, pid).filter((n) => miennes.has(n) && !barres.has(n));
  return html`<section class="feuille-cinq"><h2>${choix ? 'Touche un numéro par colonne' : 'Mon trajet'}</h2>
    ${!choix && (ailleurs.length ? html`<button type="button" class="ailleurs-cinq" onClick=${() => barrer(ailleurs)}>Barrer les ${ailleurs.length > 1 ? `${ailleurs.length} bus` : 'bus'} que je vois ailleurs</button>` : html`<p class="note">Touche un numéro pour le barrer.</p>`)}
    <div class="encoches-cinq" aria-label="Bus déjà placés">${[0, 1, 2, 3, 4, 5].map((g) => html`<span key=${g}>${encoche(v.reponses, g).map((n) => html`<b key=${n}>${n}</b>`)}</span>`)}</div>
    <div class="colonnes-cinq">${v.couleurs.map((c, i) => { const q = v.reponses.filter((x) => x.quoi === 'etoiles' && x.i === i), oui = q.find((x) => x.r)?.e; return html`<div key=${i} style=${{ '--vif': TEINTES_CINQ[c][0], '--clair': TEINTES_CINQ[c][1] }}>
      <p class="tuile-cinq"><strong>${choix?.[i] ?? '?'}</strong><small>${rang(i)}</small></p>
      <div class="savoir-cinq">${[1, 2, 3].map((e) => { const l = lignesDe(v.plan, c).filter((n) => etoiles(v.plan, n) === e && (!aide || aide[i].includes(n))), non = oui ? oui !== e : q.some((x) => x.e === e); return html`<button key=${e} type="button" disabled=${!!choix || !l.length} class=${oui === e ? 'oui' : non ? 'non' : ''} aria-label=${`Barrer les bus à ${direPoints(e)} de cette colonne${oui === e ? ' (c’est le bon nombre)' : non ? ' (ce n’est pas ce nombre)' : ''}`} onClick=${() => barrer(l)}><${Points} n=${e} /></button>`; })}</div>
      ${lignesDe(v.plan, c).map((n) => { const mort = aide && !aide[i].includes(n), barre = !mort && barres.has(n); return html`<button key=${n} type="button" disabled=${mort} aria-pressed=${choix ? choix[i] === n : barre} aria-label=${`${n}, ${direPoints(etoiles(v.plan, n))}${mort || barre ? ', barré' : ''}`} class=${mort || barre ? 'barre' : ''} onClick=${() => (choix ? choisir(i, n) : barrer([n]))}>${n}<${Points} n=${etoiles(v.plan, n)} /></button>`; })}</div>`; })}</div></section>`;
}

/** Le trajet d'un autre, avec ce qu'il en sait : les bus qu'il a placés au-dessus, les points qu'il connaît en dessous. */
function Avance({ v, p }) {
  const r = v.savoirs[p] ?? [], places = r.some((q) => q.quoi === 'place'), points = r.some((q) => q.quoi === 'etoiles');
  return html`${places && html`<p class="places-cinq" aria-label="Bus déjà placés">${[0, 1, 2, 3, 4, 5].map((g) => html`<span key=${g}>${encoche(r, g).map((n) => html`<b key=${n}>${n}</b>`)}</span>`)}</p>`}
    <div>${v.trajets[p].map((n, i) => { const { oui, non } = pointsSus(r, i); return html`<span key=${n} style=${teinte(couleur(v.plan, n))}>${n}${points && html`<em class=${oui ? 'oui' : non ? 'non' : ''}>${(oui || non) && html`<${Points} n=${oui ?? non} />`}</em>`}</span>`; })}</div>`;
}

/** Le même en grand, quand on touche son nom : tous ses bus placés, ses points, ce qui lui reste possible et ses questions. */
function Detail({ v, p }) {
  const ici = useRef(null); useEffect(() => ici.current?.parentNode.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), []);
  const r = v.savoirs[p] ?? [], t = v.trajets[p], couleurs = t.map((n) => couleur(v.plan, n)), nom = nomDe(v, p);
  // Calculé avec ce que je vois : mon propre trajet n'y est pas, donc c'est un maximum, et ça ne me dit rien sur le mien.
  const reste = possibles({ ...v, couleurs, reponses: r }, p).map((l) => l.length);
  return html`<div class="detail-cinq" ref=${ici}>
    ${r.some((q) => q.quoi === 'place') && html`<p class="places-cinq" aria-label="Bus déjà placés">${[0, 1, 2, 3, 4, 5].map((g) => html`<span key=${g}>${r.filter((q) => q.quoi === 'place' && q.r === g).map((q) => q.n).sort((x, y) => x - y).map((n) => html`<b key=${n}>${n}</b>`)}</span>`)}</p>`}
    <div>${t.map((n, i) => { const { oui } = pointsSus(r, i); return html`<section key=${n}><span style=${teinte(couleurs[i])}>${n}<small>${rang(i)}</small></span>
      <p class="sus-cinq">${[1, 2, 3].map((e) => { const non = oui ? oui !== e : r.some((q) => q.quoi === 'etoiles' && q.i === i && !q.r && q.e === e); return html`<em key=${e} class=${oui === e ? 'oui' : non ? 'non' : ''}><${Points} n=${e} /></em>`; })}</p>
      <p class="reste-cinq"><strong>${reste[i]}</strong>${reste[i] > 1 ? 'possibles' : 'possible'}</p></section>`; })}</div>
    <p class="note">${v.essais[p] ? `Il lui reste ${pluriel(v.essais[p], 'essai')}. ` : ''}« Possibles » compte les numéros entre lesquels ${nom} hésite encore, si tout est bien barré.</p>
    ${r.length ? html`<h3>${r.length > 1 ? `Ses ${r.length} questions` : 'Sa question'}</h3><ol reversed>${[...r].reverse().map((q, k) => html`<li key=${r.length - k}>${direReponse(q, nom).slice(nom.length + 3).replace(/^./, (x) => x.toUpperCase())}</li>`)}</ol>` : html`<p class="note">Aucune question posée pour l’instant.</p>`}</div>`;
}

/** Les suites des autres, toujours sous les yeux. On touche un joueur pour voir tout ce qu'il sait. */
function Autres({ v, sauf, titre = 'Les trajets des autres' }) {
  const [ouvert, ouvrir] = useState(null), l = v.ordre.filter((p) => p !== sauf && v.trajets[p]), sait = l.some((p) => v.savoirs[p]?.length);
  return html`<section class="autres-cinq"><h2>${titre}</h2><ul class=${l.length > 1 ? 'deux' : ''}>${l.map((p) => html`<li key=${p} class=${(v.essais[p] ? '' : 'sorti') + (ouvert === p ? ' ouvert' : '')}>
      <button type="button" class="qui-cinq" aria-expanded=${ouvert === p} onClick=${() => ouvrir(ouvert === p ? null : p)}><strong>${nomDe(v, p)}${v.essais[p] ? '' : ' (éliminé)'}</strong><svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1.500 1.500L6 6l4.500-4.500" /></svg>${ouvert !== p && html`<${Avance} v=${v} p=${p} />`}</button>
      ${ouvert === p && html`<${Detail} v=${v} p=${p} />`}</li>`)}</ul>
    <p class="note">${sait ? 'Au-dessus, les bus placés. En dessous, les points connus (barrés : pas ce nombre). ' : sauf ? 'Eux ne les voient pas. Ne leur dis rien ! ' : ''}Touche un joueur pour tout voir.</p></section>`;
}

/** Les deux questions, en grand. */
const Tuile = ({ x, c }) => html`<rect x=${x} y="9" width="17" height="22" rx="4" fill=${TEINTES_CINQ[c][0]} stroke="#10261A" stroke-width="2" />`;
const QUESTIONS = [
  ['place', 'Où se place ce bus ?', 'Entre quels bus de mon trajet', html`<${Tuile} x="4" c=${0} /><${Tuile} x="59" c=${2} /><path d="M40 4v20M33 17l7 8 7-8" fill="none" stroke="#10261A" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" />`],
  ['etoiles', 'A-t-il autant de points ?', 'Que l’un de mes bus, oui ou non', html`<${Tuile} x="10" c=${1} /><${Tuile} x="53" c=${3} /><g fill="#10261A"><circle cx="15.500" cy="20" r="2.200" /><circle cx="21.500" cy="20" r="2.200" /><circle cx="58.500" cy="20" r="2.200" /><circle cx="64.500" cy="20" r="2.200" /></g><path d="M35 17h10M35 23h10" stroke="#10261A" stroke-width="3" stroke-linecap="round" />`],
];
const Bus = ({ v, n, ...p }) => html`<button type="button" style=${teinte(couleur(v.plan, n))} ...${p}>${n}<${Points} n=${etoiles(v.plan, n)} /></button>`;

/** Mon tour : je pioche, je pose ma question, puis je lis la réponse et je barre jusqu'à « Au suivant ». */
function Jeu({ v, pid, agir }) {
  const [barres, barrer] = useFiche(v, pid), [choix, choisir] = useState(null), [q, questionner] = useState({}), reste = v.essais[pid], derniere = v.reponses.at(-1);
  const aMoi = v.tour === pid, relit = aMoi && v.relit, piocher = aMoi && !relit && !v.tiree && v.piles.some(Boolean), demande = aMoi && !relit && !piocher, lui = nomDe(v, v.tour);
  const avant = useRef(null), [pret, preparer] = useState(false), etape = relit ? 'relit' : aMoi ? 'tour' : '';
  // On amène sous les yeux ce qu'il faut faire : la pioche quand mon tour arrive, ma feuille quand j'ai ma réponse.
  useEffect(() => {
    const change = avant.current !== null && avant.current !== etape; avant.current = etape;
    if (change && etape && !choix) document.querySelector(relit ? '.feuille-cinq' : '.question-cinq')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    preparer(false); // « Au suivant » arrive là où était « Demander » : un appui en double ne doit pas passer le tour
    const t = setTimeout(() => preparer(true), 900); return () => clearTimeout(t);
  }, [etape]);
  useEffect(() => { questionner({}); if (aMoi && !v.local) try { navigator.vibrate?.(120); } catch { /* pas grave */ } }, [v.coup, aMoi]);
  const seul = (c) => { const l = lignesDe(v.plan, c).filter((x) => !barres.has(x)); return l.length === 1 ? l[0] : null; };
  const complet = choix?.every((x) => x !== null), croissant = complet && choix.every((x, i) => !i || x > choix[i - 1]);
  // La question : une des deux, un bus du milieu, et pour les points, un de mes bus. Dans l'ordre qu'on veut.
  const n = v.panneau.includes(q.n) ? q.n : null, i = q.quoi === 'etoiles' ? q.i ?? null : null, changer = (x) => questionner({ ...q, ...x });
  const dejaPlace = (x) => v.reponses.some((r) => r.quoi === 'place' && r.n === x), connu = (k, x) => v.reponses.some((r) => r.quoi === 'etoiles' && r.i === k && (r.r || (x && r.e === etoiles(v.plan, x))));
  const su = n && (q.quoi === 'place' ? dejaPlace(n) : i !== null && connu(i, n)), prete = q.quoi && n && (q.quoi === 'place' || i !== null) && !su, commence = demande && (q.quoi || n);
  const phrase = su ? 'Tu as déjà cette réponse. Change de bus.' : !q.quoi ? `Que veux-tu savoir sur le ${n} ?` : !n ? 'Choisis un bus du milieu.' : q.quoi === 'place' ? `Où se place le ${n} dans mon trajet ?` : i === null ? `Compare le ${n} à l’un de tes bus.` : `Le ${n} a-t-il autant de points que mon ${rang(i)} bus ?`;
  const autres = html`<${Autres} v=${v} sauf=${pid} />`, foule = v.ordre.length > 5; // à beaucoup, leurs suites prennent de la place : le jeu passe devant
  const milieu = html`<div class="panneau-cinq">${v.panneau.map((x) => html`<div key=${x} class="place-cinq"><${Bus} v=${v} n=${x} disabled=${!demande} aria-pressed=${demande && n === x} class=${(x === v.tiree ? 'neuf' : '') + (demande && q.quoi === 'place' && dejaPlace(x) ? ' su' : '')} onClick=${() => changer({ n: n === x ? null : x })} />${x === v.tiree && html`<small>${aMoi ? 'pioché' : 'nouveau'}</small>`}</div>`)}</div>`;
  const coup = v.coups[0], coupDe = coup && direReponse(coup, coup.qui === pid ? 'Toi' : nomDe(v, coup.qui));
  return html`
    ${v.dernier && v.coup - v.dernier.coup < 2 && html`<p class="annonce mauvais" key=${v.dernier.n}>${v.dernier.qui === pid ? 'Ce n’est pas ton trajet.' : `${nomDe(v, v.dernier.qui)} s’est trompé.`} ${v.dernier.sorti ? (v.dernier.qui === pid ? '' : 'Éliminé !') : v.dernier.qui === pid ? `Il te reste ${pluriel(reste, 'essai')}.` : ''}</p>`}
    ${!choix && !foule && autres}
    ${!choix && html`<section class=${'question-cinq' + (aMoi ? ' a-moi' : '')}><h2>${piocher ? 'À toi ! Pioche un bus' : demande ? 'Ma question' : relit ? 'Ma réponse' : v.relit ? `${lui} barre ses bus` : `C’est à ${lui} de jouer`}</h2>
      ${piocher && html`<p class="note">Choisis sa couleur. Il rejoindra ceux du milieu.</p><div class="piles-cinq">${v.piles.map((nb, c) => html`<button key=${c} type="button" disabled=${!nb} style=${teinte(c)} aria-label=${`Piocher un bus ${TEINTES_CINQ[c][2]}`} onClick=${() => agir('piocher', { c, coup: v.coup })}><strong>?</strong><small>${TEINTES_CINQ[c][2]}</small></button>`)}</div>`}
      ${demande && html`<div class="types-cinq">${QUESTIONS.map(([id, titre, detail, dessin]) => html`<button key=${id} type="button" aria-pressed=${q.quoi === id} onClick=${() => changer({ quoi: q.quoi === id ? null : id })}><svg viewBox="0 0 80 34" aria-hidden="true">${dessin}</svg><strong>${titre}</strong><small>${detail}</small></button>`)}</div>`}
      ${relit ? html`<p class="note coup-cinq">${derniere && direReponse(derniere)}</p>` : !aMoi && coup && html`<p class="note coup-cinq">${coupDe}${v.relit && v.suivant === pid ? html` <strong>Ensuite, c’est à toi.</strong>` : ''}</p>`}
      <h3>${demande ? 'Avec quel bus du milieu ?' : 'Au milieu'}</h3>${milieu}
      ${demande && q.quoi === 'etoiles' && html`<h3>À comparer avec mon…</h3><div class="cinq-boutons">${v.couleurs.map((c, k) => html`<button key=${k} type="button" disabled=${connu(k, n)} aria-pressed=${i === k} style=${teinte(c)} onClick=${() => changer({ i: i === k ? null : k })}>${rang(k)}</button>`)}</div>`}
      ${v.joues.length > 0 && html`<p class="joues-cinq"><span>Déjà joués</span>${[...v.joues].sort((x, y) => x - y).map((x) => html`<b key=${x} style=${teinte(couleur(v.plan, x))}>${x}</b>`)}</p>`}</section>`}
    ${!choix && foule && autres}
    <${Feuille} v=${v} pid=${pid} barres=${barres} barrer=${barrer} choix=${choix} choisir=${(k, x) => choisir(choix.map((y, m) => (m === k ? (y === x ? null : x) : y)))} />
    <footer class="barre-bas cinq">${choix ? html`<p role="status">${!complet ? `${choix.filter((x) => x !== null).length} numéros sur 5` : croissant ? html`<strong>${choix.join(', ')}</strong> ? ${reste === 1 ? 'C’est ton dernier essai.' : `Tu as ${reste} essais.`}` : 'Les numéros vont du plus petit au plus grand.'}</p>
        <div class="duo"><button class="simple" onClick=${() => choisir(null)}>Annuler</button><button class="principal" disabled=${!croissant} onClick=${() => { agir('annoncer', { suite: choix }); choisir(null); }}>C’est mon trajet !</button></div>`
      : commence ? html`<p role="status"><strong>${phrase}</strong></p><div class="duo"><button class="simple" onClick=${() => questionner({})}>Annuler</button><button class="principal" disabled=${!prete} onClick=${() => { agir('demander', { quoi: q.quoi, n, ...(q.quoi === 'etoiles' && { i }), coup: v.coup }); questionner({}); }}>Demander</button></div>`
      : html`<p role="status">${piocher ? html`<strong>À toi de jouer : pioche une couleur.</strong>` : demande ? 'Choisis une des deux questions.' : derniere ? html`<strong>${direReponse(derniere)}</strong>` : 'En attendant ton tour, barre les bus que tu vois.'}</p>
        <div class=${demande || relit ? 'duo' : ''}>${demande && html`<button class="simple" onClick=${() => agir('passer', { coup: v.coup })}>Passer</button>`}<button class="simple large" onClick=${() => choisir(v.couleurs.map(seul))}>J’ai trouvé !</button>${relit && html`<button class="principal" disabled=${!pret} onClick=${() => agir('passer', { coup: v.coup })}>Au suivant</button>`}</div>`}</footer>`;
}

const cadre = (v, decalage, corps, cle = '') => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `Tour ${v.arret}`} texte=${v.phase === 'jeu' ? (v.total > 1 ? `Manche ${v.manche}` : 'Ton trajet') : 'Terminus'} etape=${v.phase + v.manche + cle}>${corps}<//>`;
const Bilan = ({ v, children }) => html`<section class=${'resultat ' + (v.gagnant ? 'bon' : 'faux')}><h2>${v.motif ? 'Partie arrêtée' : v.gagnant ? `${nomDe(v, v.gagnant)} a retrouvé son trajet !` : 'Personne n’est rentré'}</h2>
  <p>${v.motif ?? { trouve: `Trouvé au ${rang(v.arret - 1)} tour.`, dernier: 'Tous les autres se sont trompés.', personne: 'Aucun trajet trouvé.' }[v.cause]}</p>${children}</section>
  <${Autres} v=${v} titre="Tous les trajets" />`;
const Final = ({ v, children }) => { const g = gagnants(v, v.points); return html`<${Bilan} v=${v}>${v.total > 1 && html`<p>${g.length ? `${liste(g)} ${g.length > 1 ? 'gagnent' : 'gagne'} la partie.` : ''}</p>`}${children}${v.total > 1 && html`<${Classement} v=${v} points=${v.points} unite="trajet" />`}<//>`; };
const Regarder = ({ v }) => html`<p class="attente">${v.role === 'sorti' ? 'Tu as utilisé tous tes essais. Voilà ton trajet, et ceux des autres.' : 'Tu joueras à la prochaine manche. En attendant, regarde.'}</p><${Autres} v=${v} titre="Tous les trajets" /><p class="note">${v.relit ? `${nomDe(v, v.tour)} barre ses bus.` : `C’est à ${nomDe(v, v.tour)} de jouer.`}</p>`;

export function CinqSalon({ v, jeu, decalage, boutonsFin }) {
  return cadre(v, decalage, {
    jeu: () => (v.role === 'joueur' ? html`<${Jeu} key=${v.cle} v=${v} pid=${v.moi} agir=${jeu} />` : html`<${Regarder} v=${v} />`),
    resultat: () => html`<${Bilan} v=${v}><${Suivant} v=${v} onClick=${() => jeu('suivant', { manche: v.manche })}>Manche suivante<//><//>`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

/** Un téléphone : chacun pose sa question, lit la réponse, barre, puis passe. */
export function CinqLocal({ vueDe, agir, boutonsFin }) {
  const tous = vueDe(null), pid = tous.tour, cle = `${tous.cle}${tous.coup}`;
  return cadre(tous, 0, {
    jeu: () => html`<${Relais} key=${cle} cle=${cle} a=${nomDe(tous, pid)} detail="Regarde ta feuille sans lire tout haut les numéros des autres.">
      <${Jeu} v=${vueDe(pid)} pid=${pid} agir=${(t, a) => agir(pid, t, a)} /><//>`,
    resultat: () => html`<${Bilan} v=${tous}><${Suivant} v=${tous} onClick=${() => agir(tous.ordre[0], 'suivant', { manche: tous.manche })}>Manche suivante<//><//>`,
    fin: () => html`<${Final} v=${tous}>${boutonsFin}<//>`,
  }[tous.phase](), cle);
}
