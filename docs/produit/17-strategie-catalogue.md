# 17 - Stratégie : des fiches solides, aujourd'hui et demain

Écrit le 2027-01-01. Demande du propriétaire : « solidifier les items dans les collections déjà présentes et les futures. Il faut être la référence des collections, surtout les plus communes. »

## La décision

**IozyCore ne demande plus aux sources à quoi ressemble un objet : il le sait, et les sources l'aident à le vérifier.**

Trois règles, dans cet ordre :

1. **Les plus communs d'abord.** Un petit nombre de titres fait la plupart des collections. Ceux-là doivent être parfaits. Le reste doit être correct.
2. **Réparer avant d'ouvrir.** Aucune nouvelle catégorie tant que le manga, le jeu vidéo et le jeu de société n'ont pas atteint la cible.
3. **Une catégorie n'est livrée avec l'app que si elle passe le contrat** ci-dessous. Chacun peut quand même créer la sienne, avec ou sans API.

## Le contrat : ce qu'est une fiche solide

Six questions, les mêmes pour toutes les catégories. Chacune se répond par oui ou non, donc se compte.

| | Question | Exemple |
|---|---|---|
| 1 | **Qui est-ce ?** Un identifiant de source, unique | Deux jeux du même nom sont deux œuvres |
| 2 | **Comment s'appelle-t-il ici ?** Le titre de la boîte vendue en France | « Les Aventuriers du rail », pas « Ticket to Ride » |
| 3 | **À quoi ressemble-t-il ?** L'image de cette édition-là | Le tome 12 de cette édition, pas d'une autre |
| 4 | **Quel exemplaire ?** Édition, console ou version | Hokage ou simple ; Switch ou PS5 |
| 5 | **Combien y en a-t-il ?** Le total paru en France | 34 tomes, pas 25 |
| 6 | **Le scan le reconnaît-il ?** ISBN ou code-barres gardé sur l'objet | Répond sans réseau ni quota |

## Où on en est

Mesuré le 2027-01-01 sur l'installation locale (40 œuvres, 213 tomes) et dans le code.

| Question | Manga | Jeu vidéo | Jeu de société |
|---|---|---|---|
| 1. Identifiant | 22 sur 22 | 10 sur 10 | 8 sur 8 |
| 2. Titre français | Bon | Non vérifié par une source | **Titre anglais** |
| 3. Image | Œuvres 22 sur 22 ; tomes 146 sur 213 | 10 sur 10 | 8 sur 8 |
| 4. Exemplaire | 164 tomes sur 213 reliés à une édition | Console sur l'exemplaire, pas d'édition | Pas d'édition |
| 5. Total | 14 éditions sur 17 | Sans objet | Extensions seulement |
| 6. Code | **0 tome sur 213** | **0** (codes appris seulement) | **0** (codes appris seulement) |

Les champs visibles sont pleins. Ce qui manque est dessous, et c'est ce qui fait une référence.

### Les cinq défauts qui comptent

1. **Une édition coupée en deux.** Dans les tomes trouvés, L'Attaque des Titans donne « Pika Édition » (25) et « Pika éd. » (10) ; ensemble, les 34 tomes y sont. Fairy Tail : 38 et 32, ensemble les 63. `VolumeCandidate.editionKey` retire « édition », pas l'abréviation « éd. ». Vinland Saga a de même une édition « 12-21 », et les tomes 76 et 77 de Kingdom portent un faux éditeur.
2. **Un total introuvable quand l'éditeur a changé de nom.** Le catalogue dit « Crunchyroll », la recherche « Kazé / Crunchyroll ». `EditionTotalRule` compare les deux mots pour mot : Chainsaw Man et Dandadan n'ont pas de total. Frieren n'en a pas non plus ; cause non trouvée.
3. **Les ISBN sont connus, puis oubliés.** 1 042 des 1 113 tomes trouvés ont leur ISBN (94 %), presque tous leur date. Rien n'est recopié sur le tome, et le scan ne regarde pas ce qu'on sait déjà : il rappelle Google Books, la seule source à quota.
4. **L'identité, c'est le titre.** `CatalogEntityResolver` ne compare que le titre. Les deux « Resident Evil 4 » (2005 et 2023) deviendraient une seule fiche ; un même jeu sous deux titres en ferait deux. Lu dans le code, pas rejoué.
5. **Un jeu n'a pas de date de sortie sur sa fiche.** Rien ne distingue donc deux homonymes à l'écran.

## Trois façons de faire

| | Avantage | Limite |
|---|---|---|
| A. Ajouter des sources | Rapide | Plus de désaccords entre sources, mêmes défauts |
| **B. Un socle vérifié, puis les sources, puis la main** | Parfait sur les plus communs, marche sans clé ni réseau | Un socle à entretenir |
| C. Laisser les comptes corriger | Aucun entretien | Trop peu de comptes pour que ça converge |

**Choix : B.** La première brique existe : `knownWorks.json`, 213 titres connus (76 mangas, 80 jeux vidéo, 57 jeux de société) avec leurs identifiants.

### Qui a raison quand deux sources se contredisent

Du plus fort au plus faible :

1. ce qu'une personne a saisi (déjà protégé par `champsSaisis`) ;
2. le socle vérifié ;
3. l'ISBN ou le code-barres : il prouve l'éditeur mieux que le nom écrit dans une notice ;
4. la source de référence de la catégorie ;
5. les autres sources.

L'IA n'écrit jamais un fait : elle doute, une source ou une personne confirme. Un désaccord qui reste va dans « À vérifier » de l'Administration, qui existe déjà.

## L'ordre des lots

Chaque lot se livre seul, et chacun améliore ce qu'on voit.

| Lot | Ce qui change | Fini quand |
|---|---|---|
| **S1. Une édition est une édition** | « éd. » lu comme « édition » ; le bloc ISBN l'emporte sur un nom d'éditeur douteux ; le numérique écarté ; les éditeurs renommés reconnus aussi pour les totaux | Attaque des Titans 34, Fairy Tail 63, Vinland Saga 29, Kingdom 77, chacun en une seule édition principale ; Chainsaw Man et Dandadan ont un total |
| **S2. Le tome garde son code** | D'abord, un champ saisi est protégé aussi sur un tome. Ensuite, ISBN, date et image recopiés sur le tome, et sur ceux déjà là ; le scan regarde d'abord chez nous | 9 tomes sur 10 ont leur ISBN ; un tome connu se scanne sans appel extérieur |
| **S3. L'identité par l'identifiant** | Même identifiant : même œuvre, quel que soit le titre. Même titre, identifiant différent : deux œuvres, l'année les distingue | Les deux « Resident Evil 4 » coexistent ; un réimport BGG ne double rien |
| **S4. Les jeux au niveau du manga** | Titre français, date de sortie, édition, code-barres demandé à la BnF puis appris | Les 137 jeux du socle ont titre français vérifié et date |
| **S5. Le socle** | De 213 à environ 500 titres, produits par un script, contrôlés, livrés avec l'app | Une installation neuve, sans aucune clé, reconnaît ces titres, leurs éditions et leurs totaux |
| **S6. La veille** | La passe de nuit recompte les six questions ; Administration montre le résultat par catégorie | Une fiche qui se dégrade se voit sans qu'on la cherche |
| **S7. Le mélange API et saisie** | Une collection créée à la main peut cocher des API ; un objet local se relie après coup ; liste à cocher | Une collection de test mêle dix objets d'API et dix objets saisis, avec un seul total ; un rechargement n'écrase aucune saisie |
| **S8. La BD** | Le cinquième univers | Elle passe le contrat |

**Livrés** : S1 à S8, lots 543 à 550 du journal (`docs/DESIGN_MIGRATION_V1.2.md`), avec ce qui reste ouvert pour chacun.

S1 et S2 d'abord : ils touchent les séries les plus possédées, et les données sont déjà là. Dans S2, la protection passe avant la copie : sinon les API écraseraient ce qui a été saisi sur un tome.

### Le banc d'essai

Il commence avec S1 et grandit à chaque lot : des réponses de sources enregistrées, et en face la vérité relevée à la main (Mangacollec pour contrôler les éditions françaises, jamais comme source). Un changement qui fait perdre un tome à One Piece fait échouer les tests.

### Ce que le socle a le droit de contenir

Le dépôt est public. Le socle livré ne garde que des faits dont la licence permet la copie : Wikidata (CC0), BnF (licence ouverte), Sudoc (licence ouverte, source « Agence bibliographique de l'enseignement supérieur », seulement les notices faites par l'Abes ou la BnF), et nos propres relevés. Ce qui vient d'IGDB, de BoardGameGeek ou de Google Books reste dans la base de chaque installation. À relire au lot S5, y compris pour les adresses d'images déjà présentes dans `knownWorks.json`.

Wikidata sert de pont : il connaît les 76 mangas et les 57 jeux de société du socle par leur identifiant, avec un titre français pour 75 et 51 d'entre eux. À contrôler quand même : il dit « Boku no Hero Academia » et « Les Colons de Catane ».

## Le plan des API

Essayées en vrai le 2027-01-01. Chaque catégorie a une source qui fait foi, un secours, et une réponse au scan.

### Étape 1 : ce qui existe déjà, sans nouvelle clé

AniList, MyAnimeList, IGDB, BoardGameGeek, Google Books et Gemini ont déjà leur clé sur l'installation locale.

| API | À configurer | Ce que ça apporte | Essai |
|---|---|---|---|
| **BnF, par code-barres** | Nouvelle entrée pour le scan, manga et jeux vidéo. Chercher le code avec et sans zéro en tête | Le scan des mangas ne dépend plus du quota de Google Books ; les jeux vidéo se scannent | Répond. Environ 7 jeux vidéo connus sur 10 y ont un code |
| **IGDB** | Demander aussi la date de sortie, les autres titres et les titres par région | Date sur la fiche, homonymes séparés | Documenté ; titres français non confirmés |
| **Wikidata** | Pont par identifiant, pour proposer un titre français | « Les Aventuriers du rail » | 51 jeux de société sur 57 ont un titre français, à contrôler |
| **BoardGameGeek** | Demander les versions d'un jeu | Éditeur et édition français | À essayer avec le jeton en place |

### Étape 2 : une clé pour les jeux de société

| API | Pourquoi | État |
|---|---|---|
| **GameUPC** | Code-barres vers BoardGameGeek | Refuse sans clé ; conditions à lire |
| **UPCitemdb** | Secours pour tout code-barres | Répond sans clé (Elden Ring trouvé) ; limite par jour à vérifier |

La BnF ne semble pas aider ici : aucun code sur les deux jeux de société essayés. Sans GameUPC, les codes appris restent la réponse.

### Étape 3 : une catégorie à la fois

| Catégorie | Source qui fait foi | Secours | Scan | Clé à demander |
|---|---|---|---|---|
| **BD** | BnF | Google Books, Open Library | ISBN, BnF | Aucune |
| **Comics** | BnF pour la version française | Comic Vine | ISBN, BnF | Comic Vine |
| **Cartes Pokémon** | TCGdex | Aucun retenu | Numéro de carte | Aucune |
| **Cartes Magic** | Scryfall | Aucun retenu | Numéro de carte | Aucune |
| **Vinyles et CD** | Discogs | MusicBrainz, Cover Art Archive | Code-barres, Discogs | Discogs |
| **LEGO** | Rebrickable (fichiers à télécharger) | Brickset | Code-barres, Brickset | Brickset |
| **DVD et Blu-ray** | BnF pour le disque, TMDB pour le film | UPCitemdb | Code-barres, BnF | TMDB |
| **Pièces** | Numista | Aucun retenu | Aucun | Numista |
| **Timbres** | Colnect, accès non vérifié | Aucun retenu | Aucun | Colnect |

Écartées : Open Products Facts et UPCitemdb ne connaissaient pas le code de Catan essayé ; MangaDex reste refusé.

### Les règles pour chaque API

1. Lire ses conditions avant de la brancher : usage, copie, mention obligatoire.
2. Une clé vit dans `.env`, et l'Administration dit quand elle manque.
3. Une réponse trouvée est gardée : un même objet n'est jamais demandé deux fois.
4. En panne ou sans clé, l'écran marche quand même avec le secours.
5. Avant d'ouvrir la catégorie : 20 objets très courants essayés, 18 trouvés au moins.

### Les clés que le propriétaire seul peut demander

Aucune pour l'étape 1. Ensuite, seulement au moment d'ouvrir la catégorie : GameUPC, Discogs, TMDB, Brickset, Comic Vine, Numista.

## Ajouter une nouvelle collection

**Validé par le propriétaire le 2027-01-01.** Une collection, c'est toujours de la saisie locale, plus les API qu'on lui branche : zéro, une ou plusieurs. Il n'y a pas de collection « API » et de collection « à la main ». Le mélange se fait à trois endroits.

| Où | Ce qu'on peut faire |
|---|---|
| **La collection** | Cocher les API qui l'aident, en ajouter ou en retirer plus tard |
| **L'objet** | Venir d'une API, être créé à la main, ou être créé à la main puis relié à une API |
| **Le champ** | Le titre vient de l'API, l'image est la mienne, le numéro de série est saisi |

### Exemple : une collection « Vinyles »

- *Discovery* : scanné, rempli par Discogs. Je remplace l'image par ma photo.
- Un pressage de concert inconnu de Discogs : saisi à la main, dans la même collection, avec les mêmes écrans.
- Six mois plus tard Discogs le connaît : « C'est celui-ci ? ». Oui : les champs vides se remplissent, les miens restent.

### Les règles du mélange

1. **Ma saisie gagne toujours.** Une API ne remplit que les champs vides ou ceux qu'elle a remplis elle-même.
2. **Vider un champ le rend à l'API.**
3. **Relier demande un oui**, sauf si le code-barres est le même.
4. **Un objet local vaut un objet d'API** : mêmes écrans, mêmes totaux, mêmes manques, même partage.
5. **Une API coupée n'efface rien.** La fiche garde ce qu'elle a reçu.
6. **Un total se saisit aussi** : par un nombre, ou par une liste importée (titre, numéro, année, code, image). C'est la réponse pour les timbres ou les fèves, qui n'ont pas d'API.

### Ce qui existe, ce qui manque

| | État |
|---|---|
| Champ saisi protégé sur une œuvre | Existe (`champsSaisis`) |
| Champ vidé rendu à l'API | Existe |
| Total d'une édition saisi et protégé | Existe (manga) |
| Œuvre créée à la main | Existe |
| Couper une API par collection | Existe |
| Champ saisi protégé sur **un tome** | **Manque** : une mise à jour peut l'écraser |
| Brancher une API sur une collection créée à la main | **Manque** : la source est liée au code de la catégorie |
| Relier après coup un objet local à une API | **Manque** |
| Importer une liste à cocher | **Manque** |

### La part de code

Une API ne se configure pas par un formulaire : chacune a sa connexion, ses pannes et sa façon de nommer les choses. On écrit donc un **connecteur** une fois, il part avec l'app, et chaque collection peut le cocher. Deux sortes :

- **généraux**, utiles partout : BnF et UPCitemdb par code-barres, Wikidata ;
- **spécialisés** : Discogs, TCGdex, Rebrickable, TMDB…

Ce qui est propre à un domaine (les éditions françaises du manga, les extensions d'un jeu) reste dans son module. La BD en aura un, qui reprend ce que le manga sait faire : ce qui est commun monte dans le cœur.

### La recette d'un connecteur

1. Lire les conditions de l'API, demander la clé.
2. Essayer 20 objets très courants. Moins de 18 trouvés : il reste un secours, pas une source principale.
3. Écrire le connecteur : chercher, détailler, reconnaître un code.
4. Garder les 20 réponses dans le banc d'essai.

## Les prochaines catégories

Classées par solidité possible, pas seulement par envie.

| Rang | Catégorie | Source | Ce qui est prouvé | Ce qui bloque |
|---|---|---|---|---|
| 1 | **BD et comics** | BnF | Astérix trouvé par son ISBN. Même forme que le manga : série, tomes, éditions | Comics en version originale mal couverts |
| 2 | **Cartes Pokémon** | TCGdex | Extensions en français, nombre de cartes, images, prix Cardmarket. Base sous licence MIT | Pas de code-barres par carte : il faut cocher par numéro. Images et prix ont leurs propres conditions |
| 3 | **Vinyles et CD** | Discogs, MusicBrainz | Discogs annonce ses données, codes-barres compris, en CC0 | Conditions à lire en entier ; clé à demander |
| 4 | **LEGO** | Rebrickable, Brickset | Brickset donne le code-barres | Conditions de Rebrickable non lues (page refusée) |
| 5 | **Films en DVD et Blu-ray** | TMDB, BnF | La BnF a des films avec leur code-barres (Tomb Raider) ; TMDB est gratuit hors usage commercial | TMDB connaît le film, pas le disque ; clé à demander |
| 6 | **Timbres, pièces** | Colnect, Numista | Rien | Accès non vérifié ; identification difficile sans photo |

**La BD en premier** : c'est la plus proche de ce qui marche déjà, et la seule dont la source principale est publique, française et déjà branchée. Les cartes Pokémon ensuite : les cartes sont ce que les 18-24 ans collectionnent le plus (22 %, étude eBay/Ifop 2026, lue dans un résumé).

## Ce qu'on ne fait pas

- Pas d'API à configurer depuis un formulaire : un connecteur s'écrit, se teste et se livre.
- Pas de site de scans, pas de copie de Mangacollec.
- Pas de texte d'explication à l'écran, pas de note de solidité montrée au collectionneur : elle vit dans l'Administration.
- Pas de correction en masse d'une fiche saisie à la main.

## Ce qui n'est pas vérifié

- Les défauts ont été lus dans la base et le code, pas regardés à l'écran.
- La couverture de la BnF est une petite mesure : 10 jeux vidéo et 2 jeux de société, cherchés par titre. Elle limite aussi le débit.
- Les versions françaises de BoardGameGeek : sa documentation a refusé la lecture.
- IGDB annonce des titres par région ; la France n'y est pas confirmée.
