import { html, duree, pluriel, useEffect, useState } from '../ui.js';
import { CATEGORIES, TOUS_LES_MOTS } from '../jeux/mots.js';
import { IDEES, ideesChoisies, texteIdee } from '../jeux/contenus.js';
import { MINIS } from '../jeux/minis.js';
import { maxImposteurs } from '../jeux/imposteur.js';
import { SCENARIOS } from '../jeux/enigmes.js';

const Curseur = ({ nom, v, min, max, pas = 1, dire = String, onChange }) => html`<label class="curseur">
  <span>${nom}</span><output>${dire(v)}</output>
  <input type="range" min=${min} max=${max} step=${pas} value=${v} onInput=${(e) => onChange(Number(e.target.value))} />
</label>`;

const Case = ({ nom, aide, v, onChange }) => html`<label class="case">
  <input type="checkbox" checked=${v} onChange=${(e) => onChange(e.target.checked)} />
  <span><strong>${nom}</strong><small>${aide}</small></span>
</label>`;

const Puces = ({ choix, actifs, onChange }) => html`<div class="puces">${choix.map(([id, nom]) => html`<button key=${id} type="button" aria-pressed=${actifs.includes(id)}
  onClick=${() => onChange(actifs.includes(id) ? actifs.filter((x) => x !== id) : [...actifs, id])}>${nom}</button>`)}</div>`;

/** Ajouts des joueurs, un par ligne. */
export const Perso = ({ titre, exemple, v, onChange, id = 'perso' }) => html`<div class="perso"><label for=${id}>${titre}</label>
  <textarea id=${id} rows="4" placeholder=${exemple} value=${v.join('\n')} onChange=${(e) => onChange({ perso: e.target.value.split('\n') })}></textarea>
  <p class="note">Une par ligne. ${v.length ? `${v.length} dans la liste.` : ''}</p></div>`;

/** Les idées d'un jeu : on coche des paquets, et on peut ouvrir un paquet pour décocher une idée précise. */
export function Idees({ jeu, r, changer, sauf = [] }) {
  const [ouvert, ouvrir] = useState(null), paquets = IDEES[jeu].filter((p) => !sauf.includes(p.id)), tous = paquets.map((p) => p.id);
  const actifs = r.paquets.length ? tous.filter((id) => r.paquets.includes(id)) : tous, non = new Set(r.sans);
  const basculer = (id) => {
    const suite = actifs.includes(id) ? actifs.filter((x) => x !== id) : [...actifs, id];
    if (suite.length) changer({ paquets: jeu !== 'bingo' && suite.length === tous.length ? [] : suite });
  };
  const idee = (k) => changer({ sans: non.has(k) ? r.sans.filter((x) => x !== k) : [...r.sans, k] });
  return html`<details class="idees"><summary>Choisir les idées : ${ideesChoisies(jeu, { paquets: actifs, sans: r.sans }).length} cochées</summary>
    <ul>${paquets.map((p) => { const cles = p.idees.map((_, i) => `${p.id}.${i}`), reste = cles.filter((k) => !non.has(k)).length, actif = actifs.includes(p.id); return html`<li key=${p.id}>
      <div><label class="case"><input type="checkbox" checked=${actif} disabled=${actif && actifs.length === 1} onChange=${() => basculer(p.id)} /><span><strong>${p.nom}</strong><small>${reste === cles.length ? `${cles.length} idées` : `${reste} sur ${cles.length}`}</small></span></label>
        ${actif && html`<button type="button" class="lien" aria-expanded=${ouvert === p.id} onClick=${() => ouvrir(ouvert === p.id ? null : p.id)}>${ouvert === p.id ? 'Fermer' : 'Trier'}</button>`}</div>
      ${actif && ouvert === p.id && html`<p class="note">Touche une idée pour l’enlever ou la remettre.</p><div class="puces tri">${p.idees.map((x, i) => html`<button key=${i} type="button" aria-pressed=${!non.has(cles[i])} onClick=${() => idee(cles[i])}>${texteIdee(x).replace('{X}', '…')}</button>`)}</div>`}
    </li>`; })}</ul></details>`;
}

/** Choisir la musique : recherche sur Deezer, lien, ou liste de titres collée. */
function ChoixPlaylist({ playlist, charger, avis }) {
  const [q, ecrire] = useState(''), [resultats, montrer] = useState(null), [attente, attendre] = useState(false), [erreur, dire] = useState(null), [texte, coller] = useState('');
  useEffect(() => { attendre(false); if (playlist) montrer(null); }, [playlist?.titre, playlist?.nb, avis]);
  const prendre = async (m) => { dire(null); attendre(true); if (await charger(m) === false) attendre(false); };
  const chercher = async (mots) => {
    ecrire(mots);
    if (/deezer|spotify|youtu|^https?:/i.test(mots)) return prendre({ lien: mots });
    dire(null); attendre(true);
    try {
      const r = await fetch('/api/playlists?q=' + encodeURIComponent(mots)), v = await r.json();
      if (!r.ok) dire(v.erreur); else { montrer(v); if (!v.length) dire('Aucune playlist avec ce nom. Essaie avec d’autres mots.'); }
    } catch { dire('Pas de réseau : le blind test en a besoin.'); }
    attendre(false);
  };
  return html`<div class="playlist">
    ${playlist && html`<p class="choisie"><strong>${playlist.titre}</strong><span>${`${playlist.nb} morceaux jouables`}</span></p>`}
    <form class="saisie" onSubmit=${(e) => { e.preventDefault(); if (q.trim()) chercher(q.trim()); }}>
      <input aria-label="Nom ou lien d’une playlist Deezer" placeholder="Nom ou lien Deezer" value=${q} onInput=${(e) => ecrire(e.target.value)} enterkeyhint="search" autocomplete="off" />
      <button class=${playlist ? 'simple' : 'principal'} disabled=${attente}>Chercher</button></form>
    ${!resultats && html`<div class="puces">${['Années 80', 'Années 2000', 'Rap français', 'Variété française', 'Génériques télé', 'Hits du moment'].map((x) => html`<button key=${x} type="button" disabled=${attente} onClick=${() => chercher(x)}>${x}</button>`)}</div>`}
    ${attente && html`<p class="note" role="status">Recherche…</p>`}${erreur && html`<p class="erreur">${erreur}</p>`}
    ${resultats?.length > 0 && html`<ul class="resultats">${resultats.map((p) => html`<li key=${p.id}><button type="button" disabled=${attente} onClick=${() => prendre({ lien: p.id })}><strong>${p.titre}</strong><span>${p.nb} titres${p.par ? `, par ${p.par}` : ''}</span></button></li>`)}</ul>`}
    <details><summary>Ma playlist est sur Spotify ou YouTube</summary>
      <p class="note">Leurs règles ne permettent pas de jouer leurs morceaux ici. Colle la liste des titres, un par ligne : on les retrouve sur Deezer.</p>
      <textarea rows="5" aria-label="Liste de titres" placeholder=${'Stromae - Papaoutai\nAngèle - Balance ton quoi'} value=${texte} onInput=${(e) => coller(e.target.value)}></textarea>
      <button type="button" class="simple large" disabled=${attente || texte.trim().length < 5} onClick=${() => prendre({ liste: texte })}>Utiliser cette liste</button></details>
  </div>`;
}

const sansChrono = (s) => (s ? duree(s) : 'sans chrono');

/** Les réglages propres à chaque jeu. m('cle') renvoie la fonction qui change ce réglage. */
const CHAMPS = {
  phares: () => html`<p class="note">Rien à régler : 4 bus dans un dépôt de 8 cases sur 6.</p>`,
  encheres: (r, m, local, c, { nb } = {}) => (nb >= 7 || (nb === 6 && r.duo && !local)
    ? html`<p class="note">${local ? 'À plus de 6, c’est la version en duo : jouez chacun sur son téléphone.' : nb % 2 ? `En duo, il faut un nombre pair de joueurs : vous êtes ${nb}.` : `En duo : ${nb / 2} équipes de deux, tirées au hasard, 2 tables de ${nb / 2}, une cagnotte de ${nb <= 8 ? 36 : 28} 000 € par équipe.`}</p>
      ${nb === 6 && !local && html`<${Case} nom="Jouer en duo" v=${r.duo} onChange=${m('duo')} aide="3 équipes de deux, une cagnotte par équipe et un échange secret." />`}`
    : html`<p class="note">${nb >= 3 && nb <= 6 ? `À ${nb} : ${{ 3: 18, 4: 18, 5: 14, 6: 14 }[nb]} 000 € chacun, ${{ 3: 8, 4: 7, 5: 6, 6: 5 }[nb]} manches d’enchères puis autant de reventes. Dès 7, le jeu passe en duo.` : 'Il faut de 3 à 12 joueurs.'}</p>
      ${nb === 6 && !local && html`<${Case} nom="Jouer en duo" v=${r.duo} onChange=${m('duo')} aide="3 équipes de deux, une cagnotte par équipe et un échange secret." />`}`),
  dernier: (r, m) => html`<${Case} nom="Partie longue" aide="On rejoue des manches jusqu’à ce que quelqu’un atteigne 66 amendes. Sinon : une manche de 10 tours." v=${r.longue} onChange=${m('longue')} />`,
  reseau: () => html`<p class="note">Rien à régler : 12 manches, avec 2 morceaux de route à choisir parmi 3 lots.</p>`,
  arrets: (r, m, local, c, { nb } = {}) => html`<p class="note">Rien à régler. ${nb >= 2 && nb <= 6 ? `À ${nb}, il y a ${{ 2: 12, 3: 10, 4: 8, 5: 7, 6: 6 }[nb]} niveaux.` : 'Le nombre de niveaux dépend du nombre de joueurs.'}</p>`,
  pieges: (r, m, local) => html`
    <${Curseur} nom="Temps pour choisir les pièges" v=${r.tempsPieges} min=${30} max=${180} pas=${15} dire=${duree} onChange=${m('tempsPieges')} />
    <${Curseur} nom="Temps pour faire deviner" v=${r.tempsDevine} min=${30} max=${300} pas=${15} dire=${duree} onChange=${m('tempsDevine')} />
    <${Curseur} nom="Nombre de mots pièges" v=${r.nbPieges} min=${3} max=${8} onChange=${m('nbPieges')} />
    <${Curseur} nom="Manches par équipe" v=${r.manches} min=${1} max=${10} onChange=${m('manches')} />
    ${!local && html`
      <${Case} nom="Arbitre automatique" v=${r.arbitre} onChange=${m('arbitre')} aide="Un piège écrit sans faute arrête la manche tout seul. Sinon, c’est aux piégeurs de le voir." />
      <${Case} nom="On parle à voix haute" v=${r.oral} onChange=${m('oral')} aide="Vous êtes côte à côte : les piégeurs peuvent signaler un mot entendu, et le meneur dire que c’est trouvé." />`}`,
  unique: (r, m, local) => html`
    <${Curseur} nom="Nombre de cartes" v=${r.cartes} min=${5} max=${13} onChange=${m('cartes')} />
    ${!local && html`
      <${Curseur} nom="Temps pour écrire un indice" v=${r.tempsIndices} min=${0} max=${180} pas=${15} dire=${sansChrono} onChange=${m('tempsIndices')} />
      <${Curseur} nom="Temps pour répondre" v=${r.tempsReponse} min=${0} max=${180} pas=${15} dire=${sansChrono} onChange=${m('tempsReponse')} />`}`,
  bus: (r, m, local) => html`
    <${Curseur} nom="Croix posées par chacun au départ" v=${r.depart} min=${0} max=${2} onChange=${m('depart')} />
    ${!local && html`<${Curseur} nom="Temps par tour" v=${r.tempsTour} min=${0} max=${180} pas=${15} dire=${sansChrono} onChange=${m('tempsTour')} />`}
    <${Case} nom="Mode difficile" v=${r.difficile} onChange=${m('difficile')} aide="Ajoute les indices à l’envers, comme « Il n’est ni en ville ni en forêt ». 60 indices possibles au lieu de 32." />`,
  boite: (r, m) => html`
    <${Curseur} nom="Jokers en plus pour le chauffeur" v=${r.jokers} min=${0} max=${2} onChange=${m('jokers')} />
    <${Curseur} nom="Temps d’enquête" v=${r.tempsEnquete} min=${0} max=${900} pas=${60} dire=${sansChrono} onChange=${m('tempsEnquete')} />`,
  qui: (r, m, local, changer) => html`
    <${Curseur} nom="Nombre de questions" v=${r.questions} min=${5} max=${30} onChange=${m('questions')} />
    ${local ? html`<${Case} nom="Voter en secret" v=${r.secret} onChange=${m('secret')} aide="On se passe le téléphone pour voter, et on marque des points. Sinon, vote au doigt, plus rapide." />`
      : html`<${Curseur} nom="Temps pour voter" v=${r.tempsVote} min=${0} max=${60} pas=${10} dire=${sansChrono} onChange=${m('tempsVote')} />`}
    <${Idees} jeu="qui" r=${r} changer=${changer} />
    <${Perso} titre="Vos questions" exemple=${'Qui a déjà raté ce bus ?\nQui va oublier sa veste ?'} v=${r.perso} onChange=${changer} />
    <${Case} nom="Seulement nos questions" v=${r.seulement} onChange=${m('seulement')} aide="Sinon, vos questions passent en priorité et celles du site complètent." />`,
  billet: (r, m, local, changer) => html`
    <${Curseur} nom="Temps de discussion" v=${r.duree} min=${120} max=${900} pas=${60} dire=${duree} onChange=${m('duree')} />
    <${Curseur} nom="Nombre de manches" v=${r.manches} min=${1} max=${10} onChange=${m('manches')} />
    <${Idees} jeu="billet" r=${r} changer=${changer} />
    <${Perso} titre="Vos destinations" exemple=${'La maison de Léa\nLe lycée'} v=${r.perso} onChange=${changer} />`,
  dix: (r, m, local, changer) => html`
    <${Curseur} nom="Nombre de manches" v=${r.manches} min=${3} max=${10} onChange=${m('manches')} />
    <${Idees} jeu="dix" r=${r} changer=${changer} />
    <${Perso} titre="Vos thèmes" exemple="Que fais-tu si tu croises un ours ?" v=${r.perso} onChange=${changer} />`,
  valise: (r, m, local, changer) => html`
    <${Curseur} nom="Vies par personne" v=${r.vies} min=${1} max=${5} onChange=${m('vies')} />
    <${Case} nom="Valise nerveuse" v=${r.nerveuse} onChange=${m('nerveuse')} aide="Elle explose entre 8 et 25 secondes, au lieu de 18 à 55." />
    <${Idees} jeu="valise" r=${r} changer=${changer} />
    <${Perso} titre="Vos thèmes" exemple="Des phrases de notre prof" v=${r.perso} onChange=${changer} />`,
  bac: (r, m, local, changer) => html`
    <${Curseur} nom=${local ? 'Séries de 5 catégories' : 'Nombre de lettres'} v=${r.manches} min=${1} max=${8} onChange=${m('manches')} />
    ${!local && html`<${Curseur} nom="Catégories par lettre" v=${r.categories} min=${3} max=${10} onChange=${m('categories')} /><${Curseur} nom="Temps par catégorie" v=${r.parCategorie} min=${15} max=${90} pas=${5} dire=${duree} onChange=${m('parCategorie')} />
      <p class="note">Ça fait ${duree(r.categories * r.parCategorie)} par lettre. Celui qui a tout rempli peut crier stop avant.</p>`}
    <${Idees} jeu="bac" r=${r} changer=${changer} />
    <${Perso} titre="Vos catégories" exemple="Une phrase de prof" v=${r.perso} onChange=${changer} />`,
  code: (r, m) => html`
    <p class="titre-champ">L’histoire</p>
    <div class="puces">${[{ id: 'hasard', nom: 'Au hasard' }, ...SCENARIOS].map((s) => html`<button key=${s.id} type="button" aria-pressed=${r.histoire === s.id} onClick=${() => m('histoire')(s.id)}>${s.nom}</button>`)}</div>
    <${Curseur} nom="Temps pour s’en sortir" v=${r.minutes} min=${5} max=${20} dire=${(x) => `${x} min`} onChange=${m('minutes')} />`,
  cinq: (r, m, local) => html`
    <${Curseur} nom="Manches" v=${r.manches} min=${1} max=${5} onChange=${m('manches')} />
    <${Curseur} nom="Essais pour annoncer" v=${r.essais} min=${1} max=${3} onChange=${m('essais')} />
    ${!local && html`<p class="titre-champ">Temps par tour</p><div class="puces" role="radiogroup" aria-label="Temps par tour">${[[30, '30 s'], [45, '45 s'], [60, '1 min'], [90, '1 min 30'], [0, 'Sans limite']].map(([x, nom]) => html`<button key=${x} type="button" role="radio" aria-checked=${r.temps === x} aria-pressed=${r.temps === x} onClick=${() => m('temps')(x)}>${nom}</button>`)}</div><p class="note">${r.temps ? 'Pour piocher et poser sa question. Ensuite, 45 s de plus pour barrer avant de passer.' : 'Chacun passe au suivant quand il a fini.'}</p>`}
    <${Case} nom="Barrer à ma place" v=${r.aide} onChange=${m('aide')} aide="Plus facile : le téléphone barre tout seul les bus que tu vois ailleurs et ceux que tes réponses rendent impossibles." />`,
  ia: (r, m, local) => html`
    <${Curseur} nom="Niveau de départ" v=${r.niveau} min=${1} max=${10} onChange=${m('niveau')} />
    <p class="titre-champ">Temps</p>
    <div class="segments trois" role="radiogroup" aria-label="Temps">${[['tranquille', 'Tranquille'], ['normal', 'Normal'], ['rapide', 'Serré']].map(([id, nom]) => html`<button key=${id} type="button" role="radio" aria-checked=${r.vitesse === id} onClick=${() => m('vitesse')(id)}>${nom}</button>`)}</div>
    ${!local && html`<${Case} nom="Se partager le manuel" v=${r.partage} onChange=${m('partage')} aide="Chaque guide n’a qu’une partie des pages. À partir de 5 joueurs, c’est toujours comme ça." />`}`,
  imposteur: (r, m, local, changer, plus) => html`
    ${maxImposteurs(plus.nb) > 1 ? html`<${Curseur} nom="Imposteurs par mini-jeu" v=${Math.min(r.imposteurs, maxImposteurs(plus.nb))} min=${1} max=${Math.min(5, maxImposteurs(plus.nb))} onChange=${m('imposteurs')} />` : html`<p class="note">À partir de 5 joueurs, vous pourrez mettre plusieurs imposteurs.</p>`}
    <${Curseur} nom="Nombre de mini-jeux" v=${r.manches} min=${3} max=${15} onChange=${m('manches')} />
    <p class="note">L’imposteur est tiré au hasard à chaque fois.</p>
    <details><summary>Mini-jeux : ${r.jeux.length >= 3 ? `${r.jeux.length} choisis` : `tous les ${MINIS.length}`}</summary><${Puces} choix=${MINIS.map((x) => [x.id, x.nom])} actifs=${r.jeux} onChange=${m('jeux')} /><p class="note">Choisissez-en au moins 3, ou aucun pour jouer avec tous.</p></details>`,
  mouton: (r, m, local, c, { nb } = {}) => html`<${Curseur} nom="Tours par équipe" v=${r.tours} min=${1} max=${6} onChange=${m('tours')} />
    <${Case} nom="Expressions à compléter" v=${r.expressions} onChange=${m('expressions')} aide="Des cartes « Avoir le cœur sur la… » et des « 4 à la suite », avec quatre expressions d’affilée." />
    ${!local && html`<${Curseur} nom="Temps pour répondre" v=${r.duree} min=${10} max=${45} pas=${5} dire=${duree} onChange=${m('duree')} />`}
    <p class="note">Les équipes se font avec ses voisins, dans l’ordre de la liste : 1 avec 2, 3 avec 4…${nb % 2 ? ' Vous êtes un nombre impair : la dernière équipe aura trois joueurs.' : ''} ${r.perso.length ? `${r.perso.length} ${r.perso.length > 1 ? 'questions proposées' : 'question proposée'} par le groupe, jouées en premier.` : ''}</p>`,
  meuhte: (r, m, local) => html`<${Curseur} nom="Points pour gagner" v=${r.but} min=${4} max=${15} onChange=${m('but')} />
    ${!local && html`<${Curseur} nom="Temps pour répondre" v=${r.duree} min=${20} max=${90} pas=${5} dire=${duree} onChange=${m('duree')} />`}
    ${r.perso.length > 0 && html`<p class="note">${r.perso.length} ${r.perso.length > 1 ? 'questions proposées' : 'question proposée'} par le groupe, jouées en premier.</p>`}`,
  son: (r, m) => html`<${Curseur} nom="Manches" v=${r.manches} min=${1} max=${5} dire=${(x) => `${x} : ${pluriel(2 * x, 'thème')}`} onChange=${m('manches')} />
    <${Curseur} nom="Temps d’écoute" v=${r.duree} min=${15} max=${30} pas=${5} dire=${duree} onChange=${m('duree')} />
    <${Case} nom="Son sur tous les téléphones" v=${r.tous} onChange=${m('tous')} aide="Pratique avec des écouteurs. Sinon, le son sort seulement du téléphone de l’hôte." />
    ${r.perso.length > 0 && html`<p class="note">${r.perso.length} ${r.perso.length > 1 ? 'thèmes proposés' : 'thème proposé'} par le groupe, joués en premier.</p>`}`,
  paroles: (r, m, local, changer, plus) => html`<p class="titre-champ">Les chansons</p>
    <div class="segments" role="radiogroup" aria-label="Les chansons">${[['deezer', 'Une playlist Deezer'], ['textes', 'Celles du jeu']].map(([id, nom]) => html`<button key=${id} type="button" role="radio" aria-checked=${r.source === id} onClick=${() => m('source')(id)}>${nom}</button>`)}</div>
    ${r.source === 'deezer' ? html`<p class="note">L’extrait se coupe à 20 secondes : écrivez la suite. Puis on écoute la fin et chacun coche les réponses justes.</p>
      <${ChoixPlaylist} playlist=${r.playlist} charger=${plus.playlist} avis=${plus.avis} />
      ${r.playlist && html`<${Curseur} nom="Chansons" v=${Math.min(r.manches, r.playlist.nb)} min=${3} max=${Math.max(3, Math.min(15, r.playlist.nb))} onChange=${m('manches')} />`}`
      : html`<${Curseur} nom="Chansons" v=${r.manches} min=${3} max=${15} onChange=${m('manches')} />
      <p class="note">${r.perso.length ? `${r.perso.length} ${r.perso.length > 1 ? 'passages proposés' : 'passage proposé'} par le groupe, joués en premier. Ensuite, des chansons traditionnelles.` : 'Des chansons traditionnelles. Chacun peut ajouter ses propres passages dans le salon.'}</p>
      <${Case} nom="Avec l’extrait de la chanson" v=${r.son} onChange=${m('son')} aide="30 secondes de la chanson au début de chaque manche, pour la mélodie. Il faut du réseau." />`}
    ${!local && html`<${Curseur} nom="Temps pour écrire" v=${r.duree} min=${20} max=${90} pas=${5} dire=${duree} onChange=${m('duree')} />`}
    ${!local && (r.son || r.source === 'deezer') && html`<${Case} nom="Son sur tous les téléphones" v=${r.tous} onChange=${m('tous')} aide="Pratique avec des écouteurs. Sinon, le son sort seulement du téléphone de l’hôte." />`}`,
  blind: (r, m, local, changer, plus) => html`
    <${ChoixPlaylist} playlist=${r.playlist} charger=${plus.playlist} avis=${plus.avis} />
    ${r.playlist && html`<${Curseur} nom="Nombre de morceaux" v=${r.titres} min=${3} max=${Math.max(3, r.playlist.nb)} dire=${(x) => `${x} sur ${r.playlist.nb}`} onChange=${m('titres')} />`}
    ${!local && html`<${Curseur} nom="Temps pour répondre" v=${r.duree} min=${10} max=${30} pas=${5} dire=${duree} onChange=${m('duree')} />`}
    <p class="titre-champ">À trouver</p>
    <div class="segments trois" role="radiogroup" aria-label="À trouver">${[['deux', 'Les deux'], ['titre', 'Le titre'], ['artiste', 'L’artiste']].map(([id, nom]) => html`<button key=${id} type="button" role="radio" aria-checked=${r.quoi === id} onClick=${() => m('quoi')(id)}>${nom}</button>`)}</div>
    ${!local && html`<${Case} nom="Son sur tous les téléphones" v=${r.tous} onChange=${m('tous')} aide="Pratique avec des écouteurs. Sinon, le son sort seulement du téléphone de l’hôte." />`}`,
};

/** Les réglages du bingo de la fenêtre, au moment de le lancer. changer(objet) fusionne. */
export const ReglagesBingo = ({ r, changer, local }) => {
  const m = (cle) => (v) => changer({ [cle]: v });
  return html`<${Idees} jeu="bingo" r=${r} changer=${changer} sauf=${local ? ['missions'] : []} />
    ${r.paquets.includes('missions') && !local && html`<p class="note">Missions : chacun reçoit des cibles dans le groupe, par exemple « Fais bâiller Léa ».</p>`}
    <p class="titre-champ">Photos pour prouver</p>
    <div class="segments trois" role="radiogroup" aria-label="Photos">${[['non', 'Jamais'], ['libre', 'Si on veut'], ['obligatoire', 'Toujours']].map(([id, nom]) => html`<button key=${id} type="button" role="radio" aria-checked=${r.photos === id} onClick=${() => m('photos')(id)}>${nom}</button>`)}</div>
    ${r.photos !== 'non' && html`<p class="note">Le site n’a pas accès à ta galerie et n’enregistre rien sur ton téléphone. Les photos sont effacées à la fin du bingo.</p>`}
    <${Curseur} nom="Taille de la grille" v=${r.taille} min=${3} max=${5} dire=${(t) => `${t} × ${t}`} onChange=${m('taille')} />
    <${Perso} id="perso-bingo" titre="Vos choses à voir" exemple="Une voiture avec un sapin" v=${r.perso} onChange=${changer} />`;
};

export function Reglages({ jeu, r, onChange, local, ...plus }) {
  const nb = r.themes?.length ? CATEGORIES.filter((c) => r.themes.includes(c.id)).reduce((n, c) => n + c.mots.length, 0) : TOUS_LES_MOTS.length;
  return html`<section class="reglages">
    <h2>Réglages</h2>
    ${jeu === 'pieges' && plus.nb === 2 ? html`<p class="note">À deux : une grille de 25 mots, 9 tours. Choisis les thèmes des mots.</p>` : CHAMPS[jeu](r, (cle) => (v) => onChange({ [cle]: v }), local, onChange, plus)}
    ${r.themes && html`<details class="themes">
      <summary>Mots : ${r.themes.length ? pluriel(r.themes.length, 'thème') : 'tous les thèmes'}, ${nb + r.perso.length} mots</summary>
      <${Puces} choix=${CATEGORIES.map((c) => [c.id, c.nom])} actifs=${r.themes} onChange=${(themes) => onChange({ themes })} />
      <p class="note">Aucun thème choisi : on joue avec tout.</p>
      <label for="perso">Vos mots à vous, séparés par des virgules</label>
      <textarea id="perso" rows="3" placeholder="prénoms, profs, private jokes…" value=${r.perso.join(', ')} onChange=${(e) => onChange({ perso: e.target.value.split(/[,\n]/) })}></textarea>
    </details>`}
  </section>`;
}

const RESUMES = {
  phares: () => '4 bus à retrouver.',
  encheres: (r, { nb } = {}) => (nb >= 7 || (nb === 6 && r.duo) ? 'En duo : équipes de deux, une cagnotte par équipe.' : 'Des enchères, puis la revente.'),
  dernier: (r) => (r.longue ? 'Partie longue : jusqu’à 66 amendes.' : 'Une manche de 10 tours.'),
  arrets: () => 'Rien à régler.',
  reseau: () => '12 manches, 2 morceaux de route par manche.',
  pieges: (r) => `${pluriel(r.manches, 'manche')} par équipe, ${r.nbPieges} pièges, ${duree(r.tempsPieges)} pour piéger, ${duree(r.tempsDevine)} pour deviner.`,
  unique: (r) => `${r.cartes} cartes, ${r.tempsIndices ? duree(r.tempsIndices) + ' par indice' : 'indices sans chrono'}.`,
  bus: (r) => `${r.difficile ? 'Mode difficile' : 'Mode normal'}, ${r.tempsTour ? duree(r.tempsTour) + ' par tour' : 'sans chrono'}.`,
  boite: (r) => `Enquête ${r.tempsEnquete ? `de ${duree(r.tempsEnquete)}` : 'sans chrono'}${r.jokers ? `, ${pluriel(r.jokers, 'joker')} en plus` : ''}.`,
  qui: (r) => `${r.questions} questions${r.seulement ? ', seulement les vôtres' : ''}.`,
  billet: (r) => `${pluriel(r.manches, 'manche')} de ${duree(r.duree)}.`,
  dix: (r) => `${pluriel(r.manches, 'manche')}.`,
  valise: (r) => `${pluriel(r.vies, 'vie')} chacun${r.nerveuse ? ', valise nerveuse' : ''}.`,
  bac: (r) => `${pluriel(r.manches, 'lettre')}, ${r.categories} catégories, ${duree(r.categories * r.parCategorie)} par lettre.`,
  code: (r) => `${SCENARIOS.find((s) => s.id === r.histoire)?.nom ?? 'Histoire au hasard'}, ${r.minutes} minutes.`,
  cinq: (r) => `${r.manches} manche${r.manches > 1 ? 's' : ''}, ${r.essais} essai${r.essais > 1 ? 's' : ''}${r.aide ? ', numéros barrés tout seuls' : ''}.`,
  ia: (r) => `Départ au niveau ${r.niveau}, temps ${{ tranquille: 'tranquille', normal: 'normal', rapide: 'serré' }[r.vitesse]}${r.partage ? ', manuel partagé' : ''}.`,
  imposteur: (r) => `${r.imposteurs > 1 ? `${r.imposteurs} imposteurs` : 'Un imposteur'} par mini-jeu, ${r.manches} mini-jeux.`,
  son: (r) => `${pluriel(r.manches, 'manche')}, une chanson chacun par manche.`,
  mouton: (r) => `${pluriel(r.tours, 'tour')} par équipe de voisins de siège${r.expressions ? ', avec des expressions à compléter' : ''}.`,
  meuhte: (r) => `Le premier à ${r.but} points, sans être sur le strapontin.`,
  paroles: (r) => (r.source === 'deezer' ? (r.playlist ? `${pluriel(Math.min(r.manches, r.playlist.nb), 'chanson')} de la playlist « ${r.playlist.titre} », coupées à 20 secondes.` : 'L’hôte choisit la playlist.') : `${pluriel(r.manches, 'chanson')} à compléter, 2 jokers chacun.`),
  blind: (r) => `${r.playlist ? `${r.titres} morceaux de la playlist « ${r.playlist.titre} ».` : 'L’hôte choisit la playlist.'}`,
};
export const Resume = ({ jeu, r, nb }) => html`<p class="note">${jeu === 'pieges' && nb === 2 ? 'À deux : une grille de 25 mots, 9 tours.' : RESUMES[jeu](r, { nb })}</p>`;
