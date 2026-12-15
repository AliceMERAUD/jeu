// Base de mots, rangée par thème.
// Pour en ajouter : écris-les dans le bon thème, séparés par des virgules.

const THEMES = {
  bus: ['Dans le bus et en voyage', `
    chauffeur, volant, klaxon, siège, accoudoir, appuie-tête, ceinture, soute, valise, sac à dos, ticket, billet, contrôleur, fraudeur,
    arrêt de bus, terminus, gare routière, correspondance, horaire, retard, embouteillage, péage, autoroute, rond-point, tunnel, virage,
    marche arrière, clignotant, rétroviseur, essuie-glace, phare, frein à main, accélérateur, embrayage, moteur, pneu, roue de secours,
    crevaison, panne, dépanneuse, station-service, essence, aire de repos, pause pipi, machine à café, sandwich, chips, bonbon, gourde,
    mal des transports, sac à vomi, coussin de voyage, sieste, ronflement, écouteurs, chargeur, batterie, playlist, GPS, itinéraire,
    carte routière, panneau, limitation de vitesse, radar, caravane, camping-car, remorque, camion-citerne, car scolaire, navette,
    voisin de siège, place assise, barre de maintien, marteau brise-vitre, sortie de secours, portière, fenêtre, rideau, climatisation,
    buée, micro, passager, voyageur, auto-stoppeur, guide touristique, souvenir, carte postale, coup de soleil, passeport, frontière, douane,
    colonie de vacances, sortie scolaire, fond du bus, première rangée, couloir, file d'attente, compteur, conduite de nuit, demi-tour`],

  animaux: ['Animaux', `
    chat, chien, cheval, vache, cochon, mouton, chèvre, lapin, poule, coq, canard, oie, dindon, âne, souris, rat, hamster,
    écureuil, hérisson, renard, loup, ours, panda, koala, kangourou, girafe, éléphant, lion, tigre, léopard, guépard, zèbre,
    hippopotame, rhinocéros, crocodile, serpent, lézard, caméléon, tortue, grenouille, crapaud, singe, gorille, paresseux,
    chameau, lama, cerf, sanglier, castor, loutre, blaireau, taupe, chauve-souris, aigle, hibou, pigeon, corbeau, mouette,
    perroquet, flamant rose, autruche, pingouin, cygne, paon, pélican, moineau, requin, baleine, dauphin, phoque, orque,
    pieuvre, méduse, crabe, homard, crevette, moule, huître, hippocampe, poisson rouge, saumon, thon, sardine, escargot,
    limace, ver de terre, araignée, scorpion, mouche, moustique, abeille, guêpe, papillon, coccinelle, fourmi, sauterelle,
    libellule, puce, tique, dinosaure, mammouth, dodo, raton laveur, suricate, hyène, vautour, piranha, caniche, bouledogue`],

  nourriture: ['À manger et à boire', `
    pizza, hamburger, frites, kebab, tacos, sushi, raclette, fondue, crêpe, gaufre, croissant, pain au chocolat, baguette,
    sandwich, croque-monsieur, quiche, ratatouille, couscous, paella, lasagnes, spaghetti, ravioli, riz, semoule, purée,
    soupe, salade, omelette, œuf, jambon, saucisson, saucisse, steak, poulet rôti, merguez, foie gras, cassoulet,
    choucroute, camembert, roquefort, parmesan, mozzarella, yaourt, beurre, crème fraîche, lait, miel, confiture, sucre,
    sel, poivre, moutarde, ketchup, mayonnaise, vinaigre, huile d'olive, ail, oignon, tomate, carotte, concombre, courgette,
    aubergine, poivron, brocoli, chou-fleur, épinard, haricot, petit pois, artichaut, asperge, radis, betterave, citrouille,
    champignon, avocat, maïs, pomme de terre, pomme, poire, banane, orange, citron, fraise, framboise, cerise, abricot,
    pêche, prune, raisin, melon, pastèque, ananas, mangue, kiwi, noix de coco, noisette, amande, cacahuète, chocolat,
    caramel, vanille, cannelle, glace, sorbet, gâteau, tarte, macaron, éclair, mille-feuille, tiramisu, cookie, brownie,
    donut, bonbon, réglisse, chewing-gum, sucette, barbe à papa, guimauve, pop-corn, chips, olive, cornichon, café, thé,
    chocolat chaud, jus d'orange, limonade, sirop, eau gazeuse, vin, bière, champagne, cidre, céréales, piment, gingembre`],

  maison: ['Maison et objets', `
    table, chaise, canapé, fauteuil, lit, oreiller, couette, matelas, armoire, commode, étagère, bureau, lampe, ampoule,
    bougie, miroir, rideau, tapis, coussin, horloge, réveil, porte, fenêtre, volet, serrure, clé, sonnette, escalier,
    ascenseur, balcon, terrasse, toit, cheminée, grenier, cave, garage, cuisine, salle de bain, baignoire, douche, lavabo,
    robinet, toilettes, papier toilette, savon, shampoing, dentifrice, brosse à dents, peigne, rasoir, sèche-cheveux,
    serviette, éponge, balai, aspirateur, serpillière, poubelle, lave-vaisselle, machine à laver, fer à repasser, frigo,
    congélateur, four, micro-ondes, grille-pain, bouilloire, cafetière, casserole, poêle, couteau, fourchette, cuillère,
    assiette, bol, verre, tasse, bouteille, tire-bouchon, ouvre-boîte, passoire, louche, planche à découper, tablier,
    télécommande, prise électrique, rallonge, radiateur, ventilateur, climatisation, aquarium, vase, cadre, plante verte,
    marteau, tournevis, scie, perceuse, clou, vis, échelle, pinceau, tondeuse, arrosoir, brouette, pelle, râteau, hamac,
    parasol, valise, sac à dos, parapluie, porte-monnaie, briquet, allumette, ciseaux, scotch, punaise, aiguille, fil,
    bouton, ficelle, cadenas, calendrier, enveloppe, timbre, boîte aux lettres, mouchoir, coton-tige, pansement, loupe`],

  ecole: ['École et bureau', `
    cartable, trousse, stylo, crayon, gomme, règle, compas, équerre, cahier, classeur, agenda, calculatrice, dictionnaire,
    tableau, craie, feutre, surligneur, agrafeuse, trombone, photocopieuse, imprimante, récréation, cantine, préau,
    professeur, directeur, surveillant, élève, délégué, punition, heure de colle, bulletin, diplôme, examen, brevet,
    baccalauréat, dictée, rédaction, exposé, récitation, grammaire, conjugaison, orthographe, mathématiques, géométrie,
    fraction, pourcentage, triangle, cercle, carré, cube, pyramide, géographie, histoire, biologie, chimie, physique,
    philosophie, latin, vacances, rentrée, emploi du temps, retard, absence, antisèche, bibliothèque, laboratoire,
    amphithéâtre, université, stage, réunion, chef, collègue, démission, augmentation, retraite, grève, curriculum vitae,
    entretien d'embauche, open space, pause café, badge, cravate, présentation, télétravail, note, moyenne, sortie scolaire`],

  metiers: ['Métiers', `
    boulanger, boucher, pâtissier, cuisinier, serveur, fleuriste, coiffeur, facteur, pompier, policier, gendarme, juge,
    avocate, médecin, infirmière, dentiste, chirurgien, pharmacien, vétérinaire, plombier, électricien, maçon, menuisier,
    peintre, architecte, ingénieur, mécanicien, garagiste, chauffeur de bus, contrôleur, pilote, hôtesse de l'air,
    astronaute, capitaine, marin, pêcheur, agriculteur, berger, jardinier, bûcheron, vendeur, caissière, banquier,
    comptable, journaliste, photographe, acteur, réalisateur, chanteur, musicien, danseuse, clown, magicien, écrivain,
    traducteur, guide touristique, maître-nageur, entraîneur, arbitre, éboueur, concierge, gardien de nuit, détective,
    espion, soldat, général, maire, président, roi, pape, notaire, agent immobilier, mannequin, styliste, couturière,
    bijoutier, horloger, forgeron, ramoneur, archéologue, historien, scientifique, développeur, influenceur, youtubeur,
    livreur, déménageur, bibliothécaire, psychologue, opticien, tatoueur, croque-mort, dompteur, cascadeur, babysitteur`],

  transports: ['Transports et route', `
    bus, voiture, train, métro, tramway, avion, hélicoptère, bateau, vélo, trottinette, moto, scooter, camion, tracteur,
    ambulance, taxi, limousine, caravane, camping-car, fusée, soucoupe volante, sous-marin, montgolfière, parachute,
    deltaplane, téléphérique, télésiège, funiculaire, skateboard, rollers, monocycle, tandem, voilier, paquebot, canoë,
    pirogue, radeau, gondole, jet-ski, calèche, traîneau, ancre, voile, rame, volant, frein, klaxon, pneu, moteur, rétroviseur,
    pare-brise, essuie-glace, coffre, ceinture de sécurité, airbag, permis de conduire, feu rouge, rond-point, autoroute,
    péage, embouteillage, parking, station-service, essence, tunnel, pont, passage piéton, trottoir, panneau stop, radar,
    dépanneuse, gare, aéroport, port, quai, rail, wagon, locomotive, billet, correspondance, terminus, arrêt de bus, GPS,
    carte routière, boussole, casque, guidon, pédale, sonnette de vélo, antivol, piste cyclable, covoiturage, auto-stop,
    douane, passeport, bagage, décollage, atterrissage, turbulence, mal de mer, marée, phare, écluse`],

  nature: ['Nature et météo', `
    arbre, forêt, feuille, branche, racine, fleur, rose, tulipe, marguerite, tournesol, pissenlit, cactus, bambou, palmier,
    sapin, chêne, gland, trèfle, herbe, mousse, champ, prairie, montagne, colline, vallée, falaise, grotte, volcan, lave,
    rivière, fleuve, lac, cascade, source, marais, océan, mer, plage, sable, coquillage, algue, corail, île, désert, oasis,
    dune, jungle, savane, banquise, iceberg, glacier, neige, flocon, avalanche, verglas, grêle, pluie, orage, éclair,
    tonnerre, nuage, brouillard, vent, tempête, tornade, ouragan, tsunami, tremblement de terre, inondation, sécheresse,
    canicule, arc-en-ciel, soleil, lune, étoile, étoile filante, planète, galaxie, trou noir, éclipse, aurore boréale,
    printemps, été, automne, hiver, aube, crépuscule, minuit, ombre, caillou, rocher, diamant, or, argent, fer, pétrole,
    charbon, terre, boue, poussière, fumée, feu, cendre, glaçon, rosée, nid, terrier, ruche, toile d'araignée, plume,
    fossile, horizon, reflet, écho, pôle Nord, équateur, stalactite, geyser, récif, potager, verger, vigne, moisson`],

  corps: ['Corps et santé', `
    tête, cheveux, front, sourcil, cil, œil, nez, oreille, joue, bouche, lèvre, langue, dent, menton, barbe, moustache,
    cou, gorge, épaule, bras, coude, poignet, main, doigt, pouce, ongle, poitrine, ventre, nombril, dos, hanche, fesse,
    cuisse, genou, mollet, cheville, pied, orteil, talon, peau, os, muscle, squelette, crâne, cerveau, cœur, poumon,
    estomac, foie, sang, veine, larme, salive, sueur, ride, cicatrice, bouton d'acné, tache de rousseur, grain de beauté,
    rhume, fièvre, grippe, toux, éternuement, hoquet, migraine, allergie, coup de soleil, ampoule au pied, crampe,
    entorse, plâtre, béquille, fauteuil roulant, lunettes, lentilles, appareil dentaire, carie, sirop pour la toux,
    thermomètre, vaccin, piqûre, ordonnance, hôpital, salle d'attente, radiographie, stéthoscope, chatouille, bâillement,
    ronflement, insomnie, cauchemar, rêve, sieste, vertige, frisson, bronzage, tatouage, piercing, massage, régime`],

  vetements: ['Vêtements et style', `
    tee-shirt, chemise, pull, sweat à capuche, veste, manteau, doudoune, imperméable, jean, pantalon, short, jupe, robe,
    robe de mariée, costume, smoking, survêtement, pyjama, peignoir, maillot de bain, bikini, caleçon, culotte,
    soutien-gorge, chaussettes, collants, baskets, bottes, sandales, tongs, talons aiguilles, chaussons, lacet, chapeau,
    casquette, bonnet, béret, écharpe, foulard, gants, moufles, ceinture, bretelles, nœud papillon, sac à main, bague,
    collier, bracelet, boucles d'oreilles, montre, lunettes de soleil, couronne, broche, fermeture éclair, poche, capuche,
    manche, col roulé, dentelle, velours, cuir, fourrure, laine, coton, soie, paillettes, rayures, rouge à lèvres,
    mascara, vernis à ongles, parfum, perruque, frange, chignon, tresse, queue de cheval, dreadlocks, crête, chauve,
    défilé, uniforme, déguisement, masque, armure, kimono, kilt, tutu, cape, toge, salopette, marinière, cintre`],

  sport: ['Sport', `
    football, rugby, basket, handball, volley, tennis, ping-pong, badminton, golf, baseball, hockey, natation, plongeon,
    water-polo, surf, planche à voile, ski, snowboard, luge, patinage artistique, curling, escalade, randonnée, course à pied,
    marathon, sprint, saut en hauteur, saut à la perche, lancer de poids, javelot, gymnastique, trampoline, boxe, judo,
    karaté, escrime, lutte, sumo, équitation, cyclisme, Tour de France, formule 1, rallye, pétanque, bowling, billard,
    fléchettes, tir à l'arc, musculation, yoga, pompes, abdominaux, échauffement, vestiaire, stade, gymnase, piscine,
    patinoire, terrain, filet, raquette, ballon, sifflet, carton rouge, penalty, hors-jeu, but, gardien de but, mi-temps,
    prolongation, remplaçant, supporter, podium, médaille, trophée, champion, record, Jeux olympiques, Coupe du monde,
    dopage, blessure, parcours du combattant, plongée sous-marine, parapente, saut à l'élastique, rafting, spéléologie,
    chronomètre, dossard, relais, haltère, corde à sauter, tir au but, maillot jaune, chasse, pêche à la ligne`],

  loisirs: ['Jeux et loisirs', `
    échecs, dames, Monopoly, Scrabble, Cluedo, poker, belote, Uno, tarot, dé, puzzle, Lego, Rubik's Cube, toupie, yo-yo,
    bille, cerf-volant, poupée, peluche, cache-cache, colin-maillard, marelle, chat perché, loup-garou, action ou vérité,
    pierre-feuille-ciseaux, devinette, rébus, mots croisés, sudoku, pendu, balançoire, toboggan, manège, grande roue,
    montagnes russes, auto-tamponneuses, fête foraine, parc d'attractions, zoo, cirque, théâtre, cinéma, musée, opéra,
    concert, festival, discothèque, karaoké, bar, restaurant, pique-nique, barbecue, camping, tente, sac de couchage,
    feu de camp, colonie de vacances, croisière, musique, guitare, piano, violon, batterie, flûte, trompette, accordéon,
    saxophone, harpe, tambour, micro, enceinte, vinyle, rap, rock, jazz, danse, valse, tango, dessin, peinture, sculpture,
    poterie, couture, tricot, jardinage, bricolage, lecture, bande dessinée, manga, roman policier, collection, photo,
    tour de magie, jonglage, marionnette, escape game, laser game, paintball, karting, jeu vidéo, manette, casino, loterie`],

  technologie: ['Tech et internet', `
    ordinateur, téléphone, tablette, clavier, souris d'ordinateur, écran, webcam, clé USB, chargeur, batterie externe,
    écouteurs, montre connectée, console, réalité virtuelle, drone, robot, robot aspirateur, intelligence artificielle,
    internet, wifi, Bluetooth, réseau, code PIN, mot de passe, empreinte digitale, reconnaissance faciale, virus, pirate
    informatique, spam, e-mail, pièce jointe, lien, moteur de recherche, site web, application, mise à jour, bug, capture
    d'écran, copier-coller, corbeille, dossier, sauvegarde, nuage, QR code, code-barres, GPS de voiture, selfie, filtre,
    emoji, mème, hashtag, abonné, story, notification, commentaire, like, live, podcast, streaming, vidéo, chaîne YouTube,
    réseau social, groupe de discussion, message vocal, appel manqué, mode avion, sonnerie, répondeur, SMS, faute de frappe,
    correcteur automatique, publicité, cookies, téléchargement, satellite, antenne, télévision, radio, appareil photo,
    caméra de surveillance, microscope, télescope, laser, panneau solaire, éolienne, centrale nucléaire, pile, aimant,
    voiture électrique, imprimante 3D, traducteur automatique, cryptomonnaie, panne, écran cassé, coque de téléphone`],

  lieux: ['Pays, villes et monuments', `
    France, Espagne, Italie, Portugal, Allemagne, Belgique, Suisse, Angleterre, Irlande, Écosse, Suède, Norvège, Islande,
    Pologne, Grèce, Turquie, Russie, Maroc, Algérie, Tunisie, Égypte, Sénégal, Madagascar, Afrique du Sud, Chine, Japon,
    Inde, Thaïlande, Australie, Nouvelle-Zélande, Canada, États-Unis, Mexique, Brésil, Argentine, Pérou, Cuba, Paris, Lyon,
    Marseille, Bordeaux, Toulouse, Lille, Nantes, Strasbourg, Nice, Rennes, Montpellier, Corse, Bretagne, Normandie,
    Martinique, Réunion, Londres, Rome, Venise, Barcelone, Berlin, Amsterdam, Bruxelles, Athènes, Moscou, New York,
    Los Angeles, Las Vegas, Hollywood, Tokyo, Pékin, Dubaï, Rio de Janeiro, Antarctique, Sahara, Amazonie, Himalaya,
    Everest, Mont Blanc, Alpes, Pyrénées, Méditerranée, Atlantique, tour Eiffel, Arc de Triomphe, Louvre, Notre-Dame,
    Champs-Élysées, Mont-Saint-Michel, château de Versailles, Disneyland, tour de Pise, Colisée, Big Ben, statue de la
    Liberté, muraille de Chine, pyramides d'Égypte, Taj Mahal, Stonehenge, Triangle des Bermudes, Vatican, Monaco, Hawaï`],

  ville: ['Lieux du quotidien', `
    maison, immeuble, château, igloo, cabane, ferme, moulin, gratte-ciel, hôtel, auberge de jeunesse, boulangerie,
    pharmacie, supermarché, marché, centre commercial, librairie, banque, poste, mairie, commissariat, caserne, prison,
    tribunal, église, mosquée, synagogue, temple, cathédrale, cimetière, école, collège, lycée, crèche, maison de retraite,
    parc, jardin public, fontaine, banc, kiosque, statue, place du village, rue, impasse, ruelle, boulevard, carrefour,
    banlieue, campagne, quartier, frontière, capitale, usine, entrepôt, chantier, décharge, déchetterie, égout, catacombes,
    bunker, phare breton, plage privée, station de ski, aire de repos, salon de coiffure, salle de sport, fast-food,
    boîte de nuit, coulisses, guichet, caisse automatique, file d'attente, escalator, distributeur de billets, cabine
    d'essayage, vitrine, terrasse de café, laverie, pressing, food truck, vide-grenier, hall d'entrée, interphone,
    boîte à livres, local à poubelles, toilettes publiques, passerelle, souterrain, voisin, colocation, loyer, déménagement`],

  personnages: ['Personnages et légendes', `
    Père Noël, petite souris, lapin de Pâques, père Fouettard, sorcière, vampire, zombie, fantôme, loup-garou, momie,
    sirène, licorne, dragon, fée, lutin, ogre, géant, nain, elfe, troll, gobelin, génie, ange, diable, squelette, monstre
    du Loch Ness, yéti, extraterrestre, robot géant, super-héros, pirate, cow-boy, ninja, samouraï, viking, chevalier,
    gladiateur, pharaon, homme des cavernes, mousquetaire, princesse, prince charmant, reine, empereur, bouffon,
    épouvantail, bonhomme de neige, Petit Chaperon rouge, Cendrillon, Blanche-Neige, Belle au bois dormant, Petit Poucet,
    Chat botté, Barbe bleue, Pinocchio, Peter Pan, Robin des Bois, Zorro, Sherlock Holmes, Arsène Lupin, Dracula,
    Frankenstein, Tarzan, Batman, Superman, Spider-Man, Hulk, Astérix, Obélix, Tintin, Schtroumpf, Gaston Lagaffe, Titeuf,
    Pikachu, Mario, Sonic, Naruto, Harry Potter, Dark Vador, Yoda, Gandalf, Jack Sparrow, James Bond, Indiana Jones,
    Shrek, Simba, Nemo, Bob l'éponge, Homer Simpson, Barbie, Zeus, Hercule, Cupidon, Méduse, Cyclope, Minotaure, Poséidon,
    Merlin l'enchanteur, roi Arthur, Quasimodo, Petit Prince, D'Artagnan, Cerbère, Phénix`],

  histoire: ['Histoire et personnes célèbres', `
    Napoléon, Jeanne d'Arc, Louis XIV, Charlemagne, Vercingétorix, Jules César, Cléopâtre, Toutânkhamon, Marie-Antoinette,
    Robespierre, Victor Hugo, Molière, Jean de La Fontaine, Voltaire, Jules Verne, Charles de Gaulle, Marie Curie, Pasteur,
    Einstein, Newton, Galilée, Léonard de Vinci, Picasso, Van Gogh, Mozart, Beethoven, Christophe Colomb, Marco Polo,
    Gandhi, Nelson Mandela, Martin Luther King, Charlie Chaplin, Marilyn Monroe, Elvis Presley, Michael Jackson, Édith Piaf,
    Johnny Hallyday, Zinédine Zidane, Coluche, Neil Armstrong, Coco Chanel, Gustave Eiffel, Shakespeare, Socrate,
    Préhistoire, Moyen Âge, Renaissance, Révolution française, Antiquité, croisade, guillotine, Bastille, Joconde,
    cheval de Troie, conquête spatiale, ruée vers l'or, Titanic, imprimerie, catapulte, canon, épée, bouclier, arc,
    parchemin, sablier, trône, sceptre, blason, donjon, pont-levis, tournoi, banquet, trésor, carrosse, alchimiste,
    esclave, paysan, noble, barricade, drapeau, hymne national, constitution, élection, traité de paix, armistice`],

  idees: ['Émotions et idées', `
    amour, amitié, haine, colère, tristesse, joie, peur, honte, jalousie, ennui, surprise, fierté, courage, timidité,
    patience, paresse, gourmandise, avarice, orgueil, curiosité, confiance, trahison, mensonge, vérité, secret, promesse,
    pardon, vengeance, regret, nostalgie, espoir, chance, malchance, hasard, destin, liberté, justice, égalité, paix,
    guerre, pouvoir, richesse, pauvreté, succès, échec, victoire, défaite, solitude, famille, enfance, adolescence,
    vieillesse, mort, naissance, anniversaire, mariage, divorce, fiançailles, coup de foudre, rupture, baiser, câlin,
    sourire, rire, fou rire, cri, silence, bruit, odeur, goût, douceur, vitesse, lenteur, temps, éternité, passé, présent,
    futur, mémoire, oubli, idée, imagination, intelligence, bêtise, humour, sarcasme, politesse, gentillesse, méchanceté,
    beauté, laideur, rumeur, superstition, tradition, mode, habitude, erreur, excuse, dispute, réconciliation, complot,
    urgence, danger, aventure, mystère, défi, record du monde, fatigue, stress, gêne, panique, déjà-vu, karma, tabou`],

  actions: ['Actions', `
    dormir, manger, boire, courir, marcher, sauter, nager, voler, tomber, grimper, danser, chanter, crier, chuchoter,
    pleurer, rougir, transpirer, trembler, bâiller, éternuer, ronfler, rêver, rire aux éclats, applaudir, siffler, lire,
    écrire, dessiner, compter, réfléchir, oublier, chercher, trouver, perdre, gagner, tricher, mentir, promettre, embrasser,
    draguer, séduire, se marier, se disputer, bouder, espionner, surveiller, se cacher, poursuivre, fuir, attaquer,
    défendre, cambrioler, acheter, vendre, négocier, payer, emprunter, offrir, partager, jeter, recycler, ranger, nettoyer,
    cuisiner, éplucher, mélanger, goûter, griller, congeler, laver, repasser, coudre, réparer, casser, construire, démolir,
    creuser, planter, arroser, cueillir, tondre, pêcher, chasser, conduire, freiner, doubler, se garer, voyager, bronzer,
    plonger, camper, téléphoner, photographier, filmer, enregistrer, imprimer, effacer, voter, manifester, obéir, désobéir,
    encourager, féliciter, critiquer, insulter, menacer, remercier, s'excuser, attendre, se dépêcher, se perdre, faire la queue,
    se maquiller, se raser, se coiffer, s'habiller, se déguiser, prier, méditer, hypnotiser, soulever, pousser, tirer, lancer`],

  fetes: ['Fêtes et vie de tous les jours', `
    Noël, réveillon, sapin de Noël, guirlande, boule de neige, chaussette de Noël, calendrier de l'avent, bûche, galette
    des rois, fève, Chandeleur, Carnaval, Saint-Valentin, Pâques, chasse aux œufs, poisson d'avril, fête des mères,
    fête de la musique, 14 Juillet, feu d'artifice, bal, Halloween, Ramadan, Hanoucca, Nouvel An chinois, bonne résolution,
    cadeau, papier cadeau, bougie d'anniversaire, ballon de baudruche, confettis, cotillons, piñata, gâteau d'anniversaire,
    invitation, invité surprise, discours, demoiselle d'honneur, alliance, lune de miel, enterrement de vie de garçon,
    baptême, parrain, marraine, grand-mère, grand-père, cousin, jumeaux, beau-père, belle-mère, bébé, biberon, couche,
    tétine, poussette, doudou, argent de poche, tirelire, carte bancaire, pourboire, soldes, ticket de caisse, facture,
    impôts, assurance, amende, courses, liste de courses, petit déjeuner, goûter, apéritif, dessert, ménage, vaisselle,
    lessive, grasse matinée, embrassade, poignée de main, clin d'œil, gros mot, blague, ragot, gaffe, surnom, signature,
    rendez-vous, retardataire, week-end, lundi matin, jour férié, pont de mai, changement d'heure, photo de classe`],
};

const decouper = (texte) => [...new Set(texte.replace(/\s+/g, ' ').split(',').map((m) => m.trim()).filter(Boolean))];

export const CATEGORIES = Object.entries(THEMES).map(([id, [nom, texte]]) => ({ id, nom, mots: decouper(texte) }));
export const TOUS_LES_MOTS = [...new Set(CATEGORIES.flatMap((c) => c.mots))];

/** Mots des thèmes choisis + mots perso, sans doublon. */
export function motsPour(themes, perso = []) {
  const choisis = CATEGORIES.filter((c) => !themes?.length || themes.includes(c.id)).flatMap((c) => c.mots);
  return [...new Set([...perso, ...choisis])];
}
