// Blind test : des extraits de 30 secondes tirés d'une playlist Deezer.
import { refuser, entier, melanger, presents, faire, meilleurs } from './commun.js';
import { estTrouve, propre } from './texte.js';

const AVANCE = 4000; // le temps que l'extrait se charge sur un réseau de bus

export const blind = {
  id: 'blind',
  famille: 'Ambiance',
  vainqueurs: (etat) => meilleurs(etat.ordre, etat.points),
  nom: 'Blind test de l’autoradio',
  resume: 'Choisissez une playlist, écoutez l’extrait, trouvez le titre et l’artiste. Il faut du réseau.',
  min: 2,
  max: 16,
  equipes: false,
  reseau: true,
  playlist: true, // il faut choisir une playlist avant de lancer
  regles: [
    'Choisissez une playlist Deezer : cherchez-la par nom ou collez son lien. Vous pouvez aussi coller une liste de titres.',
    'Chacun son téléphone : écris le titre et l’artiste, les fautes sont acceptées. 1 point pour chacun, et 1 point de plus si tu es le premier.',
    'Un seul téléphone : criez la réponse. On révèle, puis on donne les points à ceux qui ont trouvé.',
    'Une enceinte ou un écouteur partagé, c’est mieux pour les autres passagers.',
  ],

  reglages(r = {}) {
    const p = r.playlist;
    const nb = p && typeof p === 'object' ? entier(p.nb, 0, 2000, 0) : 0;
    return {
      titres: entier(r.titres, 3, Math.max(3, nb || 30), 10), // jamais plus que ce qu'il y a dans la playlist
      duree: entier(r.duree, 10, 30, 30),
      quoi: ['deux', 'titre', 'artiste'].includes(r.quoi) ? r.quoi : 'deux',
      tous: r.tous === true, // le son sort de tous les téléphones
      playlist: p && typeof p === 'object' ? { titre: propre(p.titre, 80), nb } : null,
    };
  },

  creer(joueurs, reglages, ctx) {
    const s = this.reglages(reglages), pistes = ctx.pistes ?? [];
    if (pistes.length < 3) refuser('Choisissez d’abord une playlist.');
    const deja = new Set(ctx.vus ?? []), m = melanger(pistes, ctx.rand);
    const choix = [...m.filter((p) => !deja.has('piste|' + p.id)), ...m.filter((p) => deja.has('piste|' + p.id))].slice(0, s.titres);
    const etat = {
      jeu: 'blind', cle: String(Math.floor(Math.random() * 1e9)), reglages: s, local: !!ctx.local, joueurs: joueurs.map(({ id, nom }) => ({ id, nom })), ordre: joueurs.map((j) => j.id),
      pistes: choix, total: choix.length, vus: [], numero: 0, points: {}, trouves: {}, historique: [], phase: 'pret', fin: null,
    };
    preparer(etat);
    return etat;
  },

  agir(etat, pid, a, ctx) {
    const p = etat.pistes[etat.numero - 1], { quoi } = etat.reglages;
    faire({
      ecouter() {
        if (etat.phase !== 'pret') return;
        if (!etat.local && !ctx.hote) refuser('C’est l’hôte qui lance la musique.');
        etat.phase = 'ecoute';
        etat.fin = etat.local ? null : ctx.maintenant + AVANCE + etat.reglages.duree * 1000;
      },
      repondre() {
        if (etat.phase !== 'ecoute' || !etat.ordre.includes(pid)) refuser('Trop tard, la réponse est affichée.');
        const texte = propre(a.texte, 120), mien = (etat.trouves[pid] ??= {});
        let gagne = false;
        for (const [cle, attendu] of [['titre', titreSimple(p.titre)], ['artiste', p.artiste]]) {
          if ((quoi !== 'deux' && quoi !== cle) || mien[cle] || !estTrouve(texte, attendu)) continue;
          const premier = !Object.values(etat.trouves).some((t) => t[cle]);
          mien[cle] = premier ? 2 : 1;
          etat.points[pid] = (etat.points[pid] ?? 0) + mien[cle];
          gagne = true;
        }
        if (!gagne) refuser('Non, ce n’est pas ça.');
        verifier(etat, ctx);
      },
      reveler() {
        if (etat.phase !== 'ecoute') return;
        if (!etat.local && !ctx.hote) refuser('Seul l’hôte peut révéler.');
        reveler(etat);
      },
      attribuer() { // un seul téléphone : qui a trouvé quoi (re-toucher pour annuler)
        if (etat.phase !== 'resultat' || !etat.local || !['titre', 'artiste'].includes(a.cle)) return;
        for (const q of etat.ordre) {
          if (!etat.trouves[q]?.[a.cle]) continue;
          delete etat.trouves[q][a.cle];
          etat.points[q]--;
          if (q === a.qui) return;
        }
        if (!etat.ordre.includes(a.qui)) return;
        (etat.trouves[a.qui] ??= {})[a.cle] = 1;
        etat.points[a.qui] = (etat.points[a.qui] ?? 0) + 1;
      },
      suivant() { if (etat.phase === 'resultat' && a.numero === etat.numero) preparer(etat); },
      forcer() {
        if (!ctx.hote) refuser('Seul l’hôte peut faire ça.');
        if (etat.phase === 'ecoute' || etat.phase === 'pret') reveler(etat); else if (etat.phase === 'resultat') preparer(etat);
      },
    }, a);
  },

  passage: (etat) => (etat.phase === 'resultat' ? { type: 'suivant', numero: etat.numero } : null),

  tic(etat, ctx) {
    if (etat.phase !== 'ecoute' || etat.local) return false;
    if (ctx.maintenant >= etat.fin) reveler(etat); else verifier(etat, ctx);
    return etat.phase !== 'ecoute';
  },

  arriver(etat, j) { etat.joueurs.push({ id: j.id, nom: j.nom }); etat.ordre.push(j.id); },
  partir(etat, pid) {
    etat.ordre = etat.ordre.filter((p) => p !== pid);
    if (etat.ordre.length < 1) etat.phase = 'fin';
  },

  vue(etat, pid) {
    const { phase, fin, local, joueurs, ordre, numero, total, points, trouves } = etat, p = etat.pistes[numero - 1];
    const { duree, quoi, tous, playlist } = etat.reglages;
    const v = { jeu: 'blind', cle: etat.cle, phase, fin, local, moi: pid, joueurs, ordre, numero, total, points, trouves, duree, quoi, tous, playlist: playlist?.titre };
    if (local) v.piste = p?.id; // la version en ligne passe par le serveur, qui ne dit pas quel morceau c'est
    if (phase === 'resultat') v.reponse = { titre: p.titre, artiste: p.artiste };
    if (phase === 'fin') v.historique = etat.historique;
    return v;
  },
};

/** « Titre (feat. X) - Remastered 2011 » → « Titre ». */
export const titreSimple = (t) => {
  const simple = t.replace(/\s*[([][^)\]]*[)\]]/g, '').replace(/\s+-\s+.*(remaster|live|version|edit|mix|mono|stereo|from|bande).*$/i, '').replace(/\s+(feat|ft)\.?\s.*$/i, '').trim();
  return simple || t;
};

function preparer(etat) {
  etat.fin = null;
  if (etat.numero >= etat.total) { etat.phase = 'fin'; return; }
  etat.numero++;
  etat.trouves = {};
  etat.phase = 'pret';
}

function verifier(etat, ctx) {
  const cles = etat.reglages.quoi === 'deux' ? ['titre', 'artiste'] : [etat.reglages.quoi];
  const la = presents(etat.ordre, ctx);
  if (la.length && la.every((p) => cles.every((c) => etat.trouves[p]?.[c]))) reveler(etat);
}

function reveler(etat) {
  const p = etat.pistes[etat.numero - 1];
  etat.vus.push('piste|' + p.id);
  etat.historique.push({ titre: p.titre, artiste: p.artiste });
  etat.phase = 'resultat';
  etat.fin = null;
}
