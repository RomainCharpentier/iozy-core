# Relecture critique de l'audit du 3 décembre

L'audit (fichiers `01` à `15`) est repris ici de bout en bout, sans tenir ses conclusions pour acquises. Il reste dans le dossier tel qu'il a été écrit ; ce fichier dit ce qui tient, ce qui tombe et ce qui manquait. Le détail proposition par proposition est dans le [journal des évolutions](02-journal-des-evolutions.md).

## Ce qui a changé depuis : les écrans ont été vus

La limite déclarée de l'audit était : « les écrans d'un compte connecté n'ont pas été vus en direct ». Elle est levée. L'app du jour a été lancée en local sur une **copie** des données du propriétaire, puis parcourue avec un compte de test :

| Passage | Écrans |
|---|---|
| Ordinateur, 1 280 × 900, thème sombre | 30 adresses |
| Téléphone, 390 × 844 | 13 adresses |
| Compte vide (premier usage) | 8 adresses |
| Thème clair | 4 adresses |

Les captures sont gardées hors du dépôt (`tmp/actuel/`, ignoré par git). Tout ce qui suit et qui porte **Vu** vient de ces écrans. **Lu** vient du code ou des documents.

## Ce que l'audit a bien vu

Ces conclusions tiennent, et les écrans les confirment :

- Les **fondations** (F-01 à F-09) : cloisonnement, sauvegarde, socle. Rien à retirer.
- **A-03** : Sorties écrit sur un simple appui. **A-15** : des fonctions livrées mais muettes. **A-05** : plusieurs vocabulaires.
- La **boucle d'achat** (chercher, juger, enregistrer) comme ce que le produit a de plus à lui.
- Le principe d'**honnêteté** : pas de chiffre inventé, la source dite.

## Ce que l'audit n'a pas vu

Aucun de ces constats n'est dans la v1. Tous sont **vus**.

| # | Constat | Ce que montre l'écran | Conséquence |
|---|---|---|---|
| 1 | **L'accueil met un arriéré en titre** | « 378 tomes à acheter pour finir 14 séries » ; « 18 choses à suivre » | Le premier chiffre de l'app est une dette que personne ne compte payer. Il contredit la règle du propriétaire (« pas centré sur les tomes à finir ») |
| 2 | **Le mur est à moitié vide** | 13 tuiles, 45 % de l'écran sans rien, une tuile noire, des tuiles sans jaquette, une légende de quatre codes | Contredit « toujours plein », « pas de légende » |
| 3 | **« Sorti, pas encore chez toi » n'existe nulle part** | Sorties dit « Rien d'annoncé » alors que deux tomes suivis sont parus et absents (l'API le sait) | Le maillon entre Sorties et À acheter manque. C'est la question la plus fréquente d'un collectionneur |
| 4 | **À acheter mélange tout** | Une liste « 18 lignes » : 4 envies et 14 séries (« Kingdom, tomes 3 à 77 : il t'en manque 75 »). Le même bouton « Je l'ai » sur chaque ligne | On ne sait ni quoi acheter d'abord, ni ce que fait le bouton sur 75 tomes |
| 5 | **L'aplat d'À acheter fait toute la hauteur de la page** | « Dépensé en décembre 0,00 € » sur 1 750 px | Le chiffre le plus grand est un zéro |
| 6 | **La fiche traite tout objet comme une série** | Un jeu vidéo affiche « 1/1 Complet ». One Piece (1 tome) montre un mur de 45 cases vides. Des jeux d'une même licence ou des goodies de salon apparaissent comme « manquants » | La forme doit suivre la *nature* de l'objet, pas un modèle unique |
| 7 | **Chercher mène à une page « Catalogue »** | Le champ « Chercher ou ajouter » ouvre un écran avec un deuxième champ, trois boutons d'import et une grille | Deux champs pour une question ; un troisième endroit où revoir les mêmes jaquettes |
| 8 | **L'analyse est un tiroir par-dessus une page** | Le contenu du dessous se lit à travers le titre ; deux adresses mènent au même outil | Une tâche longue mérite sa page |
| 9 | **Un chiffre faux affiché en grand** | « Valeur de la collection : 29,80 € », avec en petit « prix connu sur 2 objets sur 96 » | L'app sait que le chiffre est faux et le montre en taille 48 |
| 10 | **Se déconnecter tient à un appui** | Une icône de sortie dans la barre, sans confirmation, à côté du thème | La place du bouton est une décision argumentée (un seul endroit pour sortir) : elle reste. Seul manque un deuxième geste avant de fermer la session |
| 11 | **Sur téléphone, six cibles au pouce** | Cinq destinations et « Chercher » dans la capsule du bas | Les cibles sont étroites. (Correction : l'administration n'est montrée qu'aux administrateurs ; le compte de test en était un) |
| 12 | **Le compte vide parle d'un onglet qui n'existe pas** | « Utilise l'onglet "Catalogue" » ; des filtres affichés pour une collection vide | Le premier écran d'un nouvel arrivant se trompe |
| 13 | **Les écrans secondaires ont quatre parents** | Scan et imports sous Catalogue, statistiques et classements sous Profil, types et éditions sous Administration, analyse sous À acheter ; trois façons de titrer un écran | On ne sait pas d'où on vient ni comment revenir |
| 14 | **La branche principale ne se construit plus** | La construction du web échoue : un fichier supprimé est encore importé par trois écrans | Voir F-10. La vérification automatique était rouge sans que cela arrête rien |

Deux constats **lus** s'ajoutent :

- Le résumé « Où j'en étais » existe déjà sur la fiche et marche : la v1 proposait de le construire (N-05).
- La recherche de jeux ramène en tête des créations d'amateurs (un essai, non concluant à lui seul) : à surveiller dans A-18.

## Là où l'audit est resté en surface

1. **Il range par type de proposition, pas par usage.** 54 fiches (F, A, N, D, X). Aucune ne dit quel geste hebdomadaire elle rend plus court. La révision range par **boucles** : chaque semaine (une sortie, un achat), chaque mois (une enveloppe, une chasse), rarement (montrer, offrir).
2. **Il répond souvent « ajouter un champ ».** État, prix payé, lieu, prêteur, date de lecture, parties jouées : six saisies nouvelles. Le cap du propriétaire exclut la saisie lourde, et les prêts comme le prix payé ont déjà été retirés en août 2026.
3. **Il décrit des écrans sans les dessiner.** « Simplifier la fiche », « une liste qui s'organise » : aucune forme. Les maquettes ont montré des problèmes que le texte ne voyait pas (voir [03 - Évaluation](03-evaluation-de-la-cible.md)).
4. **Il n'a aucune règle de conception.** Chaque fiche décide seule. La révision en pose six, qui tranchent d'avance.

## Les contradictions avec des décisions déjà prises

| Proposition v1 | Décision qu'elle contredit | Ce qu'elle devient |
|---|---|---|
| **N-05** Pile à lire, journal | « À lire » a été retiré ; « Où j'en suis » et « Où j'en étais » existent | Un simple marque-page, sans pile ni journal |
| **D-07** Un assistant qui agit | Ni champ de question ni personnage (deux essais retirés) | La **palette** : des réponses calculées, des gestes |
| **A-06** Une destination « Moi » | Le cap en quatre points ; « sur Profil, pas de sous-menu » | Refusée. Partager reste une destination |
| **A-01, N-02, N-03** Exemplaire, prêts, prix payé | Prêts et prix payé retirés en août 2026 | Une **enveloppe** estimée, sans saisie ; les prêts restent une question |
| **A-04** « Un accueil qui ne bouge plus » | Le mur dans un ordre aléatoire, voulu | Le même ordre toute la journée, un autre le lendemain |
| « Geler l'accueil le temps des fondations » | « La moitié des lots doivent se voir » | Chaque fondation voyage avec un gain visible |

## Ce qui était trop compliqué

- **A-01, « la vie d'un exemplaire »**, était la clé de voûte : sept propositions en dépendaient. C'est aussi la plus lourde à vivre : chaque objet devient une fiche à remplir. La révision retourne la dépendance : **ce que l'app peut déduire d'abord** (date d'entrée, prix neuf, prix réel quand un lot a été analysé), et rien à saisir.
- **D-01, « le plan d'achat »**, était un écran de plus. Il devient la vue par défaut d'À acheter : la liste est déjà le plan.
- **La bande « À faire »** de l'accueil rejouait la liste de tâches. Un chiffre sur l'aplat et un compteur sur l'onglet Sorties suffisent.

## Les besoins que l'audit n'avait pas nommés

| Besoin | Pourquoi il compte | Réponse |
|---|---|---|
| Ne compter que **les séries qu'on continue** | L'état existe déjà sur la fiche (« En cours », « En pause », « Abandonnée »), mais toute série commencée naît « En cours » : Naruto compte pour 69 tomes dus | A-19 : un état déduit par défaut, des mots plus justes, et le prochain tome seulement |
| Savoir **ce qui vient de sortir et qu'on n'a pas** | La question de chaque semaine | A-21 |
| Une fiche qui **respecte la nature de l'objet** | Un jeu n'a pas de « 1/1 » | A-20 |
| **Choisir avant d'agir**, partout pareil | Aujourd'hui chaque écran a son geste | A-22 : le volet, la barre d'actions, le retour |
| Un **seul champ** pour chercher, savoir, ajouter | Trois entrées aujourd'hui | N-13 : la palette |
| Savoir **ce qu'il reste à dépenser**, sans tenir de comptes | Le budget du mois existe, mais il ne compte que des prix payés que plus aucun écran ne permet de saisir : il affiche 0,00 € | N-14 : l'enveloppe, qui compte toute seule et dit ce qu'elle ne sait pas |
| **Arriver** dans une installation déjà peuplée | Les autres comptes ont déjà ajouté des centaines d'œuvres | N-15 |
| Un chiffre **qui dit ce qu'il couvre** | « 29,80 € » | A-28 |

## Les synergies manquées

- **Catalogue commun → premiers pas.** Ce que les autres comptes ont ajouté est la façon la plus rapide de remplir un mur neuf.
- **Analyse d'annonce → prix réel.** C'est le seul endroit où l'app apprend un prix payé sans le demander.
- **Sorties → À acheter → Accueil.** Un seul objet, « le prochain », montré trois fois sous trois angles au lieu de trois calculs différents.
- **Copie de poche → En boutique.** La copie hors ligne existe : elle répond déjà à « est-ce que je l'ai ? ».
- **Classement → idées.** Ce qu'on a mis en haut dit quoi proposer, sans IA.
- **Envies → cadeaux.** La liste d'envies est déjà une liste de cadeaux ; il lui manque la réservation.

## Ce que cette relecture avait elle-même mal lu

Le premier jet de cette révision présentait deux propositions comme des besoins jamais traités. La lecture du code, le 2026-12-04, a montré qu'elles prolongent de l'existant :

- **L'intention par série** (A-19) : l'état du collectionneur existe depuis la migration `V42` (`CollectorStatus` : `ONGOING`, `PAUSED`, `DROPPED`), il se règle sur la fiche et une série en pause ne compte déjà plus. Ce qui manque : une valeur par défaut (tout naît « En cours »), le prochain tome au lieu de tout l'écart, et des mots qui ne se confondent pas avec l'état de parution (« En pause » veut dire deux choses sur la même fiche).
- **L'enveloppe** (N-14) : un budget mensuel facultatif existe (`V46`, lot 216). Ce qui manque : une dépense qui se compte sans saisie.

Les fiches de ces deux propositions disent ce qui existe avant de dire ce qui change. La leçon vaut pour toute la suite : **avant de proposer, lire le code de la fonction voisine**.

## Ce que cette relecture n'a pas pu vérifier

- La **frise des sorties avec des données** : la copie n'avait aucune sortie à venir. La maquette cible s'appuie sur le code et sur les documents, pas sur l'écran.
- L'app **sur un vrai téléphone**, et dans **Firefox** (le navigateur du propriétaire).
- L'**usage réel** : toujours aucune trace. Les fréquences restent des hypothèses.
- Les défauts de **F-03** : toujours lus, pas reproduits.
