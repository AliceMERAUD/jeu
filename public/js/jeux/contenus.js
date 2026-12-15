// Questions, destinations, thèmes et choses à voir. Une ligne = un élément : ajoute les tiens ici.
const lignes = (t) => t.trim().split('\n').map((l) => l.trim().replace(/ ([?!:»])/g, '\u00a0$1')).filter(Boolean);

/** Qui du bus… ? */
export const QUESTIONS = lignes(`
  Qui raterait son arrêt en dormant ?
  Qui parlerait au chauffeur pendant tout le trajet ?
  Qui a le sac le plus lourd pour rien ?
  Qui a déjà mangé son pique-nique avant le départ ?
  Qui oublierait sa valise dans la soute ?
  Qui mettrait de la musique sans écouteurs ?
  Qui demande « on arrive quand ? » toutes les dix minutes ?
  Qui ronflerait le plus fort ?
  Qui deviendrait ami avec un inconnu en cinq minutes ?
  Qui se perdrait sur une aire d’autoroute ?
  Qui a le plus d’onglets ouverts sur son téléphone ?
  Qui répond aux messages trois jours après ?
  Qui a toujours 2 % de batterie ?
  Qui envoie des messages vocaux de quatre minutes ?
  Qui prend cinquante photos pour en garder une ?
  Qui pourrait passer une semaine sans téléphone ?
  Qui ne pourrait pas tenir une heure sans téléphone ?
  Qui regarde la fin d’un film avant le début ?
  Qui pleure devant les dessins animés ?
  Qui raconte la fin des séries sans faire exprès ?
  Qui connaît toutes les paroles par cœur ?
  Qui chante faux avec le plus de confiance ?
  Qui danserait sans musique ?
  Qui gagnerait un concours de karaoké ?
  Qui deviendra célèbre ?
  Qui passera à la télé pour une raison bizarre ?
  Qui ferait un bon président ?
  Qui ferait un très mauvais président ?
  Qui pourrait être un agent secret sans que personne ne le sache ?
  Qui ne sait pas garder un secret ?
  Qui ment le mieux ?
  Qui rit au pire moment ?
  Qui a le rire le plus contagieux ?
  Qui fait les blagues les plus nulles ?
  Qui rit à ses propres blagues ?
  Qui comprend les blagues cinq minutes après ?
  Qui survivrait le plus longtemps sur une île déserte ?
  Qui mourrait en premier dans un film d’horreur ?
  Qui irait voir d’où vient le bruit dans la cave ?
  Qui survivrait à une invasion de zombies ?
  Qui négocierait avec les zombies ?
  Qui adopterait un animal dangereux en disant « il est gentil » ?
  Qui a peur d’une toute petite araignée ?
  Qui sauverait tout le monde en cas de catastrophe ?
  Qui filmerait la catastrophe au lieu d’aider ?
  Qui gagnerait au loto et perdrait le ticket ?
  Qui dépenserait tout son argent en une journée ?
  Qui a toujours de la monnaie sur soi ?
  Qui dit « je te rembourse demain » ?
  Qui fait les courses en ayant faim ?
  Qui finit l’assiette des autres ?
  Qui mangerait une pizza froide au petit déjeuner ?
  Qui goûterait n’importe quel plat sans poser de question ?
  Qui raterait des pâtes ?
  Qui ferait brûler de l’eau ?
  Qui pourrait ouvrir un restaurant ?
  Qui vole des frites en disant « juste une » ?
  Qui prend une heure pour choisir au restaurant ?
  Qui change d’avis trois fois avant de commander ?
  Qui arrive toujours en retard ?
  Qui dit « j’arrive » en étant encore au lit ?
  Qui arrive une heure en avance par peur d’être en retard ?
  Qui met dix réveils et n’en entend aucun ?
  Qui est de mauvaise humeur avant midi ?
  Qui pourrait dormir quinze heures d’affilée ?
  Qui s’endormirait debout ?
  Qui parle en dormant ?
  Qui a le plus de vêtements qu’il ne met jamais ?
  Qui met toujours la même tenue ?
  Qui sortirait en chaussettes et claquettes sans problème ?
  Qui passe le plus de temps devant le miroir ?
  Qui a la chambre la plus en bazar ?
  Qui range sa chambre par couleur ?
  Qui perd ses clés toutes les semaines ?
  Qui cherche son téléphone en l’ayant à la main ?
  Qui casse tout ce qu’il touche ?
  Qui tomberait en montant une seule marche ?
  Qui se cogne dans les portes vitrées ?
  Qui est le plus mauvais perdant ?
  Qui triche aux jeux de société ?
  Qui ne lit jamais les règles ?
  Qui explique les règles pendant une heure ?
  Qui gagnerait un bras de fer ?
  Qui finirait un marathon ?
  Qui prendrait un taxi au milieu du marathon ?
  Qui fait du sport une fois et en parle pendant un mois ?
  Qui achèterait une salle de sport sans y aller ?
  Qui conduirait le mieux ce bus ?
  Qui se tromperait de bus ?
  Qui monterait dans un avion sans savoir où il va ?
  Qui partirait en voyage avec un seul sac ?
  Qui prendrait quatre valises pour un week-end ?
  Qui se perd même avec un GPS ?
  Qui parle toutes les langues avec des gestes ?
  Qui pourrait vivre à l’autre bout du monde ?
  Qui aurait le mal du pays au bout d’une heure ?
  Qui a le meilleur conseil à donner ?
  Qui donne des conseils sans jamais les suivre ?
  Qui appellerait-on en pleine nuit pour un problème ?
  Qui ne décrocherait jamais le téléphone ?
  Qui organise toujours tout ?
  Qui dit « on verra » et ne vient jamais ?
  Qui invente des excuses incroyables ?
  Qui pourrait convaincre n’importe qui de n’importe quoi ?
  Qui a toujours raison, d’après lui ou elle ?
  Qui s’excuse même quand ce n’est pas sa faute ?
  Qui parle le plus vite ?
  Qui coupe la parole sans s’en rendre compte ?
  Qui a le plus d’histoires bizarres à raconter ?
  Qui exagère tout ce qu’il raconte ?
  Qui croirait n’importe quelle fausse information ?
  Qui pense être suivi par le gouvernement ?
  Qui a déjà parlé à une plante ?
  Qui parle aux animaux comme à des humains ?
  Qui finirait avec vingt chats ?
  Qui a été l’enfant le plus insupportable ?
  Qui était le chouchou des profs ?
  Qui se faisait toujours prendre en classe ?
  Qui copiait le mieux sans jamais se faire attraper ?
  Qui pourrait devenir prof ?
  Qui inventera quelque chose d’utile ?
  Qui inventera quelque chose de complètement inutile ?
  Qui aurait sa propre émission de télé ?
  Qui ferait le meilleur méchant dans un film ?
  Qui jouerait le héros ?
  Qui serait le personnage qui fait rire ?
  Qui aurait le super-pouvoir le plus nul ?
  Qui utiliserait un super-pouvoir pour ne rien faire ?
  Qui voyagerait dans le temps et casserait tout ?
  Qui serait roi ou reine au Moyen Âge ?
  Qui serait le bouffon du roi ?
  Qui trouverait un trésor par accident ?
  Qui se ferait arrêter par erreur ?
  Qui s’évaderait de prison avec un plan ridicule ?
  Qui pourrait vivre dans une cabane au milieu de la forêt ?
  Qui appellerait un expert pour changer une ampoule ?
  Qui répare tout avec du scotch ?
  Qui garde des objets « au cas où » ?
  Qui a le fond d’écran le plus gênant ?
  Qui aurait honte si on lisait son historique ?
  Qui a encore un doudou ?
  Qui fait le meilleur câlin ?
  Qui offre les meilleurs cadeaux ?
  Qui oublie tous les anniversaires ?
  Qui pleurera au mariage des autres ?
  Qui sera encore en train de jouer à ça dans vingt ans ?
  Qui va proposer une dernière partie ?
`);

/** Le passager sans billet. */
export const DESTINATIONS = lignes(`
  Une plage
  Une station de ski
  Un parc d’attractions
  Un zoo
  Un aquarium
  Un cirque
  Un stade de foot
  Une piscine municipale
  Une patinoire
  Un bowling
  Un cinéma
  Un théâtre
  Un musée
  Une bibliothèque
  Un concert
  Une boîte de nuit
  Un mariage
  Un camping
  Une ferme
  Une forêt
  Un refuge de montagne
  Une île déserte
  Un bateau de croisière
  Un sous-marin
  Un avion
  Une station spatiale
  Une gare
  Un aéroport
  Une aire d’autoroute
  Une station-service
  Un supermarché
  Un marché de Noël
  Un centre commercial
  Un fast-food
  Un grand restaurant
  Une boulangerie
  Un salon de coiffure
  Un hôpital
  Un cabinet de dentiste
  Une école primaire
  Une université
  Une colonie de vacances
  Une caserne de pompiers
  Un commissariat
  Un tribunal
  Une prison
  Une banque
  Un casino
  Un château hanté
  Un château fort au Moyen Âge
  Une pyramide
  Un bateau pirate
  Un plateau de tournage
  Un studio de télé
  Une fête foraine
  Un chantier
  Une usine de chocolat
  Un laboratoire secret
  Un spa
  Une base au pôle Nord
  La tour Eiffel
  Un vide-grenier
`);

/** De 1 à 10 : question | ce que vaut un 1 | ce que vaut un 10. */
export const THEMES_DIX = lignes(`
  Ton voisin de bus s’endort sur ton épaule. Tu fais quoi ? | très gentil | complètement excessif
  Le bus tombe en panne au milieu de nulle part. Ta réaction ? | super calme | panique totale
  Le chauffeur fait une annonce au micro. Il dit quoi ? | rassurant | terrifiant
  Tu trouves un objet sous ton siège. C’est quoi ? | sans intérêt | incroyable
  Une odeur arrive dans le bus. Elle vient de quoi ? | délicieuse | insupportable
  Tu dois rester 24 heures avec une seule chose à manger. Laquelle ? | l’enfer | le paradis
  Quel animal ferait un bon compagnon de voyage ? | très mauvaise idée | compagnon parfait
  Tu arrives en retard. Quelle excuse donnes-tu ? | crédible | impossible à croire
  Quel cadeau offrir à quelqu’un qu’on connaît à peine ? | trop peu | beaucoup trop
  Quelle chanson mettre à fond dans le bus ? | tout le monde râle | tout le monde chante
  Tu as un super-pouvoir. Lequel ? | complètement inutile | surpuissant
  Un fantôme habite chez toi. Que fait-il ? | adorable | terrifiant
  Tu croises une célébrité. Comment la salues-tu ? | très discret | très gênant
  Qu’est-ce que tu emportes sur une île déserte ? | inutile | indispensable
  Quel métier ferais-tu pendant un an ? | jamais de la vie | le rêve
  Tu dois faire peur à quelqu’un. Tu dis quoi ? | pas effrayant du tout | glaçant
  Quel bruit fait ta voiture ? | silencieux | inquiétant
  Comment annonces-tu que tu as mangé le dernier gâteau ? | honnête et simple | grand mélodrame
  Tu as gagné un concours. Quel est le prix ? | minable | fabuleux
  Quelle bêtise as-tu pu faire enfant ? | toute petite | catastrophe nationale
  Que dit un pirate pour se présenter ? | timide | légendaire
  Quel déguisement porter à une fête ? | passe inaperçu | on ne voit que toi
  Que trouve-t-on dans la soupe de la sorcière ? | presque bon | immonde
  Tu ouvres la porte et tu vois… ? | banal | impossible
  Comment réveiller quelqu’un ? | tout en douceur | très violent
  Quelle est la pire chose à dire à un mariage ? | un peu maladroit | tout est annulé
  Quel sport pratiquer en arrivant ? | zéro effort | exploit surhumain
  Comment draguer dans un bus, version poème ? | très nul | irrésistible
  Quelle règle ajouter au règlement du bus ? | très raisonnable | totalement absurde
  Tu es président pour un jour. Première décision ? | prudente | révolutionnaire
  Un extraterrestre te demande à quoi servent les humains. Tu réponds ? | flatteur | désespérant
  Que fait ton chat pendant ton absence ? | rien du tout | plan de domination mondiale
  Quel plat servir à tes beaux-parents ? | zéro risque | scandale assuré
  Tu appelles un numéro au hasard. Que dis-tu ? | poli | on te raccroche au nez
  Quelle est la pire météo pour un pique-nique ? | un peu embêtant | apocalypse
  Comment fêter une bonne note ? | très sobre | hors de contrôle
  Que fais-tu si l’ascenseur se bloque ? | patient | comme dans un film d’action
  Quel nom donner à un groupe de rock ? | très sage | très dangereux
  Que crie le public à la fin de ton spectacle ? | insultant | adoration
  Quel objet lancer pour se défendre ? | inoffensif | redoutable
  Ton téléphone a 1 % de batterie. Ton dernier message ? | banal | bouleversant
  Que dit ta grand-mère quand tu n’as pas fini ton assiette ? | compréhensive | dramatique
  Comment traverser une rivière ? | malin | complètement fou
  Quel monstre vit au fond du lac ? | mignon | cauchemar
  Que ferais-tu pour un million d’euros ? | presque rien | vraiment n’importe quoi
  Quelle phrase ne jamais dire à un policier ? | un peu risqué | directement en prison
  Quel cri pousses-tu en voyant une araignée ? Fais-le ! | courageux | sirène de pompier
  Imite un moteur qui démarre. | trottinette | fusée
  Fais une grimace. | à peine visible | monstrueuse
  Dis bonjour. | glacial | beaucoup trop content
  Éternue. | tout discret | tremblement de terre
  Raconte ta journée d’hier. | ennuyeuse à mourir | digne d’un film
  Invente un titre de film. | film pour s’endormir | film de l’année
  Quel temps de trajet est acceptable pour aller voir un ami ? | flemme totale | preuve d’amour
  Que réponds-tu à « tu me prêtes ton téléphone ? » | généreux | garde du corps
  Quel est ton niveau de politesse au volant ? | un ange | un démon
  Tu dois quitter une soirée. Comment fais-tu ? | élégant | désastreux
  Que fait un robot qui a un bug ? | presque normal | fin du monde
  Quel parfum de glace inventer ? | dégoûtant | génial
  Que dit un bébé qui saurait parler ? | mignon | très inquiétant
`).map((l) => { const [texte, bas, haut] = l.split('|').map((x) => x.trim()); return { texte, bas, haut }; });

/** Cases qui montrent des inconnus : on les coche sans photo, même si les photos sont obligatoires. */
export const SANS_PHOTO = new Set(['Passager qui dort', 'Quelqu’un qui chante en voiture', 'Quelqu’un qui court', 'Quelqu’un qui fait coucou', 'Personne en costume', 'Poussette', 'Agent de police']);

/** Bingo de la fenêtre, selon le trajet. */
export const VUES = {
  route: { nom: 'Autoroute', choses: lignes(`
    Camion rouge
    Camion-citerne
    Un autre car
    Caravane
    Camping-car
    Moto
    Voiture décapotable
    Voiture jaune
    Voiture avec un vélo accroché
    Coffre de toit
    Remorque
    Convoi exceptionnel
    Voiture de police ou gendarmerie
    Ambulance ou pompiers
    Dépanneuse
    Péage
    Aire de repos
    Station-service
    Pont au-dessus de la route
    Tunnel
    Radar
    Panneau 130
    Panneau marron touristique
    Travaux
    Cônes orange
    Borne d’appel orange
    Éolienne
    Pylône électrique
    Plaque étrangère
    Plaque avec le chiffre 77
    Voiture d’auto-école
    Passager qui dort
    Quelqu’un qui chante en voiture
    Camion transportant des voitures
    Barrière antibruit
    Bouchon
    Panneau lumineux
    Sortie numéro 12
  `) },
  ville: { nom: 'Ville', choses: lignes(`
    Boulangerie
    Pharmacie
    Feu rouge
    Passage piéton
    Vélo
    Trottinette
    Tramway ou métro
    Bus de ville
    Taxi
    Église
    Mairie
    École
    Fontaine
    Statue
    Grue de chantier
    Graffiti
    Chien en laisse
    Chat à une fenêtre
    Poussette
    Quelqu’un qui court
    Parapluie
    Kebab
    Coiffeur avec un jeu de mots
    Terrasse de café
    Affiche de cinéma
    Boîte aux lettres jaune
    Linge qui sèche
    Balcon fleuri
    Personne en costume
    Quelqu’un qui fait coucou
    Pigeon
    Rond-point
    Camion poubelle
    Agent de police
    Immeuble de plus de 10 étages
    Horloge
    Distributeur de billets
    Arrêt de bus
  `) },
  campagne: { nom: 'Campagne', choses: lignes(`
    Vache
    Mouton
    Cheval
    Âne
    Chèvre
    Tracteur
    Botte de foin
    Champ de maïs
    Tournesols
    Vignes
    Éolienne solitaire
    Château d’eau
    Château
    Clocher
    Cimetière
    Moulin
    Rivière
    Étang ou lac
    Pont en pierre
    Forêt
    Arbre tout seul dans un champ
    Maison aux volets bleus
    Maison abandonnée
    Piscine
    Trampoline
    Portique ou balançoire
    Barrière en bois
    Héron ou grand oiseau
    Rapace
    Épouvantail
    Serre
    Silo
    Terrain de foot
    Passage à niveau
    Train
    Panneau « vente de miel »
    Montagne ou colline
    Cabane
  `) },
  bus: { nom: 'Dans le bus', choses: lignes(`
    Quelqu’un du groupe qui bâille
    Quelqu’un du groupe qui dort la bouche ouverte
    Quelqu’un du groupe qui mange
    Quelqu’un du groupe qui se recoiffe
    Quelqu’un du groupe qui cherche un truc dans son sac
    Quelqu’un du groupe qui rit tout seul devant son téléphone
    Quelqu’un du groupe qui demande « on arrive quand ? »
    Quelqu’un du groupe qui chante
    Quelqu’un du groupe qui a perdu un écouteur
    Quelqu’un du groupe qui raconte une histoire déjà racontée
    Quelqu’un du groupe qui se plaint du froid ou du chaud
    Quelqu’un du groupe qui emprunte un chargeur
    Quelqu’un du groupe qui fait une partie sans nous
    Deux personnes du groupe habillées pareil
    Chaussettes dépareillées
    Lacet défait
    Gourde
    Paquet de chips
    Bonbons
    Sandwich
    Miettes sur un siège
    Livre en papier
    Jeu de cartes
    Écouteurs emmêlés
    Téléphone à moins de 10 %
    Écran de téléphone cassé
    Coque de téléphone rigolote
    Porte-clés
    Peluche
    Oreiller de voyage
    Casquette à l’envers
    Lunettes de soleil à l’intérieur
    Pull de couleur vive
    Sac jaune ou orange
    Sac posé sur un siège
    Marteau brise-vitre
    Ceinture de sécurité attachée
    Panneau « issue de secours »
    Rideau ou pare-soleil
    Reflet de quelqu’un dans la vitre
  `) },
  // {X} devient le prénom de quelqu'un du groupe, tiré au hasard.
  missions: { nom: 'Missions secrètes', choses: lignes(`
    Fais bâiller {X}
    Fais dire « ananas » à {X}
    Fais chanter {X}
    Fais rire {X} sans parler
    Fais-toi offrir à manger par {X}
    Fais raconter un souvenir de vacances à {X}
    Fais regarder {X} par la fenêtre en disant « t’as vu ? »
    Fais dire « je ne sais pas » à {X}
    Fais dire un chiffre à {X}, sans le demander
    Fais imiter un animal à {X}
    Fais retirer un écouteur à {X}
    Fais-toi montrer une photo par {X}
    Fais dire « n’importe quoi » à {X}
    Fais chercher quelque chose dans son sac à {X}
    Fais faire un check à {X}
    Fais applaudir {X}
    Fais deviner un film à {X} en mimant
    Fais répéter la même phrase deux fois à {X}
    Fais-toi faire un compliment par {X}
    Fais compter {X} à voix haute
    Fais parler {X} avec un accent
    Fais regarder l’heure à {X}
    Fais dire le prénom de quelqu’un d’autre à {X}
    Fais choisir {X} entre deux choses absurdes
    Fais dire « c’est pas faux » à {X}
    Fais-toi prêter un objet par {X}
    Fais lever les deux bras à {X}
    Fais expliquer une règle de jeu à {X}
    Fais parler {X} de nourriture pendant une minute
    Fais dire « promis » à {X}
    Fais faire une grimace à {X}
    Fais demander « pourquoi ? » à {X}
    Fais raconter une blague à {X}
    Fais se recoiffer {X}
    Fais dire un mot en anglais à {X}
    Fais croire un tout petit mensonge à {X}, puis avoue
  `) },
};
