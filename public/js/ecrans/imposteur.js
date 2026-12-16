// L'imposteur a triché : mini-jeu, classement, vote, révélation.
import { html, Relais, liste, nomDe, pluriel } from '../ui.js';
import { miniDe } from '../jeux/minis.js';
import { ChoixJoueur, Classement, Ecran, gagnants, Suivant } from './commun.js';
import { Course, Mini, useCourse } from './minis.js';
import { liaison } from '../liaison.js';

const TITRES = { jeu: 'Mini-jeu', vote: 'Qui a triché ?', resultat: 'Démasqué ?', fin: 'Terminus' };
const cadre = (v, decalage, corps) => html`<${Ecran} v=${v.phase === 'jeu' && miniDe(v.mini).sansHorloge && v.depart ? { ...v, fin: null } : v} decalage=${decalage} ligne=${v.phase === 'fin' ? null : `${v.manche}/${v.total}`} texte=${TITRES[v.phase]} etape=${v.phase + v.manche}>${corps}<//>`;
const Scores = ({ v }) => {
  const m = miniDe(v.mini), dit = (x) => (x?.score == null ? null : m.dire(x.score));
  const detail = (x, i) => (dit(x) === null ? 'pas joué' : dit(x) === dit(v.classement[i + 1]) ? `${dit(x)}, devant : ${x.score === v.classement[i + 1].score ? m.egalite ?? 'plus rapide' : 'un cheveu plus précis'}` : dit(x));
  return html`<section><h2>${m.nom}</h2><ol class="classement">${v.classement.map((x, i) => html`<li key=${x.joueur} class=${x.place === 1 ? 'premier' : ''}><span>${x.place}</span><strong>${nomDe(v, x.joueur)}<small>${detail(x, i)}</small></strong><b>+${x.points}</b></li>`)}</ol></section>`;
};
const signe = (n) => (n < 0 ? `−${-n}` : `+${n}`);

const noms = (v, ids) => liste(ids.map((p) => nomDe(v, p)));
function Trouve(v) {
  const r = v.resultat, seul = r.imposteurs.length === 1, rates = v.ordre.filter((p) => !r.imposteurs.includes(p) && !r.bons.includes(p) && (!r.joue || r.vote[p]));
  const bons = !r.bons.length ? 'Personne n’a trouvé.' : seul ? `${noms(v, r.bons)} ${r.bons.length > 1 ? 'ont trouvé et gagnent 10 points chacun.' : 'a trouvé et gagne 10 points.'}`
    : `${r.imposteurs.map((i) => [i, r.bons.filter((p) => r.votes[p] === i)]).filter(([, q]) => q.length).map(([i, q]) => `${noms(v, q)} ${q.length > 1 ? 'ont' : 'a'} trouvé ${nomDe(v, i)}`).join('. ')}. C’est 10 points par bonne réponse.`;
  const faux = r.bons.length === v.ordre.length - r.imposteurs.length ? 'Tout le monde a vu clair !' : !rates.length ? '' : r.joue ? `${noms(v, rates)} ${rates.length > 1 ? 'perdent 10 points chacun' : 'perd 10 points'}, surtout au profit de ${noms(v, r.imposteurs)}.` : `${noms(v, r.imposteurs)} ${seul ? 'n’a pas joué et ne vole rien' : 'n’ont pas joué et ne volent rien'}.`;
  return `${bons} ${faux}`;
}

function Resultat({ v, suivant }) {
  const r = v.resultat, seul = r.imposteurs.length === 1;
  return html`<section class="resultat bon"><h2>${noms(v, r.imposteurs)} ${seul ? 'avait' : 'avaient'} l’aide !</h2>
    <p>${seul ? 'Son' : 'Leur'} aide : « ${miniDe(v.mini).aide.replace('Pour toi, ', '').replace(/^./, (c) => c.toLowerCase())} »</p>
    <p>${Trouve(v)}</p>
    <${Classement} v=${v} points=${v.points} rangs=${v.rangs} detail=${(p) => `mini-jeu ${signe(v.gains[p] ?? 0)}, vote ${signe(r.vote[p] ?? 0)}${r.accuses[p] ? `, accusé à tort +${r.accuses[p]}` : ''}`} />
    <${Suivant} v=${v} onClick=${() => suivant({ manche: v.manche })}>${v.manche < v.total ? 'Mini-jeu suivant' : 'Voir le classement'}<//></section>`;
}
function Final({ v, children }) {
  const g = gagnants(v, v.rangs);
  return html`<section class="resultat bon"><h2>${g.length ? `${liste(g)} ${g.length > 1 ? 'gagnent' : 'gagne'} !` : 'Terminus'}</h2>${v.motif && html`<p>${v.motif}</p>`}${children}<${Classement} v=${v} points=${v.points} rangs=${v.rangs} /><p class="note">À égalité de points, c’est celui qui a démasqué le plus d’imposteurs qui passe devant, puis celui qui a le plus de premières places.</p>
    <table class="historique"><thead><tr><th>Mini-jeu</th><th>Premier</th><th>Imposteur${v.historique.some((h) => h.imposteurs.length > 1) ? 's' : ''}</th></tr></thead><tbody>${v.historique.map((h) => html`<tr><td>${miniDe(h.mini).nom}</td><td>${nomDe(v, h.gagnant)}</td><td>${noms(v, h.imposteurs)}</td></tr>`)}</tbody></table></section>`;
}
const regle = (v) => html`<p class="note">${v.nbImposteurs > 1 ? `Il y a ${v.nbImposteurs} imposteurs. Si tu en trouves un, tu lui voles ${v.vol} points. Si tu te trompes, tu en perds ${v.vol} : 7 pour les imposteurs, 3 pour la personne accusée à tort.` : `Si tu trouves l’imposteur, tu lui voles ${v.vol} points. Si tu te trompes, tu en perds ${v.vol} : 7 pour lui, 3 pour la personne accusée à tort.`}</p>`;
const question = (v) => (v.nbImposteurs > 1 ? `Désigne un des ${v.nbImposteurs} imposteurs` : 'Qui avait l’aide ?');

/** Fini avant les autres, ou arrivé en cours de manche : on les regarde avancer. */
function Attente({ v, joue }) {
  const joueurs = useCourse(v);
  return html`<p class="attente">${joue ? miniDe(v.mini).discret ? 'C’est fini pour toi. Voilà qui est encore en jeu.' : 'C’est fini pour toi. Regarde les autres.' : 'Tu joueras à la prochaine manche.'}</p><h2>${miniDe(v.mini).nom}</h2><${Course} mini=${v.mini} joueurs=${joueurs} /><p class="note">${v.ontFini.length} sur ${v.ordre.length} ont terminé.</p>`;
}

export function ImposteurSalon({ v, jeu, decalage, boutonsFin }) {
  const joue = v.role === 'joueur';
  return cadre(v, decalage, {
    jeu: () => (joue && !v.ontFini.includes(v.moi) ? html`<${Mini} key=${v.manche} id=${v.mini} tirage=${v.tirage} aide=${v.aide} nb=${v.nbImposteurs} complices=${v.complices.map((p) => nomDe(v, p))} fini=${(valeur, depart) => jeu('score', { manche: v.manche, valeur, depart })}
      enLigne=${{ v, decalage, pret: () => jeu('pret', { manche: v.manche }), avancer: (n) => liaison.avancer(v.manche, n) }} />`
      : html`<${Attente} v=${v} joue=${joue} />`),
    vote: () => html`<${Scores} v=${v} />${regle(v)}
      ${joue && html`<section><h2>${question(v)}</h2>${v.aide && html`<p class="note">Fais semblant de voter, l’air de rien. Ton vote ne compte pas.</p>`}<${ChoixJoueur} v=${v} ids=${v.ordre.filter((p) => p !== v.moi)} choisi=${v.monVote} onChoix=${(pour) => jeu('voter', { pour })} /></section>`}
      <p class="note">${v.ontVote.length} sur ${v.ordre.length} ont voté.</p>`,
    resultat: () => html`<${Resultat} v=${v} suivant=${(a) => jeu('suivant', a)} />`,
    fin: () => html`<${Final} v=${v}>${boutonsFin}<//>`,
  }[v.phase]());
}

export function ImposteurLocal({ vueDe, agir, boutonsFin }) {
  const tous = vueDe(null), { phase, manche, ordre } = tous;
  const joueur = phase === 'jeu' ? ordre.find((p) => !tous.ontFini.includes(p)) : phase === 'vote' ? ordre.find((p) => !tous.ontVote.includes(p)) : ordre[0], v = vueDe(joueur), cle = `${phase}${manche}${joueur}`;
  return cadre(tous, 0, {
    jeu: () => html`<${Relais} key=${cle} cle=${cle} a=${nomDe(v, joueur)} detail=${`${miniDe(v.mini).nom}. Joue sans montrer l’écran.`}><${Mini} id=${v.mini} tirage=${v.tirage} aide=${v.aide} nb=${v.nbImposteurs} complices=${v.complices.map((p) => nomDe(v, p))} fini=${(valeur, depart) => agir(joueur, 'score', { manche, valeur, depart })} /><//>`,
    vote: () => html`${tous.ontVote.length === 0 && html`<${Scores} v=${tous} />`}
      <${Relais} key=${cle} cle=${cle} a=${nomDe(v, joueur)} bouton="Voter en secret" detail=${tous.ontVote.length ? 'Vote sans montrer l’écran.' : 'Regardez d’abord tous les scores, puis votez chacun votre tour.'}>
        <${Scores} v=${tous} />${regle(v)}<h2>${question(v)}</h2>${v.aide && html`<p class="note">C’était toi. Fais semblant de voter, l’air de rien : ton vote ne compte pas.</p>`}<${ChoixJoueur} v=${v} ids=${ordre.filter((p) => p !== joueur)} onChoix=${(pour) => agir(joueur, 'voter', { pour })} /><//>`,
    resultat: () => html`<${Resultat} v=${tous} suivant=${(a) => agir(ordre[0], 'suivant', a)} />`,
    fin: () => html`<${Final} v=${tous}>${boutonsFin}<//>`,
  }[phase]());
}
