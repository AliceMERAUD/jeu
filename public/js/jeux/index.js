// Liste des jeux. Pour en ajouter un : même forme que pieges.js, puis une ligne ici et un écran dans ../ecrans.
import { pieges } from './pieges.js';
import { unique } from './unique.js';
import { bus } from './bus.js';
import { boite } from './boite.js';
import { qui } from './qui.js';
import { billet } from './billet.js';
import { dix } from './dix.js';
import { blind } from './blind.js';
import { valise } from './valise.js';
import { bac } from './bac.js';
import { code } from './code.js';
import { imposteur } from './imposteur.js';
import { ia } from './ia.js';
import { cinq } from './cinq.js';
import { arrets } from './arrets.js';
import { reseau } from './reseau.js';
import { meuhte } from './meuhte.js';
import { mouton } from './mouton.js';
import { paroles } from './paroles.js';
import { son } from './son.js';
import { encheresTous } from './encheresduo.js';
import { phares } from './phares.js';
import { encheres } from './encheres.js';
import { dernier } from './dernier.js';

/** Les jeux qui tournent en fond pendant tout le trajet, à côté des autres : pour nommer un commentaire ou une proposition. */
export const FONDS = {
  trajet: { id: 'trajet', nom: 'Le pari du trajet' },
  killer: { id: 'killer', nom: 'Le killer du bus' },
  bingo: { id: 'bingo', nom: 'Bingo de la fenêtre', ajouts: { quoi: 'chose à voir', exemple: 'La voiture de ma tante' } },
};
export const JEUX = { pieges, unique, bac, imposteur, boite, billet, bus, cinq, arrets, reseau, phares, encheres: encheresTous, dernier, ia, code, qui, dix, valise, blind, son, paroles, mouton, meuhte };
/** L'ordre des familles dans les menus. */
export const FAMILLES = ['Ambiance', 'Bluff', 'Mots', 'Réflexion'];

/** Peut-on y jouer à nb ? Sens interdit se joue aussi à deux, autrement. */
export const jouable = (jeu, nb) => (nb >= jeu.min && nb <= jeu.max) || (!!jeu.duo && nb === 2);
/** Le jeu tel qu'on le joue à ce nombre : à deux, Sens interdit a ses propres règles et sa propre animation. */
export const selon = (jeu, nb) => (jeu?.duo && nb === 2 ? { ...jeu, ...jeu.duo } : jeu?.grand && nb >= jeu.grand.des ? { ...jeu, ...jeu.grand } : jeu);
/** Sur un seul téléphone, certains jeux ont moins de place (Les enchères : le duo se joue chacun son téléphone). */
/** Jeux qu'on ne propose pas sur un seul téléphone (ils se jouent chacun sur le sien). */
export const PAS_EN_LOCAL = new Set(['ia', 'dernier', 'code', 'phares', 'cinq', 'reseau', 'encheres', 'imposteur']);
export const surUnTelephone = (jeu) => !jeu.enLigne && !PAS_EN_LOCAL.has(jeu.id);
export const jouableLocal = (jeu, nb) => jouable(jeu, nb) && surUnTelephone(jeu) && !(jeu.maxLocal && nb > jeu.maxLocal);
export const combien = (jeu) => (jeu.duo ? `2 joueurs, ou ${jeu.min} à ${jeu.max}` : `${jeu.min} à ${jeu.max} joueurs`);

/** Tous les sujets possibles d'un commentaire. */
export const SUJETS = { ...JEUX, ...FONDS };

/** Faut-il choisir une playlist avant de lancer ? (le blind test toujours, les paroles avec une playlist Deezer) */
export const besoinPlaylist = (jeu, r) => (typeof jeu.playlist === 'function' ? jeu.playlist(r ?? {}) : !!jeu.playlist) && !r?.playlist;
