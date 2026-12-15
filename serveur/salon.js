// Un salon = un groupe d'amis, un code à 4 lettres, et la partie en cours. Aucune dépendance au réseau ici.
import { randomBytes, randomInt } from 'node:crypto';
import { JEUX } from '../public/js/jeux/index.js';
import { refuser, melanger } from '../public/js/jeux/commun.js';
import { propre } from '../public/js/jeux/texte.js';

const LETTRES = 'ABCDEFGHJKLMNPRSTUVWXYZ'; // sans I, O, Q : faciles à confondre
export const GRACE = 30_000; // un tunnel, ça arrive : on attend 30 s avant de considérer quelqu'un absent
const MAX_JOUEURS = 16;

export const nouveauCode = (pris) => {
  for (;;) {
    const code = Array.from({ length: 4 }, () => LETTRES[randomInt(LETTRES.length)]).join('');
    if (!pris.has(code)) return code;
  }
};

export class Salon {
  constructor(code, horloge = Date.now) {
    Object.assign(this, { code, horloge, joueurs: [], hote: null, choix: 'pieges', partie: null, vus: [], suivant: 1, pistes: [] });
    this.reglages = Object.fromEntries(Object.values(JEUX).map((j) => [j.id, j.reglages()]));
    this.nomsEquipes = ['Côté fenêtre', 'Côté couloir'];
    this.activite = horloge();
  }

  get jeu() { return JEUX[this.choix]; }

  ctx(joueur) {
    const maintenant = this.horloge();
    return {
      maintenant,
      hote: joueur?.id === this.hote,
      enLigne: new Set(this.joueurs.filter((j) => j.connecte || maintenant - j.vu < GRACE).map((j) => j.id)),
      vus: this.vus,
      nomsEquipes: this.nomsEquipes,
      pistes: this.pistes,
    };
  }

  entrer(nom, jeton) {
    this.activite = this.horloge();
    const connu = jeton && this.joueurs.find((j) => j.jeton === jeton);
    if (connu) {
      connu.connecte = true;
      return connu;
    }
    nom = propre(nom, 16) || refuser('Écris ton prénom pour entrer.');
    if (this.joueurs.length >= MAX_JOUEURS) refuser('Ce salon est complet (16 joueurs).');
    const pris = new Set(this.joueurs.map((j) => j.nom.toLowerCase()));
    let unique = nom;
    for (let n = 2; pris.has(unique.toLowerCase()); n++) unique = `${nom} ${n}`;
    const nb = (e) => this.joueurs.filter((j) => j.equipe === e).length;
    const joueur = {
      id: 'j' + this.suivant++, nom: unique, jeton: randomBytes(16).toString('hex'),
      equipe: nb(0) <= nb(1) ? 0 : 1, connecte: true, vu: this.horloge(),
    };
    this.joueurs.push(joueur);
    this.hote ??= joueur.id;
    if (this.partie && this.partie.phase !== 'fin') {
      const e = this.jeu.arriver(this.partie, { ...joueur, equipe: undefined });
      if (e !== undefined) joueur.equipe = e;
    }
    return joueur;
  }

  deconnecter(joueur) {
    joueur.connecte = false;
    joueur.vu = this.activite = this.horloge();
  }

  retirer(id) {
    this.joueurs = this.joueurs.filter((j) => j.id !== id);
    if (this.partie) this.jeu.partir(this.partie, id, this.ctx());
    if (this.hote === id) this.hote = (this.joueurs.find((j) => j.connecte) ?? this.joueurs[0])?.id ?? null;
  }

  /** Actions du salon (hors jeu). */
  agir(joueur, a) {
    const hote = () => { if (joueur.id !== this.hote) refuser('Seul l’hôte du salon peut faire ça.'); };
    const attente = () => { if (this.partie) refuser('La partie est déjà lancée.'); };
    switch (a?.type) {
      case 'quitter': return this.retirer(joueur.id);
      case 'exclure': hote(); if (a.id !== joueur.id) this.retirer(a.id); return;
      case 'hote': hote(); if (this.joueurs.some((j) => j.id === a.id)) this.hote = a.id; return;
      case 'choisir': hote(); attente(); if (Object.hasOwn(JEUX, a.jeu)) this.choix = a.jeu; return;
      case 'regler': hote(); attente(); {
        const avant = this.reglages[this.choix];
        this.reglages[this.choix] = this.jeu.reglages({ ...avant, ...a.reglages, playlist: avant.playlist }); // la playlist passe par poserPlaylist
        return;
      }
      case 'ajouter': { // tout le monde peut proposer une question, une destination…
        attente();
        if (!this.jeu.ajouts) refuser('Ce jeu ne prend pas d’ajouts.');
        const texte = propre(a.texte, 140), avant = this.reglages[this.choix];
        if (texte.length < 3) refuser('Écris quelque chose d’abord.');
        this.reglages[this.choix] = this.jeu.reglages({ ...avant, perso: [...avant.perso, texte] });
        if (this.reglages[this.choix].perso.length === avant.perso.length) refuser('Déjà dans la liste, ou la liste est pleine.');
        return;
      }
      case 'equipe': {
        attente();
        if (a.id && a.id !== joueur.id) hote();
        const j = this.joueurs.find((x) => x.id === (a.id ?? joueur.id));
        if (j) j.equipe = a.equipe === 1 ? 1 : 0;
        return;
      }
      case 'melanger': hote(); attente(); melanger(this.joueurs).forEach((j, i) => { j.equipe = i % 2; }); return;
      case 'lancer': hote(); attente(); return this.lancer();
      case 'retour': hote(); this.memoriser(); this.partie = null; return;
      case 'rejouer': hote(); if (this.partie?.phase !== 'fin') return; this.memoriser(); this.partie = null; return this.lancer();
      default: refuser('Action inconnue.');
    }
  }

  poserPlaylist({ titre, nb, pistes }) {
    this.pistes = pistes;
    this.reglages.blind = JEUX.blind.reglages({ ...this.reglages.blind, playlist: { titre, nb } });
  }

  lancer() {
    const presents = this.joueurs.filter((j) => j.connecte);
    if (presents.length < this.jeu.min) refuser(`Il faut au moins ${this.jeu.min} joueurs connectés.`);
    if (presents.length > this.jeu.max) refuser(`${this.jeu.max} joueurs au maximum pour ce jeu.`);
    this.partie = this.jeu.creer(this.jeu.ordreFixe ? presents : melanger(presents), this.reglages[this.choix], this.ctx());
    for (const j of this.joueurs) if (!j.connecte) this.jeu.arriver(this.partie, j); // ils reprendront en route
  }

  memoriser() {
    if (this.partie) this.vus = [...new Set([...this.vus, ...this.partie.vus])].slice(-1500);
  }

  jouer(joueur, action) {
    if (!this.partie) refuser('La partie n’est pas lancée.');
    this.activite = this.horloge();
    this.jeu.agir(this.partie, joueur.id, action, this.ctx(joueur));
  }

  /** Fait avancer les chronos. Renvoie vrai s'il y a du neuf à envoyer. */
  tic() {
    let neuf = false;
    const hote = this.joueurs.find((j) => j.id === this.hote);
    if (hote && !hote.connecte && this.horloge() - hote.vu > GRACE) {
      const autre = this.joueurs.find((j) => j.connecte);
      if (autre) { this.hote = autre.id; neuf = true; }
    }
    if (this.partie && this.partie.phase !== 'fin' && this.jeu.tic(this.partie, this.ctx())) neuf = true;
    return neuf;
  }

  vue(joueur) {
    const r = this.reglages[this.choix], hote = joueur.id === this.hote;
    return {
      t: 'etat',
      maintenant: this.horloge(),
      salon: {
        code: this.code, hote: this.hote, moi: joueur.id, choix: this.choix, nomsEquipes: this.nomsEquipes,
        // Les ajouts restent une surprise : seul l'hôte les voit en entier.
        reglages: r.perso && !hote ? { ...r, perso: [], nbPerso: r.perso.length } : r,
        joueurs: this.joueurs.map(({ id, nom, equipe, connecte }) => ({ id, nom, equipe, connecte })),
      },
      partie: this.partie ? this.jeu.vue(this.partie, joueur.id) : null,
    };
  }
}
