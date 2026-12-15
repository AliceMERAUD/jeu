// Questions, destinations, thèmes et choses à voir. Une ligne = un élément : ajoute les tiens ici.
// « # id | Nom » commence un paquet que les joueurs peuvent cocher ou non. « # id » tout seul continue un paquet déjà commencé.
const propreLigne = (l) => l.trim().replace(/ ([?!:»])/g, '\u00a0$1');
const lignes = (t) => t.trim().split('\n').map(propreLigne).filter(Boolean);
function ranger(t, lire = (x) => x) {
  const paquets = [];
  let actuel;
  for (const l of lignes(t)) {
    if (l[0] === '#') {
      const [id, nom] = l.slice(1).split('|').map((x) => x.trim());
      actuel = paquets.find((p) => p.id === id);
      if (!actuel) paquets.push(actuel = { id, nom, idees: [] });
    } else actuel.idees.push(lire(l));
  }
  return paquets;
}

/** Qui du bus… ? */
const QUI = ranger(`
  # bus | Dans le bus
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
  # telephone | Téléphone et messages
  Qui a le plus d’onglets ouverts sur son téléphone ?
  Qui répond aux messages trois jours après ?
  Qui a toujours 2 % de batterie ?
  Qui envoie des messages vocaux de quatre minutes ?
  Qui prend cinquante photos pour en garder une ?
  Qui pourrait passer une semaine sans téléphone ?
  Qui ne pourrait pas tenir une heure sans téléphone ?
  # spectacle | Films, musique et célébrité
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
  # blagues | Secrets et blagues
  Qui pourrait être un agent secret sans que personne ne le sache ?
  Qui ne sait pas garder un secret ?
  Qui ment le mieux ?
  Qui rit au pire moment ?
  Qui a le rire le plus contagieux ?
  Qui fait les blagues les plus nulles ?
  Qui rit à ses propres blagues ?
  Qui comprend les blagues cinq minutes après ?
  # survie | Aventure et catastrophes
  Qui survivrait le plus longtemps sur une île déserte ?
  Qui mourrait en premier dans un film d’horreur ?
  Qui irait voir d’où vient le bruit dans la cave ?
  Qui survivrait à une invasion de zombies ?
  Qui négocierait avec les zombies ?
  Qui adopterait un animal dangereux en disant « il est gentil » ?
  Qui a peur d’une toute petite araignée ?
  Qui sauverait tout le monde en cas de catastrophe ?
  Qui filmerait la catastrophe au lieu d’aider ?
  # manger | Argent et nourriture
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
  # retard | Retards et sommeil
  Qui arrive toujours en retard ?
  Qui dit « j’arrive » en étant encore au lit ?
  Qui arrive une heure en avance par peur d’être en retard ?
  Qui met dix réveils et n’en entend aucun ?
  Qui est de mauvaise humeur avant midi ?
  Qui pourrait dormir quinze heures d’affilée ?
  Qui s’endormirait debout ?
  Qui parle en dormant ?
  # bazar | Style et bazar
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
  # jeux | Jeux et sport
  Qui est le plus mauvais perdant ?
  Qui triche aux jeux de société ?
  Qui ne lit jamais les règles ?
  Qui explique les règles pendant une heure ?
  Qui gagnerait un bras de fer ?
  Qui finirait un marathon ?
  Qui prendrait un taxi au milieu du marathon ?
  Qui fait du sport une fois et en parle pendant un mois ?
  Qui achèterait une salle de sport sans y aller ?
  # voyage | Voyage
  Qui conduirait le mieux ce bus ?
  Qui se tromperait de bus ?
  Qui monterait dans un avion sans savoir où il va ?
  Qui partirait en voyage avec un seul sac ?
  Qui prendrait quatre valises pour un week-end ?
  Qui se perd même avec un GPS ?
  Qui parle toutes les langues avec des gestes ?
  Qui pourrait vivre à l’autre bout du monde ?
  Qui aurait le mal du pays au bout d’une heure ?
  # amis | Entre amis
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
  # ecole | École et avenir
  Qui a été l’enfant le plus insupportable ?
  Qui était le chouchou des profs ?
  Qui se faisait toujours prendre en classe ?
  Qui copiait le mieux sans jamais se faire attraper ?
  Qui pourrait devenir prof ?
  Qui inventera quelque chose d’utile ?
  Qui inventera quelque chose de complètement inutile ?
  Qui aurait sa propre émission de télé ?
  # fiction | Dans un film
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
  # manies | Petites manies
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
  # bus
  Qui prendrait deux sièges pour s’étaler ?
  Qui incline son siège sans prévenir ?
  Qui connaît déjà le prénom du chauffeur ?
  Qui a pris la place près de la fenêtre sans demander ?
  Qui sera malade au premier virage ?
  Qui a besoin d’une pause toilettes dix minutes après le départ ?
  Qui applaudit le chauffeur à l’arrivée ?
  Qui remonterait dans le mauvais bus après la pause ?
  Qui a le casse-croûte qui sent le plus fort ?
  Qui a retiré ses chaussures ?
  Qui garde le sac des autres sur ses genoux ?
  Qui a réservé le fond du bus avant tout le monde ?
  # voyage
  Qui a imprimé le billet « au cas où » ?
  Qui fait sa valise cinq minutes avant de partir ?
  Qui ramène un souvenir inutile à chaque voyage ?
  Qui prend un coup de soleil en hiver ?
  Qui visite tout en courant, avec une liste ?
  Qui ne parle que de son dernier voyage ?
  Qui demanderait son chemin à un arbre ?
  Qui oublierait quelqu’un sur l’aire de repos ?
  # telephone
  Qui a 12 000 photos sur son téléphone ?
  Qui met un pouce en réponse à un long message ?
  Qui regarde une vidéo à fond dans le silence ?
  Qui a déjà envoyé un message à la mauvaise personne ?
  # manger
  Qui a déjà fini les chips de tout le monde ?
  Qui cache ses bonbons pour ne pas partager ?
  Qui met du ketchup sur absolument tout ?
  # amis
  Qui prépare les surprises et vend la mèche ?
  Qui retient tout ce qu’on lui raconte ?
  Qui arriverait à fâcher deux meilleurs amis par accident ?
  # survie
  Qui ferait du stop et se tromperait de direction ?
  Qui saurait changer une roue crevée ?
  Qui lancerait les recherches avec un sifflet ?
`);

/** Le passager sans billet. */
const LIEUX = ranger(`
  # vacances | Vacances et loisirs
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
  # voyage | Sur la route
  Une gare
  Un aéroport
  Une aire d’autoroute
  Une station-service
  # ville | En ville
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
  # insolite | Lieux insolites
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
  # voyage
  Un dépôt de bus
  Un péage
  Un port
  Un tunnel sous la mer
  Un car-ferry
  Une gare routière
  Un embouteillage géant
  Un hôtel au bord de l’autoroute
  # vacances
  Un festival de musique
  Une auberge de jeunesse
  Un marché de Provence
  Un parc aquatique
  Un sentier de randonnée
  Un centre équestre
  Une grotte
  Un phare
  # ville
  Une laverie
  Une mairie
  Un lycée un jour d’examen
  Un vétérinaire
  Un garage
  Une déchetterie
  Une pharmacie de nuit
  Une salle de sport
  # insolite
  Un volcan
  Le Père Noël et son atelier
  Une planète inconnue
  Le musée des chaussettes perdues
  Une cabane dans les arbres
  L’intérieur d’une baleine
  Le plateau d’un jeu télévisé
  Une ville fantôme du Far West
`);

/** De 1 à 10 : question | ce que vaut un 1 | ce que vaut un 10. */
const DIX = ranger(`
  # bus | Dans le bus et en voyage
  Ton voisin de bus s’endort sur ton épaule. Tu fais quoi ? | très gentil | complètement excessif
  Le bus tombe en panne au milieu de nulle part. Ta réaction ? | super calme | panique totale
  Le chauffeur fait une annonce au micro. Il dit quoi ? | rassurant | terrifiant
  Tu trouves un objet sous ton siège. C’est quoi ? | sans intérêt | incroyable
  Une odeur arrive dans le bus. Elle vient de quoi ? | délicieuse | insupportable
  # quotidien | Vie de tous les jours
  Tu dois rester 24 heures avec une seule chose à manger. Laquelle ? | l’enfer | le paradis
  Quel animal ferait un bon compagnon de voyage ? | très mauvaise idée | compagnon parfait
  Tu arrives en retard. Quelle excuse donnes-tu ? | crédible | impossible à croire
  Quel cadeau offrir à quelqu’un qu’on connaît à peine ? | trop peu | beaucoup trop
  Quelle chanson mettre à fond dans le bus ? | tout le monde râle | tout le monde chante
  # imagination | Imagination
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
  # mime | À jouer ou à mimer
  Quel cri pousses-tu en voyant une araignée ? Fais-le ! | courageux | sirène de pompier
  Imite un moteur qui démarre. | trottinette | fusée
  Fais une grimace. | à peine visible | monstrueuse
  Dis bonjour. | glacial | beaucoup trop content
  Éternue. | tout discret | tremblement de terre
  # histoires | Petites histoires
  Raconte ta journée d’hier. | ennuyeuse à mourir | digne d’un film
  Invente un titre de film. | film pour s’endormir | film de l’année
  Quel temps de trajet est acceptable pour aller voir un ami ? | flemme totale | preuve d’amour
  Que réponds-tu à « tu me prêtes ton téléphone ? » | généreux | garde du corps
  Quel est ton niveau de politesse au volant ? | un ange | un démon
  Tu dois quitter une soirée. Comment fais-tu ? | élégant | désastreux
  Que fait un robot qui a un bug ? | presque normal | fin du monde
  Quel parfum de glace inventer ? | dégoûtant | génial
  Que dit un bébé qui saurait parler ? | mignon | très inquiétant
  # bus
  Que fait le passager du siège d’à côté ? | voisin idéal | voisin de cauchemar
  Que trouves-tu dans la soute ? | une valise normale | impossible à expliquer
  Le contrôleur arrive et tu n’as pas ton billet. Tu dis quoi ? | très honnête | mensonge énorme
  Quel sandwich manger dans un bus fermé ? | très discret | odeur interdite
  Comment demandes-tu une pause toilettes au chauffeur ? | très poli | urgence absolue
  Quel arrêt ridicule le bus pourrait-il faire ? | presque normal | totalement absurde
  Quelqu’un a pris ta place. Que fais-tu ? | je laisse | c’est la guerre
  Combien de temps tiens-tu sans demander « on arrive quand ? » | cinq secondes | jusqu’au bout du monde
  Quel bagage emporter pour deux jours ? | trop petit | beaucoup trop grand
  Décris la conduite du chauffeur. | un escargot | pilote de course
  Que crie le GPS quand tu te trompes de route ? | patient | à bout de nerfs
  Que vois-tu par la fenêtre ? | très banal | incroyable
  Quel surnom donner à ce bus ? | ennuyeux | légendaire
  Comment occuper huit heures de trajet ? | à mourir d’ennui | le temps passe trop vite
  Que se passe-t-il sur l’aire d’autoroute ? | rien du tout | une folie totale
  # quotidien
  Ton réveil n’a pas sonné. Que fais-tu ? | zen | panique
  On te sert un plat que tu détestes. Tu dis quoi ? | très poli | scandale
  Quelle note donnes-tu à ta chambre, et pourquoi ? | zone sinistrée | palace
  Ton voisin fait du bruit à minuit. Que fais-tu ? | rien | vengeance terrible
  # imagination
  Quel panneau de signalisation inventer ? | utile | complètement idiot
  Quel moteur mettre dans une poussette ? | tout doux | fusée
  Quel cadeau rapporter de la Lune ? | un caillou | inimaginable
  # mime
  Imite un klaxon. | vélo d’enfant | camion de 40 tonnes
  Fais l’annonce « prochain arrêt ». | endormi | star de la radio
  Imite quelqu’un qui dort dans le bus. | bébé calme | tronçonneuse
  Dis au revoir à quelqu’un resté sur le quai. | froid | film dramatique
  # histoires
  Raconte ton pire trajet. | juste un peu long | catastrophe totale
  Raconte comment tu as raté ton bus. | crédible | totalement incroyable
  Annonce que le bus a du retard. | quelques minutes | l’année prochaine
`, (l) => { const [texte, bas, haut] = l.split('|').map((x) => x.trim()); return { texte, bas, haut }; });

/** Cases qui montrent des inconnus : on les coche sans photo, même si les photos sont obligatoires. */
export const SANS_PHOTO = new Set(['Passager qui dort', 'Quelqu’un qui chante en voiture', 'Quelqu’un qui court', 'Quelqu’un qui fait coucou', 'Personne en costume', 'Poussette', 'Agent de police', 'Agent en gilet orange', 'File d’attente aux toilettes', 'Groupe en uniforme ou en maillot', 'Autre groupe qui descend d’un car']);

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
    Voiture noire avec des vitres teintées
    Vieille voiture de collection
    Voiture sans permis
    Camion avec un animal dessiné dessus
    Camion d’une marque de nourriture
    Camion polonais, espagnol ou italien
    Voiture avec un autocollant rigolo
    Voiture pleine à craquer
    Van aménagé
    Deux motos qui roulent ensemble
    Panneau avec un nom de ville rigolo
    Panneau d’un parc d’attractions
    Pont ou viaduc très haut
    Œuvre d’art au bord de la route
    Passage pour les animaux
    Agent en gilet orange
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
    Scooter de livraison
    Vitrine décorée
    Fleuriste
    Librairie
    Pizzeria
    Laverie
    Gare
    Caserne de pompiers
    Terrain de sport
    Fresque sur un mur
    Pont en ville
    Manège
    Enseigne avec une lettre éteinte
    Drapeau
    Rue avec un nom de femme
    Panneau « à vendre »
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
    Cochon
    Poules ou canards
    Chien de garde
    Chat dans un champ
    Vache couchée
    Moissonneuse ou gros engin agricole
    Brume sur un champ
    Champ jaune vif
    Verger
    Ruche
    Pont suspendu
    Barque
    Panneau de village fleuri
    Maison avec une tour
    Potager
    Tas de bois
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
    Quelqu’un du groupe qui regarde une série
    Quelqu’un du groupe qui enlève ses chaussures
    Quelqu’un du groupe qui parle trop fort
    Quelqu’un du groupe qui change de place
    Quelqu’un du groupe avec une capuche
    Bouteille qui roule par terre
    Chewing-gum
    Billet de bus en papier
    Prise ou port USB
    Batterie externe
    Valise à roulettes
    Trousse de toilette
    Magazine ou bande dessinée
    Horloge ou écran du bus
    Sac plastique qui fait du bruit
  `) },
  aire: { nom: 'Aire d’autoroute', choses: lignes(`
    Machine à café
    Distributeur de snacks
    Table de pique-nique
    Chien qui se promène
    File d’attente aux toilettes
    Borne de recharge électrique
    Pompe à essence
    Magasin de souvenirs
    Carte postale
    Peluche géante
    Magnet
    Spécialité de la région
    Jeux pour enfants
    Parking de camions
    Camping-car avec la table sortie
    Groupe en uniforme ou en maillot
    Autre groupe qui descend d’un car
    Carte routière affichée
    Panneau avec un nom d’aire rigolo
    Sandwich triangle
    Poubelle qui déborde
    Pigeon ou moineau qui mange des miettes
    Gonfleur à pneus
    Vélo sur un toit de voiture
    Quelqu’un du groupe qui achète une bêtise
    Quelqu’un du groupe qui revient en dernier
  `) },
  nuit: { nom: 'De nuit', choses: lignes(`
    Lune
    Étoile très brillante
    Avion qui clignote
    Fenêtre allumée tout en haut
    Guirlande lumineuse
    Enseigne verte de pharmacie
    Enseigne au néon
    Voiture avec un seul phare
    Gyrophare
    Feux d’éolienne qui clignotent
    Station-service allumée
    Village éclairé au loin
    Monument illuminé
    Tunnel allumé
    Camion décoré de lumières
    Route toute noire
    Lampadaire orange
    Lampadaire blanc
    Yeux d’animal qui brillent
    Quelqu’un du groupe éclairé par son téléphone
    Quelqu’un du groupe qui s’endort
    Reflet de lumière sur l’eau
    Ville au loin
    Feu clignotant orange
    Maison avec la télé allumée
    Panneau qui brille dans les phares
  `) },
  ciel: { nom: 'Ciel et météo', choses: lignes(`
    Nuage en forme d’animal
    Arc-en-ciel
    Trace d’avion
    Avion
    Soleil dans les yeux
    Pluie sur la vitre
    Brouillard
    Éclair
    Flaque d’eau
    Neige ou givre
    Vol d’oiseaux en V
    Oiseau posé sur un fil
    Ciel tout bleu
    Gros nuage noir
    Montgolfière ou parapente
    Hélicoptère
    Coucher ou lever de soleil
    Arbre plié par le vent
    Feuilles qui volent
    Fumée d’une cheminée
    Course de gouttes sur la vitre
    Lune en plein jour
    Essuie-glaces à fond
    Vitre couverte de buée
    Ombre du bus sur la route
    Rayon de soleil à travers les nuages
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
    Fais goûter quelque chose à {X}
    Fais dire le nom d’une ville à {X}
    Fais changer {X} de place
    Fais montrer sa langue à {X}
    Fais dire « mais non ! » à {X}
    Fais parler {X} de son animal ou d’un animal qu’il veut
    Fais se lever {X}
    Fais chuchoter {X}
    Fais deviner à {X} l’heure d’arrivée
    Fais prendre un selfie à {X}
    Fais fermer les yeux à {X} pendant cinq secondes
    Fais citer trois fruits à {X}
  `) },
};

/** La valise piégée : des thèmes où l'on trouve vite plein de mots. */
const VALISE = ranger(`
  # droles | Drôles de listes
  Des choses qui puent
  # nature | Nature et animaux
  Des fruits
  Des légumes
  Des choses qu’on oublie de mettre dans sa valise
  Des villes de France
  Des pays
  Des capitales
  Des animaux de la ferme
  Des animaux dangereux
  Des animaux marins
  Des insectes
  Des races de chien
  # manger | À manger et marques
  Des marques de voiture
  Des marques de vêtements
  Des marques de gâteaux ou de bonbons
  Des parfums de glace
  Des garnitures de pizza
  Des fromages
  Des desserts
  Des boissons
  Des choses qu’on mange avec les doigts
  Des choses qui se mangent froides
  # bus | Dans le bus et en voyage
  Des excuses pour arriver en retard
  Des excuses pour ne pas faire ses devoirs
  Des choses qu’on dit au chauffeur
  Des choses qu’on voit par la fenêtre d’un bus
  Des choses qu’on trouve sur une aire d’autoroute
  Des choses qu’on trouve dans un sac
  Des choses qu’on trouve dans une salle de bain
  Des choses qu’on trouve dans un frigo
  Des choses qu’on trouve à la plage
  # objets | Objets et couleurs
  Des choses qui font du bruit
  Des choses qui brillent
  Des choses rondes
  Des choses rouges
  Des choses vertes
  Des choses jaunes
  Des choses qui piquent
  Des choses qui collent
  Des choses très lentes
  Des choses très rapides
  Des choses qui coûtent très cher
  Des choses gratuites
  Des choses qu’on fait le matin
  Des choses qu’on ne fait qu’en vacances
  Des choses qui énervent dans les transports
  Des choses qu’on ne prête jamais
  Des choses qu’on perd tout le temps
  # culture | Culture et loisirs
  Des métiers
  Des métiers dangereux
  Des sports
  Des sports avec un ballon
  Des instruments de musique
  Des chanteurs ou chanteuses
  Des groupes de musique
  Des films
  Des séries
  Des dessins animés
  Des super-héros
  Des méchants de film
  Des jeux vidéo
  Des jeux de société
  Des applications de téléphone
  # mots | École, prénoms et mots
  Des matières à l’école
  Des prénoms de garçon
  Des prénoms de fille
  Des prénoms de vos grands-parents
  Des parties du corps
  Des vêtements
  Des chaussures
  Des bijoux ou accessoires
  Des moyens de transport
  Des fleurs
  Des arbres
  Des couleurs rares
  Des mots en anglais
  Des mots qui finissent en « ette »
  Des mots qui finissent en « ien »
  Des mots de trois lettres
  Des petits surnoms gentils
  Des insultes très polies
  Des cris d’animaux, en les imitant
  Des choses qu’on crie dans un stade
  Des peurs
  Des pouvoirs magiques
  # bus
  Des choses qu’on fait quand on s’ennuie dans un bus
  Des panneaux de la route
  Des bruits qu’on entend dans un bus
  Des choses qu’on met dans la soute
  Des raisons de s’arrêter sur la route
  Des choses qu’on oublie dans le bus
  Des pièces d’un bus ou d’une voiture
  Des chansons qu’on chante en voyage
  Des snacks de voyage
  Des villes où va un car de nuit
  Des phrases de GPS
  Des jeux qu’on fait en voiture
  # nature
  Des oiseaux
  Des choses qu’on voit dans le ciel
  Des choses qu’on trouve en forêt
  Des bébés animaux, avec leur vrai nom
  # manger
  Des sauces
  Des céréales ou choses du petit déjeuner
  Des choses qu’on met dans un sandwich
  Des restaurants rapides
  # objets
  Des choses qui ont des roues
  Des choses qui tiennent dans une poche
  Des choses qui s’allument
  Des choses qui cassent facilement
  # culture
  Des youtubeurs ou streameurs
  Des personnages de dessin animé
  Des danses
  Des acteurs ou actrices
  # mots
  Des mots qui commencent par « bus » ou « car »
  Des verbes qui commencent par R
  Des mots très longs
  Des noms de rue
  # droles
  Des cadeaux que personne ne veut
  Des noms pour un chat
  Des façons de dire non
  Des phrases de prof
`);

/** Petit bac du bus. */
const BAC = ranger(`
  # classiques | Les classiques
  Prénom
  Animal
  Pays ou ville
  Fruit ou légume
  Métier
  Objet
  Couleur ou matière
  Fleur, arbre ou plante
  Moyen de transport
  Plat ou dessert
  Boisson
  Sport
  Vêtement
  Partie du corps
  Instrument de musique
  Capitale
  Prénom de grand-mère ou de grand-père
  # bus | Dans le bus
  Objet trouvé sous un siège
  Excuse pour un retard
  Chose qu’on crie au chauffeur
  Chose qu’on voit par la fenêtre
  Truc qu’on mange dans le bus
  Raison de rater son arrêt
  Chose plus grande qu’un bus
  Chose interdite dans un bus
  Nom pour ce bus
  Nom d’arrêt de bus qui n’existe pas
  Bruit qu’on entend dans un bus
  Bagage bizarre dans la soute
  Panneau de la route
  Occupation pour un long trajet
  Raison de s’arrêter d’urgence
  Chose qu’on oublie dans un bus
  Pièce d’un bus ou d’une voiture
  # voyage | Voyage et vacances
  Chose qu’on emporte en voyage
  Destination de vacances
  Nom de bateau
  Souvenir de vacances
  Chose qu’on trouve à la plage
  Chose qu’on fait au camping
  Monument
  Chose qu’on achète sur une aire d’autoroute
  Île, montagne ou fleuve
  # culture | Films, musique et jeux
  Film ou série
  Chanteur, chanteuse ou groupe
  Personnage de fiction
  Marque
  Application ou site
  Jeu vidéo ou jeu de société
  Chanson
  Personne célèbre
  Dessin animé
  Super-héros ou méchant
  # droles | Catégories idiotes
  Chose qui pue
  Chose plus petite qu’une fourmi
  Cadeau nul
  Cadeau de rêve
  Mot qu’on n’ose pas dire devant sa grand-mère
  Surnom pour un ami
  Nom de groupe de rock
  Pouvoir magique inutile
  Titre de livre qui n’existe pas
  Parfum de glace dégoûtant
  Insulte très polie
  Nom de chien ridicule
  Invention inutile
  Règlement absurde
  Chose à ne jamais dire à un policier
  Excuse pour ne pas faire ses devoirs
  # quotidien | Vie de tous les jours
  Chose qu’on fait en cachette
  Chose qui fait peur
  Chose qui fait du bruit
  Chose qu’on ne mange qu’une fois
  Chose ronde
  Chose froide
  Chose qu’on perd toujours
  Phrase de parent
  Phrase de prof
  Chose qu’on trouve dans une poche
  Chose qu’on dit en se réveillant
  Chose qui coûte cher
  Chose qu’on trouve dans un frigo
  Chose qui colle
  Chose qu’on trouve à l’école
  Raison d’être content
`);

/** Questions d'estimation : question | réponse | unité. Des ordres de grandeur qui ne bougent pas. */
export const ESTIMATIONS = lignes(`
  Distance entre Paris et Marseille par la route | 775 | km
  Distance entre Paris et Lyon par la route | 465 | km
  Distance entre Paris et Bordeaux par la route | 585 | km
  Distance entre Paris et Lille par la route | 225 | km
  Distance entre Paris et Strasbourg par la route | 490 | km
  Distance entre Paris et Nantes par la route | 385 | km
  Distance entre Paris et Toulouse par la route | 680 | km
  Distance entre Paris et Nice par la route | 930 | km
  Distance entre Lyon et Marseille par la route | 315 | km
  Distance entre Paris et Bruxelles par la route | 310 | km
  Distance entre Paris et Amsterdam par la route | 510 | km
  Distance entre Paris et Berlin par la route | 1050 | km
  Distance entre Paris et Barcelone par la route | 1035 | km
  Distance entre Paris et Rome par la route | 1420 | km
  Distance entre Paris et Madrid par la route | 1270 | km
  Vitesse maximale d’un car sur autoroute en France | 100 | km/h
  Vitesse maximale d’une voiture sur autoroute quand il pleut | 110 | km/h
  Durée maximale de conduite d’un chauffeur de car sans pause, de jour | 270 | minutes
  Pause obligatoire d’un chauffeur après 4 h 30 de conduite | 45 | minutes
  Longueur maximale d’un car à trois essieux | 15 | m
  Mètres parcourus en une seconde à 90 km/h | 25 | m
  Temps pour faire 195 km à 130 km/h | 90 | minutes
  Longueur du viaduc de Millau | 2460 | m
  Hauteur du viaduc de Millau, en haut des pylônes | 343 | m
  Hauteur de la route au-dessus du Tarn sur le viaduc de Millau | 270 | m
  Longueur du tunnel sous la Manche, arrondie | 50 | km
  Nombre de caractères sur une plaque d’immatriculation française, sans les tirets | 7 | caractères
  Numéro d’urgence qui marche partout en Europe | 112 |
  Nombre de départements français, outre-mer compris | 101 | départements
  Nombre de régions françaises, outre-mer compris | 18 | régions
  Année d’ouverture du viaduc de Millau | 2004 |
  Année d’inauguration du tunnel sous la Manche | 1994 |
  Année du premier TGV entre Paris et Lyon | 1981 |
  Année d’ouverture de la première ligne du métro de Paris | 1900 |
  Année du permis à points en France | 1992 |
  Année où la ceinture devient obligatoire dans les cars français équipés | 2003 |
`).map((l) => { const [texte, n, unite] = l.split('|').map((x) => x.trim()); return { texte, n: Number(n), unite: unite ?? '' }; });

/** Le killer du bus. {X} devient le prénom de la cible. Rien de dangereux, et rien qui gêne le chauffeur ou des inconnus. */
const KILLER = ranger(`
  # dire | Faire dire
  Fais dire « ananas » à {X}
  Fais dire « je ne sais pas » à {X}
  Fais dire « n’importe quoi » à {X}
  Fais dire « c’est pas faux » à {X}
  Fais dire « promis » à {X}
  Fais dire « mais non ! » à {X}
  Fais dire « t’es sérieux ? » à {X}
  Fais dire « quoi ? » trois fois de suite à {X}
  Fais dire un mot en anglais à {X}
  Fais dire le nom d’une ville à {X}, sans le demander
  Fais dire un chiffre à {X}, sans le demander
  Fais dire le prénom de quelqu’un d’autre à {X}
  Fais dire « j’ai faim » à {X}
  Fais dire « bus » à {X}
  Fais dire une couleur à {X}, sans le demander
  Fais citer trois fruits à {X}
  Fais demander « pourquoi ? » à {X}
  Fais-toi faire un compliment par {X}
  Fais répéter la même phrase deux fois à {X}
  Fais avouer une petite bêtise à {X}
  # faire | Faire faire
  Fais bâiller {X}
  Fais chanter {X}
  Fais rire {X} sans parler
  Fais imiter un animal à {X}
  Fais faire un check à {X}
  Fais applaudir {X}
  Fais lever les deux bras à {X}
  Fais faire une grimace à {X}
  Fais montrer sa langue à {X}
  Fais se recoiffer {X}
  Fais chuchoter {X}
  Fais compter {X} à voix haute
  Fais parler {X} avec un accent
  Fais fermer les yeux à {X} pendant cinq secondes
  Fais toucher son nez à {X}
  Fais raconter une blague à {X}
  Fais raconter un souvenir de vacances à {X}
  Fais choisir {X} entre deux choses absurdes
  Fais deviner un film à {X} en mimant
  Fais prendre un selfie à {X}
  Fais croire un tout petit mensonge à {X}, puis avoue
  # objets | Objets et goûter
  Fais-toi offrir à manger par {X}
  Fais goûter quelque chose à {X}
  Fais-toi prêter un objet par {X}
  Fais tenir un objet inutile à {X} pendant une minute
  Fais chercher quelque chose dans son sac à {X}
  Fais-toi montrer une photo par {X}
  Fais ramasser quelque chose à {X}
  Fais ouvrir une bouteille ou un paquet à {X}
  Fais porter la casquette ou les lunettes de quelqu’un d’autre à {X}
  Échange un objet avec {X}
  Fais écrire ou dessiner quelque chose à {X}
  Fais retirer un écouteur à {X}
  # bus | Dans le bus
  Fais regarder {X} par la fenêtre en disant « t’as vu ? »
  Fais demander « on arrive quand ? » à {X}
  Fais deviner à {X} l’heure d’arrivée
  Fais regarder l’heure à {X}
  Fais changer {X} de place à une pause
  Fais compter les voitures rouges à {X}
  Fais faire coucou par la fenêtre à {X}
  Fais lire un panneau à voix haute à {X}
  Fais imiter un klaxon à {X}
  Fais imiter la voix du GPS à {X}
  Fais dessiner sur la buée de la vitre à {X}
  Fais chercher une vache par la fenêtre à {X}
  Fais chercher le nom de la prochaine ville à {X}
  Fais expliquer une règle de jeu à {X}
  Fais parler {X} de nourriture pendant une minute
`);

const toutes = (paquets) => paquets.flatMap((p) => p.idees);
export const QUESTIONS = toutes(QUI), DESTINATIONS = toutes(LIEUX), THEMES_DIX = toutes(DIX), THEMES_VALISE = toutes(VALISE), CATEGORIES_BAC = toutes(BAC);

/** Les idées de chaque jeu, rangées en paquets. C'est ce qu'on coche dans les réglages. */
export const IDEES = { qui: QUI, billet: LIEUX, dix: DIX, valise: VALISE, bac: BAC, bingo: Object.entries(VUES).map(([id, v]) => ({ id, nom: v.nom, idees: v.choses })), killer: KILLER };
export const texteIdee = (x) => x.texte ?? x;

/** Réglage des idées : paquets choisis (aucun = tous) et idées décochées une par une, notées « paquet.numéro ». */
export function ideesValides(jeu, r = {}, defaut = []) {
  const paquets = IDEES[jeu], choix = Array.isArray(r.paquets) ? paquets.map((p) => p.id).filter((id) => r.paquets.includes(id)) : defaut;
  const existe = new Set(paquets.flatMap((p) => p.idees.map((_, i) => `${p.id}.${i}`)));
  return { paquets: choix, sans: Array.isArray(r.sans) ? [...new Set(r.sans)].filter((k) => existe.has(k)) : [] };
}
/** Les idées à utiliser, d'après ces réglages. */
export function ideesChoisies(jeu, { paquets, sans }) {
  const non = new Set(sans);
  return [...new Set(IDEES[jeu].filter((p) => !paquets.length || paquets.includes(p.id)).flatMap((p) => p.idees.filter((_, i) => !non.has(`${p.id}.${i}`))))];
}
