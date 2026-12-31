# Fou du bus

Des jeux à plusieurs pour les trajets, dans le navigateur du téléphone.

Le style d'avant décembre 2026 (grand bandeau vert, pictos en couleur) est gardé sur la branche `ancienne-da`.

- **Un seul téléphone** : on se le passe. Une fois le site ouvert une première fois en ligne (en https), ce mode marche sans réseau.
- **Chacun son téléphone** : un salon avec un code à 4 lettres, relié par le serveur. Si le réseau coupe, la place est gardée.

## Les jeux

**Sens interdit** (4 à 16 joueurs, deux équipes). Le meneur fait deviner un mot à son équipe. Avant, l'équipe d'en face a discuté, proposé et voté des mots pièges. S'il en dit un, elle marque le point.

**Sens interdit à deux** : à 2 joueurs, Sens interdit devient coopératif, d'après *Codenames Duet*. Une grille de 25 mots ; chacun voit ses couleurs à lui (9 mots verts à faire trouver à l'autre, 3 sens interdits). On se donne à tour de rôle un indice d'un mot et un chiffre, et il faut trouver les 15 mots verts en 9 tours sans toucher un sens interdit. Sur un seul téléphone, on se le passe et l'indice se dit à voix haute.
Le temps des pièges (30 s à 3 min), le temps pour deviner, le nombre de pièges et de manches se règlent avant la partie.

**Ticket unique** (3 à 12 joueurs, coopératif), d'après les règles de *Just One*. Chacun écrit un indice pour le devin, les indices identiques s'annulent.

**Où est le bus ?** (3 à 5 joueurs). Le bus est caché sur une carte et chacun a un indice secret. À son tour, on choisit une case et on demande à quelqu'un si c'est possible (rond ou croix), ou on propose l'emplacement à tout le monde. Le premier qui obtient un oui de tous a gagné.
La carte est générée à chaque partie, et les indices réunis ne laissent toujours qu'une seule case. Le principe de déduction est proche du jeu de société *Cryptid*.

Sur un seul téléphone, chacun découvre son indice en secret au début, puis le plateau reste au milieu. Un bouton permet de revoir son indice.

**La boîte à gants** (5 à 12 joueurs), d'après *Mafia de Cuba*. Le chauffeur fait passer sa boîte pleine de tickets d'or et de jetons de rôle. Chacun se sert en secret, puis le chauffeur interroge tout le monde pour retrouver les fraudeurs.

**Qui du bus… ?** (3 à 16 joueurs). Une question, tout le monde vote pour quelqu'un du groupe. Chacun peut ajouter ses propres questions avant la partie.

**Le passager sans billet** (3 à 12 joueurs), dans l'esprit de *Spyfall*. Tout le monde connaît la destination du bus, sauf un.

**Les dix sièges** (4 à 10 joueurs, coopératif), d'après *Top Ten*. Chacun répond à une question selon son numéro secret, et le placeur remet tout le monde dans l'ordre.


**Blind test de l'autoradio** (2 à 16 joueurs). On choisit une playlist Deezer (recherche ou lien), ou on colle une liste de titres. Les extraits durent 30 secondes et viennent de l'API publique de Deezer : il faut du réseau. Spotify et YouTube ne permettent pas cet usage.

**La valise piégée** (3 à 16 joueurs). On dit un mot du thème et on passe la valise avant qu'elle explose.

**Petit bac du bus** (2 à 12 joueurs). Une lettre, des catégories au choix, 45 secondes par catégorie, et les réponses identiques valent moins.

**Le code du chauffeur** (2 à 8 joueurs, coopératif). Un escape game où chacun voit un morceau différent de l'énigme. Six histoires, huit types d'énigmes, toutes tirées au hasard.

**Le chat du salon**, pour se parler sans faire de bruit. Le bouton est dans le bandeau du haut. Chacun peut l'enlever chez lui, et l'hôte peut le fermer pour tous. Les 80 derniers messages restent en mémoire sur le serveur et disparaissent avec le salon : rien n'est écrit sur un disque.

**Passer à la suite, dans tous les jeux en ligne :** il faut que tout le monde ait appuyé. Si on attend depuis plus de 30 secondes, la moitié des joueurs connectés suffit. Un jeu déclare ses étapes concernées avec `passage(etat)`, et `serveur/salon.js` fait le reste. L'hôte garde « Débloquer ».

**Retrouve ton trajet** (2 à 10 joueurs), d'après *Got Five!* de Yoann Levet. Chacun a cinq bus, un par couleur, rangés du plus petit au plus grand : tout le monde voit ses numéros sauf lui. À son tour, on pioche un bus d'une couleur au choix, qui rejoint le milieu, puis on demande un indice avec un bus du milieu : où il se place dans son trajet, ou s'il a autant de points (1 à 3) qu'un de ses bus. Le premier qui annonce ses cinq numéros justes gagne.

**Les arrêts dans l'ordre** (2 à 6 joueurs, chacun son téléphone), d'après *The Mind*. Ensemble et sans parler, on pose ses numéros d'arrêt secrets (de 1 à 100) sur une pile commune, du plus petit au plus grand, sans tour de jeu. Un numéro posé alors que quelqu'un en avait un plus petit coûte une vie. Le frein, quand tout le monde le demande, fait retirer à chacun son plus petit numéro. Un numéro de plus chacun à chaque niveau ; certains niveaux rapportent une vie ou un frein.

**Le plan du réseau** (2 à 16 joueurs, sur un téléphone ou chacun le sien), d'après *Railroad Ink*. Chacun a une carte de 6 × 6 cases avec les mêmes 8 arrêts (4 paires de couleurs). À chaque manche, le jeu propose 3 lots de 2 morceaux de route (ligne droite, virage, carrefour) : chacun choisit le sien, comme dans *Welcome To*, et le pose où il veut. Après 12 manches : 6 points par paire d'arrêts reliée, 1 par arrêt desservi, 1 par morceau du plus grand réseau, et −1 par bout de route qui ne mène nulle part. En plus, 3 objectifs communs tirés au hasard (les 4 coins, la traversée de la ville…) : le premier à en remplir un gagne 6 points, les suivants 3. On touche un morceau posé pour le choisir, encore pour le tourner, ou une case vide pour le déplacer. À égalité de points, le moins de bouts de route gagne.

**Le dernier arrêt** (2 à 10 joueurs, sur un téléphone ou chacun le sien), d'après *6 qui prend*. Cartes de 1 à 104, 4 lignes de bus. Tout le monde choisit une carte en secret, puis elles se rangent de la plus petite à la plus grande, derrière le bout de ligne le plus proche en dessous. La 6e carte d'une ligne ramasse les 5 autres et leurs amendes (1 à 7 points rouges). Une carte plus petite que tous les bouts ramasse la ligne la moins chère. Une manche de 10 tours, ou en partie longue jusqu'à 66 amendes. Le moins d'amendes gagne.

**Les enchères du dépôt** (3 à 6 joueurs), d'après *For Sale*. D'abord, on achète aux enchères 30 bus, de la trottinette rouillée au bus de légende : à son tour, on monte ou on passe (on prend alors le plus petit bus et on récupère la moitié de sa mise). Ensuite, on revend en secret ses bus contre des chèques de 0 à 15 000 €. Le plus riche gagne.

**Qui a mis ce son ?** (3 à 12 joueurs, chacun son téléphone ou un seul, il faut du réseau). D'après Music Match (Moon Éditions). À chaque manche, deux thèmes ; en secret, le jeu tire au hasard qui a les deux thèmes (une chanson pour chacun) et qui n'en a qu'un, pour que la dernière chanson ne se devine pas par élimination. Les extraits passent dans le désordre : tout le monde vote pour qui l'a choisie et pour quel thème, même celui qui l'a mise (pour brouiller les pistes). Points de Music Match : 2 pour la bonne personne et le bon thème, 1 pour un seul des deux ; celui qui a mis la chanson gagne 1 point si quelqu'un l'a reconnu, et en perd 1 si personne ne trouve ni la personne ni le thème. Sur un seul téléphone, on se passe le téléphone pour choisir, puis chacun pointe du doigt la personne et montre 1 ou 2 doigts pour le thème, et on touche ceux qui ont trouvé. Les joueurs peuvent proposer des thèmes.

**Les paroles du bus** (2 à 16 joueurs). Le début d'un passage de chanson s'affiche, il faut écrire le vers suivant (ou le chanter, sur un seul téléphone). Tous les mots : 3 points, la moitié : 1 point, petites fautes acceptées. Chacun a 2 jokers par partie : les premières lettres, ou un mot sur deux. Le jeu contient des chansons traditionnelles libres de droits ; les joueurs peuvent ajouter leurs passages (« Artiste - Titre : vers / vers / vers à trouver »). Avec une playlist Deezer (comme le blind test), l'extrait se coupe à 20 secondes, chacun écrit la suite, puis on écoute la fin et chacun coche les réponses justes, sans savoir qui les a écrites : aucune parole n'est stockée par le site. Jokers de ce mode : réécouter, ou 5 secondes de plus.

**Le voisin de siège** (4 à 16 joueurs, à l'oral, en ligne ou sur un seul téléphone ; d'après Mouton Mouton, ATM Gaming). Réponds exactement comme ton voisin de siège : les équipes se font dans l'ordre de la liste (1 avec 2, 3 avec 4, un trio si impair). Les équipes jouent chacune leur tour (3 tours par équipe par défaut) ; l'équipe d'après lit les cartes à voix haute, l'équipe qui joue répond en même temps après « 3, 2, 1 », et les lecteurs disent si c'était pareil. Chaque réponse pareille met un ticket en poche : composter garde les tickets mais arrête le tour ; continuer rapporte plus, mais à la première différence les tickets en poche s'envolent. Plus de 400 questions, et près de 300 expressions à compléter (« Avoir le cœur sur la… ») : des cartes d'une expression, et des cartes « 4 à la suite » qui valent 4 tickets si les quatre fins sont pareilles (on peut les enlever dans les réglages).

**Comme tout le bus** (3 à 20 joueurs, en ligne ou sur un seul téléphone ; d'après Meuhte / Herd Mentality, de Dan Penn et Rich Coombes). Réponds comme la majorité : la réponse la plus donnée (sans égalité) rapporte 1 point. Seul avec sa réponse : le strapontin, qui empêche de gagner. L'hôte peut regrouper deux réponses qui veulent dire la même chose.

**Crédits** : chaque fiche de jeu dit de quel jeu de société il s'inspire, et la page /credits les rassemble, avec Alice, la créatrice du Fou du bus.

**Les enchères du dépôt, en duo** (dès 7 joueurs, ou à 6 en cochant « Jouer en duo » ; jusqu'à 12, un nombre pair, chacun son téléphone). Le même jeu que Les enchères du dépôt : au-delà de 6, il passe tout seul en duo. Équipes de deux, tirées au hasard. Deux tables (bleue et jaune) jouent en même temps avec les mêmes bus et les mêmes chèques, et chaque équipe a un joueur à chaque table. L'équipe a une seule cagnotte : une mise bloque l'argent pour le partenaire. Pendant les enchères, on ne se parle pas. Ensuite, les partenaires peuvent s'échanger en secret jusqu'à 2 bus, un contre un. À la revente, en cas d'égalité, le bus acheté à cette table gagne. L'équipe la plus riche (cagnotte et chèques) gagne.

**Les phares du dépôt** (2 à 6 joueurs, sur un téléphone ou chacun le sien), d'après *Orapa Mine*. 4 bus de couleur (formes faites de carrés et de triangles) sont cachés dans un dépôt de 8 × 6 cases, avec 28 portes autour. À son tour, on allume ses phares à une porte (la lumière rebondit sur les bus, se colore et ressort ailleurs), ou on propose son plan secret. Le plan est juste s'il donne la même lumière à toutes les portes. Un plan faux empêche de gagner, mais on continue à allumer des phares.

**L'IA a pris le volant** (2 à 10 joueurs, coopératif), dans l'idée de *Keep Talking and Nobody Explodes*. TURBO, l'IA du bus, refuse de s'arrêter. Une personne est au tableau de bord et voit des modules ; les autres ont le manuel. Il faut tout débrancher avant la fin du chrono, avec trois erreurs maximum.
À partir de 5 joueurs, il y a plusieurs tableaux de bord en même temps (environ un pilote pour deux guides). Les infos du bus sont réparties entre les pilotes et les pages du manuel entre les guides.
Treize types de modules arrivent petit à petit, sur vingt niveaux. À chaque essai, le bus, les modules et tout le manuel sont tirés au hasard : on ne peut pas apprendre les réponses. Le manuel ne passe pas par le réseau : le serveur envoie une graine, et le téléphone des guides réécrit les pages.
Pour ajouter un module : une entrée dans `MODULES` (`public/js/jeux/modules.js`), un dessin dans `ecrans/tableau.js`, une page dans `ecrans/manuel.js`, puis augmenter `VERSION`.

**L'imposteur a triché** (3 à 12 joueurs). Trente mini-jeux. À chaque manche, un ou plusieurs imposteurs (au choix, jusqu'à 4 à dix joueurs) reçoivent une aide secrète, puis on vote pour les démasquer. Les points suivent le modèle de Wii Party : 10 points au dernier, 10 de plus par place (40, 30, 20, 10 à quatre), et un vote juste ou faux déplace 10 points. Sur les 10 points d'un vote faux, 7 vont à l'imposteur et 3 à la personne accusée à tort. On ne perd donc jamais plus que ce que le mini-jeu vient de rapporter. En ligne, tout le monde démarre ensemble et voit les autres avancer en haut de l'écran. Au slalom, on voit seulement qui est encore en jeu, pour ne pas trahir l'imposteur.

**Bingo de la fenêtre** (2 à 16 joueurs) se lance au départ et tourne en fond, comme les paris et le killer. Chacun a sa grille de choses à voir dehors (autoroute, ville, campagne) ou dans le bus, et coche pendant qu'il joue aux autres jeux. Chaque ligne, colonne ou diagonale complète est un bingo : un bandeau demande aux autres de le valider ou de le contester (validé tout seul au bout de 5 minutes), puis on continue sur la même grille. 1 point par case, 5 par bingo, 10 de plus pour la grille entière ; le plus de points à l'arrivée gagne. Missions secrètes façon killer possibles (« Fais bâiller Léa »), photos au choix. Sur un seul téléphone, la grille est commune. Il survit à un arrêt du serveur, comme le killer (sans les photos).

**Le killer du bus** (3 à 16 joueurs) se lance au départ et tourne en fond, comme les paris. Chacun a une cible et une mission secrète (« Fais bâiller Léa »). La cible confirme, puis on récupère la sienne. Deux façons de jouer : dernier survivant, ou revanche où personne n'est éliminé. On peut entrer en cours de route.
Chaque téléphone garde une copie chiffrée du killer, pour qu'il reprenne si le serveur s'endort sans que personne ne puisse lire les missions des autres. La clé vient de l'identifiant du service Render ; on peut en mettre une autre dans la variable `SECRET`.

**La page admin** : ajouter `/admin` à l'adresse du site. Sans connexion, elle montre les jeux les plus lancés (en ligne et sur un seul téléphone), les votes, et les salons ouverts avec le prénom des joueurs. Les chiffres sont gardés en mémoire et repartent de zéro quand le serveur redémarre.

**Le classement du salon** compte les parties gagnées par chacun quand on joue à plusieurs téléphones. Les trois premiers portent une couronne (or, argent, bronze) à côté de leur prénom. Les jeux où l'on gagne tous ensemble ne comptent pas. Chaque téléphone en garde une copie pendant 12 h, au cas où le serveur s'endort.

**Le pari du trajet** (2 à 16 joueurs) se lance au départ et tourne en fond pendant qu'on joue à tout le reste. Chaque téléphone du salon en garde une copie : si le serveur s'endort, les paris reprennent là où ils en étaient. La partie en cours, elle, est perdue.

| Règle des paris | Effet |
| --- | --- |
| Première personne à donner une réponse | Pleine cote. Les suivantes : 85 %, 72 %, 62 %… |
| Miser tard | De 100 % au départ à 40 % à l'arrivée |
| Plus de parieurs | +10 % par personne, jusqu'au double |
| Pari inventé | Remboursé s'il y a moins de 3 parieurs |

Les mots des premiers jeux viennent d'une base d'environ 2 000 mots en 19 thèmes, et on peut ajouter les siens dans les réglages.

## Choisir un jeu à plusieurs

Le menu montre d'abord les jeux possibles avec le nombre de joueurs présents, puis ceux où il manque du monde, du plus proche au plus loin. Tout le monde peut voter, et l'hôte décide.

Pour chaque jeu à idées (bingo, petit bac, qui du bus, valise, dix sièges, passager sans billet), on coche les paquets qu'on veut, et « Trier » permet d'enlever une idée précise. Les listes sont dans `public/js/jeux/contenus.js` : `# id | Nom` commence un paquet, puis une idée par ligne.

## Jouer avec des robots

Dans un salon en ligne, l’hôte peut toucher « Ajouter un robot » : 3 robots au plus. On peut jouer seul avec eux, ou avec des amis en plus.

Les robots jouent à : Comme tout le bus, Qui du bus… ?, Les enchères du dépôt (aussi en duo), Le dernier arrêt et Les arrêts dans l’ordre. Les autres jeux sont grisés « sans robots » tant qu’il y a un robot dans le salon. Un robot n’est jamais l’hôte, et les robots s’arrêtent quand plus personne n’est là. (L’ancienne adresse `/bot` renvoie à l’accueil.)

Pour apprendre un nouveau jeu aux robots, ajoute une fonction `robot(etat, id, hasard, ctx, memo)` à son moteur : elle renvoie l’action que le robot fait, ou rien.

## Un seul téléphone, sans réseau

Le mode « Un seul téléphone » marche sans réseau : il suffit d’avoir ouvert le site une fois avant (il reste en mémoire sur le téléphone). Sans réseau, le blind test et Qui a mis ce son ? sont grisés (il faut Deezer), et Les paroles du bus prennent les chansons du jeu.

Sur un seul téléphone, on ne propose pas les jeux faits pour chacun son téléphone : L’IA a pris le volant, Le dernier arrêt, Le code du chauffeur, Les phares du dépôt, Retrouve ton trajet, Le plan du réseau, Les enchères du dépôt, L’imposteur a triché et Les arrêts dans l’ordre (liste `PAS_EN_LOCAL` dans `public/js/jeux/index.js`).

## Confidentialité

Pas de cookies, pas de pub, pas de mesure d’audience : rien qui demande un bandeau de consentement. Le téléphone garde seulement le prénom, la partie en cours et les brouillons (dans le stockage du navigateur) ; la page `/confidentialite` l’explique et permet de tout effacer. Si le site change d’hébergeur, mettre à jour `HEBERGEUR` dans `public/js/jeux/credits.js` (mentions légales).

## Recevoir les commentaires

Le lien « Mettre tes idées ou commentaires », en bas de chaque page, ouvre le formulaire. Personne n'a besoin de compte : les commentaires et les propositions (questions, catégories, thèmes…) arrivent dans l'onglet **Issues** de ce dépôt, grâce au jeton ci-dessous.

Pour ça, il faut un jeton GitHub sur le serveur :

1. Sur GitHub : *Settings → Developer settings → Fine-grained tokens → Generate new token*.
2. *Repository access* : seulement ce dépôt. *Permissions* : **Issues : Read and write**, rien d'autre.
3. Sur Render : le service → *Environment* → ajouter `GITHUB_TOKEN` avec ce jeton. Ne jamais le mettre dans le code : le dépôt est public.

Sans jeton, ou quand il a expiré, les commentaires attendent sur la page `/admin` (sur Render gratuit, ils disparaissent au redémarrage). Sur un serveur avec un vrai disque, ils sont gardés dans `donnees/commentaires.json` (ou le fichier donné par `COMMENTAIRES_FICHIER`).
Limite : 5 commentaires par personne et 100 en tout par jour.

## Mettre en ligne (gratuit)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/AliceMERAUD/jeu)

Sur l'offre gratuite, le serveur s'endort après 15 minutes sans visite et met environ une minute à se réveiller : ouvrez le site avant de monter dans le bus. Les salons sont gardés en mémoire, ils disparaissent si le serveur redémarre.

## Lancer sur son ordinateur

Il faut [Node.js](https://nodejs.org) 20 ou plus.

```
npm install
npm start
```

Puis ouvrir http://localhost:3000. L'adresse pour les téléphones du même wifi s'affiche au démarrage. `npm test` vérifie les règles des jeux.

## Comment c'est rangé

| Dossier | Contenu |
| --- | --- |
| `public/js/jeux/` | Les règles. Le même code tourne sur le téléphone et sur le serveur. |
| `public/js/jeux/mots.js` | La base de mots, par thème. |
| `public/js/jeux/contenus.js` | Les questions, destinations, thèmes et choses à voir. |
| `public/js/images.js` | Les icônes et les animations qui expliquent les règles. |
| `serveur/commentaires.js` | Les commentaires : gardés pour `/admin`, et envoyés vers GitHub s'il y a un jeton. |
| `public/js/jeux/modules.js` | Les modules de TURBO et le manuel tiré au hasard. |
| `public/js/jeux/enigmes.js` | Les énigmes et les histoires du code du chauffeur. |
| `public/js/jeux/minis.js` | Les 15 premiers mini-jeux de l'imposteur (écrans dans `ecrans/minis.js`). |
| `public/js/jeux/minis2.js` | Les 15 suivants : valises à empiler, limite de vitesse, panneau en vrac, déjà vu, qui est descendu, compteur de passagers, vague verte, contrôle des tickets, prochain départ, quelle ligne, plaque du chauffard, coups de sonnette, places libres, tri des bagages, debout sans se tenir (écrans dans `ecrans/minis2.js`). |
| `public/js/jeux/killer.js` | Le killer du bus (missions dans `contenus.js`). |
| `serveur/sceau.js` | La copie chiffrée du killer gardée sur les téléphones. |
| `public/js/jeux/palmares.js` | Le classement du salon et ses couronnes. |
| `public/js/jeux/trajet.js` | Le pari du trajet et ses cotes. |
| `public/js/jeux/texte.js` | La comparaison de mots : accents, pluriels, fautes, phonétique. |
| `public/js/ecrans/` | Les écrans. |
| `serveur/` | Les salons, la liaison entre téléphones et le lien avec Deezer. |
| `test/` | Les tests. |

### Ajouter un jeu

1. Créer `public/js/jeux/monjeu.js` sur le modèle de `unique.js` (`creer`, `agir`, `tic`, `vue`…). `vue` décide de ce que chaque joueur a le droit de voir.
2. L'ajouter dans `public/js/jeux/index.js`.
3. Créer ses écrans dans `public/js/ecrans/` et les brancher dans `salon.js`, `local.js` et `reglages.js`.
4. Ajouter les nouveaux fichiers à la liste de `public/sw.js`, pour qu'ils marchent sans réseau.

## Les photos du bingo

- L'appareil photo s'ouvre dans la page. Le site ne demande jamais l'accès à la galerie, et n'enregistre rien sur le téléphone.
- Sur un seul téléphone, les photos ne quittent pas la page.
- En salon, elles passent par le serveur, qui les garde en mémoire vive, jamais sur un disque. Elles ne contiennent ni le lieu ni le modèle du téléphone.
- Une photo est effacée dès que la case est décochée, que quelqu'un du groupe la supprime, que son auteur part, ou qu'un nouveau bingo commence. Sinon, elles partent toutes 10 minutes après la fin du bingo, ou 10 minutes après que tout le monde s'est déconnecté.
- Comme pour toute image affichée à l'écran, rien n'empêche quelqu'un du groupe de faire une capture.

## Crédits

Interface : [Preact](https://preactjs.com) (MIT) et [htm](https://github.com/developit/htm) (Apache 2.0). Police : Figtree (SIL Open Font License).
*Just One* est un jeu de Ludovic Roudy et Bruno Sautter, édité par Repos Production. *Cryptid* est un jeu de Hal Duncan et Ruth Veevers. *Mafia de Cuba* est un jeu de Philippe des Pallières et Loïc Lamy, édité par Lui-même. *Top Ten* est un jeu d'Aurélien Picolet, édité par Cocktail Games. *Spyfall* est un jeu d'Alexandr Ushan. Les extraits musicaux appartiennent à leurs ayants droit et sont fournis par Deezer. Ce projet n'est lié à aucun d'eux.
