// La grande base de questions de Mouton mouton et de Meuhte : une question par ligne, puis des réponses fréquentes
// (séparées par |). Les réponses servent aux robots ; les joueurs, eux, écrivent ce qu'ils veulent.
const BRUT = `
Un fruit jaune|banane|citron|ananas
Un fruit rouge|fraise|cerise|framboise|pomme
Un légume vert|haricot|brocoli|salade|courgette
Un légume qu'on n'aime pas petit|épinards|brocoli|choux de Bruxelles|endives
Une pizza sans…|fromage|tomate|ananas|olives
Un parfum de glace|vanille|chocolat|fraise|pistache
Le meilleur parfum de chips|nature|barbecue|paprika|vinaigre
Une boisson chaude|café|thé|chocolat chaud
Une boisson gazeuse|coca|limonade|eau gazeuse|orangina
Un dessert au chocolat|fondant|mousse au chocolat|brownie|moelleux
Un plat de cantine|frites|purée|lasagnes|poisson pané
Un plat qu'on mange à Noël|dinde|bûche|foie gras|chapon
Un fromage qui sent fort|maroilles|munster|camembert|roquefort
Un fromage pour une raclette|raclette|reblochon|morbier
Une sauce pour les frites|ketchup|mayonnaise|barbecue|samouraï
Quelque chose qu'on met sur une crêpe|nutella|sucre|confiture|chantilly
Un petit-déjeuner|céréales|tartines|croissant|pain au chocolat
Une viennoiserie|croissant|pain au chocolat|chocolatine|pain aux raisins
Un bonbon|fraise tagada|crocodile|carambar|dragibus
Un gâteau d'anniversaire|chocolat|fraisier|forêt noire|fondant
Un fast-food|mcdonald's|burger king|kfc|quick
Quelque chose qu'on mange avec les doigts|frites|pizza|burger|chips
Un aliment orange|carotte|orange|potiron|mandarine
Un aliment blanc|riz|lait|yaourt|pâtes
Une épice|poivre|cannelle|curry|paprika
Une soupe|potiron|tomate|légumes|poireaux
Un fruit exotique|mangue|ananas|noix de coco|kiwi
Un plat italien|pizza|pâtes|lasagnes|risotto
Un plat japonais|sushi|ramen|maki|tempura
Un plat qu'on mange à la montagne|raclette|fondue|tartiflette
Un ingrédient pour un gâteau|farine|œufs|sucre|beurre
Ce qu'on boit au réveil|café|thé|jus d'orange|eau
Un animal de la ferme|vache|cochon|poule|mouton
Un animal de compagnie|chien|chat|lapin|poisson rouge
Un animal qui fait peur|araignée|serpent|requin|loup
Un animal de la savane|lion|girafe|éléphant|zèbre
Un animal qui vit dans l'eau|poisson|dauphin|baleine|requin
Un oiseau|pigeon|moineau|aigle|perroquet
Un animal tout petit|fourmi|souris|coccinelle|puce
Un animal très lent|escargot|tortue|paresseux|limace
Un animal très rapide|guépard|lièvre|faucon|cheval
Un animal qui saute|kangourou|grenouille|lapin|sauterelle
Un animal qu'on voit au zoo|lion|singe|girafe|éléphant
Un insecte|fourmi|mouche|abeille|moustique
Un animal avec des rayures|zèbre|tigre|abeille
Un animal avec une trompe|éléphant
Un animal qui pique|abeille|guêpe|moustique|hérisson
Un animal de la forêt|cerf|écureuil|sanglier|renard
Un animal mignon|chaton|panda|lapin|chiot
Un animal noir|corbeau|panthère|chat noir
Un animal qui hiberne|ours|marmotte|hérisson
Un nom de chien|rex|médor|max|milou
Un nom de chat|minou|félix|caramel|chaussette
Un animal qui ressemble à son maître|chien|chat|perroquet
Le cri d'un animal|meuh|ouaf|miaou|cocorico
Un métier qui fait rêver les enfants|pompier|astronaute|vétérinaire|footballeur
Un métier dangereux|pompier|policier|militaire|cascadeur
Un métier où on porte un uniforme|policier|pompier|militaire|infirmier
Un métier qu'on fait la nuit|boulanger|infirmier|veilleur de nuit|chauffeur de taxi
Un métier dans un hôpital|médecin|infirmier|chirurgien|aide-soignant
Un métier à l'école|professeur|directeur|surveillant|cantinière
Un métier dans un bus|chauffeur|contrôleur
Un métier où on parle beaucoup|professeur|avocat|commercial|journaliste
Un métier bien payé|médecin|avocat|footballeur|pilote
Un métier manuel|plombier|électricien|menuisier|maçon
Un sport collectif|football|basket|handball|rugby
Un sport avec une raquette|tennis|badminton|ping-pong|squash
Un sport d'hiver|ski|snowboard|patinage|luge
Un sport qu'on fait dans l'eau|natation|water-polo|surf|plongée
Un sport de combat|boxe|judo|karaté|lutte
Un sport qu'on regarde à la télé|football|tennis|rugby|formule 1
Un sport fatigant|course à pied|natation|vélo|marathon
Un sport avec un ballon|football|basket|rugby|volley
Un sport olympique|athlétisme|natation|gymnastique|judo
Un sport qu'on fait au lycée|handball|course|badminton|volley
Un sport avec un cheval|équitation|polo|saut d'obstacles
Un sport de glisse|ski|surf|skate|snowboard
Une équipe de foot|psg|om|real madrid|barcelone
Un joueur de foot célèbre|mbappé|messi|ronaldo|zidane
Un objet qu'on a toujours sur soi|téléphone|clés|portefeuille|écouteurs
Un objet dans un sac à dos|trousse|bouteille|cahier|téléphone
Un objet dans une trousse|stylo|crayon|gomme|règle
Un objet dans la cuisine|casserole|fourchette|couteau|frigo
Un objet dans la salle de bain|brosse à dents|savon|serviette|dentifrice
Un objet dans une chambre|lit|oreiller|armoire|lampe
Un objet qu'on perd souvent|clés|chaussettes|téléphone|télécommande
Un objet rond|ballon|roue|assiette|horloge
Un objet carré|dé|boîte|cadre|coussin
Un objet en bois|table|chaise|crayon|porte
Un objet qui coupe|couteau|ciseaux|scie|cutter
Un objet qui fait du bruit|réveil|klaxon|sonnette|tambour
Un objet qu'on emporte à la plage|serviette|crème solaire|parasol|maillot de bain
Un objet qu'on emporte en voyage|valise|passeport|chargeur|brosse à dents
Un objet électrique|téléphone|télévision|ordinateur|lampe
Un objet qui a des touches|clavier|téléphone|piano|télécommande
Un objet qu'on offre à Noël|jouet|livre|parfum|chocolats
Un objet qui coûte cher|voiture|maison|téléphone|montre
Un objet qu'on trouve dans un bus|siège|barre|sonnette|composteur
Un objet jaune|banane|citron|soleil|poussin
Un objet rouge|tomate|camion de pompier|fraise|coquelicot
Un objet bleu|ciel|mer|jean|myrtille
Un objet vert|herbe|feuille|salade|grenouille
Une couleur|bleu|rouge|vert|jaune
Une couleur de voiture|noir|blanc|gris|rouge
Une couleur de cheveux|brun|blond|roux|noir
Une forme|cercle|carré|triangle|rectangle
Un vêtement d'hiver|manteau|écharpe|bonnet|gants
Un vêtement d'été|short|t-shirt|robe|maillot de bain
Un accessoire|lunettes|montre|bracelet|casquette
Une paire de chaussures|baskets|bottes|tongs|sandales
Une marque de vêtements|nike|adidas|zara|h&m
Une marque de téléphone|apple|samsung|xiaomi|huawei
Une marque de voiture|renault|peugeot|citroën|tesla
Une marque de boisson|coca-cola|orangina|oasis|red bull
Un réseau social|instagram|tiktok|snapchat|facebook
Une appli sur tous les téléphones|whatsapp|instagram|snapchat|youtube
Un jeu vidéo célèbre|mario|minecraft|fortnite|fifa
Un personnage de jeu vidéo|mario|pikachu|link|sonic
Une console de jeu|playstation|switch|xbox|game boy
Un jeu de société|monopoly|uno|scrabble|cluedo
Un jeu de cartes|uno|belote|bataille|président
Un jeu de cour de récré|chat|loup|billes|marelle
Un jeu qu'on fait en voiture|ni oui ni non|le jeu des plaques|chanson|devinette
Une pièce de la maison|cuisine|salon|chambre|salle de bain
Un meuble|table|chaise|canapé|lit
Un endroit où on fait la queue|supermarché|poste|parc d'attraction|boulangerie
Un endroit où on chuchote|bibliothèque|église|cinéma|hôpital
Un endroit où on s'ennuie|salle d'attente|cours|réunion|file d'attente
Un endroit pour un premier rendez-vous|restaurant|cinéma|café|parc
Un endroit où on dort mal|bus|avion|tente|canapé
Un lieu de vacances|plage|montagne|camping|mer
Une ville française|paris|marseille|lyon|toulouse
Une capitale européenne|paris|londres|rome|madrid
Un pays où il fait chaud|espagne|maroc|brésil|égypte
Un pays où il fait froid|canada|russie|norvège|islande
Un pays qu'on rêve de visiter|japon|états-unis|australie|italie
Un monument célèbre|tour eiffel|statue de la liberté|colisée|pyramides
Un pays qui joue bien au foot|brésil|france|argentine|espagne
Une langue qu'on apprend au collège|anglais|espagnol|allemand|italien
Un océan|atlantique|pacifique|indien|arctique
Une montagne|mont blanc|everest|alpes|pyrénées
Un fleuve|seine|loire|nil|rhône
Une planète|mars|terre|jupiter|saturne
Quelque chose dans le ciel|soleil|lune|nuage|étoile
Une saison|été|hiver|printemps|automne
Un mois de l'année|décembre|juillet|août|janvier
Un jour de la semaine|samedi|dimanche|vendredi|lundi
Le pire jour de la semaine|lundi|dimanche|mercredi
La meilleure saison|été|printemps|automne|hiver
Un temps qu'il fait|pluie|soleil|neige|vent
Une fête de l'année|noël|anniversaire|nouvel an|halloween
Un déguisement d'Halloween|sorcière|fantôme|vampire|zombie
Un déguisement pour une fête|pirate|princesse|super-héros|clown
Un super-héros|spider-man|batman|superman|iron man
Un méchant de film|dark vador|joker|voldemort|thanos
Une princesse de dessin animé|cendrillon|blanche-neige|raiponce|elsa
Un dessin animé|bob l'éponge|les simpson|tom et jerry|pokémon
Un film qu'on revoit à Noël|maman j'ai raté l'avion|le grinch|harry potter|le père noël est une ordure
Un film qui fait peur|ça|scream|annabelle|conjuring
Un film d'animation|le roi lion|toy story|la reine des neiges|shrek
Une saga de films|harry potter|star wars|fast and furious|marvel
Un personnage de Harry Potter|harry|hermione|ron|dumbledore
Un personnage de conte|le petit chaperon rouge|cendrillon|le loup|blanche-neige
Un personnage de Disney|mickey|donald|simba|stitch
Un personnage de BD|tintin|astérix|lucky luke|gaston lagaffe
Une série télé|friends|stranger things|la casa de papel|game of thrones
Une émission de télé|koh-lanta|questions pour un champion|the voice|le juste prix
Une chaîne de télé|tf1|france 2|m6|arte
Un chanteur français|stromae|jul|johnny hallyday|angèle
Une chanteuse|angèle|beyoncé|taylor swift|aya nakamura
Un instrument de musique|guitare|piano|batterie|violon
Un instrument dont on joue au collège|flûte|piano|guitare
Un style de musique|rap|pop|rock|électro
Une chanson qu'on chante en voiture|les lacs du connemara|wannabe|bohemian rhapsody|la bohème
Une chanson d'anniversaire|joyeux anniversaire|bon anniversaire
Une danse|valse|salsa|tango|macarena
Un festival|les vieilles charrues|coachella|la fête de la musique|solidays
Quelque chose qu'on fait en vacances|dormir|se baigner|bronzer|lire
Quelque chose qu'on fait le dimanche|dormir|grasse matinée|repas de famille|balade
Quelque chose qu'on fait dans le bus|dormir|écouter de la musique|regarder par la fenêtre|téléphone
Quelque chose qu'on fait quand on s'ennuie|téléphone|dormir|manger|regarder une série
Quelque chose qu'on fait avant de dormir|se brosser les dents|lire|téléphone|mettre un réveil
Quelque chose qu'on fait au réveil|café|douche|regarder son téléphone|s'étirer
Quelque chose qu'on oublie souvent|clés|anniversaire|parapluie|téléphone
Quelque chose qu'on fait en retard|devoirs|courses|lever|rendez-vous
Quelque chose qu'on fait sous la douche|chanter|réfléchir|se laver|pleurer
Quelque chose qu'on fait en cachette|manger des bonbons|regarder son téléphone|fumer|lire les messages
Quelque chose qui énerve en voiture|bouchons|feu rouge|klaxon|mal des transports
Quelque chose qui énerve dans le bus|bruit|retard|odeur|quelqu'un qui pousse
Quelque chose qui fait peur la nuit|bruit|noir|cauchemar|monstre
Quelque chose qui fait rire|blague|chatouilles|chute|vidéo de chat
Quelque chose qui fait pleurer|oignon|film triste|rupture|douleur
Quelque chose qui sent bon|fleur|parfum|pain chaud|gâteau
Quelque chose qui sent mauvais|poubelle|chaussettes|œuf pourri|fromage
Quelque chose qui colle|colle|chewing-gum|miel|scotch
Quelque chose qui brille|étoile|diamant|soleil|or
Quelque chose qui fond|glace|neige|beurre|chocolat
Quelque chose qui vole|avion|oiseau|ballon|drone
Quelque chose qui roule|voiture|vélo|ballon|roue
Quelque chose qui pique|cactus|ortie|aiguille|piment
Quelque chose de chaud|soleil|feu|café|four
Quelque chose de froid|glace|neige|frigo|glaçon
Quelque chose de mou|coussin|guimauve|oreiller|éponge
Quelque chose de dur|pierre|béton|fer|diamant
Quelque chose de lourd|éléphant|voiture|piano|cartable
Quelque chose de léger|plume|feuille|papier|ballon
Quelque chose de long|train|serpent|girafe|fleuve
Quelque chose de petit|fourmi|bouton|pièce|grain de sable
Quelque chose d'énorme|baleine|montagne|éléphant|immeuble
Quelque chose de rapide|fusée|guépard|avion|formule 1
Quelque chose de lent|escargot|tortue|bouchon|bus
Quelque chose qui dure longtemps|vacances|trajet|cours|hiver
Quelque chose qui se casse facilement|verre|œuf|téléphone|assiette
Quelque chose qu'on recharge|téléphone|batterie|voiture électrique|carte
Quelque chose avec des roues|voiture|vélo|bus|skate
Quelque chose avec des ailes|avion|oiseau|papillon|ange
Quelque chose avec des boutons|chemise|télécommande|manteau|ascenseur
Quelque chose avec des aiguilles|horloge|montre|sapin|hérisson
Quelque chose avec des pages|livre|cahier|magazine|agenda
Quelque chose avec un écran|téléphone|télévision|ordinateur|tablette
Un moyen de transport|bus|voiture|train|vélo
Un moyen de transport lent|bus|vélo|tracteur|bateau
Un moyen de transport rapide|avion|tgv|fusée|moto
Un véhicule d'urgence|ambulance|camion de pompier|voiture de police|samu
Quelque chose qu'on voit par la fenêtre du bus|arbres|voitures|maisons|vaches
Quelque chose qu'on trouve à une station-service|essence|sandwich|café|toilettes
Quelque chose qu'on dit au chauffeur de bus|bonjour|merci|au revoir|un ticket
La meilleure place dans le bus|au fond|près de la fenêtre|devant|à côté du chauffeur
Ce qu'on fait quand le bus est en retard|attendre|râler|marcher|appeler
Quelque chose qu'on emporte pour un long trajet|casque|livre|chargeur|goûter
Un goûter de trajet|chips|gâteau|bonbons|sandwich
Une chose à ne pas oublier avant de partir|clés|téléphone|portefeuille|billet
Un prénom de garçon|lucas|thomas|nathan|hugo
Un prénom de fille|emma|léa|chloé|jade
Un prénom de grand-mère|jeanne|marie|germaine|yvette
Un prénom de grand-père|jean|pierre|marcel|robert
Un prénom de chanteur|johnny|jul|stromae|michael
Un prénom qu'on donne à un poisson rouge|nemo|bulle|dory|goldie
Un mot qu'on dit en colère|zut|mince|flûte|non
Un mot qu'on dit quand on a mal|aïe|ouille|ouch
Un mot qu'on dit quand on est surpris|oh|waouh|quoi|sérieux
Un mot pour dire bonjour|salut|coucou|bonjour|hello
Un mot pour dire au revoir|salut|au revoir|ciao|bye
Un mot gentil|merci|bravo|super|génial
Un gros mot gentil|zut|crotte|mince|flûte
Un mot en anglais qu'on utilise tout le temps|ok|cool|weekend|sorry
Un mot qui rime avec bus|minibus|terminus|cactus|plus
Un mot qui commence par Z|zèbre|zéro|zoo|zut
Un mot de trois lettres|oui|non|bus|feu
Une excuse pour être en retard|le bus|le réveil|les bouchons|la panne
Une excuse pour ne pas faire ses devoirs|le chien les a mangés|j'étais malade|j'ai oublié|panne d'internet
Une bonne résolution|faire du sport|manger mieux|moins de téléphone|lire plus
Un défaut|retard|paresse|gourmandise|bavard
Une qualité|gentil|drôle|généreux|patient
Une émotion|joie|tristesse|colère|peur
Quelque chose qui rend heureux|vacances|amis|soleil|chocolat
Quelque chose qui fatigue|travail|sport|bébé|trajet
Une phobie|araignées|vide|noir|serpents
Un rêve d'enfant|voler|devenir riche|être célèbre|avoir un chien
Un superpouvoir|voler|invisibilité|téléportation|lire dans les pensées
Quelque chose qu'on achète au supermarché|pain|lait|pâtes|œufs
Quelque chose qu'on achète à la boulangerie|baguette|croissant|pain au chocolat|gâteau
Quelque chose qu'on achète à la pharmacie|médicaments|pansements|doliprane|crème
Quelque chose qu'on achète en soldes|vêtements|chaussures|jean|manteau
Quelque chose qu'on garde au frigo|lait|beurre|yaourt|fromage
Quelque chose qu'on met au congélateur|glace|glaçons|frites|pizza
Quelque chose qu'on fait au four|gâteau|pizza|gratin|poulet
Un appareil de cuisine|four|micro-ondes|frigo|grille-pain
Quelque chose qu'on fait à la plage|se baigner|bronzer|château de sable|volley
Quelque chose qu'on trouve sur la plage|sable|coquillage|serviette|parasol
Quelque chose qu'on fait à la montagne|ski|randonnée|luge|raclette
Quelque chose qu'on fait au camping|tente|barbecue|feu de camp|pétanque
Quelque chose qu'on voit dans un parc|arbres|banc|pigeon|toboggan
Quelque chose qu'on trouve dans une forêt|arbre|champignon|feuilles|écureuil
Une fleur|rose|tulipe|marguerite|tournesol
Un arbre|chêne|sapin|palmier|pommier
Une plante d'appartement|cactus|orchidée|ficus|monstera
Un sport qu'on fait avec ses amis|football|basket|vélo|bowling
Une activité entre amis|cinéma|restaurant|soirée|bowling
Une activité sous la pluie|cinéma|jeux de société|lire|série
Une activité pour un anniversaire|bowling|laser game|karaoké|escape game
Un parc d'attractions|disneyland|parc astérix|futuroscope|europa park
Un manège|grand huit|auto-tamponneuses|grande roue|carrousel
Ce qu'on achète au cinéma|pop-corn|boisson|bonbons|glace
Quelque chose qu'on fait au cinéma|manger du pop-corn|regarder le film|dormir|chuchoter
Une matière à l'école|maths|français|histoire|sport
La matière la plus dure|maths|physique|philosophie|anglais
La matière préférée des élèves|sport|arts plastiques|musique|récré
Quelque chose qu'on trouve dans une classe|tableau|bureau|chaise|craie
Quelque chose qu'on fait pendant un cours ennuyeux|dormir|dessiner|regarder l'heure|bavarder
Un objet qu'on prête et qu'on ne revoit jamais|stylo|livre|chargeur|briquet
Ce qu'on fait en premier en rentrant chez soi|enlever ses chaussures|manger|se poser|téléphone
Un endroit où on rêve d'habiter|maison au bord de la mer|new york|montagne|château
Un cadeau qu'on n'aime pas recevoir|chaussettes|pyjama|livre|bougie
Un cadeau qui fait plaisir|argent|téléphone|voyage|fleurs
Ce qu'on fait le jour de son anniversaire|souffler les bougies|fête|ouvrir les cadeaux|gâteau
Quelque chose qu'on souffle|bougie|ballon|sifflet|trompette
Quelque chose qu'on gonfle|ballon|bouée|pneu|matelas
Quelque chose qu'on éteint|lumière|télé|bougie|ordinateur
Quelque chose qu'on ouvre|porte|fenêtre|cadeau|livre
Quelque chose qu'on lave|vaisselle|voiture|linge|mains
Quelque chose qu'on range|chambre|vaisselle|vêtements|jouets
Quelque chose qu'on plie|linge|papier|serviette|vêtement
Quelque chose qu'on coupe|pain|cheveux|ongles|gâteau
Quelque chose qu'on mord|pomme|sandwich|ongles|langue
Quelque chose qu'on attrape|ballon|rhume|bus|poisson
Quelque chose qu'on rate|bus|train|examen|réveil
Quelque chose qu'on attend|bus|vacances|week-end|noël
Quelque chose qu'on compte|argent|moutons|points|jours
Quelque chose qu'on collectionne|timbres|cartes pokémon|pièces|figurines
Quelque chose qu'on gagne|match|argent|loto|coupe
Quelque chose qu'on perd|clés|match|temps|patience
Quelque chose qu'on partage|repas|pizza|secret|chambre
Quelque chose qu'on cache|secret|cadeau|bonbons|journal intime
Quelque chose qu'on écrit|lettre|message|liste de courses|journal
Quelque chose qu'on dessine|maison|soleil|cœur|fleur
Quelque chose qu'on chante|chanson|joyeux anniversaire|refrain|hymne
Un bruit la nuit|chouette|voiture|chat|ronflement
Un bruit qui énerve|moustique|alarme|perceuse|mastication
Un son qui réveille|réveil|coq|alarme|klaxon
Quelque chose qui fait mal|piqûre|coup de soleil|chute|dent
Une maladie de l'enfance|varicelle|rhume|grippe|otite
Ce qu'on prend quand on a mal à la tête|doliprane|aspirine|eau|sieste
Une partie du corps|main|tête|pied|bras
Une partie du visage|nez|bouche|yeux|oreilles
Un sport qu'on regarde aux Jeux olympiques|athlétisme|natation|gymnastique|judo
Quelque chose de magique|baguette|licorne|sorcier|fée
Un animal imaginaire|licorne|dragon|sirène|loup-garou
Un monstre|dracula|frankenstein|zombie|loup-garou
Quelque chose qu'on trouve dans un château|roi|tour|chevalier|fantôme
Quelque chose de pirate|trésor|bateau|perroquet|crochet
Quelque chose qu'on trouve dans l'espace|étoile|planète|fusée|astronaute
Quelque chose de très vieux|dinosaure|pyramide|grand-père|château
Un dinosaure|t-rex|tricératops|vélociraptor|diplodocus
Quelque chose qu'on fait à Noël|ouvrir les cadeaux|décorer le sapin|manger|chanter
Quelque chose sur un sapin de Noël|boule|guirlande|étoile|lumières
Un cadeau du Père Noël|jouet|vélo|console|poupée
Ce qu'on mange au cinéma|pop-corn|bonbons|nachos|glace
Ce qu'on mange devant un match|chips|pizza|bière|cacahuètes
Ce qu'on mange quand on est malade|soupe|bouillon|compote|riz
Ce qu'on mange à minuit|chips|céréales|pizza|restes
Un repas facile à faire|pâtes|œufs|sandwich|pizza
La pire odeur dans un bus|chaussettes|transpiration|sandwich au thon|vomi
Un objet qu'on oublie dans le bus|parapluie|écharpe|téléphone|sac
Le pire voisin de bus|celui qui parle fort|celui qui dort sur toi|celui qui sent|celui qui mange
Ce qu'on regarde sur son téléphone|vidéos|messages|tiktok|instagram
Une raison de regarder son téléphone|message|heure|notification|ennui
Quelque chose qu'on tape sur un clavier|message|mot de passe|devoir|recherche
Un mot de passe trop facile|123456|password|azerty|0000
Un emoji qu'on utilise souvent|mort de rire|cœur|pouce|clin d'œil
Un youtubeur ou une youtubeuse|squeezie|cyprien|norman|inoxtag
Une star de la télé-réalité|nabilla|kim kardashian|jessica thivenin
Un acteur célèbre|brad pitt|omar sy|jean dujardin|leonardo dicaprio
Une actrice célèbre|marion cotillard|angelina jolie|scarlett johansson|zendaya
Un personnage historique|napoléon|jeanne d'arc|louis xiv|charlemagne
Un roi de France|louis xiv|louis xvi|henri iv|charlemagne
Un scientifique célèbre|einstein|marie curie|newton|pasteur
Un peintre célèbre|picasso|van gogh|monet|léonard de vinci
Un tableau célèbre|la joconde|la nuit étoilée|le cri|guernica
Un écrivain|victor hugo|molière|jules verne|zola
Un livre célèbre|le petit prince|harry potter|les misérables|le seigneur des anneaux
Un conte|cendrillon|le petit chaperon rouge|blanche-neige|les trois petits cochons
Une comptine|frère jacques|au clair de la lune|une souris verte|meunier tu dors
Un jouet d'enfant|lego|poupée|peluche|petite voiture
Une peluche|nounours|lapin|doudou|chien
Quelque chose qu'on fait en famille|repas|vacances|jeux de société|film
Ce qu'on fait le soir du 31 décembre|compter jusqu'à minuit|danser|faire la fête|s'embrasser
Ce qu'on souhaite pour la nouvelle année|bonne santé|bonheur|réussite|amour
Un fruit qu'on mange en été|pastèque|melon|pêche|abricot
Un fruit qu'on mange en hiver|clémentine|orange|pomme|kiwi
Un légume qu'on met dans la soupe|carotte|poireau|pomme de terre|potiron
Un aliment qu'on tartine|beurre|confiture|nutella|fromage
Quelque chose qu'on met dans le café|sucre|lait|crème|caramel
Une boisson de fête|champagne|cocktail|soda|jus de fruit
Une salade composée|niçoise|césar|piémontaise|chèvre chaud
Un plat de grand-mère|blanquette|pot-au-feu|bœuf bourguignon|hachis parmentier
Un plat qu'on rate souvent|soufflé|mayonnaise|crêpes|riz
Un aliment qu'on mange avec des baguettes|sushi|riz|nouilles|ramen
Quelque chose qui se mange chaud|soupe|pizza|frites|raclette
Quelque chose qui se mange froid|glace|salade|gaspacho|sushi
Une couleur de bonbon|rose|rouge|vert|jaune
Un dessert de restaurant|tiramisu|crème brûlée|fondant|café gourmand
Un goût|sucré|salé|amer|acide
Une odeur de l'enfance|gâteau|crêpes|pâte à modeler|herbe coupée
Quelque chose qu'on fait au parc|pique-nique|balade|jouer au ballon|courir
Quelque chose qu'on fait à la récré|jouer|courir|parler|manger un goûter
Le meilleur moment de la journée|le soir|le matin|le repas|la sieste
Le meilleur moment du trajet|l'arrivée|le départ|la pause|le paysage
Quelque chose qu'on voit sur l'autoroute|camions|péage|panneaux|aire de repos
Un panneau de la route|stop|sens interdit|cédez le passage|limitation de vitesse
Une couleur de feu|rouge|orange|vert
Quelque chose qui clignote|clignotant|feu|guirlande|alarme
Quelque chose qu'on paie|ticket|loyer|courses|essence
Un moyen de payer|carte bancaire|espèces|chèque|téléphone
Ce qu'on fait avec un billet de 50 euros|courses|restaurant|cadeau|économies
Ce qu'on achète si on gagne au loto|maison|voiture|voyage|île
Un métier qu'on ne voudrait pas faire|éboueur|égoutier|dentiste|policier
Ce qu'on trouve dans une poubelle|déchets|épluchures|papier|bouteille
Quelque chose qu'on recycle|bouteille|papier|carton|verre
Une couleur de poubelle|jaune|verte|grise|bleue
Quelque chose qu'on fait pour la planète|recycler|trier|prendre le vélo|éteindre la lumière
Un geste de politesse|dire merci|dire bonjour|tenir la porte|s'excuser
Un mot magique|s'il te plaît|merci|abracadabra|sésame
Ce qu'on dit au téléphone|allô|oui|ça va|j'arrive
Quelque chose qu'on demande au serveur|l'addition|la carte|de l'eau|du pain
La meilleure pizza|margherita|reine|4 fromages|calzone
La meilleure garniture de burger|fromage|bacon|oignons|cornichons
Un sandwich|jambon beurre|club|thon|poulet
Ce qu'on met dans un sandwich|jambon|fromage|salade|tomate
Un parfum de yaourt|fraise|vanille|nature|pêche
Une confiture|fraise|abricot|framboise|orange
Une céréale du matin|chocapic|miel pops|corn flakes|trésor
Un aliment qu'on prend au petit-déjeuner à l'hôtel|croissant|œufs|bacon|jus d'orange
Un objet qu'on prend à l'hôtel|savon|shampooing|stylo|serviette
Ce qu'on fait en premier à l'hôtel|sauter sur le lit|regarder la vue|déballer|dormir
Un endroit pour un pique-nique|parc|plage|forêt|bord de rivière
Ce qu'on emporte en pique-nique|sandwich|chips|nappe|boisson
Ce qu'on met dans une valise|vêtements|brosse à dents|chaussures|maillot
Un souvenir de vacances|magnet|carte postale|t-shirt|photo
Ce qu'on envoie de vacances|carte postale|photo|message|souvenir
Ce qui manque toujours en vacances|chargeur|soleil|temps|argent
Ce qu'on fait le dernier jour des vacances|valise|ranger|dernière baignade|déprimer
`;

/** La base : { q, r } (question, réponses fréquentes). */
export const QUESTIONS = BRUT.trim().split('\n').map((l) => { const [q, ...r] = l.split('|').map((x) => x.trim()); return { q, r }; }).filter((x) => x.q && x.r.length);

import { distance, phonetique } from './texte.js';
const sansAccent = (s) => String(s).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** La forme simple d'une réponse : sans accent, sans article, au singulier (« Les Fraises » → « fraise »). */
export function cle(t) {
  let s = sansAccent(t).replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(le|la|les|l|un|une|des|du|de la|de|d)\s+/, '');
  s = s.split(' ').map((m) => (m.length > 3 && /[sx]$/.test(m) ? m.slice(0, -1) : m)).join(' ');
  return s;
}
/** Deux réponses pareilles : même forme simple, une petite faute, ou le même son. */
export function pareil(a, b) {
  const x = cle(a), y = cle(b);
  if (!x || !y) return false;
  if (x === y) return true;
  if (x.length >= 5 && y.length >= 5 && distance(x, y) <= 1) return true;
  const px = phonetique(x), py = phonetique(y);
  return px.length >= 3 && px === py;
}
/** Une réponse de robot pour une question de la base : souvent la plus courante, parfois une autre. */
export function reponseRobot(q, rand = Math.random) {
  const r = QUESTIONS.find((x) => x.q === q)?.r;
  if (!r?.length) return ['je sais pas', 'aucune idée', 'bus', 'rien'][Math.floor(rand() * 4)];
  const t = rand();
  return r[t < 0.45 ? 0 : t < 0.7 ? Math.min(1, r.length - 1) : Math.floor(rand() * r.length)];
}
