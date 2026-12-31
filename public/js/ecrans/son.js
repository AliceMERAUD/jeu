// Qui a mis ce son ? Choisir sa chanson en secret, puis écouter et deviner qui l'a mise, et pour quel thème.
import { html, Relais, Saisie, liste, nomDe, useState } from '../ui.js';
import { POINTS_SON } from '../jeux/son.js';
import { Classement, ChoixJoueur, Ecran, gagnants, Suivant } from './commun.js';
import { useSon, Egaliseur } from './blind.js';

const ERREUR = html`<p class="erreur">L’extrait ne se charge pas. Vérifie le réseau, ou passez à la suite.</p>`;
const cadre = (v, decalage, corps) => html`<${Ecran} v=${v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `${v.manche}/${v.total}`}
  texte=${{ choix: 'Choisis ta chanson', pret: `Chanson ${v.numero}/${v.nbChansons}`, ecoute: `Chanson ${v.numero}/${v.nbChansons}`, resultat: 'C’était…', fin: 'Terminus' }[v.phase]} etape=${v.phase + v.manche + (v.numero ?? '')}>${corps}<//>`;

/** Les deux thèmes de la manche ; les miens sont entourés (mien : liste des thèmes, ou un seul), avec la chanson choisie. */
const Themes = ({ v, mien = null, onChoix, choisi, chansons }) => html`<div class="themes-son">${v.themes.map((t, i) => {
  const a = Array.isArray(mien) ? mien.includes(i) : mien === i, c = chansons?.[i];
  const contenu = html`<small>${a ? 'Ton thème, en secret' : `Thème ${i + 1}`}</small><strong>${t}</strong>${chansons && a && html`<em class=${c ? 'ok' : ''}>${c ? `♪ ${c.titre}` : 'Chanson à choisir'}</em>`}`;
  return onChoix ? html`<button key=${i} type="button" class=${'theme-son' + (choisi === i ? ' choisi' : '')} aria-pressed=${choisi === i} onClick=${() => onChoix(i)}>${contenu}</button>`
    : html`<div key=${i} class=${'theme-son' + (a ? ' mien' : '')}>${contenu}</div>`;
})}</div>`;

const Pochette = ({ p }) => (p.image ? html`<img src=${p.image} alt="" width="44" height="44" loading="lazy" />` : html`<span class="pochette-vide" aria-hidden="true">♪</span>`);
const Piste = ({ p }) => html`<div class="mot-secret"><p>La chanson</p><strong class=${p.titre.length > 22 ? 'long' : ''}>${p.titre}</strong><p>${p.artiste}</p></div>`;

let essai = null; // un extrait à écouter pour soi, au casque, pendant qu'on cherche
const ecouterSeul = (id) => { essai?.pause(); essai = new Audio(`/api/extrait?id=${id}`); essai.play().catch(() => {}); };

function Recherche({ jeu, choisie, theme }) {
  const [trouves, poser] = useState(null), [souci, dire] = useState(null), [attente, patienter] = useState(false);
  const chercher = async (q) => {
    patienter(true); dire(null);
    try {
      const r = await fetch(`/api/titres?q=${encodeURIComponent(q)}`), d = await r.json();
      if (!r.ok) throw new Error(d.erreur ?? 'Recherche impossible.');
      poser(d); if (!d.length) dire('Aucune chanson trouvée. Essaie avec l’artiste et le titre.');
    } catch (e) { dire(e.message === 'Failed to fetch' ? 'Pas de réseau. Réessaie dans un instant.' : e.message); } finally { patienter(false); }
  };
  return html`<section class="recherche-son"><${Saisie} label="Titre ou artiste" placeholder="Par exemple : Stromae" max=${80} bouton=${attente ? '…' : 'Chercher'} onEnvoi=${(q) => { chercher(q); return false; }} />
    ${souci && html`<p class="erreur">${souci}</p>`}
    ${trouves?.length > 0 && html`<ul class="resultats-son">${trouves.map((p) => html`<li key=${p.id} class=${choisie?.id === p.id ? 'choisi' : ''}>
      <${Pochette} p=${p} /><span><strong>${p.titre}</strong><small>${p.artiste}</small></span>
      <button type="button" class="simple rond" aria-label=${`Écouter ${p.titre}`} onClick=${() => ecouterSeul(p.id)}>▶</button>
      <button type="button" class=${choisie?.id === p.id ? 'principal' : 'simple'} onClick=${() => { essai?.pause(); jeu('choisir', { piste: p, theme }); }}>${choisie?.id === p.id ? 'Choisie' : 'Choisir'}</button></li>`)}</ul>`}</section>`;
}

/** Mes chansons de la manche : une par thème (un ou deux thèmes, tirés au hasard). */
function Choix({ v, jeu }) {
  const mes = v.mesThemes, deux = mes.length > 1, [actif, activer] = useState(mes[0]);
  const choisir = (type, a) => { jeu(type, a); const autre = mes.find((t) => t !== a.theme); if (deux && !v.mesChoix[autre]) activer(autre); };
  return html`<${Themes} v=${v} mien=${mes} chansons=${v.mesChoix} onChoix=${deux ? activer : null} choisi=${deux ? actif : null} />
    <p class="note">${deux ? 'Cette manche, tu as les deux thèmes : une chanson pour chacun. Touche un thème pour choisir sa chanson.' : 'Ton thème est entouré.'} Les autres ne savent ni quel est ton thème, ni combien de chansons tu mets.</p>
    ${deux && html`<p class="choix-son">Tu cherches pour : <strong>${v.themes[actif]}</strong></p>`}
    <${Recherche} key=${actif} jeu=${choisir} theme=${actif} choisie=${v.mesChoix[actif]} />`;
}

/** Combien l'ont reconnu, et ce que gagne ou perd celui qui a mis la chanson. */
const reconnu = (v) => {
  const n = v.local ? v.trouves.qui.length : v.ordre.filter((p) => p !== v.par && v.votes[p]?.qui === v.par).length, g = v.gains[v.par] ?? 0, qui = v.par === v.moi ? 'toi' : nomDe(v, v.par);
  if (n) return `${n > 1 ? `${n} personnes l’ont reconnu` : 'Une personne l’a reconnu'} : +${POINTS_SON.trouve} pour ${qui}.`;
  return g < 0 ? `Personne n’a trouvé ni la personne, ni le thème : ${POINTS_SON.rate} pour ${qui}.` : 'Personne ne l’a reconnu.';
};

function Final({ v, children }) {
  const g = gagnants(v, v.points);
  return html`<section class="resultat bon"><h2>${g.length ? `${liste(g)} ${g.length > 1 ? 'gagnent' : 'gagne'} !` : 'Fin de la musique'}</h2>${children}<${Classement} v=${v} points=${v.points} />
    <ul class="souvenirs">${v.historique.map((h, i) => html`<li key=${i}><strong>${h.titre}</strong> ${h.artiste} : ${nomDe(v, h.par)}, pour « ${h.theme} »</li>`)}</ul></section>`;
}

export function SonSalon({ v, jeu, decalage, boutonsFin, salon }) {
  const hote = salon.hote === salon.moi, sonIci = hote || v.tous;
  const s = useSon({ source: sonIci && v.piste ? `/api/extrait?id=${v.piste.id}` : null, joue: sonIci && v.phase === 'ecoute', garde: v.phase === 'resultat' });
  const activer = sonIci && !hote && s.etat === 'muet' && html`<button class="simple large" onClick=${s.activer}>Activer le son sur ce téléphone</button>`;
  const nb = v.ordre.length;
  return cadre(v, decalage, {
    choix: () => html`${v.mesThemes === null ? html`<${Themes} v=${v} /><p class="attente">Tu as rejoint en route : tu joueras à la prochaine manche. Tu peux déjà voter.</p>` : html`<${Choix} v=${v} jeu=${jeu} />`}
      <p class="attente">${v.ontChoisi.length} sur ${nb} ${v.ontChoisi.length > 1 ? 'ont choisi' : 'a choisi'}.</p>`,
    pret: () => html`<${Egaliseur} />
      ${hote ? html`<p class="attente">Prêts pour la chanson ${v.numero} ?</p><p class="note">${v.tous ? 'Le son sortira de tous les téléphones.' : 'Le son sort de ton téléphone. Monte le volume.'}</p>
        <button class="principal large" onClick=${() => { s.lancer(); jeu('ecouter'); }}>Lancer la chanson</button>` : html`<p class="attente">${nomDe(v, salon.hote)} va lancer la chanson ${v.numero}.</p>${activer}`}
      ${v.numero > 1 || v.manche > 1 ? html`<${Classement} v=${v} points=${v.points} />` : ''}`,
    ecoute: () => html`<${Egaliseur} actif />${s.etat === 'erreur' && ERREUR}${activer}<${Piste} p=${v.piste} />
      ${v.maChanson && html`<p class="attente">C’est ta chanson ! Garde ton sérieux, et vote quand même pour quelqu’un d’autre : ça brouille les pistes.</p>`}
        <section class="vote-son"><h3>Qui l’a choisie ?</h3><${ChoixJoueur} v=${v} ids=${v.candidats} choisi=${v.monVote?.qui} onChoix=${(qui) => jeu('voter', { qui })} />
          <h3>Pour quel thème ?</h3><${Themes} v=${v} choisi=${v.monVote?.theme} onChoix=${(theme) => jeu('voter', { theme })} /></section>
      <p class="attente">${v.ontVote.length} sur ${nb} ${v.ontVote.length > 1 ? 'ont voté' : 'a voté'}.</p>
      ${hote && html`<footer class="barre-bas"><button class="simple large" onClick=${() => jeu('reveler')}>Révéler</button></footer>`}`,
    resultat: () => html`<${Piste} p=${v.piste} />
      <section class="resultat bon"><h2>${v.par === v.moi ? 'C’était ta chanson' : `C’était ${nomDe(v, v.par)}`}</h2><p>Pour le thème « ${v.themes[v.theme]} ».</p>
        <p>${reconnu(v)}</p></section>
      <ul class="votes-son">${v.ordre.map((p) => { const x = v.votes[p] ?? {}, sienne = p === v.par;
        return html`<li key=${p} class=${sienne ? 'sienne' : ''}><strong>${p === v.moi ? 'Toi' : nomDe(v, p)}${sienne ? html`<small>${p === v.moi ? ' (ta chanson)' : ' (sa chanson)'}</small>` : ''}</strong><span class=${x.qui === v.par ? 'bon' : 'faux'}>${x.qui ? nomDe(v, x.qui) : 'pas de vote'}</span><span class=${x.theme === v.theme ? 'bon' : 'faux'}>${x.theme === undefined ? '—' : `thème ${x.theme + 1}`}</span><b>${!sienne && v.gains[p] ? `+${v.gains[p]}` : ''}</b></li>`; })}</ul>
      <${Classement} v=${v} points=${v.points} />
      <footer class="barre-bas"><${Suivant} v=${v} onClick=${() => jeu('suivant', { numero: v.numero })}>${v.numero < v.nbChansons ? 'Chanson suivante' : v.manche < v.total ? 'Manche suivante' : 'Voir le classement'}<//></footer>`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

/** Un seul téléphone : on se passe le téléphone pour choisir ses chansons, puis on écoute, on pointe du doigt, et on donne les points. */
export function SonLocal({ vueDe, agir, boutonsFin }) {
  const v0 = vueDe(null), un = v0.ordre[0], faire = (type, a) => agir(un, type, a);
  const s = useSon({ source: v0.piste ? `/api/extrait?id=${v0.piste.id}` : null, joue: v0.phase === 'ecoute', garde: v0.phase === 'resultat' });
  const suivant = v0.phase === 'choix' ? v0.ordre.find((p) => !v0.ontChoisi.includes(p)) : null;
  const v = suivant ? vueDe(suivant) : v0;
  return cadre(v, 0, {
    choix: () => html`<${Relais} key=${v.manche + suivant} cle=${v.manche + suivant} a=${nomDe(v, suivant)} detail="Choisis ta ou tes chansons en secret. Les autres ne regardent pas.">
        <${Choix} v=${v} jeu=${(type, a) => agir(suivant, type, a)} />
        <p class="note">Dès que tu as tout choisi, le téléphone passe au suivant.</p></${Relais}>
      <p class="attente">${v0.ontChoisi.length} sur ${v0.ordre.length} ${v0.ontChoisi.length > 1 ? 'ont choisi' : 'a choisi'}.</p>`,
    pret: () => html`<${Egaliseur} /><p class="attente">Prêts pour la chanson ${v.numero} ?</p><p class="note">Monte le volume, et posez le téléphone au milieu.</p>
      <button class="principal large" onClick=${() => { s.lancer(); faire('ecouter'); }}>Lancer la chanson</button>
      ${v.numero > 1 || v.manche > 1 ? html`<${Classement} v=${v} points=${v.points} />` : ''}`,
    ecoute: () => html`<${Egaliseur} actif />${s.etat === 'erreur' && ERREUR}<${Piste} p=${v.piste} /><${Themes} v=${v} />
      <p class="attente">Qui l’a mise, et pour quel thème ?</p>
      <p class="note">Comptez « 3, 2, 1 » : chacun pointe du doigt la personne, et montre 1 ou 2 doigts pour le thème. Celui qui l’a mise fait pareil, pour brouiller les pistes !</p>
      <footer class="barre-bas"><button class="principal large" onClick=${() => faire('reveler')}>Révéler</button></footer>`,
    resultat: () => html`<${Piste} p=${v.piste} />
      <section class="resultat bon"><h2>C’était ${nomDe(v, v.par)}</h2><p>Pour le thème « ${v.themes[v.theme]} ».</p></section>
      <section><h2>Qui a trouvé la personne ?</h2><p class="note">Touche tous ceux qui ont trouvé : 1 point chacun.</p>
        <${ChoixJoueur} v=${v} ids=${v.ordre.filter((p) => p !== v.par)} choisi=${v.trouves.qui} onChoix=${(qui) => faire('attribuer', { cle: 'qui', qui })} /></section>
      <section><h2>Qui a trouvé le thème ?</h2><p class="note">1 point de plus chacun.</p>
        <${ChoixJoueur} v=${v} ids=${v.ordre.filter((p) => p !== v.par)} choisi=${v.trouves.theme} onChoix=${(qui) => faire('attribuer', { cle: 'theme', qui })} /></section>
      <p class="note">${reconnu(v)}</p>
      <${Classement} v=${v} points=${v.points} />
      <footer class="barre-bas"><button class="principal large" onClick=${() => faire('suivant', { numero: v.numero })}>${v.numero < v.nbChansons ? 'Chanson suivante' : v.manche < v.total ? 'Manche suivante' : 'Voir le classement'}</button></footer>`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}
