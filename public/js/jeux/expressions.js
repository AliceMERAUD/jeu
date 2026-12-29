// Expressions à compléter, pour Le voisin de siège : « début|fin attendue|autre fin possible… ».
// Le jeu montre le début suivi de « … » ; les deux voisins écrivent la fin. Plusieurs fins possibles, c'est encore mieux : il faut choisir la même.
const BRUT = `
Avoir le cœur sur la|main
Avoir un poil dans la|main
Coûter les yeux de la|tête
Avoir la tête dans les|nuages
Tomber dans les|pommes
Poser un|lapin
Avoir le|cafard|trac
Être dans la|lune
Mettre les pieds dans le|plat
Raconter des|salades|bobards
Casser les|pieds
Avoir la puce à l’|oreille
Donner sa langue au|chat
Il pleut des|cordes
Avoir un chat dans la|gorge
Faire la grasse|matinée
Ne pas être sorti de l’|auberge
Couper la poire en|deux
Mettre de l’eau dans son|vin
Prendre ses jambes à son|cou
Être muet comme une|carpe|tombe
Être rusé comme un|renard
Être têtu comme une|mule|bourrique
Être malin comme un|singe
Être doux comme un|agneau
Être fier comme un|paon|coq
Être bavard comme une|pie
Être myope comme une|taupe
Être serrés comme des|sardines
Dormir comme une|marmotte|souche|bûche
Dormir comme un|loir|bébé|ange
Manger comme|quatre|un ogre|un cochon
Fumer comme un|pompier|pompe
Rire comme une|baleine
Pleurer comme une|madeleine
Être rouge comme une|tomate|pivoine
Être blanc comme|neige|un linge
Être sage comme une|image
C’est simple comme|bonjour
Être long comme un jour sans|pain
Être haut comme trois|pommes
Être fort comme un|bœuf|turc
Être libre comme l’|air
Être frais comme un|gardon
Être heureux comme un poisson dans l’|eau
Être malade comme un|chien
Chanter comme une|casserole
S’entendre comme chien et|chat
Il y a anguille sous|roche
Appeler un chat un|chat
Avoir d’autres chats à|fouetter
Quand les poules auront des|dents
Revenons à nos|moutons
Être une poule|mouillée
Avoir une faim de|loup
Avoir une mémoire d’|éléphant
Verser des larmes de|crocodile
Avoir des fourmis dans les|jambes
Avoir le bras|long
Faire d’une pierre deux|coups
Tourner autour du|pot
Mettre la main à la|pâte
Avoir du pain sur la|planche
Être au bout du|rouleau
Être sur la même longueur d’|onde
Mettre la charrue avant les|bœufs
Tirer les vers du|nez
Avoir les yeux plus gros que le|ventre
Se serrer la|ceinture
Prendre la|mouche
Avoir le dernier|mot
Jeter l’|éponge
Mettre son grain de|sel
Se mettre sur son trente et|un
Couper l’herbe sous le|pied
Faire la sourde|oreille
Avoir la main|verte
Avoir le compas dans l’|œil
Mettre les points sur les|i
Tomber des|nues
Passer du coq à l’|âne
Être aux|anges
Boire comme un|trou
Se lever du pied|gauche
Avoir la grosse|tête
Casser sa|pipe
C’est la goutte d’eau qui fait déborder le|vase
Chercher une aiguille dans une botte de|foin
Mettre tous ses œufs dans le même|panier
Faire contre mauvaise fortune bon|cœur
L’habit ne fait pas le|moine
Petit à petit, l’oiseau fait son|nid
Qui vole un œuf vole un|bœuf
Les chiens aboient, la caravane|passe
Pierre qui roule n’amasse pas|mousse
Après la pluie, le beau|temps
Qui sème le vent récolte la|tempête
Chat échaudé craint l’eau|froide
L’appétit vient en|mangeant
La nuit porte|conseil
Tout vient à point à qui sait|attendre
Rira bien qui rira le|dernier
Loin des yeux, loin du|cœur
Une hirondelle ne fait pas le|printemps
Il ne faut pas réveiller le chat qui|dort
Quand le chat n’est pas là, les souris|dansent
Vouloir le beurre et l’argent du|beurre
Il faut battre le fer tant qu’il est|chaud
Mieux vaut tard que|jamais
Les murs ont des|oreilles
Il n’y a pas de fumée sans|feu
Tel père, tel|fils
L’union fait la|force
Qui ne tente rien n’a|rien
Plus on est de fous, plus on|rit
C’est en forgeant qu’on devient|forgeron
Être sur des charbons|ardents
Prendre le taureau par les|cornes
Avoir le coup de|foudre
Être dans de beaux|draps
Avoir un cœur d’|artichaut|or|pierre
Faire chou|blanc
Ramener sa|fraise
Ce n’est pas ma tasse de|thé
Avoir la|pêche|frite|banane
En faire tout un|fromage|plat
Mettre du beurre dans les|épinards
Les carottes sont|cuites
C’est la fin des|haricots
Haut les|mains|cœurs
Être soupe au|lait
Être né avec une cuillère en argent dans la|bouche
Garder la tête|froide
Avoir les pieds sur|terre
Mettre les|voiles
Se mettre le doigt dans l’|œil
Coûter un|bras
Donner un coup de|main
Avoir le cœur|gros
Être à côté de la|plaque
Péter un|câble|plomb
Être dans le|pétrin
Avoir le vent en|poupe
Être tiré à quatre|épingles
Remettre les pendules à l’|heure
Rouler sur l’|or
Jeter l’argent par les|fenêtres
Faire le|pont
Avoir une araignée au|plafond
Ne pas avoir froid aux|yeux
Se faire du mauvais|sang
Avoir les chevilles qui|enflent
Partir en|fumée
Tirer son épingle du|jeu
Être le dindon de la|farce
Faire la pluie et le beau|temps
Être un ours mal|léché
Avoir la langue bien|pendue
Tenir la|chandelle
Payer en monnaie de|singe
Être fauché comme les|blés
Il fait un froid de|canard
Être trempé comme une|soupe
Tirer le diable par la|queue
Avoir les yeux en face des|trous
Croiser les|doigts
Tomber à l’|eau
Mettre le feu aux|poudres
Ne pas y aller avec le dos de la|cuillère
Avoir plusieurs cordes à son|arc
Prendre le train en|marche
Louper le|coche
Monter sur ses grands|chevaux
Faire marche|arrière
Appuyer sur le|champignon
Être sur les|rotules|genoux
Prendre la poudre d’|escampette
Changer son fusil d’|épaule
Ne pas casser trois pattes à un|canard
Avoir la chair de|poule
Avoir bon|dos
Se tourner les|pouces
Faire la|tête|moue
Avoir le nez|fin|creux
Ça ne casse pas des|briques
C’est du|gâteau|tout cuit
Ce n’est pas la mer à|boire
Il n’y a pas le feu au|lac
Être une tête de|mule|linotte|turc
Un temps de|chien
Une vie de|chien|château|rêve
Un caractère de|cochon
Avoir une langue de|vipère|bois
Les doigts dans le|nez
Les yeux dans les|yeux
Main dans la|main
Bras dessus, bras|dessous
Ni vu ni|connu
Sain et|sauf
Tôt ou|tard
Tant bien que|mal
Coûte que|coûte
Bon gré mal|gré
Cousu de fil|blanc
Avoir un mot sur le bout de la|langue
Prendre son mal en|patience
Avoir les nerfs en|pelote
Se creuser la|tête|cervelle
Ça me fait une belle|jambe
Faire une croix|dessus
En avoir gros sur la|patate|cœur
Faire du|lèche-vitrine
Avoir le moral dans les|chaussettes
Tomber comme des|mouches
Il y a de l’eau dans le|gaz
Se noyer dans un verre d’|eau
Avoir un appétit d’|oiseau|ogre
Faire la fine|bouche
Mettre les bouchées|doubles
Avoir la|bougeotte
Il était une|fois
Un pour tous, tous pour|un
Bonnet blanc et blanc|bonnet
C’est le monde à l’|envers
Être à l’|ouest
Être aux petits|soins
Jouer avec le|feu
Tenir le bon|bout
Ça coule de|source
Être dans le même|bateau
Mener en|bateau
Être sur la|paille
Prendre ses cliques et ses|claques
Avoir le feu|vert
Voir la vie en|rose
Voir|rouge
Rire|jaune
Être vert de|rage|peur
Passer une nuit|blanche
Montrer patte|blanche
Être la brebis|galeuse
Faire l’|autruche
Avoir la tête dans le|guidon|sac
Ça ne mange pas de|pain
Ça ne tient pas la|route
Entre la poire et le|fromage
Remuer le couteau dans la|plaie
Ne pas être dans son|assiette
Faire le|poireau|pied de grue
Cracher le|morceau
Mettre sa main au|feu
Ce n’est pas demain la|veille
Avoir la tête sur les|épaules
Avoir les jambes en|coton|compote
Avoir les oreilles qui|sifflent
Avoir un œil au beurre|noir
Broyer du|noir
Être dans les|choux
Faire le|mur
Se mettre en|quatre
Couper les cheveux en|quatre
Un de perdu, dix de|retrouvés
Jamais deux sans|trois
Ne faire ni une ni|deux
Voir trente-six|chandelles
Être au septième|ciel
Avoir les|crocs|dalle
Avoir la|flemme|cosse
Marcher sur des|œufs
Aller se faire cuire un|œuf
Avoir le bec dans l’|eau
Être une bonne|pâte
Être la cerise sur le|gâteau
Raconter des histoires à dormir|debout
Mettre le doigt dans l’|engrenage
Avoir la main sur le|cœur
Être dans le|rouge
Arriver comme un cheveu sur la|soupe
Être comme un éléphant dans un magasin de|porcelaine
Être réglé comme du papier à|musique
Être sur le|qui-vive
Avoir le|blues
Avoir les yeux qui|piquent
Chercher la petite|bête
Faire la|navette
Avoir un trou de|mémoire
Être pris la main dans le|sac
Avoir les mains|moites
Avoir une peur|bleue
Une colère|noire
Un cordon|bleu
Une fleur|bleue
Être dans le|flou
Être à la|ramasse|bourre
Rester de|marbre
Avoir un|coup de barre|coup de pompe
Se faire une|toile
Passer à la|casserole
Être tout|ouïe
Ouvrir l’œil et le|bon
Un bus peut en cacher un|autre
`;

/** [{ q: début, r: [fins possibles] }] (sans doublons de début). */
export const EXPRESSIONS = [...new Map(BRUT.trim().split('\n').map((l) => l.split('|').map((x) => x.trim()))
  .filter(([q, r]) => q && r)
  .map(([q, ...r]) => [q, { q, r: [...new Set(r)] }])).values()];
