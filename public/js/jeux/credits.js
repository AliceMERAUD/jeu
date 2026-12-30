// Les crédits : de quel jeu s'inspire chaque jeu du bus. Affiché sur chaque fiche et sur la page Crédits.
export const CREATRICE = 'Alice';
export const GITHUB = 'https://github.com/AliceMERAUD', CODE = 'https://github.com/AliceMERAUD/jeu';
/** L'hébergeur du site (mentions légales) : à changer si le site déménage. */
export const HEBERGEUR = 'Render Services, Inc., 525 Brannan Street, Suite 300, San Francisco, CA 94107, États-Unis (render.com)';

/** id du jeu → { jeu (le jeu d'origine), par (auteurs, si on les connaît), chez (éditeur, année), avant (« le jeu de l’imposteur de ») } ou { libre: 'jeu traditionnel' | 'idée originale' }. */
export const CREDITS = {
  pieges: { jeu: 'Trapwords', par: 'Jan Březina, Martin Hrabálek et Michal Požárek', chez: 'Czech Games Edition', aussi: 'À deux, d’après Codenames Duet, de Scott Eaton et Vlaada Chvátil (Czech Games Edition, 2017).' },
  unique: { jeu: 'Just One', par: 'Ludovic Roudy et Bruno Sautter', chez: 'Repos Production, 2018' },
  bac: { libre: 'Le petit bac, un jeu traditionnel.' },
  imposteur: { jeu: 'Wii Party', chez: 'Nintendo, 2010', avant: 'le jeu de l’imposteur de' },
  boite: { jeu: 'Mafia de Cuba', par: 'Philippe des Pallières et Loïc Lamy', chez: 'Lui-même, 2015' },
  billet: { jeu: 'Spyfall', par: 'Alexandr Ushan', chez: 'Hobby World, 2014' },
  bus: { jeu: 'Cryptid', par: 'Hal Duncan et Ruth Veevers', chez: 'Osprey Games, 2018' },
  cinq: { jeu: 'Got Five!', par: 'Yoann Levet', chez: 'Blue Orange' },
  arrets: { jeu: 'The Mind', par: 'Wolfgang Warsch', chez: 'NSV, 2018' },
  reseau: { jeu: 'Railroad Ink', par: 'Hjalmar Hach et Lorenzo Silva', chez: 'Horrible Guild, 2018', aussi: 'Le choix des lots, d’après Welcome To…, de Benoit Turpin (Blue Cocker, 2018).' },
  phares: { jeu: 'Orapa Mine', par: 'Junghee Choi', chez: 'Playte, 2024' },
  encheres: { jeu: 'For Sale', par: 'Stefan Dorra', chez: '1997' },
  dernier: { jeu: '6 qui prend !', par: 'Wolfgang Kramer', chez: 'Amigo, 1994' },
  ia: { jeu: 'Keep Talking and Nobody Explodes', par: 'Steel Crate Games', chez: 'jeu vidéo, 2015' },
  code: { libre: 'D’après le principe des escape games.' },
  qui: { libre: '« Qui est le plus susceptible de… », un jeu traditionnel.' },
  dix: { jeu: 'Top Ten', par: 'Aurélien Picolet', chez: 'Cocktail Games, 2020' },
  valise: { jeu: 'Tic Tac Boum', par: 'Piatnik', chez: '' },
  blind: { libre: 'Le blind test, un jeu traditionnel. Les extraits viennent de Deezer.' },
  son: { jeu: 'Music Match', chez: 'Moon Éditions', aussi: 'Les extraits viennent de Deezer.' },
  paroles: { jeu: 'N’oubliez pas les paroles !', par: 'l’émission de France 2', chez: '', aussi: 'Les extraits viennent de Deezer.' },
  mouton: { jeu: 'Mouton Mouton', par: 'ATM Gaming', chez: '2025' },
  meuhte: { jeu: 'Meuhte (Herd Mentality)', par: 'Dan Penn et Rich Coombes', chez: 'Big Potato Games, Gigamic en France' },
  trajet: { libre: 'Une idée originale du Fou du bus.' },
  killer: { libre: 'Le killer, un jeu traditionnel.' },
  bingo: { libre: 'Le bingo, un jeu traditionnel.' },
};

/** « de Stefan Dorra », « d’ATM Gaming », « l’émission… » */
export const de = (par) => (par.startsWith('l’') ? '' : /^[aeiouyhéèêâîô]/i.test(par) ? 'd’' : 'de ');
/** « D'après For Sale, de Stefan Dorra (1997) » */
export const dapres = (c) => (!c ? '' : c.libre ?? `D’après ${c.avant ? `${c.avant} ` : ''}${c.jeu}${c.par ? `, ${de(c.par)}${c.par}` : ''}${c.chez ? ` (${c.chez})` : ''}.`);
