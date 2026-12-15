// Comparaison de mots : accents, pluriels, fautes de frappe, écriture phonétique.
import { TOUS_LES_MOTS } from './mots.js';

const VIDES = new Set(`un une le la les l de des du d au aux ce cet cette ces c mon ma mes ton ta tes son sa ses notre nos
  votre vos leur leurs je j tu il elle on nous vous ils elles me m te t se s lui moi toi soi eux y en ne n pas plus moins
  et ou mais donc or ni car que qu qui quoi dont où si oui non a à dans par pour sur sous avec sans chez vers est es
  suis sont sommes etes etait ete etre ai as avons avez ont avait avoir fait faire comme tres trop bien quand alors aussi
  ca cela ici la tout tous toute toutes`.split(/\s+/).map(sansAccent));

function sansAccent(s) {
  return s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '');
}

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };

/** Découpe un texte en mots simples. « c.h.a.t » ou « c h a t » redevient « chat », « ch4t » aussi. */
export function jetons(texte) {
  const brut = String(texte).replace(/[\p{L}\d@$]+/gu, (m) => (/\p{L}/u.test(m) ? m.replace(/[013457@$]/g, (c) => LEET[c]) : m));
  const morceaux = brut.split(/[^\p{L}\d]+/u).filter(Boolean);
  const sortie = [];
  let lettres = '';
  const vider = () => { if (lettres) sortie.push(lettres); lettres = ''; };
  for (const m of morceaux) {
    if (m.length === 1 && /\p{L}/u.test(m)) lettres += m;
    else { vider(); sortie.push(m); }
  }
  vider();
  return sortie;
}

/** Forme de base : sans accent, sans pluriel. */
export function cle(mot) {
  let m = sansAccent(mot);
  if (m.length > 4 && m.endsWith('eaux')) return m.slice(0, -1);
  if (m.length > 4 && m.endsWith('aux')) return m.slice(0, -3) + 'al';
  if (m.length > 3) m = m.replace(/[sx]$/, '');
  return m;
}

/** Transcription phonétique simplifiée du français : « éléfan » = « éléphant », « boulangé » = « boulanger ». */
export function phonetique(mot) {
  // E = « é » final, qui s'entend, contrairement au « e » muet. Les chiffres 1, 2, 3 = an, in, on.
  const m = sansAccent(mot.toLowerCase().replace(/ç/g, 'ss').replace(/[éè](e?s?)$/, 'er'))
    .replace(/(er|ez|et|ait|ais|ai)s?$/, 'E')
    .replace(/ph/g, 'f').replace(/[sc]h/g, '#').replace(/h/g, '')
    .replace(/e?au/g, 'o').replace(/oeu|oe|eu/g, 'e').replace(/ou/g, 'w')
    .replace(/(ain|ein|aim|in|im|un|um|yn|ym)(?![aeiouynmE])/g, '2')
    .replace(/(an|am|en|em)(?![aeiouynmE])/g, '1')
    .replace(/(on|om)(?![aeiouynmE])/g, '3')
    .replace(/ai|ei/g, 'e')
    .replace(/qu?/g, 'k').replace(/c(?=[eiyE2])/g, 's').replace(/c/g, 'k').replace(/x/g, 'ks')
    .replace(/gu(?=[eiyE])/g, 'G').replace(/ge(?=[ao])/g, 'j').replace(/g(?=[eiyE])/g, 'j').replace(/G/g, 'g')
    .replace(/y/g, 'i')
    .replace(/(?<=[aeiouwE123])s(?=[aeiouwE123])/g, 'z')
    .replace(/(.)\1+/g, '$1');
  return m.replace(/(?<=..)(e[sz]?|[stdpz]+)$/, '');
}

/** Distance d'édition (une inversion de deux lettres compte pour 1). */
export function distance(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 9;
  let pp = [], p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1);
    }
    pp = p; p = c;
  }
  return p[b.length];
}

const colle = (t) => t.map(cle).join('');
const connus = new Set(TOUS_LES_MOTS.map((m) => colle(jetons(m))));
/** Vrai si le mot existe tel quel dans la base (donc pas une faute de frappe d'un autre). */
export const estConnu = (mot) => connus.has(colle(jetons(mot)));

function typo(a, b) {
  const court = Math.min(a.length, b.length);
  const d = distance(a, b);
  if (d === 0) return true;
  const max = court >= 8 ? 2 : court >= 5 ? 1 : 0;
  if (d <= max) return !(d >= 2 && (a.startsWith(b) || b.startsWith(a)));
  // Mots courts : seulement deux lettres inversées (« caht »)
  return court === 4 && a.length === b.length && d === 1 && [...a].sort().join('') === [...b].sort().join('');
}

function famille(a, b) {
  const [c, l] = a.length < b.length ? [a, b] : [b, a];
  let i = 0;
  while (i < c.length && c[i] === l[i]) i++;
  return i >= 5 && c.length - i <= 1 && l.length - i <= 4;
}

/** Compare deux mots ou expressions : 'exact', 'faute', 'famille' ou null. */
export function comparer(a, b) {
  const ta = jetons(a), tb = jetons(b);
  const ka = colle(ta), kb = colle(tb);
  if (!ka || !kb) return null;
  if (ka === kb) return 'exact';
  if (!(connus.has(ka) && connus.has(kb))) { // « poire » n'est pas une faute de « poivre »
    if (typo(ka, kb)) return 'faute';
    const pa = phonetique(ta.join('')), pb = phonetique(tb.join(''));
    if (pa === pb && pa.length >= 2 && Math.min(ka.length, kb.length) >= 3) return 'faute';
  }
  if (famille(ka, kb)) return 'famille';
  return null;
}

const RANG = { exact: 3, faute: 2, famille: 1 };

const utiles = (t) => t.filter((m) => !VIDES.has(sansAccent(m)));

/** Cherche un mot dans une phrase. Renvoie { niveau, extrait } (le plus sûr) ou null. */
export function chercher(phrase, mot) {
  const tp = jetons(phrase), tm = jetons(mot);
  const direct = chercherJetons(tp, tm);
  if (direct?.niveau === 'exact') return direct;
  // « arrêt bus » vaut « arrêt de bus »
  const um = utiles(tm);
  return um.length > 1 ? chercherJetons(utiles(tp), um) ?? direct : direct;
}

function chercherJetons(tp, tm) {
  const n = tm.length, k = colle(tm), mot = tm.join(' ');
  if (!n || !k) return null;
  let mieux = null;
  const proposer = (niveau, extrait) => {
    if (niveau && (!mieux || RANG[niveau] > RANG[mieux.niveau])) mieux = { niveau, extrait };
  };
  for (let t = 1; t <= n + 1; t++) {
    for (let i = 0; i + t <= tp.length; i++) {
      const f = tp.slice(i, i + t);
      if (t === n) proposer(comparer(f.join(' '), mot), f.join(' '));
      else if (cle(f.join('')) === cle(tm.join(''))) proposer('faute', f.join(' ')); // « tourne vis » pour « tournevis »
      else if (t === 1 && comparer(f[0], tm.join('')) === 'faute') proposer('faute', f[0]); // « pomedeterre »
    }
  }
  return mieux;
}

/** La proposition contient-elle la bonne réponse (fautes de frappe tolérées) ? */
export function estTrouve(proposition, mot) {
  const r = chercher(proposition, mot);
  if (!r || r.niveau === 'famille') return false;
  return r.niveau === 'exact' || !estConnu(r.extrait);
}

/** Le morceau de texte qui donne trop directement la réponse (mot, faute, famille, ou bout d'expression), sinon null. */
export function tropProche(texte, mot) {
  const cibles = [mot, ...(jetons(mot).length > 1 ? utiles(jetons(mot)).filter((m) => m.length > 2) : [])];
  for (const cible of cibles) {
    const r = chercher(texte, cible);
    if (r && !(r.niveau === 'faute' && estConnu(r.extrait))) return r.extrait;
  }
  return null;
}

export const estVide = (mot) => {
  const t = jetons(mot);
  return !t.length || t.every((m) => VIDES.has(sansAccent(m)) || m.length < 2);
};

export const propre = (texte, max = 40) => String(texte ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
