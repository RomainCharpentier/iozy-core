# IozyCore — Cartographie des parcours utilisateurs réels

> Ce que l'utilisateur peut faire **aujourd'hui** (relu dans le code le 2026-12-24),
> et rien d'autre : un parcours retiré disparaît d'ici, son histoire est dans
> `DESIGN_MIGRATION_V1.2.md`. Les numéros ne sont pas réattribués, d'où les trous.
>
> `COMPLET` : l'action aboutit réellement (elle écrit, l'écran suit). En cas de
> doute, le code et les parcours e2e (`iozycore/web/e2e/`) font foi.

---

## 1. Architecture réelle des points d'entrée

La barre a **trois destinations** (`navItems.ts`), les mêmes au bureau et au
téléphone, plus la recherche :

| Destination | Route | Couvre aussi |
|---|---|---|
| **Accueil** | `/` | `/friends` |
| **Collection** | `/collection` | `/collection/:type`, `/entity/:id`, `/tier-lists/:id` |
| **Mes manques** | `/to-buy` | la frise des sorties (`?vue=frise`), l'analyse d'annonce |

- **Chercher ou ajouter** : la palette (Ctrl K, le champ de la barre, le bouton
  central au téléphone). Elle cherche chez toi, puis dans le catalogue de
  l'installation, puis mène au **Catalogue** (`/add`) pour les sources externes.
  Vide, elle propose scanner, photo d'étagère, analyser une annonce, catalogue.
- **Profil** (`/profile`) : l'avatar. **Réglages** (`/settings`) : l'engrenage.
  **Administration** (`/administration`) : la clé, pour un administrateur.
- **Thème** et **déconnexion** (un appui) : dans l'en-tête.
- **Visiteur sans compte** : le Catalogue et les fiches en lecture, avec l'ancien
  champ de recherche. Les autres écrans mènent au Catalogue.

Anciennes adresses qui redirigent : `/releases` (frise de Mes manques), `/stats`
(chiffres de Collection), `/tier-lists` et `/tier-lists/general/:id` (classement de
Collection), `/wishlist` (Collection filtrée), `/discover`, `/suggestions`,
`/recap`, `/share`, `/settings/import`.

`/u/:pseudo`, `/public/share/:token` (un ancien lien : « Ce lien n'existe plus ») et
`/reset-password` vivent hors de la coquille : on n'y voit pas la navigation.

---

## 2. Parcours — Ma collection

### 00. Dire ce qu'on a (moins de trois œuvres)
**Point de départ** : l'accueil d'un compte neuf, « Qu'est-ce que tu as chez toi ? ».
**Étapes** : un titre dans le champ (catalogue et sources ensemble), une jaquette
connue, « Scanner » ou « Photographier » → la barre du bas : tomes 1 à n, note sur
10 si on veut → « Ajouter ». Puis « Et quoi d'autre ? », avec des idées dès la
première œuvre.
**Branches** : rien n'est écrit avant « Ajouter » ; « Annuler » reprend les tomes et
la note, et rend l'envie ; ce qu'on a déjà n'est pas proposé ; titre inconnu →
« Ajouter à la main ». Un compte de visite arrive au Catalogue, pas ici.
**Écrans** : `Newcomer`, `RegisterBar`
**Backend** : `GET /entities/search`, `GET /metadata/search`, `POST /shelf-import/apply`,
`POST /entities/quick-add`, `POST /experiences`
**Statut** : `COMPLET`

### 00 bis. Trouver quoi découvrir (trois œuvres et plus)
**Point de départ** : l'accueil.
**Résultat** : une idée en grand, avec les œuvres possédées qui l'expliquent et leur
note ; dessous « Aussi pour toi », « En cours », une rangée par œuvre aimée. Sans
aucune idée, « Ta collection » prend la place. Une jaquette d'une rangée d'idées passe en grand.
**Étapes** : « Je l'ai » (la barre de 00), « Je le veux » (le tome 1 d'une série) ou
« Pas pour moi » (jamais reproposé, avec « Annuler »).
**Branches** : avec plusieurs catégories, des boutons en gardent une ; sans idée, une
ligne dit pourquoi.
**Écrans** : `HomePage`, `Featured`, `RegisterBar`
**Backend** : `GET /home/recommendations`, `PUT` et `DELETE /home/dismissed-ideas`
**Statut** : `COMPLET`

### 00 ter. Cocher ce que l'installation connaît
**Point de départ** : Catalogue ▸ « Cocher ce que j'ai ».
**Étapes** : cocher des jaquettes dans « Déjà dans le catalogue » → pour les
séries, « Quels tomes ? » (« Jusqu'au tome … », « Les N », ou un par un) →
« Je les ai ».
**Résultat** : tout entre d'un coup dans la collection ; une série cochée sans
tome est nommée, pas ajoutée.
**Branches** : ce qui est déjà possédé n'est pas proposé ; rien n'est écrit
avant « Je les ai » ; on voit les œuvres, jamais qui les a ; un compte de visite
ne voit pas cette liste.
**Écrans** : `PickFromCatalogue`, `PickVolumes`
**Backend** : `POST /works/own`, `POST /shelf-import/apply`
**Statut** : `COMPLET`

### 01. Consulter sa collection
**Point de départ** : Collection (`/collection`)
**Résultat** : toutes les œuvres en jaquettes d'une même taille, par catégorie (la
plus fournie d'abord) puis par titre, avec les tomes possédés et la note. Ce qui est
seulement voulu ou suivi vient après. Avec plusieurs catégories, des boutons en
gardent une (`?categorie=`). « Scanner » et « Photographier » sont à côté du champ.
**Vues** : Jaquettes, Compact et Étagères (les 10 œuvres arrivées le plus récemment ;
jeux vidéo par console puis éditeur, jeux de société par éditeur), Liste (un tableau qui se trie : chez toi, état,
détail, note, entré le) ou Classement (voir 47), dans la même page.
**Branches** : collection vide → « Rien ici pour l'instant » ; un type sans
possession active n'a pas de salle.
**Écrans** : `ShelfPage`, `GrilleJaquettes`, `SalleCollection`, `LignesCollection`, `BasculeAffichage`
**Backend** : `GET /entities/search`, `GET /ownerships`, `GET /entity-types`,
`GET /insights/progress`
**Statut** : `COMPLET`

### 02. Filtrer sa collection
**Point de départ** : Collection, barre Tout / À compléter / Suivies / Envies, et
le champ qui filtre en tapant.
**Étapes** : choisir un filtre, taper (titre, auteur, éditeur, édition, console,
catégorie), ou choisir un tag dans « Filtres ».
**Résultat** : les œuvres retenues glissent à leur place. Le texte est dans
l'adresse (`?q=`). « À compléter » garde les séries à qui il manque un tome, celles
à qui il en manque le moins d'abord.
**Branches** : un texte propose toujours de chercher ailleurs ; un total
inconnu ne compte que les trous entre les tomes possédés. Complètes / Incomplètes
est sur le rayon d'une catégorie.
**Écrans** : `BarreVues`, `ChampFiltre`, `CollectionFilters`
**Statut** : `COMPLET`

### 03. Ouvrir le rayon d'un type
**Point de départ** : Collection ▸ le nom d'une catégorie
**Résultat** : `/collection/:entityTypeId`, la même salle avec toutes les œuvres de ce type,
par titre (ou par console et éditeur), avec les mêmes affichages, les filtres, l'état de la
collection, les tags, les outils du type et un retour « Collection ».
« Compléter les éditeurs » y remplit, pour les jeux, ce que la source sait de l'éditeur
et des consoles, sans toucher à ce qui a été saisi.
**Écrans** : `CategoryPage`, `SalleCollection`, `RattrapageEditeurs`
**Statut** : `COMPLET`

### 04. Retrouver les jaquettes manquantes
**Point de départ** : le rayon Manga (Collection ▸ « Tout voir » de la salle
Manga), à côté de Filtres. C'est l'outil de l'univers manga : il vit sur son
rayon, et plus dans les outils de Ma collection, qui valent pour toute
collection (lot 136).
**Préconditions** : au moins un manga possédé sans jaquette (le bouton est
désactivé sinon, avec le compte affiché).
**Étapes** : 1. Ouvrir le rayon Manga. 2. Cliquer « Retrouver les jaquettes
manquantes ».
**Résultat** : recherche en deux passes (cache gratuit, puis `forceRefresh` pour
les seules séries restées sans jaquette) ; compte-rendu « N jaquettes
retrouvées » ou « Aucune jaquette retrouvée cette fois ».
**Branches** : quota Google Books dépassé → message explicite « N/M séries
traitées, réessaie plus tard ».
**Écrans** : `CategoryPage`, `RattrapageJaquettes`, `backfillCovers.ts`
**Backend** : `GET /metadata/volumes`, `PATCH /entities/{id}/variants/{vid}`
**Statut** : `COMPLET`

### 05. Ouvrir la valeur de la collection
**Point de départ** : Collection ▸ le bouton au coin de l'aplat
(`/collection?chiffres=1`)
**Résultat** : par catégorie, envies et expériences de l'année, valeur en neuf et
en occasion, entrées par mois, tags, et le lien vers le bilan de l'année. La valeur
dit toujours ce qu'elle couvre (« Prix connu pour 190 sur 192 »).
**Écrans** : `ChiffresCollection`, `CollectionValueSection`, `CollectionTimelineSection`
**Backend** : `GET /insights/value`, `/insights/stats`, `/insights/timeline`
**Statut** : `COMPLET`

### 06. Importer une collection BoardGameGeek
**Point de départ** : Catalogue (`/import-bgg`).
**Étapes** : saisir un pseudo BGG, importer.
**Résultat** : les jeux marqués « possédés » sur BGG sont ajoutés ; un jeu déjà
présent (même titre) est retrouvé, jamais dupliqué.
**Branches** : pseudo inconnu ou BGG indisponible → bannière d'erreur.
**Écrans** : `ImportBggPage`
**Backend** : `POST /metadata/bgg/import`
**Statut** : `COMPLET` (vrai appel à BGG non vérifié ici)

### 07. Ouvrir une œuvre
**Point de départ** : une jaquette, n'importe où
**Résultat** : `/entity/:id`. L'adresse peut porter `?variant=…` : la fiche fait
alors défiler jusqu'au tome.
**Écrans** : `EntityDetailPage`
**Statut** : `COMPLET`

---

## 3. Parcours — Fiche d'une œuvre

**Retour** (lot 204) : la fiche a toujours son lien retour, qui nomme l'écran d'origine,
« Collection » sans origine connue, « Catalogue » pour un visiteur.

### 08. Consulter la progression d'une édition
**Résultat** : la forme suit l'objet. Une série dit « X / Y » et ce qui manque ; un
objet unique n'a aucun compteur ; un jeu dit ses extensions possédées et combien il
en existe, jamais « complet ».
**Branches** : total inconnu → aucun dénominateur, **jamais un total deviné**.
**Écrans** : `PanneauOeuvre`, `CartesEditions`
**Backend** : `GET /works/{id}`, `GET /purchase-analysis/completeness`
**Statut** : `COMPLET`

### 09. Changer d'édition affichée
**Préconditions** : la série a **2 éditions nommées ou plus**. Une seule édition
nommée plus des tomes sans édition précisée sont fusionnés — aucun sélecteur.
La fusion est décidée par le serveur (`CollectionProgressService`).
**Étapes** : choisir une puce d'édition.
**Résultat** : progression, grille de tomes et avertissements suivent l'édition.
**Écrans** : `CartesEditions`, `GrilleTomes`
**Statut** : `COMPLET`

### 10. Renseigner ou corriger l'édition de référence
**Préconditions** : un administrateur (la fiche d'édition est commune).
**Point de départ** : fiche ▸ « Éditer » : les rangées de l'inspecteur deviennent
des champs.
**Résultat** : la fiche de référence est créée ou mise à jour ; la progression
« X/Y » de toute l'app en dépend. Aucun prix ne se tape : « Recalculer le prix » le
redemande à la source.
**Branches** : une édition de même série et de même nom existe déjà → 409 lisible.
**Écrans** : `InspecteurFiche`, `useBrouillonInspecteur`
**Backend** : `POST` / `PATCH /purchase-analysis/editions`
**Statut** : `COMPLET`

### 12. Parcourir les tomes d'une édition
**Résultat** : la grille montre ce que j'ai, les trous avant mon dernier tome, puis
les trois suivants. Le reste tient dans une tuile « 106 autres », qui déplie tout.
Un tome voulu ne se replie jamais.
**Écrans** : `GrilleTomes`, `GrilleVolumes`, `GrilleElements`
**Statut** : `COMPLET`

### 13. Ajouter un tome manquant
**Point de départ** : fiche ▸ un tome manquant, ou Mes manques ▸ « J'ai le 7 »
**Résultat** : un geste suffit, sans formulaire ; sur l'étagère, on choisit d'abord
(Maj pour une plage), puis « Je les ai ». Dans Mes manques, une carte par série : son
bouton enregistre le prochain tome, la carte ouvre tout ce qui manque. La progression, Collection et Mes
manques suivent ; le message propose « Annuler ». « Pas ce tome » l'écarte des
manques, et se reprend.
**Écrans** : `GrilleTomes`, `ArcActions`, `PopupTome`, `MissingCard`, `SeriesPanel`
**Backend** : `POST /entities/quick-add`, `POST /works/{id}/elements/{clé}/own`
**Statut** : `COMPLET`

### 14. Ajouter un tome à la main
**Point de départ** : fiche ▸ l'ajout d'un tome
**Étapes** : numéro(s) de tome, édition → Ajouter.
**Résultat** : un ou plusieurs tomes ajoutés d'un coup ; le message distingue les
tomes ajoutés de ceux déjà possédés.
**Écrans** : `AddVolumeSection`
**Statut** : `COMPLET`

### 18. Supprimer définitivement un exemplaire
**Point de départ** : fiche ▸ le tome ou l'objet possédé ▸ le retirer
**Résultat** : l'exemplaire part, le message propose « Annuler », qui le remet avec
sa date, son état, sa note et sa console.
**Invariant** : retirer un exemplaire **ne supprime jamais le tome catalogué**.
**Backend** : `DELETE /ownerships/{id}`, `POST /ownerships`
**Statut** : `COMPLET`

### 19. Corriger la jaquette d'un tome
**Point de départ** : panneau d'un tome ▸ « Ajouter une couverture »
**Étapes** : saisir une URL, **ou** « Rechercher automatiquement sur Google
Books » (recherche ciblée sur ce seul tome, `forceRefresh`).
**Branches** : rien trouvé → « Aucune jaquette trouvée » — un constat honnête,
pas une erreur.
**Statut** : `COMPLET`

### 21. Noter une œuvre
**Point de départ** : fiche ▸ la ligne de 1 à 10, ou Collection ▸ Classement
**Étapes** : un clic sur la note. Elle seule fait le classement (voir 45).
**Branches** : sur la fiche, un second clic retire la note.
**Écrans** : `MonAvis`, `ClassementCollection`
**Backend** : `POST /experiences`, `PATCH /experiences/{id}`
**Statut** : `COMPLET`

### 22. Interroger l'assistant de la fiche
**Étapes** : « Que me manque-t-il dans cette série ? » / « Où en suis-je dans
mes lectures ? »
**Résultat** : réponses calculées **à partir de la seule collection** — tomes
manquants et coût estimé pour compléter, dernières lectures et note moyenne.
**Branches** : sans donnée, la question répond qu'elle ne peut pas conclure ;
un lien « Analyser une annonce » part de là.
**Écrans** : `AssistantSection`
**Statut** : `COMPLET` — aucune IA, aucun appel externe.

### 23. Modifier les informations de l'œuvre
**Point de départ** : fiche ▸ « Éditer » ▸ l'inspecteur lui-même : chaque
rangée lue devient un champ, à la même place (Lot 130 - plus de « Modifier »
ni de carte à part)
**Étapes** : saisir dans la colonne ŒUVRE (mangaka, année…) et SOURCE
(identifiants, titres, statut source), retirer un attribut en le vidant,
« Enregistrer la fiche ».
**Résultat** : chaque champ saisi est **marqué** (pastille « saisi ») et
« Recharger depuis la source » ne l'écrase plus ; une valeur vide est
**retirée**, jamais stockée telle quelle, et la marque part avec elle - la
source peut alors remplir le champ à nouveau (Lot 130).
**Écrans** : `InspecteurFiche`, `useBrouillonInspecteur`
**Backend** : `PATCH /entities/{id}?origine=manuelle|source`,
`DELETE /entities/{id}/attributes/{key}`
**Statut** : `COMPLET`

### 24. Renommer la série / changer sa couverture
**Point de départ** : fiche ▸ volet « Notes, tags et outils »
**Branches** : titre vide refusé en 400 lisible. Le renommage ne casse jamais le
lien avec les éditions (rattachement par identifiant).
**Statut** : `COMPLET`

### 25. Tags, expériences et relations
**Noter** : la ligne de 1 à 10 sous le titre, enregistrée au clic ; un second clic
retire la note. « Écrire un avis… » s'écrit en dessous. Une autre lecture, ou la note
d'un tome, se saisit dans le volet et se relit dans « Notes et commentaires ».
**Corriger** : le volet « Notes, tags et outils ». Une expérience change de note et de
commentaire, pas de type ni de date ; une relation change de type. Les suppressions
proposent « Annuler ».
**Relier** : une relation typée vers une autre œuvre se lit depuis les deux fiches.
**Tags** : tout le monde les voit et filtre avec (Collection ▸ Filtres, Catalogue,
`?tag=`) ; **un administrateur seul** les pose, les renomme et les supprime
(Administration ▸ Tags), car ils décrivent l'œuvre commune.
**Branches** : type d'expérience non autorisé pour la catégorie, œuvre inexistante,
note hors de 0-10 → 400.
**Écrans** : `MonAvis`, `NotesFiche`, `ExperiencesSection`, `ExperienceRow`, `RelationshipsSection`,
`RelationshipRow`, `TagsSection`, `TagsPage`
**Backend** : `/experiences`, `/relationships`, `/tags`
**Statut** : `COMPLET`

### 26. Supprimer la fiche d'une œuvre
**Point de départ** : fiche ▸ volet « Notes, tags et outils »
**Branches** : bloqué en 409 lisible tant qu'il reste une possession, une
expérience ou une édition de référence.
**Écrans** : `DeleteEntitySection`
**Statut** : `COMPLET` (le refus est voulu, et il est expliqué).

---

## 4. Parcours — Rechercher

### 27. Rechercher une œuvre par titre
**Point de départ** : Catalogue (`/add`), qui s'ouvre sur « Tout » — le
premier type n'est plus présélectionné (lot 139).
**Étapes** : choisir un type, saisir ≥ 3 caractères.
**Résultat** : suggestions externes (**AniList** d'abord pour le manga — la
source qui a le plus d'appels disponibles, Lot 119 —, puis Jikan/MyAnimeList
en secours, Google Books en dernier ; BGG ; IGDB), avec jaquette, année,
auteur. Aucune des trois bases manga n'a de quota journalier ; seule Google
Books en a un. « Recharger depuis la source » sur la fiche (parcours 12,
**administrateur seulement** — Lot 128) réaligne une œuvre ajoutée avant ce
changement sur la source principale.
**Branches** : recherche externe en échec → « La recherche de métadonnées a
échoué » ; aucun résultat → « Aucun résultat pour ce titre » ; type **sans
fournisseur** → aucune recherche externe, message dédié annoncé **avant** la
saisie ; **« Tout » sélectionné** → chaque catégorie qui a une source est
interrogée en parallèle et les résultats sont présentés **par catégorie**
(lot 145 — jusque-là seul le catalogue était parcouru sous « Tout », et
« Injustice » ne répondait qu'après avoir choisi « Jeu vidéo ») ; **moins de
trois caractères** → recherche externe coupée, et l'écran le dit (Lot 116).
**Écrans** : `SearchPage`
**Backend** : `GET /metadata/search`
**Statut** : `COMPLET`

### 28. Constater qu'un titre est déjà connu d'IozyCore
**Résultat** : un bloc « Déjà dans IozyCore » s'affiche **au-dessus** des
suggestions, avec un accès direct à la fiche et une pastille qui distingue deux
états bien réels : **« Possédé »** (au moins un exemplaire) et **« Pas encore
possédé »** (l'œuvre a une fiche mais aucun exemplaire — typiquement parce
qu'elle est en envies).
**Pourquoi ça compte** : la recherche externe exclut délibérément les titres
**déjà catalogués** — sans ce bloc, chercher « Death Note » ne renverrait que
des spin-offs sans explication. Et depuis qu'une œuvre peut être cataloguée sans
être possédée (parcours 52), une pastille « Possédé » universelle serait
devenue un mensonge sur ses propres envies.
**Ce que la recherche locale tolère** (Lot 116) : la casse, les **accents**
(« pokemon » trouve « Pokémon »), la **ponctuation** (« l attaque » trouve
« L'Attaque des Titans »), les **mots dans le désordre** (« attaque titans »),
et l'**auteur** (« isayama » trouve la série — `mangaka`, `author`, `studio`,
`designer`, `developer`, `publisher`). L'ordre dit la pertinence : les titres
qui commencent par la saisie, puis ceux qui la contiennent, puis les mots
épars, puis l'auteur. La même règle (`TexteRecherche`) sert à exclure les
titres déjà catalogués des suggestions externes.
**Écrans** : `SearchPage`
**Backend** : `GET /entities/search`, `GET /ownerships`
**Statut** : `COMPLET` (y compris sur les types sans fournisseur externe).

### 29. Rechercher par code-barres depuis Rechercher
**Étapes** : « Scanner un code-barres / ISBN » → saisir l'ISBN.
**Branches** : masqué pour un type sans fournisseur.
**Écrans** : `BarcodeLookupField`
**Backend** : `GET /metadata/lookup-barcode`
**Statut** : `COMPLET`

### 30. Ajouter une œuvre depuis un résultat de recherche
**Étapes** : 1. Choisir un résultat → l'aperçu (`/apercu`), la même page que la
fiche, lue chez la source. 2. Choisir les tomes. 3. « Ajouter à ma collection ».
**Résultat** : œuvre, tomes et possessions créés. Rien n'est écrit avant ce geste.
**Branches** : aucun tome trouvé → numéro saisi à la main ; l'œuvre peut aussi
partir dans les envies (voir 52).
**Console d'un jeu vidéo** : demandée si la source en connaît plusieurs, sans
bloquer ; une seule est prise d'office. La fiche la corrige (`ConsoleExemplaire`).
**Écrans** : `ApercuOeuvrePage`, `AjoutDirect`
**Backend** : `GET /metadata/volumes`, `/metadata/french-title`, `/metadata/details`,
`POST /entities/quick-add`
**Statut** : `COMPLET`

### 31. Ajouter un titre à la main (type sans fournisseur)
**Point de départ** : Catalogue ▸ « Ajouter « X » », sous les résultats : une
catégorie sans source, ou un titre qu'aucune source ne connaît.
**Résultat** : l'aperçu demande la date de sortie et l'image (facultatives), et le
tome pour un manga. La fiche porte « À vérifier » tant que l'IA ou un administrateur
ne l'a pas validée.
**Statut** : `COMPLET`

---

## 5. Parcours — Scan

### 32. Scanner un code-barres à la caméra
**Point de départ** : la palette ▸ Scanner, ou Mes manques ▸ « Scanner »
**Préconditions** : une caméra et son autorisation. Le lecteur est celui du
navigateur (`BarcodeDetector`, Chrome/Edge, Android) ou, sur Safari (iPhone) et
Firefox, celui de l'app, chargé au démarrage du scan (lot 241).
**Étapes** : Démarrer le scan (« Préparation du lecteur… » le temps de charger le
lecteur de l'app) → présenter le code-barres.
**Branches** : lecteur de l'app en service → l'écran le dit ; lecteur
impossible à charger → message, et la saisie manuelle du même écran ; pas
d'accès caméra → message et saisie manuelle ; caméra refusée → message d'erreur.
**Écrans** : `ScanPage`, `CameraBarcodeScanner`, `barcodeDetector`
**Statut** : `COMPLET` (lecteur de l'app vérifié avec une fausse caméra ; pas
essayé sur un vrai iPhone).

### 33. Saisir un code-barres à la main sur l'écran de scan
**Étapes** : saisir l'ISBN → Chercher.
**Résultat** : exactement le même chemin que la caméra, menu contextuel compris.
**Statut** : `COMPLET` (vérifié en direct).

### 34. Décider quoi faire d'un tome scanné
**Point de départ** : tout scan reconnu
**Résultat** : le menu dit d'abord où en est le tome : « À toi », « Dans ta liste »
ou « Pas chez toi ». Puis il propose « Je l'achète », choisir l'édition et les
tomes, l'envie, ouvrir la fiche si elle existe, ou passer. **Rien n'est écrit tant
que rien n'est choisi.**
**Branches** : aucun titre exact → les trois fiches les plus proches, à vérifier à
l'œil ; code non reconnu → « Rien trouvé pour X » + « Chercher par titre ».
Un code inconnu, celui d'un jeu par exemple, demande quelle œuvre c'est ; la réponse est gardée pour tous.
**Écrans** : `ScanActionMenu`, `ScanPage`
**Statut** : `COMPLET`

---

## 6. Parcours — Analyse d'achat

### 35. Analyser une annonce d'occasion
**Point de départ** : la palette ou Mes manques ▸ « Analyser une annonce »
(`/to-buy/analyse`, dans un volet), ou la fiche d'une série (`/purchase-analysis`, série
et édition pré-remplies).
**Étapes** *(refondues le 2026-08-24)* :

```
je colle une annonce (ou je saisis à la main)
↓
IozyCore récupère ce qu'il peut          → carte résumé, pas un formulaire
↓
IozyCore détecte ce qu'il peut           → Contenu du lot déjà pré-rempli
↓
je corrige uniquement ce qui manque
↓
Analyser ce lot
```

**L'annonce lue devient un résumé, pas six champs ouverts.** Plateforme, prix,
port, protection, titre et description sont déjà connus : ils s'affichent en
trois lignes avec le coût total, derrière un bouton « Modifier ». Sans URL, le
formulaire manuel s'affiche normalement — c'est le même écran, pas un mode
dégradé.
**La plateforme n'est plus à choisir** quand l'URL la désigne : elle est
constatée. Les boutons Vinted / Leboncoin / Rakuten / Autre ne servent qu'à la
saisie manuelle ou à une correction explicite.
**L'ordre suit l'usage** : source → résumé de l'annonce → **contenu du lot** →
état déclaré → évaluer. L'état déclaré coupait auparavant l'annonce de ce qui
est réellement acheté.
**Le bouton porte ce qu'il va évaluer** : « 5 tomes · coût minimum 51,73 € »
juste au-dessus d'« Analyser ce lot ».
**« Contenu du lot » est la liste qui part à l'analyse** *(2026-08-24)* : elle
s'affiche en tête de la section, avec son décompte en tomes. Les propositions
détectées et le formulaire manuel sont deux façons de l'alimenter, présentées
**sous** elle — il n'existe pas deux lots parallèles. Confirmer des propositions
affiche « N éléments ajoutés au lot », amène l'utilisateur à la liste si elle
est hors champ, et marque les lignes concernées « Ajouté au lot » sans
possibilité de les ajouter deux fois. Retirer un élément le rend de nouveau
proposable. Une fois dans le lot, un tome détecté et un tome saisi à la main
sont strictement la même ligne : la provenance a servi à décider, elle ne
structure pas la liste finale.
**Le « + » n'est plus un passage obligé** *(2026-08-24)* : la série en cours de
saisie compte dans le lot telle quelle. Le bouton ne sert qu'à en ajouter une
**autre**, pour un lot multi-séries. Auparavant, remplir les trois champs puis
viser « ANALYSER LE LOT » laissait le bouton grisé sans un mot d'explication —
un cul-de-sac silencieux. Le bouton dit désormais ce qui lui manque.
**L'édition n'est plus une question posée à l'utilisateur** *(2026-08-24)* :
elle ne figure plus dans le formulaire, entre la série et les tomes. L'ordre
s'inverse — on saisit **série** et **tomes**, puis IozyCore cherche l'édition et
affiche ce qu'il a trouvé, sous la ligne :

| État | Affichage |
|---|---|
| Une seule édition connue | « Édition · Black Édition » + **Modifier** — retenue pour de bon, pas seulement affichée |
| Plusieurs candidates | « Édition à confirmer », proposées sans qu'aucune soit choisie d'office |
| Rien au catalogue | « Édition · non déterminée » + **Préciser** — l'analyse reste possible |

**L'édition ne bloque jamais l'évaluation**, et le message de blocage ne la
mentionne jamais. Les éditions du catalogue restent proposées d'un clic, et
« Je ne sais pas » est toujours offert. C'était le seul endroit du produit où l'on obligeait à
inventer — et une étiquette inventée pouvait correspondre **par accident** à
une autre édition, faussant la référence marché sans que rien ne le signale.
Déclarer son ignorance donne une analyse honnête : elle tourne, mais sans la
complétude ni la valeur neuve, et le dit.
**Résultat** : le verdict personnalisé en trois dimensions séparées (ce que le
lot apporte, où se situe son prix, ce qui mérite vigilance), puis le score
global, le coût d'acquisition, la valeur neuve, la décote, l'offre conseillée /
fourchette / prix maximum, et le détail par série (complétude, doublons, base
de prix, avertissements). Une analyse enregistrée dont l'édition et la
composition sont identifiées ajoute son **prix demandé** aux prix relevés de
cette édition (voir 14 et `docs/LISTING_SOURCES.md`), sans notification ni
changement d'écran.
**Le total change de nom selon ce qu'on sait de la livraison** : « Coût
d'acquisition estimé » quand elle est connue, « Coût minimum estimé » quand
c'est un « à partir de », « Sous-total connu » assorti de « livraison non
incluse » quand elle est inconnue. Jamais « coût réel » : aucun de ces montants
n'est facturé.
**Branches** : aucune donnée de prix → « Non calculable » plutôt qu'un chiffre
inventé ; référence marché insuffisante → l'écran dit ce qui manque plutôt
qu'un prix ; prix très au-dessus → conseil de passer son tour ; lot sans série →
400 lisible ; lot multi-séries ou édition non identifiée → l'analyse fonctionne
normalement, seule la création automatique d'un prix relevé est refusée ;
analyse antérieure aux règles actuelles → son verdict est conservé tel quel,
mais son chiffre de référence est présenté comme « estimation utilisée lors de
cette analyse », jamais comme un marché observé.
**Écrans** : `PurchaseAnalysisPage`, `PurchaseAnalysisResultCard`,
`SeriesBreakdownItem`, `VerdictBadge`
**Backend** : `POST /purchase-analysis/analyze`
**Statut** : `COMPLET` — arithmétique re-dérivée indépendamment et vérifiée
juste (Lot 36).

### 35 bis. Pré-remplir l'analyse depuis le lien de l'annonce
*(2026-08-21 — voir `docs/LISTING_SOURCES.md` pour la source, la sécurité et les limites)*

**Point de départ** : le champ « Lien de l'annonce », désormais en tête de
l'écran d'analyse.
**Parcours** :

```
lien collé
→ détection de la source (« Détection : Vinted »)
→ « Récupération de l'annonce… »
→ titre, prix, description et photos pré-remplis
→ l'utilisateur vérifie et corrige
→ il déclare le contenu du lot
→ analyse habituelle
```

**Ce que le lien faisait avant** : rien, sinon être conservé pour retrouver
l'annonce. Il était même rangé derrière « Ajouter l'URL et le titre ». Il est
maintenant lu.

**Ce qui est récupéré chez Vinted** : titre, description et URL canonique
(balises OpenGraph — un contrat publié, donc solide) ; prix et photos (données
embarquées dans la page, donc lues au mieux). Rien sur le vendeur : pseudo,
avatar et localisation n'entrent dans aucun calcul et ne sont pas collectés.

**Trois règles** :
- **rien n'est inventé** — un champ que la source ne donne pas reste vide, jamais
  supposé ni rempli d'une valeur de démonstration ;
- **rien n'est écrasé** — une valeur déjà saisie est conservée, et l'écart avec
  l'annonce est affiché (« Tes saisies ont été conservées pour : le prix ») ;
- **rien ne bloque** — la saisie manuelle est le parcours normal, pas un repli.

**Branches**, toutes menant au formulaire manuel avec le lien conservé :
- lien manifestement invalide → « Lien invalide », dit en local, **sans appel
  serveur** ;
- autre plateforme → « Cette plateforme n'est pas encore récupérée
  automatiquement » ;
- annonce supprimée → « Cette annonce n'est plus accessible » ;
- source indisponible ou page illisible → « Impossible de récupérer
  automatiquement cette annonce pour le moment » ;
- **récupération partielle** → ce qui a été lu est pré-rempli, et l'écran dit
  quoi (« Complété : titre · prix ») ainsi que ce qui reste à compléter. Ce
  n'est pas une erreur.

**Sécurité** : le serveur ne va chercher que ce qu'un provider déclaré reconnaît
— liste blanche d'hôtes exacts, HTTPS seul, refus des adresses internes,
redirections revalidées une par une, délai, taille et nombre de photos
plafonnés. Il n'existe aucun endpoint de récupération d'URL arbitraire.

**Snapshot** : l'analyse enregistrée fige le titre, le prix, les photos et
l'URL au moment de la lecture. Si le vendeur modifie ou retire son annonce, elle
ne bouge pas — et « Voir l'annonce sur Vinted » reste affiché sur l'analyse
passée, même si le lien ne mène plus nulle part. Aucune synchronisation, aucun
suivi de prix.

**Les photos sont désormais lisibles** : voir 35 ter. Jusqu'au 2026-08-23,
elles étaient affichées et conservées mais **analysées par rien** — seul leur
nombre entrait dans les points de vigilance.

### 35 ter. Détecter le contenu du lot
*(2026-08-23 — voir `docs/LISTING_RECOGNITION.md` pour l'architecture, la sécurité et les limites)*

**Point de départ** : le bloc « Éléments détectés », sous les informations de
l'annonce.

```
annonce lue (titre, description, photos)
→ le TEXTE est analysé aussitôt, localement et gratuitement
→ « Éléments détectés » se remplit déjà
→ [Analyser les photos]   (geste explicite, seulement s'il y a des photos)
→ la MÊME liste s'enrichit : éditions précisées, tomes vus, éléments en plus
→ l'utilisateur coche, corrige un tome, choisit une édition, retire, complète
→ « Confirmer N éléments »
→ les éléments rejoignent le lot de l'analyse habituelle
→ ANALYSER LE LOT (verdict, CollectionFit, doublons, manquants — inchangés)
```

**Le gratuit d'abord.** « Platinum End intégrale tomes 1 à 14 » est compris
sans le moindre appel externe : des règles écrites suffisent. Payer un modèle
pour retrouver ce que le vendeur a écrit noir sur blanc serait absurde.

**Les photos, seulement sur clic.** L'appel est lent, il a un coût, et il
envoie les images à un service externe : trois raisons de ne pas le faire dans
le dos de l'utilisateur. Charger une annonce ne déclenche **jamais** d'appel
payant.

**Une seule liste.** Jamais « résultats du texte » d'un côté et « résultats des
photos » de l'autre : les deux sources alimentent les mêmes propositions, et
une ligne indique d'où elle vient (« annonce », « photos », « annonce +
photos »). Le libellé parle de la donnée, jamais du fournisseur d'IA.

**Les photos enrichissent, elles ne remplacent pas.** Si le titre annonce 14
tomes et que les photos n'en montrent que 12, les deux derniers restent
proposés : une photo qui ne montre pas un livre ne prouve pas son absence.
Inversement, une photo qui lit « Perfect Edition » complète un tome dont le
texte ne disait rien de l'édition.

**Vos corrections ne sont jamais écrasées.** Corriger un tome, choisir une
édition ou retirer une ligne survit à une nouvelle analyse — que celle-ci vienne
d'une modification du titre ou d'un clic sur « Analyser les photos ».

**Ce que « Confirmer » veut dire** : « voilà ce que contient l'annonce ». Pas
« j'ai acheté ces mangas ». **Aucun exemplaire n'est ajouté à la collection**,
et la phrase est écrite sous le bouton. Aucune fiche catalogue, aucune édition,
aucun tome n'est créé non plus : une reconnaissance ne devient jamais une
donnée de catalogue toute seule.

**Ce que l'écran distingue**, parce que confondre ces états serait mentir :

| Affichage | Sens |
|---|---|
| « Confiance élevée » + série connue | Lu nettement, retrouvé au catalogue — seul cas pré-coché |
| « Confiance moyenne » / « Piste incertaine » | Proposition à regarder, jamais pré-cochée |
| « Édition à confirmer » | La série est connue, l'édition n'a pas été lue. Les éditions du catalogue sont proposées, **aucune n'est choisie d'office** |
| « Reconnu, mais pas encore dans votre catalogue » | Rien n'a été créé ; le parcours d'ajout habituel reste à disposition |
| « N éléments visibles mais non identifiés » | À ajouter à la main — sans quoi le lot paraîtrait plus petit qu'il n'est |
| « Lu sur la photo : « … » » | L'écart entre la lecture et le titre du catalogue reste visible |
| « Vu sur 3 photos (1, 2, 3) » | Le même tome vu plusieurs fois compte **une** fois, mais on voit d'où il vient |

**L'utilisateur garde la main** : décocher, corriger le numéro de tome, choisir
une autre édition, retirer une ligne, ajouter un élément que la reconnaissance
a manqué. Une ligne cochée mais incomplète dit ce qui lui manque
(« Choisissez l'édition pour pouvoir le confirmer ») plutôt que de disparaître
silencieusement du compteur.

**Branches**, toutes menant au formulaire manuel intact — et toutes laissant
**les propositions du texte en place** :
- **aucun moteur configuré** → « L'analyse des photos n'est pas configurée sur
  cette instance. » ;
- **moteur indisponible** → « L'analyse des photos n'a pas pu aboutir. Vous
  pouvez réessayer. » ;
- **rien de lisible sur les photos** → « Les photos n'ont rien ajouté de
  lisible. » — ce n'est pas une panne, et cela ne se réessaie pas ;
- **aucune photo exploitable** → même issue ;
- **annonce vague** (« beau lot de mangas divers ») → aucune proposition plutôt
  qu'une série inventée ; les photos ou la saisie manuelle prennent le relais ;
- **annonce sans photo** → le texte suffit, le bouton n'apparaît même pas.

**Une panne ne bloque jamais l'analyse.** C'est la règle du projet : l'IA
améliore IozyCore, IozyCore ne dépend pas de l'IA — et depuis la V2, une
annonce bien rédigée n'en a même pas besoin.

**Sécurité** : le serveur ne télécharge que des photos servies par un hôte
qu'un provider déclare explicitement (liste distincte de celle des pages),
HTTPS seul, refus des adresses internes, aucune redirection suivie, type MIME
image vérifié, 8 photos, 3 Mo par photo, 12 Mo cumulés. Il n'existe aucun
endpoint de récupération d'image arbitraire. Aucun cookie Vinted, aucune API
privée.

**Confidentialité** : le moteur retenu pour la V1 est externe — **les images
sont envoyées au fournisseur**. Rien n'est archivé côté IozyCore, et aucun
octet d'image n'entre dans les journaux.

**Limite connue** : la V1 n'est validée que sur le **manga**. L'architecture
accepte d'autres univers, mais le moteur décline poliment ce qui n'a pas été
vérifié plutôt que de répondre au hasard.

**Écrans** : `ListingDetectionPanel`, dans `PurchaseAnalysisPage`
**Backend** : `POST /api/recognition/analyze`
**Statut** : `COMPLET (Manga)`

### 35 ter. Comprendre si l'annonce est intéressante POUR MOI
*(2026-08-22 — voir `docs/LISTING_SOURCES.md` §8)*

Le résultat d'une analyse répond désormais à **trois questions distinctes**,
présentées dans l'ordre où elles décident, sans jamais être fondues :

1. **Intérêt pour ta collection** — éléments détectés, déjà possédés, manquants,
   dans les envies. Et surtout le chiffre différenciant : **prix par élément
   réellement utile**. Un lot de 6 tomes à 30 € affiche 5 €/tome ; si un tome
   est déjà possédé, il coûte **6 €/tome utile**. Quand tout est déjà possédé,
   ce prix n'est pas affiché — « 0 € le tome utile » ferait passer un lot
   inutile pour une aubaine.
2. **Prix** — catégorie nommée (très bon prix → trop cher), avec la référence,
   l'écart en pourcentage et sa confiance. Référence trop faible → « référence
   insuffisante » et **aucune offre précise recommandée**, plutôt qu'un nombre
   rassurant tiré de rien.
3. **Points à vérifier** — photos absentes ou trop peu nombreuses, description
   trop courte, mention de paiement hors plateforme, prix très bas. Quatre
   paliers nommés, **jamais une note sur 100**.

**Deux règles visibles à l'écran** : beaucoup de photos ne donne aucun bonus de
confiance, et un prix très bas apparaît en vigilance **tout en restant un très
bon prix** — les deux lectures coexistent, l'écran le dit.

**Ce que l'analyse ne prétend pas** : la référence vient des **prix relevés dans
IozyCore**, pas de ventes conclues ni d'une recherche de comparables externes.
Pour un lot, c'est la somme des références par série — approximation dont la
confiance est plafonnée, et nulle dès qu'une série manque.

**Fonctionne sans Vinted** : une annonce entièrement saisie à la main produit
exactement la même évaluation.

**Écrans** : `ListingAssessmentCard`, `PurchaseAnalysisResultCard`
**Backend** : `CollectionFit`, `PricePosition`, `DealAssessmentPolicy`,
`ListingTrustAssessment`, `ListingAssessment`, `ListingTextParser`
**Statut** : `COMPLET` — vérifié en direct (doublon détecté → 5 €/élément
contre 6 €/élément utile ; mention PayPal/WhatsApp relevée).

**Écrans** : `ListingUrlField`, `ListingPhotos`, `PurchaseAnalysisPage`
**Backend** : `POST /listing-metadata/resolve`, `ListingSourceResolver`,
`VintedListingProvider`, `ListingUrlGuard`
**Statut** : `COMPLET` pour Vinted — vérifié en direct sur une annonce publique
réelle (titre, prix, description et photos récupérés, analyse menée jusqu'au
verdict, snapshot relu en base).

### 36. Renseigner une édition inconnue pendant l'analyse
**Résultat** : quand l'édition n'est pas connue, un formulaire s'ouvre en ligne
pour la créer sans quitter l'analyse.
**Écrans** : `EditionReferenceLookup`
**Statut** : `COMPLET`

### 37. Pré-remplir une fiche d'édition avec l'IA
**Étapes** : « Pré-remplir avec l'IA ».
**Résultat** : les champs sont **proposés**, jamais enregistrés : l'utilisateur
relit puis valide. Confiance et justification affichées.
**Branches** : aucune clé Gemini configurée ou rien à proposer → 204, le bouton
ne produit rien d'affirmatif.
**Statut** : `COMPLET`

### 38. Relever un prix comme observation de marché
**Point de départ** : résultat d'analyse ▸ détail d'une série
**Préconditions** : l'édition est reconnue **et** les tomes du lot sont
contigus (sinon le prix/tome serait faux — le bouton n'apparaît pas).
**Résultat** : le prix relevé alimente les analyses suivantes de cette édition
(bascule de « estimation théorique » vers « prix observé »).

**Relire et retirer** (depuis le 2026-08-21) : les relevés d'une édition
s'affichent sous elle dans **Éditions de référence**, avec prix, portée,
plateforme, état et date — jusque-là ils étaient invisibles une fois
enregistrés. Chacun peut être supprimé, avec **Annuler** (le relevé est
réenregistré à l'identique).

**Aucune modification n'est offerte, volontairement** : un relevé est un fait
constaté à une date, pas un champ qu'on ajuste. Le corriger après coup
réécrirait une observation passée, et donc les analyses qui s'appuient dessus ;
on retire le faux et on enregistre le juste. Les analyses **déjà enregistrées**
ne bougent pas — chacune fige ses chiffres au moment du calcul ; ce sont les
suivantes qui cesseront de compter le relevé retiré.

**Branches** : retirer le dernier relevé d'une édition la rend à nouveau
supprimable (voir le garde-fou de `deleteEdition`). Suppression idempotente.
**Écrans** : `SeriesBreakdownItem` (enregistrer), `EditionObservations` (relire, retirer)
**Backend** : `GET`/`DELETE /purchase-analysis/market-observations`
**Statut** : `COMPLET`

### 39. Préparer une offre à envoyer
**Étapes** : « Faire une offre » → un texte prêt à coller, bouton Copier.
**Branches** : désactivé si aucun montant n'est calculable ; presse-papier
refusé → le texte reste sélectionnable. **Aucune intégration de messagerie** —
c'est écrit à l'écran.
**Statut** : `COMPLET`

### 40. Ajouter les séries d'un lot aux envies
**Étapes** : le geste d'envie, sous le résultat de l'analyse.
**Résultat** : toutes les séries connues du lot partent dans les envies, un seul
message dit combien et propose « Annuler ».
**Branches** : désactivé si aucune série du lot n'est déjà une œuvre connue.
**Statut** : `COMPLET`

### 40 bis. « Je l'ai acheté »
**Point de départ** : le résultat d'une analyse, ou l'historique
**Résultat** : les tomes du lot qu'on n'a pas entrent dans la collection, le coût
total partagé entre eux ; les doublons sont laissés de côté. « Annuler » reprend tout.
**Écrans** : `PurchaseAnalysisResultCard`, `useBuyListing`
**Backend** : `POST /purchase-analysis/history/{id}/buy`
**Statut** : `COMPLET`

### 41. Consulter et rouvrir une analyse passée
**Étapes** : Historique → une ligne → le résultat complet, tel qu'il a été calculé. On
peut relancer l'analyse : le formulaire se rouvre avec ce qui avait été saisi.
**Supprimer une analyse** (depuis le 2026-08-21) : depuis l'historique, avec
une **confirmation légère** — et non un « Annuler » après coup, qui ne
restaurerait rien : relancer l'analyse donnerait un autre résultat, les prix
relevés et éditions ayant pu changer entre-temps. La suppression **ne touche ni
aux prix relevés ni aux éditions** renseignés au fil de cette analyse : ce sont
des données de référence, qui servent toutes les analyses suivantes.

**Aucune modification n'est offerte, volontairement** : une analyse est le
résultat figé d'un calcul ; en corriger un chiffre produirait un verdict qui n'a
jamais été calculé.

**Branches** : suppression idempotente.
**Écrans** : `AnalysisHistoryPage`, `AnalysisHistoryDetailPage`
**Backend** : `DELETE /purchase-analysis/history/{id}`
**Statut** : `COMPLET`

---

## 7. Parcours — Sorties, suivre, sans réseau

### 44. Consulter les sorties
**Point de départ** : Mes manques ▸ « Calendrier » (`/to-buy?vue=frise`).
**Résultat** : une frise autour d'aujourd'hui : ce qui est sorti, « Aujourd'hui »,
ce qui sort dans l'année. Toucher une sortie la choisit et ouvre son volet : où elle
en est, sa date, d'où vient la date, « Je l'ai précommandé » (avec « Annuler ») et
« Ouvrir la fiche ». L'agenda s'abonne à un flux `.ics`.
**Branches** : une visite lit sans bouton ; une année sans rien le dit.
**Données** : jamais approximatives (Google Books, IGDB, date saisie sur la fiche).
**Écrans** : `ReleasesPage`, `VoletSortie`, `AbonnementAgenda`, `ReleaseRefreshLine`
**Backend** : `GET /insights/releases?from=…&to=…`, `GET /public/calendar/{token}.ics`
**Statut** : `COMPLET`

### 45. Suivre une œuvre
**Point de départ** : l'étagère du volet de la fiche. L'œuvre seule ne se suit
plus depuis la fiche (lot 502) ; sur un manga, suivre une édition (badge SUIVIE) suit
aussi la série.
**Résultat** : la pastille **Suivie** sous le titre, l'œuvre dans Collection
sous le filtre **Suivies**, et ses sorties au calendrier (voir 44). Un seul
état à la fois : suivre retire l'envie de l'œuvre ; « Ajouter à mes envies »
sur l'œuvre entière, ou l'acquérir d'une pièce, retire le suivi. Un tome ne
change rien à l'état de sa série - acheter le tome 12 d'une série suivie,
c'est ce que suivre veut dire.
**Branches** : « Ne plus suivre » depuis le volet de la fiche, avec « Annuler »
dans le message ; une visite ne voit pas le bouton.
**Écrans** : `EntityDetailPage`, `CartesEditions`, `BarreVues`, `ReleasesPage`
**Backend** : `PUT/DELETE/GET /followed-works`, `WorkFollowing` (la règle
« un état à la fois »), table `followed_work` (V35)
**Statut** : `COMPLET`

### 45 bis. Importer depuis une photo de l'étagère
**Point de départ** : Catalogue ▸ « Importer depuis une photo » (`/import-photo`,
réservé aux comptes).
**Préconditions** : une clé Gemini configurée sur l'instance pour lire les
tranches ; sans elle, seuls les codes-barres visibles sont lus, en local, et
l'écran le dit.
**Étapes** : Choisir des photos (jusqu'à 8, une rangée par photo ; une photo de
téléphone trop lourde est réduite avant l'envoi) → lecture → **validation un
par un**, dès qu'il y a quelque chose à valider : pour chaque livre, de gauche
à droite, la photo avec son seul cadre pour le situer, le cadre en gros plan,
ce qui en a été lu (confiance, indice, édition lue) et le numéro dans un champ ;
« C'est bien ça » confirme, « Écarter » décoche, « Passer » avance, un numéro
non lu se saisit avant de confirmer ; rien n'est écrit, chaque geste coche ou
décoche la pastille → **récapitulatif** par série : tomes en pastilles,
possédés cochés et inertes, « tout cocher / tout décocher », l'indice au
survol, édition une fois par série, fiche proposée pour une série nouvelle
(gardée ou écartée ; un simple premier résultat de recherche est une « fiche
possible », à prendre d'un clic), « Valider un par un » pour repasser →
« Vérifier l'ajout de N tomes » → **relecture** : ce qui sera ajouté, série par
série (numéros repliés « 11, 48, 51 à 74 », édition, fiche ou création avec le
seul titre), rien d'écrit à ce stade → « Ajouter N tomes à ma collection », ou
« Revenir à la vérification ».
**Résultat** : les tomes ajoutés (série retrouvée ou créée, tome retrouvé ou
créé, possession), le rapport ligne par ligne avec un lien vers chaque fiche.
Un tome encore possédé n'est jamais réécrit, même en relançant la même photo.
**Branches** : rien de lu → « essaie une photo plus proche » ; moteur non
configuré ou indisponible → message dédié ; livres visibles non identifiés →
comptés, à ajouter depuis le Catalogue.
**Écrans** : `ImportPhotoPage`
**Backend** : `POST /shelf-import/analyze-photos`, `POST /shelf-import/apply`,
`ShelfImportService` (réutilise `ListingRecognitionService` et l'ajout rapide)
**Statut** : `COMPLET` (vérifié en direct avec le vrai moteur sur une étagère
synthétique ; la caméra du téléphone n'est pas exerçable ici).

### 45 ter. Vérifier sans réseau avant un achat
**Point de départ** : l'app installée, sans réseau (pas de signal en boutique,
mode avion) ou avec le serveur injoignable (NAS endormi). Rien à faire : l'écran
s'ouvre seul, à l'ouverture comme quand le réseau tombe app ouverte (lot 240).
**Préconditions** : être entré au moins une fois avec son compte sur cet
appareil (la copie se fait à chaque ouverture).
**Étapes** : taper un titre (sans accents ni ordre des mots imposés).
**Résultat** : « Ta collection, sans réseau », la date de la copie, et pour
chaque œuvre trouvée « Tu as : 1 à 5, 7, 8 · il te manque : 6 », « Tu l'as » ou
« Dans tes envies ». Rien de trouvé : « Pas dans ta collection ni tes envies,
d'après cette copie. »
**Branches** : « Réessayer » rejoint le serveur ; le réseau revenu rend l'app.
Pas de copie (jamais connecté, ou déconnecté depuis) → le simple message
d'erreur avec « Réessayer ».
**Écrans** : `OfflinePocket` (dans la porte, `App.tsx`)
**Backend** : `GET /works/pocket` (lu en ligne, gardé dans `localStorage`)
**Statut** : `COMPLET` (vérifié avec le build de production, réseau coupé)

## 8. Parcours — Tier Lists

À l'écran, le mot est **classement** (`LEXIQUE.md`).

### 45. Ouvrir l'écran Tier Lists
**Point de départ** : Collection ▸ Classement (`/collection?vue=classement`)
**Résultat** : les œuvres d'une catégorie rangées par note, la meilleure d'abord et
en plus grand, puis celles à noter, puis « Mes classements ».
**Écrans** : `ClassementCollection`, `AfficheClassement`
**Statut** : `COMPLET`

### 46. Créer une Tier List personnalisée
**Étapes** : « Mes classements » ▸ « + » → nom, catégorie (ou « Toutes catégories »),
rangs actifs → « Créer le classement ».
**Écrans** : `CreateTierListModal`
**Statut** : `COMPLET`

### 47. Classer une œuvre dans une Tier List personnalisée
**Étapes** : choisir une jaquette → la barre des rangs en bas d'écran → S à F, ou la
touche du clavier. Au bureau, une jaquette se glisse aussi vers un rang.
**Écrans** : `TierBoard`, `BarreRangs`
**Statut** : `COMPLET`

### 48. Classer rapidement une file d'œuvres
**Étapes** : « Noter à la suite » (Collection) enchaîne les œuvres à noter, touches 1 à
9 puis 0 pour 10 ; « Classer rapidement » fait de même dans une liste.
**Écrans** : `useQuickRank`, `BarreChoix`
**Statut** : `COMPLET`

### 49. Gérer une Tier List personnalisée
**Étapes** : ajouter des œuvres possédées ; menu « … » ▸ « Renommer » ou « Supprimer
ce classement » (avec confirmation) ; retirer une œuvre depuis la barre des rangs.
**Écrans** : `CustomTierBoardPage`, `BarreRangs`
**Statut** : `COMPLET`

### 50. Partager ses Tier Lists
Pas de partage à part : les listes nommées sont une partie du profil public (voir
53). Le classement par notes n'y est que si le compte l'a choisi dans ses réglages.

---

## 9. Parcours — Envies

### 51. Consulter et gérer ses envies
**Point de départ** : Collection ▸ « Envies », ou Mes manques
**Étapes** : ouvrir la fiche d'une envie ; la retirer ; « Je l'ai ».
**Écrans** : `ShelfPage`, `BarreVues`, `ListeManques`
**Backend** : `GET /wishlist`, `DELETE /wishlist/{id}`
**Statut** : `COMPLET`

### 52. Ajouter une œuvre à ses envies
**Points de départ** : la fiche, un résultat du Catalogue (même inconnu de
l'installation), le menu du scan, le résultat d'une analyse.
**Résultat** : le bouton passe à l'état « dans tes envies » et le message propose
« Annuler ».
**Vouloir n'est pas posséder** : une œuvre venue d'une source reçoit sa fiche au
catalogue, sans exemplaire. Elle n'apparaît que dans les envies.
**Déduplication** : la même œuvre, trouvée par la recherche, le scan ou un achat,
retombe sur la même fiche (`CatalogEntityResolver`) ; deux ajouts font une envie.
**Branches** : ni identifiant, ni catégorie et titre → 400 lisible.
**Écrans** : `WishlistToggle`, `useWishlist` (source unique), `Toast`
**Backend** : `POST /wishlist`, `DELETE /wishlist/{id}`
**Statut** : `COMPLET`

### 53. Partager son espace — collection, envies, ou les deux
**Point de départ** : Réglages ▸ « Mon profil » : Public ou Privé, « Copier l'adresse ».
**Résultat** : `/u/<pseudo>` montre la photo, les favoris, la collection, les envies
et les classements nommés, sans compte. Les notes aussi, si le compte l'a choisi dans
Réglages ▸ « Classement par notes ». Jamais de prix, d'avis, de tag ni d'analyse.
**Branches** : pseudo inconnu ou page fermée → le même 404.
**Écrans** : `SharedSpacePage`, `Reglages`
**Backend** : `GET /public/profiles/{pseudo}`, `/share/profile`
**Statut** : `COMPLET`

### 53 bis. Les amis
**Demander** : la page d'un membre ▸ le bouton d'ami, ou son pseudo cherché au
Catalogue. L'autre accepte ; chacun peut défaire le lien.
**Voir** : l'Accueil (« Tes amis ») et `/friends` montrent ce qu'un ami ajoute,
note ou termine, s'il l'a ouvert dans Réglages ▸ « Ajouts et notes ». Un commentaire
s'ouvre un par un, en notant, et se lit sur la fiche.
**Écrans** : `BoutonAmi`, `MembresTrouves`, `FilAmis`, `FriendsPage`
**Backend** : `/friends`, `/home/activity`
**Statut** : `COMPLET`

---

## 10. Parcours — Profil (et ses réglages), Administration

### 54. Consulter son profil
**Point de départ** : l'avatar (`/profile`)
**Résultat** : la photo et le pseudo au centre ; les chiffres servent de menu et
ouvrent leur partie sur place : collection par catégorie, classements, envies,
favoris (dix au plus, choisis ici ou par l'étoile d'une fiche), amis.
**Écrans** : `ProfilePage`, `ProfileOverview`, `ProfileMenu`, `ChoixFavoris`
**Statut** : `COMPLET`

### 56. Générer le bilan annuel
**Point de départ** : les chiffres de Collection.
**Résultat** : `/year/:year` : les objets arrivés, les nouveaux titres, la note
moyenne, les trois préférés, le mur des jaquettes. « Enregistrer l'image » en fait un
fichier, dans le navigateur ; rien n'est publié.
**Écrans** : `YearPage`
**Backend** : `GET /insights/yearly-recap`
**Statut** : `COMPLET`

### 57. Changer l'apparence et l'ordre des titres
**Étapes** : l'icône soleil / lune de l'en-tête ; Réglages ▸ « Apparence » (thème),
« Couleur » (suit la jaquette, ou vert-bleu) et « Titres des mangas » (l'ordre des
langues).
**Résultat** : appliqué tout de suite et gardé sur le compte ; si le compte ne
répond pas, le réglage reste sur l'appareil et l'écran le dit.
**Écrans** : `BoutonTheme`, `Reglages`, `ChoixTitres`
**Backend** : `PATCH /auth/preferences`
**Statut** : `COMPLET`

### 58. Gérer les types de collection
**Préconditions** : un administrateur.
**Point de départ** : Administration ▸ Catégories, ou le bouton de Collection
**Étapes** : créer, modifier, supprimer une catégorie ; couper ou remettre une de
ses sources.
**Branches** : suppression refusée en 409 tant qu'une œuvre l'utilise ; une
catégorie créée à la main n'a aucune source externe.
**Écrans** : `EntityTypesPage`, `EntityTypeFormPage`
**Statut** : `COMPLET`

### 59. Consulter et nettoyer les éditions de référence
**Point de départ** : Administration ▸ Éditions de référence
**Étapes** : parcourir par série, ouvrir la série, relever un prix, retirer un relevé,
supprimer une édition.
**Branches** : suppression refusée en 409 lisible si des tomes ou des prix
relevés s'y réfèrent encore. Renseigner une édition se fait depuis la
fiche.
**Écrans** : `EditionsPage`
**Statut** : `COMPLET`

### 60. Exporter sa collection
**Point de départ** : Réglages ▸ « Mes données »
**Étapes** : télécharger en JSON ou en CSV (.zip) ; restaurer un export JSON
(`/profile/import`).
**Hors périmètre, volontairement** : les caches, les sources coupées, les marques
« À vérifier ».
**Écrans** : `Reglages`, `ImportPage`
**Statut** : `COMPLET`

---

## 11. Parcours — Pages publiques (visiteur sans compte)

### 61. Consulter une collection partagée
Voir 53 : `/u/<pseudo>`. Un ancien lien `/public/share/…` dit qu'il n'existe plus.
**Statut** : `COMPLET`

---

## 18 bis. Parcours — Entrer et sortir (ajoutés le 2026-08-29, Lot 94)

L'app demande une session. Sans elle, l'écran de connexion remplace tout, sans
changer l'adresse. Une visite sans compte ne lit que le catalogue commun.

---

### 63. Créer le premier compte
**Point de départ** : ouvrir l'app sur une instance où personne n'a de compte
**Résultat** : l'écran annonce que *« le premier créé reprend la collection
déjà enregistrée »*, et c'est exactement ce qui se passe : le compte adopte
l'identifiant du propriétaire par défaut, donc la collection existante est la
sienne — vérifié, 6 titres et 12 tomes retrouvés après création. Créer connecte
du même geste : redemander ce qu'on vient de taper deux fois n'apprendrait rien.
**Le pseudo** (depuis le 2026-08-29) : obligatoire, unique sur l'instance,
3 à 24 caractères sans espace ni arobase. La règle est écrite **sous le champ**,
pas rendue en refus après coup. C'est le seul nom sous lequel on apparaît :
l'adresse e-mail sert à se connecter, jamais à se montrer. Il se **fixe à
l'inscription** et ne change plus : décision produit du 2026-08-29, pas un
écran qui manque. Un pseudo qu'on peut reprendre est un pseudo qui désigne
quelqu'un d'autre demain — dans un espace partagé, dans une capture, dans la
mémoire de celui qui l'a lu.
**Branches** : mot de passe sous 10 caractères → refus avec la raison ; adresse
mal formée → refus ; pseudo mal formé → refus avec la règle ; **pseudo déjà
pris → refus explicite**, contrairement à un échec de connexion : un pseudo est
public par destination, le taire n'empêcherait que la personne concernée d'en
choisir un autre. Une instance qui a déjà un compte demande un **code
d'invitation**, et n'offre même pas l'écran si aucun code n'est configuré.
**Écrans** : `AuthPage`, `App.PorteFermee`
**Backend** : `GET /api/auth/etat`, `POST /api/auth/register`
**Statut** : `COMPLET`

### 64. Se connecter
**Point de départ** : ouvrir l'app sans session
**Résultat** : la collection, à l'endroit où on l'avait laissée.
**Branches** : adresse inconnue et mot de passe faux rendent **le même**
message — distinguer offrirait un test d'existence de compte. Session perdue en
cours de route (serveur redémarré, expiration) : le premier appel qui reçoit un
401 ramène la porte, sans qu'aucun écran n'ait à s'en occuper.
**Écrans** : `AuthPage`, `lib/useAuth`
**Backend** : `POST /api/auth/login`, `GET /api/auth/me`
**Statut** : `COMPLET`

### 64 a. Changer son mot de passe, ou le retrouver
*(2026-12-16, lot 378)*

**Changer** : Réglages ▸ **Mot de passe** ▸ « Changer », l'actuel puis le nouveau.
Les autres appareils du compte sont déconnectés, celui-ci reste ouvert.
**Oublié** : un administrateur ouvre **Comptes** ▸ « Mot de passe oublié » et
transmet le lien lui-même. Il sert une fois, pendant une heure, et connecte.
**Branches** : mot de passe actuel faux → refus, la saisie reste ; lien déjà
utilisé, remplacé ou trop vieux → « Ce lien n'est plus valable ».
**Écrans** : `ChangePassword`, `ResetLink`, `ResetPasswordPage`
**Backend** : `PUT /api/auth/password`, `POST /api/admin/comptes/{id}/reset-link`,
`POST /api/auth/reset-password`
**Statut** : `COMPLET`

### 64 bis. Savoir au nom de qui on travaille
**Point de départ** : n'importe quel écran de l'app
**Résultat** : l'avatar en haut à droite porte les **initiales du pseudo**
(« jean-dupont » → JD, « kenshin » → KE) et s'annonce « Mon profil — kenshin »
à un lecteur d'écran, ou sa photo.
**Branches** : tant que le compte n'est pas arrivé (une requête, donc un
instant), l'avatar affiche « IO » — deux lettres stables plutôt qu'un trou qui
se remplit.
**Écrans** : `GlobalShortcuts` (les deux en-têtes), `lib/initiales`
**Backend** : `GET /api/auth/me`
**Statut** : `COMPLET`

### 64 ter. Administrer les comptes de l'instance
*(2026-08-29 — réservé aux administrateurs)*

**Point de départ** : bouton **Administration** de l'en-tête ▸ **Comptes**
(l'entrée n'apparaît que pour un administrateur ; le lien masqué ne protège
rien, c'est le serveur qui répond 403)
**Résultat** : la liste des comptes, du plus ancien au plus récent — pseudo,
adresse, date d'inscription, et **ce que chaque compte pèse** (« 412
possessions · 7 envies · 2 classements », ou « Aucune donnée »). Rien du
**contenu** d'une collection n'apparaît : l'isolation par propriétaire est
entière, et l'administration porte sur l'instance, pas sur les données.

**Supprimer un compte** — confirmation en deux temps, même patron que la
suppression d'une fiche. La phrase nomme ce qui part et ce qui reste : les
œuvres du **catalogue** sont partagées et ne bougent pas. Définitif : ni
corbeille, ni annulation.

**Branches** : son propre compte → aucun bouton, et 409 si la requête est
forgée — c'est ce qui garantit qu'il reste toujours un administrateur ; compte
inconnu → 404 ; compte ordinaire sur ces routes → **403**.

**Qui est administrateur** : le premier compte de l'instance. Il en nomme ou en
retire d'autres depuis cette page, jamais lui-même : il en reste toujours un.
**Écrans** : `ComptesPage`, `AdministrationPage`
**Backend** : `GET`/`DELETE /api/admin/comptes`
**Statut** : `COMPLET`

### 65. Se déconnecter
**Point de départ** : l'en-tête
**Résultat** : la session est invalidée côté serveur, le cache client et la copie
hors ligne vidés, la porte revient.
**Écrans** : `BoutonSortie`, `GlobalShortcuts`
**Backend** : `POST /api/auth/logout`
**Statut** : `COMPLET`

---

## 12. Différences de parcours desktop / mobile

Le point de bascule est **1 024 px** (`AppShell.NAV_BREAKPOINT_PX`). Les deux
navigations ne coexistent jamais.

| Parcours | Bureau | Téléphone |
|---|---|---|
| Navigation | Barre flottante en haut | Capsule en bas, la recherche au centre |
| Palette | Par-dessus l'écran | Plein écran, le champ sous le pouce |
| Volet d'une sortie | À la place d'une colonne | Feuille |
| Menu du scan | Boîte centrée | Feuille |
| Classer | Clic, clavier ou glisser | Clic |

---

## 13. États d'erreur réellement traités

| Situation | Traitement |
|---|---|
| API injoignable / requête en échec | `ErrorBanner` avec le message du serveur, sur chaque écran qui charge |
| Œuvre introuvable (404) | Message traduit dédié — le message serveur d'un 404 ne nomme qu'un identifiant |
| Refus métier (409) | Message du serveur affiché tel quel : « 3 tome(s) y sont encore rattachés » |
| Corps de requête invalide | 400 lisible ; un identifiant absent ne produit plus de 500 |
| Conflit de données (unicité, clé étrangère) | 409 générique — **aucune trace SQL ne peut atteindre l'écran** |
| Recherche externe en échec | « La recherche de métadonnées a échoué » |
| Recherche sans résultat | « Aucun résultat pour ce titre » |
| Scan non reconnu **ou** fournisseur muet | « Rien trouvé pour X » + « Chercher par titre » — les deux cas sont volontairement indistincts, le fournisseur pouvant simplement n'avoir pas répondu |
| Jaquette absente | Celle de l'œuvre, sinon le dégradé de son titre ; jamais d'image cassée |
| Quota Google Books dépassé | Message chiffré : « N/M séries traitées, réessaie plus tard » |
| Presse-papier refusé | Silencieux — le texte reste sélectionnable |
| Formulaire incomplet | Bouton désactivé (jamais un envoi voué à échouer) |
| Type sans fournisseur externe | Annoncé **avant** la saisie, pas après un échec |
| Caméra non supportée | Message + repli sur la saisie manuelle du même écran |

**Une partie en défaut** ne vide pas la page : elle cède sa place à « Recharger », le
menu reste (`ErrorBoundary`).

---

## 14. Annulation et retour arrière

| Action | Comment elle se défait |
|---|---|
| Ajouter un tome, « Je l'ai », « Je l'ai précommandé », « Je l'ai acheté » | « Annuler » dans le message, envies comprises |
| Retirer un exemplaire, une extension, une œuvre entière | « Annuler », qui rend la date, l'état, la note et la console |
| Ajouter ou retirer une envie, un suivi | « Annuler » |
| Écarter un tome, mettre une série en pause | « Je reprends » |
| Noter depuis Collection | « Annuler », qui rend la note d'avant |
| Classer dans une liste | « Retirer le classement » |
| Expérience, relation | Modifiable ; la suppression propose « Annuler » |
| Prix relevé | Suppression avec « Annuler », pas de modification : un fait constaté |
| Analyse d'achat | Suppression avec confirmation, pas de modification : un résultat figé |
| Tag (administrateur) | Se renomme, se détache, se supprime |
| Cocher en nombre (« Je les ai ») | Pas d'annulation groupée : chaque objet se retire depuis sa fiche |
| Fusionner deux œuvres, supprimer un compte | **Définitif**, après confirmation |

Pas de corbeille ni de journal (N-10). Un tome mal numéroté se retire et se rajoute.

---

## 17. Capacités backend sans aucun parcours utilisateur

| Endpoint | Ce qu'il permettrait |
|---|---|
| `GET /entities?entityTypeId=` | Lister les œuvres d'une catégorie (remplacé par `/entities/search`) |
| `GET /entity-types/{id}` | Lire une catégorie (la liste entière est déjà chargée) |
| `DELETE /entities/{id}/variants/{vid}` | Retirer un tome du catalogue commun ; gardée pour le premier écran qui corrige un tome créé par erreur |

---

## 18. Carte globale des parcours

```text
IozyCore
├── Accueil  (/)                     → 00 Dire ce qu'on a · 00 bis Découvrir · 53 bis Amis (/friends)
├── Collection  (/collection)        → 01 à 05 · 51 Envies · 45 à 49 Classement
│   └── Fiche (/entity/:id)          → 08 à 26 · 45 Suivre
├── Mes manques  (/to-buy)           → 13 « Je l'ai » · 51 Envies
│   ├── Frise (?vue=frise)           → 44 Sorties, agenda
│   └── Analyse (/to-buy/analyse, /purchase-analysis) → 35 à 41
├── Chercher (palette, puis /add)    → 27 à 31 · 06 Import BGG
│   ├── Scan (/scan)                 → 32 à 34
│   └── Photo (/import-photo)        → 45 bis
├── Profil  (/profile)               → 54
├── Réglages  (/settings)            → 53 · 57 · 60 · 64 a
├── Administration                   → 58 Catégories · 59 Éditions · tags · corriger · doublons · 64 ter Comptes
├── Sans réseau (porte de l'app)     → 45 ter
└── Hors coquille                    → 53 Page publique (/u/:pseudo) · 63, 64 Porte
```

---

## 21. Les dix parcours structurants

Ceux qui portent l'usage réel, pas les plus complexes techniquement.

1. **Consulter sa collection** et voir où en est chaque série.
2. **Ouvrir une œuvre et lire sa progression**.
3. **Ajouter un tome manquant** d'un geste.
4. **Ajouter une œuvre entière** depuis la recherche.
5. **Scanner un tome** et décider quoi en faire.
6. **Analyser une annonce d'occasion** avant d'acheter.
7. **Voir ses manques** et ce qu'ils coûteraient.
8. **Renseigner l'édition de référence** : elle rend tous les « X/Y » possibles.
9. **Classer ses œuvres**.
10. **Montrer sa collection** par sa page publique.

---

## 22. Incohérences entre parcours

Aucune ouverte. Les règles qui en sont sorties, citées par le code :

- **UX-2** : tous les gestes d'envie passent par `useWishlist`, et une œuvre peut être
  voulue sans être possédée.
- **UX-4** : un ajout groupé aux envies dit combien, et s'annule d'un bloc.
- **UX-8** : un écran ouvert depuis un autre a un retour qui **nomme** sa destination
  (`LienRetour`, `lib/retour`), jamais un « Retour » seul.

---

## 24. Où retrouver l'implémentation

L'arborescence : `iozycore/web/README.md` (un écran = un dossier sous `src/pages/`) et
`iozycore/backend/README.md`. La progression a une source unique,
`CollectionProgressService` : aucun client ne la recalcule.
