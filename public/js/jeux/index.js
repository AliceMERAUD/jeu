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

export const JEUX = { pieges, unique, bus, boite, qui, billet, dix, bingo, blind };
