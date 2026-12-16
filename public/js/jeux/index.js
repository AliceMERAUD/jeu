// Liste des jeux. Pour en ajouter un : même forme que pieges.js, puis une ligne ici et un écran dans ../ecrans.
import { pieges } from './pieges.js';
import { unique } from './unique.js';
import { bus } from './bus.js';
import { boite } from './boite.js';
import { qui } from './qui.js';
import { billet } from './billet.js';
import { dix } from './dix.js';
import { bingo } from './bingo.js';
import { blind } from './blind.js';
import { valise } from './valise.js';
import { bac } from './bac.js';
import { code } from './code.js';
import { imposteur } from './imposteur.js';
import { ia } from './ia.js';
import { cinq } from './cinq.js';

export const JEUX = { pieges, unique, bac, imposteur, boite, billet, bus, cinq, ia, code, qui, dix, valise, bingo, blind };
/** L'ordre des familles dans les menus. */
export const FAMILLES = ['Ambiance', 'Bluff', 'Mots', 'Réflexion'];
