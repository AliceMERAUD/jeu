// Mots piégés, chacun son téléphone.
import { html, Bandeau, Plan, Saisie, nomDe, liste, useEffect, useHaut, useRef, useState } from '../ui.js';
import { Suivant } from './commun.js';
import { DuoSalon } from './duo.js';

const TITRES = { pret: 'Mot secret', passage: 'Mot secret', pieges: 'Pièges', 'pieges-poses': 'Prêts ?', devine: 'Devinez', vote: 'Vote', resultat: 'Arrêt', fin: 'Terminus' };
const ISSUES = { trouve: (v) => `eq${v.gagnante}`, piege: (v) => `eq${v.gagnante}`, temps: () => 'nul', passe: () => 'nul' };

export function EnTete({ v, decalage }) {
  useHaut(`${v.tour}${v.phase}`);
  return html`
    <${Bandeau} ligne=${v.phase === 'fin' ? null : `${v.tour + 1}/${v.total}`} texte=${TITRES[v.phase]} fin=${v.fin} decalage=${decalage} />
    <div class="scores">
      ${v.equipes.map((e, i) => html`<div key=${i} class=${`score eq${i}` + (i === v.active && v.phase !== 'fin' ? ' joue' : '')}>
        <span>${e.nom}</span><strong>${e.score}</strong>
      </div>`)}
    </div>
    <${Plan} total=${v.total} courant=${v.phase === 'fin' ? -1 : v.tour} arrets=${v.historique.map((h) => ISSUES[h.type](h))} />`;
}

export const MotSecret = ({ mot, children }) => html`<div class="mot-secret"><p>${children ?? 'Le mot à faire deviner'}</p><strong>${mot}</strong></div>`;

export function Resultat({ v, suivant }) {
  const r = v.resultat, e = v.equipes;
  const titre = {
    trouve: () => `Trouvé ! 1 point pour « ${e[v.active].nom} »`,
    piege: () => `Piégé ! 1 point pour « ${e[1 - v.active].nom} »`,
    temps: () => 'Temps écoulé, personne ne marque',
    passe: () => 'Manche passée',
  }[r.type]();
  return html`<section class=${'resultat ' + (r.gagnante === null ? 'nul' : `eq${r.gagnante}`)}>
    <h2>${titre}</h2>
    ${r.type === 'piege' && html`<p>${nomDe(v, v.meneur)} a dit le mot piège <b class="barre">${r.piege}</b>${r.texte ? ` dans « ${r.texte} »` : ''}.</p>`}
    ${r.type === 'trouve' && r.par && html`<p>Bien joué ${nomDe(v, r.par)}.</p>`}
    <${MotSecret} mot=${v.mot}>Le mot était<//>
    ${v.pieges.length > 0 && html`<p class="sous">Les pièges posés</p>
      <ul class="etiquettes">${v.pieges.map((p) => html`<li key=${p.id} class=${p.mot === r.piege ? 'touche' : ''}>${p.mot}</li>`)}</ul>`}
    <${Suivant} v=${v} onClick=${() => suivant({ tour: v.tour })}>${v.tour + 1 >= v.total ? 'Voir le score final' : `Au tour de « ${e[1 - v.active].nom} »`}<//>
  </section>`;
}

export function Final({ v, children }) {
  const [a, b] = v.equipes;
  const g = a.score === b.score ? null : a.score > b.score ? 0 : 1;
  const textes = { trouve: 'trouvé', piege: 'piégé', temps: 'temps écoulé', passe: 'passé' };
  return html`<section class=${'resultat ' + (g === null ? 'nul' : `eq${g}`)}>
    <h2>${g === null ? 'Égalité parfaite' : `« ${v.equipes[g].nom} » gagne ${v.equipes[g].score} à ${v.equipes[1 - g].score}`}</h2>
    ${v.motif && html`<p>${v.motif}</p>`}
    ${children}
    <table class="historique">
      <thead><tr><th>Mot</th><th>Meneur</th><th>Résultat</th></tr></thead>
      <tbody>${v.historique.map((h) => html`<tr><td>${h.mot}</td><td>${nomDe(v, h.meneur)}</td><td>${h.gagnante !== null && html`<i class=${`point eq${h.gagnante}`}></i>`}${textes[h.type]}</td></tr>`)}</tbody>
    </table>
  </section>`;
}

const Roles = ({ v }) => {
  const devineurs = v.equipes[v.active].joueurs.filter((p) => p !== v.meneur);
  return html`<dl class="roles">
    <dt>Meneur</dt><dd>${nomDe(v, v.meneur)}</dd>
    <dt>Devinent</dt><dd>${liste(devineurs.map((p) => nomDe(v, p)))}</dd>
    <dt>Piègent</dt><dd>${liste(v.equipes[1 - v.active].joueurs.map((p) => nomDe(v, p)))}</dd>
  </dl>`;
};

function ChoixPieges({ v, jeu }) {
  const tries = [...v.props].sort((a, b) => b.total - a.total || a.id - b.id);
  const pret = v.prets.includes(v.moi);
  const nb = v.equipes[1 - v.active].joueurs.length;
  return html`
    <${MotSecret} mot=${v.mot}>${nomDe(v, v.meneur)} doit faire deviner<//>
    <section>
      <p class="note">Touche un mot pour voter. Les ${v.reglages.nbPieges} plus votés, bordés de rouge, deviennent des pièges.</p>
      <ul class="props grille">
        ${tries.map((p) => {
          const moi = p.votes.includes(v.moi);
          return html`<li key=${p.id} class=${v.retenus.includes(p.id) ? 'retenu' : ''}>
            <button aria-pressed=${moi} onClick=${() => jeu('voter', { id: p.id })}>
              <strong>${p.mot}</strong><b aria-label=${`${p.total} votes`}>${p.total}</b>
            </button>
            ${p.par === v.moi && html`<button class="croix" aria-label=${`Retirer ${p.mot}`} onClick=${() => jeu('retirer', { id: p.id })}>×</button>`}
          </li>`;
        })}
      </ul>
      ${!tries.length && html`<p class="vide">Aucune proposition. Écris le premier mot auquel tu penses.</p>`}
    </section>
    <section class="pousse discussion">
      <h2>Discussion entre piégeurs</h2>
      <${Fil}>${v.chat.map((m) => html`<p key=${m.id} class=${'bulle' + (m.par === v.moi ? ' moi' : '')}><b>${nomDe(v, m.par)}</b>${m.texte}</p>`)}<//>
    </section>
    <footer class="barre-bas">
      <${Saisie} label="Mot piège ou message" placeholder="Écris ici" max=${160} bouton="Piéger" onEnvoi=${(mot) => { jeu('proposer', { mot }); }}
        second=${{ bouton: 'Message', onEnvoi: (texte) => { jeu('discuter', { texte }); } }} />
      <button class=${'large ' + (pret ? 'principal' : 'simple')} aria-pressed=${pret} onClick=${() => jeu('valider')}>
        ${pret ? `Validé, on attend les autres (${v.prets.length}/${nb})` : `Ces pièges me vont (${v.prets.length}/${nb})`}
      </button>
    </footer>`;
}

export function Fil({ children, vide }) {
  const ref = useRef();
  const n = children?.length ?? 0;
  useEffect(() => { ref.current.scrollTop = ref.current.scrollHeight; }, [n]);
  return html`<div class="fil" ref=${ref} aria-live="polite">${n ? children : html`<p class="vide">${vide ?? 'Personne n’a encore rien dit.'}</p>`}</div>`;
}

function Devine({ v, jeu }) {
  const [vise, viser] = useState(null);
  const piegeur = v.role === 'piegeur', oral = v.reglages.oral;
  const enJeu = piegeur ? v.pieges.filter((p) => !p.grille) : [];
  const accuser = (piege, msg) => { viser(null); jeu('accuser', { piege, msg }); };

  const message = (m) => {
    if (m.role !== 'meneur') return html`<p key=${m.id} class=${'idee' + (m.juste ? ' juste' : '')}><b>${nomDe(v, m.par)}</b>${m.texte}</p>`;
    const contenu = html`<b>${nomDe(v, m.par)}</b>${m.texte}`;
    if (!piegeur) return html`<p key=${m.id} class="bulle meneur">${contenu}</p>`;
    const suspects = m.suspects.filter((s) => enJeu.some((p) => p.id === s.piege));
    return html`<div key=${m.id} class="suspect">
      <button class=${'bulle meneur' + (vise === m.id ? ' vise' : '')} aria-expanded=${vise === m.id} onClick=${() => viser(vise === m.id ? null : m.id)}>${contenu}</button>
      ${vise !== m.id && suspects.map((s) => html`<button class="stop petit" onClick=${() => accuser(s.piege, m.id)}>
        « ${s.extrait} » ressemble à ${v.pieges.find((p) => p.id === s.piege).mot}
      </button>`)}
      ${vise === m.id && html`<div class="choix-piege"><p>Quel piège a été dit ?</p>
        ${enJeu.map((p) => html`<button class="stop petit" onClick=${() => accuser(p.id, m.id)}>${p.mot}</button>`)}</div>`}
    </div>`;
  };

  const consigne = {
    meneur: 'Donne des indices. Évite les pièges, tu ne les connais pas.',
    devineur: `Écris tout ce qui te passe par la tête, ${nomDe(v, v.meneur)} voit tes idées.`,
    piegeur: oral ? 'Tu entends un piège ? Appuie dessus.' : 'Surveille les fautes : touche un message du meneur pour le signaler.',
    spectateur: 'Tu regardes cette manche.',
  }[v.role];

  return html`
    ${v.mot && html`<${MotSecret} mot=${v.mot}>${v.role === 'meneur' ? 'Fais deviner' : `${nomDe(v, v.meneur)} fait deviner`}<//>`}
    ${piegeur && html`<div class="pieges">${enJeu.map((p) => (oral
      ? html`<button key=${p.id} class="stop" onClick=${() => accuser(p.id)}>${p.mot}</button>`
      : html`<span key=${p.id} class="stop-eteint">${p.mot}</span>`))}</div>`}
    <p class="note">${consigne}${v.grilles.length ? ` Pièges déjà grillés : ${v.grilles.join(', ')}.` : ''}</p>
    <section class="pousse"><${Fil} vide="Le meneur cherche ses mots…">${v.fil.map(message)}<//></section>
    ${(v.role === 'meneur' || v.role === 'devineur') && html`<footer class="barre-bas">
      <${Saisie} key=${v.tour} auto label=${v.role === 'meneur' ? 'Ton indice' : 'Ta proposition'} max=${160} bouton=${v.role === 'meneur' ? 'Dire' : 'Proposer'}
        onEnvoi=${(texte) => { jeu('parler', { texte }); }} />
      ${v.role === 'meneur' && oral && html`<button class="simple large" onClick=${() => jeu('trouve')}>Ils ont trouvé à voix haute</button>`}
    </footer>`}`;
}

function Vote({ v, jeu }) {
  const a = v.accusation;
  const votants = Object.keys(a.votes).length;
  const total = v.equipes[0].joueurs.length + v.equipes[1].joueurs.length;
  return html`<section class="vote">
    <h2>Mot piège ou pas ?</h2>
    <p>${nomDe(v, a.par)} accuse ${nomDe(v, v.meneur)} d’avoir dit <b class="barre">${a.mot}</b>.</p>
    ${a.texte && html`<p class="bulle meneur"><b>${nomDe(v, v.meneur)}</b>${a.texte}</p>`}
    <div class="duo">
      <button class="stop" aria-pressed=${a.monVote === true} onClick=${() => jeu('juger', { oui: true })}>Oui, piégé</button>
      <button class="simple" aria-pressed=${a.monVote === false} onClick=${() => jeu('juger', { oui: false })}>Non, ça passe</button>
    </div>
    <p class="note">${votants}/${total} ont voté. Le chrono de la manche est en pause. En cas d’égalité, ça passe et le piège est grillé.</p>
  </section>`;
}

export function PiegesSalon({ v, jeu, decalage, boutonsFin }) {
  if (v.mode === 'duo') return html`<${DuoSalon} v=${v} jeu=${jeu} decalage=${decalage} boutonsFin=${boutonsFin} />`;
  const meneur = nomDe(v, v.meneur);
  const corps = {
    pret: () => (v.role === 'meneur' ? html`
      <${MotSecret} mot=${v.mot} />
      <p class="note">L’équipe d’en face va voir ce mot et poser ${v.reglages.nbPieges} pièges. Si tu en dis un, la manche est perdue.</p>
      <footer class="barre-bas">
        <button class="principal large" onClick=${() => jeu('pret')}>C’est parti</button>
        ${v.changements > 0 && html`<button class="simple large" onClick=${() => jeu('changer')}>Changer de mot (${v.changements} fois)</button>`}
      </footer>` : html`<p class="attente">${meneur} découvre son mot.</p><${Roles} v=${v} />`),
    pieges: () => (v.role === 'piegeur' ? html`<${ChoixPieges} v=${v} jeu=${jeu} />` : html`
      ${v.mot && html`<${MotSecret} mot=${v.mot} />`}
      <p class="attente">L’équipe d’en face pose ses pièges.</p>
      <p class="note">${v.role === 'meneur' ? 'Prépare tes indices. Méfie-toi des mots évidents, et ne donne rien à ton équipe avant le chrono.' : `Dès que le chrono part, ${meneur} vous fera deviner son mot.`}</p>
      <${Roles} v=${v} />`),
    devine: () => html`<${Devine} v=${v} jeu=${jeu} />`,
    vote: () => html`<${Vote} v=${v} jeu=${jeu} />`,
    resultat: () => html`<${Resultat} v=${v} suivant=${(a) => jeu('suivant', a)} />`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase];
  return html`<${EnTete} v=${v} decalage=${decalage} /><div class="corps">${corps()}</div>`;
}
