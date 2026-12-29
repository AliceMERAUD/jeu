// Un salon = un groupe d'amis, un code à 4 lettres, et la partie en cours. Aucune dépendance au réseau ici.
import { miniDe } from '../public/js/jeux/minis.js';
import { randomBytes, randomInt } from 'node:crypto';
import { JEUX } from '../public/js/jeux/index.js';
import { refuser, melanger } from '../public/js/jeux/commun.js';
import { propre } from '../public/js/jeux/texte.js';
import { agirTrajet, creerTrajet, fermerProchain, reglerProchain, reprendreTrajet, rouvrirProchain, ticTrajet } from '../public/js/jeux/trajet.js';
import { agirKiller, creerKiller, partirKiller, reprendreKiller, ticKiller, vueKiller } from '../public/js/jeux/killer.js';
import { ouvrir, sceller } from './sceau.js';
import { lirePalmares } from '../public/js/jeux/palmares.js';
import { agirBingo, creerBingo, partirBingo, photosUtiles, reprendreBingo, ticBingo, vueBingo } from '../public/js/jeux/bingo.js';

const LETTRES = 'ABCDEFGHJKLMNPRSTUVWXYZ'; // sans I, O, Q : faciles à confondre
export const GRACE = 30_000; // un tunnel, ça arrive : on attend 30 s avant de considérer quelqu'un absent
const MAX_JOUEURS = 16;
const MAX_PHOTOS = 150;
const MAX_MESSAGES = 80;
export const MAX_ROBOTS = 3;
const NOMS_ROBOTS = ['Robot Bip', 'Robot Zou', 'Robot Clic'];
/** Pour passer à la suite, il faut tout le monde. Après 30 s d'attente, la moitié suffit. */
export const ATTENTE = 30_000;
export const OUBLI_PHOTOS = 10 * 60_000; // après la fin de la partie, ou si tout le monde est parti

export const nouveauCode = (pris) => {
  for (;;) {
    const code = Array.from({ length: 4 }, () => LETTRES[randomInt(LETTRES.length)]).join('');
    if (!pris.has(code)) return code;
  }
};

export class Salon {
  constructor(code, horloge = Date.now) {
    Object.assign(this, { code, horloge, joueurs: [], hote: null, choix: 'pieges', partie: null, vus: [], suivant: 1, pistes: [], photos: new Map(), trajet: null, avances: null, votes: {}, killer: null, bingo: null, versionKiller: 0, pret: null, chat: true, messages: [], seqChat: 0, robots: false }); // robots : salon créé depuis /bot, l'hôte peut ajouter des robots // messages : en mémoire seulement, effacés avec le salon // votes : joueur → jeu qu'il aimerait
    this.reglages = Object.fromEntries(Object.values(JEUX).map((j) => [j.id, j.reglages()]));
    this.palmares = { victoires: {}, parties: 0, quand: 0 }; // victoires : joueur → parties gagnées dans ce salon
    this.anciens = {}; // prénom → victoires de ceux qui sont partis, s'ils reviennent
    this.nomsEquipes = ['Côté fenêtre', 'Côté couloir'];
    this.activite = this.cree = horloge();
    this.noter = () => {}; // les chiffres de l'espace admin : branché par le serveur
  }

  get jeu() { return JEUX[this.choix]; }

  ctx(joueur) {
    const maintenant = this.horloge();
    return {
      maintenant,
      hote: joueur?.id === this.hote,
      enLigne: new Set(this.joueurs.filter((j) => j.connecte || maintenant - j.vu < GRACE).map((j) => j.id)),
      robots: new Set(this.joueurs.filter((j) => j.robot).map((j) => j.id)),
      vus: this.vus,
      nomsEquipes: this.nomsEquipes,
      pistes: this.pistes,
    };
  }

  entrer(nom, jeton) {
    this.activite = this.horloge();
    let connu = jeton && this.joueurs.find((j) => j.jeton === jeton);
    // Salon relancé après une coupure du serveur : on retrouve sa place par son prénom.
    const libre = !connu && this.joueurs.find((j) => !j.jeton && j.nom.toLowerCase() === propre(nom, 16).toLowerCase());
    if (libre) { libre.jeton = randomBytes(16).toString('hex'); connu = libre; }
    if (connu) {
      this.hote ??= connu.id;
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
    const cle = unique.toLowerCase();
    if (Object.hasOwn(this.anciens, cle)) { this.palmares.victoires[joueur.id] = this.anciens[cle]; delete this.anciens[cle]; }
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
    const avant = this.partie?.phase, parti = this.joueurs.find((j) => j.id === id), gagnees = this.palmares.victoires[id];
    this.joueurs = this.joueurs.filter((j) => j.id !== id);
    if (parti && gagnees) this.anciens[parti.nom.toLowerCase()] = gagnees;
    delete this.palmares.victoires[id];
    delete this.votes[id];
    if (this.partie) this.jeu.partir(this.partie, id, this.ctx());
    if (this.killer) { partirKiller(this.killer, id, this.ctxTrajet()); this.versionKiller++; }
    if (this.bingo) { partirBingo(this.bingo, id, this.ctxTrajet()); this.effacerPhotos(); this.versionKiller++; }
    this.suivreFin(avant);
    if (this.hote === id) this.hote = (this.joueurs.find((j) => j.connecte && !j.robot) ?? this.joueurs.find((j) => !j.robot))?.id ?? null; // un robot n'est jamais l'hôte
  }

  /** Actions du salon (hors jeu). */
  agir(joueur, a) {
    try { return this.faire(joueur, a); } finally { this.effacerPhotos(); }
  }

  faire(joueur, a) {
    const hote = () => { if (joueur.id !== this.hote) refuser('Seul l’hôte du salon peut faire ça.'); };
    const attente = () => { if (this.partie) refuser('La partie est déjà lancée.'); };
    switch (a?.type) {
      case 'quitter': return this.retirer(joueur.id);
      case 'exclure': hote(); if (a.id !== joueur.id) this.retirer(a.id); return;
      case 'hote': hote(); if (this.joueurs.some((j) => j.id === a.id)) this.hote = a.id; return;
      case 'choisir': hote(); attente(); if (Object.hasOwn(JEUX, a.jeu)) this.choix = a.jeu; return;
      case 'voter': // tout le monde dit ce qu'il a envie de faire, l'hôte tranche
        attente();
        if (!Object.hasOwn(JEUX, a.jeu)) return;
        if (this.votes[joueur.id] === a.jeu) delete this.votes[joueur.id]; else { this.votes[joueur.id] = a.jeu; this.noter('vote', a.jeu); }
        return;
      case 'regler': hote(); if (this.partie?.phase !== 'fin') attente(); { // réglable aussi avant de rejouer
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
      case 'chat': hote(); this.chat = a.ouvert === true; return;
      case 'robot': { // un robot de plus (salon créé depuis /bot)
        hote(); attente();
        if (!this.robots) refuser('Les robots, c’est sur la version /bot du site.');
        if (this.joueurs.filter((j) => j.robot).length >= MAX_ROBOTS) refuser(`${MAX_ROBOTS} robots au plus.`);
        if (this.joueurs.length >= MAX_JOUEURS) refuser('Ce salon est complet (16 joueurs).');
        const nb = (e) => this.joueurs.filter((j) => j.equipe === e).length;
        const r = { id: 'r' + this.suivant++, nom: NOMS_ROBOTS.find((n) => !this.joueurs.some((j) => j.nom === n)), robot: true, connecte: true, vu: this.horloge(), equipe: nb(0) <= nb(1) ? 0 : 1, prochain: 0, memo: {} };
        this.joueurs.push(r);
        return;
      }
      case 'melanger': hote(); attente(); melanger(this.joueurs).forEach((j, i) => { j.equipe = i % 2; }); return;
      case 'lancer': hote(); attente();
        if (this.joueurs.some((j) => j.robot) && !this.jeu.robot) refuser('Ce jeu ne se joue pas encore avec des robots : choisis un jeu marqué « avec robots », ou enlève les robots.');
        return this.lancer();
      case 'retour': hote(); this.memoriser(); this.partie = null; if (this.trajet) rouvrirProchain(this.trajet); return;
      case 'rejouer': hote(); if (this.partie?.phase !== 'fin') return; {
        const finie = this.partie;
        this.memoriser(); this.partie = null;
        try { return this.lancer(); } catch (e) { this.partie = finie; throw e; } // il manque du monde, par exemple : on garde l'écran de fin
      }
      default: refuser('Action inconnue.');
    }
  }

  /** Coche une case du bingo avec une photo. Les photos ne vivent qu'ici, en mémoire : jamais sur un disque. */
  ajouterPhoto(joueur, i, octets) {
    const b = this.bingo;
    if (!b || b.fini) refuser('Le bingo est fini, la photo n’a pas été gardée.');
    if (b.reglages.photos === 'non') refuser('Les photos sont désactivées pour ce bingo.');
    if (this.photos.size >= MAX_PHOTOS) refuser('Il y a déjà beaucoup de photos dans ce bingo. Supprimes-en une.');
    if (b.coches[joueur.id]?.includes(i)) refuser('Cette case est déjà cochée.');
    const id = randomBytes(16).toString('hex'); // impossible à deviner
    this.photos.set(id, octets);
    try { agirBingo(b, joueur.id, { type: 'cocher', i, photo: id }, this.ctxTrajet(joueur)); this.versionKiller++; } finally { this.effacerPhotos(); }
    this.activite = this.horloge();
  }

  /** Efface toute photo qui ne sert plus : case décochée, photo supprimée, joueur parti, bingo fini depuis longtemps. */
  effacerPhotos() {
    if (!this.photos.size) return;
    const utiles = photosUtiles(this.bingo);
    for (const id of this.photos.keys()) if (!utiles.has(id)) this.photos.delete(id);
  }

  poserPlaylist({ titre, nb, pistes }) {
    this.pistes = pistes;
    for (const id of ['blind', 'paroles']) this.reglages[id] = JEUX[id].reglages({ ...this.reglages[id], playlist: { titre, nb } }); // la même playlist pour les deux jeux
  }

  lancer() {
    const presents = this.joueurs.filter((j) => j.connecte);
    if (presents.length < this.jeu.min && !(this.jeu.duo && presents.length === 2)) refuser(this.jeu.duo ? `Il faut 2 joueurs, ou au moins ${this.jeu.min}.` : `Il faut au moins ${this.jeu.min} joueurs connectés.`);
    if (presents.length > this.jeu.max) refuser(`${this.jeu.max} joueurs au maximum pour ce jeu.`);
    this.partie = this.jeu.creer(this.jeu.ordreFixe ? presents : melanger(presents), this.reglages[this.choix], this.ctx());
    this.noter('lance', this.choix, presents.length);
    this.votes = {};
    if (this.trajet && !this.jeu.coop) fermerProchain(this.trajet); // les jeux où l'on gagne tous ensemble ne comptent pas
    for (const j of this.joueurs) if (!j.connecte) this.jeu.arriver(this.partie, j); // ils reprendront en route
  }

  memoriser() {
    if (this.partie) this.vus = [...new Set([...this.vus, ...(this.partie.vus ?? [])])].slice(-1500); // un jeu sans liste de déjà-vus ne bloque rien
  }

  jouer(joueur, action) {
    if (!this.partie) refuser('La partie n’est pas lancée.');
    this.activite = this.horloge();
    if (action) delete action.photo; // une photo passe toujours par ajouterPhoto
    const p = this.passage();
    if (p && action?.type === p.action.type) return this.etrePret(joueur, action, p);
    this.appliquer(joueur, action);
  }

  appliquer(joueur, action) {
    const avant = this.partie.phase;
    this.jeu.agir(this.partie, joueur.id, action, this.ctx(joueur));
    this.suivreFin(avant);
    this.effacerPhotos();
  }

  /** Un message pour tout le salon. On ne renvoie que lui, pas tout l'état. */
  ecrire(joueur, texte) {
    if (!this.chat) refuser('L’hôte a fermé le chat.');
    texte = propre(texte, 200) || refuser('Écris un message d’abord.');
    const quand = this.horloge();
    if (this.messages.filter((m) => m.de === joueur.id && quand - m.quand < 5000).length >= 5) refuser('Doucement ! Attends quelques secondes.');
    const m = { n: ++this.seqChat, de: joueur.id, nom: joueur.nom, texte, quand };
    this.messages = [...this.messages, m].slice(-MAX_MESSAGES);
    this.activite = quand;
    return m;
  }

  // ————— Passer à la suite ensemble : personne ne coupe la lecture des autres —————
  /** Où en est le passage : qui on attend, qui a déjà fini. null si l'étape ne se passe pas ensemble. */
  passage() {
    const brut = this.partie && this.jeu.passage?.(this.partie);
    if (!brut) return null;
    const { qui, ...action } = brut, cle = JSON.stringify(action), attendus = this.joueurs.filter((j) => j.connecte && (!qui || qui.includes(j.id)));
    if (this.pret?.partie !== this.partie || this.pret.cle !== cle) this.pret = { partie: this.partie, cle, qui: [], depuis: null };
    return { action, attendus, prets: attendus.filter((j) => this.pret.qui.includes(j.id)) };
  }

  etrePret(joueur, action, p) {
    if (Object.keys(p.action).some((k) => k in action && action[k] !== p.action[k])) return; // appui en retard, pour l'étape d'avant
    if (!p.attendus.includes(joueur) || this.pret.qui.includes(joueur.id)) return;
    this.pret.qui.push(joueur.id);
    this.pret.depuis ??= this.horloge();
    this.jeu.pret?.(this.partie, joueur.id); // le jeu peut réagir (Petit bac : il voit les prénoms)
    this.passerSiPret();
  }

  passerSiPret() {
    const p = this.passage();
    if (!p?.prets.length) return false;
    const assez = this.horloge() - this.pret.depuis >= ATTENTE ? Math.ceil(p.attendus.length / 2) : p.attendus.length;
    if (p.prets.length < assez) return false;
    this.pret = null; // si le jeu refuse (il manque du monde…), on recommence l'attente
    this.appliquer(p.prets.at(-1), { ...p.action });
    return true;
  }

  /** Avancée dans le mini-jeu en cours : un chiffre, juste pour l'affichage. Ça ne compte pas dans le score. Rien ne sort d'un mini-jeu discret. */
  avancer(joueur, m) {
    const p = this.partie, n = Number(m.n);
    if (p?.jeu !== 'imposteur' || p.phase !== 'jeu' || !p.depart || m.manche !== p.manche || !p.ordre.includes(joueur.id) || m.n == null || !Number.isFinite(n) || miniDe(p.mini).discret) return;
    if (this.avances?.partie !== p || this.avances.manche !== p.manche) this.avances = { partie: p, manche: p.manche, j: {} };
    this.avances.j[joueur.id] = [Math.round(Math.min(1000, Math.max(-50, n)))];
    this.avances.neuf = true;
  }

  /** Ce qu'il faut envoyer à tous depuis la dernière fois, ou null. Envoyé à part : bien plus léger que l'état complet. */
  nouvellesAvances() {
    const a = this.avances;
    if (!a?.neuf || a.partie !== this.partie || a.manche !== this.partie.manche || this.partie.phase !== 'jeu') return null;
    a.neuf = false;
    return { t: 'avances', manche: a.manche, j: a.j };
  }

  // ————— Le pari du trajet, à côté de la partie en cours —————
  ctxTrajet(joueur) { return { maintenant: this.horloge(), hote: joueur?.id === this.hote, joueurs: this.joueurs.map(({ id, nom }) => ({ id, nom })) }; }

  parier(joueur, a) {
    this.activite = this.horloge();
    const ctx = this.ctxTrajet(joueur);
    if (a?.type === 'demarrer') {
      if (joueur.id !== this.hote) refuser('C’est l’hôte qui lance le pari du trajet.');
      if (this.trajet && !this.trajet.fini) refuser('Le pari du trajet est déjà lancé.');
      this.trajet = creerTrajet(a, ctx);
      return;
    }
    if (!this.trajet) refuser('Le pari du trajet n’est pas lancé.');
    agirTrajet(this.trajet, joueur.id, a, ctx);
  }

  // ————— Le killer, lui aussi à côté de la partie en cours —————
  tuer(joueur, a) {
    this.activite = this.horloge();
    const ctx = this.ctxTrajet(joueur);
    if (a?.type === 'demarrer') {
      if (!ctx.hote) refuser('C’est l’hôte qui lance le killer.');
      if (this.killer && !this.killer.fini) refuser('Le killer est déjà lancé.');
      this.killer = creerKiller(a.reglages, { ...ctx, joueurs: this.joueurs.filter((j) => j.connecte) });
    } else {
      if (!this.killer) refuser('Le killer n’est pas lancé.');
      agirKiller(this.killer, joueur.id, a, ctx);
    }
    this.versionKiller++;
  }

  // ————— Le bingo de la fenêtre, lui aussi à côté de la partie en cours —————
  cocher(joueur, a) {
    this.activite = this.horloge();
    const ctx = this.ctxTrajet(joueur);
    if (a) delete a.photo; // une photo passe toujours par ajouterPhoto
    if (a?.type === 'demarrer') {
      if (!ctx.hote) refuser('C’est l’hôte qui lance le bingo.');
      if (this.bingo && !this.bingo.fini) refuser('Le bingo est déjà lancé.');
      this.bingo = creerBingo(a.reglages, { ...ctx, joueurs: this.joueurs.filter((j) => j.connecte) });
      this.photos.clear();
    } else {
      if (!this.bingo) refuser('Le bingo n’est pas lancé.');
      agirBingo(this.bingo, joueur.id, a ?? {}, ctx);
      this.effacerPhotos();
    }
    this.versionKiller++;
  }

  /** Copie illisible du killer et du bingo (sans les photos), à garder sur les téléphones pour survivre à un arrêt du serveur. */
  copieKiller() {
    const k = this.killer && !this.killer.fini ? this.killer : null, b = this.bingo && !this.bingo.fini ? { ...this.bingo, photos: {} } : null;
    if (!k && !b) return null;
    if (this.sceau?.version !== this.versionKiller) this.sceau = { version: this.versionKiller, texte: sceller({ code: this.code, killer: k, bingo: b }) };
    return this.sceau.texte;
  }

  /** Une partie vient de finir : le classement du salon avance, et « Qui gagne la prochaine partie ? » se règle tout seul. */
  suivreFin(avant) {
    if (!this.partie || avant === 'fin' || this.partie.phase !== 'fin') return;
    if (this.notee !== this.partie) { this.notee = this.partie; this.noter('fin', this.choix); }
    const g = this.jeu.vainqueurs(this.partie), p = this.palmares; // rien pour les jeux où l'on gagne tous ensemble
    if (g?.length && this.comptee !== this.partie) {
      this.comptee = this.partie;
      for (const { id } of this.joueurs) if (g.includes(id)) p.victoires[id] = (p.victoires[id] ?? 0) + 1;
      p.parties++; p.quand = this.horloge();
    }
    if (!this.trajet) return;
    if (g?.length) reglerProchain(this.trajet, g, this.jeu.nom, this.ctxTrajet()); else rouvrirProchain(this.trajet);
  }

  /** Recrée un salon à partir de la copie gardée sur un téléphone (le serveur gratuit s'endort et oublie tout). */
  static restaurer(code, s, horloge = Date.now) {
    const lu = reprendreTrajet(s?.trajet), trajet = lu && !lu.fini && horloge() - lu.depart <= 48 * 3600_000 ? lu : null, scelle = s?.sceau ? ouvrir(s.sceau) : null;
    const frais = (x) => (scelle?.code === code && x && horloge() - x.depart <= 48 * 3600_000 ? x : null), killer = frais(scelle?.killer), bingo = frais(scelle?.bingo), joueurs = Array.isArray(s?.joueurs) ? s.joueurs.slice(0, MAX_JOUEURS) : [];
    const palmares = lirePalmares(s?.palmares, horloge());
    if ((!trajet && !killer && !bingo && !palmares) || !joueurs.length) return null;
    const salon = new Salon(code, horloge);
    salon.trajet = trajet;
    for (const j of joueurs) {
      const id = /^j\d{1,4}$/.test(j.id) ? j.id : null, nom = propre(j.nom, 16);
      if (id && nom && !salon.joueurs.some((x) => x.id === id || x.nom === nom)) salon.joueurs.push({ id, nom, jeton: null, equipe: j.equipe === 1 ? 1 : 0, connecte: false, vu: horloge() });
    }
    if (palmares) salon.palmares = { ...palmares, victoires: Object.fromEntries(Object.entries(palmares.victoires).filter(([id]) => salon.joueurs.some((j) => j.id === id))) };
    salon.suivant = 1 + Math.max(0, ...salon.joueurs.map((j) => Number(j.id.slice(1))));
    if (salon.joueurs.some((j) => j.id === s.hote)) salon.hote = s.hote; // s'il ne revient pas dans les 30 s, un autre prend le relais
    if (trajet) rouvrirProchain(trajet);
    if (killer) { salon.killer = reprendreKiller(killer, salon.joueurs.map((j) => j.id), salon.ctxTrajet()); salon.versionKiller = 1; }
    if (bingo) { salon.bingo = reprendreBingo(bingo, salon.joueurs.map((j) => j.id), salon.ctxTrajet()); salon.versionKiller = 1; }
    return salon;
  }

  /** Fait avancer les chronos. Renvoie vrai s'il y a du neuf à envoyer. */
  tic() {
    let neuf = false;
    const hote = this.joueurs.find((j) => j.id === this.hote);
    if (hote && !hote.connecte && this.horloge() - hote.vu > GRACE) {
      const autre = this.joueurs.find((j) => j.connecte && !j.robot);
      if (autre) { this.hote = autre.id; neuf = true; }
    }
    const avant = this.partie?.phase;
    if (this.partie && avant !== 'fin' && this.jeu.tic(this.partie, this.ctx())) { neuf = true; this.suivreFin(avant); }
    try { if (this.partie && this.passerSiPret()) neuf = true; } catch { neuf = true; }
    if (this.jouerRobots()) { neuf = true; this.suivreFin(avant); }
    if (this.trajet && ticTrajet(this.trajet, this.horloge())) neuf = true;
    if (this.killer && ticKiller(this.killer, this.ctxTrajet())) { neuf = true; this.versionKiller++; }
    if (this.bingo && ticBingo(this.bingo, this.ctxTrajet())) { neuf = true; this.versionKiller++; }
    if (this.photos.size) {
      const t = this.horloge(), seuls = !this.joueurs.some((j) => j.connecte && !j.robot);
      if (!this.bingo || this.bingo.fini) this.finie ??= t; else this.finie = null;
      if ((this.finie != null && t - this.finie > OUBLI_PHOTOS) || (seuls && t - this.activite > OUBLI_PHOTOS)) {
        if (this.bingo) this.bingo.photos = {};
        this.photos.clear();
        neuf = true;
      }
    } else this.finie = null;
    return neuf;
  }

  /** Les robots jouent, chacun à son rythme (1 à 3 s entre deux actions), seulement si une vraie personne est là. */
  jouerRobots() {
    const t = this.horloge(), robots = this.joueurs.filter((j) => j.robot);
    if (!robots.length || !this.partie || this.partie.phase === 'fin') return false;
    if (!this.joueurs.some((j) => !j.robot && (j.connecte || t - j.vu < GRACE))) return false; // personne : on ne fait pas vivre le salon
    let neuf = false;
    for (const r of robots) {
      if (!this.partie || this.partie.phase === 'fin' || t < r.prochain) continue;
      let a = null;
      try { a = this.jeu.robot?.(this.partie, r.id, Math.random, this.ctx(r), (r.memo ??= {})) ?? null; } catch { a = null; }
      if (!a) { const p = this.passage(); if (p && p.attendus.includes(r) && !this.pret.qui.includes(r.id)) a = { ...p.action }; } // « suivant » : il est prêt
      if (!a) continue;
      r.prochain = t + 1000 + Math.random() * 2000;
      try { this.jouer(r, a); neuf = true; } catch { /* refusé : il réessaiera */ }
    }
    return neuf;
  }

  vuePassage() {
    const p = this.passage();
    return p && { passage: { prets: p.prets.map((j) => j.id), attendus: p.attendus.map((j) => j.id), moitie: this.pret.depuis === null ? null : this.pret.depuis + ATTENTE } };
  }

  vue(joueur) {
    const hote = joueur.id === this.hote, r = { ...this.reglages[this.choix] };
    if (r.sans && (!hote || this.partie)) r.sans = []; // longue liste d'idées décochées : seul l'hôte en a besoin, et seulement pour régler
    return {
      t: 'etat',
      maintenant: this.horloge(),
      salon: {
        code: this.code, hote: this.hote, moi: joueur.id, choix: this.choix, robots: this.robots, votes: this.partie ? {} : this.votes, chat: this.chat, nomsEquipes: this.nomsEquipes, palmares: this.palmares,
        // Les ajouts restent une surprise : seul l'hôte les voit en entier.
        reglages: r.perso && !hote ? { ...r, perso: [], nbPerso: r.perso.length } : r,
        joueurs: this.joueurs.map(({ id, nom, equipe, connecte, robot }) => ({ id, nom, equipe, connecte, ...(robot && { robot: true }) })),
      },
      trajet: this.trajet,
      killer: this.killer ? vueKiller(this.killer, joueur.id) : null,
      bingo: this.bingo ? vueBingo(this.bingo, joueur.id) : null,
      partie: this.partie ? { ...this.jeu.vue(this.partie, joueur.id), ...this.vuePassage() } : null,
    };
  }
}
