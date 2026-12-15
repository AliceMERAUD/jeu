// Le pari du trajet : un panneau qu'on ouvre par-dessus n'importe quel jeu.
import { html, Confirmer, liste, pluriel, useEffect, useState } from '../ui.js';
import { MISE_MAX, MODELES, classementTrajet, coteSi, foule } from '../jeux/trajet.js';

const heure = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');
const fois = (c) => `×${c.toFixed(2).replace('.', ',')}`;
const ACTIFS = ['ouvert', 'ferme', 'propose'];
const nom = (t, id) => t.joueurs[id]?.nom ?? 'Quelqu’un';
export const dureeLisible = (m) => `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}`;
const dire = (t, p, v) => (Array.isArray(v) ? liste(v.map((x) => dire(t, p, x))) : p.type === 'joueur' ? nom(t, v) : p.type === 'heure' ? heure(v) : p.type === 'ouinon' ? ['Oui', 'Non'][v] : p.type === 'choix' ? p.options[v] : String(v));
/** Nombre de paris ouverts où je n'ai pas encore misé, ou à confirmer. */
export const aFaire = (t, moi) => (t && !t.fini ? t.paris.filter((p) => (p.statut === 'ouvert' && !p.mises.some((m) => m.pid === moi)) || (p.statut === 'propose' && p.propose.par !== moi)).length : 0);

/** Choisir une réponse, selon le type de pari. */
function Valeur({ t, p, v, choisir, joueurs, sauf }) {
  if (p.type === 'nombre') return html`<input inputmode="numeric" aria-label="Ta réponse" placeholder="Un nombre" value=${v ?? ''} onInput=${(e) => { const x = e.target.value = e.target.value.replace(/\D/g, '').slice(0, 5); choisir(x === '' ? null : Number(x)); }} />`;
  if (p.type === 'heure') return html`<input type="time" step="300" aria-label="Heure" onInput=${(e) => { const [h, m] = e.target.value.split(':').map(Number); if (Number.isNaN(m)) return choisir(null); const d = new Date(); d.setHours(h, m, 0, 0); return choisir(d.getTime() + (d.getTime() < Date.now() - 300_000 ? 86_400_000 : 0)); }} />`;
  const choix = p.type === 'joueur' ? joueurs.filter((j) => j.id !== sauf).map((j) => [j.id, j.nom]) : (p.type === 'ouinon' ? ['Oui', 'Non'] : p.options).map((o, i) => [i, o]);
  return html`<div class="puces">${choix.map(([id, n]) => html`<button key=${id} type="button" aria-pressed=${v === id} onClick=${() => choisir(id)}>${n}</button>`)}</div>`;
}

function Pari({ t, p, moi, agir, joueurs, hote, local, maintenant }) {
  const [v, choisir] = useState(null), [mise, miser] = useState(10), [mode, ouvrir] = useState(null), solde = t.joueurs[moi]?.solde ?? 100;
  const ma = p.mises.find((m) => m.pid === moi), f = foule(p), prochain = p.id === 'prochain', auto = prochain || p.id === 'arrivee';
  const cote = v !== null && coteSi(t, p, v, joueurs.length, maintenant), gain = (c, m, plus = 0) => Math.round(m * c * Math.min(2, f + plus));
  const groupes = [...p.mises.reduce((g, m) => g.set(m.val, [...(g.get(m.val) ?? []), m]), new Map())];
  return html`<article class="pari"><h3>${p.texte}</h3>
    <p class="note">${p.mises.length ? `${pluriel(p.mises.length, 'parieur')}, gains ${fois(f)}` : 'Personne n’a encore misé'}${p.mises.length < p.min ? `. Il en faut ${p.min} pour que ça rapporte` : ''}.</p>
    ${groupes.length > 0 && html`<ul class="mises">${groupes.map(([val, ms]) => html`<li><strong>${dire(t, p, val)}</strong><span>${ms.map((m) => `${nom(t, m.pid)} ${fois(m.cote)}`).join(', ')}</span></li>`)}</ul>`}
    ${ma && html`<p class="ma-mise">Ta mise : ${ma.mise} jetons. Si tu gagnes : ${gain(ma.cote, ma.mise)}.</p>`}
    ${p.statut === 'ouvert' && !ma && !mode && html`<${Valeur} t=${t} p=${p} v=${v} choisir=${choisir} joueurs=${joueurs} sauf=${prochain ? null : moi} />
      ${v !== null && html`<div class="puces">${[5, 10, 20, MISE_MAX].map((m) => html`<button key=${m} type="button" disabled=${m > solde} aria-pressed=${mise === m} onClick=${() => miser(m)}>${m} jetons</button>`)}</div>
        <button class="principal large" disabled=${mise > solde} onClick=${() => { if (agir('miser', { pari: p.id, val: v, mise }) !== false) choisir(null); }}>Parier ${mise}, cote ${fois(cote)} : ${gain(cote, mise, p.mises.length ? 0.1 : 0)} si tu gagnes</button>`}`}
    ${p.statut === 'ferme' && html`<p class="note">Mises fermées. ${prochain ? 'Résultat à la fin de la partie.' : auto ? 'Résultat à l’arrivée.' : 'On attend le résultat.'}</p>`}
    ${p.statut === 'propose' && html`<p class="annonce">${nom(t, p.propose.par)} annonce : ${dire(t, p, p.propose.val)}</p>${p.propose.par === moi ? html`<p class="note">Quelqu’un d’autre doit confirmer.</p>` : html`<div class="duo"><button class="principal" onClick=${() => agir('confirmer', { pari: p.id })}>C’est vrai</button><button class="simple" onClick=${() => agir('refuser', { pari: p.id })}>Non</button></div>`}`}
    ${!auto && p.statut !== 'propose' && (mode ? html`<p class="sous-titre">Quel est le résultat ?</p><${Valeur} t=${t} p=${p} v=${v} choisir=${choisir} joueurs=${joueurs} /><div class="duo"><button class="simple" onClick=${() => { ouvrir(null); choisir(null); }}>Annuler</button><button class="principal" disabled=${v === null} onClick=${() => { agir('proposer', { pari: p.id, val: v }); ouvrir(null); choisir(null); }}>Annoncer</button></div>`
      : html`<div class="liens"><button class="lien" onClick=${() => { ouvrir('resultat'); choisir(null); }}>Donner le résultat</button>${(local || hote || p.par === moi) && html`${p.statut === 'ouvert' && html`<button class="lien" onClick=${() => agir('fermer', { pari: p.id })}>Fermer les mises</button>`}<${Confirmer} classe="lien" question="Rendre les mises ?" onOui=${() => agir('supprimer', { pari: p.id })}>Annuler le pari<//>`}</div>`)}
  </article>`;
}

function Nouveau({ t, agir }) {
  const [texte, ecrire] = useState(''), [genre, choisir] = useState('ouinon'), [options, lister] = useState('');
  const libres = MODELES.filter((m) => !t.paris.some((p) => p.modele === m.id && ACTIFS.includes(p.statut)));
  return html`<details class="nouveau"><summary>Ajouter un pari</summary>
    <p class="sous-titre">Tout prêts</p><div class="modeles">${libres.map((m) => html`<button key=${m.id} class="simple" onClick=${() => agir('creer', { modele: m.id })}>${m.texte}</button>`)}</div>
    <form onSubmit=${(e) => { e.preventDefault(); if (agir('creer', { genre, texte, options: options.split(/[,\n]/) }) !== false) { ecrire(''); lister(''); } }}><label for="pari">Ou inventez le vôtre</label><input id="pari" maxlength="120" placeholder="Qui va renverser sa boisson ?" value=${texte} onInput=${(e) => ecrire(e.target.value)} />
      <div class="puces">${[['ouinon', 'Oui ou non'], ['joueur', 'Quelqu’un du groupe'], ['nombre', 'Un nombre'], ['choix', 'Liste de réponses']].map(([id, n]) => html`<button key=${id} type="button" aria-pressed=${genre === id} onClick=${() => choisir(id)}>${n}</button>`)}</div>
      ${genre === 'choix' && html`<input aria-label="Réponses possibles" placeholder="Réponses, séparées par des virgules" value=${options} onInput=${(e) => lister(e.target.value)} />`}
      <button class="principal large" disabled=${texte.trim().length < 5}>Ouvrir ce pari</button><p class="note">Un pari inventé ne rapporte que si au moins 3 personnes misent dessus.</p></form></details>`;
}

const Classement = ({ t }) => html`<ol class="classement">${classementTrajet(t).map((j, i, l) => html`<li key=${j.id} class=${l[0].solde === j.solde ? 'premier' : ''}><span>${l.filter((x) => x.solde > j.solde).length + 1}</span><strong>${j.nom}</strong><b>${j.solde} jetons</b></li>`)}</ol>`;

/** Le panneau complet. agir(type, args) ; en local, qui choisit la personne qui parie. */
export function PanneauTrajet({ t, moi, agir, joueurs, hote, local, qui, decalage = 0, fermer }) {
  const [, maj] = useState(0);
  useEffect(() => { const i = setInterval(() => maj((n) => n + 1), 20_000); return () => clearInterval(i); }, []);
  const maintenant = Date.now() + decalage, part = Math.min(1, Math.max(0, (maintenant - t.depart) / (t.arriveePrevue - t.depart))), reste = Math.max(0, Math.round((t.arriveePrevue - maintenant) / 60_000));
  const actifs = t.paris.filter((p) => ACTIFS.includes(p.statut)), finis = t.paris.filter((p) => !ACTIFS.includes(p.statut)).reverse();
  return html`<div class="par-dessus paris" role="dialog" aria-label="Le pari du trajet">
    <div class="fiche"><h2>Le pari du trajet</h2><button class="croix" aria-label="Fermer" onClick=${fermer}>×</button></div>
    ${t.fini ? html`<section class="resultat bon"><h2>${liste(classementTrajet(t).filter((j, i, l) => j.solde === l[0].solde).map((j) => j.nom))} gagne le trajet !</h2></section><${Classement} t=${t} />` : html`
      <div class="ligne-trajet"><div><i style=${{ left: `${part * 100}%` }}></i></div><p><span>${heure(t.depart)}</span><strong>${t.arrivee ? 'Arrivés !' : `encore ${reste >= 60 ? dureeLisible(reste) : `${reste} min`}`}</strong><span>${heure(t.arriveePrevue)}</span></p></div>
      ${local ? html`<section><h2>Qui parie ?</h2><div class="choix-joueur">${joueurs.map((j) => html`<button key=${j.id} class="simple" aria-pressed=${moi === j.id} onClick=${() => qui(j.id)}>${j.nom}, ${t.joueurs[j.id]?.solde ?? 100}</button>`)}</div></section>` : html`<p class="solde"><strong>${t.joueurs[moi]?.solde ?? 100}</strong> jetons</p>`}
      <p class="note">Le premier à donner une réponse a la meilleure cote. Plus on mise tard, moins ça rapporte. Plus il y a de parieurs, plus ça rapporte.</p>
      ${actifs.map((p) => html`<${Pari} key=${p.id + moi} t=${t} p=${p} moi=${moi} agir=${agir} joueurs=${joueurs} hote=${hote} local=${local} maintenant=${maintenant} />`)}
      ${!t.arrivee && html`<${Nouveau} t=${t} agir=${agir} />`}
      <section><h2>Classement</h2><${Classement} t=${t} /></section>
      ${(hote || local) && html`<section class="actions-trajet">${t.arrivee ? html`<p class="note">Réglez les derniers paris, puis terminez. Les paris sans résultat sont remboursés.</p><${Confirmer} classe="principal large" question="Terminer pour de bon ?" onOui=${() => agir('terminer')}>Terminer et voir le gagnant<//>`
        : html`<${Confirmer} classe="simple large" question="Vraiment arrivés ?" onOui=${() => agir('arriver')}>On est arrivés !<//><div class="liens"><button class="lien" onClick=${() => agir('duree', { minutes: Math.round((t.arriveePrevue - t.depart) / 60_000) + 30 })}>Arrivée + 30 min</button><button class="lien" onClick=${() => agir('duree', { minutes: Math.round((t.arriveePrevue - t.depart) / 60_000) - 30 })}>Arrivée − 30 min</button></div>`}</section>`}`}
    ${finis.length > 0 && html`<details><summary>Paris terminés</summary><ul class="souvenirs">${finis.slice(0, 30).map((p) => html`<li>${p.texte} <strong>${p.statut === 'rembourse' ? p.note : dire(t, p, p.resultat)}</strong>${p.statut === 'fini' && html`<br />${p.mises.filter((m) => m.gain).map((m) => `${nom(t, m.pid)} +${m.gain}`).join(', ') || 'Personne n’a gagné'}`}</li>`)}</ul></details>`}
    <button class="simple large" onClick=${fermer}>Retourner jouer</button></div>`;
}

/** Bouton d'accès, ou lancement si rien n'est en cours. */
export function AccesTrajet({ t, moi, ouvrir, demarrer, peut, compact }) {
  const [m, regler] = useState(120), n = aFaire(t, moi);
  if (t && !(t.fini && !compact)) return html`<button class="acces-trajet" onClick=${ouvrir}><strong>Le pari du trajet</strong><span>${t.fini ? 'Résultat' : n ? `${n} à voir` : 'En cours'}</span></button>`;
  if (compact) return null;
  return html`<details class="lancer-trajet"><summary>Le pari du trajet</summary><p>À lancer au départ. Vous pariez sur l’heure d’arrivée, sur qui va s’endormir, sur le gagnant du prochain jeu… pendant que vous jouez à tout le reste.</p>
    ${peut ? html`<label class="curseur"><span>Durée prévue du trajet</span><output>${dureeLisible(m)}</output><input type="range" min="30" max="1080" step="30" value=${m} onInput=${(e) => regler(Number(e.target.value))} /></label><button class="principal large" onClick=${() => demarrer(m)}>${t?.fini ? 'Nouveau trajet' : 'Lancer les paris'}</button>` : html`<p class="note">${moi ? 'L’hôte peut le lancer.' : 'Ajoutez d’abord au moins deux joueurs.'}</p>`}
    ${t?.fini && html`<button class="simple large" onClick=${ouvrir}>Revoir le dernier résultat</button>`}</details>`;
}
