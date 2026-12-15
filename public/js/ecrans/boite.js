// La boîte à gants : écrans communs et version « chacun son téléphone ».
import { html, Bandeau, Confirmer, Saisie, liste, nomDe, useHaut, useState } from '../ui.js';
import { JETONS, ROLES, TICKETS, vide } from '../jeux/boite.js';
import { Fil } from './pieges.js';

const TITRES = { cachette: 'La boîte à gants', passage: 'La boîte circule', retour: 'Retour au volant', enquete: 'Enquête', fin: 'Terminus' };
const PLURIELS = { modele: 'passagers modèles', controleur: 'contrôleurs', voisin: 'voisins de siège' };
const nb = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;
export const tickets = (n) => nb(n, 'ticket d’or', 'tickets d’or');
const decrire = (b) => (vide(b) ? 'rien du tout' : liste([
  b.tickets ? tickets(b.tickets) : 'aucun ticket',
  ...JETONS.filter((j) => b[j]).map((j) => nb(b[j], ROLES[j].nom.toLowerCase(), PLURIELS[j])),
]));

const DESSINS = {
  modele: 'M6 12.500l4 4 8-9', controleur: 'M4 12q8-9 16 0-8 9-16 0zM12 9.500a2.500 2.500 0 1 0 .01 0', voisin: 'M7 5v9h9M7 14v5M16 14v5M16 14v-3',
  fraudeur: 'M4 9h16v6H4zM12 9v6', clandestin: 'M5 13q7-12 14 0M3 13h18M9 17h.01M15 17h.01', chauffeur: 'M12 4a8 8 0 1 0 .01 0M12 12v8M12 12L5 9M12 12l7-3', absent: 'M7 12h10',
};
export const Role = ({ r }) => html`<svg class=${'role r-' + r} viewBox="0 0 24 24" aria-hidden="true"><path d=${DESSINS[r]} /></svg>`;
const Ticket = () => html`<svg class="ticket" viewBox="0 0 30 18" aria-hidden="true"><path d="M2 1h26v5a3 3 0 0 0 0 6v5H2v-5a3 3 0 0 0 0-6z" /><path d="M10 2v14" /><path d="M19 5l1.200 2.600 2.800.3-2.100 1.900.6 2.800-2.500-1.400-2.500 1.400.6-2.800L15 7.900l2.800-.3z" /></svg>`;

/** La boîte ouverte, avec tout ce qu'elle contient. */
const Contenu = ({ b }) => html`<div class="boite" role="img" aria-label=${`Dans la boîte : ${decrire(b)}`}>
  <div class="couvercle"></div>
  <div class="fond">
    ${vide(b) && html`<p>Il n’y a plus rien.</p>`}
    <div class="tas">${Array.from({ length: b.tickets }, (_, i) => html`<${Ticket} key=${i} />`)}</div>
    <div class="tas">${JETONS.flatMap((j) => Array.from({ length: b[j] }, (_, i) => html`<${Role} key=${j + i} r=${j} />`))}</div>
  </div>
</div>
<p class="vu">Tu vois ${decrire(b)}.</p>`;

const Compteur = ({ n, min, max, changer, nom }) => html`<div class="compteur">
  <button type="button" class="simple" aria-label=${`Moins de ${nom}`} disabled=${n <= min} onClick=${() => changer(n - 1)}>−</button>
  <output aria-live="polite">${n}</output>
  <button type="button" class="simple" aria-label=${`Plus de ${nom}`} disabled=${n >= max} onClick=${() => changer(n + 1)}>+</button>
</div>`;

/** Le chauffeur prépare la boîte. */
export function Cachette({ v, agir }) {
  const [n, changer] = useState(0);
  return html`
    <${Contenu} b=${{ ...v.boite, tickets: TICKETS - n }} />
    <section><h2>Cacher des tickets dans ta poche ?</h2>
      <p class="note">Jusqu’à 5. Personne ne saura combien il y en avait au départ, ce qui t’aide à repérer les menteurs.</p>
      <${Compteur} n=${n} min=${0} max=${5} changer=${changer} nom="tickets cachés" /></section>
    <footer class="barre-bas"><button class="principal large" onClick=${() => agir('cacher', { n })}>Fermer la boîte et la faire passer</button></footer>`;
}

/** Un passager a la boîte en main. */
export function Ouvrir({ v, agir }) {
  const [ecarter, choisirEcart] = useState(null);
  const [n, changer] = useState(1);
  const b = ecarter ? { ...v.boite, [ecarter]: v.boite[ecarter] - 1 } : v.boite;
  const prendre = (a) => agir('prendre', { ...a, ecarter });
  if (vide(v.boite)) {
    return html`<${Contenu} b=${v.boite} />
      <p>Tu deviens <strong>passager clandestin</strong>. ${ROLES.clandestin.but}</p>
      <p class="note">Fais semblant de te servir, pour que personne ne devine.</p>
      <footer class="barre-bas"><button class="principal large" onClick=${() => prendre({ quoi: 'rien' })}>Fermer la boîte</button></footer>`;
  }
  return html`
    <${Contenu} b=${b} />
    <p class="note">Retiens bien ces nombres : on va te poser des questions.</p>
    ${v.premier && html`<section><h2>Écarter un jeton en secret</h2><p class="note">Tu es le premier, tu peux en faire disparaître un. Ce n’est pas obligatoire.</p>
      <div class="puces">${JETONS.filter((j) => v.boite[j]).map((j) => html`<button key=${j} type="button" aria-pressed=${ecarter === j} onClick=${() => choisirEcart(ecarter === j ? null : j)}>${ROLES[j].nom}</button>`)}</div></section>`}
    ${b.tickets > 0 && html`<section class="choix-boite"><h2>Voler des tickets</h2><p class="note">${ROLES.fraudeur.but}</p>
      <div class="vol"><${Compteur} n=${Math.min(n, b.tickets)} min=${1} max=${b.tickets} changer=${changer} nom="tickets" />
      <${Confirmer} classe="principal" question="Sûr ?" onOui=${() => prendre({ quoi: 'tickets', n: Math.min(n, b.tickets) })}>Voler ${Math.min(n, b.tickets)}<//></div></section>`}
    ${JETONS.some((j) => b[j]) && html`<section class="choix-boite"><h2>${b.tickets ? 'Ou prendre un jeton' : 'Prendre un jeton'}</h2>
      ${JETONS.filter((j) => b[j]).map((j) => html`<div key=${j} class="jeton-role"><${Role} r=${j} /><p><strong>${ROLES[j].nom}</strong>${ROLES[j].but}</p>
        <${Confirmer} question="Sûr ?" onOui=${() => prendre({ quoi: j })}>Prendre<//></div>`)}</section>`}
    ${v.dernier && html`<section class="choix-boite"><h2>Ou ne rien prendre</h2><div class="jeton-role"><${Role} r="clandestin" /><p><strong>${ROLES.clandestin.nom}</strong>${ROLES.clandestin.but}</p>
      <${Confirmer} question="Sûr ?" onOui=${() => prendre({ quoi: 'rien' })}>Rien<//></div></section>`}`;
}

/** Rappel de ce qu'on a vu et pris. */
export function Memo({ v }) {
  const s = v.secret;
  if (s.role === 'chauffeur') {
    return html`<div class="memo"><${Role} r="chauffeur" /><h2>Tu es le chauffeur</h2>
      <p>Tu as fait passer la boîte avec ${decrire(s.depart)}${s.cache ? `, et caché ${tickets(s.cache)} dans ta poche` : ''}.</p>
      ${s.retour && html`<p>Elle est revenue avec ${decrire(s.retour)}.</p><p><strong>${s.voles ? `Il te manque ${tickets(s.voles)}.` : 'Il ne manque aucun ticket !'}</strong></p>`}</div>`;
  }
  return html`<div class="memo"><${Role} r=${s.role} /><h2>${ROLES[s.role].nom}${s.pris ? `, ${tickets(s.pris)}` : ''}</h2>
    <p>${ROLES[s.role].but}</p>
    <p>En ouvrant la boîte, tu as vu ${decrire(s.recu)}.</p>
    ${s.ecarte && html`<p>Tu as écarté un jeton « ${ROLES[s.ecarte].nom} ».</p>`}</div>`;
}

const Sieges = ({ v }) => html`<ol class="sieges">
  <li class="fait"><strong>${nomDe(v, v.chauffeur)}</strong><span>chauffeur</span></li>
  ${v.ordre.map((p, i) => html`<li key=${p} class=${i < v.rang ? 'fait' : p === v.tient ? 'tient' : ''}><strong>${nomDe(v, p)}</strong><span>${p === v.tient ? 'a la boîte en main' : i < v.rang ? 'a déjà eu la boîte' : ''}</span></li>`)}
</ol>`;

export function Enquete({ v, accuser, children }) {
  const dernier = v.accuses.at(-1);
  const texte = (x) => (x.parti ? `est descendu du bus${x.pris ? ` et a rendu ${tickets(x.pris)}` : ''}`
    : x.role === 'fraudeur' ? `avait volé ${tickets(x.pris)}` : `était ${ROLES[x.role].nom.toLowerCase()}`);
  return html`
    <div class="tableau-bord"><p><strong>${v.retrouves}</strong> ${v.retrouves > 1 ? 'tickets retrouvés' : 'ticket retrouvé'}</p><p><strong>${v.jokers}</strong> ${v.jokers > 1 ? 'jokers' : 'joker'}</p></div>
    ${dernier && html`<p class=${'annonce ' + (dernier.role === 'fraudeur' ? 'bon' : 'rate')}>${nomDe(v, dernier.joueur)} ${texte(dernier)}.${dernier.joker ? ' Le chauffeur perd un joker.' : ''}</p>`}
    ${children}
    <ol class="passagers" aria-label="Passagers, dans l’ordre de la boîte">${v.ordre.map((p) => {
      const x = v.accuses.find((y) => y.joueur === p);
      return html`<li key=${p} class=${x?.sorti ? 'sorti' : ''}><strong>${nomDe(v, p)}</strong>
        ${x ? html`<span><${Role} r=${x.role} />${x.role === 'fraudeur' ? tickets(x.pris) : ROLES[x.role].nom}</span>`
          : accuser && html`<${Confirmer} classe="stop petit" question="Sûr de toi ?" onOui=${() => accuser(p)}>Vide tes poches !<//>`}</li>`;
    })}</ol>
    ${v.jokers === 0 && html`<p class="note">Plus de joker : à la prochaine erreur, le chauffeur a perdu.</p>`}`;
}

export const Questions = () => html`<details><summary>Idées de questions</summary><ul class="questions">
  <li>Il y avait combien de tickets quand tu as reçu la boîte ?</li><li>Quels jetons restait-il ?</li><li>Qui te paraît louche avant toi ?</li>
  <li>Si tu es honnête, pourquoi avoir choisi ce jeton ?</li><li>Au premier : est-ce que tu as écarté un jeton ?</li></ul></details>`;

export function Final({ v, children }) {
  const { type, gagnants } = v.issue, b = v.bilan, noms = liste(gagnants.map((p) => nomDe(v, p))), c = nomDe(v, v.chauffeur);
  const raison = {
    retrouve: b.voles ? `${c} a retrouvé les ${tickets(b.voles)}.` : 'Personne n’avait volé de ticket.',
    controleur: `${c} a accusé un contrôleur.`,
    erreur: `${c} a accusé un innocent, sans joker pour s’excuser.`,
    temps: `Temps écoulé, ${c} n’a pas tout retrouvé.`,
    abandon: 'Le chauffeur a quitté la partie.',
  }[type];
  return html`<section class=${'resultat ' + (type === 'retrouve' ? 'bon' : type === 'abandon' ? 'nul' : 'faux')}>
    <h2>${gagnants.length ? `${noms} ${gagnants.length > 1 ? 'gagnent' : 'gagne'} !` : 'Partie arrêtée'}</h2>
    <p>${raison}</p>
    ${children}
    <table class="historique"><thead><tr><th>Joueur</th><th>Tickets vus</th><th>A pris</th></tr></thead><tbody>
      <tr><td>${c}</td><td>${TICKETS}</td><td><span class="pris"><${Role} r="chauffeur" />${b.cache ? `${b.cache} cachés` : 'rien caché'}</span></td></tr>
      ${b.secrets.map((s) => html`<tr key=${s.joueur} class=${gagnants.includes(s.joueur) ? 'gagnant' : ''}><td>${nomDe(v, s.joueur)}</td><td>${s.recu.tickets}</td>
        <td><span class="pris"><${Role} r=${s.role} />${s.role === 'fraudeur' ? tickets(s.pris) : ROLES[s.role].nom}</span></td></tr>`)}
    </tbody></table>
    ${b.ecarte && html`<p class="note">Le premier avait écarté un jeton « ${ROLES[b.ecarte].nom} ».</p>`}
  </section>`;
}

export function EnTete({ v, decalage }) {
  useHaut(v.phase + v.rang);
  return html`<${Bandeau} texte=${TITRES[v.phase]} fin=${v.fin} decalage=${decalage} />`;
}

export function BoiteSalon({ v, jeu, decalage, boutonsFin }) {
  const c = nomDe(v, v.chauffeur), chauffeur = v.role === 'chauffeur';
  const memo = v.secret && html`<details class="mon-secret"><summary>Revoir mon secret</summary><${Memo} v=${v} /></details>`;
  const sorti = v.accuses.some((x) => x.joueur === v.moi && x.sorti);
  const corps = {
    cachette: () => (chauffeur ? html`<p class="attente">Tu es le chauffeur.</p><${Cachette} v=${v} agir=${jeu} />`
      : html`<p class="attente">${c} est au volant et prépare sa boîte à gants.</p><${Sieges} v=${v} />`),
    passage: () => (v.boite ? html`<${Ouvrir} key=${v.rang} v=${v} agir=${jeu} />`
      : html`<p class="attente">${nomDe(v, v.tient)} a la boîte en main.</p><${Sieges} v=${v} />${memo}`),
    retour: () => (chauffeur ? html`<${Memo} v=${v} /><footer class="barre-bas"><button class="principal large" onClick=${() => jeu('enquete')}>Commencer l’enquête</button></footer>`
      : html`<p class="attente">${c} compte ses tickets.</p><p class="note">Prépare ton histoire. Tu as le droit de mentir.</p>${memo}`),
    enquete: () => html`<${Enquete} v=${v} accuser=${chauffeur && ((qui) => jeu('accuser', { qui }))}>
      <section class="pousse discussion interrogatoire"><h2>Interrogatoire</h2>
        <${Fil} vide="Parlez à voix haute, ou écrivez ici.">${v.fil.map((m) => html`<p key=${m.id} class=${'bulle' + (m.par === v.chauffeur ? ' meneur' : m.par === v.moi ? ' moi' : '')}><b>${nomDe(v, m.par)}</b>${m.texte}</p>`)}<//></section><//>
      ${memo}${chauffeur && html`<${Questions} />`}
      ${v.role !== 'spectateur' && !sorti && html`<footer class="barre-bas"><${Saisie} label="Ton message" max=${200} bouton="Dire" onEnvoi=${(texte) => { jeu('dire', { texte }); }} /></footer>`}`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase];
  return html`<${EnTete} v=${v} decalage=${decalage} /><div class="corps aere">
    ${v.role === 'spectateur' && v.phase !== 'fin' && html`<p class="note">Tu regardes cette partie. Tu joueras la prochaine.</p>`}${corps()}</div>`;
}
