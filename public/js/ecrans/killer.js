// Le killer du bus : un panneau qu'on ouvre par-dessus n'importe quel jeu, comme les paris.
import { html, Confirmer, Relais, liste, pluriel, useEffect, useState } from '../ui.js';
import { MIN, REGLES, reglagesKiller } from '../jeux/killer.js';
import { Demo } from '../images.js';
import { Idees, Perso } from './reglages.js';

const heure = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');
const nom = (k, id) => k.joueurs.find((j) => j.id === id)?.nom ?? 'Quelqu’un';
const CACHE = 12_000; // la mission se cache toute seule

const Regle = () => html`<details class="regles"><summary>Comment on joue</summary><${Demo} id="killer" /><ol>${REGLES.map((r) => html`<li>${r}</li>`)}</ol></details>`;

/** La mission, et ce qu'on peut en faire. */
function Contrat({ k, agir, local }) {
  const c = k.contrat;
  return html`<div class="contrat"><p>Ta cible</p><strong>${nom(k, c.cible)}</strong><p class="mission">${c.mission}</p></div>
    ${c.attend ? html`<p class="note">On attend la réponse de ${nom(k, c.cible)}. Sans réponse au bout de 5 minutes, c’est validé.</p><button class="simple large" onClick=${() => agir('annuler')}>Finalement, non</button>`
      : html`<${Confirmer} classe="principal large" question=${local ? `${nom(k, c.cible)} est d’accord ?` : 'Vraiment réussi ?'} onOui=${() => agir('reussir')}>C’est fait !<//>
        ${c.jokers > 0 && html`<${Confirmer} classe="lien" question="Prendre une autre mission ?" onOui=${() => agir('changer')}>Changer de mission (encore ${c.jokers} fois)<//>`}`}`;
}

/** Cachée tant qu'on ne l'a pas demandée, puis recachée : ton voisin de siège est peut-être ta cible. */
function MaMission({ k, agir }) {
  const [vue, voir] = useState(false), cle = k.contrat.cible + k.contrat.mission;
  useEffect(() => { voir(false); }, [cle]);
  useEffect(() => { if (!vue) return undefined; const t = setTimeout(() => voir(false), CACHE); return () => clearTimeout(t); }, [vue]);
  return html`<section class="ma-mission">${k.contrat.refuse && html`<p class="annonce">${nom(k, k.contrat.cible)} dit que ce n’est pas vrai. Tu as une nouvelle mission.</p>`}
    ${vue ? html`<${Contrat} k=${k} agir=${agir} /><button class="simple large" onClick=${() => voir(false)}>Cacher</button>` : html`<button class="mission-cachee" onClick=${() => voir(true)}><strong>Voir ma mission</strong><span>${k.contrat.attend ? `On attend la réponse de ta cible.` : 'Cache ton écran. Elle se referme toute seule.'}</span></button>`}</section>`;
}

const Passagers = ({ k }) => html`<section><h2>${k.mode === 'survivant' ? `Encore ${k.vivants.length} en jeu` : `${k.vivants.length} en jeu`}</h2><ul class="vivants">${k.joueurs.map((j) => html`<li key=${j.id} class=${k.vivants.includes(j.id) ? '' : 'dehors'}>${j.nom}</li>`)}</ul></section>`;
const Journal = ({ k }) => k.journal.length > 0 && html`<section><h2>Ce qui s’est passé</h2><ul class="souvenirs">${[...k.journal].reverse().slice(0, 12).map((x) => html`<li key=${x.quand + x.qui}>${heure(x.quand)} <strong>${nom(k, x.qui)}</strong> ${k.mode === 'survivant' ? 'est hors jeu. À cause de qui ? Mystère.' : 's’est fait avoir. Par qui ? Mystère.'}</li>`)}</ul></section>`;

function Bilan({ k }) {
  const g = k.gagnants.map((p) => nom(k, p)), classes = [...k.joueurs].sort((a, b) => (k.coups[b.id] ?? 0) - (k.coups[a.id] ?? 0));
  return html`<section class="resultat bon"><h2>${g.length ? `${liste(g)} ${g.length > 1 ? 'gagnent' : 'gagne'} le killer !` : 'Personne n’a craqué !'}</h2></section>
    <ol class="classement">${classes.map((j) => html`<li key=${j.id} class=${k.gagnants.includes(j.id) ? 'premier' : ''}><strong>${j.nom}</strong><b>${pluriel(k.coups[j.id] ?? 0, 'mission')} ${(k.coups[j.id] ?? 0) > 1 ? 'réussies' : 'réussie'}</b></li>`)}</ol>
    ${k.journal.length > 0 && html`<section><h2>Toute l’histoire</h2><ul class="souvenirs">${k.journal.map((x) => html`<li key=${x.quand + x.qui}>${heure(x.quand)} <strong>${nom(k, x.par)}</strong> a eu <strong>${nom(k, x.qui)}</strong><br />${x.mission}</li>`)}</ul></section>`}`;
}

/** Un seul téléphone : chacun vient voir sa mission en secret. */
function Guichet({ k, vueDe, agirPour }) {
  const [qui, choisir] = useState(null), v = qui && vueDe(qui);
  if (!qui || !v.contrat) return html`<section><h2>Qui veut voir sa mission ?</h2><div class="choix-joueur">${k.vivants.map((p) => html`<button key=${p} class="simple" onClick=${() => choisir(p)}>${nom(k, p)}</button>`)}</div></section>`;
  const agir = (type, a) => { if (agirPour(qui, type, a) !== false && type === 'reussir') choisir(null); };
  return html`<div class="par-dessus" role="dialog" aria-label="Mission secrète"><${Relais} cle=${qui} a=${nom(k, qui)} detail="Les autres ne regardent pas."><section class="ma-mission"><${Contrat} k=${v} agir=${agir} local /></section><button class="simple large" onClick=${() => choisir(null)}>Cacher</button><//>
    <button class="lien" onClick=${() => choisir(null)}>Revenir</button></div>`;
}

/** k : la vue de ce joueur. En local, vueDe(id) et agirPour(id, type, a) remplacent agir. */
export function PanneauKiller({ k, moi, hote, agir, fermer, vueDe, agirPour, joueurs }) {
  const local = !!vueDe, nouveaux = local ? joueurs.filter((j) => !k.joueurs.some((x) => x.id === j.id)) : [];
  return html`<div class="par-dessus killer" role="dialog" aria-label="Le killer du bus">
    <div class="fiche"><h2>Le killer du bus</h2><button class="croix" aria-label="Fermer" onClick=${fermer}>×</button></div>
    ${k.fini ? html`<${Bilan} k=${k} />` : html`
      ${k.accusation && html`<section class="accusation" role="alert"><h2>${nom(k, k.accusation.par)} dit t’avoir eu !</h2><p>Sa mission : « ${k.accusation.mission} »</p><div class="duo"><button class="principal" onClick=${() => agir('repondre', { par: k.accusation.par, vrai: true })}>Oui, bien joué</button><button class="simple" onClick=${() => agir('repondre', { par: k.accusation.par, vrai: false })}>Non, pas vrai</button></div></section>`}
      ${local ? html`<${Guichet} k=${k} vueDe=${vueDe} agirPour=${agirPour} />${nouveaux.map((j) => html`<button key=${j.id} class="simple large" onClick=${() => agirPour(j.id, 'entrer')}>Faire entrer ${j.nom}</button>`)}`
        : k.contrat ? html`<${MaMission} k=${k} agir=${agir} />${k.coups && html`<p class="note">Tes missions réussies : ${k.coups[moi]}.</p>`}`
        : k.connu ? html`<p class="annonce">${k.journal.some((x) => x.qui === moi) ? 'Tu t’es fait avoir, tu es hors jeu.' : 'Tu as quitté ce killer.'} Continue de jouer aux autres jeux, et observe qui a l’air louche.</p>`
        : html`<p>La partie a déjà commencé, mais tu peux y entrer.</p><button class="principal large" onClick=${() => agir('entrer')}>Entrer dans le killer</button>`}
      <${Passagers} k=${k} /><${Journal} k=${k} /><${Regle} />
      <div class="liens">${!local && k.dedans && html`<${Confirmer} classe="lien" question="Quitter pour de bon ?" onOui=${() => agir('sortir')}>Quitter le killer<//>`}
        ${(hote || local) && html`<${Confirmer} classe="lien" question="Finir pour tout le monde ?" onOui=${() => (local ? agirPour(k.vivants[0], 'terminer') : agir('terminer'))}>On arrive : terminer<//>`}</div>`}
    <button class="simple large" onClick=${fermer}>Retourner jouer</button></div>`;
}

/** Bouton d'accès, ou réglages et lancement si rien n'est en cours. */
export function AccesKiller({ k, ouvrir, demarrer, peut, nb, compact }) {
  const [r, regler] = useState(() => reglagesKiller()), changer = (c) => regler((avant) => reglagesKiller({ ...avant, ...c }));
  if (k && !(k.fini && !compact)) return html`<button class=${'acces-trajet' + (k.accusation ? ' urgent' : '')} onClick=${ouvrir}><strong>Le killer du bus</strong><span>${k.fini ? 'Résultat' : k.accusation ? 'Réponds !' : k.contrat?.refuse ? 'Nouvelle mission' : !k.connu ? 'Entrer' : k.dedans ? 'En cours' : 'Hors jeu'}</span></button>`;
  if (compact) return null;
  return html`<details class="lancer-trajet"><summary>Le killer du bus</summary><p>Chacun a une cible et une mission secrète, par exemple « Fais bâiller Léa ». Ça dure tout le trajet, pendant que vous jouez à tout le reste.</p><${Regle} />
    ${peut ? html`<div class="reglages"><div class="segments" role="radiogroup" aria-label="Fin de partie">${[['survivant', 'Dernier survivant'], ['revanche', 'Revanche']].map(([id, n]) => html`<button key=${id} type="button" role="radio" aria-checked=${r.mode === id} onClick=${() => changer({ mode: id })}>${n}</button>`)}</div>
        <p class="note">${r.mode === 'survivant' ? 'Si tu te fais avoir, tu es hors jeu. Le dernier en jeu gagne.' : 'Personne n’est éliminé. Le plus de missions réussies à l’arrivée gagne. Bien pour un long trajet.'}</p>
        <${Idees} jeu="killer" r=${r} changer=${changer} />
        <${Perso} id="perso-killer" titre="Vos missions" exemple="Fais dire « Pikachu » à X" v=${r.perso} onChange=${changer} /><p class="note">Écris X à la place du prénom de la cible.</p>
        <button class="principal large" disabled=${nb < MIN} onClick=${() => demarrer(r)}>${nb < MIN ? `Il faut être au moins ${MIN}` : k?.fini ? 'Nouveau killer' : 'Distribuer les missions'}</button></div>` : html`<p class="note">L’hôte peut le lancer.</p>`}
    ${k?.fini && html`<button class="simple large" onClick=${ouvrir}>Revoir le dernier résultat</button>`}</details>`;
}
