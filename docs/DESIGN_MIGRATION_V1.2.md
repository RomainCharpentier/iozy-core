# Migration Design V1.2 — matrice de travail

Handoff Design autonome (Claude Design), reçu le 2026-08-19. Sources de vérité,
par priorité décroissante en cas de contradiction :

1. `IozyCore v1.2.dc.html` (UX/UI — nav, pages, comportements)
2. `IozyCore DS v1.1.dc.html` (Design System — palette, typo, composants)
3. Screenshots V1.2
4. Anciens prototypes (`v1.1`, explorations, `Prototype.dc.html`...) — historiques, jamais source de comportement final. Le dossier `design_handoff_ma_collection/` (README + `IozyCore Prototype.html`) est l'un de ces anciens prototypes : nav à 5 destinations (avec Wishlist en pair), palette lime différente de la DS v1.1 — **non suivi**, contredit par v1.2/DS v1.1.

Depuis le 2026-11-05, ces sources et `iozycore/design_handoff_v2/` ne sont plus dans le dépôt : elles décrivaient un état dépassé. L'app livrée et les lots ci-dessous font foi.

Décision utilisateur actée (2026-08-19) : adopter la palette terracotta complète
de la DS v1.1 (accent `#c05a3c` clair / `#d9694a` sombre), avec vrai support
clair+sombre. iOS restera visuellement désynchronisé (Theme.swift non touché
dans ce lot) jusqu'à un travail dédié ultérieur — accepté explicitement.

## Matrice KEEP / ADAPT / REFACTOR / CREATE / REMOVE / BLOCKED_BY_DATA

| Élément V1.2 | Implémentation actuelle | Écart | Action |
|---|---|---|---|
| Palette terracotta clair+sombre, 4 niveaux texte (ink/dim/muted/faint), accentTint/dangerTint/okTint, 3 ombres | `index.css` : lime sur sombre forcé, 2 niveaux texte (textPrimary/textDim) | Total | **REFACTOR** (Lot 1) |
| Focus ring 2px accent, offset 2px | Déjà `focus:ring-2` par endroits, pas systématique | Partiel | **ADAPT** (Lot 1) |
| Boutons 5 états (primaire/secondaire/ghost), tailles précises | Boutons ad hoc par composant, pas de primitive partagée | Partiel | **CREATE** primitive `Button` (Lot 1) |
| Icônes Lucide cohérentes | Déjà Lucide partout (confirmé) | Aligné | **KEEP**, vérifier mapping exact par écran au fil des lots |
| Nav 3 destinations (Collection/Rechercher/Découvrir) + Heart + Profil avatar, source unique `navItems` desktop+mobile | `DesktopHeader.tsx` : Collection/Rechercher/**Wishlist**/Profil/Paramètres (5, 2 clusters). `TabBar.tsx` : Collection/Rechercher/Profil/Paramètres (4) | Wishlist et Paramètres sont pairs, doivent devenir Heart/sous-Profil ; Découvrir n'existe pas | **REFACTOR** (Lot 2) |
| Bottom bar mobile avec FAB Scan intégré (séparé par une bordure, sans aria-current) | Pas de FAB, Scan est une route `/scan` liée depuis Profil | Écart mineur, additif | **ADAPT** (Lot 2) |
| Ma collection : rails horizontaux par catégorie (halo teinté, "Tout voir") | `ShelfPage.tsx` : grille unique multi-type avec filtres/tri (voir Lots précédents de cette session) | Structurel | **REFACTOR** (Lot 3) — à confirmer : le filtre actuel (Tout/Manga/JV/JDS + Par série/Par tome) reste-t-il en plus des rails, ou les rails remplacent le filtre de type ? Rails = groupement, pas un remplacement des filtres état (Incomplètes/Complètes/Sortie annoncée) déjà prévus §21 |
| Card : image + titre/méta **hors** de l'image | `CoverTile.tsx` **déjà** image/texte séparés (refonte antérieure de cette session) | **Aligné**, mais raison différente du mock (le mock overlay le titre sur l'image avec dégradé) | **KEEP** avec différence documentée (§100 : vraie jaquette backend imprévisible en contraste, contrairement à un dégradé démo choisi pour son contraste garanti) |
| Fiche : Hero (cover+titre+auteur+éditions+progression) → Mes tomes → Mes classements → À propos | `EntityDetailPage.tsx` : Hero → Mes tomes → **Mes classements (réel)** → À propos | Aligné | **ADAPT** hero/tomes (Lot 4), **fait** "Mes classements" (Lot 7b `9ecb6c4`, copie/lien alignés Lot 6) — rang général dominant ("{type} — général", "Ton jugement, pas une note publique."), lien "Toutes mes Tier Lists" vers `/tier-lists`, chips Tier Lists perso, `getEntityTierSummary`. Écart mineur documenté : "Assistant" (Q&A contextuelle "Que me manque-t-il ?"/"Qu'est-ce qui ressemble à mes S ?") vu dans la maquette au même endroit mais **pas construit** — voir nouvelle ligne dédiée plus bas |
| Tome : drawer/sheet contenu canonique, manquant = état+prix seul, possédé = "Ma copie" + Modifier inline + "..." (Marquer vendu/Supprimer) | `VolumeInteractionPanel.tsx`/`AddOwnershipForm.tsx`/`OwnershipDetails.tsx` — **déjà construit ce lot-ci de session**, comportement quasi identique (drawer desktop 420px vs 392px maquette, bottom-sheet 85dvh vs 88% maquette, édition inline déjà en place) | Mineur (mesures, pas de prêt à retirer - déjà fait) | **KEEP**, ajustements de mesure seulement si Lot 9 QA le juge nécessaire |
| Recherche : 1 point d'entrée, état personnel avant métadonnées, 4 actions (scan/annonce/lot/photo) | `SearchPage.tsx` → `AddDraftPage.tsx` — 2 écrans (liste résultats groupés → sélection tomes), `QuickAddPage.tsx` supprimé | Aligné avec le modèle de la maquette | **REFACTOR fait** (Lot 5 suite, `f8d626f`) — voir note Lot 5 mise à jour ci-dessous |
| Découvrir (Tier Lists / Opportunités / Sorties), layout desktop 60/40 + pleine largeur | `DiscoverPage.tsx` : sous 1100px, 3 sous-onglets réels (un panneau visible) ; dès 1100px, composition éditoriale réelle (grille `1.65fr 1fr` mesurée, Tier Lists à gauche, Opportunités à droite avec bordure, Sorties pleine largeur dessous avec bordure haute, onglets masqués) - même markup, bascule 100% CSS (`hidden`/`min-[1100px]:flex`) | Aligné | **CREATE fait** (Lot 2/6 `16ffc9c`) - les 3 panneaux sont des aperçus compacts (`DiscoverTierPreview`/`DiscoverOpportunitiesPreview`/`DiscoverReleasesPanel`), pas les écrans complets |
| Opportunités | `DiscoverOpportunitiesPreview.tsx` (aperçu, 3 max) + `SuggestionsPage.tsx` existant (liste complète, lien "Tout voir") - adapté de `PurchaseAnalysisService.findNearCompleteSuggestions`, jaquettes croisées depuis `searchEntities({})` (la suggestion ne porte pas `coverImageUrl`) | Aligné | **ADAPT fait** (Lot 6 `16ffc9c`) - reste **BLOCKED_BY_DATA** pour toute donnée de marché non observée (cohérent avec le moteur Purchase Analysis existant : jamais de prix inventé) |
| Prochaines sorties | Aucune des deux données requises n'existe : ni date de prochaine sortie par tome (aucun fournisseur branché - Jikan/MyAnimeList/Google Books n'exposent pas de calendrier de parution fiable par tome, vérifié par grep sur tout `backend/src/main/java` : zéro occurrence de `releaseDate`/`nextRelease`/`publicationDate`/`upcoming`), ni concept "suivre une série" distinct de la Wishlist (zéro occurrence de `follow`/`suivre` pertinente) | Total | **BLOCKED_BY_DATA confirmé** (Lot 6) - `DiscoverReleasesPanel.tsx` affiche un état honnête expliquant l'absence de source, jamais une date approximative. Se débloque le jour où une vraie source de calendrier de sorties est intégrée |
| Tier Lists (hub, board, quick rank, picker, création) | `TierListsScreen.tsx` (`/tier-lists`, écran dédié "deuxième grande expérience" - aperçu par univers avec rangs réels + Tier Lists perso + création), `DiscoverTierPreview.tsx` (aperçu compact dans Découvrir, 2 univers max + 3 listes perso max + CTA "Classer mes éléments"), `GeneralTierBoardPage`/`CustomTierBoardPage` (boards), `TierPicker` (raccourcis clavier S-F + Échap), `CreateTierListModal`, `AddTierListItemsPanel` — backend `domain/tierlist` complet (`EntityRank` = classement général implicite, `TierList`/`TierListItem` = listes perso explicites) | Aligné, 3 écarts documentés ci-dessous | **CREATE fait** (Lot 7a `909f6d0`, Lot 7b `9ecb6c4`, écran dédié + aperçu Découvrir Lot 6 `16ffc9c`), **3 écarts comblés au Lot 14** : glisser-déposer (en PLUS du clic, jamais à la place - voir DS v1.1 §47), flux "Classer rapidement" séquentiel (`useQuickRank`), et Tier List transverse "toutes catégories" (`scope: 'all'`, migration additive V13 rendant `TierList.entityTypeId` nullable) |
| Assistant contextuel sur la fiche ("Que me manque-t-il dans cette série ?" / "Qu'est-ce qui ressemble à mes S ?") | N'existe pas | Total, nouvelle fonctionnalité | **CREATE fait** (Lot 13, `AssistantSection.tsx`) - découvert en Lot 6 en lisant la section "Mes classements" du mock, construit dans son propre lot comme prévu. Deux boutons à question FIXE, réponse calculée, jamais de saisie libre ni d'appel à un modèle de langage (commentaire source : "Assistant : contextuel, pas un chatbot"). Placé entre "Mes classements" et "À propos", l'emplacement du mock. Question 1 "Que me manque-t-il dans cette série ?" : répondue par le moteur de complétude existant (nombre et numéros manquants en plages lisibles, distinction catalogué/purement virtuel, coût estimé avec sa base de prix affichée) ; question 2 de la maquette "Qu'est-ce qui ressemble à mes S ?" **BLOCKED_BY_DATA confirmé** (aucun champ genre/thème stocké - même raison que l'absence de ligne "Genre" dans "À propos", §101), **remplacée** par "Où en suis-je dans mes lectures ?" (choix utilisateur du 2026-08-20), répondue par les Experiences réelles |
| Envies (Wishlist) | `WishlistPage.tsx` existe, fonctionnel (consultation/suppression) | Accès à déplacer sous Heart, contenu OK | **KEEP** contenu, **ADAPT fait** point d'entrée (Lot 2 nav : Heart ; Lot 8 : ligne "Wishlist" retirée de `ProfilePage.tsx`, redondante avec Heart - même destination exacte, zéro différenciation) |
| Profil : hero "Valeur estimée" cliquable (montant + confiance + aperçu titres/tomes/complètes), "Mes Tier Lists" (aperçu + Tout voir), 5 lignes (Importer/Statistiques/Valeur/Suivi & notifications/Paramètres) | `ProfileValueHero.tsx` (montant + badge fiable/partiel/indisponible + titres/tomes possédés, absent si 0 possession active), `ProfileTierListsSection.tsx` (une ligne par univers classé + jaquettes, une ligne par Tier List perso, absente si rien de classé nulle part), 4 lignes réelles (Évaluer un achat/Envies d'amélioration/Bilan annuel/Paramètres) | Aligné, écarts documentés | **ADAPT fait** (Lot 8) - "séries complètes" du hero non repris (aucun champ backend, recalcul complet côté client non justifié pour un teaser) ; "Suivi & notifications" **BLOCKED_BY_DATA** non construit (même cause que Sorties, Lot 6) ; "Importer"/"Statistiques" non répétés en ligne séparée (déjà couverts par le hero Valeur -> `/stats`, et Administration -> import BGG - une ligne strictement redondante sur le MÊME écran, pas juste une autre page) ; "Wishlist"/"Suggestions d'achats" retirées (redondantes avec Heart et Découvrir > Opportunités, le mock lui-même ne les liste pas sur Profil) ; "Prêts en cours" retiré (§88) |
| Profil : "Partager ma collection" (visibilité + switch "partager aussi mes Tier Lists" + lien) | N'existe pas - le partage actuel (`WishlistShareSettings`, Lot "wishlist share" d'une session antérieure) ne couvre QUE la Wishlist, pas la collection entière ni les Tier Lists | Total, nouvelle fonctionnalité | **CREATE fait** (Lot 15) - domaine `collectionshare` distinct du partage Wishlist, migration V14, page publique `/public/collection/:token`. Décision produit tranchée le 2026-08-20 : la vue publique montre titre + jaquette + édition(s) possédée(s) + progression X/Y, et les Tier Lists ne sortent que via un interrupteur dédié, désactivé par défaut |
| Valeur | `StatsPage.tsx`/`CollectionValueSection.tsx` existent, messages fiable ("Sur les X possessions actuelles")/partiel ("Prix connu sur X/Y - valeur réelle probablement plus élevée") déjà conformes à §55 | Aligné | **KEEP confirmé** (Lot 8, relecture) - aucun changement nécessaire |
| Import | `ImportBggPage.tsx` existe (BGG uniquement), wording de `AdministrationPage.tsx` déjà honnête ("Récupérer tes jeux de société depuis BoardGameGeek", jamais "importer ta collection" en général) | Structurel (le mock place Import en ligne Profil visible ; notre import réel est BGG-only, une action rare/technique) | **KEEP confirmé** (Lot 8, relecture) - délibérément PAS promu en ligne Profil comme le mock : promouvoir une action BGG-only (jeux de société, aucun rapport avec la majorité manga de l'app) au même rang que Statistiques/Valeur donnerait une fausse impression de capacité d'import généraliste. Reste sous Administration avancée, cohérent avec une décision déjà prise lors d'un lot antérieur de cette session |
| Paramètres : Apparence (thème), Importer/Administration (lignes séparées dans le mock), Export des données ("Bientôt" **dans le mock**), Reconnaissance intelligente (switch traitement local) | `SettingsPage.tsx` : Apparence (thème, déjà conforme) + "Titre des mangas" (réglage réel propre à cette app, absent du mock) + une seule ligne "Administration avancée" (regroupe types/import BGG/export) | Structurel dans la forme, aligné dans l'intention | **KEEP confirmé** (Lot 8, relecture) - le mock lui-même titre cette section "deux entrées réelles valent mieux que quatre décoratives" : notre regroupement (une entrée réelle plutôt que import+administration+export séparés) sert ce même principe, décision déjà prise lors d'un lot antérieur. Point notable : l'export JSON/CSV complet est déjà réellement livré (liens de téléchargement fonctionnels dans `AdministrationPage.tsx`) alors que le mock lui-même l'affiche encore "Bientôt" - notre app est en avance sur le mock ici. "Reconnaissance intelligente" (traitement local device) **BLOCKED_BY_DATA/non applicable** - aucune notion de traitement on-device dans ce backend, le scan passe par de vraies API externes, non construit |
| Administration | `AdministrationPage.tsx`, `EntityTypesPage`, `ImportBggPage`, export existent | Séparée de l'usage quotidien — déjà le cas | **KEEP confirmé** (Lot 8, relecture) - badge "3" du mock (contributions communautaires à valider) non applicable, aucun concept de contribution multi-utilisateur dans cette app personnelle mono-utilisateur |
| Prêts (`LoansPage`, `/loans`) | Existe, fonctionnel, **hors périmètre V1.2** (§88, ne pas réintroduire) | La route existe mais n'est plus dans le nouveau flux nav | **KEEP** le code (ne pas supprimer une feature qui marche sans mandat explicite de suppression), **REMOVE fait** (Lot 8) - le seul lien d'entrée restant (`ProfilePage.tsx`) a été retiré ; vérifié par grep sur tout `web/src` : plus aucune surface de l'app ne lie vers `/loans`, route accessible seulement par URL directe |
| Vue étagère | Mentionnée §23/§932 (`VUE ÉTAGÈRE`) comme direction conceptuelle | Aucune trace dans le repo actuel | **BLOCKED_BY_DATA** — non prioritaire (§23 : "si purement expérimentale... ne la priorise pas avant les parcours principaux") |
| Accessibilité (dialog pattern, aria-current, focus trap/restauration) | `useModalA11y` (nouveau hook partagé) appliqué aux 7 surfaces `role="dialog"` de l'app (VolumeInteractionPanel, TierPicker, CollectionFilters, CreateTierListModal, AddTierListItemsPanel, ShelfPage hub menu, CustomTierBoardPage "..." menu) : Escape ferme + rend le focus au déclencheur, Tab reste piégé dans la surface, focus initial move vers `[data-modal-initial-focus]` si posé sinon le premier élément. `aria-current` déjà correct depuis Lot 2. Un `<h1>` par écran confirmé (grep sur toutes les routes, aucun doublon) | Aligné | **ADAPT fait** transversal (Lot 9, `91c22c5`) — 2 bugs réels trouvés et corrigés au passage : `AddTierListItemsPanel`/`CreateTierListModal` n'avaient même pas Escape avant ; le prop React `autoFocus` (CreateTierListModal, champ Nom) entre en course avec la logique de focus initial du hook sous React StrictMode (dev) - remplacé par un attribut `data-modal-initial-focus` explicite, un seul mécanisme qui pose le focus initial. Écart mineur documenté : si l'action de fermeture déplace elle-même l'élément déclencheur dans le DOM (ex: classer une œuvre la fait changer de ligne dans le board), le focus retombe sur `<body>` plutôt que sur un nœud DOM détaché - comportement sûr, pas un focus perdu de façon incorrecte |

## Notes de calibrage (pour éviter de refaire ce travail de lecture)

- Un faux dépôt qui rend `List.of()` avec « non exercé par ce test » est une bombe à retardement : le jour où le code l'appelle, le test échoue en accusant le CODE. Quand une correction fait tomber un test unitaire, regarder d'abord si le faux dit la vérité (Lot 113).
- Corriger un N+1 ne clôt pas le sujet : chercher le même APPEL ailleurs, pas seulement dans le même fichier. `progressService.compute(id)` dans une boucle vivait dans deux services, corrigé dans l'un au Lot 101 et dans l'autre douze lots plus tard (Lot 113).
- Avant de décider du sort d'une fonctionnalité, COMPTER ce qu'elle contient en base : les tags avaient un écran, une API, un filtre - et zéro ligne. Le fait le plus décisif du lot n'était dans aucun fichier (Lot 112).
- Une table sans `owner_id` dans une application cloisonnée est un choix, jamais un oubli à corriger machinalement : `tag` est partagée parce qu'un tag décrit l'ŒUVRE. La bonne question n'est pas « faut-il la cloisonner » mais « de quoi cette donnée parle-t-elle » - et la réponse décide ensuite qui a le droit d'écrire (Lot 112).
- Un `if (liste.length === 0) return null` transforme un écran de gestion en écran fantôme là où l'on en a le plus besoin : le bloc des prix relevés disparaissait exactement sur les éditions qui n'en avaient aucun. Avant de masquer un bloc vide, se demander s'il porte le geste qui le remplirait (Lot 110).
- Un réglage se propose DEPUIS la surface qu'il gouverne, pas seulement depuis Paramètres : l'ordre des langues de titre décidait de chaque ligne d'une liste sans que rien n'y indique que c'était un choix. Et conditionné à cette surface, il ne devient jamais du bruit permanent (Lot 110).
- Le bouton Précédent du navigateur n'existe pas dans une app installée (`display: standalone`) : dès qu'une PWA devient installable, tout écran sans lien de retour devient un cul-de-sac. Le défaut n'existait pas avant le lot PWA, et rien ne l'a signalé (Lot 109).
- Un écran de réglages se range par ce que le réglage CONCERNE (mon compte / cet appareil / ma collection / cette instance), jamais par « à quel point c'est technique » : la seconde échelle est une impression, et c'est elle qui avait mis l'export à côté des catégories de collection (Lot 108).
- Un réglage qui vit dans le `localStorage` doit le DIRE : rien à l'écran ne distingue un interrupteur qui suit le compte d'un interrupteur qui reste sur la machine, et la personne qui ouvre l'app sur son téléphone conclut à une perte de réglage (Lot 108).
- Une capacité qui doit voir PAR-DESSUS le cloisonnement ne s'écrit pas avec les dépôts ordinaires : `@TenantId` les filtre sur le propriétaire courant, en silence. Elle se pose dans un port séparé, en SQL, avec un seul appelant et une garde devant - visible, plutôt que glissée dans un dépôt qu'on croit ordinaire (Lot 107).
- La liste des tables d'une suppression définitive s'écrit à la MAIN, jamais déduite du schéma : déduite, une table ajoutée demain serait effacée sans que personne ne l'ait décidé, et une table renommée disparaîtrait de la liste sans un mot (Lot 107).
- Un repli « au cas où » sur une donnée INCONNUE produit une affirmation fausse et crédible : `totalVolumes ?? cataloguedVolumeNumbers.length` annonçait une collection complète à qui n'a jamais renseigné son édition. Quand un champ documente « null tant qu'aucune source ne le connaît », le repli est le bug (Lot 106).
- Un parcours de bout en bout qui affirme un TOTAL de collection dépend de l'ordre des fichiers de test : ils partagent une pile. Compter ce que le test vient lui-même de créer, jamais l'état global (Lot 106).
- Une aide de saisie posée DANS le `<label>` devient une partie du NOM du champ : le lecteur d'écran annonce « Mot de passe Au moins 10 caractères » d'une traite, et `getByLabelText('Mot de passe')` ne trouve plus rien. Les règles se relient par `aria-describedby`, hors du label - et ce lien-là se teste (`toHaveAccessibleDescription`), sinon rien ne le garde (Lot 105).
- Un champ FACULTATIF qui se replie sur une autre donnée finit par l'afficher là où elle n'a rien à faire : `display_name` vide valait l'adresse e-mail, qui s'est retrouvée sur l'avatar du menu. Avant d'ajouter un repli, regarder où la valeur sera LUE (Lot 105).
- Après un changement STRUCTUREL, chercher la phrase qui le nie plutôt que les fichiers modifiés : `grep -rn "mono-utilisateur" --include=*.md` a trouvé trois documents intacts deux lots après la fin du cloisonnement, dont celui qu'on lit en premier. Le code a le compilateur, les tests ont leur échec ; une phrase fausse, elle, s'affiche comme une vraie (Lot 104).
- Une donnée que l'utilisateur SAISIT et que personne ne relit est pire qu'une fonctionnalité absente : elle demande du travail en échange de rien. Chercher, pour chaque chose qu'un écran fait poser (tag, note, classement), l'écran qui s'en sert — `tagId` traversait `searchEntities` et les clés de cache sans un seul appelant, et rien dans le typage ne pouvait le dire (Lot 103).
- Un contrôle qui n'existe qu'en **HTTP réel** (type MIME, en-tête de cache, code de refus d'une route ouverte) ne peut pas être un test : il dépend du serveur, pas du fichier. Un script de GET, sans compte et sans écriture, se lance sur la production comme sur la pile locale — et c'est la seule chose qui distingue un déploiement sain d'un conteneur périmé qui affiche exactement la même page (Lot 102).
- Un test de performance doit mesurer la **pente**, pas un nombre : sur une base d'intégration partagée, un seuil absolu de requêtes se périme au premier test voisin ajouté, tandis que « le même appel coûte autant avec 11 séries qu'avec 5 » reste vrai quoi qu'on ajoute autour. Et il se vérifie comme les autres, en le confrontant au code d'avant (Lot 101).
- Une méthode de LECTURE qui appelle un helper partagé hérite de ses ÉCRITURES : `findEdition` rattache au passage une édition à sa série, ce qu'un écran de suggestions n'a aucune raison de faire. Avant de grouper des appels, lire ce que chacun faisait d'autre que rendre une valeur (Lot 101).

- **Ne jamais sonder des POST à l’aveugle sur des données réelles** : `POST /share` avec un corps VIDE répond 201 et crée un lien public vers la collection. Un corps vide n’est pas une requête inoffensive - certaines routes n’attendent rien parce que le geste EST la requête. Lien révoqué aussitôt, URL publique repassée en 404 (Lot 85).
- Retirer un champ d’un corps de requête ne casse pas les clients restés en arrière : Jackson ignore une propriété inconnue, donc un corps qui porte encore le champ retiré passe en 200 et le champ ne fait plus rien - ce qu’il faisait déjà. Garder le test qui l’envoie, en retournant son assertion : le champ doit être ABSENT de la réponse (Lot 84).
- `npm run dev` et le conteneur `web` ne tombent pas dans la même branche d’erreur : en dev l’appel à une API éteinte échoue AVANT d’aboutir (réseau), déployé il traverse nginx qui répond **502**. Un statut non traduit ne se voit donc que dans le mode qu’on ne teste pas (Lot 83).
- Un « Annuler » à l’écran n’est pas forcément le vôtre : celui d’une CONFIRMATION porte le même mot. Une sonde a cru avoir supprimé puis annulé une Tier List alors qu’elle avait seulement ouvert et refermé la confirmation - le journal réseau, où aucun `DELETE` n’était parti, l’a tranché. Vérifier qu’une requête a eu lieu avant de conclure sur son effet (Lot 82).
- Une annulation qui abîme ce qu’elle restaure ne restaure rien : rajouter un tome retiré le datait d’aujourd’hui, donc le remède refaisait le mal. Avant de proposer « Annuler », vérifier que le chemin inverse rend VRAIMENT l’objet d’avant - ici il a fallu ouvrir `quick-add` à une date d’acquisition (Lot 81).
- **Vérifier sur le serveur de développement (5173) ne dit rien de ce que l’utilisateur voit** : le conteneur `web` de docker-compose (8081) datait de vingt-cinq lots plus tôt et servait une interface d’un autre âge, d’où un défaut signalé introuvable dans le code actuel. Reconstruire `web` fait partie de la livraison, au même titre qu’`iozycore-api` - et le navigateur garde en plus l’ancien HTML en cache (Lot 80).
- `mvn test-compile` peut passer sur des classes PÉRIMÉES (`target/` vit dans le répertoire monté) : ajouter une méthode à un port a laissé un faux repository de test sans implémentation sans que rien ne le signale. Seule la construction de l’image Docker, qui compile depuis zéro, l’a levée - donc **ne jamais avaler la sortie de `docker compose build`** : elle disait « failed to solve » pendant que `up -d` répondait « Started » sur l’ANCIENNE image (Lot 79).
- Deux Maven en même temps sur le même `target/` monté se marchent dessus : une suite en tâche de fond et un `clean test` simultané ont rendu un `BUILD FAILURE` sans une seule ligne de test, vert au relancement seul (Lot 79).
- La touche Échap envoyée par le pilote du navigateur n’atteint PAS un `document.addEventListener('keydown')` : le panneau reste ouvert et ça ressemble à un défaut. Distribuer un vrai `KeyboardEvent` depuis la page pour vérifier un raccourci clavier (Lot 78).
- Une surface `role="dialog"` NON modale (pas d’`aria-modal`, pas de voile) ne doit pas recevoir le piège à focus de `useModalA11y` - mais elle doit quand même faire entrer le focus chez elle, surtout quand elle est rendue AVANT son déclencheur dans le DOM : Tab emmène alors ailleurs, et le panneau ne s’atteint qu’en Maj+Tab (Lot 78).
- Ne JAMAIS déclencher des gestes en masse par correspondance de libellé sur des données réelles : au Lot 77 une sonde a cliqué tous les boutons « Modifier / Éditer / Ajouter » d’une fiche pour déplier ses panneaux. Rien n’a été écrit - vérifié après coup sur les six tables - mais un « Ajouter » peut être une bascule qui écrit (Lot 77).
- Un bouton-icône sans classe de taille FAIT la taille de son icône : 13 x 13 px pour un `size={13}`. Le défaut ne se voit ni au typecheck ni à l’œil sur un grand écran, seulement en mesurant `getBoundingClientRect` à 375 px. La convention existait déjà dans deux autres boutons (`h-11 w-11` autour de la même icône) - chercher le patron maison avant d’inventer une taille (Lot 77).
- Fermer une écriture peut OUVRIR un coût ailleurs : le Lot 75 a supprimé le relevé automatique, et comme l’avis de l’IA n’est demandé qu’en l’absence de relevé, chaque analyse s’est mise à rappeler le modèle. Après avoir retiré une donnée, chercher qui s’appuyait sur son EXISTENCE, pas seulement qui la lisait (Lot 76).
- Un test peut GARANTIR une règle sur un chemin que l’application n’emprunte jamais : les quinze tests d’ingestion des relevés passent tous une URL et un `externalId`, si bien que « une annonce réanalysée ne se compare pas à son propre prix » était vrai en test et faux en production, où les annonces se saisissent à la main. Quand une règle dépend d’une donnée OPTIONNELLE, écrire le test qui l’omet (Lot 75).
- **Une analyse d’achat jetable N’EST PAS sans trace** : `releverLePrixDemande` écrit le prix demandé comme observation de marché, et supprimer l’analyse ne supprime pas l’observation. Vérifier un lot en créant des analyses exige donc de compter AUSSI `market_price_observation` avant/après, et de nettoyer par `DELETE /market-observations/{id}`. Six lignes s’étaient accumulées sur les lots 71-74 et faussaient déjà une mesure : elles se servaient de comparables les unes aux autres (Lot 74).
- Une règle branchée sur UN seul de ses lecteurs laisse l’autre affirmer le contraire, dans le même écran : `MarketComparableSelector` filtrait la référence du bloc Prix, pendant que le facteur `REAL_MARKET_ALIGNMENT` comptait n’importe quel relevé. Quand une classe dit dans son en-tête quel défaut elle supprime, chercher TOUS les endroits où ce défaut vivait (Lot 74).
- Un réglage inerte se branche sans rien inventer QUAND sa règle est déjà écrite ailleurs : `conditionImportance` avait son sens dans son propre enum, son intention dans le profil par défaut, et un point de branchement existant (la majoration coffret). Les cinq autres préférences mortes n’ont aucune règle écrite : les brancher serait en inventer cinq, les retirer effacerait des données - ça se décide, ça ne se glisse pas dans un lot (Lot 73).
- Un `getOrDefault(clé, 0)` sur une carte de POIDS transforme « non configuré » en « neutralisé », et le repli « rien n’était calculable » en dessous le masque : dix facteurs calculés, affichés, et une note constante à 50 pour toutes les annonces. Un défaut de CONFIGURATION ne se voit ni au typecheck ni aux tests, qui passent tous le profil par défaut - il faut lire ce que la base contient VRAIMENT. Et seul un champ dont le vide est ininterprétable (liste, carte) peut se replier ainsi : un booléen à `false` ou un entier à `0` sont des choix légitimes (Lot 72).
- Une valeur d’enum qui recouvre DEUX situations finit par les rendre indistinguables chez son lecteur : `SKIP_LISTING` disait à la fois « trop cher » et « je ne sais rien du prix », et l’écran conseillait de passer une annonce sur la foi d’un vide. Le drapeau qui les séparait existait, mais la même fabrique servait aux deux cas - donc il mentait, et aucune interface ne le lisait. Même figure qu’au Lot 58, un étage plus haut (Lot 71).
- Un enum du serveur qui gagne une valeur ne casse rien tout de suite : il casse les traductions écrites AVANT lui, et d’abord chez les surfaces qui ne peuvent pas encore la recevoir - donc silencieusement. Compter les valeurs traitées à chaque endroit qui le traduit, puis vérifier lesquelles de ces surfaces peuvent réellement la recevoir : c’est ce qui sépare un mensonge à l’écran d’une dette (Lot 70).
- Quand deux écrans lisent la même donnée, c'est le CHARGEMENT qu'on partage, pas l'affichage : le hook rend les données et leur état, chaque écran garde son filtrage, son tri et sa mise en page. Factoriser plus loin les aurait fondus en un composant à options, et c'est ce que le Lot 28 avait justement démonté (Lot 66).
- Une liste de caches à invalider recopiée dans cinq écrans est cinq occasions d'en oublier un - et le coût d'un oubli est invisible : l'écran affiche simplement l'état d'avant. Quand les clés sont hiérarchiques, un préfixe remplace une énumération, et il n'y a plus rien à tenir à jour (Lot 65).
- Un sac d'attributs non typé se lit à un seul endroit, sinon chaque lecteur invente sa tolérance : quatre copies de « lire le numéro d'un tome », dont une acceptait `"12"` quand les trois autres l'ignoraient. Le défaut ne se voit pas tant que la donnée est propre - il attend (Lot 62).
- « Sans appelant » ne veut pas dire « à supprimer ». Deux questions le tranchent : un client peut-il encore faire le geste INVERSE (alors la route est une porte de sortie - `restore` face à `sell`/`lose` sur iOS), et existe-t-il un autre recours (renuméroter, non : supprimer et rajouter suffit) ? Compter les appelants ne suffit jamais (Lot 61).
- Retirer un écran laisse trois strates derrière lui : la fonction cliente, la route serveur, et la DOC qui le décrit encore. Les lots 27 et 53-55 n'avaient nettoyé que l'écran ; six mentions d'écrans morts sont restées dans USER_JOURNEYS pendant des jours (Lot 61).
- Remplacer un calcul SYNCHRONE par une requête crée un état qui n'existait pas : « je ne sais pas encore ». Chercher tous ses lecteurs, y compris ceux qui tournent pendant le vol - les Hooks s'exécutent avant le retour anticipé, et une condition du type « si la liste est vide » y devient vraie à tort (Lot 60).
- Un endpoint peut porter un filtre qui rend une question IMPOSSIBLE à poser : `/metadata/search` écarte ce qu'on possède déjà, donc une fiche existante n'y trouvait jamais sa propre œuvre - zéro correspondance par construction, et un message d'écran parfaitement plausible pour le masquer. Avant de rapprocher deux données, vérifier que la source peut seulement rendre la bonne (Lot 59).
- Rapprocher une œuvre d'un candidat par le TITRE est un piège quand la source indexe aussi les dérivés : Naruto rend huit spin-offs, Zelda rend un bundle en premier. L'identifiant externe est déjà stocké depuis l'ajout - s'en servir d'abord (Lot 59).
- Un `return null` qui veut dire « ça n'a pas marché » finit toujours par vouloir dire « il n'y a rien » : deux étages plus haut, plus personne ne sait lequel des deux. Quand un échec et un vide légitime mènent à des conduites différentes (ici : mettre en cache, ou pas), c'est le TYPE qui doit les séparer, pas une convention (Lot 58).
- Ce dépôt a DEUX clients (web et iOS, tous deux suivis par git). Un balayage d'appelants qui ne regarde que `web/src` déclare mort du code vivant : `/wishlist/lookup` a été listé à tort comme sans appelant au Lot 36 (Lot 51).
- Un défaut d'interface « prudent » (ici : ne rien conclure d'un vide) sert un usage INTERNE précis - le cache. Le remonter tel quel à l'utilisateur lui fait dire autre chose. Vérifier qui s'appuie sur le défaut avant de lui donner un sens visible (Lot 50).
- Un test de non-régression doit être confronté à l'ANCIEN code avant d'être gardé (`git checkout` du fichier corrigé, lancer le seul test, restaurer) : sinon rien ne dit qu'il protège quoi que ce soit (Lot 49).
- Quand un calcul est rebranché sur une source unique, chercher TOUS ses jumeaux dans le même fichier : au Lot 31 les suggestions ont été corrigées et `findOwnedVolumeNumbers`, quarante lignes plus bas, a gardé le même défaut six jours de plus (Lot 49).
- Pour voir ce qu'un écran affiche PENDANT un appel : `docker pause` sur le conteneur de l'API, naviguer, mesurer, puis `unpause`. Plus fiable que de retarder `fetch` dans la page, que le rechargement emporte (Lot 47).
- Une sonde qui teste une vue pilotée par une PRÉFÉRENCE MÉMORISÉE doit poser l'état qu'elle mesure (écrire `localStorage` puis recharger), jamais cliquer une bascule en supposant l'état de départ : au Lot 45 elle a relevé deux fois la même vue sans que rien ne le signale.
- **`document.documentElement.clientWidth` peut valoir 0 dans ce navigateur de test** quand aucun viewport n'est émulé : toute sonde de débordement rapporte alors un faux positif, et `elementFromPoint` rend `null`. Appeler `resize_window` avec une taille EXPLICITE avant de mesurer, et se méfier d'un `deborde: true` accompagné d'un viewport nul (Lot 41).
- Quand une variable change de SENS (`entities` : « tout ce qui est possédé » → « ce qui est à l'écran »), relire tous ses lecteurs, pas seulement ceux qu'on modifie : un outil de maintenance s'était mis à dépendre du filtre d'affichage (Lot 41).
- Deux listes « gardées manuellement synchronisées » sont deux listes vouées à diverger : `DesktopHeader.PRIMARY` et `TabBar.TABS` le disaient dans leurs propres commentaires. Extraire AVANT d'ajouter la quatrième entrée, pas après avoir oublié une des deux (Lot 39).
- Un bouton est annoncé SEUL par un lecteur d'écran : le titre de section au-dessus ne le désambiguïse pas. Trois « Ajouter » nus vivaient sous « Tags », « Expériences » et « Relations » (Lot 40).
- Une nappe d'actions au survol (`absolute inset-0` + `group-hover:pointer-events-auto`) doit être gardée sur son CONTENEUR, pas seulement sur ses boutons : vide, elle couvre quand même sa cible et avale le clic. Se détecte avec `elementFromPoint` au centre de chaque tuile, jamais par `typecheck`/`lint`/`build` (Lot 37).
- Le fanal d'une règle produit se pose à UN endroit : « pas de cœur sur un groupe » vit dans `WishlistToggle` lui-même (via `lib/typeDeCollection`), pas dans ses trois appelants - un quatrième appelant l'aurait reposé (Lot 37).
- Un test peut CONSIGNER un comportement sans le protéger : `WishlistWithoutOwnershipIntegrationTest` affirmait « rien ne retire automatiquement une envie à l'achat, ce comportement est inchangé ». Lire l'intention du commentaire avant de conclure qu'un test bloque un changement produit (Lot 36).
- Un audit d'exports morts doit compter les usages DANS le fichier lui-même : `isComplete` paraissait mort alors que `matchesCompletionFilter`, deux fonctions plus bas, s'en sert (Lot 36).
- Savoir si une œuvre a des tomes coûte huit requêtes Google Books (recherche de tomes, `GoogleBooksVolumeSearchProvider`) : toute fonctionnalité qui voudrait le savoir POUR UNE LISTE doit passer par le seul cache durable (`volume_search_cache`, où une liste vide est mémorisée), jamais par un appel par ligne. Et `totalVolumes` n'est pas un substitut - il vient du catalogue japonais, pas des éditions françaises indexées (Lot 35).
- L'ajout d'un tome EST réversible, contrairement à ce que deux lots ont affirmé : `DELETE /api/ownerships/{id}`, puis `DELETE /api/entities/{id}/variants/{id}`, et `VariantDeletionService` cascade jusqu'à supprimer l'Édition orpheline puis la Série vide. Vérifier un chemin d'écriture en direct est donc possible - lire la règle de suppression avant de renoncer (Lot 32).
- Un écran dont une partie ne dépend que d'un identifiant faible (ici le titre) peut devenir actionnable AVANT que le reste de ses données soit chargé. L'aperçu proposait ses tomes avant de connaître l'œuvre, et l'ajout persistait un sac d'attributs vide. Retenir l'action, pas seulement afficher un chargement (Lot 32).
- Un hook qui doit alimenter deux endroits d'une même page (ici les cartes d'édition dans le hero, la grille dans le corps) renvoie DEUX nœuds ; il ne remonte jamais un morceau à l'appelant par un rappel pendant le rendu - c'est modifier l'état d'un composant pendant le rendu d'un autre, et React le refuse (Lot 31).
- Distinguer les deux usages de `location.state` : une DÉPENDANCE (l'écran n'existe pas sans lui - l'ancien `/add/draft`, cassé au F5) et un RACCOURCI (il évite une requête, son absence ne coûte rien - l'aperçu du Lot 31). Le second est légitime, le premier presque jamais : mettre l'identité dans l'URL.
- `candidateDisplayTitle` compose « Titre (Autre titre) » pour une LISTE ; ce qu'on persiste est toujours `resolvePrimaryTitle` (Lot 29). Deux chemins d'écriture s'étaient trompés, dont un depuis longtemps - et l'erreur ne se voit qu'au moment où un second chemin résout la même œuvre par son titre, et crée un doublon.
- Un écran qui ne vit que par `location.state` (l'ancien `/add/draft`) n'est ni partageable ni rechargeable : F5 y affichait « Aucune sélection en cours ». Quand un écran mérite d'être revu ou envoyé, lui donner une vraie URL - ici, la fiche.
- Avant de conclure « ces deux composants ne se factorisent pas », écrire la signature commune : au Lot 28 j'ai d'abord recommandé de ne partager que la coquille d'une tuile, et la fusion complète s'est révélée propre - une seule prop (`onEnvies`) est propre à un mode, tout le reste est commun. Le bon test n'est pas « les gestes diffèrent-ils ? » mais « la liste de props commune est-elle entière ? ».
- Avant de retirer une fonctionnalité qui « ne sert à rien », TRACER ses lecteurs réels (`grep -rln` sur le dépôt du domaine, en excluant son propre paquet) : au Lot 27, `EditionUpgradeWish` n'était lu que par sa propre page et l'export, alors que `WishlistEntry` l'est par quatre modules dont Analyse d'achat. La comparaison chiffrée tranche mieux qu'une impression, et distingue « inutile » de « pas encore branché ».
- Retirer une route sans page de repli laisse un `<main>` VIDE, pas une erreur : l'application n'avait aucun `Route path="*"` avant le Lot 27. Vérifier ce point à chaque suppression d'écran.
- **Le nom d'un fichier de maquette n'est pas une date** (Lot 26) : `Fiche série - IozyCore v4.dc.html` n'était PAS la planche à suivre, malgré son « v4 » - c'est `Fiche série - Naruto (multi-éditions).dc.html`. Toutes les dates de fichier d'un zip d'export sont identiques (heure d'export), donc rien dans le zip ne dit laquelle fait foi. Quand un handoff contient plusieurs planches du même écran, DEMANDER avant d'écrire une ligne : ici la mauvaise supposition a coûté une refonte complète.
- Une bande pleine largeur dans un conteneur centré se fait par une GRILLE de page (`1fr | contenu | 1fr` sur `<main>`, enfant en `col-span-full`), jamais par `100vw`/`50vw` - ces unités comptent la barre de défilement et rouvrent le débordement du Lot 10. La règle qui range les enfants dans la colonne du milieu doit vivre dans `@layer base` (un sélecteur de parent bat la classe d'un enfant) et porter `min-width: 0` (un élément de grille vaut `min-width: auto` et refuse de descendre sous son contenu).
- Échantillonner la couleur d'une jaquette externe : toujours sur une image SÉPARÉE en `crossOrigin = 'anonymous'`, jamais celle affichée. Sans en-têtes CORS l'échantillonnage échoue seul et on retombe sur une teinte de repli, tandis que la jaquette visible continue de s'afficher normalement.
- Maquette v4 de la fiche (Lot 25) : la source de vérité du zip `Restructuration de page web.zip` est `Fiche série - IozyCore v4.dc.html` — les quatre autres artboards sont ses explorations, et `Menu de la fiche - variantes.dc.html` (100 Ko) compare six systèmes de navigation de fiche dont v4 retient le sixième (barre collante, trois sections numérotées à sous-titre calculé). Le dossier `_ds/modernist-*` du zip est un design system « Modernist » (rouge sur blanc, zéro rayon, Archivo) qu'**aucun** artboard n'utilise : tous sont en styles inline sur la palette terracotta déjà en place. Ne pas le suivre.
- Un `<h1>` de la maquette peut porter un `clamp()` calibré sur un titre court ; toujours le retailler avant reprise (Lot 25 : 46-68px → `clamp(1.75rem, 4.6vw, 2.85rem)`), sinon c'est le Lot « tenir le choc des titres longs » à refaire.
- Une barre collante posée dans `<main>` doit s'arrêter sous l'en-tête, pas sous le viewport : `top-14` / `md:top-16` (hauteurs exactes de `MobileHeader`/`DesktopHeader`) et un `z-index` STRICTEMENT inférieur au leur (`z-[9]` contre `z-10`). Et son débord latéral doit être conditionnel : `-mx-4 px-4` en dessous du point de bascule (où le conteneur porte 16px de marge, voir `AppShell`), `md:mx-0 md:px-0` au-dessus (où il n'en porte plus, et où le même débord la ferait dépasser du contenu).
- `navItems` (mock, ligne ~2893) : source unique desktop rail + bottom bar mobile, exactement 3 entrées (Collection/Rechercher/Découvrir), jamais Wishlist/Profil/Paramètres/Scan en pair.
- Bottom bar mobile (ligne ~1707-1728) : 3 nav items + FAB Scan séparé par une bordure verticale, `order` CSS pour le placer à droite. Le FAB Scan n'a pas `aria-current` — ce n'est pas une 4e destination, juste un raccourci. Réconcilie §12 ("ne pas mettre Scan dans la bottom-nav") : Scan n'est pas un onglet pair, juste un raccourci visuel dans la même barre.
- Drawer Tome (ligne ~1809) : 392px desktop / bottom-sheet 88% mobile. Déjà très proche de `VolumeInteractionPanel.tsx` (420px/85dvh) construit plus tôt cette session — écart mineur, pas de refonte nécessaire.
- Fiche (ligne ~238) : édition cards affichent chacune sa propre barre de progression (déjà fait), "Mes classements" est une section à part entière AVANT "À propos", pas fusionnée avec les tomes.
- Découvrir (ligne ~958) : desktop affiche les 3 panneaux simultanément dans une grille (`discoverGrid`), mobile swipe un seul panneau à la fois — même markup, juste le conteneur qui change (identique au pattern déjà utilisé pour la Fiche : `ficheSwipe`/`fichePanels`).
- DS tokens complets extraits de `IozyCore DS v1.1.dc.html` lignes 432-467 (LIGHT/DARK) — voir Lot 1 pour les valeurs exactes utilisées.
- Tier Lists (Lot 7) : deux mécanismes distincts, pas un seul modèle généralisé — classement général (`EntityRank`, implicite, une œuvre possédée = candidate sans étape d'ajout explicite) vs Tier List perso (`TierList`/`TierListItem`, appartenance explicite via `POST /tier-lists/{id}/items` avant de pouvoir classer). Le hub Découvrir masque un univers entier si aucune œuvre possédée de ce type ET aucune Tier List perso (même principe que les rails vides de Ma Collection).
- `CorsConfig.allowedMethods` ne listait que GET/POST/PATCH/DELETE — Tier Lists est la première feature à utiliser PUT (`setGeneralRank`/`setTierListItemRank`), découvert via un vrai 403 en vérification live du Lot 7b, corrigé en ajoutant PUT à la liste. À garder à l'esprit pour tout futur endpoint PUT.
- Découvrir (Lot 6) : le seuil éditorial exact du mock est **1100px de largeur viewport**, pas un breakpoint Tailwind nommé (`lg`=1024/`xl`=1280 n'y correspondent pas) - implémenté avec la variante arbitraire `min-[1100px]:`, cohérente avec le pattern déjà établi `hidden md:block` (TabBar/DesktopHeader), juste une valeur différente. Vérifié en direct : ratio de colonnes mesuré 767px/465px ≈ 1.65, exactement `1.65fr 1fr`.
- L'écran "Tier Lists" complet (`/tier-lists`, promu depuis l'ancien `TierListsHub.tsx` embarqué dans Découvrir) est une "deuxième grande expérience, à côté de la collection" (commentaire source) : atteint depuis la fiche ("Toutes mes Tier Lists") ou Profil (Lot 8, pas encore fait), **jamais** depuis les cartes de l'aperçu Découvrir qui ouvrent un board directement - un aller simple, pas un détour par le hub. Les boards (`GeneralTierBoardPage`/`CustomTierBoardPage`) reviennent toujours vers `/tier-lists` (bouton retour, suppression), jamais directement vers `/discover`, même quand ils ont été ouverts depuis Découvrir.
- Suggestion "Opportunités" (`NearCompleteSuggestionDto`) ne porte pas `coverImageUrl` (donnée calculée, pas un DTO d'entité) - `DiscoverOpportunitiesPreview` croise avec `searchEntities({})` déjà en cache ailleurs dans l'app plutôt que d'ajouter un champ au DTO backend pour 3 miniatures d'aperçu.
- Balayage responsive (Lot 10) : `window.innerWidth` seul s'est révélé peu fiable dans ce navigateur automatisé sous émulation de viewport - une page avec un vrai débordement horizontal peut faire remonter `window.innerWidth` égal au `scrollWidth` du contenu débordé plutôt qu'à la largeur réelle du viewport (confirmé indépendamment via `visualViewport.width` et `getComputedStyle(document.documentElement).width`, qui restent corrects). Toujours comparer `document.documentElement.clientWidth` (viewport réel) à `document.documentElement.scrollWidth` (contenu réel), jamais `window.innerWidth` seul, pour détecter un débordement dans cet environnement.
- Un vrai débordement horizontal mobile (375px) a été trouvé sur Évaluer un achat (`/purchase-analysis`, PurchaseAnalysisPage.tsx) via cette méthode : deux rangées de formulaire (3 puis 4 champs) empilaient des `flex-1` sans jamais prévoir de repli, contrairement au patron déjà établi ailleurs dans l'app (ex. `AddVolumeSection.tsx` : 2 champs + bouton par rangée maximum). Corrigé par `flex-wrap` + `min-w` par champ (Lot 10, `c73d4c2`) - toujours grouper un champ à largeur fixe et son bouton d'action dans un sous-conteneur dédié pour qu'ils ne se séparent jamais au wrap.

## Lots

Un lot = un commit. Ce journal ne garde que les lots récents (148 et suivants).
Les lots 0 à 147 ont été retirés le 2026-10-13 pour alléger le fichier ; ils
restent dans git :

```bash
git show be4e322:docs/DESIGN_MIGRATION_V1.2.md
```

Chaque nouveau lot s'ajoute à la fin du fichier.

### Lot 148 — La finition : ce que chaque écran montrait de travers

« Il y a plein de petits problèmes UX/UI à améliorer » (2026-09-22). Pas de
liste fournie : le lot commence par un relevé. Trente-quatre écrans photographiés
sur la pile jetable, connecté, avec une collection semée par l'API pour
ressembler à une vraie (neuf séries AniList avec jaquettes et éditions, quatre
jeux de société, trois jeux vidéo, envies, suivis, tier list, partage, tags,
expériences) - à 390 px et à 1 280 px, en sombre et en clair - et, sur chaque
page, une sonde qui mesure ce que l'œil ne voit pas : débordement horizontal,
cibles de moins de 40 px, textes tronqués, contrôles sans nom, images cassées,
anglais résiduel, erreurs de console. Puis les captures lues une à une.

**Ce qui débordait.** Sur téléphone, l'accueil et chaque rayon faisaient
défiler la page de côté : les quatre filtres « Tout · Possédés · Suivies ·
Envies », posés à leur largeur naturelle avec leurs comptes, dépassaient 390 px,
et le navigateur mobile élargissait la fenêtre de rendu à 430 px - la barre du
pouce sortait de l'écran avec elle (mesuré : le bouton Scan à 422 px sur 390).
Les quatre filtres prennent désormais toute la largeur, chacun sa part, en
12 px sous 640 px ; leur forme compacte reste celle du desktop.

**Ce qui ne répondait pas au doigt.** Le relevé a compté une vingtaine de
cibles sous 44 px, dont quatre sous 25 : les lignes du Catalogue (le bouton ne
mesurait que sa ligne de texte, 24 px, le reste de la carte était inerte),
« Relever ce prix comme observation de marché » (16 px), les liens de retour
écrits à la main du rayon et du classement général (20 px, remplacés par
`LienRetour`), les quatre boutons de l'en-tête (36 px -> 44 px), les nuanciers
du formulaire de type, le sélecteur d'année du bilan, les filtres de tomes de la
fiche, les liens d'export. Les flèches de la langue des titres sont la même
question sous un autre angle : le glisser-déposer HTML n'existe pas au doigt, et
sur un téléphone l'ordre ne pouvait pas changer.

**Ce qui était écrit de travers.** Les montants s'écrivaient « 901.65 € » à
vingt-quatre endroits - point décimal, pas de séparateur de milliers - et les
notes « 4.7/10 » : `common/lib/formats` (`Intl.NumberFormat` en `fr-FR`) les
écrit « 901,65 € », « 1 234,50 € », « 4,7 ». Côté serveur, le conseil de
négociation concaténait un BigDecimal brut (« la valeur estimée (20.8000) »),
et trois phrases disaient « tome(s) manquant(s) » ; elles se déclinent au
pluriel. L'éditeur d'expériences affichait les codes de la base - « READ »,
« IN_PROGRESS », « ABANDONED » - en pastilles au milieu d'un écran français :
`common/lib/experiences` les dit (« Lu », « En cours », « Abandonné »), et la
rangée de la fiche ne s'appelle plus « Lectures » devant un jeu vidéo
(« Parties »), ni « Série entière » pour une œuvre qui n'a pas de tomes ;
« Auteur » coiffait le studio d'un jeu vidéo. L'accueil vide renvoyait à
l'onglet « Rechercher », renommé Catalogue depuis le lot 139 ; l'import BGG
aussi. Le hero du profil disait « tomes possédés » là où Statistiques dit
« exemplaires » - c'est un écran du cœur. Le bilan annuel écrivait « 4 jeu de
société » (le libellé du type après un nombre ne se met pas au pluriel tout
seul : le nombre passe après) et « séries commencées » pour des jeux. Le champ
de fichier de la restauration disait « Choose File / No file chosen », en
anglais quel que soit le navigateur : un libellé habillé en bouton l'ouvre.

**Ce qui se lisait mal.** Sur le Catalogue à 390 px, les titres des jeux
étaient coupés à dix caractères (« Les Aventurie… », « The Legend o… ») par
les deux pastilles à droite : le titre peut prendre deux lignes, le cœur
« envies » ne montre que son icône sous 640 px, et il disparaît sur ce qu'on
possède déjà - vouloir un jeu qu'on a n'a pas de sens. Sur un rayon à trois
colonnes, le sous-titre d'une série était coupé après l'éditeur (« Glénat ·
4/43… ») : le décompte passe en premier. Le badge de verdict de l'historique
se pliait sur trois lignes (« Prix / correct · / 55/100 »). Le bouton de tri
disait l'état (« Récents d'abord ») pendant que son nom accessible disait
l'action (« Trier par titre ») : il nomme l'action, comme son voisin
« Dégrouper ». L'onglet du navigateur restait « … · IozyCore » sur un rayon :
le titre d'attente n'est plus pris pour un titre, et l'observateur suit
désormais le texte du h1, pas seulement ses nœuds. Les éditions de référence
répétaient dix-neuf fois la même phrase d'explication sous chaque édition sans
prix relevé ; elle est dite une fois, en tête.

Vérifié par une seconde passe de captures et de sondes : plus aucun
débordement, plus aucune cible sous 36 px hors cases à cocher (dont le libellé
est la cible), et les cinquante-six fichiers de tests web plus les tests du
moteur d'achat au vert. Quatre tests de plus : les formats, les libellés
d'expériences, le titre d'onglet qui suit un h1 dont le texte change, l'ordre
des langues aux flèches.

Reste noté, hors de ce lot : le scan par caméra n'existe pas sur iPhone
(`BarcodeDetector` absent de Safari) - l'écran le dit et propose la saisie du
code, mais c'est le geste le plus fréquent d'un ajout au téléphone.

**Seconde passe (même jour) : ce qui ne se voit qu'en agissant.** « C'est
tout ? » - non. La première passe photographiait des écrans au repos ; celle-ci
ouvre les panneaux et les modales, entre en mode édition, remplit les
formulaires, sort du compte, et regarde la largeur tablette (820 px). Le script
`captures2.mjs` enchaîne ces gestes avec la même sonde. Trouvé et corrigé :

- **au doigt, encore** : les liens du mode édition de la fiche (« Toutes mes
  Tier Lists », « Ajouter une expérience », « Ajouter une relation »,
  « Renommer », 20 px), le menu d'une expérience (28 px), les puces d'univers
  de la modale « Nouvelle Tier List » (32 px), les boutons du relevé de prix
  (28 px), « Chercher par titre » du scan (16 px), et sur la porte « Créer un
  compte avec une invitation » / « J'ai déjà un compte » (20 px) ;
- **le survol qui restait collé** : un écran tactile n'a pas de survol, il a
  un dernier élément touché, et le navigateur y laisse `:hover` jusqu'au
  toucher suivant - les deux règles maison d'index.css (fond et éclaircissement
  au survol) éclairaient donc chaque bouton après le tap, comme resté enfoncé.
  Elles passent sous `@media (hover: hover)`, comme les variantes `hover:` de
  Tailwind le font déjà ;
- **les plus petits textes** : 9 px sous le bouton Scan, 10 px sur les badges
  des tuiles, la tuile « ajouter un tome », le « +N » du calendrier et l'axe de
  la frise - remontés d'un point ;
- **encore des mots** : « 7.2 €/tome neuf » dans la fiche d'édition de
  l'analyse, « ANILIST » et « GOOGLE_BOOKS » en capitales dans les suggestions
  du Catalogue (`common/lib/sources` écrit AniList, Google Books,
  BoardGameGeek), « Renommer la série » et « efface la série » sur la fiche
  d'un jeu vidéo (« l'œuvre »), l'espace fine insécable de `fr-FR` que les
  polices de l'interface rendent invisible (« 1695,10 € » se lisait sans
  séparateur) remplacée par une insécable ordinaire ;
- **ce qui se tassait ou se coupait** : « Cette œuvre n'est classée nulle
  part » sur quatre lignes de deux mots à côté de son bouton ; le message du
  scan « Une source n'a pas répondu… » coupé derrière « Chercher par titre » ;
- **le visiteur** : la colonne « Personnel » de la fiche lui annonçait « Pas
  encore notée », « Aucune enregistrée », « Non classée » - rien à noter,
  personne. Elle disparaît hors compte.

**Tranché (même jour, « tranche toi-même »)** : sur la fiche, toucher un tome
possédé le retirait aussitôt - retrait réel de l'exemplaire, date d'acquisition
comprise, rattrapable six secondes par « Annuler ». L'ajout, lui, ne détruit
rien. Le retrait demande donc un second geste, sans boîte de dialogue : le
premier tap arme la tuile, qui pose la question sur place (« Retirer » /
« Garder »), le second retire, et « Annuler » reste. Toucher un autre tome
désarme. À la souris c'est un clic de plus ; au doigt c'est la différence
entre un geste voulu et un geste qui part en défilant. Cinq tests
(`GrilleVolumes.test.tsx`).

### Lot 149 — Le rendu : un système, pas des retouches

« Ça a changé visuellement ? Je veux vraiment un rendu hyper pro et moderne »
(2026-09-22, après le lot 148). Non, le lot 148 corrigeait des défauts sans
toucher au style. Et le style, lui, n'avait pas de système : cinquante boutons
primaires écrits de quatorze façons (`py-1.5`, `py-2`, `py-2.5`, `py-3`,
`rounded-lg`, `rounded-xl`, `rounded-[14px]`…), cent soixante-cinq
`rounded-lg` à côté de cent dix-sept `rounded-xl`, des champs de 36 px, vingt-
neuf « Chargement... » en gris, des états vides écrits à chaque fois autrement.
Aucun n'était faux ; ensemble ils faisaient une interface qui hésite - et c'est
l'hésitation qui se lit comme « pas pro ». L'identité (terracotta, Space
Grotesk et Inter, sombre chaud) ne bouge pas : c'est la cohérence qui manquait.

**Le système** (`index.css`, utilitaires Tailwind v4 nommés, chacun dit une
chose une fois) :

- **`btn-primaire` / `btn-secondaire` / `btn-discret` / `btn-danger`** :
  44 px, rayon 12, `font-semibold`, contraction de 2 % à la pression, état
  désactivé commun ; le primaire porte l'ombre teintée, le secondaire une
  surface, un filet (`ring-line`) et une ombre douce ;
- **`champ`** : 44 px, rayon 12, filet intérieur, anneau d'accent au focus,
  placeholder en `faint` ;
- **`barre-verre`** : les trois barres de navigation (en-tête mobile, en-tête
  desktop, barre du pouce) deviennent translucides et floutées, avec un filet
  `line` - le contenu passe dessous ;
- **`squelette`** et le composant `Squelette` (lignes, rail d'accueil, grille,
  liste, fiche) : la forme de ce qui vient, annoncée une fois aux lecteurs
  d'écran, à la place des « Chargement... » - vingt-quatre remplacés par
  signature, l'accueil reçoit deux rails, un rayon sa grille, la fiche sa
  jaquette et sa grille ;
- **`EtatVide`** : une pastille teintée avec l'icône, un titre en police de
  titrage, la phrase qui dit par où sortir, l'action - accueil (avec « Ouvrir
  le Catalogue »), rayon, Tier Lists, calendrier, historique d'analyses, et une
  forme compacte pour « Aucun résultat » du Catalogue ;
- **`compteur`** (chiffres tabulaires) et le respect de
  `prefers-reduced-motion`.

**Appliqué par signature de classes** (`systeme.mjs`, scratchpad) : un
`className` qui contient `bg-accent` + `text-accentInk` + une graisse est un
bouton primaire, `bg-surface(2)` + `text-textPrimary` + une hauteur un
secondaire, `focus:ring-2 focus:ring-accent` sans graisse un champ - 40, 23 et
42 remplacements dans cinquante-sept fichiers, en gardant les modificateurs de
mise en page (`w-full`, `shrink-0`, `self-start`…). Puis à la main : les
barres, les tuiles (filet + ombre + pression), les cartes (`border-line` au
lieu de `border-surface2`, invisible en sombre), les puces inactives (filet),
le message éphémère (filet), la pastille active de la barre desktop, les
boutons « Filtres » et « … » alignés sur le secondaire, la porte (lueur
d'accent en haut, mot-marque en 36 px avec « Core » en accent, champs et
bouton du système).

Vérifié : 423 tests web, 18 parcours Playwright, typecheck, lint, contraste
(116 combinaisons), build ; captures des écrans clés en sombre et en clair,
mobile et desktop, et le squelette de l'accueil sous une API ralentie.

### Lot 150 — Les conventions de commit et le numéro de version

Pas d'écran touché : le lot met d'accord les règles de commit et le numéro
affiché dans le pied de page, qui est déduit du type des commits
(`web/scripts/version.mjs`).

- **Portée facultative, absente par défaut** : le skill `commit` et `CLAUDE.md`
  écrivent `type: subject`. La liste de portées est supprimée (elle était longue
  à tenir à jour et le calcul de version ne lit que le type). L'historique
  mélangeait déjà des variantes (`sortie`/`sorties`, `nav`/`navigation`).
- **Règle de version écrite** : section « Numéro de version » dans
  `docs/DEPLOIEMENT.md` (`feat` = mineur, `!` ou `BREAKING CHANGE:` = majeur, le
  reste = patch ; départ au dernier tag `vX.Y.Z` ; tag posé après la
  publication ; échec volontaire sans tag). Les tags `version-379` à `381`
  restent en place, ignorés par le calcul.
- **À savoir** : un commit `docs:` déployé monte quand même le patch, donc le
  numéro lu sur le site. Le type se choisit avec soin.

- **Skills de lot** : `debut-de-lot` (cadrer, explorer, planifier, valider) est ajouté ;
  `fin-de-lot` gagne la revue de code et le push, qui déclenche le déploiement
  quand il part de `main`.

Vérifié : `node scripts/version.mjs` donne 1.32.5 avant et après, 10 tests de
`version.test.mjs` verts. Pas d'e2e ni de vérification en direct : ni `web/` ni
l'API n'ont changé.

### Lot 151 — Les README remis d'accord avec le code

Pas d'écran touché : seuls des `.md` bougent. Le README backend décrivait encore
l'ancien découpage par couches (`domain/`, `application/`, `infrastructure/`,
`api/`) alors que le code est un modulith (`core`, `manga`, `videogame`,
`boardgame`, `custom`). Un audit des quatre README contre le code a trouvé
d'autres écarts.

- **`backend/README.md`** : « Le projet » et « Architecture » décrivent les cinq
  modules, leurs frontières et les points d'extension ; la section sur les types
  devient « Types de collection dynamiques » (module `custom`) ; la liste des
  fournisseurs est complète ; la convention de langue est corrigée (code en
  anglais). Chiffres périmés retirés (69 fichiers, 92 routes, 3 types du MVP).
  Les guides BGG/IGDB/MAL et les sections « Comptes et session » et
  « L'isolation » sont gardés (d'autres documents y renvoient).
- **`README.md`** : flux de test web réécrit pour la navigation à trois entrées,
  Node 24, chemin de `CorsConfig`, fichiers compose `nas` et `e2e`, variables
  `GEMINI_*`, `GOOGLE_BOOKS_API_KEY`, `SESSION_COOKIE_SECURE`, scénario iOS marqué
  historique.
- **`web/README.md`** : « État actuel » réécrit (le scan caméra n'y était plus
  « pas construit »), liste des pages, scripts (`check:frontieres`, mise en garde
  sur `tsc --noEmit`), chiffre de tests retiré (il se périme à chaque lot).
- **`ios/README.md`** : titre, chemins (`cd ios`), zip du backend, « pas de JWT »,
  `Settings/`, scénario marqué historique.
- **`backend/CLAUDE.md`** : la phrase qui disait le README backend périmé est
  remplacée par un renvoi vers sa section « Architecture ».

Hors périmètre, signalé : `backend/requests.http` (en anglais, ne couvre que
l'ancien parcours de base) ; le dossier non suivi `ios/IozyCore/{Models,Networking,Features/`.

Vérifié : un script a contrôlé chaque chemin, fichier, script npm et variable
cités dans les quatre README (14 faux positifs examinés : routes, URL, types
MIME) ; les classes de test citées et les sections visées par `docs/` existent.
Pas d'e2e ni de vérification en direct : ni `web/` ni l'API n'ont changé. Le
scénario web du README racine n'a pas été rejoué à l'écran.

### Lot 152 — « Dernières sorties » : les 10 dernières, sans période, et un batch qui se souvient

Onglet Découvrir > Sorties. Le panneau montrait les 3 premières sorties des 3
mois à venir et restait vide en local : le batch de nuit (04h30) ne tourne pas
quand la machine est éteinte, et aucune œuvre n'était « suivie ».

- **Les 10 dernières, sans période** : `GET /api/insights/releases/latest?limit=10`
  (1 à 50). `ReleaseCalendarService.latest` ouvre la période en grand côté
  serveur (les sources ne s'en servent que comme filtre) ; la limite d'un an ne
  vaut plus que pour le calendrier à l'écran. Passé et futur mélangés, date
  décroissante, sorties « au mois » comprises (elles se rangent au 1er du mois).
  Côté web, un seul appel : plus de fenêtres par années.
- **Possessions et envies au calendrier** : une œuvre entre au calendrier si elle
  est suivie, possédée (possession active) ou voulue. C'est un revirement du lot
  de V35 (« seule l'œuvre suivie entre ») : tomes possédés et aucun suivi
  donnaient un calendrier vide. La relation affichée suit : Possédé, Envie
  (envie de l'œuvre entière) ou À acheter (suivie seulement). Textes de
  `/releases` et du panneau mis d'accord (« ta collection et tes envies »).
- **Le batch se souvient** : table `release_refresh_run` (migration V36, cœur,
  sans propriétaire). `ReleaseRefreshService` (cœur) lance les
  `ReleaseRefreshSource` (point d'extension ; `MangaReleaseRefresh` l'implémente),
  à 04h30 et sur demande, et enregistre chaque passage (début, fin, origine,
  séries à relire, relues, arrêt sur source muette, erreur). Un seul passage à la
  fois. `RELEASES_REFRESH_ENABLED=false` coupe seulement la nuit.
  `GET/POST /api/insights/releases/refresh` : état et lancement en arrière-plan
  (202, 409 si déjà en cours ; refusé au visiteur comme toute écriture).
- **Écran** : le panneau dit « Sorties mises à jour il y a 3 jours » (ou jamais),
  combien de séries restent à relire, et si une source s'est tue ; bouton
  « Mettre à jour maintenant », qui recharge le panneau à la fin du passage.
  Pas de rattrapage automatique au démarrage : on choisit de lancer ou non.
- **Densité** : variante `dense` de `ReleaseRow` (jaquette 40×28, filet fin, plus
  de carte) ; la liste passe sur deux colonnes dès 768 px (5 + 5), car les
  lignes pleine largeur laissaient un grand vide entre titre et relation.

Vérifié : 18 parcours e2e verts (`releases.spec.ts` étendu : l'œuvre est
seulement possédée, pas suivie ; le panneau dit « jamais mises à jour » puis le
bouton laisse une date). Mesure en direct sur la pile jetable (12 œuvres datées
de −200 à +40 jours plus une de 2099 et une au mois) : au bureau, 2 colonnes
de 5 lignes de 53 px, soit environ 265 px de haut ; sur mobile 390 px, une
colonne de 10 × 53 px, aucun débordement horizontal ; ordre décroissant ; thèmes
clair et sombre relus. Backend : tests du service de calendrier, du service de
rafraîchissement, de la persistance (Testcontainers), du contrat HTTP et
`ModulesTest`. Web : 429+ tests, `typecheck`, `check:frontieres`,
`check:contrast`, `build`.

Pièges : (1) l'API de la pile de dev tournait sur une image de deux semaines :
« No static resource api/insights/releases/latest » veut dire qu'il faut
`docker compose build iozycore-api` puis `up -d --no-deps --force-recreate
iozycore-api` (sessions perdues, V36 appliquée à la base de dev). (2) Playwright
1.63 demandait un Chromium absent : `npx playwright install chromium`. (3) Le
batch ne relit que 10 séries par passage : sur une grande collection, plusieurs
lancements manuels sont nécessaires, la ligne dit combien il en reste.

### Lot 153 — La validation photo s'enregistre à chaque tome, et se quitte quand on veut

Import de la bibliothèque depuis une photo (lot 147). Retour du propriétaire :
« ça me saoule de pas pouvoir finir l'étape de validation quand je le veux. Si ma
photo montre 80 mangas, je devrais faire les 80. Et il faut pas gérer ceux déjà
dans ma collection. » Puis : « je voudrais que ça enregistre à chaque fois que je
valide un tome, ça permet de quitter à tout moment ».

- **« C'est bien ça » écrit tout de suite** : ce seul tome part à
  `POST /api/shelf-import/apply` (même déduplication serveur que le
  récapitulatif), l'extrait suivant n'arrive qu'une fois le tome enregistré, et un
  échec laisse sur l'extrait avec « L'ajout a échoué : rien n'a été écrit ».
  « Écarter » n'écrit rien. C'est un revirement de la règle du lot 147 (« un écran
  qui relit avant d'écrire ») : la validation un par un EST la relecture. Le
  récapitulatif et sa relecture restent pour ce qui n'est pas encore décidé.
  Quitter la page ne perd rien : relire la même photo montre ces tomes comme
  « déjà possédés » (règle serveur du lot 147).
- **Les possédés ne se gèrent pas** : retirés des groupes, des pastilles et du
  compteur du récapitulatif, qui les compte en une phrase (« dont N déjà dans ta
  collection ignorés », « N ajoutés à l'instant »). Ils n'étaient déjà plus dans
  la validation. Limite connue : un tome possédé dont le numéro n'est pas lu, ou
  dont la série n'est pas rattachée au catalogue, ne peut pas être reconnu côté
  serveur et reste proposé.
- **Reprise au premier extrait non décidé** : le bouton du récapitulatif disait
  toujours « Valider un par un (N) » et repartait de 0. Il dit maintenant
  « Reprendre la validation (47 restants sur 60) » et reprend là où on s'était
  arrêté ; « Passer » laisse un extrait ouvert.
- **Une édition a toujours un nom** : plus de « Je ne sais pas ». Choix dans une
  liste déroulante (`ChoixEdition`), présélectionné quand il n'y a qu'un choix,
  vide sinon ; rien ne s'écrit pour une série qui n'est pas rattachée au catalogue
  tant que l'édition n'est pas choisie (la série rattachée garde l'édition que le
  catalogue résout). La liste d'une série nouvelle vient du catalogue et des
  sources (`useEditionsDesSeries` : mêmes appel et clé de cache que la fiche
  d'une œuvre, `searchVolumes`), **une série à la fois, celle de l'extrait en
  cours** — une recherche par série au récapitulatif ferait bloquer l'IP par la
  BnF. Aucune édition trouvée, ou source muette : le seul choix est « Édition
  standard ». Noms dédoublonnés sans casse ni accents (« Édition Originale » =
  « Édition originale »).
- **La mention lue sur la photo ne sert que de repli** : une tranche montre
  souvent l'éditeur (« Glénat »), que le moteur renvoie comme édition ; elle
  s'affichait à côté de la vraie (One Piece : « Glénat » + « Édition originale »
  pour une seule édition). Elle n'entre plus dans la liste que si le catalogue et
  les sources n'en connaissent aucune. Contrepartie : une vraie édition distincte
  lue sur la photo (« Masked ») n'est plus proposée quand le catalogue en connaît
  déjà une. Si le cas se présente, resserrer le prompt de lecture plutôt que
  d'ajouter un champ libre.
- **Contrôles natifs aux couleurs de l'app** : `color-scheme` suivait le système
  (`light dark`), pas le thème choisi dans l'app, donc la liste déroulante
  s'ouvrait en couleurs claires avec le texte clair de l'app. `html` = `light`,
  `html[data-theme="dark"]` = `dark`, et les `option` prennent la surface et le texte
  de l'app. Le réglage est global : les autres contrôles natifs (défilement,
  dates) suivent aussi le thème de l'app. La surbrillance de l'option survolée est
  dessinée par le navigateur ; si elle reste illisible, il faudra une liste
  dessinée par l'app.

Vérifié : `import-photo.spec.ts` étendu, 19 parcours e2e verts. Le nouveau parcours
fait lire la photo par une réponse simulée (la pile n'a pas de moteur) et laisse
tout le reste réel : la liste d'éditions (aucune clé de source, donc « Édition
standard » présélectionnée), l'écriture au clic (réponse `apply` : 1 tome ajouté,
édition « Édition standard »), puis, la page quittée sur le deuxième extrait, la
possession relue par `/api/ownerships` (1). Pile jetable détruite ensuite.
Web : 440 tests (dont reprise, échec d'écriture, numéro corrigé, édition à
choisir, liste unique avec éditeur lu et deux orthographes), mutations vérifiées
(reprise, possédés, présélection, repli, source muette, dédoublonnage),
`typecheck`, `lint` propre sur `import-photo`, `check:frontieres`,
`check:contrast`, `build`. Pas touché au backend. **Non vérifié** : la lecture avec
le vrai moteur (clé Gemini) et le rendu de la liste ouverte dans un vrai
navigateur — le navigateur de l'app ne compose aucune image. Piège rencontré :
dans un script Bash, les antislashs d'une expression régulière arrivent perdus
(`\p{M}` devient `p{M}`) ; écrire ces fichiers avec l'outil d'édition.


Revue du lot : deux défauts de correction trouvés et corrigés. (1) « Précédent » et « Passer » restaient actifs pendant l'enregistrement : un clic juste après « C'est bien ça » détachait le rappel, le tome était écrit mais pas marqué ; ils sont grisés tant que l'ajout est en route. (2) Quand seules les éditions manquaient, le récapitulatif disait « Rien de coché à ajouter » ; il dit « Choisis une édition pour ajouter ». 442 tests web.

### Lot 154 — Le mode visiteur consulte un catalogue, pas une collection vide

Test exploratoire du mode visiteur (agent-browser, 1440×900 puis 390×844) : cinq
défauts reproduits. Le fil conducteur : un visiteur n'a ni collection, ni envies,
ni lectures. La fiche le traitait comme un compte qui possède zéro tome.

- **ISBN trouvé, puis perdu** : le scan menait à `/apercu`, route réservée aux
  comptes ; le garde renvoyait aussitôt vers `/add`, sans un mot. `/apercu` sort
  de `accesInvite`. L'aperçu bascule déjà sur la fiche du catalogue quand le
  titre y existe ; sinon il s'affiche en lecture seule : pas de proposition de
  tomes (une recherche par édition chez les fournisseurs, qui ne sert qu'à
  ajouter), pas de phrase sur « ta collection », et pas de nouvelle recherche
  quand le candidat arrive avec la navigation.
- **Scan sous Manga seulement** : la recherche par code-barres ne connaît que
  les livres. Sous « Jeu vidéo », il partait avec le mauvais type et répondait
  « Aucune correspondance » pour un ISBN valide. Le libellé perd
  « (mangas uniquement) », devenu inutile.
- **Liste vide** : le catalogue dit maintenant « Aucune œuvre ne correspond à
  cette recherche. », « Aucune œuvre de ce type dans le catalogue. » ou « Aucune
  œuvre ne correspond à ces filtres. ». Le message n'apparaît qu'une fois la
  requête répondue pour le titre tapé (pas pendant le délai de frappe ni le
  chargement), et seulement quand aucune recherche externe ne parle déjà.
- **Fiche visiteur** : `GrilleVolumes` gagne un mode `consultation` (tuiles non
  grisées, pas de filtres Tous/Manquants/Possédés, aucun geste, « Tome N »), et
  `CartesEditions` un drapeau `consultation` (éditeur et nombre de tomes, pas de
  jauge ; « Nombre de tomes non renseigné » au lieu de « Détails à renseigner »).
  « Suivre cette édition », l'état « Possédée / Suivie » et la proposition de
  tomes d'une fiche sans tome sont masqués au visiteur.
- **Aide** : en visiteur, des questions sur l'œuvre, présentes seulement si la
  donnée existe (« Combien de tomes compte cette édition ? », « Cette série
  est-elle terminée ? », « Quelles éditions sont connues ? », « Qui est le
  mangaka ? »), calculées sur les mêmes tuiles et cartes que la page. Pour un
  compte, « Que me manque-t-il ? » avec un total inconnu répond les mêmes tomes
  que le filtre « Manquants » de la grille, au lieu de dire qu'il ne peut rien
  dire à côté d'un compteur.
- **Navigation** : le lien de retour vers le Catalogue s'appelle « Catalogue »
  (il disait « Recherche ») ; la page introuvable mène un visiteur « Retour au
  catalogue », vers `/add`.
- **Statut source** : `libelleStatutSerie` traduit à l'affichage les mots des
  trois sources (FINISHED → Terminée, RELEASING/Publishing → En cours, on_hiatus →
  En pause, discontinued → Arrêtée, not_yet_released → À paraître) ; la valeur
  stockée ne change pas. `isSeriesOngoing` lit aussi le RELEASING d'AniList,
  comme `SeriesStatus` côté serveur.
- **Aide sur mobile** : le bouton flottant couvrait le bas de la carte Source.
  Une marge en fin de fiche (mobile seulement), une cible de 44 px, et une
  position qui suit la zone de sécurité comme la barre du bas.

Vérifié en direct (visiteur, desktop et 390×844) : filtres, recherche trouvée et
vide, catégorie vide, ISBN 9782723488525 → aperçu conservé, rechargement direct de
l'aperçu, fiche, aide, retour, 404, thème, aucun débordement, aucune requête
d'écriture, aucune erreur console. Web : 460 tests, mutations vérifiées (scan
Manga, filtres en consultation, aide alignée), `typecheck`, `build`,
`check:contrast`, `check:frontieres` ; `lint` sans nouvel avertissement (19 déjà
présents). Pas touché au backend. **Non vérifié en direct** : la fiche d'un
compte connecté (aucun compte de test sur l'instance de dev) ; la règle de
l'aide est couverte par un test. e2e : `visite.spec.ts` réécrit pour la nouvelle
règle (trois tomes en consultation, aucun « manquant » ni « possédé », pas de
« J'ai le tome 2 », aide sur l'œuvre) ; le refus côté serveur (403) reste vérifié.
19 parcours verts sur 19 (sur `main`, avec la correction de `releases.spec.ts`
du lot 155, qui échouait sans lien avec ce lot).

Piège : sous Node 26, `localStorage` natif masque celui de jsdom et 38 tests
tombent avant même ce lot. `NODE_OPTIONS=--no-experimental-webstorage npm test`
rend la suite verte.

### Lot 155 — Le parcours « sorties » retrouve son titre de mois

`releases.spec.ts` échouait depuis le lot 152 : sur `/releases?mois=`, « Novembre
2026 » est à la fois le titre du mois de la grille (niveau 2) et un intertitre du
panneau « À venir » (niveau 3, sous son propre titre « À venir »). Le sélecteur
`getByRole('heading', { name })` trouvait donc deux titres.

**Décision : le test, pas l'écran.** Le plan des titres est juste : deux titres
de niveau 2 (le mois affiché, « À venir »), et sous « À venir » un niveau 3 par
mois, dans un `aside` nommé. Un lecteur d'écran qui parcourt les titres entend
deux fois « Novembre 2026 », mais à deux niveaux et dans deux zones différentes,
ce qui est le comportement attendu. Retirer les intertitres du panneau lui
ferait perdre sa navigation par mois. Le sélecteur demande maintenant le niveau
2, comme le fait déjà la ligne suivante pour le jour (niveau 3).

**Vérification** : e2e 19 parcours verts sur 19, `typecheck` propre, `lint` sans
nouvel avertissement (19 déjà présents), 460 tests unitaires verts (avec
`NODE_OPTIONS=--no-experimental-webstorage`). Aucun code de l'app touché.

### Lot 156 — Un tome scanné rejoint sa série

Trouvé par un test exploratoire sur la pile e2e : sur `/scan`, l'ISBN
9782723488525 puis « Ajouter à ma collection » créait une œuvre « One Piece -
Édition originale Tome 01 », avec un tome 1 en édition « Shônen Manga ». Le tome 2
aurait créé une autre série. Open Library décrit **un tome** : son titre est
celui du tome, et sa liste d'éditeurs commence par le label de collection
(« Shônen Manga », puis « GLENAT », « Glénat Manga »). Le même titre partait
aussi vers l'aperçu (`/apercu?titre=…`) et vers la recherche « déjà connu ».

**Décision : le backend lit le titre du livre, une seule fois.** Les deux
fournisseurs ISBN (Google Books, Open Library) passent par `IsbnBookTitle`, qui
applique les règles de `ListingTextParser`, déjà utilisées pour les codes-barres
d'une photo de pile et le titre d'une annonce. Le candidat garde la série comme
titre (« One Piece ») et dit à part, dans `volume`, le tome décrit : titre de la
source, numéro (1), édition nommée dans le titre telle qu'elle est écrite
(« Édition originale », pas « Originale Edition »). `volume` est hors des
`attributes`, car ceux-ci sont copiés sur la fiche de l'œuvre : un numéro de
tome y aurait atterri sur la série.

- Un nom fait **seulement** de mots de collection (shōnen, seinen, shōjo, josei,
  kodomo, manga, collection) n'est ni un éditeur ni une édition : on prend le
  premier éditeur qui n'en est pas un. « Glénat Manga » reste un éditeur.
- Pas de numéro dans le titre : pas de numéro. Plusieurs numéros (un coffret) :
  pas de numéro non plus. Un titre que les règles videraient reste tel quel.
- Le scan lit `volume.number` et `volume.edition` (repli sur l'éditeur comme
  avant). L'ajout rapide déduplique déjà par titre : le tome rejoint la série
  « One Piece » si elle existe.
- La photo de pile reçoit toujours le titre de la source : c'est là qu'elle
  relit le numéro.

**Vérification** : un test Open Library sur la vraie réponse de cet ISBN (série,
numéro, édition, éditeur), un test de `ScanPage` (l'ajout envoie « One Piece »,
tome 1, « Édition originale » ; deux mutations attrapées). Backend : 1220 tests
verts. Web : 461 tests verts, `typecheck` propre, `lint` sans nouvel
avertissement (19 déjà présents). e2e : 19 parcours verts. En direct sur la pile
e2e (API :8090) : l'ISBN du tome 1 puis celui de « One Piece, tome 3 » donnent une
seule œuvre « One Piece » avec « Tome 1 — Édition originale » et « Tome 3 —
Glénat » ; l'écran `/scan` affiche « One Piece », « Tome 1 · Édition originale »
et « Déjà connu d'IozyCore ». Pile jetable, laissée en place.

### Lot 157 — Le résultat d'une analyse d'achat ne dit plus qu'une chose sur le prix

Test exploratoire du 2026-10-13 : un compte possède Pluto 1 à 6 sur 8 (édition
« Standard », prix neuf connu), l'annonce saisie à la main vend les tomes 7 et 8
pour 12 € plus 4 € de port, sans aucun prix relevé. Le même écran disait :
« Utile pour toi — prix impossible à situer » et « Référence insuffisante »,
un badge « Cher · 39/100 » avec « Confiance Haute », « Le prix demandé se situe
déjà dans une fourchette correcte », puis « 2/8 volumes · 6 manquants » et
« 6/8 tomes manquants pour compléter cette édition » pour un lot qui complète
justement l'édition. Et le port tapé par l'utilisateur s'affichait « 4,00 € estimés ».

**D'où venait chaque phrase.** Trois calculs jugeaient le prix, chacun sur sa
source : la section Prix sur les seuls prix relevés comparables
(`MarketReference`), la négociation sur une valeur estimée (prix neuf décoté,
ou estimation IA), le badge sur la note globale du moteur (`VerdictScorer`),
dont les libellés « Prix correct » et « Cher » sont des mots de prix alors que la
note mêle prix, état, édition et complétude. La complétude, elle, ne comptait
que les tomes du lot : 39/100 venait surtout de ces « 6 manquants » et de leur
coût pour compléter.

**Décision : la section Prix est le seul juge du prix.** Les estimations restent
utiles, mais elles ne prononcent plus de verdict.

- **Négociation** (`NegotiationEngine`) : sans référence utilisable, les trois
  montants restent (offre, cible, maximum), avec une seule phrase qui dit leur
  base : « un repère pour négocier, pas un avis sur le prix demandé ». Plus de
  « fourchette correcte », plus de « passer l'annonce » tirés d'un prix neuf.
  Conséquence voulue : sans référence, le moteur ne rabaisse plus la note en
  « Cher » sur la foi d'une estimation ; l'écart à la valeur estimée reste
  compté dans la note par son propre critère.
- **Note globale** : quand l'évaluation personnalisée existe, l'écran affiche
  « Note globale 53/100 · prix, état, édition et complétude réunis », sans mot de
  prix. Une analyse ancienne sans évaluation garde son badge : c'était son seul
  verdict. L'historique (liste) garde aussi ses badges.
- **Confiance** : plafonnée à « Moyenne » tant qu'aucun prix comparable n'est
  relevé. Dix critères calculés ne sont pas dix critères connus.
- **Complétude** : comptée sur ce que l'utilisateur tiendrait après l'achat, le
  lot plus ses tomes déjà possédés. La ligne dit « Édition complète avec ce lot
  (2 dans le lot + 6 déjà possédés) », ou « 5/8 volumes avec ce lot et ta
  collection · 3 manquants » ; l'avertissement ajoute « en comptant ceux que tu
  possèdes ». Les critères complétude et coût pour compléter de la note lisent
  le même calcul. Une analyse enregistrée avant ce lot s'affiche comme avant.
- **Port saisi** : « 4,00 € (montant saisi) » au lieu de « estimés ».
- Au passage, la fin anglaise « cost unknown » de l'avertissement de complétude
  devient « coût inconnu ».

**Vérification** : en direct sur une pile e2e à part (API :8091, web :5175, la
pile :8090 servait à une autre session), même scénario : un seul verdict de prix
(« Référence insuffisante »), note 53/100 confiance moyenne, phrase de
négociation neutre, « Édition complète avec ce lot (2 dans le lot + 6 déjà
possédés) », port « 4,00 € (montant saisi) ». `market_price_observation` : 0
avant, 0 après ; pile détruite ensuite. Tests : 5 nouveaux tests web (4 tombent
sur l'ancien code), 3 tests moteur ; 465 tests unitaires verts (avec
`NODE_OPTIONS=--no-experimental-webstorage`), `typecheck` propre, `lint` sans
nouvel avertissement (19 déjà présents), suite backend complète verte.

### Lot 158 — Douze petits défauts du test exploratoire du 13 octobre

Le parcours complet à l'agent-browser (bureau et 390×844) a relevé douze défauts
visibles, chacun petit. Ce lot les corrige tous ; deux plus gros (le scan ISBN qui
crée une série par tome, les verdicts de l'analyse d'achat) ont leur propre lot.

- **Profil, « Titres »** : le chiffre était `totalEntities`, la taille du
  catalogue **partagé** (14), à côté de la valeur du compte (13 œuvres dans Ma
  collection). Il s'appelle maintenant « Œuvres au catalogue », comme sur l'écran
  Statistiques. Afficher les titres du compte demanderait un champ de plus côté
  serveur ; le nom juste suffit.
- **Suppression bloquée** : le message du serveur montrait l'identifiant et des
  mots anglais (« 6 ownership(s) »). Il dit maintenant « Impossible de supprimer
  cette fiche : elle a encore 6 exemplaires, 1 expérience et 1 édition. », sans
  nommer ce qui vaut zéro. Même forme pour un tome.
- **Mode Éditer, colonne SOURCE** : les six champs n'avaient pas de nom
  accessible, et le premier libellé était la clé brute « malId ». Chaque champ
  porte le libellé de sa ligne ; « malId » devient « Identifiant MyAnimeList »
  (et « Identifiant IGDB », « Identifiant BGG »).
- **Import BGG** : BGG répond 200 avec `<errors>` pour un pseudo inconnu, lu
  comme une collection vide (« 0 créé(s) … sur 0 trouvé(s) »). Le serveur en fait
  une erreur claire (« Ce pseudo n'existe pas sur BoardGameGeek. ») ; une vraie
  collection vide se dit « aucun jeu marqué « possédé » sur ce compte », et le
  compte final s'écrit en français (« 2 jeux ajoutés, 1 déjà présent »).
- **Découvrir, suggestions** : un fournisseur en panne renvoie une liste vide,
  comme « rien trouvé ». Le serveur ne sait pas encore les distinguer : le
  panneau nomme donc les deux causes (« soit rien ne donne de piste, soit la
  source n'a pas répondu ») et propose « Réessayer ». Distinguer vraiment les deux
  demande de changer le contrat `DiscoverySource` dans le cœur et les trois
  univers : c'est une suite, pas ce lot.
- **Aide « Où en suis-je ? »** : elle renvoyait vers « Expériences », dans « Mon
  suivi », qui n'existe plus. Elle dit « avec « Éditer », en haut de la fiche ».
- **Note moyenne** : « 7.0/10 » devient « 7,0/10 » (`formaterDecimal`).
- **Jaquettes manquantes** : après une panne, le compte était remis au total,
  d'où « 9/9 séries traitées, réessaie plus tard pour les autres ». Il ne compte
  que les séries finies avant la panne : « Le fournisseur a cessé de répondre
  après 8 séries sur 9 : réessaie plus tard pour l'autre. »
- **Mise à jour des sorties** : l'interrogation toutes les 2 s s'arrêtait quand
  l'onglet perdait le focus (`refetchIntervalInBackground` vaut faux par défaut),
  et la ligne restait sur « en cours » jusqu'au rechargement. Elle continue
  maintenant en arrière-plan, seulement pendant une passe.
- **/scan** : un lien de retour vers le Catalogue, comme `/import-bgg` et
  `/import-photo`.
- **Tutoiement** : « puis vous confirmez » et trois autres « vous » (analyse
  d'annonce, envies) passent au « tu ». Un test lit toutes les sources à la
  recherche de « vous », « votre », « vos », sauf le message écrit au vendeur.
- **Valeur par type** : un type sans aucun prix connu affichait « 0,00 € (0/1) ».
  Il dit « prix neuf inconnu (1 possession) ».
- **Tier list sur mobile** : le titre d'une tuile sans jaquette était coupé au
  milieu d'un mot par le bord. Il se coupe dans les mots si besoin et finit par
  des points de suspension (5 lignes au plus) ; le titre complet reste dans le
  nom du bouton.

**Vérification** : web 71 fichiers de tests verts (`NODE_OPTIONS=--no-experimental-webstorage`),
mutations vérifiées sur six règles, `typecheck` propre, `lint` sans avertissement
dans les fichiers du lot. Serveur : suite complète verte (1 222 tests). e2e : 19
parcours sur 19 (`suggestions.spec.ts` suit la nouvelle phrase). En direct sur la
pile e2e (web :5174) : message de suppression (409), héros du Profil, noms des six
champs SOURCE, aide sans lecture, note « 7,5/10 », lien retour de `/scan`, aucun
« vous » sur l'analyse d'annonce, valeur par type, pseudo BGG inconnu (vrai appel
à BGG), tuile de tier list à 390 px sans débordement. **Pas vu en direct** : une
longue passe de sorties (elle finit en 30 ms sur la pile e2e) et la panne du
fournisseur de jaquettes ; les deux sont couverts par un test qui échouait avant
la correction. Pile jetable démontée ensuite.

### Lot 159 — Découvrir distingue « la source n'a pas répondu » de « rien à proposer »

Suite du lot 158. Un fournisseur en panne renvoyait une liste vide, comme « rien
trouvé », et `GET /api/insights/discover` renvoyait une liste nue : le panneau
Découvertes devait nommer les deux causes à la fois. Le serveur dit maintenant
laquelle.

- **Point d'extension** : `DiscoverySource.discover` renvoie un `Discovery`
  (cœur) : les suggestions, `sourceAnswered` (faux dès qu'un appel à la source
  est resté sans réponse) et `emptyReason` quand l'univers n'a rien eu à
  demander : `NOTHING_OWNED`, `NO_RATED_WORK`, `NO_KNOWN_AUTHOR`,
  `NOT_LINKED_TO_SOURCE`. Les univers dépendent toujours du cœur seul
  (`ModulesTest` vert).
- **Réponse HTTP** : `{ candidates, sourceAnswered, emptyReason }` au lieu d'une
  liste. Seul le web la lit (iOS est hors service).
- **Manga** : `MetadataProvider` gagne `searchOrThrow`, qui lève
  `SourceUnavailableException` au lieu de rendre une liste vide. Jikan,
  MyAnimeList, AniList et la recherche par titre de Google Books l'implémentent ;
  leur `search` garde son comportement (liste vide et `WARN`). Une recherche par
  auteur compte comme répondue si un fournisseur a répondu, même à vide. Le
  cache d'une demi-heure ne garde qu'un résultat non vide **et complet**.
- **Jeux vidéo et jeux de société** : `IgdbSimilarGamesFetcher`,
  `BggThingFetcher` et `BggHotListFetcher` (utilisés seulement par Découvrir)
  lèvent `SourceUnavailableException` sur une panne. Un jeu sans réponse est
  sauté et le résultat le dit. Sans liste « hot » de BGG, rien n'est proposable.
- **Panneau** : liste vide et source muette → « Manga : la source n'a pas
  répondu. » avec « Réessayer ». Liste vide et source qui a répondu → « Manga :
  rien à proposer. » suivi de la raison (« Aucune œuvre notée : note celles que
  tu aimes, leurs auteurs serviront de piste. », etc.), sans bouton. Liste non
  vide mais incomplète → « Liste incomplète : la source n'a pas toujours
  répondu. » avec « Réessayer ».

**Vérification** : serveur, suite complète verte (1 238 tests), dont 22 tests de
découverte sans réseau (faux écrits à la main, nouveau `BoardGameDiscoveryTest`).
Web : 71 fichiers de tests verts (`NODE_OPTIONS=--no-experimental-webstorage`),
dont les deux phrases et la liste incomplète ; `typecheck` propre ; `lint` sans
avertissement dans les fichiers du lot. e2e : `suggestions.spec.ts` vert sur la
vraie API (aucune note sur le compte e2e → « rien à proposer », raison
`NO_RATED_WORK`, aucune annonce de panne).

### Lot 160 — Un jeu de société ajouté reçoit sa jaquette et ses détails BGG

Vu en semant des données de test : tout jeu de société arrivait sans jaquette.
La recherche BGG (`/xmlapi2/search`) ne donne qu'un identifiant, un titre et une
année. Carcassonne ajouté depuis la recherche n'avait que `bggId: 822` et
`yearPublished: 2000`. Le reste (image, joueurs, durée, auteurs) demande un
second appel par jeu à `/xmlapi2/thing`, que seul Découvrir faisait.

- **Point d'extension** : `MetadataProvider.details(attributes)` (cœur), vide
  par défaut. La source retrouve son propre identifiant dans les attributs
  (`bggId` pour BGG) et rend des clés d'attributs. `MetadataDetailsService` les
  demande aux sources du type ; une source muette ne donne rien (`WARN`) et
  n'interrompt jamais l'ajout. Ce qui est déjà dans les attributs l'emporte
  toujours : un détail ne remplit qu'une clé absente.
- **Quand** : une fois par jeu ajouté (`POST /entities/quick-add`,
  `POST /wishlist` pour une œuvre sans fiche), à l'ouverture de l'aperçu et sur
  « Recharger depuis la source ». Jamais pour chaque résultat de recherche : ce
  serait dix appels par frappe. L'appel se fait avant la transaction, pour
  qu'une source lente ne tienne pas une connexion à la base.
- **BGG** : `BggThingFetcher.fetchThing` lit l'image (la grande, pas la
  vignette 200×150), les joueurs, la durée et les auteurs. Les réponses sont
  gardées un jour, pas les silences : aperçu, ajout puis rechargement coûtent un
  seul appel. Découvrir profite du même cache. Un champ que BGG laisse à `0` ou
  un auteur `(Uncredited)` ne compte pas comme une réponse. L'absence de jeton
  (`bgg.application-token`) est signalée une fois au premier appel.
- **Clés** : la jaquette sous `coverImageUrl`, la clé commune que lisent la
  collection, les envies et la page de partage. Les joueurs et la durée sous les
  clés que le type déclarait déjà sans que rien ne les remplisse : `minPlayers`,
  `maxPlayers`, `averageDurationMinutes`. Les auteurs sous `designers`, repris
  comme ligne « Auteur » de la fiche et de l'aperçu.
- **Route** : `GET /api/metadata/details?entityTypeId=…&bggId=822`. Elle répond
  `{}` quand la source n'a rien de plus ou s'est tue : l'écran garde le résultat
  de la recherche. En `GET`, elle reste ouverte au visiteur, en lecture seule.
- **Web** : l'aperçu demande les détails de l'œuvre ouverte et les montre ;
  « Recharger depuis la source » complète le candidat trouvé avant de calculer
  ce qu'il faut écrire. Les règles de rechargement ne changent pas : la jaquette
  ne s'écrit que si elle manque, les champs saisis à la main restent intacts.
  Libellés français des nouvelles clés dans l'inspecteur.

**Hors lot** : l'import d'une collection BGG ne passe pas par ces routes et
n'appelle pas `/thing` pour chaque jeu importé (des centaines d'appels d'un
coup). La réponse de `/collection` contient déjà l'image : la lire serait le
bon chemin.

**Vérification** : serveur, suite complète verte (1 254 tests), dont des tests
de contrat HTTP sans réseau (faux fournisseur) pour l'ajout, l'envie, la source
muette et la priorité des attributs déjà fournis. Web : 486 tests verts,
`typecheck` propre, `lint` sans avertissement dans les fichiers du lot. En
direct, sur une pile jetable (base vide, port 8095, vrai jeton BGG) ensuite
supprimée : la recherche « Carcassonne » rend 10 résultats sans appel `/thing` ;
l'ajout donne jaquette, 2 à 5 joueurs, 45 min et Klaus-Jürgen Wrede ; Azul ajouté
en envie reçoit les siens ; l'aperçu fait un seul appel `/details` et affiche
l'auteur ; sur un Catan privé de ses détails, « Recharger depuis la source »
annonce « 5 informations mises à jour » et rend jaquette, joueurs, durée et
auteur.

### Lot 161 — Un jeu importé depuis BGG reçoit sa jaquette sans appel par jeu

Suite du lot 160, resté « hors lot » : l'import d'une collection BGG créait des
jeux sans jaquette. Appeler `/xmlapi2/thing` pour chaque jeu importé ferait des
centaines d'appels d'un coup. Or la réponse de `/xmlapi2/collection` contient
déjà l'image de chaque jeu.

- **Lecture** : `BggCollectionFetcher` lit `<image>` (la grande, pas
  `<thumbnail>`). La requête passe à `stats=1` : chaque jeu porte alors
  `<stats minplayers maxplayers playingtime>`, lus au passage. Toujours un seul
  appel pour toute la collection. Un champ que BGG laisse à `0` ne compte pas.
- **Clés** : les mêmes que le lot 160, pour qu'un jeu importé ressemble à un jeu
  ajouté à la main : `coverImageUrl`, `minPlayers`, `maxPlayers`,
  `averageDurationMinutes`, en plus de `bggId` et `yearPublished`.
- **Sans image** : le jeu est importé quand même, sans ces clés. Aucun échec
  d'import n'en dépend.
- **Réimport** : une fiche déjà présente ne reçoit que les clés qui lui
  manquent (règle existante de `CatalogEntityResolver`). Réimporter la même
  collection donne donc une jaquette aux jeux importés avant ce lot, sans
  toucher à ce qui a été saisi à la main.
- `BggCollectionItem` gagne ces champs ; un constructeur à trois arguments reste
  pour la liste « hot », qui n'a ni image ni statistiques.

**Vérification** : serveur, suite complète verte (1 257 tests), dont la lecture
d'une réponse `/collection` inline (image, joueurs, durée ; jeu sans image ni
statistiques gardé avec des champs vides), l'import qui range la jaquette sous
`coverImageUrl` et importe un jeu sans image, et le réimport qui complète la
jaquette d'un jeu existant. Pas de vérification en direct contre BGG dans ce
lot.

### Lot 162 — Cinq corrections issues de la revue UI/UX du 2026-10-13

Une revue d'ensemble, faite en direct sur l'instance locale (connexion, mode
visiteur, Ma collection, fiche, Découvrir ; bureau 1280 px et mobile 375 px,
thèmes clair et sombre), a donné cinq priorités. Un commit par point.

1. **Tuiles de tomes** (`GrilleVolumes`). Sans jaquette, un tome possédé et un
   tome manquant étaient deux blocs gris. Possédé : tuile pleine (`surface2`),
   chiffre `textPrimary`. Manquant : emplacement vide à bord pointillé, chiffre
   `faint`. Voulu : pointillé `accent`, chiffre `accentText`. Le chiffre blanc
   à 90 % sur `handle` tombait à environ 1,6:1 en thème clair ; il passe à
   environ 14:1. Seule la jaquette d'un tome manquant est encore atténuée, plus
   la tuile entière. `check:contrast` ne voyait pas le défaut : il ne teste pas
   les couleurs semi-transparentes.
2. **Barre de Ma collection** (`BarreVues`, `CollectionFilters`, `ShelfPage`,
   `CategoryPage`). Huit contrôles sur trois lignes, environ 40 % d'un écran de
   téléphone avant la première jaquette. Il reste le segment Tout / Possédés /
   Suivies / Envies, « Affichage » et « ⋯ ». Grouper et Trier passent en tête
   du panneau, renommé « Affichage » ; « Valeur de la collection » passe dans
   le menu « ⋯ ». Le bouton du panneau devient « Effacer les filtres » : il
   portait le même nom que celui de l'écran vide.
3. **Fiche** (`InspecteurFiche`, `FicheHero`, `EntityDetailPage`). En lecture,
   la colonne Personnel ne montre que les relevés qui ont une valeur ; sans
   aucun, une phrase et un bouton qui ouvre le mode édition. La colonne Source
   devient une ligne repliée « Détails techniques » ; en mode édition, elle
   redevient une colonne ouverte. « Évaluer » devient un bouton secondaire,
   « Évaluer une annonce ».
4. **Découvrir** (`DiscoverTierPreview`, `DiscoverySection`,
   `ReleaseRefreshLine`). Une carte d'univers n'apparaît que si quelque chose
   y est classé : « Rien de classé » ne se répète plus trois fois. Le panneau
   Tier Lists gagne un en-tête et « Tout voir », comme ses voisins (Découvrir
   ne menait pas à `/tier-lists`). Les découvertes en attente deviennent une
   carte avec son bouton. La ligne des sorties dit « Les sources de sorties
   n'ont pas encore été consultées » : l'ancienne phrase contredisait une
   sortie listée juste dessous. L'ordre de la page ne change pas (choix
   documenté dans `DiscoverPage`).
5. **Accrocs** (`navItems`, `TabBar`, `DesktopHeader`, `AideFlottante`). En
   visiteur, l'onglet Catalogue s'allume sur une fiche ; les deux barres lisent
   une seule fonction, `destinationsPour`. Le bouton « Aide » est un rond de
   44 px sur téléphone (le mot reste lu par les lecteurs d'écran), et la fiche
   lui garde de la place en bas à toutes les largeurs.

**Constats de la revue écartés à la vérification** : les lignes du catalogue
et le logo ont bien un nom accessible (l'outil de lecture le tronquait), et les
jaquettes « cassées » étaient en cours de chargement.

**Hors lot** : la carte d'édition affiche encore « Détails à renseigner » avec
une jauge vide alors que des tomes sont possédés. Et sous Node 26, 38 tests web
échouent avant ce lot : le `localStorage` propre à Node masque celui de jsdom.
Contournement : `NODE_OPTIONS=--no-experimental-webstorage npm test`.

**Vérification** : web, 491 tests verts avec ce contournement (dont de
nouveaux tests pour le regroupement dans le panneau, la Source repliée et
l'onglet du visiteur ; mutation vérifiée sur ce dernier), `typecheck` propre,
`lint` sans nouvel avertissement, `check:contrast` et `check:frontieres` verts.
En direct sur l'instance locale, en lecture seule (thème et regroupement remis
comme avant) : Berserk et Monster en clair et en sombre, Ma collection et
Découvrir à 1280 px et 375 px, sans débordement horizontal. L'onglet du
visiteur n'a été vérifié que par test. Pas de test e2e lancé.

### Lot 163 — Le cache durable des tomes se périme

Défaut : une ligne de `volume_search_cache` écrite une fois était servie pour
toujours, même après un changement de fournisseur ou de parseur. Chaque
correction demandait une migration qui vidait la table (V33, V34) ou des lignes
supprimées à la main. Ça contredisait « ne jamais montrer un chiffre qu'on ne
croit pas ».

- **Une ligne a un âge et une version**. `fetched_at` existait depuis V3 ; V37
  ajoute `chain_version`. `TomeSearchService` ne sert une ligne que si elle a
  moins de **30 jours** et qu'elle a été écrite par la chaîne actuelle
  (`CHAIN_VERSION`, 1). Sinon les fournisseurs sont relus. Les 30 jours : la passe
  de nuit relit déjà les séries en cours au bout de 7 jours (lot 146), les
  30 jours rattrapent le reste pour environ une recherche par série et par mois.
- **Changer la chaîne = augmenter `CHAIN_VERSION`**, plus de migration qui vide la
  table. Les lignes d'avant V37 ont la version 0 : chacune est relue à la
  prochaine ouverture de sa série.
- **Une ligne périmée n'est jamais resservie.** Si les fournisseurs se taisent,
  la réponse est vide avec le drapeau « réessaie plus tard » (`providerUnavailable`,
  `quotaExceeded` côté API), comme pour une série jamais cherchée. Le brief
  demandait de lever `SourceUnavailableException` ; rien ne l'attrape au-dessus du
  service, ce serait une 500 et une panne ferait échouer la recherche. Le drapeau
  existant dit la même chose sans casser l'écran.
- Une ligne périmée compte comme « on ne sait pas » pour la mention « aucune
  édition française » (`isVolumeSearchKnownEmpty`).
- **Recherche approfondie** : sans base fraîche, elle relance d'abord la recherche
  rapide (avec `totalVolumes`, donc avec les sondes du lot 125), sinon la ligne ne
  garderait que les éditions rares pendant 30 jours. Elle n'écrit plus de ligne
  durable sans auteur (règle du lot 126, qu'elle oubliait).

Vérifié : test rouge d'abord (une ligne de 31 jours servie sans appel), puis
`TomeSearchServiceTest` (21), `ModulesTest`, suite backend complète (1223 verts)
et 19 parcours e2e. En direct sur la pile e2e jetable : V37 appliquée (colonne à
0 par défaut), trois lignes semées ; la fraîche est servie telle quelle, celle de
31 jours et celle de version 0 sont refusées (`quotaExceeded: true`, la pile n'a
pas de clé) et restent intactes en base. Pile détruite ensuite (`down -v`).

Pas vérifié : la relecture réussie avec une vraie clé (couverte par les tests
unitaires seulement), V37 sur une base qui a des données réelles.

Laissé de côté, à reprendre si besoin :
- le calendrier (`MangaReleases`) lit `volume_search_cache` sans regarder l'âge
  ni la version : il peut montrer des dates d'une ligne que la fiche refuse ;
- la passe de nuit choisit par `fetched_at` seul, sans priorité aux lignes d'une
  ancienne version ;
- après le déploiement, toutes les lignes sont en version 0 : la mention
  « aucune édition française » disparaît jusqu'à ce que la série soit rouverte ;
- pendant une panne, une ligne périmée relance les fournisseurs à chaque
  ouverture (un résultat vide n'entre pas dans le cache partiel d'une heure) ;
- le cache mémoire de 24 h peut prolonger une ligne lue à 29 jours jusqu'à
  31 jours.


### Lot 164 — Les contrôleurs n'appellent plus de dépôt

Chaque contrôleur appelle un cas d'usage (`application/` du module) ; `LayersTest`
tient la règle. Lombok hors domaine. Doubles de test partagés dans `core/testing`.

Vérifié : suite backend (1305), 17 parcours e2e, erreurs 400/404/409 lues sur la
pile jetable.

À reprendre : `releases.spec.ts` et `suggestions.spec.ts` échouent, déjà sur
`main` ; les paquets `manga/deals` et `core/insights` mélangent encore domaine et
services.


### Lot 165 — Le client web lit la charte IozyKit

Les couleurs, ombres et polices des deux thèmes viennent du dépôt voisin
IozyKit, copié dans `web/vendor/iozykit/` par `npm run kit:sync` (`VERSION`
note le commit copié, 2fe29b8). `index.css` n'a plus de valeur de charte : le
bloc `@theme inline` relie les noms de l'app (`bg-surface`, `text-textDim`…)
aux variables `--iozy-*`, et seuls les rôles que le kit n'a pas (univers,
rangs, voiles) gardent leurs deux thèmes sur place. Les trois CSS du kit entrent
dans les couches Tailwind (`theme`, `base`, `components`) : hors couche, le
`h1 { font-weight: 700 }` du kit l'emporterait sur `font-semibold` de chaque
titre. Les règles que le kit apporte (curseur, survol par luminosité, anneau de
focus, `select option`, `prefers-reduced-motion`) quittent `index.css`.
`index.html` part en `data-theme="dark"` pour ne pas voir le clair avant le
premier script. `check:contrast` résout les alias via `tokens.json` du kit.

Les 30 valeurs (26 couleurs, 4 ombres) étaient déjà identiques au kit dans les
deux thèmes : rien ne change à l'écran. Retirés faute de consommateur : le
miroir `colors` de `tokens.ts`, `--color-violet`, `--color-pink`. Ajouté :
Inter 700, graisse que le kit demande. Corrigé au passage : l'anneau de focus
ne ramenait plus un bouton arrondi à 4 px de rayon (règle passée en `@layer base`).

Vérifié : `npm test`, `typecheck`, `lint`, `check:contrast` (116 paires et
6 avatars), `build` ; les deux thèmes dans le navigateur de l'app.

À reprendre : les `meta theme-color` d'`index.html` et le manifeste gardent
leurs couleurs en dur (pas de variable CSS possible là) ; le README du kit note
encore IozyCore « à faire ».


### Lot 166 — La charte IozyKit devient une dépendance épinglée

Le kit est public : la copie `web/vendor/iozykit/` et `npm run kit:sync`
disparaissent. `package.json` déclare `iozykit` en dépendance git épinglée sur
le commit 2fe29b8 (`github:RomainCharpentier/IozyKit#<sha>`) ; le commit
installé se lit dans `package-lock.json`, qui tient le rôle de `VERSION`.
`index.css` importe `iozykit/css/{tokens,base,components}.css` dans les mêmes
couches Tailwind (Tailwind v4 résout un paquet de `node_modules`), et
`check:contrast` lit `node_modules/iozykit/tokens.json`. Mettre le kit à jour :
avancer le sha dans `package.json`, puis `npm install`.

Le Dockerfile garde `node:24-alpine`, qui n'a pas git : avec le commit épinglé
dans le lockfile, `npm ci` télécharge l'archive GitHub du commit sans appeler
git (image construite pour le vérifier, les deux thèmes du kit dans le CSS
servi). Rien ne change à l'écran.

Vérifié : `npm test` (491), `typecheck`, `lint`, `check:contrast` (116 paires et
6 avatars), `build`, `docker build` de `web/`.

À reprendre : `check:deploiement` n'a pas tourné (il veut l'API derrière nginx ;
seul un commentaire du Dockerfile change) ; IozyPlay garde sa copie du kit et
son script de synchronisation ; le README du kit note encore IozyCore « à faire ».

### Lot 167 — Les deux parcours e2e de Découvrir repassent

Rouges depuis le 13 octobre (5e77bc09) : le panneau Tier Lists avait gagné un
bouton « Tout voir » placé avant celui des opportunités, et le parcours
suggestions cliquait le premier bouton de ce nom ; la ligne de mise à jour des
sorties avait changé de phrase, et le parcours sorties attendait l'ancienne.

Les deux boutons deviennent des liens, comme celui du panneau des sorties : ils
ne font qu'aller quelque part. Chaque parcours cherche « Tout voir » sous le
titre de son panneau, et le parcours sorties lit la phrase actuelle.

Vérifié : `npm test` (491), `typecheck`, `lint`, `test:e2e` (19).

### Lot 168 — Le lint ne dit plus rien

`web/CLAUDE.md` promettait un lint muet ; `main` affichait dix-huit
avertissements des règles React (refs lues au rendu, horloge lue au rendu,
`setState` synchrone dans un effet). Chacun est repris à la cause, aucune règle
n'est désactivée : la capture du déclencheur des dialogues passe dans un effet
de layout ; `useNow` (common) lit l'horloge une fois par écran, pour le
calendrier, l'étagère, le bilan annuel et la ligne de mise à jour ; les titres
français de la recherche, la teinte de jaquette et l'aperçu d'annonce sont
dérivés de ce qu'ils décrivent au lieu d'être remis à zéro dans un effet ; la
file du classement rapide vit dans un état ; le formulaire de type naît avec les
valeurs du type chargé, et garde un seul lien retour dans ses deux états.

Vérifié : `npm test` (491), `typecheck`, `lint` (zéro ligne),
`check:frontieres`, `test:e2e` (19).

### Lot 169 — Le calendrier ne montre plus une date que la fiche refuse

Le calendrier des sorties lisait `volume_search_cache` sans regarder l'âge de
la ligne ni la version de la chaîne : il pouvait afficher une date que la fiche
de la série, elle, refuse de servir. Il saute désormais les lignes que
`TomeSearchService` ne servirait pas (même règle `isFresh`). Correctif écrit le
14 octobre sur la branche `fix/calendar-stale-cache`, jamais fusionné et devenu
inapplicable après les lots d'architecture : porté sur `main`.

Vérifié : suite backend (1306).

### Lot 170 — `core/insights` et `manga/deals` suivent la découpe commune

Les deux paquets que le lot 164 laissait mêler domaine et services sont rangés
comme le reste du modulith, sans changer une ligne de comportement, de route ni
de colonne. `core/insights` devient `core/domain/insights` (valeurs, règles,
port `ReleaseRefreshRunRepository`) et `core/application/insights` (cas d'usage
et points d'extension `DiscoverySource`, `ReleaseSource`…, à côté
d'`EntityDeletionGuard`). `manga/deals` devient `manga/domain/deals` (moteur,
calculs, ports), `manga/application/deals` (`PurchaseAnalysisService`) et
`manga/infrastructure/deals/gemini` (les deux adaptateurs Gemini).
`ConfidenceLevel`, que seule l'analyse d'achat lisait, quitte le cœur pour
`manga/domain/deals`. `LayersTest` tient une règle de plus : le domaine ne
dépend d'aucune couche extérieure (`application`, `api`, `infrastructure`).

Vérifié : suite backend (1306), `LayersTest` (5 règles), `ModulesTest`.

À reprendre : `PurchaseAnalysisService` reste un seul cas d'usage de 760
lignes ; `manga/insights` (`CollectionProgressService`) et le port
`VolumeSearchCacheRepository` de `manga/metadata` gardent l'ancienne forme.

### Lot 171 — IozyPlay à la même adresse, sous `/play`

Le navigateur voit une seule origine pour la famille : nginx (conteneur `web`)
achemine `/play/` vers un conteneur `iozyplay`, WebSocket compris (`map`
d'upgrade, délai de lecture long). Le conteneur est facultatif : l'amont est
une variable, comme pour `/api`, donc sans lui seul `/play` répond 502. Côté
IozyPlay (dépôt blindtest-webapp), un seul conteneur sert le front construit,
l'API et Socket.IO sous `IOZYPLAY_BASE_PATH` ; le front est compilé avec le
même préfixe, le service worker et le manifeste sont relatifs, et sa CI publie
`ghcr.io/…/iozyplay`. `docker-compose.nas.yml` tire cette image (Watchtower la
suit) ; `docker-compose.yml` la construit depuis le dépôt voisin derrière le
profil `play`, pour ne pas bloquer une machine qui ne l'a pas.

Vérifié : image seule puis pile locale complète derrière nginx (`/`, `/api`,
`/play/`, `/play/username`, `/play/api/health`, poignée de main Socket.IO),
`check:deploiement` sur `http://localhost:8081`, une partie créée dans le
navigateur à travers nginx.

### Lot 172 — Un seul dépôt pour la famille

IozyPlay (ex-dépôt blindtest-webapp) et IozyKit entrent dans ce dépôt sous
`iozyplay/` et `iozykit/`, historique réécrit sous ces préfixes
(`git filter-repo`) puis fusionné : `git log` et `blame` suivent chaque
fichier jusqu'à son origine. Le reste du dépôt ne bouge pas (URL, images,
NAS inchangés). Le kit devient une dépendance locale `file:../iozykit` des deux
apps (lien dans `node_modules`, en `devDependencies`) ; les images web et
IozyPlay se construisent depuis la racine pour le voir, les compose suivent, le
profil `play` disparaît. Le workflow de déploiement teste le kit et IozyPlay
avant de publier trois images ; `iozyplay-checks.yml` garde les branches ;
le numéro de version d'IozyCore ignore les commits d'`iozyplay/`. Reliquats
d'IozyPlay retirés (`~/.bash_profile`, `start.sh`…), config de lancement
réunie dans `.claude/launch.json`.

Vérifié : contrôles web, IozyPlay et kit, images construites depuis la racine,
pile locale derrière nginx (`/`, `/api`, `/play/`), `check:deploiement`.

### Lot 173 — La page de la famille

`/famille/` présente les deux apps et mène à chacune : une seconde entrée Vite
du web (`web/famille/`), qui n'appartient à aucune app et n'utilise que la
charte (tokens, règles, `iozy-card`, mot-marque « Iozy » en encre et suffixe en
accent, marques de `iozykit/brand`). Elle suit le thème mémorisé par IozyCore.
nginx la sert avant le repli SPA (`$uri/`), les deux pieds de page y renvoient
(IozyPlay seulement quand il vit sous `/play`), et `check:deploiement` la
compte (quatorze contrôles).

Vérifié : contrôles web (491 tests, lint muet, build à deux pages), IozyPlay,
page servie par Vite en dev et par nginx en local, `check:deploiement`.

### Lot 174 — La famille à la racine, IozyCore sous `/core`

`/` est la page de la famille, IozyCore vit sous `/core/`, IozyPlay sous
`/play/`. L'app suit un chemin de base (`IOZYCORE_BASE_PATH`, vide en dev et
dans la pile e2e, `/core` dans l'image) : routeur, enregistrement et chemins
du service worker, manifeste (relatif, générateur compris), lien de partage
lisent `BASE_URL` ; `/api` reste à la racine. nginx sert la page de la
famille à `/`, l'app sous `/core/`, et redirige toute ancienne adresse de
l'app sous `/core` avec le même chemin (favoris, liens de partage, PWA
installée), en relatif pour tenir derrière le TLS du NAS. `check:deploiement`
compte quinze contrôles, dont la redirection.

Vérifié : contrôles web et `check:pwa`, 19 parcours e2e (racine), build sous
`/core/` inspecté, pile locale derrière nginx (`/`, `/core/`,
`/core/tier-lists`, `/tier-lists` → 301, manifeste et `sw.js` sous `/core/`,
`/play/`, `/api`), `check:deploiement http://localhost:8081`.

### Lot 175 — Naviguer dans la famille depuis l'en-tête

La marque en haut à gauche de chaque app ouvre un menu : IozyCore, IozyPlay
(marques du kit, app courante marquée) ; la page de la famille reste la porte
d'entrée à la racine. Un composant de la charte (`.iozy-famille`, un `details` sans script,
documenté dans `CHARTE.md`), rendu par `FamilySwitcher` dans les en-têtes
bureau et mobile des deux apps ; un effet ferme le menu au clic ailleurs ou
sur Échap. Le menu n'existe que sous un préfixe (`/core`, `/play`) : seule à
la racine, la marque reste le lien vers l'accueil de l'app, et les parcours
e2e ne changent pas.

Vérifié : contrôles web (491 tests, lint muet, contraste, frontières),
IozyPlay (typecheck, lint, 166 tests), kit (86 paires), pile locale derrière
nginx : menu ouvert et fermé dans les deux apps, liens `/core/` et `/play/`.

### Lot 176 — Le dépôt `iozy` : trois dossiers de même rang

Le dépôt s'appelle `iozy` et sa racine se lit comme un monorepo : `iozycore/`
(backend, web, ios, maquettes, son README et son CLAUDE.md), `iozyplay/`,
`iozykit/`, et `docs/` au niveau de la famille. Un README et un CLAUDE.md de
racine disent ce qu'est la famille et portent les règles communes ; celui
d'IozyCore ne garde que ce qui lui est propre. Tout ce qui nommait un chemin
suit (`git mv`, l'historique avec) : workflows (contextes, dossiers de
travail, chemin du script de version), Dockerfiles et compose (contexte
`../..`), `.dockerignore`, `.gitignore`, skills et règles de `.claude/`,
config de lancement, lien du kit (`file:../../iozykit`), docs. Les images
GHCR gardent leurs noms (`iozycore-api`, `iozycore-web`, `iozyplay`), écrits
en clair dans le workflow : le NAS ne change pas d'images, seul le chemin de
son compose devient `iozycore/backend/`.

Vérifié : contrôles web et `check:pwa`, IozyPlay, 19 parcours e2e, compilation
backend en Docker au nouveau chemin, images construites depuis la racine,
pile locale derrière nginx, `check:deploiement` (15).

Suite (même jour) : l'image IozyPlay s'appelle `iozyplay-app`. Le paquet GHCR
`iozyplay` avait été créé par l'ancien dépôt blindtest-webapp et lui reste
rattaché, le jeton du dépôt `iozy` ne pouvait pas y écrire (premier
déploiement après le renommage refusé à cette étape, API et web publiés). Un
nom neuf appartient au dépôt dès sa première publication ; le compose du NAS
suit.

### Lot 177 — « Voir toutes les apps » dans le menu

Le menu de la marque retrouve un dernier lien, « Voir toutes les apps », vers
la page d'accueil de la famille (en retrait, sous une ligne : une sortie, pas
une app). Dans les deux apps et dans le kit (`.iozy-famille__accueil`).

Vérifié : contrôles web, IozyPlay et kit ; pile locale derrière nginx, menu
lu dans les deux apps.

### Lot 178 — La marque et son menu sur l'écran de connexion

L'écran de connexion d'IozyCore, hors coquille, porte désormais la marque et
son menu en tête : le reste de la famille est à un clic avant même d'entrer.
Seule à la racine (dev, e2e), la marque y est un simple lien, hors routeur,
car cet écran se rend sans lui.

Vérifié : 491 tests (ceux de l'écran compris), typecheck, lint, image web
reconstruite, menu lu sur l'écran de connexion de la pile locale.

### Lot 179 — La même barre partout : la marque à gauche, le compte à droite

Chaque page de la famille porte la même barre : la marque et son menu à
gauche, et à droite le lien de compte, « Connexion » sans session IozyCore
(une visite compte pour rien), « Profil » avec. La page d'accueil gagne cette
barre (`.iozy-barre` du kit, menu fermé au clic ailleurs, session lue sur
`/api/auth/me`, même site donc même cookie) ; l'écran de connexion d'IozyCore
montre « Connexion » marqué courant ; IozyPlay ajoute le lien à ses raccourcis
et sur l'écran du nom de joueur (`AccountLink`, rien seule à la racine).
Les boutons propres à chaque app (thème, administration, sortie, réglages)
restent. L'écran de partie d'IozyPlay reste plein écran, sans barre.

En passant : nginx envoie `Cache-Control: no-cache` sur la page d'accueil et
la coquille de l'app ; sans en-tête, le navigateur gardait la page par
heuristique et une livraison restait invisible (vu sur le poste).

Vérifié : contrôles web (build compris), IozyPlay, kit ; pile locale derrière
nginx, barre lue sur la page d'accueil, l'écran de connexion et l'écran du nom
de joueur ; `check:deploiement` (15).

### Lot 180 — Plus de « famille »

Le mot disparaît du code et du site : la page d'accueil vit dans
`iozycore/web/home/` (classes `.home__*`), le sélecteur des deux apps s'appelle
`AppSwitcher` et ses classes `.iozy-apps*` ; les libellés deviennent « Les apps
Iozy » (menu), « Toutes les apps » (pieds de page) et « Iozy » (titre de la page
d'accueil). Les documents parlent de la page d'accueil et des apps Iozy. Restent
tels quels les emplois sans rapport (`font-family`, « Spy x Family », le
« trait de famille » du logo dans sa fiche de marque).

Vérifié : contrôles web (build compris), IozyPlay, kit ; pile locale derrière
nginx et `check:deploiement`.

Suite (même jour), après des tests en profondeur demandés par le propriétaire
(« ça fonctionne mal ») : deux défauts réels. Le menu de la page d'accueil
avait perdu ses classes (`iozy-home__menu` au lieu de `iozy-apps__menu`, un
remplacement mal ordonné) et s'affichait en ligne, sans style. Et sur l'écran
de connexion d'IozyCore comme sur l'écran du nom de joueur d'IozyPlay, la barre
vivait dans la colonne centrée (décalée, à mi-hauteur, avec un débordement
vertical) : elle est sortie de la colonne, en haut et sur toute la largeur,
la colonne garde sa hauteur moins celle de la barre, et la porte d'IozyPlay
se rend sans le conteneur à marges de l'app. Sondé ensuite sur la pile locale
en 375, 594 et 1280 px : barres en haut et pleine largeur, menus dans la
fenêtre, ouverture, fermeture au clic ailleurs et sur Échap, aucun débordement
horizontal, lien de compte à droite partout.

### Lot 181 — Le lien d'invitation d'IozyPlay porte son préfixe

« IozyPlay ne fonctionne pas » : le lien d'invitation du salon (et celui de
l'écran de partie) était construit depuis la racine du site,
`https://…/?room=CODE`, qui est maintenant la page d'accueil et non l'app ; le
second joueur ne rejoignait jamais. Les deux liens portent le préfixe de
l'app (`/play/?room=CODE`), et la page d'erreur renvoie à l'accueil de l'app,
pas à la racine du site.

Vérifié : IozyPlay (typecheck, lint, 166 tests) ; sur la pile locale, salon
créé dans un onglet, lien lu (`/play/?room=…`), ouvert dans un second onglet
(page de jointure avec le bon code), puis un second joueur par un client
Socket.IO séparé à travers nginx en WebSocket : l'hôte le voit arriver.

### Lot 182 — Plus de boucle de rechargement sur IozyPlay

Depuis IozyCore, ouvrir IozyPlay rechargeait la page sans fin sur
`localhost`. Trois maillons : la page d'IozyPlay désinscrivait tous les
service workers à chaque chargement dès que l'hôte était `localhost` (un
reste du développement, nuisible à une pile Docker locale) ; son service
worker prend le contrôle d'emblée (`skipWaiting`, `clients.claim`) ; et
l'app rechargeait à tout changement de contrôleur. Le script de désinscription
disparaît, et l'app ne recharge que lorsqu'un worker en remplace un autre. En
passant, l'ancien worker d'IozyCore resté inscrit à la racine du site (son
script a déménagé sous `/core/`, il ne peut plus se mettre à jour) est
désinscrit par IozyCore et par la page d'accueil.

Vérifié : contrôles IozyPlay et web, images reconstruites, passage
IozyCore → menu → IozyPlay sur la pile locale sans rechargement en chaîne.
Le navigateur intégré n'inscrit aucun service worker : la boucle elle-même
ne s'y reproduisait pas, la correction tient au raisonnement et au code.

### Lot 183 — IozyPlay : un seul rechargement, jamais en boucle

Suite du lot 182, rejouée cette fois dans un vrai Chromium (Playwright)
avec l'ancien worker racine d'IozyCore inscrit comme dans le navigateur du
propriétaire. Le code du lot 182 ne bouclait plus mais rechargeait encore
une fois à chaque première visite : `UpdateNotification` avait son propre
écouteur `controllerchange`, sans condition, qui contournait la garde de
`serviceWorker.ts`. Il ne reste qu'un écouteur : rechargement seulement
quand un worker remplace **le nôtre** (un worker d'une autre portée ne
compte pas), et au plus une fois par minute par onglet, quelle qu'en soit
la cause. Le bouton « Mettre à jour » recharge explicitement. IozyPlay
désinscrit lui aussi l'ancien worker racine : une visite de `/play/` seule
suffit à l'évacuer.

Vérifié sur un banc (proxy devant la pile locale qui ajoute l'ancien worker
racine et peut servir une « nouvelle version » du worker) : première visite
1 chargement ; avec l'ancien worker racine 1 chargement et la portée `/`
disparue ; nouvelle version entre deux visites 1 rechargement puis plus
rien. Piège du banc : le profil Chromium doit vivre sous un chemin court,
au-delà de 260 caractères le Cache Storage échoue et l'installation du
worker avec.

### Lot 184 — IozyPlay : un nom de cache qui ne change pas chaque jour

Fragile connu, vu pendant le banc du lot 183 : le worker d'IozyPlay nommait
ses caches avec la date du jour « pour forcer la mise à jour ». Or le script
est réévalué à chaque réveil du worker, donc chaque jour ouvrait de nouveaux
caches, et la purge ne tourne qu'à l'activation d'une nouvelle version du
worker : les anciens restaient pour toujours. Nom fixe `iozyplay-v1` (rien de
périmé n'est servi : HTML, scripts et styles passent réseau d'abord), purge
inchangée à l'activation, qui évacue aussi les caches datés d'avant. Premier
test du worker lui-même (`serviceWorkerScript.test.ts`, script chargé avec un
`self` et un `caches` factices) : précache sous le préfixe, purge, nom stable
d'un jour à l'autre.

Vérifié : 169 tests unitaires, lint, typecheck ; image reconstruite ; dans un
vrai Chromium, une visite de `/play/` laisse exactement `iozyplay-v1` et
`iozyplay-v1-runtime`.

### Lot 185 — Un seul compte Iozy

Demande du propriétaire : « il faut le même système de login entre tout
Iozy ». Le compte, c'est celui d'IozyCore (même site, même cookie,
`/api/auth/me`). Côté IozyPlay, `lib/account` demande une fois au démarrage
qui est connecté et adopte son pseudo comme nom de joueur : plus d'écran
« ton nom », nom verrouillé dans les réglages avec le lien vers le profil
IozyCore pour le changer, « Profil » dans la barre. Sans compte (personne, ou
une visite), rien ne change pour les invités : nom libre sur l'appareil, et la
porte comme la barre proposent « Connexion ». IozyCore injoignable ne bloque
jamais IozyPlay (3 s, puis personne). Côté IozyCore, la porte accepte
`?next=` et y renvoie une fois la session ouverte (connexion, création ou
visite) ; seul un chemin du site est accepté, jamais une autre origine. Le
worker d'IozyPlay ne touche plus à ce qui n'est pas sous `/play/` : l'API
commune et les autres apps vont au réseau.

Vérifié : IozyPlay 177 tests, web 495 tests, lint et typecheck des deux ;
images reconstruites ; dans un vrai Chromium sur la pile locale : sans
session la porte d'IozyPlay montre « Connecte-toi » vers `/core/?next=/play/`
et la barre porte le chemin courant ; depuis la porte IozyCore avec `next`,
« Visiter sans compte » ramène sur IozyPlay ; avec une session simulée,
`/play/` s'ouvre sans écran de nom, le pseudo est enregistré et verrouillé
dans les réglages, la barre dit « Profil ».

### Lot 186 — Le compte Iozy vaut partout dans IozyPlay

Suite du lot 185, pour que le compte unique tienne d'un bout à l'autre. Avec
un compte, le nom est le pseudo aussi dans le salon d'invitation et à la
création d'une partie : champ en lecture seule, plus de « Valider » ni de
« Modifier ». Et la déconnexion d'IozyCore vaut sur IozyPlay : un nom adopté
depuis un compte (`usernameFromAccount` dans les réglages) part avec la
session, la porte redemande un nom ; un nom choisi par un invité reste, c'est
le sien.

Vérifié : 178 tests IozyPlay, lint, typecheck ; image reconstruite ; dans un
vrai Chromium sur la pile locale avec une session simulée : nom verrouillé
dans le salon d'invitation, puis session retirée → le nom disparaît et
`/play/` ramène à la porte. L'écran de création (qui demande un salon ouvert)
n'a été que relu et typé.

### Lot 187 — Passe de cohérence du site

Demande du propriétaire : « revérifie la cohérence globale de l'app ». Passe
complète sur la pile locale : les 15 contrôles de déploiement et
l'installabilité PWA ; dans un vrai Chromium, la même barre en haut de la
page d'accueil, de la porte IozyCore, de la coquille IozyCore (visite) et de
la porte IozyPlay, avec le même menu de marque, le lien de compte à droite
et le retour « Toutes les apps » ; le menu mène bien d'une app à l'autre ;
après tout ça, seuls les workers `/core/` et `/play/` sont inscrits ; les 19
parcours e2e d'IozyCore passent ; textes et docs (adresses, commandes, noms
d'images) collent au code.

Trois écarts corrigés : le mot-marque s'écrivait « Iozycore » dans les trois
menus de marque alors que la charte dit Iozy**Core** (deux majuscules, comme
la porte et la page d'accueil) ; la vérification de mise à jour du worker
d'IozyPlay laissait une erreur en console quand on quittait la page pendant
qu'elle tournait ; et « trait de famille » traînait encore dans la charte et
un commentaire du logo.

### Lot 188 — Une racine qui dit « monorepo »

« Ça fait pas trop monorepo non ? » : la structure l'était (trois apps,
docs et CI communes), la racine ne le montrait pas. À côté des trois dossiers
traînaient des restes d'outillage commités le 15 octobre : un
`docker-compose.yml` qui lance le Neo4j de Nomik (rien à voir avec les apps),
`claude-lab/` (lab d'entraînement à l'API Claude, hors produit), la
configuration Nomik qui pointait sur un `./src` inexistant. Tout part sous
`tools/` avec son historique (`git mv`), avec un README qui dit que rien
n'y fait partie du produit ; `.dockerignore` l'exclut ; la config Nomik vise
la racine du dépôt. Le dépôt GitHub a aussi une description et des sujets
(`monorepo`, `self-hosted`…). Racine après : `.github`, `.claude`, `docs`,
`iozycore`, `iozykit`, `iozyplay`, `tools`, `README.md`, `CLAUDE.md`.

Vérifié : les tests du lab passent depuis son nouveau dossier ; rien d'autre
ne référençait ces fichiers.

### Lot 189 — Une commande pour tout contrôler depuis la racine

Suite du lot 188. Turborepo et les workspaces npm sont écartés : ils
imposeraient de refaire trois Dockerfiles, deux workflows CI et les lockfiles
pour un gain mince. À la place, un `package.json` privé à la racine, sans
workspaces ni dépendances (donc ni lockfile ni `node_modules` racine), dont
les scripts appellent `npm --prefix` : `check:kit`, `check:web`,
`check:play`, `check` (le kit d'abord : son test régénère le CSS que les
apps consomment) et `up` (`docker compose up --build -d` d'`iozycore/backend`).
Rien ne change pour les Dockerfiles ni la CI.

Vérifié : chaque script depuis la racine sort en 0 (kit : 86 paires de
contraste ; web : 495 tests, typecheck, lint ; play : typecheck, lint, 130
tests serveur, 178 tests unitaires), `npm run check` aussi, et une étape en
échec arrête bien la chaîne (code 1). `up` n'a pas été lancé (Docker Desktop
éteint) : `docker compose config` résout bien les trois contextes de build
depuis la racine. Piège : le test du kit réécrit `iozykit/css/tokens.css` en
LF ; sous `autocrlf` git le montre modifié, remets les CRLF.

### Lot 190 — La configuration Claude suit le monorepo

Demande du propriétaire : regarder ce qui manque dans la configuration
Claude. Écart constaté : tout y datait d'avant les trois apps. Le hook de fin
de tour ne contrôlait que `iozycore/web` ; un test d'IozyPlay en échec a donc
fait rougir le déploiement trois fois sans que rien ne l'arrête. Il contrôle
maintenant aussi IozyPlay (typecheck et tests unitaires), saute une app dont
les dépendances ne sont pas installées (worktree neuf) et laisse le kit de
côté (son test réécrit un fichier généré). Le skill `/commit` couvre
IozyPlay, le kit, les fichiers de déploiement et `npm run check`, et rappelle
de lire le code de sortie ; `/fin-de-lot` suit le déploiement jusqu'au vert et
dit comment vérifier IozyPlay en direct. Trois règles par chemin
(`iozykit`, `iozyplay`, déploiement) portent les pièges déjà rencontrés, et le
tableau de `CLAUDE.md` gagne la ligne `npm run check`.

Une liste de permissions partagée (`settings.json`) laisse passer sans
demander les contrôles et les lectures seules : `npm run check|typecheck|lint|
test|test:unit`, `git status|diff|log|fetch`, `gh pr|run` en lecture,
`docker compose ps|logs`. Rien qui écrive, pousse ou supprime.

Pas de serveur MCP ajouté : `gh`, Docker et Playwright couvrent les besoins
réels, et un MCP de plus alourdirait chaque tour (ses outils restent dans le
contexte) sans rien débloquer. Pas de modèle imposé non plus : il se choisit
par session.

Vérifié : le hook sort en 0 sans changement, en 2 sur une erreur de type dans
IozyPlay, en 0 sur un fichier valide.

### Lot 191 — Le mouvement, une fois pour toutes

Demande du propriétaire : « solidifier toutes les features déjà présentes et
rendre le design fluide et moderne ». Relevé d'abord : trente-et-un écrans
photographiés sur la pile jetable avec une collection semée par l'API
(neuf séries AniList, jeux, envies, suivis, tier lists, tags, partage), à
390 px et 1 280 px, sombre et clair, avec la sonde de débordement et de
cibles. Un seul défaut réel : la Tier List personnalisée débordait à 390 px
(fenêtre élargie à 492 px, barre du pouce hors écran), ses trois actions
refusant de passer sous le titre ; son lien de retour faisait 20 px. Les
deux rangées passent à la ligne, et le retour est `LienRetour`.

Puis le mouvement, dit une fois dans `index.css` : chaque écran arrive en
fondu (`main` est clé par le chemin, donc deux fiches de suite ont chacune
leur entrée), une feuille monte sous le pouce et se pose sur grand écran
(`feuille-entree`, `voile-entree`), un menu ou un toast se pose
(`entree-douce`), une jaquette apparaît en fondu une fois téléchargée
(`Jaquette`, que `CoverTile` utilise désormais aussi, le dégradé restant
dessous), le squelette est balayé par une lumière plutôt que de clignoter,
les rayons s'arrêtent sur une tuile (`rail-defilant`), une tuile se soulève
sous le pointeur, et le changement de thème est un fondu croisé par l'API
View Transitions quand le navigateur l'a. Seuls `opacity` et `transform`
bougent ; l'entrée d'écran ne bouge que l'opacité, sinon le bouton d'aide
fixe de la fiche se retrouvait au mauvais endroit le temps de l'entrée.
Le kit coupe tout sous `prefers-reduced-motion`, et une règle explicite
arrête aussi les pseudo-éléments de la transition de vue.

Vérifié dans un vrai Chromium à 390 et 1 280 px : plus de débordement,
retour à 44 px, toutes les jaquettes chargées à opacité 1, l'entrée d'écran
retombe sur `opacity: 1` et `transform: none`, la feuille d'outils s'anime
(`entree-feuille` sur téléphone, `entree-panneau` sur bureau) et se pose au
bon endroit, le thème bascule et reste mémorisé, le bouton d'aide est à sa
place. 495 tests, typecheck, lint et les 19 parcours e2e au vert.

Reste noté : la console garde deux bruits qui ne viennent pas de ce lot,
l'image CORS refusée par AniList pour la teinte du hero (repli terracotta
prévu) et les 404 de `/metadata/french-title` quand aucun titre français
n'existe.

### Lot 192 — Découvrir sans trou, le Catalogue avec ses jaquettes

Suite du relevé du lot 191, les deux écarts de design qu'il restait. Sur
bureau, Découvrir laissait une bande vide de 240 px sous « Dernières
sorties » : l'aperçu posait ses lignes dans une grille de cinq rangées par
colonne, et avec moins de dix sorties les rangées vides prenaient la hauteur
de la seule pleine. Deux colonnes explicites (la moitié la plus récente à
gauche), hautes de ce qu'elles montrent. Le Catalogue était la seule liste
d'œuvres sans jaquette, une colonne de titres nus à côté d'un accueil fait
de jaquettes : chaque ligne commence par la sienne, petite, paresseuse et
en fondu (`Jaquette`), le dégradé du titre dessous quand il n'y en a pas,
comme sur une tuile ; les lignes gardent leur rendu différé.

Vérifié dans Chromium à 390 et 1 280 px sur la pile jetable semée :
Découvrir passe de 1 313 à 1 105 px de haut sur bureau avec une seule
sortie, aucun débordement, les jaquettes du Catalogue se chargent (AniList)
et les œuvres sans jaquette gardent leur dégradé. 495 tests, typecheck,
lint et les 19 parcours e2e au vert sur l'arbre combiné avec le lot 191.

### Lot 193 — Une console qui se tait

Les deux bruits notés aux lots 191 et 192. Une recherche sur le Catalogue
demandait le titre français de chaque suggestion, et le serveur répondait
404 quand il n'en connaissait pas : six lignes rouges en console pour
« Berserk », pour une réponse normale. « Aucun titre connu » est un 204
sans corps ; le client le lit comme `null` et lit encore le 404 d'un
serveur plus ancien de la même façon, un test unitaire garde les deux. Sur
une fiche, la teinte du bandeau se lit dans les pixels de la jaquette par
une image chargée en `crossOrigin` ; le CDN d'AniList refuse à chaque fois
et le navigateur le crie, deux erreurs par fiche de la collection, pour un
refus déjà connu. Un hôte qui a refusé une fois n'est plus sollicité
jusqu'au prochain chargement : le repli terracotta s'applique tout de suite.

Vérifié : contrat HTTP des métadonnées, `ModulesTest`, `LayersTest` et la
suite backend complète après `clean` (les `.class` périmés de `target/`
faisaient échouer le contexte Spring, le piège documenté) ; 498 tests web,
typecheck, lint, 19 parcours e2e ; dans Chromium, la recherche ne produit
plus aucun 404 et la seconde fiche AniList n'écrit plus rien en console.

### Lot 194 — Les jaquettes des tomes se posent toutes seules

« Il manque plein d'images, notamment celles des éditions de manga. » Mesuré
en visiteur sur la pile locale du propriétaire : les 19 séries ont leur
jaquette, mais 81 tomes sur 96 n'en ont aucune. Deux causes. La BnF, source
des jaquettes de tomes, ne trouvait rien pour les auteurs romanisés avec une
voyelle longue (« Kentarou Miura » : 0 notice, « Kentaro Miura » : 64 ;
« Tatsuya Endou » : 0, « Tatsuya Endo » : 30) : la requête essaie maintenant
le nom tel quel, puis sans « ou »/« uu », puis le nom de famille seul, jamais
le titre seul. Et le rattrapage des jaquettes n'existait que derrière un
bouton du rayon Manga que personne ne presse, pendant que Google Books
répondait 503 ou 429 : `MangaCoverBackfill` fait le même travail tout seul,
deux minutes après chaque démarrage puis chaque heure tant qu'il manque des
jaquettes, avec les mêmes règles d'appariement et le même contrôle de
jaquette que le bouton, et s'arrête quand une recherche ne rend plus rien
pendant qu'une source se tait (pas au premier silence : Google en quota est
l'état normal, les jaquettes viennent de la BnF, et une notice sans image
est une réponse). Éteint sur la pile e2e
comme la relecture des sorties ; `COVERS_BACKFILL_*` dans `.env.example`.

Vérifié : contrat des fournisseurs BnF (16 tests), `MangaCoverBackfillTest`
(5), `ModulesTest`, `LayersTest`, suite backend complète ; sur une pile
jetable semée de 89 tomes sans jaquette, deux passes ont posé 18 jaquettes
BnF (Chainsaw Man 6/6, Vinland Saga 7/12, One Piece 5/30 : la BnF n'a de
couverture que pour les tirages récents) avant que la BnF coupe la connexion,
ce qui arrête la passe comme prévu. Puis sur la pile locale du propriétaire,
après reconstruction de l'image.

Reste noté : la BnF coupe après une rafale (recherche plus un contrôle par
jaquette posée) ; la passe horaire reprend, mais une grande collection se
remplit en plusieurs heures.

### Lot 195 — L'étagère

Le propriétaire trouvait la grille des tomes illisible : l'état d'un tome
(possédé, envie, manquant) ne se voyait pas, et l'ensemble faisait daté.
Six planches tranchées sur un canevas ; la retenue est une étagère. Chaque
tome est un dos de 22 px, découpé dans sa jaquette quand elle est connue :
plein s'il est possédé, en pointillé s'il manque, bordé d'accent s'il est
dans les envies. Le survol (un appui sur mobile) ouvre la jaquette au-dessus
du dos avec ses gestes : « Je l'ai » et le cœur pour un tome manquant, la
corbeille en deux temps pour un tome possédé. Les dos se répartissent en
étages selon la largeur mesurée (`dosParEtage`), jamais plus large que la
fenêtre ; près d'un bord, la jaquette s'ouvre vers l'intérieur, sinon un
élément caché qui dépasse élargit la page. La grille reste derrière un
commutateur « Étagère / Grille » mémorisé par le navigateur ; la sélection
garde la grille. En visite, les dos n'ont ni état ni geste. Sur le bandeau,
la jaquette floutée donne sa lumière à chaque série ; les trois couches du
fond s'arrêtent au bord du bandeau, plus hautes elles couvraient les filtres
et le premier étage.

Vérifié : 505 tests web, typecheck, lint, 19 parcours e2e ; mesures
Playwright à 1280 et 390 px pour 13, 41 et 110 tomes (1 à 10 étages, aucun
débordement) ; captures bureau et mobile, en visiteur, sur la collection du
propriétaire.

### Lot 196 — L'étagère : choisir, puis agir

Retour du propriétaire sur le lot 195 : « au survol c'est joli mais pas
pratique à utiliser ». Les gestes vivaient dans une carte ouverte sous la
souris : la pilule bougeait avec chaque dos, se refermait dès que le
pointeur quittait une cible de 22 px, et trente tomes demandaient trente
survols précis. Un clic choisit maintenant un dos (un second le repose,
Maj+clic prend une plage, Échap repose tout), et une seule barre au-dessus
des étages porte les gestes de ce qui est choisi : « Je l'ai », le cœur, le
retrait en deux temps. Chaque geste est nommé d'après ses cibles (« J'ai le
tome 11 », « J'ai ces 10 tomes »). La barre colle sous l'en-tête pour rester
à portée au dixième étage. Le survol n'est plus qu'un aperçu de la
jaquette, inerte, sous l'en-tête et la barre ; le focus clavier l'ouvre
aussi, pas un tap ni un clic. Une plage entre dans la collection ajout
après ajout (le premier remplit le cache de jaquettes, les suivants le
lisent : pas trente recherches BnF d'un coup) ; plusieurs envies passent par
l'ajout groupé de la liste d'envies, un seul message et une seule annulation.

Vérifié : 508 tests web, typecheck, lint, 19 parcours e2e ; mesures
Playwright sur la pile jetable : aperçu inerte au survol, barre à 72 px
sous l'en-tête après défilement (60 px sur mobile), aucun débordement à
1280 et 390 px, « J'ai ces 2 tomes » ajoute vraiment les deux dos et le dit.

### Lot 197 — Passe bureau des écrans

Seize écrans du compte capturés à 1280 × 900, sombre et clair, sur une
collection semée avec de vraies jaquettes : aucun débordement, aucune
cible sous 40 px hors les dos de l'étagère (22 px, voulus), une erreur
console par fiche. Trois défauts corrigés. Découvrir affichait « Les
sources de sorties n'ont pas encore été consultées » puis, juste dessous,
« Aucune sortie annoncée pour ta collection » : rien n'était annoncé parce
que rien n'avait été demandé ; la carte attend qu'une passe ait eu lieu.
Le calendrier des sorties disait « Rien ne sort en novembre » et « Rien
d'annoncé pour l'année qui vient » sans jamais dire que les sources
n'avaient pas été lues, et sans bouton pour le faire : la ligne de mise à
jour (déplacée dans `common`, elle sert deux pages) y est maintenant, et
ses deux états vides disent « pas encore cherché ». Enfin, la première
fiche de chaque session écrivait encore l'erreur CORS du CDN d'AniList
pour la teinte : l'hôte est connu d'avance, plus rien n'est écrit. Reste à
repenser le Catalogue sur bureau (une colonne de 672 px, des vignettes de
40 px) : une planche avant de coder.

Vérifié : 509 tests web, typecheck, lint, frontières, 19 parcours e2e ; en
direct sur la pile jetable : Découvrir sans carte contradictoire, le
calendrier avec sa ligne et son bouton, console vide sur une fiche AniList.

### Lot 198 — Le Catalogue en jaquettes

Le propriétaire a tranché une planche faite avec ses vraies jaquettes, lues
en visiteur sur sa pile. Le Catalogue quitte sa colonne de 672 px, ses
lignes de 70 px et sa pilule « Possédé » sur chaque ligne pour la largeur
de Ma collection : un rayon par univers, les œuvres en jaquettes de 150 px
au moins, sept par rangée à 1 280 px et trois sur téléphone, la même tuile
que les rayons (`CoverTile`, montée dans `common` avec la ligne auteur).
L'état est dit par l'objet : une œuvre possédée est entière, une œuvre pas
encore possédée atténuée et cerclée de pointillés, une envie cerclée
d'accent avec son cœur plein ; la phrase ne reste que pour les lecteurs
d'écran. Le cœur vit au pied de la tuile, seulement sur une œuvre non
possédée d'un type possédé d'une pièce, jamais au survol. L'en-tête compte
ce qu'il montre (« 35 œuvres · 32 possédées · 2 dans tes envies ») et porte
les trois portes d'ajout ; une seule rangée réunit le champ, les univers et
les tags, et défile sur téléphone au lieu d'empiler quatre rangées de puces
avant la première jaquette. Sous un titre tapé, « Déjà dans IozyCore » puis
les suggestions des sources prennent la même tuile, avec l'année et
l'auteur, le studio ou le designer en sous-titre. Au passage : un visiteur
voyait 18 œuvres sur 35, le filtre des œuvres « reliées » ne pouvant rien
relier à quelqu'un qui ne possède rien ; il voit maintenant le catalogue
tel que le serveur le connaît.

Vérifié : 516 tests web, typecheck, lint, frontières, 19 parcours e2e ;
mesures Playwright en visiteur sur la pile du propriétaire : 7 colonnes de
162 × 243 px à 1 280, 3 de 111 × 167 à 390, aucun débordement, aucune cible
sous 44 px, les 35 jaquettes chargées ; captures clair et sombre, bureau et
téléphone, puis connectées sur la pile jetable.

Retour du propriétaire dans une fenêtre réduite : « on voit pas toutes les
couvertures et la sélection est pas facile ». Sous 768 px la grille gardait
trois colonnes (six jaquettes de 215 px visibles à 700 px, contre douze sur
un téléphone) et les puces défilaient en une rangée coupée sans indice. La
grille remplit la largeur avec des jaquettes de 110 px au moins sous 768 px
(cinq colonnes à 700 px, seize à dix-huit jaquettes visibles) et les puces se
replient dès 640 px ; seul un téléphone garde la rangée qui défile.

### Lot 199 — Passe mobile des écrans

Les seize écrans du compte à 390 × 844, sombre et clair, sur la même
collection semée qu'au lot 197 : aucun débordement, aucune erreur console,
les grilles à trois colonnes et l'étagère à douze dos par étage tiennent.
Seul reste : des cibles tactiles sous les 44 px de la règle, mesurées
élément par élément. La barre Tout / Possédés / Suivies / Envies (36 px),
les filtres et le commutateur Étagère / Grille de la fiche (40 et 36 px),
les boutons envies et suivre du bandeau (42 px), une ligne de Tier List
personnalisée sur Découvrir et sur la page des Tier Lists, les flèches de
l'ordre des langues du profil (36 px de large), le lien de retour de
l'aperçu et le lien du pied de page. Tous à 44 px ; la sonde ne trouve plus
que les cases à cocher du profil, dont l'étiquette entière est la cible.

Vérifié : 516 tests web, typecheck, lint, 19 parcours e2e ; sonde
Playwright sur douze écrans à 390 px, plus aucune cible sous 44 px hors les
dos de l'étagère (22 px, voulus) ; captures mobile et bureau de Ma
collection et d'une fiche après coup.

### Lot 201 — La fiche prend les couleurs de sa série

Retour du propriétaire sur la fiche de Frieren : un fond sans couleur, une
étagère qui ressemble à un graphique. La teinte était la moyenne de la
jaquette, un gris sur une couverture très colorée, et une couche opaque cachait
le flou du lot 195. Le fond est maintenant un dégradé des deux couleurs
dominantes de la jaquette, qui se fond dans le fond de la page dans les deux
thèmes. Un hébergeur qui refuse la lecture (AniList) garde le terracotta.

Un tome possédé sans jaquette est découpé dans celle de la série et garde son
numéro lisible ; les tranches s'élargissent tant que la série tient sur un
étage, et chaque repère est sous son tome. L'aperçu au survol s'ouvre du côté
d'où vient la souris : les tomes visés restent visibles, sauf près d'un bord
où il prend le seul côté qui a la place. Sans total, la carte d'édition dit
« 10 tomes possédés », sans jauge vide ; le contour et le badge « Suivie » ne
restent que s'il y a plusieurs éditions. Le statut « En pause » s'affiche.

Vérifié : 533 tests web, typecheck, lint, contraste, 20 parcours e2e ; captures
à 1 280 px en sombre et clair et à 390 px en sombre, survol mesuré avec une
vraie souris, sur la pile jetable. Les données de Frieren (tomes 13 à 15, total,
jaquette française) restent à compléter.

### Lot 202 — Ma collection en salles

Accueil refait d'après le prototype validé par le propriétaire le 2026-11-06.
Une salle colorée par catégorie, une barre collante, des étagères à hauteur
unique ; une série montre ses dos, un jeu sa seule jaquette. Une vue Compact,
retenue sur l'appareil, ne garde que de petites jaquettes et un filet par série.
L'ordre est imposé (par titre pour l'instant) : le regroupement et le tri restent
sur le rayon, qui garde sa grille et ses outils.

Sont retirés de cet écran : la vue « Un par un », le tri, le filtre Complètes
et le filtre Possédés, remplacé par « À compléter », aussi sur le rayon. Le lien
de salle se nomme « Voir le rayon » : « Tout voir » mentirait, tout est déjà là.
Les œuvres glissent au changement de filtre ou de vue, la jaquette vole vers la
fiche (View Transitions) ; le retour arrière n'a pas de vol.

Écarts au prototype : l'ombre prend la couleur de la salle plutôt que celle de
chaque jaquette, qui demanderait de lire 300 images ; pas de lueur « le tome sort »,
la sortie du prototype était inventée.

Vérifié : 557 tests web, typecheck, lint, frontières, 19 parcours e2e ; dans
Chromium sur la pile jetable, à 390, 1 280 et 1 920 px, en sombre et en clair, avec
un compte mixte, manga seul et jeux seuls : aucun débordement, aucune erreur, retour
à la même position, aucune animation sous « réduire les animations ». Sur 300 séries
générées, sans image réseau : plus longue tâche 133 ms en étagères, 75 ms en compact.

### Lot 200 — Une œuvre possédée ne peut pas être voulue

Dernière incohérence de la passe bureau : un jeu de société possédé et
dans les envies s'affichait « Possédé » sous le filtre Envies. Les tomes
avaient la règle depuis la V21 (le serveur refuse de vouloir ce qu'on
possède, 409) ; les œuvres entières ne l'avaient pas. Le serveur la tient
maintenant pour les deux, par le même message en français ; la migration
V38 efface les envies d'œuvres entières déjà possédées (la possession
gagne, l'envie part), sans toucher aux envies de tomes. L'acquisition
levait déjà l'envie (QuickAddService). Sur la fiche, le cœur du bandeau ne
se propose plus sur une œuvre possédée ; il reste tant qu'une envie
d'avant la règle existe, pour pouvoir la retirer.

Vérifié : 1 315 tests backend après `test-compile` (le nouveau test
`refuses_a_whole_work_that_is_already_owned`, la migration jouée par les
tests d'intégration), 516 tests web, typecheck, lint.

### Lot 203 — Le rangement par console et par éditeur

Les salles se rangent comme demandé : jeux vidéo par console puis éditeur, jeux de
société par éditeur, le reste par titre. La console vit sur l'exemplaire (V39) : le
catalogue est partagé, et un jeu possédé sur deux consoles se range sous chacune.
Elle est demandée à l'ajout quand la source en connaît plusieurs, sans bloquer,
prise d'office s'il n'y en a qu'une, et se corrige sur la fiche. Sans réponse, le jeu
attend sous « Console à préciser » ; sans éditeur, sous « Éditeur inconnu ».

IGDB garde toutes les plateformes et lit les sociétés par leur rôle : Celeste n'est
plus sur Stadia, Zelda n'est plus de Monolith Soft. BGG donne son premier éditeur, celui
d'origine, pas l'éditeur français. « Compléter les éditeurs », sur le rayon, remplit les
œuvres déjà là sans toucher à ce qui a été saisi.

Vérifié : 1 322 tests backend, 571 tests web, typecheck, lint, contraste, frontières, 20 parcours
e2e ; captures à 390, 1 280 et 1 920 px, en sombre et en clair. Réponses réelles relues le 2026-11-06 sur quatre jeux BGG et trois
jeux IGDB. Le choix de console à l'ajout et le bouton de rattrapage n'ont pas tourné
contre les vrais fournisseurs dans l'app : testés avec des réponses simulées.

### Lot 204 — La fiche du prototype

Retour du propriétaire : la fiche n'avait pas été retravaillée et le retour manquait. Une
grande jaquette reste à gauche, au format du type, et la page occupe la colonne d'à côté.
Une série montre « 8 / 41 » et ce qui manque ; une seule édition devient un mot sous le
titre, sa carte ne servant plus qu'en édition. Un jeu montre ses faits en cartes, dont la
console de l'exemplaire. « Suivre » est nommé. « Possédée » n'est plus écrit.

Le retour est toujours là, y compris sur un lien reçu (« Ma collection », ou « Catalogue »
pour un visiteur). Depuis une salle, il retrouve la position et la jaquette revole à sa
place ; le bouton Retour du navigateur restaure la position, sans vol.

Vérifié : 574 tests web, typecheck, lint, contraste, 20 parcours e2e ; captures à 390 et
1 280 px, en sombre et en clair ; vol retour mesuré. Depuis le bas d'une salle, le retour
est revenu à 22 px près sur 979.

### Lot 205 — Le choix des tomes et le bas de la fiche

Retour du propriétaire : la sélection n'était pas celle de la maquette. Prototype et app ont
été comparés geste par geste. La barre a sa place réservée, rien ne bouge quand on choisit ;
au repos elle dit comment choisir et montre le tome survolé, l'aperçu flottant du lot 201 a
disparu. Les gestes sont nommés : Reposer, Je le veux, Je l'ai ou J'ai ces 3 tomes, Retirer puis
Confirmer le retrait. Un choix mêlé agit sur les manquants. Les dos ont une taille unique, avec
leur numéro ; les filtres ne restent que sur la grille. Un tome ajouté descend dans sa place,
la planche encaisse, le compte réagit, et « Annuler » reprend l'ajout.

Le classement S à F, les lectures et les tags sont sur la page, plus derrière « Éditer ». Le
panneau Personnel ne garde que la note et les remarques. Un jeu seulement voulu a « Je l'ai »
et « Retirer de mes envies ». À l'arrivée depuis une salle, la couleur s'ouvre depuis la
jaquette, la page monte, les tomes se dressent, les planches se tracent.

Restent différents du prototype : les listes de classement personnelles et les relations,
en mode Éditer ; le bouton de bascule étagère ou grille, gardé dans la barre ; la lueur
« le tome sort », inventée.

Vérifié : 571 tests web, typecheck, lint, contraste, 20 parcours e2e ; gestes rejoués à 390 et
1 280 px, en sombre et en clair, à côté du prototype : choisir décale l'étagère de 0 px.

### Lot 206 — Le fond de la fiche, et des salles courtes

Le fond de la fiche prend vraiment les couleurs de la jaquette : deux halos issus de ses
couleurs dominantes, comme sur le prototype. 15 jaquettes sur 35 retombaient sur le terracotta,
car BGG interdit de lire ses images et AniList était écarté d'office. Le serveur les relaie
désormais, pour les seuls hébergeurs de jaquettes connus (`CoverImageReader`) : une adresse
saisie à la main ne lui fait appeler aucun autre site.

Une salle ne montre plus que les 10 œuvres les plus récentes. « Tout voir » ouvre le rayon, qui
devient la même salle avec tout, ses filtres et ses outils. La vue « Un par un » et le tri du
rayon disparaissent. « Récent » veut dire le dernier tome ou la dernière envie, à la date près :
une correction de fiche ne compte pas, et les œuvres d'un même jour restent par titre.

### Renommage d'IozyPlay en IozyTest

Le nom IozyPlay évoquait plutôt un serveur de médias. Dossier, paquet, image,
service compose, variables de construction et mot-marque disent IozyTest ;
l'app passe de `/play/` à `/test/`. Rien de stocké ne dépend du chemin : les
clés du navigateur vont par origine, les salons vivent en mémoire. Restent les
liens partagés et l'ancien worker : `/play/` redirige (302) avec chemin et
paramètres, et la nouvelle app désinscrit le worker de `/play/`.

Gardés exprès : le volume `iozyplay_data`, dont Docker stocke le nom, et
l'ancien chemin dans `version.mjs`, que portent encore les anciens commits. Ce
journal garde lui aussi l'ancien nom pour les lots passés.

Vérifié : `npm run check`, puis une pile jetable sur d'autres ports et
`check:deploiement` (17 contrôles). Avec un navigateur passé par l'ancienne
image, l'ancienne invitation arrive sur `/test/room/join?room=AB12`, un seul
chargement, le worker et les caches d'avant ont disparu.

### Lot 200 — Une œuvre possédée ne peut pas être voulue

Dernière incohérence de la passe bureau : un jeu de société possédé et
dans les envies s'affichait « Possédé » sous le filtre Envies. Les tomes
avaient la règle depuis la V21 (le serveur refuse de vouloir ce qu'on
possède, 409) ; les œuvres entières ne l'avaient pas. Le serveur la tient
maintenant pour les deux, par le même message en français ; la migration
V38 efface les envies d'œuvres entières déjà possédées (la possession
gagne, l'envie part), sans toucher aux envies de tomes. L'acquisition
levait déjà l'envie (QuickAddService). Sur la fiche, le cœur du bandeau ne
se propose plus sur une œuvre possédée ; il reste tant qu'une envie
d'avant la règle existe, pour pouvoir la retirer.

Vérifié : 1 315 tests backend après `test-compile` (le nouveau test
`refuses_a_whole_work_that_is_already_owned`, la migration jouée par les
tests d'intégration), 516 tests web, typecheck, lint.

### Lot 207 — Les totaux des éditions françaises

15 des 19 séries manga n'avaient aucun total d'édition : l'app ne pouvait pas dire ce qui manque.
Une tâche de fond le remplit : le total est le plus haut numéro de tome sorti en France pour cette
édition, il grandit avec la série. Un tome en précommande ne compte pas avant sa date. « Série
terminée en France » ne s'affiche que si une source dit l'œuvre finie et que la liste française en
a le compte exact. Une réponse partielle écrit le total mais laisse l'édition à revoir, et une série
qui échoue passe derrière les autres. Un total saisi à la main doit viser une édition que la série a
vraiment (une faute de frappe est refusée, pas créée). Migration V40.

Vérifié : voir la ligne du lot 210.

### Lot 208 — Des sorties qui se mettent vraiment à jour

Une source muette (la BnF qui coupe la connexion) arrêtait toute la passe : celle du 7 octobre avait
relu 0 série sur 3. Une série muette ne l'arrête plus (arrêt après 3 muettes d'affilée), une série
en pause chez l'éditeur est relue, une passe manquée la nuit est rattrapée, et une réponse partielle
ne remet jamais à neuf une ligne périmée. La ligne des sorties compte depuis la dernière mise à jour
réussie, dit quand une source ne répond pas, et annonce la prochaine passe. Migration V41.

Vérifié : voir la ligne du lot 210.

### Lot 209 — Une œuvre et ses éléments, pour tous les types

Le socle de la fiche unique côté serveur : `GET /api/works/{id}` donne les éléments d'une œuvre (tomes
d'une édition, jeu de base et extensions, variantes d'un type personnalisé, ou l'œuvre seule), ce
que j'ai, ce qui manque et la prochaine sortie ; `GET /api/works` et `/api/works/summary` pour
l'accueil. Chaque univers dit de quoi une œuvre est faite, le cœur compte. Une copie de l'œuvre
entière ou d'un tome sans numéro n'est plus perdue. Le statut du collectionneur (en cours, en pause,
abandonnée) se règle par œuvre : en pause ou abandonnée, les manques restent listés mais ne
comptent plus. Le mois et « aujourd'hui » suivent l'heure de Paris. Migration V42. Aucun écran ne
s'en sert encore.

Vérifié : voir la ligne du lot 210.

### Lot 210 — La barre de verre et les couleurs de la jaquette

Les en-têtes laissent place à la barre flottante en verre du prototype : Accueil · Sorties · À
acheter · Partager · IozyTest, le champ « Chercher ou ajouter » et l'avatar ; sous 1024 px, la même
liste dans une capsule en bas. IozyTest porte la même barre, et sans compte n'y garde que Sorties.
Deux teintes sont tirées de la jaquette du moment (sombre pour le fond, vive pour l'accent), calculées
pour garder tout texte en AA sur la pire jaquette ; la terracotta reste en secours et l'app dit
discrètement quand un hôte d'image refuse le CORS. Le fond plein écran flouté vient de l'œuvre qui a
bougé en dernier, jamais d'une œuvre hors collection. Un tome manquant a le contour qui respire et
se nomme « Tome N : je l'ai ».

Vérifié (les quatre lots réunis) : 1 466 tests backend, 668 tests web, typecheck, lint,
contraste AA (124 combinaisons), frontières, build ; kit ; IozyTest 150 + 220 tests ; 21 parcours
e2e.

### Lot 211 — Extensions et licences, comptées une fois

Un jeu de société liste ses extensions (BGG), un jeu vidéo les autres jeux de sa licence sur la même
console (IGDB) ; « je l'ai » sur l'un d'eux crée la copie sur la bonne console. Une extension ou un
jeu de licence qu'on ne suit pas reste affiché sans entrer dans le total ni dans les manques ; une
licence se suit console par console dès deux jeux possédés. Dans les listes, un même objet n'est plus
compté sous deux œuvres. Une réponse d'erreur d'un fournisseur n'est plus retenue comme « rien
trouvé » ; sans clé ou sans réponse, la fiche dit qu'elle se contente du catalogue.

Vérifié : voir la ligne du lot 216.

### Lot 212 — L'accueil « ta semaine »

L'app s'ouvre sur l'accueil du prototype : l'œuvre du moment en une (sortie de la semaine, sinon ce
qui manque), « presque fini », les sorties de la semaine et une jauge, puis les rayons par catégorie
avec leurs dernières jaquettes. Les œuvres suivies sans être possédées y figurent ; « presque fini »
ne cite jamais une œuvre au total inconnu. La collection reste sous `/collection`, fermée aux
visiteurs.

Vérifié : voir la ligne du lot 216.

### Lot 213 — Une seule fiche pour toutes les catégories

La fiche d'une œuvre est refaite sur les œuvres et leurs éléments : titre en grand, compte et anneau,
grille des éléments à la forme du type, prochaine sortie, statut en cours, en pause ou abandonnée.
Un clic sur un manquant l'ajoute (par son numéro, par l'élément, ou l'œuvre entière en demandant la
console quand il y en a plusieurs) ; le retrait se fait en deux temps et retire toutes les copies de
l'élément. Le total d'une édition se saisit sur place. Un type personnalisé a la même fiche. À
l'intégration, la fiche suit ce que le serveur du lot 211 sait réellement posséder en un clic.

Vérifié : voir la ligne du lot 216.

### Lot 214 — IozyTest : partie rapide et podium

L'accueil d'IozyTest demande « On joue ? » et lance une partie rapide en un clic, avec 20 extraits
par défaut tirés des seules questions jouables ; « Retour » y ramène. Une partie finit sur un podium,
où le lecteur d'écran dit aussi quelle place est la sienne.

Vérifié : voir la ligne du lot 216.

### Lot 215 — Les sorties en compte à rebours, et dans l'agenda

La page Sorties devient un compte à rebours, avec un lien secret à ajouter à son agenda (flux `.ics`) ;
couper l'ancien lien demande confirmation, et un lien mort ne reste pas affiché. Les manques d'une
œuvre en pause ou abandonnée n'y figurent plus. L'état des données de sorties tient en une ligne ; un
visiteur n'est pas renvoyé vers un bouton qu'il n'a pas. Migration V45.

Vérifié : voir la ligne du lot 216.

### Lot 216 — À acheter, et le budget du mois

La page « À acheter » réunit les sorties à venir, ce qui manque aux collections en cours et les
envies, avec « je l'ai » sur place (annulable) ; une œuvre voulue entière garde sa propre ligne. Elle
montre la dépense du mois par date d'achat et un budget mensuel facultatif, arrondi au centime. Une
ancienne analyse d'achat au score plat de 50 n'affiche plus de verdict. Migration V46.

Vérifié (les six lots réunis) : 1 559 tests backend, 738 tests web, typecheck, lint, contraste AA
(124 combinaisons), frontières, build ; kit ; IozyTest 150 + 252 tests et build ; 28 parcours e2e.

### Lot 219 — Le mur en couleurs

L'accueil ne montre plus que ce qui bouge : les arrivées des trente derniers jours, les sorties à
moins de 90 jours (grises, avec leurs jours), les séries à compléter (un seul bloc : la jaquette de
la série puis les tomes qui manquent, assombris et numérotés, « +N » au-delà de deux), les envies et
les idées de l'IA, teintées d'une couleur de la palette (une couche « couleur » et une couche
« multiplier », pour que même une jaquette blanche se teinte). Une série terminée, abandonnée ou
simplement possédée reste dans la collection. Des pavés de couleur glissent entre les jaquettes ce
que les images ne disent pas (prochaine sortie, tomes pour être à jour, budget, arrivées du mois),
chacun seulement quand son chiffre existe. L'ordre suit un motif fixe de genres : les couleurs et
les tailles alternent quelles que soient les données, la grille comble ses trous. À gauche,
l'affiche : le nombre de choses à suivre, leur détail, la légende. Sur téléphone, l'affiche se
réduit au chiffre et à la légende pour que le mur commence au premier écran.

Un clic ouvre la fiche ; le petit bouton rond retourne la tuile (demi-tour 3D) : pourquoi elle est
là et son action, « J'ai le tome N » (le « Je l'ai » de « À acheter », partagé dans
`common/hooks/useJeLAi`) ou « Ajouter à mes envies ». Échap la remet, le focus suit, le dos n'existe
que pendant qu'il se voit. Au doigt, pas de bouton sur chaque jaquette : un appui long retourne. Le
serveur garde 8 idées au lieu de 4 (une sur trois au moins) ; pendant qu'elles arrivent, des
carrés qui respirent gardent leur place. La page « À acheter » relit sa liste à chaque arrivée,
puisque l'accueil la garde en cache.

Retirés : `useSemaine` et `phrases`, morts depuis le mur. Les parcours e2e qui attendaient encore
« Ta semaine » (création de compte, porte, profil, import), la barre à cinq liens et le titre « Ta
liste » de « À acheter » suivent l'interface actuelle.

Vérifié : 760 tests web (les 3 échecs de `ReleasesPage.test.tsx` précèdent ce lot : la page des
sorties a été refaite sans ses tests), typecheck, lint, contraste AA (156 combinaisons), frontières ;
28 parcours e2e sur 29 (`releases.spec.ts`, même cause) ; captures bureau et téléphone, thèmes
sombre et clair, sur une collection de démonstration de la pile e2e.

### Lot 220 — La tuile se retourne au clic

Sur le mur, un clic (ou un toucher, ou Entrée) sur une jaquette retourne la tuile, au lieu d'ouvrir
la fiche : le dos dit pourquoi elle est là, et son titre mène à la fiche. Le bouton rond n'apparaît
plus que sur la tuile retournée, après le demi-tour, pour la remettre ; Échap ou un clic hors de la
tuile la remet aussi, mais pas un clic sur son dos (un double-clic la défaisait aussitôt). Le focus
suit sans faire défiler la page. L'appui long au doigt disparaît, devenu inutile. Sous Firefox
(Zen), les idées semblaient tourner deux fois : leur teinte se mélange (`mix-blend-mode`), ce qui
aplatit la 3D de la carte. La teinte est retirée le temps du retournement, aller et retour, puis
revient en fondu ; au survol elle était déjà effacée. Les clés des idées perdent leurs espaces.

Vérifié : 762 tests web (dont `TuileMur.test.tsx`, mutation attrapée ; les 3 échecs de
`ReleasesPage.test.tsx` précèdent ce lot), typecheck, lint ; parcours e2e de l'accueil.

### Lot 221 — Les tests des sorties suivent la frise

La page des sorties est devenue une frise autour d'aujourd'hui sans que ses tests suivent : trois
tests unitaires et le parcours e2e attendaient encore le grand compte à rebours. Ils gardent
maintenant les règles de la frise : ce qui sort, dans l'ordre des dates et avec ses jours ; un filtre
qui ne garde que sa catégorie ; le précommandé sur ce qui manque, un lien sur ce qu'on possède.

Vérifié : 766 tests web sur 766 (mutations de l'ordre et du filtre attrapées), typecheck, lint ;
29 parcours e2e sur 29.

### Lot 222 — Passe de captures, et les pages qui sont parties

Passe de captures sur la pile d'aperçu (copie des données du propriétaire), bureau sombre et clair,
téléphone sombre. Deux défauts corrigés : sur À acheter, « 0,00 € » se cassait avant le signe
euro (la taille suivait la fenêtre, pas le panneau de 440 px ; elle se règle maintenant sur la
largeur du panneau et la longueur du montant) ; une série au total inconnu dit « Il t'en manque
au moins 44 », puisqu'on ne compte que les trous avant le dernier tome possédé.

Découvrir, Suggestions et le Bilan comme page étaient devenus inatteignables depuis la barre ; la
refonte les retire comme pages. Leur contenu vit ailleurs : séries à compléter et idées sur le mur,
analyse d'annonce sur À acheter, sorties sur Sorties, bilan en image sur Partager, Tier Lists depuis
le Profil. Les anciennes adresses mènent à l'accueil, à À acheter et à Partager. Ce qui ne revient
nulle part : le coût estimé pour finir une série (« 18 € théorique ») de l'écran Suggestions.

Vu sans être un défaut : les jaquettes BnF manquent quand la BnF coupe la connexion après une
rafale (le repli s'affiche), et une jaquette externe lente laisse sa case vide jusqu'à son fondu.

Vérifié : 753 tests web, typecheck, lint, frontières ; 27 parcours e2e sur 27 (celui de Suggestions
part avec sa page) ; redirections et retours sur le serveur de dev branché sur la pile d'aperçu.

### Lot 223 — Le coût pour finir une série, sur À acheter

Le coût estimé pour compléter une série, que montrait l'écran Suggestions retiré au lot 222, revient
sur les lignes « à compléter » d'À acheter : « il t'en manque 4 · ~30,00 € (marché) », avec sa base
(marché, théorique, estimation IA). Le serveur chiffre une édition de référence connue ; la ligne ne
liste que les tomes déjà parus, donc le coût est ramené à ses tomes, au même prix moyen. Une série
sans édition chiffrée n'affiche rien, jamais une estimation inventée.

Vérifié : 758 tests web (mutation du calcul attrapée), typecheck, lint, frontières ; parcours e2e
d'À acheter (deux tomes à 9 € : « ~18,00 € (théorique) ») ; sur la copie des données, Death Note
affiche ~30,00 € (marché), le chiffre de l'ancien Découvrir.

### Lot 224 — Les destinations sous un même grand titre

Côte à côte, les écrans de la barre ne se ressemblaient pas : Sorties s'ouvrait sur son nom en très
grand, Collection, ses salles et le Catalogue sur le petit titre de 24 px des écrans d'outils. Un
composant commun, `GrandTitre` (sur-titre facultatif, nom en police d'affichage de 3,25 à 8,5 rem,
ligne qui compte, commandes à droite), porte maintenant Sorties, Ma collection, chaque salle et le
Catalogue. Les écrans d'outils (Éditions, Types, Réglages) gardent `EnTeteSection`. La salle perd sa
pastille de couleur : le nom suffit, et son compte devient « 7 titres ».

Vérifié : 758 tests web, typecheck, lint, contraste AA (156 combinaisons), frontières ; 28 parcours
e2e sur 28 ; captures avant et après à 1 280 px et 390 px sur la copie des données, sans débordement.

### Lot 225 — Le socle « fond nu, un aplat »

L'audit d'harmonie (18 tailles de texte, 50 boutons, 8 rayons, 3 largeurs) a montré deux directions
appliquées sans règle : le verre du plein cadre et les aplats de la couleur franche. Le propriétaire a
retenu « fond nu, un aplat » : le contenu se pose sur le fond, un seul aplat de couleur par écran
porte son chiffre, le verre ne sert qu'aux commandes ; angle droit pour les images et la couleur,
pilule pour ce qu'on touche. Le socle : une échelle de sept tailles (`text-mention`, `-secondaire`,
`-corps`, `-section`, `-bloc`, `-outil`, et le géant), les quatre boutons en pilule, l'utilitaire
`aplat`, le gabarit `PageAffiche` et son `AplatChiffre`, et une largeur Outil de 760 px.

### Lot 226 — Collection en affiche

Ma collection reprend le gabarit de l'accueil et d'À acheter : à gauche, l'aplat « 96 objets dans ta
collection », l'index des rayons avec leurs comptes en grand (celui qu'on lit s'allume), puis les vues
et les filtres ; à droite, les salles posées sur le fond, sans leur vitre teintée. Sur téléphone,
l'affiche passe au-dessus et la barre des rayons reste collée.

### Lot 227 — La fiche, les tomes d'abord

Une seule colonne : le titre et une petite jaquette, puis le chiffre en bandeau (aplat carré) avec
le statut et la mise de côté sur la même ligne, puis tous les tomes sur toute la largeur, au-dessus
de la ligne de flottaison à 1 280 px. « De quoi ça parle » et « Où j'en étais » sont ouverts d'emblée,
sous les tomes (le serveur garde chaque texte en mémoire). Les faits perdent leurs boîtes, les tomes
leurs arrondis.

Vérifié (225 à 227) : 758 tests web, typecheck, lint, contraste AA ; 28 parcours e2e sur 28 ;
captures sur la copie des données à 1 280, 2 000 et 390 px (manga, jeu vidéo, jeu de société).

### Lot 228 — Statistiques en affiche

Statistiques quitte la colonne de 672 px pour le gabarit des destinations : l'aplat « 96 exemplaires
possédés », puis, sur le fond, les œuvres, les envies et les expériences en chiffres géants, le
graphique des entrées sur toute la largeur dans la couleur de la jaquette, la valeur et un bilan par
rayon. Les tags se lisent en liste, plus en boîtes.

### Lot 229 — Profil en gabarit d'outil

Le Profil passe à la colonne de 760 px : le pseudo à 48 px, les réglages en lignes sur le fond. Les
trois cartes du bas (réglages de partage, Tier Lists, valeur) font doublon avec Partager (lot 217) et
Statistiques : trois lignes y mènent désormais. La spécification du Profil commun (pseudo, couleur,
apparence, titres, son, données, administration discrète) ne les prévoyait pas.

Vérifié (228 et 229) : 751 tests web, typecheck, lint, contraste AA, frontières, build ; 28 parcours
e2e sur 28 ; captures sur la copie des données.

### Lot 230 — À acheter et Partager sur le fond

La liste d'À acheter quitte son panneau de verre : ses lignes se posent sur le fond, un filet entre
elles, ses vignettes à angle droit, son titre à 28 px. Sur Partager, les quatre sections (ce que
montre la page, incontournables, cadeaux, bilan) perdent leurs panneaux et prennent le même titre de
28 px ; l'aperçu de la page publique garde son cadre, puisqu'il montre une autre page.

### Lot 231 — Le Catalogue en rayons nus

Les rayons du Catalogue perdent leur dégradé arrondi et prennent la tête des salles de Collection
(nom à 28 px, compte à côté). `CoverTile`, la jaquette du Catalogue, passe à l'angle droit.

### Lot 232 — Le gabarit Outil partout

Trois leviers communs : le titre de niveau 1 d'`EnTeteSection` passe à 48 px, la largeur par défaut
des écrans d'outils de 672 à 760 px (la largeur `narrow` disparaît), et `CLASSE_CARTE` devient un
groupe sur le fond, un filet au-dessus. Les cartes `bg-surface` de Tier Lists, Éditions, Types et de
l'analyse d'annonce suivent ; feuilles, menus et sous-boîtes de formulaire, qui sont des commandes,
restent. Les champs deviennent des pilules, comme les boutons. Le titre du classement général passe
à 48 px.

Vérifié (230 à 232) : 751 tests web, typecheck, lint, contraste AA, frontières, build ; 28 parcours
e2e sur 28 ; tailles des titres mesurées sur neuf écrans d'outils (48 px) ; captures sur la copie
des données, page de connexion comprise.

### Lot 233 — Le mur prend la couleur des jaquettes

La dernière entorse à « une seule source de couleur » : les tuiles de couleur du mur suivaient une
palette fixe de cinq teintes, sans lien avec les jaquettes voisines. Le propriétaire a choisi la
jaquette. Chaque tuile se colore maintenant d'une jaquette : la sienne, ou celle de l'œuvre dont parle
un pavé (la prochaine sortie, la série la plus proche d'être complète, la dernière arrivée) ; le pavé
du budget, qui ne parle d'aucune œuvre, prend la couleur de la page. Même dérivation que le fond
(`deriverTeintes`), donc mêmes règles de contraste : la teinte vive et son encre pour un aplat, la
teinte du thème sombre pour un chiffre posé sur une jaquette assombrie. Les chiffres de la colonne
d'affiche passent à la couleur de la page. La palette disparaît du CSS et du script de contraste.

Vérifié : 752 tests web (mutation de la règle des pavés attrapée), typecheck, lint, contraste AA
(124 combinaisons), frontières, build ; 28 parcours e2e sur 28 ; accueil capturé en sombre et en clair
sur la copie des données.

### Lot 234 — IozyTest, app voisine

IozyTest faisait tache : une pastille de la barre d'IozyCore, au rang de Collection ou Sorties, alors
qu'il ne touche à rien de la collection. Le propriétaire en a fait une app voisine. IozyCore ne garde
que ses cinq destinations ; sa marque ouvre le sélecteur d'apps (IozyCore, IozyTest, toutes les apps),
sur bureau comme sur téléphone, où le bouton manette disparaît. IozyTest ne recopie plus la barre de
la collection ni son champ « Chercher ou ajouter » : sa barre porte ses destinations, Jouer et
Éditeur, et sa marque le même sélecteur. Le raccourci Éditeur de son en-tête, en double, part.

IozyTest suit le système : titres d'écran à 48 px et de section à 28 px, ses cartes (`ds.card`) et
l'éditeur posés sur le fond. Dans IozyKit, `iozy-btn` et `iozy-field` deviennent des pilules. Le test
de navigation d'IozyTest, périmé (il attendait quatre liens vers IozyCore), est remplacé.

Reste : les contrôles internes de l'éditeur d'IozyTest (une vingtaine de rayons écrits à la main).
Le menu du sélecteur n'apparaît que sous /core/ et /test/ (seule à la racine, chaque app n'a qu'un lien).

Vérifié : `npm run check` à la racine (kit 142 paires AA, IozyCore 752 tests, IozyTest 260 tests
front), tests du serveur IozyTest, typecheck et lint des deux apps ; 28 parcours e2e d'IozyCore.

### Lot 235 — IozyTest et IozyKit reprennent leur dépôt

Le propriétaire a voulu séparer les apps : un catalogue de collection et un jeu de blindtest n'ont ni
les mêmes utilisateurs ni le même rythme. IozyTest et IozyKit quittent ce dépôt avec leur historique
(`git filter-repo`), relié à celui de leurs anciens dépôts par un commit de fusion, sans rien
réécrire : IozyKit retrouve `IozyKit` (tag `v0.1.0`), IozyTest retrouve `blindtest-webapp`, renommé
`iozytest`. Ce dépôt redevient celui d'IozyCore et du site.

Le web lit la charte depuis l'archive HTTPS du tag (pas `github:`, qui exigerait git et une clé SSH
dans l'image et en CI) ; son image se construit depuis `iozycore/web`. La pile locale construit
IozyTest depuis le clone voisin `../iozytest`. La CI ne garde que les contrôles et les images
d'IozyCore ; IozyTest a ses propres contrôles. L'image `iozytest-app` du NAS n'est plus publiée.

Vérifié : 752 tests web, typecheck, lint, contraste AA, frontières, build sous /core ; 28 parcours
e2e ; pile Docker reconstruite depuis les nouveaux contextes, 34 contrôles de déploiement sur :8081 ;
IozyTest seul (lint, build, 150 tests serveur, 260 tests front, image Docker) dans son dépôt.

### Lot 236 — Passe bureau après la refonte

Passe de captures en 1 280 × 900, sombre et clair, des 25 écrans d IozyCore sur la copie des données du propriétaire
(pile d aperçu reconstruite depuis `main`). Un seul défaut réel : l étagère débordait de 26 px dans une gouttière de
24 px, donc la Collection et chaque rayon défilaient de 2 px sur le côté. La marge suit maintenant la gouttière.

Pas des défauts : les couvertures de la BnF qui échouent (la BnF coupe l IP après quelques dizaines de requêtes ; le
proxy répond 502 et l écran montre la lettre de repli) et les rails du bas vides sur une capture pleine page
(`content-visibility`, pleins dès qu on défile). Le script `tools/apercu-captures.mjs` refait cette passe ; le thème se
règle par `localStorage` (`iozycore.theme`), pas par `prefers-color-scheme`.

Vérifié : 0 débordement sur les 25 écrans après correction, 28 parcours e2e. Pas relu au niveau du mobile (lot suivant).

### Lot 237 — La pile locale sans IozyTest

Depuis qu'IozyTest a son dépôt, `docker compose up` échouait sans clone voisin et ne lançait rien.
IozyTest passe derrière le profil `iozytest` (`docker compose --profile iozytest up --build`). Sans
lui, `/test/` répond par une courte page en français (503, « IozyTest n'est pas lancé ») au lieu
d'un 502 brut ; `check:deploiement` vérifie cette page et l'annonce en avertissement (normal en local,
une panne sur le NAS).

Vérifié : pile reconstruite sans le clone, 34 contrôles de déploiement sur :8081.

### Lot 238 — Passe mobile après la refonte

Les 21 écrans d'IozyCore en 390 × 844, sombre et clair, sur une collection jetable (pile e2e,
jaquettes AniList). Aucun débordement. Trois défauts corrigés : le bandeau du chiffre de la fiche
s'arrêtait 15 px avant la gouttière (il prend toute la largeur sur téléphone) ; la case « édition
dépassée » de l'analyse faisait 40 px de haut ; le bouton de fichier de la restauration était le
dernier bouton carré écrit à la main (pilule). Sorties, vide et jamais cherchée, disait deux fois
la même chose avec le bouton loin en bas : l'état vide porte maintenant le seul bouton « Chercher
les sorties », et la page garde son grand titre.

Vérifié : 753 tests web (mutation de la ligne cachée attrapée), typecheck, lint ; bandeau mesuré
de 16 à 374 px.

### Lot 239 — Les jaquettes de la BnF gardées par le serveur

La BnF coupe une adresse un quart d'heure après une rafale, et une étagère de série longue demande
des dizaines de jaquettes d'un coup, à chaque visite. Les jaquettes BnF passent maintenant par
`/api/covers/image` : le serveur garde chacune sur le volume média après la première lecture,
appelle un hôte deux fois à la fois (la BnF à 400 ms d'écart au moins), laisse tranquille un hôte
muet cinq minutes, et retient une jaquette absente un jour. Un 500 de la BnF veut dire « pas de
jaquette », pas une panne. La page publique, sans session, charge la BnF en direct ; ailleurs, un refus du serveur montre le
repli, jamais un chargement direct (ce serait la rafale qu'on évite). Seule la BnF est mise au repos.
L'image crée `/app/media` pour son utilisateur : un volume neuf est inscriptible.

Vérifié : 1 612 tests backend, tests du magasin et du lecteur ; en direct, une jaquette gardée
répond en 7 ms au lieu de 690 ms et se trouve dans `/app/media/covers`.

### Lot 240 — Vérifier sans réseau

Le parcours 3 de la conception (vérifier avant d'acheter, même sans réseau) n'était pas tenu : l'app
iOS est hors service et l'app web ne s'ouvrait pas sans serveur. L'app garde maintenant une copie de
poche de la collection sur l'appareil (`GET /api/works/pocket` : chaque œuvre possédée ou voulue,
avec les numéros possédés et manquants), relue à chaque ouverture et après chaque ajout. Quand le
serveur ne répond pas, la porte ouvre « Ta collection, sans réseau » : une recherche dans la copie,
qui dit sa date et que les ajouts suivants n'y sont pas (« Tu as : 1 à 5, 7, 8 · il te manque : 6 »).
Le même écran s'ouvre quand l'appareil perd le réseau alors que l'app était ouverte. La copie
s'efface à chaque connexion, visite et déconnexion. Rien ne s'écrit depuis cet écran.

Vérifié : test de contrat (possédés 2, 4 ; manquants 1, 3), 764 tests web ; build de production
avec service worker dans Chromium à 390 px, réseau coupé : la copie répond pour One Piece.

### Lot 241 — Le scan par caméra sur iPhone

Safari n'a pas `BarcodeDetector` : sur iPhone, le scan disait « pas supporté » et renvoyait à la
saisie de l'ISBN. Le propriétaire a accepté une bibliothèque : `barcode-detector` 3.2.3 (MIT, lecteur
zxing en WebAssembly). Elle n'est chargée que là où le navigateur n'a pas son lecteur, au moment où
le scan démarre (415 Ko compressés). Son `.wasm` est servi par l'app (`/core/assets/`, en
`application/wasm`), pas par le CDN public qu'elle prend par défaut. L'écran dit « Lecteur intégré à
l'app : ce navigateur n'a pas le sien », et le bouton annonce « Préparation du lecteur… » pendant le
chargement. Sans caméra, la saisie de l'ISBN reste le secours.

Vérifié : tests du choix du lecteur et de l'adresse du `.wasm`, 768 tests web, typecheck, lint ;
build de production dans Chromium privé de `BarcodeDetector`, une fausse caméra filmant un EAN-13 :
le code 9782505000334 est lu et cherché. Pas essayé sur un vrai iPhone.

### Lot 242 — Fin de la consolidation

Ce qui restait après les lots 237 à 241 :

- `USER_JOURNEYS.md` décrivait encore Découvrir (retiré au lot 222) et l'ancienne barre. Chaque
  ancien parcours de Découvrir renvoie à l'écran qui l'a remplacé, Sorties est décrite en frise, la
  vérification sans réseau (45 ter) et le scan sur iPhone y entrent, la carte suit les cinq
  destinations.
- Le client web de Découvrir (`discover`, `getLatestReleases`) n'était plus appelé : retiré. Les
  routes du serveur restent, listées comme sans écran.
- Les jaquettes gardées plafonnent à 500 Mo (`COVERS_CACHE_MAX_MB`), les plus anciennes partent ;
  une jaquette n'attend plus son tour que 6 s, pour ne pas retenir les autres requêtes de la page.
- Sept réglages documentés dans `.env.example` n'arrivaient pas à l'API (aucun compose ne les
  passait) ; les compose du NAS perdaient aussi le choix du modèle Gemini. Les trois compose les
  passent, avec les valeurs par défaut de l'API.
- La restauration renvoyait à « Emporter ma collection », libellé disparu : elle nomme Profil ▸ Mes
  données ▸ Télécharger en JSON. `EXPLOITATION.md` corrigé de même, et explique le dossier des
  jaquettes.

Vérifié : 1 616 tests backend, 768 tests web, typecheck, lint ; `docker compose config` sur les trois
fichiers ; l'API reconstruite voit les six réglages ; 34 contrôles de déploiement.

### Lot 243 — L'app iOS retirée

L'app iOS en SwiftUI était hors service depuis le 2026-08-29 (elle n'ouvrait pas de session). Le
téléphone passe désormais par l'app web installée, qui scanne avec la caméra (lot 241) et vérifie
sans réseau (lot 240). Le propriétaire a choisi de la retirer : le dossier `iozycore/ios` quitte le
dépôt, son code reste dans l'historique git (dernier état : commit `f18a8cae`). Les README, les
`CLAUDE.md`, la conception et le `.gitignore` ne la citent plus que comme retirée ; le README
d'IozyCore perd sa partie iOS et ses dépannages Xcode.

### Lot 244 — Un liseré autour des groupes du mur

Sur le mur, les tuiles se touchent sans joint. Une série à compléter (sa jaquette et les tomes qui
manquent) se lisait mal comme un seul groupe à côté des tuiles voisines. Le propriétaire a choisi,
parmi trois planches (liseré, joints entre toutes les tuiles, bandeau sous le groupe), le liseré :
un cadre de 3 px dans la teinte de la jaquette (`--mur-fond`) entoure les tuiles à plusieurs
jaquettes, et elles seules. Le mur reste collé, le groupe se lit d'un coup d'œil. Le cadre passe
sous le nom qui glisse au survol et ne prend pas le clic.

Vérifié par la mesure, sur une page d'essai retirée ensuite : le cadre couvre toute la tuile
groupée, la tuile à une jaquette n'en a pas, le clic au bord retourne la tuile. 778 tests web,
typecheck, lint ; l'image web reconstruite sert la règle.

### Lot 245 — Une seule tuile par série à compléter

Le liseré du lot 244 soulignait un groupe qui apportait peu : quand un tome n'a pas sa propre
jaquette, la tuile répétait celle de la série, assombrie, deux ou trois fois côte à côte. Le
propriétaire a choisi, parmi trois planches, une tuile par série dont la taille veut dire quelque
chose :

- la tuile montre la jaquette du prochain tome qui manque (celle de la série s'il n'en a pas), avec
  son numéro, et « +4 » en petit quand il en manque d'autres ;
- il n'en manque qu'un : la tuile est grande (2 × 2), car cet achat termine la série ; sinon elle
  est petite (1 × 1) ;
- la tuile prend la teinte de la jaquette qu'elle montre.

Les tuiles à plusieurs jaquettes disparaissent du mur, et le liseré avec elles. Écartées : une
tuile qui grandit avec le nombre de tomes manquants (le mur montrerait les plus gros trous, rarement
les achats les plus pressés) et un groupe gardé seulement quand le tome a sa propre jaquette (un mur
moins régulier).

Vérifié par la mesure, sur une page d'essai retirée ensuite : 240 × 240 pour « le dernier qui te
manque », 120 × 120 et « 12 +4 » pour cinq tomes manquants, une jaquette chacune. 779 tests web
(deux règles prouvées par mutation : la grande tuile, le « +N »), typecheck, lint, frontières.

### Lot 246 — Sauvegarde de nuit et restauration (F-02)

Le service `backup` de `docker-compose.nas.yml` fait un `pg_dump` compressé chaque nuit à 4 h, le garde 30 jours et
écrit `LAST_SUCCESS` seulement après avoir relu le fichier (gzip valide, fin du dump présente). Il rattrape au démarrage
si la dernière sauvegarde a plus d'un jour. `restore.sh` rejoue un fichier en une transaction. Procédure pas à pas dans
`docs/EXPLOITATION.md`, §4. Un `.gitattributes` force la fin de ligne LF des `.sh` (un CRLF casse le script dans le conteneur).

Vérifié sur une pile jetable : 1 000 lignes sauvegardées, rejouées dans une seconde base vide (1 000 lignes, mêmes
valeurs), un fichier corrompu refusé (code 1), un redémarrage sans nouvelle sauvegarde quand la dernière est récente.
Un premier essai a échoué sur une vraie erreur : le marqueur de fin de dump est suivi d'une ligne `\unrestrict` (pg 16).

**Reste pour clore F-02** : la restauration sur le vrai NAS, l'affichage de la date dans l'app (F-05), la sauvegarde
avant migration. Statut laissé « en cours » dans `docs/produit/11-priorites.md`.

### Lot 247 — `main` se construit de nouveau (F-10)

Le commit du lot 245 (`cd5a8d22`) avait supprimé `AppSwitcher.tsx` par erreur. Trois fichiers l'importent encore
(`BarreDuHaut.tsx`, `EnTeteMobile.tsx`, `AuthPage.tsx`) : depuis, la CI de `main` échouait au contrôle de types (TS2307).
Le fichier revient tel qu'il était avant sa suppression ; rien d'autre ne change.

Vérifié : 779 tests web, typecheck, lint, frontières, build. Puis le sélecteur dans Chromium, sur une construction
sous `/core/` avec une API simulée : page de connexion, barre du bureau, en-tête du téléphone. Il ouvre ses trois liens
(IozyCore, IozyTest, toutes les apps) ; Échap et un clic ailleurs le ferment. En local, deux faux échecs sans rapport :
un `node_modules` en retard (`npm ci`) et un `tokens.css` que git avait réécrit en CRLF (`npm run charte`).

La note du lot 245 dit le typecheck passé, ce qui est impossible sans ce fichier : la suppression est entrée dans le
commit après les contrôles. **Reste pour clore F-10** : une garde qui contrôle le commit lui-même, ou la CI après
l'envoi (F-10.2).

### Lot 248 — La fin de lot contrôle le commit lui-même (F-10.2)

`npm run check:commit` (dans `iozycore/web/`) extrait le commit seul dans un dossier jetable, avec les fins de ligne LF
du runner, l'installe depuis son verrou et rejoue les étapes du job « Contrôles web » telles que ce commit les écrit
dans `deploiement.yml`. La copie de travail et son `node_modules` restent intacts. La fin de lot le lance entre le
commit et l'envoi, puis lit le run de la CI de ce commit (`.claude/skills/fin-de-lot`).

Vérifié : sur `cd5a8d22`, le commit du lot 245, il s'arrête au contrôle de types sur les trois TS2307 que la CI avait
vus, alors que la copie de travail passe. Sur `e424648c`, les six étapes passent en 1 min 9 s. Aucun dossier ne reste.

Le backend n'a pas d'équivalent local (il demande Docker) : sa garde reste la CI du commit poussé. **F-10 est close** :
`main` se construit (CI verte depuis `e424648c`), et la fin de lot contrôle le commit lui-même avant de le pousser.

### Lot 249 — La date de la dernière sauvegarde dans l'app (F-02)

**Administration ▸ Cette instance** montre la dernière sauvegarde valide, ce qu'elle pèse et combien sont gardées
(« Cette nuit, 4 h · 48 Mo »). L'API (`GET /api/admin/backup`, administrateurs seulement) lit en lecture seule le
dossier du service de sauvegarde (`IOZYCORE_BACKUP_DIR`, monté par `docker-compose.nas.yml`) ; l'heure vient de
`LAST_SUCCESS`, jamais d'un fichier seul. Aucun dossier réglé, un dossier illisible, aucune réussite : l'écran le dit
et demande un regard. Une nuit manquée suffit (26 h), plus tôt que les 48 h de la fiche : la sauvegarde rattrape seule
un NAS éteint à 4 h, une nuit sans sauvegarde est donc une panne. La carte renvoie alors au guide d'exploitation, § 4.

Vérifié : les tests du lecteur (6) et du contrat (403 pour un compte ordinaire), 12 tests de la phrase (deux mutations
attrapées). Sur une pile jetable avec le service de sauvegarde : « Aujourd’hui, 12 h 57 · 1 Ko », puis, le dossier
vieilli de quatre jours, « Rien depuis 4 nuits » en alerte, en bureau et mobile, sombre et clair.

**Reste pour clore F-02** : la sauvegarde avant chaque migration, et une restauration sur l'installation réelle.

### Lot 250 — Les réponses de l'IA gardées en base

Cinq appels à Gemini, recensés : la fiche d'une édition, l'estimation d'un prix d'occasion, le résumé d'une œuvre,
la lecture des photos d'une annonce et les recommandations de l'accueil. Les quatre premiers ont une entrée fixe
(même série, même œuvre jusqu'au même tome, mêmes photos : même réponse) ; ils passent désormais par `GeminiClient`
(module `core`), qui garde la réponse dans `ai_response_cache` (V51). La clé est l'empreinte SHA-256 du type d'appel,
de la version du prompt, du modèle, du compte quand il le faut et de l'entrée normalisée (casse, espaces, Unicode,
octets des images). Seule une réponse lisible est gardée : un 429, un 503, une panne réseau ou un texte illisible ne
laissent rien, et l'appel suivant redemande. Une base qui ne répond pas fait seulement sauter le cache.

| Appel | Portée | Durée |
|---|---|---|
| Fiche d'édition | partagée | 90 jours |
| Résumé d'une œuvre (remplace le cache en mémoire, perdu à chaque redémarrage) | partagée | 180 jours |
| Lecture des photos | le compte qui les envoie (`owner_id` en SQL natif) | 30 jours |
| Estimation de prix | partagée, dans sa table existante (V23), qui n'expirait jamais | 60 jours |
| Recommandations | jamais gardées : la question porte la collection, et redemander doit donner d'autres idées | — |

Les réponses d'un compte partent avec lui à sa suppression. Le résumé gardé le dit : « Écrit par une IA le
3 novembre 2026 ». Les autres ne l'affichent pas : la fiche d'édition est un brouillon relu, la lecture des photos
est vérifiée une par une. Les appels de texte suivent aussi `GEMINI_FALLBACK_MODEL` désormais (avant, le repli par
défaut seulement).

Vérifié : `GeminiClientTest` (13 tests, un faux transport qui compte les envois, sans Mockito ni réseau : un deuxième
appel identique n'envoie rien, refus et texte illisible jamais gardés, expiration, cloison entre comptes), les
appelants (fiche, photos, résumé) et `AiResponseCacheIntegrationTest` sur un vrai PostgreSQL (un client neuf, comme
après un redémarrage, ne redemande pas).

### Lot 251 — Sorties : un appui choisit, le volet agit (A-22, premier écran)

Toucher une sortie manquante la précommandait aussitôt, sans retour possible, sur une frise qu'on fait défiler au
doigt. Désormais un appui choisit la sortie et ouvre son volet (`VoletSortie`) : à la place d'une colonne sur
ordinateur, en feuille sur téléphone, comme la maquette `haute-fidelite/sorties.html`. Le volet dit où en est la
sortie (chez toi, dans tes envies, pas encore chez toi), quand elle sort et d'où vient la date, et porte les gestes :
« Je l'ai précommandé » (le seul bouton plein, jamais pour une sortie possédée ni pour un visiteur) et « Ouvrir la
fiche ». Le message de la précommande propose « Annuler », qui rétablit l'état exact : l'exemplaire créé part, l'envie
que la précommande avait close revient. Le focus entre dans le volet et revient sur la sortie à Échap.

Vérifié : 794 tests web (dont l'appui qui n'écrit rien et l'annulation exacte), typecheck, lint, frontières, e2e (28
sur 29 ; `collection.spec` a échoué une fois et passe seul : instable, sans rapport). En direct sur une pile jetable
semée de vraies jaquettes : appui sans écriture, précommande (1 exemplaire, une envie de moins), « Annuler » (retour à
0 et à l'envie), captures avant et après sur ordinateur et téléphone.

**Reste d'A-22** : la barre d'actions et la sélection multiple, puis les autres écrans (fiche, À acheter, accueil). Les
gestes « Le mettre de côté » et « Ajouter à mon agenda » de la maquette viendront avec eux.

### Lot 252 — Des chiffres qui disent ce qu'ils couvrent (A-28)

Statistiques affichait « 21,60 € » en grand pour une valeur connue sur 3 objets de 24, et À acheter un « 0,00 € » géant
alors que les 24 achats du mois n'avaient pas de prix. Une règle commune (`common/lib/couverture.ts`) : un total n'est
en grand que si 80 % des objets ont un prix, avec « ≈ » tant qu'il en manque et la ligne « Prix connu pour 132 objets
sur 145 ». En dessous, c'est une phrase (« Le prix neuf n'est connu que pour 3 de tes 24 objets : 21,60 € pour
ceux-là. »), et l'administrateur, qui seul renseigne les prix neufs, a le lien « Renseigner les prix neufs ». La page
publique suit la même règle. Un zéro ne s'écrit plus jamais en grand : le mois sans achat dit « Rien encore. », le mois
sans prix « Sans prix. », un aplat à zéro porte un mot, et Statistiques écrit « Aucune. » ou « Aucun exemplaire
possédé. » au lieu de « 0 ».

Vérifié : 809 tests web, typecheck, lint, frontières, e2e (29 sur 29). En direct sur une pile jetable semée de vraies
jaquettes (8 séries, 24 objets) : couverture faible (3 sur 24), puis complète (24 sur 24, sans « ≈ »), captures avant
et après sur ordinateur et téléphone.

### Lot 253 — Le prochain, pas le reste (A-19, premier lot)

À acheter titrait chaque série par tout ce qui lui manque (« Kingdom, tomes 4 à 77 · il t'en manque 74 · ~532,80 € »),
et l'accueil ouvrait sur « 245 tomes à acheter pour finir 6 séries » : une dette, pas une liste de courses. Une série
qu'on continue n'apporte plus que son prochain tome (« Kingdom, tome 4 · la suite de ta série · ~7,20 € ») ; « et 73
autres » déplie le reste sous la ligne. L'accueil dit « 6 séries à continuer, un tome à la fois. », et son pavé « Tome 4,
le prochain de Frieren. ». Une envie garde tous ses tomes : chacun a été choisi. Aucun écran ne titre plus un total de
tomes manquants (A-19.2 et A-19.6).

Vérifié : 811 tests web, typecheck, lint, frontières, e2e (29 sur 29). En direct sur une pile jetable semée de vraies
jaquettes (6 séries, de 14 à 110 tomes, 3 possédés chacune) : captures avant et après d'À acheter, dépliée ou non, et de
l'accueil, sur ordinateur et téléphone.

**Reste d'A-19** : la valeur de départ déduite (« Je continue » ou « Telle quelle »), qui attend la mesure sur ta
collection (question R3) ; les mots à la première personne (R2).

### Lot 254 — À acheter selon la maquette (A-19, A-21, A-22)

À acheter suivait les règles de l'audit, pas sa mise en page : une seule liste, un « Je l'ai » par ligne qui écrivait au
premier appui. La page reprend la maquette `a-acheter.html`. À gauche, le mois, puis deux portes : « Analyser une
annonce » et « En boutique » (le scan en rayon). À droite, quatre groupes, chacun avec sa raison : « Sortis, pas encore
chez toi » (sorti depuis moins de trois mois, « sorti le 27 novembre »), « La suite de tes séries » (« et 8 autres
ensuite »), « Tes envies » (le type) et « Bientôt » (« sort le 9 décembre · dans 6 jours »). Chaque ligne d'une série
montre une bande de dos (un trait par tome, le prochain en couleur) et son prix à droite quand on le connaît. Les séries
en pause ou laissées telles quelles sont repliées en bas, « jamais comptées dans tes achats », avec « Je reprends ».

Un appui sur le rond choisit, il n'écrit rien (A-22) : la barre fixe du bas dit « 2 choisis · ≈ 15,45 € » et porte
« Je les ai ». Les lignes partent tout de suite, un seul message, et « Annuler » défait tout l'ensemble. Échap vide le
choix. Un visiteur n'a pas de rond. Sur téléphone, la liste passe avant les deux portes.

Vérifié : 819 tests web, typecheck, lint, frontières, e2e (29 sur 29). Sur la copie d'aperçu (données réelles, 98
exemplaires) : captures sur ordinateur et téléphone, comparées à la maquette.

### Lot 255 — L'accueil en mur plein (A-24)

L'accueil ne montrait que « ce qui bouge » : quelques jaquettes, des pavés de couleur, des idées sans image (des cases
vides avec une étoile), et « 18 choses à suivre » en titre. Il reprend la maquette `accueil.html`. Le mur est toute la
collection, au naturel, la plus récente d'abord. En grand : un tome sorti et pas encore chez toi (encadré, « Tome 17 ·
sorti le 12 nov. »), la prochaine sortie (en gris, avec son jour) et la première idée. Les envies, les autres sorties et
les idées s'intercalent en petit ; une idée sans jaquette ne prend plus de place. Le dos d'une série qu'on continue dit
« Le prochain : tome 4. » et porte « J'ai le tome 4 ».

À gauche, un aplat dit la chose à savoir : « 2 sorties t'attendent. Spy x Family 17 et Frieren 14 sont en boutique. »,
ou à défaut la prochaine sortie, les séries à continuer, ce qu'on a. Dessous, des lignes qui mènent chacune à sa page :
la prochaine sortie (« 9 déc. · Dandadan 17 · sort dans 6 jours »), l'enveloppe du mois (« ≈ » si des prix manquent),
les séries à continuer, et ce qu'il y a chez toi par type (« 82 mangas, 8 jeux vidéo, 6 jeux de société »). Au passage,
`TypeCountDto` était déclaré deux fois dans `api.ts` et TypeScript fusionnait les deux formes : celle du résumé devient
`WorkTypeCountDto`.

Vérifié : 820 tests web, typecheck, lint, frontières, e2e (29 sur 29, `porte.spec` reconnaît l'accueil par son mur). Sur
la copie d'aperçu (données réelles) : captures sur ordinateur et téléphone, comparées à la maquette.

### Lot 256 — L'intention sur la série (A-19, fin)

Les mots passent à la première personne (R2) : « Je continue », « Je fais une pause », « Je la garde telle quelle »,
et la fiche répond « Tu fais une pause : ce qui manque ne compte plus ». « Abandonnée » disparaît, et la pause d'une
parution devient « Parution en pause », pour ne plus se confondre avec celle du collectionneur.

Une série sans choix enregistré reçoit une valeur de départ (A-19.1, `DefaultCollectorStatus`) : elle est continuée si
tu as son dernier tome sorti ou si tu y as ajouté quelque chose depuis six mois ; sinon tu la gardes telle quelle, et
ses manques sortent de la liste d'achats. La fiche dit d'où vient ce statut (« Rien ajouté depuis six mois : … »). Un
choix fait à la main est enregistré et jamais recalculé. Mesure faite avant de coder (A-19.7, R3) sur la copie de ta
collection : 14 séries ; à trois mois, 4 seraient rangées (Death Note, Jujutsu Kaisen, One Punch-Man, Naruto, toutes
touchées fin août) ; à six et douze mois, aucune. Ajouter un tome à une série en pause ou gardée telle quelle propose
« Tome 2 ajouté. Tu continues Berserk ? » avec « Je continue », sans décider (A-19.5).

Limite connue : le calendrier des sorties ne suit que les choix enregistrés, pas la valeur déduite.

Vérifié : 1 667 tests backend, 821 tests web, typecheck, lint, frontières, e2e (29 sur 29 ; `import-photo` a échoué une
fois sur le choix d'édition puis est passé seul, instable et sans lien avec ce lot).

### Lot 257 — Sorti, pas encore chez toi (A-21, fin)

L'onglet Sorties porte le compte de ce qui est sorti et pas encore chez toi (« Sorties 2 », A-21.3), sur la barre du
haut comme sur celle du pouce. Il lit la même liste qu'À acheter : « Je l'ai », où qu'on le dise, le fait baisser tout
de suite. Rien à zéro, rien pour un visiteur.

L'écran Sorties suit la maquette `sorties.html`. À gauche, un aplat donne la prochaine sortie en grand (« 20 jours
avant … »), puis trois lignes : ce qui est sorti et pas encore chez toi, combien de sorties sont annoncées et jusqu'à
quand, les dates que l'éditeur n'a pas encore données. Le volet d'une sortie choisie prend la place de cette colonne.
À droite, la frise : avant le trait d'aujourd'hui, ce qui est sorti et pas encore chez toi, encadré en tirets comme
sur l'accueil et dans À acheter (A-21.2) ; après, ce qui sort. Dessous, un calendrier en deux colonnes : d'abord
« Sortis, pas encore chez toi » avec « en boutique depuis 8 jours » et « Je l'ai », puis un groupe par mois. Les
entrées récentes passent en pied de page (« Arrivés chez toi en décembre : … »).

Ce qui est sorti vient de la liste d'achats, pas du calendrier : celui-ci part d'aujourd'hui.

Vérifié : 828 tests web, typecheck, lint, frontières, contrastes, e2e (29 sur 29). La copie d'aperçu n'a ni sortie
annoncée ni tome paru récemment : l'écran vide est inchangé, sans pastille. Le rendu complet a été vu sur la pile e2e,
avec deux lignes « sorties il y a 8 et 21 jours » substituées à la réponse d'À acheter pour la capture, sur ordinateur
et téléphone. Reste d'A-21 : la mesure de ce que savent les sources (A-21.5).

### Lot 258 — L'accueil en scène

L'accueil montre une chose à la fois, en plein cadre : sa jaquette en grand, une étiquette (« En cours · 1 sur 5 »),
le titre, une phrase (« Commencé en juillet 2025. Tu en as 5 sur 43. Le prochain : tome 6. »), une action et « Ouvrir
la fiche ». « Chez toi » montre les numéros possédés et la place du prochain, ou, sans numéros, ta note, combien de
fois et la dernière fois. La file « Ensuite » (flèches sur téléphone) ne fait que montrer : seul un bouton écrit
(« J'ai le tome 6 », « J'ai joué », « Je l'ai fini »). Dessous : Nouveau, À prendre, Des idées, puis Ta collection.

Une seule interface pour tous les profils : les scènes viennent de ce que le type permet (`allowedExperienceTypes`) et
de ce que l'œuvre a, jamais d'une liste de codes. Dans l'ordre : en cours, arrivé depuis moins de 30 jours, à ressortir
(un type sans « en cours », pas vécu depuis six mois, le mieux noté d'abord), puis une suite à continuer, à défaut la
dernière arrivée. Une bande vide se cache. Le mur du lot 219 (tuiles, affiche) est retiré.

API : `GET /api/experiences` sans `entityId` rend toutes les expériences du compte (filtrées par propriétaire) ; il
répondait 400.

Vérifié : 1 668 tests backend, 816 tests web, typecheck, lint, frontières, e2e accueil et porte. Captures connectées sur la copie
d'aperçu, ordinateur puis téléphone : Elden Ring en cours, Berserk « Le prochain : tome 6 », Wingspan à ressortir.

### Lot 259 — Les idées gardent leur place

La première demande d'idées du jour prend environ une minute (mesuré : 56 s sur la copie d'aperçu, 8 idées, toutes
avec jaquette), puis le navigateur les garde pour la journée. Pendant ce temps, la colonne « Des idées » restait
absente et la phrase d'attente tombait sous « Nouveau ». La colonne garde maintenant sa place et dit pourquoi elle
attend (« La première fois du jour, cela prend environ une minute. ») ; sans idées, elle donne la raison et
« Réessayer ». Les trois en-têtes de colonne ont la même hauteur : les jaquettes d'« À prendre » ne descendent plus
sous celles de « Nouveau ».

Vérifié : typecheck, lint, tests de l'accueil, `check:commit`. Captures connectées sur la copie d'aperçu, ordinateur
puis téléphone, pendant l'attente et après l'arrivée des idées.

### Lot 260 — Une idée dit pourquoi, ou ne s'affiche pas

Une idée de l'accueil est montrée seulement si sa raison cite une œuvre de la collection, comme la consigne au modèle
le demande. « Arcane » était apparu avec la raison « Non applicable… » : une raison vide, un refus ou une phrase qui ne
nomme rien de ce que tu as écarte maintenant l'idée, avant toute recherche dans les sources. Un titre de moins de trois
lettres ne compte pas comme cité (« Go » se lit dans « gourmand »). Le type était déjà vérifié.

Vérifié : 3 tests sur la règle, suite backend complète (1 671 tests), et un appel en direct sur la copie d'aperçu reconstruite :
8 idées sur 8 gardées, chacune cite une ou deux œuvres de la collection. Limite : le test garde la règle, pas son
appel dans `GuideService` (le tester en entier demanderait de monter `WorkReadModel` et de faux fournisseurs).

### Lot 261 — Le logo se touche sans viser

Le logo « IozyCore » de la barre du haut, qui ouvre le choix des apps, faisait 28 px de haut : il en fait au moins
44, sur toutes les pages. C'était la dernière cible trop petite de l'accueil.

Vérifié : `check:commit`. Captures connectées de l'accueil sur la copie d'aperçu, ordinateur et téléphone : aucune
cible sous 40 px. Ce compte est réglé en clair et le thème suit le compte : le sombre n'a pas été capturé (il aurait
fallu changer sa préférence), ses contrastes restent gardés par `check:contrast`.

### Lot 262 — Le calendrier suit l'intention déduite (A-19, limite levée)

Une série que tu n'as jamais réglée, sans rien d'ajouté depuis six mois, est gardée telle quelle (lot 256) : ses
manques sortaient d'À acheter, du compte de l'onglet Sorties et de « À prendre », mais ses prochains tomes restaient
au calendrier. Le calendrier lit maintenant le même statut, choisi ou déduit, que la liste d'achats : une sortie que
tu n'as ni ne veux quitte le calendrier, le flux d'agenda et les dernières sorties. Ce que tu as précommandé ou mis en
envie y reste.

Le calendrier demande ce statut au modèle des œuvres (`CollectorIntentions`, que `WorkReadModel` implémente) ; comme
ce modèle lit aussi le calendrier, l'injection est paresseuse.

Vérifié : suite backend complète (1 672 tests), dont un test qui tombe si le statut déduit est ignoré (mutation faite). La copie
d'aperçu n'a aucune sortie annoncée : l'effet ne s'y voit pas, seul le démarrage de l'API reconstruite et la réponse
du calendrier ont été vérifiés en direct.

### Mesure A-21.5 — Ce que savent les sources de sorties

Mesuré le 2026-12-08 sur la copie de ta collection, en lecture seule : 29 séries continuées (toutes « Je continue »,
choisi ou déduit), aucune avec une prochaine date.

| Univers | Séries | Prochaine date | Ce qui est connu |
|---|---|---|---|
| Manga (Google Books, cache des tomes) | 17 | 0 | 12 séries ont des dates au jour, toutes passées (la plus récente : One Piece, 2 décembre) ; Monster et [Oshi no Ko] n'ont que l'année (BnF) ; Fullmetal Alchemist, Pluto et Death Note n'ont aucune entrée en cache |
| Jeux vidéo (IGDB) | 6 | 0 | les 6 ont leur date de sortie, déjà passée |
| Jeux de société (BGG) | 6 | 0 | aucune date |

Lecture : sur cette collection, le calendrier et la partie « ce qui sort » de l'écran Sorties restent vides ; ce qui
marche est « sorti, pas encore chez toi », qui part des tomes parus et manquants. L'écran vide du lot 257 le dit déjà
sans rien promettre : rien à simplifier. À refaire quand une précommande française apparaît dans Google Books, pour
savoir si la source annonce les tomes à l'avance ou seulement à leur sortie.

### Lot 263 — Un seul onglet « Mes manques » (Sorties et À acheter réunis)

Entretien du 2026-12-10 : tu n'ouvrais presque jamais « À acheter », et Sorties lui faisait concurrence. Les deux
parlaient des mêmes objets, à deux moments. La barre passe de cinq à quatre destinations : Accueil, Collection,
**Mes manques**, Partager. La page a deux vues, dans l'adresse : **Liste** (`/to-buy`, ce qui est en vente) et
**Frise** (`/to-buy?vue=frise`, l'ancienne page Sorties, déplacée telle quelle sous `pages/to-buy/frise/`).
L'ancienne adresse `/releases` mène à la Frise.

Le chiffre de l'onglet compte maintenant ce qui est **en vente** et pas chez toi (les éléments des lignes sorties, de
la suite des séries et des envies), plus seulement ce qui vient de sortir. Le groupe « Bientôt » quitte la Liste :
ce qui n'est pas encore sorti est dans la Frise. Un visiteur sans compte n'a plus d'onglet : « Mes manques » est
personnel (Sorties lui montrait le calendrier du catalogue).

Vérifié : 816 tests web, typecheck, lint, frontières ; e2e barre, acheter, annonce, sorties (8 sur 8).

### Lot 264 — La Liste rangée par type, deux formes de ligne

La Liste de « Mes manques » ne range plus par raison (sortis, suite, envies) mais **par type** : une section par
type, avec ce qu'elle compte (« 15 tomes · ≈ 105 € »), le type le plus fourni en premier. Dans une section, ce qui
vient de sortir passe devant, puis la suite des séries, puis les envies. Les séries en pause ou gardées telles quelles
se replient au bas de **leur** type.

La forme de la ligne vient de l'œuvre, pas du type (un jeu vidéo peut être une saga) : une **série** montre où elle en
est (« 6 sur 8 », la bande de dos) et une **puce par élément manquant** (« T. 7 », « Asie ») ; un **objet seul** montre
son titre et pourquoi il est là. Une puce choisit cet élément seul ; le rond choisit le prochain, ou vide le choix de
la ligne. « Je les ai » prend tout ce qui est choisi, élément par élément. Le prix d'une ligne couvre tous ses
éléments manquants ; sans prix connu, la ligne dit « prix ? », jamais une estimation inventée.

Vérifié : 817 tests web, typecheck, lint ; e2e acheter (4 sur 4).

### Lot 265 — Deux sommes à la place du mois et du budget

Entretien du 2026-12-10 : « je veux bien voir la somme de ma collection mais je m'en fous du budget ». Le grand
chiffre du mois et le budget mensuel quittent l'écran. À leur place, un bloc :

- **Pour tout avoir** : la somme des prix **connus** de ce qui est en vente, et ce qu'elle couvre (« 23 en vente ·
  prix connu pour 20 »). Sans aucun prix connu, le bloc dit « prix ? » ; rien n'est deviné.
- **Déjà payé pour ta collection** : la somme des prix d'achat des exemplaires possédés aujourd'hui (un exemplaire
  vendu ou perdu ne compte plus), avec le nombre d'exemplaires sans prix, comptés à part. Nouvelle route
  `GET /api/purchases/collection` (`CollectionSpending`).

Les routes `GET /api/purchases/month` et `PUT /api/purchases/budget` restent côté serveur, sans écran : retirer le
budget enregistré demanderait une migration qui efface une donnée, à décider par le propriétaire.

Vérifié : 806 tests web, typecheck, lint, frontières ; backend `CollectionSpendingTest`, `PurchaseHttpContractTest`,
`ModulesTest`, `LayersTest` ; e2e acheter (4 sur 4).

### Lot 266 — « Ajouter le prix » après « Je l'ai »

Après « Je l'ai » (Liste ou Frise), le message propose **Annuler** et **Ajouter le prix**. Le second ouvre une petite
fenêtre, un champ par exemplaire ajouté, rempli avec l'estimation de la ligne quand il y en avait une. Un champ laissé
vide n'ajoute rien ; un texte qui n'est pas un prix est refusé avant l'envoi. Le prix enregistré compte aussitôt dans
« Déjà payé pour ta collection ».

Nouvelle route `PATCH /api/ownerships/{id}/price` (`{ "purchasePrice": 7.2 }`, `null` efface ; 400 pour un prix
négatif ou au-delà de 100 000 €). Le message peut maintenant porter deux actions. L'accueil, qui a aussi « Je l'ai »,
ne propose pas le prix : il ne garde que « Annuler ».

Vérifié : 809 tests web (dont une mutation : un prix jamais envoyé fait tomber le test), typecheck, lint, frontières ;
suite backend complète (1 676 tests) ; e2e acheter et sorties (5 sur 5).

### Lot 267 — Le menu « … » d'une ligne

Chaque ligne de la Liste a un menu « … » pour arrêter de vouloir, sans passer par la fiche :

- une série ou une œuvre suivie : **Mettre en pause** (ses manques ne comptent plus, elle se replie au bas de son
  type) ou **Ne plus suivre** (gardée telle quelle, ce qui est chez toi y reste) ;
- une envie : **Retirer de mes envies** (toutes les envies de l'œuvre).

Chaque choix le dit dans le message, avec un « Annuler » réel : le statut revient à « Je continue », les mêmes envies
(les mêmes tomes) reviennent. Échap ou un clic à côté ferme le menu et rend le focus au bouton. « Pas ce tome »
arrive avec le lot suivant, qui l'enregistre côté serveur.

Vérifié : 811 tests web, typecheck, lint, frontières ; e2e acheter (4 sur 4).

### Lot 268 — Le scan en deux temps, en haut de Mes manques

En boutique, le scan dit d'abord **où en est le tome** : « À toi », « Dans ta liste » (en envie, ou manquant d'une
série que tu continues) ou « Pas chez toi ». C'est lu dans les éléments de l'œuvre (`GET /api/works/{id}`), pas dans
« une fiche existe » : une œuvre en envie a une fiche et aucun exemplaire. Ensuite seulement, **Je l'achète** (qui
remplace « Ajouter à ma collection » dans la fenêtre du scan) crée l'exemplaire.

Dans Mes manques, la carte « Scanner en rayon » passe en premier, dans le ton vif, et se trouve **au-dessus** de la
liste sur téléphone aussi (elle attendait sous la liste). Elle dit sa limite : le code-barres est lu par les sources
de livres, donc **mangas seulement**.

Vérifié : 815 tests web, typecheck, lint ; e2e acheter et porte (8 sur 8). Le scan par caméra n'a pas été rejoué
(pas de caméra dans la pile de test) ; la saisie de l'ISBN, qui suit le même chemin, est couverte par les tests.

### Lot 269 — « Pas ce tome » : écarter un élément, le reprendre

Un élément que tu ne veux pas (un tome, une extension, un jeu de la licence) s'écarte depuis le menu « … » de la ligne
(**Pas ce tome**, puis une case par élément ; rien n'est coché par défaut). Il reste sur la fiche de l'œuvre, mais ne
compte plus comme manquant : il quitte Mes manques, le chiffre de l'onglet et les totaux. Le message propose
« Annuler » ; plus tard, la liste repliée **Écartés** au bas de son type le reprend en un geste.

Serveur : table privée `work_element_exclusion` (migration V52, une ligne par compte, œuvre et élément, supprimée avec
l'œuvre et avec le compte), lue par le modèle des œuvres (`WorkView` ne compte plus un élément écarté). Routes
`PUT` et `DELETE /api/works/{id}/elements/{clé}/exclusion`, `GET /api/works/exclusions`.

**Choix par défaut pour ce qu'une série suivie fait compter** (la question des trois notions : posséder et continuer,
suivre, vouloir) : les règles des univers restent celles qui décident. Les extensions d'un jeu de société comptent dès
que tu en possèdes une ; les autres jeux d'une licence comptent dès deux jeux de la licence sur la même console ; tous
les tomes d'une série que tu continues comptent. « Pas ce tome » corrige au cas par cas, ce qui répond à « par défaut
tout, sinon au cas par cas ». Limite connue : dans la liste, un jeu vidéo reste seul (les jeux de sa licence ne se
voient que sur sa fiche), donc une saga comme Batman Arkham n'apparaît pas encore comme une ligne de série dans Mes
manques.

Vérifié : 816 tests web, typecheck, lint, frontières ; suite backend complète depuis `clean` (1 678 tests) ; e2e
acheter (4 sur 4, dont écarter le tome 8 puis le reprendre).

### Lot 270 — Calendrier à gauche, onglet sans chiffre, plus de page d'accueil du site

Retours du propriétaire après la fusion de Mes manques (2026-12-10) :

- **Plus de bascule Liste / Frise.** La liste est la page. Le calendrier des sorties s'ouvre depuis une carte de la
  colonne de gauche, entre « Scanner en rayon » et « Analyser une annonce » ; sa page s'appelle « Calendrier des
  sorties » et revient à la liste par le bouton « Mes manques » à côté de son titre. L'ancienne adresse `/releases`
  y mène toujours.
- **L'onglet « Mes manques » ne porte plus de chiffre.** Le nombre en vente reste sous le titre de la page.
- **Plus de page d'accueil du site ni de menu des apps.** `/` renvoie vers `/core/` (302). La marque en haut à gauche
  est un simple lien vers l'accueil d'IozyCore (`Brand`, à la place d'`AppSwitcher`) ; le pied de page n'a plus
  « Toutes les apps ». IozyTest reste à `/test/`. La page `web/home/` et sa seconde entrée Vite sont supprimées.

### Lot 271 — La valeur en neuf et en occasion

Le propriétaire veut voir la valeur de sa collection avec deux prix par objet, le neuf et l'occasion (2026-12-10).

- **En neuf** : le prix éditeur par tome de l'édition, comme avant.
- **En occasion** : la médiane par tome des annonces analysées pour cette édition, le même chiffre que l'analyse
  d'achat. Seulement les annonces réelles : jamais la décote théorique ni une estimation IA. Une édition sans annonce
  n'a pas de valeur d'occasion.
- Chaque valeur dit combien d'objets elle couvre ; un prix inconnu n'est jamais deviné ni écrit « 0,00 € ».
- **Mes manques** : sous « Déjà payé pour ta collection », « Vaut en neuf » et « Vaut en occasion », puis une ligne
  « Prix connu pour X sur Y en neuf, Z en occasion ».
- **Statistiques** : la section « Valeur de la collection » montre les deux valeurs côte à côte (en grand si elles
  couvrent au moins 80 % des objets, sinon une phrase), et le détail par type donne les deux.

Limite connue : seuls les mangas ont ces prix (le neuf vient des éditions, l'occasion des annonces analysées). Les jeux
vidéo et jeux de société comptent dans le total des objets, sans valeur.

Serveur : `OwnedValueSource.OwnedValue` porte la valeur d'occasion, `GET /api/insights/value` ajoute
`usedKnownValue` et `usedPricedCount` (au total et par type).

### Lot 272 — Les deux prix sur la fiche d'une œuvre

Le propriétaire veut voir les prix sur les fiches : celle d'une collection (une série, un groupe d'items) et celle d'un
item (un tome, un jeu) (2026-12-10). La liste de Ma collection reste sans prix.

Dans le bloc d'informations de la fiche :

- **Ce que tu as vaut** : la somme de tes tomes, en neuf et en occasion. « ≈ » quand des tomes possédés n'ont pas de
  prix, pour ne pas faire passer une somme partielle pour complète.
- **Prix d'un tome** : les deux prix d'un tome de l'édition affichée. Le prix d'occasion porte toujours « ≈ » : c'est
  une médiane d'annonces.
- Un prix inconnu se dit (« neuf inconnu », « occasion inconnue »), jamais « 0,00 € ». Sans aucun prix, rien n'est
  affiché.

Serveur : `GET /api/insights/value/{entityId}` donne, par édition, le prix neuf et le prix d'occasion d'un item et le
nombre possédé (`OwnedValueSource.unitPrices`, implémenté pour les mangas). Limite connue : un jeu n'a aucune source de
prix, sa fiche n'en montre donc pas.

### Lot 273 — La page d'un tome

Le propriétaire veut ouvrir la page de détail d'un tome (2026-12-10). Choix faits avec lui : un **panneau à droite**,
la série restant visible, et une ouverture par **bouton** plutôt que par un nouveau geste.

- **Ouvrir** : sur la fiche, un clic sur un tome possédé déplie déjà ses actions ; « Voir le tome N » s'y ajoute,
  avant « Retirer » et « Garder ». Sur l'étagère du volet « Notes, tags et outils », la barre propose « Voir le tome N »
  quand un seul tome est choisi. Un tome manquant de la grille garde son geste « je l'ai » : il s'ouvre depuis
  l'étagère.
- **Adresse** : `?tome=N` sur la fiche de la série. « Retour » ferme le panneau, un lien l'ouvre directement.
- **Contenu** : jaquette, édition, date de sortie, prix neuf, prix d'occasion (« ≈ », médiane d'annonces), puis
  « Mon exemplaire » : depuis quand il est là, le prix payé et la note s'il y en a, les lectures. L'état de
  l'exemplaire n'est pas affiché : l'ajout en un clic l'enregistre « neuf » sans le demander, l'afficher ferait passer
  un défaut pour une information. Ce qui est inconnu se dit. Le visiteur ne voit pas « Mon exemplaire ».
- Le panneau est en lecture seule : les gestes restent sur la grille et l'étagère. Il réutilise le volet latéral de
  la fiche (`VoletFiche`, qui prend maintenant un titre).

Parcours e2e : `e2e/tome.spec.ts`.

### Lot 274 — L'arc d'actions d'un tome

Le propriétaire veut qu'un clic sur un tome ouvre « un petit menu en arc de cercle réactif avec 3 icônes d'actions
hyper reconnaissables » (2026-12-10). Il a choisi des actions selon l'état du tome :

- **Tome possédé** : 👁 Voir (le panneau du lot 273) · 📖 Lu (une lecture datée d'aujourd'hui) · 🗑 Retirer. Retirer
  se fait en deux clics : l'icône devient rouge (« Confirmer le retrait du tome N »), le second clic retire.
- **Tome manquant** : 👁 Voir · ✓ Je l'ai · ♥ Je le veux (plein quand il est déjà dans les envies ; un clic l'en
  retire).
- « Voir » est toujours la première icône, à gauche. Les icônes jaillissent de la tuile le long d'un arc, l'une après
  l'autre, et grossissent au survol ; sans animation quand le système demande moins de mouvement.
- Échap, un clic ailleurs ou un nouveau clic sur la tuile replient l'arc. Chaque action le replie aussi.

Ce qui ne change pas : l'arc ne vaut que pour les tomes d'une série comptée par éditions. Les jeux, les extensions et
les types personnalisés gardent le clic direct « je l'ai » et le retrait en deux clics sur la tuile. Un tome manquant
ne s'ajoute donc plus en un seul clic : c'est le prix d'un geste qui en propose trois. « Lu » n'est offert que si le
type connaît la lecture (`READ`), et jamais au visiteur.

### Lot 275 — La page d'un tome dans une popup

Le propriétaire préfère une popup stylisée et un peu transparente, posée au niveau du tome, au panneau latéral du lot
273 (2026-12-10, « je te fais confiance » pour le détail).

- **Verre** (`iozy-verre--fort`) : la série reste lisible derrière, floutée. Pas de voile, la page reste utilisable.
- **Placée à côté du tome** qui l'a ouverte : à droite s'il y a la place, sinon à gauche, sinon dessous (téléphone),
  toujours dans l'écran. Elle suit le tome au défilement. Ouverte par un lien (`?tome=N`) sans tome visible, elle se
  centre. La règle vit dans `placerPopup.ts`, testée seule ; le parcours `e2e/tome.spec.ts` vérifie dans un vrai
  navigateur qu'elle ne couvre pas son tome.
- **Elle sort du tome** : elle grandit depuis le centre de la tuile (`transform-origin` posé sur elle), avec un léger
  rebond ; un simple fondu quand le système demande moins de mouvement.
- Échap, un clic ailleurs, la croix ou « retour » la ferment ; le focus revient au tome. Ouverte depuis l'étagère du
  volet « Notes, tags et outils », elle se pose au-dessus du volet sans le fermer.
- Le contenu ne change pas (lot 273). Le volet latéral redevient le seul « Notes, tags et outils ».

### Lot 276 — Pas de « Lu » dans l'arc d'un tome

« Lu » (lot 274) est retiré : l'app ne fait pas de suivi de lecture pour l'instant (propriétaire, 2026-12-10). L'arc
d'un tome possédé n'a plus que deux icônes, 👁 Voir et 🗑 Retirer, posées de part et d'autre du sommet. Rien d'autre ne
bouge : les lectures déjà enregistrées restent où elles étaient.

La popup d'un tome ne montre plus les lectures non plus (même jour) : « Mon exemplaire » dit seulement depuis quand il
est là, le prix payé et la note. La section « Lectures » de la fiche, plus ancienne, n'a pas été touchée.

### Lot 277 — La jaquette d'un tome manquant

« Il faut pouvoir voir la jaquette des tomes même ceux qu'on a pas, sinon c'est pas clair » (propriétaire, 2026-12-10).
Le serveur donnait déjà la jaquette d'un tome manquant quand il la connaissait (celle du tome catalogué, sinon celle du
calendrier des sorties) ; la grille l'ignorait.

- Un tome manquant montre sa propre jaquette, grise et très effacée sous le contour pointillé qui respire ; son numéro
  garde la couleur du contour. Une première version (à demi effacée, numéro blanc) rendait les tomes manquants plus
  voyants que les tomes possédés : corrigée le même jour à la demande du propriétaire. Même chose sur la grille de
  l'étagère du volet.
- Sans jaquette connue, l'emplacement reste vide : jamais la jaquette de la série prêtée à un autre tome.
- La popup d'un tome prend la jaquette du tome, sinon celle du calendrier, sinon celle de la série.

Limite constatée sur la base locale : 2 tomes manquants catalogués sur 2 ont une jaquette, mais la plupart des tomes
manquants ne sont pas catalogués (déduits du total) et personne n'a cherché leur jaquette. Ils restent vides.

### Lot 278 — Chercher les jaquettes des tomes manquants

Suite du lot 277, à la demande du propriétaire (« oui, cherche-les »). La plupart des tomes manquants ne sont pas
catalogués : rien ne portait leur jaquette.

- **Ce qui est déjà su** : chaque recherche de tomes d'une série (BnF, puis Google Books) est gardée en base avec ses
  jaquettes. La fiche les lit maintenant, en une seule lecture pour toutes les séries : un tome sans jaquette propre
  prend celle que la recherche a trouvée pour **son numéro**, de la même édition d'abord, sinon d'une autre édition ;
  jamais celle d'un autre numéro. Une ligne gardée sans auteur peut être un homonyme (lot 126) : elle ne prête rien.
- **Ce qui ne l'est pas encore** : le travail horaire des jaquettes (`MangaCoverBackfill`) cherche aussi, une fois,
  chaque série jamais cherchée (avec un auteur), au même rythme prudent : 25 séries par passage au plus, une pause entre
  deux, arrêt quand la source utile se tait.
- Mesure sur la base locale : 8 séries, 5 déjà cherchées (leurs tomes manquants ont leur jaquette tout de suite), 3 le
  seront au prochain passage (deux minutes après le démarrage, puis chaque heure).

Même jour : le gris ne distinguait rien, beaucoup de jaquettes de manga sont déjà en noir et blanc (propriétaire). La
jaquette d'un tome manquant est seulement effacée (30 %), sans gris, sur la fiche, sur la grille de l'étagère et sur
l'écran d'ajout de tomes.

### Lot 279 — Ce que montrait la capture de Solanin

Le propriétaire a envoyé une capture (tome 1 possédé, tome 2 manquant) : le manquant était plus voyant que le possédé.
Trois défauts, un correctif chacun :

1. **L'effacement ne s'appliquait jamais.** `Jaquette` ajoutait `opacity-100` à l'image une fois chargée, et cette
   classe battait l'`opacity-30` de l'appelant. Le tome manquant (lots 277–278) et l'ancien « atténué » de l'écran
   d'ajout s'affichaient donc en pleine force depuis toujours. `Jaquette` ne pose plus d'opacité une fois l'image
   arrivée ; un test le garde.
2. **Le coin de page corné du tome 1** n'est pas sur la jaquette : Google Books le dessine sur ses vignettes
   (`edge=curl`). Il est retiré à l'affichage (`sansCoinCorne`, pour les adresses déjà en base) et à la source (les
   trois lecteurs Google Books).
3. **Coins carrés contre coins ronds** : une tuile possédée n'avait pas d'arrondi, le contour d'un manquant oui. Les
   deux sont arrondis pareil.

Non corrigé : la vignette Google du tome 1 est petite (`zoom=1`) et porte une bande blanche en haut ; la BnF a une
jaquette du même tome, plus nette, mais un tome possédé garde la jaquette qu'on lui a donnée.

### Lot 280 — Des libellés qui disent ce qu'ils font

Le propriétaire a demandé à quoi servaient deux blocs de la fiche : leurs libellés ne le disaient pas. Les fonctions ne
changent pas, seulement leurs noms.

- **« Où j'en suis » devient « Je complète cette série ? »**, avec **Oui / Plus tard / Non, je m'arrête là** (avant : Je
  continue / Je fais une pause / Je la garde telle quelle). « Où j'en suis » faisait penser à un suivi de lecture, que
  l'app ne fait pas. Les phrases suivent : « Tu la complèteras plus tard : ce qui manque ne compte plus », « Tu t'arrêtes
  là… », et le message après un ajout : « Tu complètes X ? » avec « Oui, je la complète ».
- **Le total se dit avec son nombre** : « 18 tomes, selon toi » ou « 12 tomes, selon la BnF et Google Books » (avant :
  « Total d'après les listes françaises », sans le nombre). Un seul lien, **Corriger** ; « Effacer le total », rare, est
  dans le champ de correction.

Non touché : « Mettre en pause » dans le menu d'une ligne de « Mes manques », qui dit déjà ce qu'il fait.

Même jour, suite (« ça me semble peu utile parfois », choix « Seulement si utile ») : les deux blocs ne s'affichent
plus que là où ils servent.

- **« Je complète cette série ? »** n'apparaît que s'il manque des tomes (manquants ou voulus), ou si la série n'est
  plus à « Oui » : on peut toujours revenir sur son choix.
- **Le total** n'est sur la fiche que s'il est inconnu (« Saisir le total »). Connu, il est dit et corrigé dans le
  volet « Notes, tags et outils » (« 18 tomes, selon toi », « Corriger »). Le chiffre « 2 / 18 » de la fiche le montre
  déjà.

### Lot 281 — Une fiche qui se comprend sans explication

Règle du propriétaire, pour toute l'app : « le changement d'état ne doit pas changer le texte, ça sert à rien de tout
expliquer. Le design doit être assez simple pour comprendre sans explication. »

- **Le texte ne suit plus le statut** : « Il t'en manque 3 » reste « Il t'en manque 3 » à « Plus tard » ou « Non, je
  m'arrête là ». C'est la réponse cochée sous « Je complète cette série ? » qui dit le statut (et les emplacements vides
  cessent de respirer). Le serveur ne compte plus aucun trou d'une série arrêtée : la fiche compte alors les trous
  dessinés. Limite connue : un tome écarté par « Pas ce tome » recompte dans ce cas.
- **Phrases retirées** : « Tu la complèteras plus tard : ce qui manque ne compte plus » et ses variantes, « Rien ajouté
  depuis six mois… », « Rien ne manque à ce qui est connu » (rien à la place), « Les emplacements vides te manquent.
  Clique-en un quand tu l'as. ». Dans le volet : l'explication sous le formulaire de la fiche (« Ce que tu saisis est
  marqué… ») et celle de la zone sensible (« Supprimer la fiche efface l'œuvre… ») ; le bouton garde sa confirmation et
  le serveur refuse toujours une œuvre encore possédée.
- Restent les faits (le compte, « Complet », la prochaine sortie) et les noms des boutons.

### Lot 282 — Toute l'app se comprend sans explication

La règle du lot 281 (« le changement d'état ne doit pas changer le texte, ça sert à rien de tout expliquer »), appliquée
aux autres écrans. Inventaire de 90 phrases, écran par écran, avec un conseil par ligne (retirer, raccourcir, garder) ;
le propriétaire a tout validé tel quel le 2026-12-10.

- **Retiré** : les sous-titres qui décrivent un écran (Administration, Comptes, Tags, Éditions de référence, Profil,
  page introuvable), les petites phrases sous les liens et dans le menu « … » d'une ligne de « Mes manques » (« Ses
  manques ne comptent plus »…), les modes d'emploi d'un état vide (« Sur une fiche, « Suivre cette œuvre »… »,
  « Ajoute des œuvres à ta collection pour… »), l'explication de « Pas ce tome », celle du scan, celles du formulaire
  d'une catégorie (« Rien de sélectionné = … ») et d'un prix relevé (« Ce prix décrira les tomes… »).
- **Le texte ne suit plus l'état** : Partager ne dit plus « Active · … » / « Pas encore de lien » (le bouton le dit),
  et un interrupteur ne se réécrit plus en « Au moins une section doit rester visible » (il est grisé).
- **Raccourci au fait** : « Pas encore dans ta collection. », « Aucune édition renseignée. », « Sans valeur estimée. »,
  « Expire au bout de 30 jours. », et sur « Analyser une annonce » les raisons sans référence de prix (« Aucun prix
  relevé sur cette édition. », « Aucun prix sur un lot comparable. »…), « Confiance moyenne · 7/10 critères »,
  « Doublons : intéressant jusqu'à ~X », boutons « Copier », « Relever ce prix », case « C'est un coffret ».
- **Fiche** : la question « Où en suis-je dans mes lectures ? » quitte l'aide flottante, l'app ne suit pas les
  lectures. Sans question à poser (un type sans édition), le bouton « Aide » disparaît.
- **Remplacé par un visuel** : sur la photo d'étagère, « À choisir pour pouvoir ajouter. » devient la bordure orange
  du choix d'édition (`aria-invalid`), le bouton dit déjà « Choisis une édition pour ajouter ».
- **Gardé** : les erreurs, les vraies confirmations (« L'ancien lien cessera de marcher. »), la phrase sur l'envoi des
  photos (vie privée), le lien secret de l'agenda, les secours que l'app annonce (« Lecteur intégré à l'app… »),
  l'origine d'un chiffre (« D'après les annonces que tu as analysées. »), les alertes de sauvegarde.

Non touché : `Reglages.tsx` (une autre session y travaillait), à reprendre avec la même règle. Les phrases de moins de
cinq mots n'ont pas été passées en revue une à une.

### Lot 283 — Plus de « Mettre de côté », un résumé IA moins cher

- **« Mettre les N manquants de côté » disparaît de la fiche.** Le propriétaire le trouvait inutile : les tomes qui
  manquent à une série à « Oui » comptent déjà dans « Mes manques ». « Je le veux » sur un tome reste, pour la liste
  de cadeaux.
- **Le résumé IA demande peu de réflexion au modèle** (`thinkingLevel: "low"`, pour cet appel seulement). Gemini
  facture sa réflexion comme du texte écrit, et sa valeur par défaut (« moyenne ») coûtait l'essentiel d'un appel de
  deux ou trois phrases. Rien ne change à l'écran ; les textes déjà gardés restent valables. La lecture des photos
  garde le réglage du modèle.

Pas fait, à décider : le résumé est réécrit en entier quand le dernier tome possédé change, et il est demandé dès
l'ouverture d'une fiche. L'app ne note pas les tokens consommés, le gain n'est donc pas mesuré.

### Lot 284 — Aucun prix tapé, l'admin recalcule

Décision du propriétaire (2026-12-10) : un utilisateur ne donne jamais un prix, même l'admin. Les prix viennent des
fournisseurs.

- **« Je l'ai » note seul le prix neuf** de l'édition du tome (`PaidPriceFromProviders`, sur `OwnershipAdded`).
  « Déjà payé », les dépenses du mois et le budget continuent de marcher avec ce prix. Sans prix connu, rien.
- **Retirés** : la fenêtre « Ajouter le prix », `PATCH /api/ownerships/{id}/price`, le prix de `quick-add`, le prix
  neuf des requêtes d'édition, `POST /market-observations` (« Relever un prix », « Relever ce prix »).
- **« Recalculer le prix »** (admin, fiche d'une œuvre manga) : `POST /api/purchase-analysis/editions/new-price`
  repose la question à l'IA sans son cache. Une édition créée prend le prix de l'IA.
- Les prix déjà enregistrés restent. Les parcours e2e posent leur prix de départ par un import admin.

Pas fermé, à décider : l'import d'une sauvegarde remet les prix du fichier, et le prix demandé d'une annonce analysée
peut être tapé, puis compte comme prix d'occasion relevé.

### Lot 285 — Recharger un tome depuis la source

Dans la fenêtre d'un tome, l'admin a « Recharger depuis la source » : la liste des tomes est redemandée en forçant la
source, et la jaquette qui correspond à ce tome est enregistrée. La fenêtre dit « Jaquette trouvée », « Aucune
jaquette à la source » ou « Source muette, réessaie plus tard ». Le serveur ignore déjà le forçage pour les autres
comptes.

### Lot 286 — Une page publique à son pseudo

Décision du propriétaire (2026-12-10) : un profil est public par défaut, tous les comptes, anciens compris.

- **`/u/<pseudo>`** montre ce que montre « Partager » (les mêmes sections), sans lien à générer. Elle réutilise la
  page d'un lien de partage. Fermée, absente ou vide, elle répond la même chose : « Cette page n'existe pas ou n'est
  pas publique. »
- **« Page à ton pseudo »** sur « Partager » : l'interrupteur « Page publique », l'adresse, « Copier l'adresse ».
- Serveur : `GET /api/public/profiles/{pseudo}` (sans session), `GET`/`PUT /api/share/profile`. La table
  `private_profile` (V53) ne garde que les pages fermées : pas de ligne, page ouverte. Supprimer un compte la vide.

### Lot 287 — Les réglages se comprennent sans explication

La règle du lot 282 passe sur `Reglages.tsx`, laissé de côté alors. Retirées : « Ces réglages suivent ton compte… »,
les phrases sous « Couleur » (les pastilles disent déjà « Suit la jaquette » et « Vert-bleu »), « Suit le réglage
clair ou sombre de ton appareil. », « IozyTest lit ce réglage… ». Gardés : « Enregistrement sur ton compte… », le
secours « ce réglage reste sur cet appareil », « Pas encore réglé sur ton compte » pour le son.

Au passage, `build-charte.mjs --check` ignore les CRLF : sous Windows le test de la charte échouait à tort.

### Lot 288 — Un profil public, plus d'écran « Partager »

Décision du propriétaire (2026-12-11) : un profil public, sans l'écran « Partager ».

- **L'écran « Partager » disparaît**, avec son entrée dans la barre (trois destinations), le raccourci « Partager
  ma collection » de Collection et la ligne de Profil. `/share` et `/recap` mènent à Profil.
- **Profil ▸ Mon compte ▸ « Page publique »**, sous le pseudo : Ouverte / Fermée, l'adresse `/u/<pseudo>` (un lien)
  et « Copier l'adresse ».
- **La page publique** montre le pseudo, la collection (ce qui est possédé) et les envies, un onglet chacun.
  Fermée, absente ou vide : « Cette page n'existe pas ou n'est pas publique. »
- **Retirés, serveur compris** : le lien secret, la liste de cadeaux, « Mes incontournables », la valeur et les Tier
  Lists sur la page publique, l'image de l'année. Sans écran pour le fermer, un lien déjà envoyé serait resté ouvert :
  `/api/public/share/{token}` n'existe plus, et un ancien lien affiche « Ce lien n'existe plus. »

Les tables de l'ancien partage restent en base (aucune migration) ; supprimer un compte les vide toujours.

### Lot 289 — Plus d'image cassée sur les dos

Vu sur la copie de la collection (2026-12-11), pendant que la BnF refusait ses jaquettes : des dos de la salle
Manga et de Collection montraient l'icône d'image cassée du navigateur (Berserk, Blue Period, Dandadan). Les dos de
la salle, ceux de l'étagère d'une fiche et le fond plein cadre posaient un `<img>` sans secours.

- **Les trois passent par `Jaquette`.** Un tome dont la jaquette ne charge pas prend la tranche de la jaquette de la
  série, puis reste un dos nu. Le fond plein cadre garde son voile seul.
- Mesuré : 7 images cassées sur Collection et 13 sur la salle Manga avant, aucune sur six écrans après, dans les deux
  thèmes, alors que la BnF a refusé 150 jaquettes pendant ces captures.

Reste : la console garde une ligne « Failed to load resource » par jaquette refusée, c'est le navigateur qui l'écrit.

### Lot 290 — 7 Wonders n'est plus à « 0 sur 29 »

Vu sur la copie de la collection (2026-12-11).

- **Mes manques** : la ligne d'un jeu de société disait « 0 sur 29 » au-dessus de 29 cases vides, alors que deux
  pièces de 7 Wonders sont possédées. La bande et son compte lisent les numéros de tomes possédés ; une extension n'en
  a pas. Elles ne s'affichent plus que pour une série dont les manques sont numérotés.
- **Profil ▸ Mes données** : la phrase citait les « jetons de partage », partis au lot 288. Elle devient
  « L'historique des analyses d'achat n'est pas exporté. », ce que l'export confirme.

### Lot 291 — Mes manques au doigt : des cibles de 44 px

Mesuré sur la copie de la collection (2026-12-11) : 141 cibles sous 44 px au téléphone, presque toutes les puces
« T. 12 » (43 × 32) et les « +N » (40 × 32), plus les jaquettes-liens des mangas (40 px de large).

- Sous un pointeur tactile (`pointer-coarse`), puces, « +N » et jaquettes-liens font au moins 44 × 44 px.
- À la souris, rien ne bouge : les puces gardent 32 px, ce qui tient une longue série en peu de lignes.
- Mesuré après : 0 cible sous 44 px au téléphone (390 px), 125 au bureau comme avant, toutes des puces.

### Lot 292 — Profil : l'adresse publique se touche au doigt

La mesure de Profil au téléphone comptait 9 cibles sous 44 px. Huit sont des faux positifs : sept boutons radio
masqués des pastilles et la case « Effets sonores », dont on touche l'étiquette de 44 px. La neuvième était réelle :
le lien de l'adresse publique faisait 20 px de haut. Il en fait 44. Au bureau, les trois icônes de l'en-tête restent à
40 px sous la souris, comme le veut le lot 291.

### Lot 293 — Un tome écarté ne recompte plus sur une série en pause

Ferme la limite connue du lot 281. Sur une série mise à « Plus tard » ou « Non, je m'arrête là », la fiche compte les
trous dessinés, et un tome écarté par « Pas ce tome » y revenait. La fiche lit maintenant la liste des éléments écartés
(`GET /works/exclusions`, celle de Mes manques) et les laisse hors du compte.

Vérifié en direct sur la copie de la collection, puis remise à l'état d'avant : One Piece « au moins 42 », tome 3 écarté
« au moins 41 », toujours 41 une fois la série en pause (42 avant ce lot). Le balayage du jour, au téléphone et au
bureau, ne trouve plus ni cible trop petite, ni image cassée, ni débordement sur douze écrans.

### Lot 294 — Les intrus d'IGDB et de BGG

Vu sur la copie de la collection (2026-12-11) : la licence de Breath of the Wild listait Super Smash Bros. Ultimate et
Nintendo World Championships, et 7 Wonders comptait 27 extensions manquantes.

- **IGDB** : la licence d'un jeu est sa collection (la série). Sa franchise n'est lue que s'il n'en a pas : une
  franchise contient chaque crossover (Smash Bros. est dans 27). Perdu au passage : Cadence of Hyrule, rangé seulement
  dans la franchise.
- **BGG** : les extensions de fans (« Austria (fan expansion of Ticket to Ride) ») ne sont plus gardées. Triées par
  nom, elles prenaient les 100 places des Aventuriers du Rail avant les vraies extensions.
- Migration V54 : les licences et les extensions déjà lues sont marquées périmées, relues au passage suivant des
  travaux de fond ; l'ancienne liste reste affichée d'ici là.

Mesuré sur la copie après relecture : Zelda sur Switch passe de 7 jeux à 3 (Tears of the Kingdom, Echoes of Wisdom,
Hyrule Warriors), 7 Wonders de 27 manques à 18, les Aventuriers du Rail de 100 cartes de fans à 20 vraies extensions.
Reste : « Companion App » de 7 Wonders, que BGG range parmi les extensions ; « Pas ce tome » l'écarte.

### Lot 295 — Profil et Réglages séparés, la photo, les favoris

Demandé par le propriétaire (2026-12-11) : « différencier réglages et profil », une photo, un pseudo qui ne change
plus, des œuvres en favori. Profil est la page publique.

- **Profil** (`/profile`) montre ce que voit un visiteur de `/u/<pseudo>`, même fermée (la page le dit) : la photo,
  le pseudo, les favoris en tête, puis la collection et les envies. Sans favori, une phrase dit d'utiliser l'étoile.
- **Réglages** (`/settings`) a son écran, ouvert par un engrenage dans l'en-tête : compte (pseudo et adresse en
  lecture), page publique, couleur, apparence, titres, son du blindtest, données.
- **Pseudo fixé** : `PATCH /auth/me` refuse un autre pseudo (« Le pseudo se choisit à la création du compte et ne
  change plus. ») ; c'est l'adresse de la page, un lien donné doit continuer de marcher.
- **Photo** : envoyée depuis Profil, réduite dans le navigateur, puis recadrée en carré de 256 px et réencodée en
  JPEG par le serveur (3 Mo au plus, 8 000 px au plus, sinon « Image illisible »). Elle remplace les initiales dans
  l'avatar de l'en-tête et sur la page publique, tant que celle-ci est ouverte.
- **Favoris** : une étoile sur la fiche, à côté de « Suivre », avec « Annuler ». Ordre : le plus ancien d'abord.
- Migration V55 : tables `favorite_work` et `account_avatar`, supprimées avec le compte.

Vérifié en direct sur la copie, puis remis à l'état d'avant (0 favori, 0 photo) : l'étoile sur Frieren, une photo
de 900 × 600 servie en 256 × 256, la page vue d'un visiteur sans session avec ses favoris et sa photo, Réglages sans
bouton de pseudo. Parcours e2e `profil.spec` (photo envoyée, gardée au rechargement, retirée) et `partage.spec`
(l'étoile, puis « Favoris » chez le visiteur).

Retouche demandée le même jour : c'est le même profil pour soi et pour les autres, donc plus de « page publique »
à l'écran. Le surtitre disparaît, Réglages dit « Mon profil : Public / Privé », la page fermée dit « Ce profil
n'existe pas ou n'est pas public. »

### Lot 296 — Un profil lisible par tous

Demandé par le propriétaire (2026-12-11) : « plus lisible par tous ». Vu sur la copie : une page de 3 400 px au
bureau et 5 800 px au téléphone, les envies cachées derrière un onglet, « 6/16 » en 12 px, des titres coupés.

- Les chiffres en tête, en grand : « 31 œuvres · 7 envies · 3 favoris ». Plus de « catégories » ni de « lecture seule ».
- Un sommaire (Favoris, chaque catégorie, Envies) qui fait défiler jusqu'à la partie ; plus d'onglet, tout est sur la
  page, chaque partie titrée avec son compte.
- Grille dense comme l'étagère (3 colonnes au téléphone, 7 au bureau), titres sur deux lignes, progression en mots
  (« 6 tomes sur 16 ») puis l'édition, chacune sur sa ligne.
- Une œuvre voulue tome par tome n'est plus qu'une envie : Frieren et Vinland Saga paraissaient deux fois.

Mesuré sur la copie, envies comprises : 2 700 px au bureau, 4 300 px au téléphone.

### Lot 297 — Le profil en journal

Le lot 296 « n'atteignait pas encore les objectifs » (2026-12-11) : une grille de jaquettes avec des chiffres, rien qui
raconte qui est la personne. Trois compositions faites avec les vraies jaquettes (vitrine, mur, journal) ; le
propriétaire a choisi **le journal**, mis en page comme l'accueil.

- Le pseudo en titre de une, sous un filet ; « 31 œuvres · 7 envies » à droite.
- Le premier favori à la une, jaquette en grand et titre en gros ; les suivants numérotés dessous.
- Le seul aplat de l'écran : un chiffre par catégorie, puis les envies. À côté, « Les plus avancées » : les cinq œuvres
  au total connu les plus proches du complet, en mots et en pour cent.
- Puis un index de jaquettes par catégorie, chacune dans sa forme (la hauteur est fixée, la largeur vient de l'image),
  le titre lu par le lecteur d'écran et au survol ; les envies en liste de titres.
- Plus de sommaire : la page est courte. La page visiteur passe à la largeur de Profil (1 600 px au lieu de 1 024) : le
  même profil pour tous. La mise en page suit la largeur du bloc (requêtes de conteneur), pas celle de l'écran.

### Lot 298 — Les mêmes chiffres sur tous les écrans

Tour des écrans sur la copie (2026-12-11) : la même collection se comptait de quatre façons. Collection disait
« 33 titres », Statistiques « 31 œuvres » et « 9 envies », le Profil « 7 envies », le Catalogue « 2 dans tes envies ».

Une règle pour tous : une œuvre de la collection est une œuvre possédée ; une envie est une œuvre voulue, comptée une
fois, possédée ou non.

- Statistiques compte une envie par œuvre, plus une par tome voulu (9 devient 7, comme au lot 296 pour le profil).
- Collection, vue « Tout », ne compte comme titres que ce qui est possédé et dit le reste à part : « 31 titres · 2 pas
  encore à toi ». Les rayons gardent les œuvres voulues ou suivies, avec leur cœur.
- Le Catalogue compte toutes les œuvres voulues parmi ses résultats, plus seulement celles qu'on n'a pas.

Relevé sur la copie après coup : 31 et 7 sur Collection, Statistiques, Catalogue et Profil.

### Lot 299 — Un profil sans favori n'a plus de une vide

Vu au tour des écrans (2026-12-11) : sans favori, la colonne de la une ne gardait qu'une phrase, face aux chiffres,
avec 700 px de vide dessous ; le visiteur lisait « Pas encore de favori. ». C'est l'état de tout profil neuf.

- Sans favori, pas de une : les chiffres et « Les plus avancées » se partagent la largeur.
- Le propriétaire garde une ligne au-dessus (« elle passe en une de ton profil ») ; le visiteur ne lit rien sur les
  favoris.

### Lot 300 — Mes manques : les extensions d'un jeu se lisent

Vu au tour des écrans (2026-12-11), choisi par le propriétaire : sur Mes manques, la ligne de 7 Wonders empilait ses
extensions une par ligne, « Cities Anniversary Pack » coupé en deux, à côté de la jaquette de l'extension Armada.

- Une ligne passe sur deux rangées : jaquette, titre, prix, « … » et rond en haut ; les pastilles dessous, sur toute
  la largeur. Elles avaient environ 130 px, elles en ont le double ; une pastille ne se coupe plus.
- Les séries de mangas y gagnent aussi : la page passe de 3 106 à 2 724 px au bureau.
- La jaquette d'une ligne est celle du prochain tome pour une série ; pour un jeu, la boîte, plus la première extension
  qui manque.

### Lot 301 — Téléphone : plus rien ne déborde en haut de l'écran

Tour des écrans sur téléphone, en sombre (2026-12-11), de 360 à 430 px. Aucun écran n'est cassé, mais :

- La barre du haut mesurait 367 px pour 343 à 375 px : l'avatar sortait de l'écran et la page glissait de côté. Les
  boutons du groupe se touchent et les écarts passent de 12 à 8 px : elle tient dès 360 px.
- Dans la Collection, le « … » tombait seul sur une troisième ligne, au téléphone comme dans la colonne de 400 px du
  bureau. Dans une rangée étroite, « Filtres » ne garde que son icône (le mot reste lu, et s'affiche au survol) ; la
  rangée suit sa propre largeur, pas celle de l'écran. Elle tient sur une ligne dès 375 px.
- Vu sans y toucher : sur le Catalogue, le cœur d'une envie garde sa place à droite de la légende (lot 198), ce qui
  coupe les titres des cartes de 110 px.

### Lot 302 — Catalogue : le cœur passe sur la jaquette

Choix du propriétaire (2026-12-11), après le tour du lot 301. Au pied de la légende (lot 198), le cœur d'une envie
gardait 44 px sur les 110 d'une carte de téléphone, et coupait les titres (« The Legend… »).

- Le cœur est dans le coin haut droit de la jaquette : une pastille de 32 px, cible de 44 px. Vide, elle est en verre
  fort (lisible sur une jaquette claire) ; voulue, elle prend la couleur d'accent, comme le cadre de la carte.
- La légende reprend toute la largeur de la carte.
- Rien ne change pour les mangas : une série se veut tome par tome, elle n'a pas de cœur.

### Lot 303 — Pas d'œuvre pour adultes dans les suggestions

Vu en vérifiant le lot 302 (2026-12-11) : chercher « pandemic » proposait des mangas pour adultes, jaquettes explicites
comprises, tous venus d'AniList. Aucun fournisseur n'était filtré. Choix du propriétaire : les écarter.

- AniList : la requête demande `isAdult: false`, et la réponse est vérifiée à nouveau.
- Jikan : `sfw=true`, et une œuvre aux genres Hentai ou Erotica est écartée.
- Google Books : un livre marqué `MATURE` est écarté. MyAnimeList exclut déjà ces œuvres par défaut.
- Ce qu'AniList classe seulement « ecchi » reste : le même filtre ôterait des séries grand public.

### Lot 304 — Collection : plus de trou au milieu d'une étagère

Tour des écrans au bureau, en sombre (2026-12-12). Rien de cassé, sauf les étagères de la Collection : toute étagère
sauf la dernière s'étirait sur la largeur, et ses deux séries finissaient aux deux bouts, 170 à 200 px de vide entre
elles (Frieren et Vinland Saga ; [Oshi no Ko] et Dandadan dans la vue Envies).

- Une étagère ne s'étire plus que si chaque écart entre ses objets grandit de 48 px au plus. Sinon, ses objets restent
  serrés à gauche, comme la dernière.
- Les étagères presque pleines restent étirées, comme avant.

### Lot 305 — Le logo dans l'app

Le « IC » au pinceau (l'icône depuis le 2026-12-10) n'apparaissait que dans l'onglet et sur l'écran d'accueil du
téléphone ; l'app ne montrait que le mot « IozyCore ».

- La tuile précède le mot-marque dans la barre du haut, l'en-tête mobile et la porte d'entrée (en grand, 56 px).
- Le tracé est un masque (`public/brand-mark.png`, sorti de `npm run icons`) : la tuile prend la couleur vive et le
  tracé son encre, dans les deux thèmes.
- Sous 420 px, l'en-tête mobile garde la tuile seule : avec le nom, l'avatar sortait de l'écran.
- Le SVG de référence à l'étagère (terracotta) est retiré de la charte, qui décrit le nouveau logo.
- Le même jour, choix sur planche (le sceau, parmi sceau, trait et colonne) : le symbole seul, sans tuile, à l'encre du
  thème, détaché de la capsule de navigation (44 px) ; sur la porte d'entrée, 112 px au-dessus du nom centré. Seul
  sous 380 px dans l'en-tête mobile.

### Lot 306 — Le profil, tel que tout le monde le voit

Demande du propriétaire (2026-12-12) : des jaquettes cliquables, rien qui ne serve qu'à soi, pas de texte explicatif.
Premier des trois lots du profil ; viennent ensuite les infos (en ce moment, derniers ajouts, Tier Lists, membre depuis)
puis les amis.

- Une jaquette du profil ouvre la fiche de l'œuvre, pour qui est connecté. La fiche montre la collection de celui qui la
  lit, jamais les prix ni les notes du propriétaire du profil. Sans compte, les jaquettes restent inertes.
- La page publique porte pour cela l'identifiant de l'œuvre du catalogue partagé, et seulement lui : aucun identifiant
  de possession, de tome ou d'envie.
- Le profil perd le bandeau « privé », le bouton de photo et le bloc « Aller plus loin ». La photo passe dans Réglages ›
  Mon profil ; Statistiques et Tier Lists, dans le menu « … » de la Collection, où leur lien de retour ramène.
- Le texte qui expliquait comment choisir un favori est retiré.

### Lot 307 — Le profil dit ce qu'on vit, ce qui arrive et ce qu'on classe

Deuxième lot du profil (2026-12-12), avec les infos choisies par le propriétaire, toutes visibles par tous.

- **En ce moment** : les œuvres dont la dernière expérience est « En cours », avec le mois du début.
- **Derniers ajouts** : les huit œuvres arrivées le plus récemment, une ligne par œuvre, à la date de son dernier
  exemplaire. C'est la seule date d'achat publique ; le prix et la note restent privés.
- **Tier Lists** : le classement général de chaque catégorie, puis les listes personnelles, rangs classés seulement. Une
  œuvre ajoutée à une liste sans rang n'y figure pas.
- **Chiffres** : « Membre depuis » (le mois seulement) sous le pseudo ; les exemplaires et les séries complètes dans le
  bloc des chiffres.
- La note et le commentaire d'une expérience ne sortent jamais.

### Lot 308 — Les amis

Troisième lot du profil (2026-12-12). Un ami se demande, puis s'accepte : choix du propriétaire.

- Sur la page d'un autre compte, un visiteur connecté voit « Ajouter en ami ». Le bouton devient ensuite « Annuler la
  demande », « Accepter » et « Refuser », ou « Retirer de mes amis ». Rien sur sa propre page, rien sans compte ni pour
  un compte de visite.
- Les demandes reçues attendent en tête de l'Accueil, avec Accepter et Refuser ; il n'y a rien tant qu'aucune n'attend.
- Une fois acceptés, chacun apparaît dans la section « Amis » du profil de l'autre (photo et pseudo, lien vers sa page),
  visible par tous. Un ami dont la page est fermée n'y figure pas.
- On ne peut pas demander un compte dont la page est fermée : la réponse est la même que pour un pseudo inconnu, pour ne
  pas révéler qu'il existe. Accepter une demande reçue reste toujours possible.
- Table `friendship` (V56), une ligne par paire. Supprimer un compte efface ses demandes et ses amitiés.
- Le parcours e2e du profil envoie désormais la photo depuis Réglages (lot 306).

### Lot 309 — Trouver un membre par son pseudo

Après le lot 308, la page d'un autre compte ne s'atteignait qu'en connaissant son adresse : les amis étaient livrés
mais inatteignables.

- La recherche « Chercher ou ajouter » montre aussi les **membres** dont le pseudo contient le texte (deux lettres au
  moins), ceux qui le commencent d'abord. Chacun mène à sa page, où l'on peut le demander en ami.
- Seules les pages ouvertes et non vides sont proposées : une page fermée ou vide répond « n'existe pas », la recherche
  ne la révèle donc pas. Soi-même n'y figure pas ; une visite ne cherche pas de membre.
- Le parcours e2e des amis passe désormais par cette recherche.

### Lot 310 — L'export emporte les favoris et la page fermée

L'export « Mes données » oubliait deux choix faits à la main avec le profil : les **favoris**, et la **page fermée**.
Une collection restaurée perdait donc ses favoris et rouvrait une page que son propriétaire avait fermée.

- Le JSON porte `favorites` (œuvre et titre) et `publicPage` ; le CSV ajoute `favorites.csv`.
- La restauration remet les favoris (section « Favoris » du compte rendu, sans doublon au second envoi) et referme la
  page si elle l'était. Elle n'ouvre jamais une page : un export sans ces champs, d'avant ce lot, ne change rien.
- Les amis restent hors de l'export : une amitié appartient à deux comptes et ne se restaure pas ailleurs.
- Le parcours e2e « exporter, perdre son compte, restaurer » vérifie le favori et la page fermée (une mutation qui
  rouvre la page le fait tomber).

### Lot 311 — Réglages sans phrase explicative

- La ligne « Compte » ne dit plus « Le pseudo est l'adresse de ton profil : il ne change pas. » : le pseudo affiché
  et l'absence de bouton pour le changer suffisent.
- Le parcours e2e du profil lit le pseudo dans la ligne « Compte » au lieu de la phrase.

### Lot 312 — Le compte rendu d'import retrouve ses accents

- Les sections et les motifs du compte rendu d'import s'écrivaient sans accents (« Oeuvres et tomes », « deja suivie »,
  « Classements generaux »). Ils sont rétablis, et les tirets de séparation deviennent des deux-points.
- Le parcours e2e de restauration lit la ligne « Œuvres et tomes ».
- Puis la part manga du même compte rendu (« Éditions de référence », « Prix relevés », « Préférences d'analyse
  d'achat ») et les catégories inconnues.

### Lot 313 — Harmonie : une même place pour le retour, les boutons communs

Tour des 27 écrans au bureau et au téléphone, avec mesure du titre, de la colonne et des boutons. Le téléphone ne
déborde nulle part. Trois écarts corrigés au bureau :

- **Tier Lists** (l'index) passe dans la colonne des écrans outils (760 px, centrée) : en pleine largeur, la liste
  occupait la moitié gauche et laissait la droite vide. Le tableau d'une liste reste en pleine largeur.
- **Calendrier des sorties** : le retour « ← Mes manques » est au-dessus du titre, comme sur tous les autres écrans,
  et non plus une pastille sous le titre.
- **Boutons** : six boutons faits à la main (rectangles arrondis) prennent `btn-primaire` ou `btn-secondaire`
  (import photo, analyse d'annonce, rechargements de la fiche, rattrapages éditeurs et jaquettes).

### Lot 314 — Deux tailles de titre de section

Neuf tailles de titre de section vivaient côte à côte (12 à 34 px). Il n'en reste que deux, prises dans l'échelle du
lot 225 :

- `text-bloc` (28 px) pour les sections des écrans principaux : Accueil, Collection (étagères, au lieu de 34 px),
  Mes manques, Catalogue, Statistiques, profil, fiche, calendrier.
- `text-section` (20 px) pour les écrans outils (Tier Lists, Éditions, Administration, analyse d'annonce, connexion,
  sections de l'import photo par `EnTeteSection` de niveau 2) et pour les titres de panneaux et de dialogues.
- Les sur-titres en petites capitales (« Les plus avancées », « Pour tout avoir ») restent des étiquettes, pas des
  titres : ils ne changent pas.

### Lot 315 — Un seul style de sur-titre

- Les étiquettes en petites capitales au-dessus d'un bloc (« En cours · 1 sur 5 », « Les plus avancées », « Pour tout
  avoir », « Ensuite »…) avaient sept tailles (11 à 14 px), trois graisses et cinq espacements. Elles prennent toutes
  l'utilitaire `surtitre` (12 px, gras, 0,14 em). Chacune garde sa couleur.
- Les pastilles en capitales (badge d'édition, « Administrateur ») restent des pastilles.
- Mesuré sur neuf écrans de l'aperçu : un seul style de capitales.

### Lot 316 — Le texte courant sur l'échelle

- 114 tailles de texte faites à la main (12, 12,5, 13, 13,5, 14, 14,5, 15, 16,5 et 17 px) reprennent l'échelle du
  lot 225 : `text-mention` (12 px) pour 12 et 12,5, `text-secondaire` (14 px) de 13 à 14,5, `text-corps` (16 px) de 15
  à 17.
- Restent hors échelle, exprès : les pastilles et incrustations sur jaquette (9 à 11,5 px) et trois chiffres d'affiche.
- Aucun débordement au bureau ni au téléphone sur les 27 écrans ; le thème sombre a été repassé sur 22 écrans, sans
  défaut.

### Lot 317 — Tous les boutons encadrés en pilule

- Une sonde relève, écran par écran, les boutons qui ont un fond ou un bord sans être des pilules. Il en restait sur
  Collection (Filtres, « Plus d'outils »), la fiche (Suivre, favori, Éditer, Évaluer une annonce, ajout direct, envie)
  et Comptes (Supprimer) : ils passent en `rounded-full`, comme le reste des contrôles depuis le lot 232.
- Restent à coins arrondis, exprès : quelques champs de saisie, les lignes cliquables et les boutons sans fond,
  dont la forme ne se voit pas, ainsi que les tuiles de choix d'icône.
- Après coup, la sonde ne trouve plus aucun bouton encadré qui ne soit pas une pilule.

### Lot 318 — Un seul style de ligne-lien, l'aplat à angle droit

- Une sonde relève les blocs dessinés (fond, bord, ombre) de chaque écran. Deux styles de ligne-lien coexistaient :
  le verre aux coins de 16 px de Mes manques (« Scanner en rayon », « Calendrier des sorties »…) et un fond plein aux
  coins de 12 px dans Administration et Restaurer. Ces derniers prennent le verre (`barre-verre`, liseré
  `ligneVerre`) ; la sauvegarde garde son liseré d'alerte.
- Le bloc « Pour tout avoir » de Mes manques perd ses coins arrondis : un aplat de couleur est à angle droit
  (lot 225), comme ceux de Collection, Statistiques et du profil.

### Lot 319 — Un arrondi et un fond pour les panneaux

- Les panneaux posés dans la page avaient trois arrondis (12, 20 et 24 px) et deux fonds. Ils prennent tous 16 px
  (`rounded-2xl`), comme les lignes-liens du lot 318 ; ceux à fond plein neutre passent au verre (`barre-verre`,
  liseré `ligneVerre`) : assistant et ajout d'un tome de la fiche, relations, import photo, tableau de restauration,
  ligne de prix de l'analyse, message de la caméra et lectures du scan.
- Les panneaux teintés (danger, ajout de tomes) gardent leur teinte, avec le même arrondi.
- Les feuilles, menus et bulles qui passent au-dessus de la page gardent un fond plein : lisibles quoi qu'il y ait
  derrière.

### Lot 320 — Le même écart sous le titre des écrans outils

- Mesuré sur l'aperçu : l'écart entre le titre d'un écran outil et son contenu valait 20 px presque partout, 16 sur
  Types et Scan, 24 sur Administration, 40 sur Réglages. Tous passent à 20 px (`gap-5`).
- Réglages dessinait son propre `<h1>` : il prend `EnTeteSection` comme les autres écrans outils, et son titre se
  place à la hauteur de celui d'Administration.

### Lot 321 — Un seul style de pastille

- Les petites pastilles (« Suivie » d'une édition, état d'une tuile, type d'expérience, console de l'inspecteur,
  « Administrateur ») avaient quatre tailles (10,5 à 11,5 px), deux graisses, des capitales pour deux d'entre elles.
  Un utilitaire `pastille` les ramène à un style : 11 px, demi-gras, en minuscules ; chacune garde sa couleur.
- La phrase « Aucun prix relevé pour cette édition. » passe de 11 px à `text-mention` : c'est du texte, pas une
  pastille.
- Mesuré au passage : l'écart entre le grand titre d'une destination et son sous-titre vaut déjà 12 px partout.

### Lot 322 — Le tour du téléphone après l'harmonie

- Tour des écrans en 390 × 844, clair et sombre, après les lots 314 à 321 : aucun débordement, titres et sur-titres
  aux mêmes tailles qu'au bureau.
- Un bouton y gardait sa forme à part : les onglets de catégorie de Collection (« Manga 17 »), visibles seulement sur
  téléphone, en rectangle arrondi à 15 px de texte. Ils passent en pilule, à la taille `secondaire`.
- Les dernières tailles fixées à la main du CSS des étagères suivent l'échelle : nom de console 20 px → `section`,
  15 px → `corps` en vue compacte, éditeur 13 et 11,5 px → `secondaire` et `mention`. Le texte posé sur une jaquette
  (11 px) reste tel quel.

### Lot 323 — Le verre floute dans tous les navigateurs

- Le CSS de la charte écrivait `backdrop-filter` puis `-webkit-backdrop-filter`. Le minifieur ne garde que la dernière
  ligne de la paire : hors Safari, `.iozy-verre`, `.iozy-verre--fort`, `.iozy-glass` et la barre n'avaient aucun flou.
  Le volet « Notes, tags et outils » de la fiche laissait lire la page à travers lui.
- La ligne préfixée passe en premier partout ; les deux restent dans le CSS servi.
- `check:deploiement` vérifie désormais que `.iozy-verre` floute dans la feuille servie. Le contrôle tombe sur l'ancien
  build et passe sur le nouveau.

### Lot 324 — Une seule forme d'étiquette

- Les tags de la fiche (volet et inspecteur) avaient leur propre pastille (`softBtn`, 12 px) alors que leur éditeur
  utilisait `Chip`. Ils passent sur `Chip`.
- Les choix de type d'expérience et de relation, dessinés à la main, passent aussi sur `Chip` cliquable, avec sa
  hauteur tactile.

### Lot 325 — Le titre du volet de la fiche ne chevauche plus son contenu

- L'en-tête du volet « Notes, tags et outils » était collant mais sans fond : en défilant, les boutons passaient sous
  le titre et restaient lisibles à travers. Le volet garde maintenant son titre fixe et seul le contenu défile, sous lui.
- Vérifié au passage : aucune autre propriété préfixée n'a perdu sa jumelle dans le CSS servi (seules restent celles
  qui n'existent qu'en `-webkit-`).

### Lot 326 — Le formulaire ouvert dans le volet vient sous les yeux

- Dans le volet de la fiche, « Noter une lecture » et « Ajouter un tag » ouvraient leur formulaire en bas du volet,
  souvent hors de vue : le clic semblait sans effet. Le volet défile maintenant jusqu'au formulaire ouvert (sans
  animation si le système réduit les mouvements).

### Lot 327 — Les photos d'annonce ont un secours

- Les tours d'écrans relevaient des 502 sur `/api/covers/image` : deux jaquettes que la BnF elle-même ne sert pas
  (réponse 500). Déjà géré de bout en bout : le serveur retient l'absence un jour, l'app montre la jaquette de secours.
- Restait une image sans secours : les photos récupérées d'une annonce dans « Évaluer une annonce ». Elles passent par
  `Jaquette`, avec une case neutre si l'hébergeur ne les sert plus.

### Lot 328 — Tout retrait se défait (N-10, première tranche)

- Sur la fiche, « Annuler » n'existait qu'après le retrait d'un tome. Retirer un jeu vidéo, un jeu de société, une
  œuvre entière ou une extension était définitif : la date d'achat, l'état, la note et la console partaient avec.
  Chaque retrait propose maintenant « Annuler », y compris quand plusieurs exemplaires partent d'un coup (l'ancienne
  annulation n'en rendait qu'un).
- Nouvelle route `POST /api/ownerships` : elle remet un exemplaire retiré avec sa date, son état, sa note et sa
  console. Elle refuse une œuvre inconnue (404) et un tome d'une autre œuvre (400). Le prix ne vient pas du client,
  puisqu'un prix ne se tape jamais : l'exemplaire revient au prix neuf connu, comme tout ajout. L'annulation d'un
  tome passait par `quick-add`, qui ne garde pas la note et ne retrouvait le tome que par son numéro.
- Parcours e2e : « Annuler » après le retrait d'un tome (`fiche.spec`) et d'une œuvre entière (`fiche-type-perso`).

### Lot 329 — Chercher d'occasion en un geste (D-03)

- Le menu « … » d'une ligne de Mes manques porte « Chercher sur Vinted » et « Chercher sur Leboncoin » : la recherche
  du site s'ouvre dans un nouvel onglet, déjà remplie avec le titre et le prochain élément (« Pluto tome 7 »,
  « Catan : Marins » pour une œuvre entière).
- Un simple lien : le serveur n'appelle aucun site, et le lien tient même si le site change sa page. Absent sur une
  sortie à venir, qui ne se trouve pas encore d'occasion.
- Pas encore : le prix maximum dans la recherche, la liste de chasse, les adresses réglables par l'administrateur.
- Lot 328 relu : le reste de N-10 (journal, corbeille de 30 jours, annulation d'un import) passe après. Chaque geste
  en un appui a déjà son « Annuler », et l'import photo écrit après deux écrans de relecture.

### Lot 330 — Un tome commun reste tant qu'un autre compte y tient (F-03)

- Supprimer un tome du catalogue ne regardait que le compte connecté. Les envies des autres comptes partaient avec
  lui, sans un mot (`ON DELETE CASCADE`). Leurs exemplaires et leurs expériences, eux, faisaient échouer la
  suppression sur une erreur de base générique.
- La suppression compte maintenant tous les comptes qui ont le tome (exemplaire, expérience ou envie) et refuse avec
  « Impossible de supprimer ce tome : un autre compte l'a dans sa collection ou ses envies. » La propre envie du
  compte connecté ne retient pas le tome. La règle ne joue qu'avec un autre compte : à un seul compte, rien ne change.
- Test à deux comptes sur une vraie base (`VariantDeletionIsolationTest`) : il tombe quand la garde est retirée.
- Pas encore : la trace des corrections d'une fiche commune (avec le journal de N-10).
- A-22 : l'accueil suit déjà la règle depuis la « scène » (lot 258). Sur Collection, le volet de la maquette
  remplacerait le vol de la jaquette vers la fiche. Le propriétaire garde le vol (2026-12-14) : A-22 est close sur
  Collection.

### Lot 331 — Un objet unique ne se compte plus (A-20, première tranche)

- Un jeu, une affiche, tout ce qui n'a pas de tomes affichait « 1 / 1 » en très grand, plus « total inconnu » ou
  « 1 tome » et la question « Je complète cette série ? ». La fiche ne montre plus rien de tout cela quand le seul
  élément compté est l'œuvre elle-même : l'élément dit à lui seul si je l'ai. La prochaine sortie reste.
- Les éléments « Autour » (facultatifs) ne changent pas la forme : Hades garde sa suite à côté, hors de tout compte.
- Test unitaire (il tombe quand la règle est retirée) ; le parcours `fiche-type-perso` vérifie qu'aucune fraction
  ne s'affiche, avant et après le retrait puis l'annulation.
- Pas encore : la série d'un seul tome montrée comme un objet unique, le pli des manquants, la forme « à extensions ».

### Lot 332 — Une longue série se replie (A-20, deuxième tranche)

- Un tome de One Piece dessinait 109 cases vides. La grille de la fiche montre maintenant ce que j'ai, les trous
  avant mon dernier tome, puis les trois suivants. Le reste tient dans une tuile en pointillés « 106 autres » ; un
  clic déplie tout, « Réduire la liste » replie.
- Ne se replient jamais : un tome voulu, les trous avant le dernier tome possédé, une série dont je n'ai rien. Une
  seule case cachée ne vaut pas un pli. Les sorties annoncées après le pli s'y rangent aussi.
- Deux tests unitaires (ils tombent quand le pli est retiré) ; les 30 parcours e2e passent.
- Pas encore : la série d'un seul tome comme objet unique, la forme « à extensions ».

### Lot 333 — Un jeu compte ses extensions, jamais « complet » (A-20, troisième tranche)

- Dès qu'une extension est possédée, le serveur suit toutes celles du jeu : la fiche disait « 3 / 6 » et « Il t'en
  manque 3 », ou « Complet ». Elle dit maintenant « 2 extensions chez toi », puis « Il en existe 5 ». Ce nombre ne
  s'affiche que si BoardGameGeek a été lu, sinon on ne le connaît pas.
- Sans extension possédée, le jeu reste un objet unique (lot 331). Le compte des manques dans « À acheter » ne change pas.
- La nature vient du fournisseur (BGG) : une nature posée sur la catégorie la remplacera. La question « Je complète
  cette série ? » garde son libellé sur un jeu.
- Test unitaire (il tombe quand la forme est retirée). Aucun parcours e2e : la pile de test n'a pas de clé BGG.

### Lot 334 — La palette, première tranche (N-13)

- Ctrl K, ou un clic dans le champ « Chercher ou ajouter » de la barre (bureau), ouvre la palette par-dessus
  l'écran où l'on est, selon la maquette.
- Vide : les gestes (scanner, photo d'étagère, analyser une annonce, parcourir le catalogue) et les trois œuvres
  reprises en dernier. En tapant : « Chez toi » d'abord (titres de ma collection, sans accents ni ordre des mots),
  puis « Chercher « … » dans le catalogue », qui mène à la recherche existante. Flèches, Entrée, Échap.
- La recherche « chez toi » se fait dans le navigateur, sur la liste des œuvres déjà chargée : aucun appel de plus.
- Le menu « + » de la barre disparaît sur bureau (ses deux gestes sont dans la palette). Sur téléphone, la feuille de
  recherche ne change pas ; le visiteur garde l'ancien champ.
- Tests unitaires (dont un qui tombe quand « Chez toi » est retiré), parcours `palette` ; `barre` et `amis` passent
  par la palette.
- Pas encore : l'aperçu à droite, Ctrl + Entrée pour ajouter, « frieren 14 », les résultats du catalogue dans la
  palette, la palette sur téléphone.

### Lot 335 — La palette montre le catalogue de l'installation (N-13, deuxième tranche)

- Entre « Chez toi » et « Ailleurs », une section « Dans le catalogue de l'installation » : ce que l'installation
  connaît et que je n'ai pas (« Pas chez toi · Jeu vidéo »), cinq au plus. Même règle que la page Catalogue : une
  œuvre sans rien de catalogué n'est pas proposée. La dernière ligne devient « Chercher « … » hors du catalogue ».
- La ligne choisie est retenue par son identifiant : quand le catalogue répond après coup, le choix ne bouge pas.
- Tests unitaires (dont l'exclusion de ce que j'ai déjà, qui tombe quand on la retire) ; parcours `palette`, `barre`,
  `amis`.
- Pas encore : l'aperçu, Ctrl + Entrée, « frieren 14 », le téléphone.

### Lot 336 — « frieren 14 » dans la palette (N-13, troisième tranche)

- Un titre suivi d'un numéro devient une question sur ce tome, pour une œuvre que j'ai. Si le tome me manque (ou est
  dans mes envies), la première ligne est le geste « Ajouter le tome 14 de Frieren à ta collection » ; si je l'ai,
  une réponse « Tu as le tome 14 de Frieren », qui ouvre la fiche. L'œuvre reste sous « Chez toi ».
- Entrée sur le geste l'exécute ; Ctrl + Entrée l'exécute quelle que soit la ligne choisie. Le message « … : dans ta
  collection » propose « Annuler », le même que « Je l'ai » d'À acheter (fonction partagée `annulationAcquisition`).
- Tests unitaires (Ctrl + Entrée tombe quand on le retire) ; parcours `palette` sur une vraie série : 1 / 6, Ctrl +
  Entrée, 2 / 6, « Annuler », 1 / 6. Les 32 parcours passent.
- Pas encore : « Mettre le tome de côté », le prix neuf sous le geste, l'aperçu, le téléphone.

### Lot 337 — La palette sur téléphone (N-13, quatrième tranche)

- Question de la fiche N-13 tranchée (2026-12-14) : le bouton de recherche du téléphone ouvre la palette, pas le scan.
  Le scan reste à deux appuis (c'est son premier geste, et le bouton « Scanner » est à côté du champ) ; la question
  « est-ce que je l'ai ? » se pose aussi sans caméra. Le raccourci de l'app installée (N-12) pourra ouvrir le scan.
- Sous 1 024 px, la palette prend tout l'écran : les lignes en bas, sous le pouce, le champ tout en bas avec une croix
  pour fermer et « Scanner ». L'onglet « Chercher » l'ouvre ; le visiteur garde l'ancien champ. Placer ce bouton au
  centre de la barre reste A-23.
- Parcours `palette` en 390 × 844 : plein écran, la croix ferme, « Scanner » mène au scan. Les 33 parcours passent.

### Lot 338 — Chercher au centre de la barre du téléphone (A-23)

- La recherche devient le bouton central de la capsule : rond, 56 px, le seul plein, dans la couleur de la jaquette.
  Il ouvre la palette (lot 337). Ordre : Accueil, Collection, le bouton, Manques. La maquette avait quatre
  destinations autour ; depuis, « Mes manques » réunit Sorties et Achats, d'où trois.
- « Partager » avait déjà quitté la capsule (2026-12-11, le profil) : la question ouverte d'A-23 est sans objet.
- Le visiteur garde son onglet « Chercher » en bout de capsule et l'ancien champ.
- Parcours `palette` : l'ordre des cibles, et aucune sous 44 px à 390 et 320 px. Les 33 parcours passent.

### Lot 339 — Les chiffres se déplient sous le chiffre de Collection (A-26, première tranche)

- Un bouton au coin de l'aplat de Collection déplie les chiffres dans la colonne de gauche, à la place de l'index
  des catégories : par catégorie (barres), envies et expériences de l'année, valeur en neuf et en occasion, entrées
  par mois, tags. La croix les replie. L'état est dans l'adresse (`?chiffres=1`) : le retour du navigateur les replie.
- La page Statistiques disparaît : `/stats` redirige vers `/collection?chiffres=1`. Ses deux entrées du menu « … » de
  Collection partent avec elle. Perdus en route : le nombre de fiches et la note moyenne par catégorie.
- Pas encore fait (maquette) : les éditeurs de mangas, le fond de l'aplat qui change de couleur à l'ouverture.
- R8, fait mesuré le 2026-12-14 sur la copie : 2 listes de classement personnelles, 8 œuvres, un seul compte, créées
  le 2026-10-14.
- Parcours `chiffres` : `/stats`, la croix, le bouton. Les 34 parcours passent.

### Lot 340 — La vue Classement de Collection (A-26, deuxième tranche)

- R8 tranchée le 2026-12-14 (le propriétaire « ne sait pas ») : on garde les listes personnelles. Les retirer
  effacerait ses deux listes ; une pastille par liste, à côté des catégories, mène à sa page.
- Collection gagne « Classement » dans sa bascule : le classement général d'une catégorie (pastilles), échelle S-F,
  une jaquette puis un rang, « Classer rapidement ». La vue et la catégorie sont dans l'adresse
  (`?vue=classement&categorie=`). La page du classement général disparaît : `/tier-lists/general/:id` y redirige,
  avec la demande de classement rapide.
- `TierBoard` et `useQuickRank` montent dans `common` (deux pages s'en servent).
- Pas encore fait (maquette) : l'aplat « titres à classer », la barre des rangs en bas d'écran, « Liste » à la place
  de « Lignes », la redirection de `/tier-lists`.
- Parcours `classement` : une jaquette, le rang S, l'ancienne adresse. Les 35 parcours passent.

### Lot 341 — Le classement se fait sur place (A-26, troisième tranche)

- L'aplat de Collection devient celui du classement : combien de titres restent à classer dans la catégorie, ou
  « Tout est classé. ». Dessous, les catégories avec leur compte, puis « Mes listes » et son « + ».
- Choisir une jaquette ouvre une barre de rangs en bas d'écran (`BarreRangs`), sans voile : le tableau reste visible.
  Elle sert aussi aux listes personnelles. `TierPicker` ne sert plus qu'à la fiche.
- Le tableau suit la maquette : « À classer » en tête, une bande de couleur par rang, de grandes jaquettes.
- Corrigés : un filtre des étagères (« Envies ») retirait des catégories au classement (lot 340) ; Ctrl + une lettre
  classait l'œuvre ; un double appui en classement rapide sautait une œuvre.
- L'écran Tier Lists disparaît, `/tier-lists` redirige vers `/collection?vue=classement`. Le menu « … » de Collection
  n'avait plus qu'une entrée : c'est un bouton direct vers les catégories, pour l'administrateur.
- Pas fait : classer une œuvre qu'on n'a pas (le serveur ne classe que ce qu'on possède).

### Lot 342 — La vue Liste suit les filtres (A-26, quatrième tranche)

- « Lignes » s'appelle « Liste ». Elle ignorait Tout, À compléter, Suivies, Envies et les tags : elle montre
  maintenant les mêmes œuvres que les étagères, y compris une œuvre seulement suivie (sans compte).
- Les œuvres pas commencées passent en dernier. L'index des catégories, qui défile vers les salles, ne s'affiche
  plus dans cette vue, où il ne menait nulle part.
- Reste d'A-26 : les colonnes de la maquette (où j'en suis, détail, rang, entré le) et leur tri, le filtre en tapant,
  « Compact » que la maquette n'a pas.

### Lot 343 — La Liste devient un tableau, et la collection se filtre en tapant (A-26, cinquième tranche)

- La Liste a les colonnes de la maquette : chez toi, état, détail, rang, entré le. Chaque en-tête trie, un second appui
  inverse, et une ligne sans valeur reste en bas. Le tri est retenu avec le filtre et l'affichage.
- Écarts à la maquette : « Où j'en suis » devient « État » (À compléter, Complet, En pause, Telle quelle), la catégorie
  et l'auteur passent sous le titre, faute de place à 1 280 px. Sur téléphone : titre, chez toi, rang.
- Un champ filtre Collection et la page d'une catégorie : titre, auteur, éditeur, édition, console, catégorie. Le texte
  est dans l'adresse (`?q=`), donc retrouvé au retour d'une fiche. Sans résultat, on cherche le même texte ailleurs.
- Corrigés : « Liste » ne changeait rien sur la page d'une catégorie ; la jaquette vole aussi depuis la Liste.
- Reste d'A-26 : les éditeurs dans les chiffres, la lecture d'une très grande collection, le sort de « Compact ».

### Lot 344 — Le profil : qui, puis où aller

- Choisi par le propriétaire le 2026-12-15, après cinq tours de maquettes (la page « journal » du lot 295 était trop
  longue : 4,9 écrans au bureau, 9,1 au téléphone ; 2,6 et 3,3 maintenant). Refusés en route : l'éventail, les contours
  pointillés d'un profil vide, l'aura. Leçon : un décor qu'il faut expliquer n'a pas sa place.
- Photo et nom au centre ; les chiffres sont le menu. Dessous : favoris en grand (dix au plus, le titre ouvre les
  autres), deux rangées par catégorie, classements en petit, en ce moment, derniers ajouts, envies, amis.
- Une adresse par partie, sous `/u/<pseudo>` et `/profile` : `collection/<catégorie>`, `classements/<liste>`, `envies`,
  `favoris`. Une adresse qui ne nomme rien montre l'aperçu.
- Jusqu'à dix œuvres d'une seule catégorie, sans favori : elles sont la page. Vide : « Ajouter une œuvre », seule chose
  du profil réservée à son propriétaire (un visiteur reçoit un 404).
- Partis : « Les plus avancées », le compte des séries complètes, les dates sous « En ce moment » et « Derniers ajouts ».
- Partout en clair, les zones noires du fond flou prennent la teinte de la jaquette au lieu du gris. `LienRetour` passe
  à l'encre pleine : le gris tombait à 2,6:1 sur une jaquette blanche en sombre. Pire cas mesuré sur 31 jaquettes : 4,6:1.
- Parcours `partage` : une catégorie à son adresse, rechargée sans compte. Les 35 parcours passent.
- Retouche du même jour : les favoris étaient trop grands (demande du propriétaire). Une seule rangée, 200 px de haut au
  plus au bureau et 160 px au téléphone ; la page du bureau passe de 2,6 à 2 écrans.

### Lot 345 — Le profil : une seule page, en couleur, dix favoris

- Demandé par le propriétaire le 2026-12-15, après le lot 344 : plus de couleur, plus de sous-adresses, un nombre
  maximum de favoris et un moyen de les choisir ailleurs que sur les fiches.
- Les sous-adresses du lot 344 sont retirées. Un chiffre ouvre sa partie sur place : le panneau grandit, les jaquettes
  glissent à leur nouvelle taille, « Tout » ramène la page (`changerAvecVols`, View Transitions). Sans l'API ou avec le
  mouvement réduit, le changement est direct. La partie ouverte reste dans l'entrée d'historique : le retour d'une
  fiche la retrouve.
- Couleur : chaque case et chaque panneau prend la couleur de sa catégorie, la même que sur Collection
  (`SharedUniverse` envoie `code` et `colorKey`). 565 textes mesurés par thème, huit teintes : pire cas 4,5:1.
- Dix favoris au plus, refusés au-delà par le serveur (409) et par l'import. Le crayon à côté de « Favoris » ouvre toutes
  les jaquettes, avec un filtre : un appui met ou retire, enregistré aussitôt.
- Parcours `partage` étendu ; les 35 passent. Pas fait : changer l'ordre des favoris.

### Lot 346 — Le profil tient avec beaucoup de catégories

- Remarque du propriétaire le 2026-12-15 : le profil ne tiendrait pas avec les timbres, les cartes Pokémon, etc.
  Vérifié à 15 et 25 catégories : au bureau le menu coupait tout après la onzième case (Envies et Classements
  compris), et la page faisait 4,7 écrans (10,7 au téléphone). Maintenant 2,7 et 5,2.
- Menu : au-delà de huit cases, des pastilles sur autant de lignes qu'il faut ; au téléphone, deux lignes qui glissent,
  la partie ouverte toujours en vue.
- Aperçu : les catégories vont de la plus fournie à la moins fournie (le serveur ne garantissait aucun ordre). Au-delà
  de six panneaux, les trois premiers restent grands, les autres sont petits : six par ligne au bureau, deux au téléphone.
- Au-delà de 40 pièces, une catégorie ouverte montre des jaquettes plus petites.
- Une nouvelle catégorie part avec la couleur la moins portée ; avant, elle était neutre tant qu'on n'en choisissait pas.
  La palette a huit teintes : au-delà, elles se répètent.

### Lot 347 — Le profil : cinq catégories, puis les autres

- Remarque du propriétaire le 2026-12-15 sur le lot 346 : encore illisible. Chaque catégorie paraissait deux fois, en
  pastille puis en petit panneau, toutes du même poids. Les pastilles et les petits panneaux sont retirés.
- Les cinq catégories les plus fournies gardent leur case et leur panneau. Les autres vont dans un seul panneau,
  « Autres catégories » : une jaquette, un nom, un nombre ; une ligne ouvre sa catégorie. S'il n'en restait qu'une, elle
  garde son panneau. À 25 catégories : 9 cases et 8 panneaux au lieu de 28 et 27.
- Le menu ne bouge plus quand une petite catégorie raccourcit la page, et le clavier suit ce qu'une ligne ouvre.

### Lot 348 — Amis : une erreur passée ne reste plus

- Si « Accepter » échouait puis que « Refuser » réussissait (ou l'inverse), l'erreur restait affichée, sur l'accueil
  comme sur la page d'un compte. Un geste efface maintenant l'erreur laissée par l'autre (`useAmis`).

### Lot 349 — Renommer ne crée plus de doublon

- Renommer une œuvre avec le titre d'une autre de la même catégorie est refusé (409) ; la fiche montre l'erreur.
  Changer la casse de son propre titre reste permis, et les espaces autour sont retirés.
- Avant, deux œuvres au même titre faisaient échouer tout ajout sous ce titre. L'ajout rejoint maintenant l'une d'elles.
- Pas fait (A-18) : « Pokemon » et « Pokémon » restent deux œuvres, et deux fiches ne se fusionnent pas encore.

### Lot 350 — La fiche et la photo de profil montrent la dernière erreur

- Sur la fiche, un ajout raté cachait l'échec d'un retrait fait après, et restait affiché une fois le retrait réussi.
  Sur la photo de profil, l'envoi refusé restait affiché après « Retirer la photo ».
- `useErreurDuGeste` garde la dernière erreur de plusieurs gestes et l'efface au geste suivant. Un geste lent qui échoue
  après la réussite d'un autre reste annoncé.

### Lot 351 — Les boutons à deux états répondent au doigt

- Favori, suivre, envies et les autres boutons à deux états : l'icône se resserre sous l'appui puis rebondit. Mesuré
  dans Chromium : 0,75 sous l'appui, 1,08 au plus haut, retour en 280 ms. Rien avec le mouvement réduit.
- Les pages, les feuilles, les messages et les jaquettes étaient déjà animés. Reste : une tuile ajoutée ou retirée.

### Lot 352 — Nommer un administrateur depuis la page Comptes

- Un administrateur nomme ou retire un autre administrateur, avec une confirmation. Avant, il fallait du SQL.
- Personne ne change son propre rôle, et le rôle de celui qui agit est revérifié sous verrou : deux administrateurs qui
  se retirent en même temps ne peuvent pas réussir tous les deux. Il en reste donc toujours un.
- Le rôle est relu à chaque requête : il suit tout de suite une session déjà ouverte, dans les deux sens.

### Lot 353 — « Pokemon » et « Pokémon » sont la même œuvre

- Ajouter, importer ou renommer ne crée plus un doublon qui ne diffère que par un accent. La graphie exacte passe
  d'abord quand les deux existent déjà.
- Seuls les accents latins et la casse sont repliés : « C++ » et « C# », « ガ » et « カ » restent deux titres.
- Une sauvegarde rend ce qu'elle contient : deux œuvres qui ne diffèrent que par un accent restent deux œuvres.
- Une œuvre ne reçoit plus deux éditions du même nom, même si son titre a changé d'accent ou de nom entre-temps.

### Lot 354 — Une tuile ajoutée ou retirée se voit changer

- Sur la fiche, la tuile qu'on vient d'ajouter ou de retirer arrive en fondu (260 ms) ; les autres ne bougent pas, et
  rien ne joue à l'ouverture. Le cœur d'envie des listes répond à l'appui comme les boutons du lot 351.
- Rien avec le mouvement réduit.

### Lot 355 — L'app s'ouvre sans réseau dès la première visite

- Après une seule visite, le service worker gardait la page mais pas son script : rouverte sans réseau, l'app était
  blanche. Il garde maintenant, dès son installation, les fichiers que la page charge.

### Lot 356 — La liste de magasin, en grille de jaquettes

- Sans réseau, l'app s'ouvre sur ce qu'on cherche : la liste de « Mes manques », une catégorie à la fois. Le prochain
  numéro est en grand sur la jaquette. Appuyer sur une jaquette dit ce qu'on a déjà et tout ce qui manque.
- La copie de poche garde aussi cette liste et ses jaquettes, lues une par une par le serveur. Une jaquette absente
  laisse la place au titre. Tout part au changement de compte.
- Vu avec une copie des vraies données, serveur arrêté et réseau coupé : 17 jaquettes sur 19 (la BnF n'a pas répondu
  pour deux), 4,4 Mo sur l'appareil. Les jaquettes demandent https.

### Lot 357 — Une note se donne, elle ne se devine pas

- Le formulaire d'expérience envoyait toujours une note : 7 quand personne n'avait touché le curseur, même pour « En
  cours ». La note se coche maintenant, comme à la modification. Les 7 déjà enregistrés restent : rien ne les distingue
  d'un vrai 7.

### Lot 358 — Le mur : chez toi et tes amis

- Sur l'Accueil, une mosaïque de jaquettes dit ce que le compte et ses amis ont ajouté (＋), noté (★) ou terminé (✓). La
  pastille dit qui ; une œuvre terminée est en grand quand ses voisines remplissent les deux rangées.
- Chacun ouvre son activité dans Réglages, « Ajouts et notes » : `shared_activity` (V57) ne garde que les comptes qui
  l'ont ouverte, donc personne au départ. Seul un ami accepté la lit. Jamais de prix, de commentaire ni d'heure.
- Une ligne par œuvre et par personne, la plus récente ; quatre par personne et par jour, pour qu'un import ne prenne
  pas tout le mur. Une note donnée à un tome n'est pas celle de la série : elle n'y est pas.
- Vu avec une copie des vraies données et trois amis jetables, supprimés ensuite ; le parcours `amis` ouvre l'activité
  et la voit arriver chez l'autre.

### Lot 359 — Un commentaire s'ouvre à ses amis, un par un

- En notant une lecture, une case « Montrer le commentaire à mes amis » apparaît dès qu'un commentaire est écrit et que
  le compte a un ami. Décochée au départ, et les commentaires déjà écrits restent privés (`experience.shared`, V58).
- L'ami les lit sur la fiche de l'œuvre, « Chez tes amis » : la note, le commentaire et le tome concerné, rien d'autre.
  Ni « Abandonné » ni la date ne partent : la case ne les nomme pas. Sur la page et non dans le volet, où personne
  n'irait les chercher.
- Réglage séparé du mur : ouvrir un commentaire n'ouvre pas son activité, et l'inverse. Un commentaire effacé se
  referme ; un export restauré aussi.
- Le parcours `amis` suit un commentaire fermé, puis ouvert, jusqu'à la fiche de l'autre compte.

### Lot 360 — Ses propres notes, sur la fiche

- Une note ou un commentaire ne se relisait que dans le volet « Notes, tags et outils ». La fiche les montre maintenant,
  les plus récents d'abord, avant ceux des amis : une seule section, « Notes et commentaires », absente tant qu'il n'y a
  rien à dire. Une lecture sans note ni commentaire n'y est pas.
- Les siens disent aussi le type et la date, et portent le signe « Visible par mes amis » quand ils sont ouverts. Ils se
  modifient toujours dans le volet.

### Lot 361 — Le mur et les notes au premier plan

- **Accueil** : le mur passe juste sous la une. Une jaquette porte le commentaire que son auteur a ouvert à ses amis ; il
  prend une grande tuile, quatre grandes au plus, et une bulle dit qu'il y en a un sur une petite. Un commentaire privé
  n'y est jamais, même sur son propre mur : il passerait pour ouvert.
- **Fiche** : les boutons et « Notes et commentaires » passent avant le résumé, qui les repoussait hors de l'écran.
  « Noter » ouvre le formulaire sur la page, au lieu de trois clics dans le volet.
- La note se choisit de 0 à 10 d'un clic, sans curseur ni case ; la rechoisir l'enlève. « Lu » ou « Terminé » est proposé
  d'abord : l'ordre du serveur varie, et « Abandonné » pouvait se trouver présélectionné.

### Lot 362 — Retrouver une extension sans réseau

Sans réseau, la recherche ne lisait que le titre : « Marins » répondait « Pas dans ta collection » alors que l'extension
de Catan est possédée. Elle lit aussi le nom des extensions et des exemplaires, possédés ou à trouver, et la réponse les
nomme (« Tu as : Catan, Marins », « Tu as : PS5 »).

### Lot 363 — Les prix neufs dans la liste des éditions

« Renseigner les prix neufs » menait à une liste sans aucun prix. Chaque édition dit le sien, ou « Prix neuf inconnu », et
celles qui restent à remplir passent en tête. Une lecture ratée des prix relevés se dit comme une panne, plus comme
« Aucun prix relevé ».

### Lot 364 — Couper une source par catégorie

- La fiche d'une catégorie (Administration → Catégories) montre ses sources : AniList, Jikan, MyAnimeList, BnF, Google
  Books et Open Library pour les mangas, IGDB, BoardGameGeek. Chacune se coupe et se remet ; la liste des catégories barre
  celles qui sont coupées. Une source sans sa clé n'est pas proposée.
- Une source coupée n'est plus interrogée : recherche, code-barres, tomes, titres français, découvertes, calendrier,
  tâches de nuit, import BGG. Les jaquettes déjà trouvées s'affichent toujours, depuis leur adresse d'origine.
- Ce qu'elle avait trouvé reste : les tomes et les dates de sortie en base sont complétés par les autres sources, jamais
  remplacés. Toutes les sources des tomes coupées : la liste en base n'expire plus.
- Toutes les sources d'une catégorie coupées : l'ajout devient libre, comme pour une catégorie personnelle.
- Le réglage vit dans le JSON `schema` de la catégorie (`disabledSources`, absent tant que tout est allumé), sans
  migration. Il n'est pas dans l'export. **Avant de revenir à une version d'avant ce lot, rallume tout** : elle ne sait
  pas lire une catégorie qui a une source coupée.

### Lot 365 — Fusionner deux œuvres en double

- Administration → Œuvres en double : les paires qui ont un titre en commun (dans n'importe quelle langue) ou le même
  numéro chez une source, et une autre paire au choix. On touche la fiche à garder (par défaut celle qui porte le plus),
  puis on confirme. Une paire à la fois, jamais tout seul, sans retour en arrière.
- La fiche gardée reçoit les tomes, exemplaires, notes, envies, éditions, prix relevés, rangs, favoris, suivis, tags et
  liens de l'autre, pour tous les comptes, en une transaction. Deux tomes n'en font plus qu'un quand la source leur donne
  le même numéro, ou à défaut quand ils ont le même nom : deux extensions « Promo » restent deux.
- Ce que la fiche gardée dit déjà l'emporte, sauf si l'autre l'a saisi à la main. Un compte qui possède l'œuvre après la
  fusion perd l'envie de cette même chose ; vouloir la série et posséder un tome reste permis.
- Corrigé au passage : la recherche de jaquettes de chaque heure écrivait une copie lue au début, et pouvait ressusciter
  une fiche supprimée ou effacer des tomes ajoutés entre-temps. Elle relit la série avant d'écrire.
- `WorkMergeHttpContractTest` lit les clés étrangères du vrai schéma : une nouvelle table qui pointe vers une œuvre, un
  tome ou une édition fait échouer le test tant que la fusion ne la déplace pas. Nouveau point d'extension
  `WorkMergeHook` (les éditions des mangas).
- L'ancienne adresse de la fiche absorbée ne mène plus nulle part.

### Lot 366 — Ajouter à la main ce qu'aucune source ne connaît

- Catalogue : sous les résultats, « Ajouter « … » » dans la catégorie choisie, ou une puce par catégorie sous « Tout ».
  Jusqu'ici, un titre inconnu des sources était une impasse. L'aperçu demande alors la date de sortie et l'adresse de
  l'image (facultatives), et le tome pour un manga ; aucune source n'est interrogée, car elle répondrait par un homonyme.
- La nouvelle fiche porte « À vérifier ». Chaque minute, une tâche demande à Gemini s'il connaît ce titre et si la date
  est juste : s'il en est sûr, la marque part. S'il doute, sa raison s'affiche dans Administration → Œuvres à vérifier,
  où l'administrateur valide. S'il se tait (quota, pas de clé), la marque reste ; pause d'une heure, puis nouvel essai.
- L'ajout n'attend jamais l'IA. La fiche et sa marque s'écrivent dans la même transaction. Une œuvre déjà au catalogue
  n'est jamais remise à vérifier.
- Fusion (lot 365) : ce qui a été saisi sur une fiche encore à vérifier ne remplace plus la valeur de la fiche gardée.
- Table `work_review` (V59) : une ligne = à vérifier. L'export ne la contient pas.
- Non vérifié : une vraie réponse de Gemini (quota du jour épuisé pendant les essais).

### Lot 367 — Corriger une œuvre depuis l'administration

- « Œuvres à vérifier » devient « Corriger les œuvres » : chaque ligne à vérifier se valide ou se corrige sur place
  (titre, date, image ; enregistrer vaut validation), et une recherche ouvre le même formulaire pour n'importe quelle
  autre œuvre. Le reste (auteur, éditeur, tomes) se corrige toujours sur la fiche, en mode Éditer.
- Seul ce qui change est écrit, et marqué « saisi à la main » : une source n'y revient pas. Une date connue au mois près
  ne s'affiche pas dans le champ « jour », mais n'est pas perdue.
- La recherche par jaquettes est partagée avec « Œuvres en double » (`WorkPicker`).

### Lot 368 — Audit de design, première tranche : Accueil et Collection

- Audit sur captures bureau avec de vraies jaquettes. On garde la direction actuelle et on corrige les écarts.
- Accueil : la bande « Nouveau » disparaît, elle répétait mot pour mot le début de « Ta collection ». « À prendre » et
  « Des idées » se partagent la largeur ; quand aucune idée ne vient, une ligne dit pourquoi au lieu d'un tiers de page vide.
- Accueil : les titres et les raisons de « À prendre » tiennent sur deux lignes, le numéro du tome n'est plus coupé.
- Collection : le bouton des catégories (administrateur), tombé seul à la ligne, rejoint les chiffres dans l'affiche.
- Gardé : « Ensuite » montre aussi l'œuvre affichée, car la liste sert de sélecteur.
- Suite de l'audit : fiche, À acheter, profil.

### Lot 369 — Audit de design, deuxième tranche : fiche, Mes manques, profil

- Jaquettes : quand celle d'un tome ne se charge pas (la BnF refuse par moments), celle de l'œuvre prend sa place :
  Accueil, Mes manques, calendrier des sorties, panneau du tome. Avant, l'œuvre ne servait que si l'adresse manquait, et
  l'écran montrait une lettre ou un cadre vide (`Jaquette`, propriété `secours`).
- Fiche d'un jeu : un studio qui s'édite lui-même se dit une fois (« Éditeur et studio ») ; le champ « Console » ne
  traverse plus la page.
- Fiche : quand l'IA se tait, la ligne dit qu'il s'agit du résumé.
- Gardé : sur la fiche, un tome possédé sans jaquette reste un cadre numéroté. Répéter la même image sur cinq tomes
  ferait croire que ce sont les leurs.
- Profil : rien à corriger.

### Lot 370 — Une source en panne ne ralentit plus la recherche

- Mesure (16 décembre, copie des données) : jeu vidéo et jeu de société 0,2 à 0,4 s ; manga 6 s, dont 5 à attendre Jikan,
  en panne. Les sources étaient interrogées l'une après l'autre.
- Elles le sont maintenant en même temps (`MetadataSearchService`). Une source lente est attendue 2 s au plus, puis plus
  du tout tant qu'elle reste lente ; elle est toujours interrogée, donc elle revient seule. Si les autres n'ont rien
  trouvé, on l'attend. Seule la réponse complète entre en cache.
- Après : 2 s pour la première recherche, puis 0,5 s, avec autant de résultats.
- Choisi : pas de copie des catalogues en base. Elle n'aide pas pour un titre jamais cherché, et les tomes y sont déjà.

### Lot 371 — L'Accueil en trois parties

- Constat du propriétaire : les idées, son mur et celui de ses amis se mélangeaient, on n'y comprenait rien.
- Nouvel ordre : ce qui est à soi (l'affiche, « À prendre », « Ta collection »), puis « Chez tes amis », puis « Des idées ».
- « Chez toi » et « Ta collection » montraient les mêmes jaquettes : une seule partie reste, « Ta collection », avec les
  ajouts, les notes et les œuvres finies. Sans activité, ou si elle ne répond pas, elle montre les dernières jaquettes.
- Un visage n'apparaît plus que chez les amis, où il dit qui.
- Deux rangées par mur au lieu de quatre, deux grandes jaquettes au plus, placées en tête.
- Serveur : 16 tuiles pour soi et 16 pour ses amis. Avant, 24 pour tous : des amis très actifs pouvaient vider sa partie.

### Lot 372 — Au survol d'une jaquette : qui, quoi, quand

- Le visage seul ne suffisait pas. Le survol (ou le clavier) montre le pseudo, l'action et la date : « Ajouté à la
  collection le 6 décembre ». L'année s'ajoute quand ce n'est pas celle en cours.
- Sur « Ta collection », pas de pseudo : tout est à soi. L'infobulle du navigateur ne dit plus que le titre de l'œuvre.
- Un téléphone n'a pas de survol : il garde le visage et les pastilles.

### Lot 373 — Accueil : la colonne des amis et des parties qui se plient

- Choix du propriétaire sur trois dessins : le A. L'Accueil faisait vide, et les idées étaient trop cachées.
- Les idées passent sous l'affiche, puis « À prendre » et « Ta collection ». Les rangées remplissent la largeur ; sur
  téléphone, elles défilent. La file des suivants devient des vignettes sous le titre.
- « Chez tes amis » a sa colonne à droite : pseudo, action, date, note et commentaire se lisent sans survol. « Tout voir »
  ouvre `/friends`, avec les 200 dernières nouvelles.
- Chaque partie se plie par son titre. La colonne pliée devient une bande avec les visages. Retenu par appareil.
- « Juste moi » quitte l'Accueil ; le réglage reste dans Réglages, « Ajouts et notes ».
- Le mur en mosaïque (`mur.ts`) est supprimé. `/api/friends/activity` ne rend plus que les amis, `?all=true` rend tout.

### Lot 374 — Retrait du calcul « ta semaine »

- `GET /api/home/week` n'avait plus d'écran depuis que l'Accueil montre les amis, les idées et la collection. La route, son
  calcul, ses tests et ses types web sont supprimés.

### Lot 375 — Le bilan de l'année (N-09)

- `/year/2026` : l'année en grand, les objets arrivés, les nouveaux titres, la moyenne (absente sans note), les trois
  préférés, et le mur de toutes les jaquettes arrivées. Chaque rangée remplit la largeur. Les années voisines se suivent.
- « Enregistrer l'image » dessine le bilan dans le navigateur, aux couleurs du thème. Rien n'est publié.
- L'Accueil l'annonce du 1er décembre au 15 janvier ; le reste de l'année, le lien est dans les chiffres de la Collection.
- `GET /api/insights/yearly-recap` rend les œuvres arrivées et les préférées, une seule note par œuvre (la dernière de
  l'année). L'auteur le plus présent, que rien n'affichait, est retiré.
- Corrigé : l'onglet de `/friends` disait « Page introuvable ».


### Lot 376 — « Je l'ai acheté » sur une annonce analysée (A-11, A-25.4)

- Un bouton sous le résultat, aussi depuis l'historique. Les tomes du lot qu'on n'a pas entrent dans la collection,
  datés du jour ; l'état vient de l'annonce. Leurs envies se ferment.
- Le coût total de l'annonce, frais compris, est partagé au centime près entre ces tomes. Il ne se tape pas : un prix
  négocié n'est pas connu.
- Les doublons sont recomptés au moment de l'achat et laissés de côté. Tout possédé : 409, rien n'est ajouté.
- Une édition inconnue n'est pas devinée, sauf si la série n'en a qu'une. Une série nouvelle reçoit sa jaquette si une
  source porte exactement son titre.
- « Annuler » reprend tout, envies comprises. C'est le même code pour tous les « je l'ai » de l'app.
- `POST /api/purchase-analysis/history/{id}/buy`.
- Reste d'A-11 et A-25 : une seule adresse pour l'analyse, les doublons « à revendre ».


### Lot 377 — Des erreurs qui se rattrapent (A-17)

- Une erreur d'affichage ne vide plus la page. Dans l'Accueil, seule la partie en défaut cède la place à une ligne et à
  « Recharger ». Ailleurs, le menu reste, avec « Recharger » et « Revenir à l'accueil ». Changer d'écran suffit à en sortir.
- Le même écran sert quand le fichier d'une page a disparu après une mise à jour.
- Le serveur n'envoie plus le message d'une exception interne : seulement ceux écrits pour être lus. L'app affiche alors
  sa propre phrase. Trois messages de panne passent au « tu ».
- La CI prend les images de test sur un miroir de Docker Hub, qui refusait les téléchargements.
- Reste d'A-17 : un seul format d'erreur (le client lit déjà les deux), la validation déclarative des saisies.


### Lot 378 — Changer et retrouver son mot de passe (A-02)

- Réglages, « Mot de passe » : l'actuel, puis le nouveau. Les autres appareils du compte sont déconnectés à leur prochaine
  requête (leur session porte l'ancien hachage) ; celui-ci reste ouvert. Aucune table, aucune migration.
- Comptes, « Mot de passe oublié » : l'administrateur obtient un lien à transmettre lui-même. Il sert une fois, pendant une
  heure ; en créer un autre annule le précédent. Il connecte celui qui l'ouvre.
- Le jeton est dans la partie de l'adresse après `#`, que le navigateur n'envoie pas : il n'entre dans aucun journal.
- Choisi : les liens vivent en mémoire, un redémarrage du serveur les annule. On en refait un.
- Les essais faux sont comptés comme à la connexion. Pas de lien pour soi-même : les Réglages servent à ça.
- `PUT /api/auth/password`, `POST /api/auth/reset-password`, `POST /api/admin/comptes/{id}/reset-link`.
- Reste d'A-02 : changer d'adresse, supprimer son propre compte, des invitations nominatives.


### Lot 379 — Un seul mot par idée (A-05)

- `docs/LEXIQUE.md` fixe le vocabulaire. Un test refuse les mots bannis dans les textes affichés : il en trouvait 30.
- « Tier List » devient « classement », « type » devient « catégorie », « évaluer une annonce » devient « analyser ».
- « Suivre » ne sert plus qu'aux sorties d'une œuvre. Une édition se « compte » : c'est elle qui dit ce qui manque.
- Formulaire des catégories : « Nom », « Identifiant », et les expériences se lisent et s'écrivent en français (« Lu »
  est enregistré `READ`).
- Les refus du serveur perdent leur jargon et leurs identifiants : « Œuvre introuvable. »
- Adresses, clés et noms du code inchangés.
- Choisi : « Catalogue » reste, c'est le titre de l'écran de recherche.


### Lot 380 — Des idées même sans IA, et plus rien de muet (A-15)

- L'accueil garde des idées quand Gemini manque ou n'a plus de quota : chaque univers en propose, et la bande dit
  « sans IA ». Mesuré sur la copie des données : 8 idées en 6 s, chacune avec sa jaquette et l'œuvre d'où elle vient.
- C'est l'ancien « Découvrir », que plus rien n'appelait. Ses mangas viennent maintenant de la liste des œuvres d'un
  auteur chez AniList : l'ancienne recherche ne trouvait que les titres qui contenaient son nom.
- Retiré du serveur, sans écran : vendre, perdre, récupérer un exemplaire, vérifier une envie, les dernières sorties, le
  mois et le budget, et trois événements que personne n'écoutait.
- Choisi : la table `purchase_budget` reste. La supprimer effacerait des données, et ça ne gêne personne.
- Retiré du web : huit fonctions et deux types que seuls leurs tests gardaient en vie. Le filtre « État de la collection »
  n'est déjà plus que là où il agit, sur une catégorie.
- Reste sans écran, inscrit dans `USER_JOURNEYS.md` : lire une catégorie, lister ses œuvres, retirer un tome du catalogue.


### Lot 381 — Cocher ce qu'on a déjà (N-15)

- L'accueil d'un compte neuf montre ce que l'installation connaît, par catégorie. On coche, puis « Je les ai ».
- Une série demande ensuite ses tomes : « Jusqu'au tome … », « Les N », ou un par un. On peut dépasser le dernier tome
  connu. Une série cochée sans tome est nommée dans le message et n'est pas ajoutée.
- Le même outil est dans le Catalogue (« Cocher ce que j'ai »). Ce qu'on possède déjà n'y est pas.
- Mesuré avec un compte jetable sur la copie des données : 34 œuvres proposées, 13 objets ajoutés en 0,3 s.
- Serveur : `POST /api/works/own`, tout ou rien, jamais deux fois. Les tomes passent par l'ajout de la photo d'étagère.
- Choisi (question R10) : un membre voit tout le catalogue, sans jamais savoir qui a quoi. Un visiteur le voyait déjà.
- Le bandeau d'accueil vide est plus bas, pour que les jaquettes soient à l'écran dès l'arrivée.
- Pas de bouton « Annuler » après un ajout en nombre : chaque objet se retire depuis sa fiche.
- Pas fait : glisser d'un tome à l'autre ; les catégories en boutons au-dessus de la liste.


### Lot 382 — Offrir une envie à un ami (A-12)

- Sur la page d'un ami, « Envies » montre sous chaque jaquette « Je l'offre », ou le tome précis. Les autres amis voient
  qui offre quoi ; un second appui rend l'envie libre.
- La personne qui a fait la liste n'en voit rien, pas même un nombre : avec une seule envie, « 1 réservé » dirait tout.
- Choisi : entre amis acceptés seulement. Le lien secret de l'ancienne maquette a disparu le 2026-12-11, et écrire sans
  compte sur une page publique ouvrirait la porte à n'importe qui.
- La réservation part avec l'envie (reçue, achetée, retirée), avec l'amitié et avec le compte (`V60`).
- Vu sur la copie des données avec deux comptes jetables, clair et sombre, bureau et téléphone.
- Statuts remis à jour dans la feuille de route : A-23 (lot 338), D-03 (329), F-03 (330). N-04 : le compteur de l'onglet
  est refusé depuis le 2026-12-10 ; reste la notification.
- Pas fait : la liste de ce que j'offre à tout le monde ; prévenir celui qui offre quand l'envie disparaît.

### Lot 383 — Un rang donné se voit partout

- Un rang donné sur une fiche n'arrivait dans « Classement » qu'après 30 secondes : la vue gardait sa copie. Pareil pour
  le nombre d'œuvres d'une liste, une œuvre tout juste ajoutée, un titre ou une jaquette corrigés.
- L'import BoardGameGeek rafraîchit la collection ; supprimer une œuvre la retire de l'accueil et de « Mes manques ».
- Une seule fonction pour tous ces écrans : `invalidateRankings`.


### Lot 384 — « Annuler » dit quand il échoue

- Annuler le retrait d'une note, d'une relation ou d'une œuvre d'un classement pouvait échouer sans un mot : le message
  se fermait comme si tout était revenu. Il dit maintenant pourquoi, pour tous les gestes de l'app.


### Lot 385 — « Ajouter un tag » seulement à qui peut le faire

- Les tags décrivent le catalogue commun : seul un administrateur les pose. Le bouton de la fiche s'affichait pour tous et
  ouvrait un panneau vide. Les autres comptes lisent les tags de l'œuvre, et rien quand elle n'en a pas.


### Lot 386 — Le tome qui manque, à sa place sur l'accueil

- Avec un trou dans une série (les tomes 1 à 36 sans le 11), l'accueil dessinait la case du 11 après le 36. Elle est
  maintenant entre le 10 et le 12, avec le nombre de tomes cachés de chaque côté.


### Lot 387 — Deux détails d'affichage

- L'éditeur n'est plus répété quand l'édition porte son nom : « Kana », plus « Kana · Kana » (fiche, éditions).
- L'étoile des œuvres préférées de l'année est dorée, comme sur le mur des amis.


## Lot 388 : les deux dernières annulations muettes

« Je reprends » puis « Annuler » (À acheter) et « Oui, je la complète » (fiche) gardaient leur échec pour elles : le message l'affiche maintenant. Une œuvre remise dans un classement sans avoir retrouvé son rang apparaît tout de suite, au lieu d'attendre une relecture.


## Lot 389 : le prochain tome est le plus proche

Quand plusieurs tomes d'une série étaient annoncés, l'accueil montrait le plus lointain comme « le prochain ». Il montre maintenant le premier à sortir, ou un tome déjà sorti s'il en manque un.


## Lot 390 : une relation se voit des deux côtés

Ajouter, changer ou retirer une relation ne rafraîchissait que la fiche ouverte : l'autre œuvre gardait l'ancienne liste. Les deux fiches suivent.


## Lot 391 : plus de case grise à la place d'une jaquette

Une œuvre sans jaquette laissait un trou gris sur le mur des amis, dans la collection en liste, dans la recherche (Ctrl K) et dans le catalogue à cocher. Ces écrans prennent le dégradé tiré du titre, comme la collection en mode compact.


## Lot 392 : la restauration renvoie au bon endroit

La page « Restaurer une collection » disait de prendre le fichier dans « Profil ▸ Mes données » : il se télécharge depuis les Réglages. Le texte, son message d'erreur et deux documents suivent.


## Lot 393 : le scan ne se trompe plus d'œuvre

Scanner « One Piece » pouvait tomber sur « One Piece Party » et répondre pour l'autre. Seul le même titre compte maintenant, au signe près (« Citrus + » n'est pas « Citrus ») mais sans les accents ni la ponctuation (« Hunter × Hunter » est retrouvé). Quand le catalogue n'a que des titres proches, ou ne répond pas, le scan ne dit plus « Pas chez toi » : en magasin, cela pouvait faire racheter un tome.


## Lot 394 : la collection suit un nouveau titre, une jaquette, un tag

Après un changement sur la fiche, « Ma collection » gardait l'ancien titre, l'ancienne jaquette ou l'ancien filtre par tag pendant trente secondes. Elle se relit tout de suite.


## Lot 395 : après minuit, c'est bien aujourd'hui

Une expérience notée sur la fiche juste après minuit était datée de la veille (heure universelle), et partait dans le bilan de l'année d'avant le 1er janvier. Elle prend la date de l'appareil, comme sur l'accueil ; « ajouts ce mois » aussi.


## Lot 396 : une lecture ratée ne passe plus pour « rien »

« Mes manques » annonçait « Rien » pendant le chargement et après un échec. La fiche affichait « Aucune expérience » ou « Aucune relation » quand leur lecture échouait, et « Ajouter des œuvres » (classement) restait vide sans un mot. Les trois le disent.


## Lot 397 : un tome voulu reste le prochain

Mettre le seul tome manquant d'une série dans ses envies le faisait disparaître de l'accueil : plus de trou dans la bande, plus de « prochain ». Il y reste. L'envie d'une série en pause, ou de l'œuvre entière, n'y entre pas.


## Lot 398 : les six dernières cases grises

Sans jaquette, une relation, un rang, une catégorie du profil, une série en pause, une sortie choisie et un tome scanné prennent le dégradé de leur titre. Le calendrier des sorties garde le gris : un tome manquant y serait plus voyant qu'un tome possédé.


## Lot 399 : le scan montre les titres proches

Quand aucune œuvre n'a exactement le titre scanné, le menu propose la fiche des plus proches (trois au plus, jaquette et titre), pour vérifier à l'œil en magasin. Il ne dit toujours pas où en est le tome : ce n'est peut-être pas la même œuvre.


## Lot 400 : chaque catégorie a sa vraie icône

L'administration tirait une icône d'après le code de la catégorie : Jeu vidéo y portait un marque-page. Elle montre l'icône et la couleur choisies, celles du reste de l'app.


## Lot 401 : un classement personnel allume Collection

Ouvrir un classement éteignait toute la navigation. L'onglet Collection reste allumé.


## Lot 402 : une boîte carrée reste carrée dans un classement

Les classements coupaient chaque jaquette au format d'un livre (« INGSPA » pour Wingspan). Toutes gardent la même hauteur, chacune à sa forme.


## Lot 403 : pas de bloc vide sous chaque édition

« Prix relevés (0) » et « Aucun prix relevé » se répétaient sous chaque édition. Le bloc n'apparaît que s'il y a un prix, ou une lecture ratée.


## Lot 404 : le menu d'un classement reste à l'écran

Sur téléphone, le bouton « … » passait seul à gauche et son menu s'ouvrait hors de l'écran. Il reste au bord droit ; le nombre à classer, déjà dit sous le titre, quitte le bouton.


## Lot 405 : le nom d'une extension se lit sur sa jaquette

Le nom d'une extension ou d'un jeu, écrit sur sa jaquette, se perdait dans le dessin. Un fondu passe dessous ; les numéros de tome n'en ont pas.


## Lot 406 : les longs titres sur deux lignes

Dans Ma collection, « The Legend of Zel… » ne disait pas lequel. Un titre prend deux lignes avant d'être coupé.


## Lot 407 : la clé et l'engrenage restent allumés

Catégories et Éditions de référence viennent de l'Administration, la restauration vient de Réglages : leur bouton du haut le montre.


## Lot 408 : « Caméra arrêtée » se lit

En thème clair, le texte était presque noir sur noir.


## Lot 409 : un tome possédé n'est plus une case grise

Quand la jaquette d'un tome ne charge pas (la BnF en refuse), la fiche montrait une case grise au numéro presque invisible : le possédé semblait plus vide que le manquant. Il prend la jaquette de l'œuvre, et sans elle un gris franc.


## Lot 410 : « Aujourd'hui » en entier sur la frise

Sans tome déjà sorti à sa gauche, le mot était coupé (« UI »). Il a sa place.


## Lot 411 : la sortie choisie a un cadre net

Le cadre collait à la jaquette, épais, et la barre défilante le rognait en haut. Il est fin et détaché ; « Aujourd'hui » s'écarte aussi du fondu sur téléphone.


## Lot 412 : une palette de recherche claire en thème clair

Le verre posé sur le voile sombre devenait gris : petits textes à 3,6:1, sous le seuil de 4,5. Fond plein, comme les autres fenêtres.


## Lot 413 : « Ajouter des œuvres » garde la forme des boîtes

7 Wonders et Catan y étaient coupés au format d'un livre.


## Lot 414 : le titre en entier dans la barre des rangs

« The Legend of Zelda: Breath of… » était coupé alors que la barre avait la place.


## Lot 415 : le profil ne sort plus de l'écran

De 1024 à 1140 px de large (tablette couchée, demi-écran), la barre du haut dépassait de 115 px sur toutes les pages : le profil et la sortie étaient hors de l'écran. Le champ de recherche cède sa place en premier. Un parcours e2e le vérifie.


## Lot 416 : le catalogue tient dans une fenêtre réduite

Entre 768 et 1280 px, les tags débordaient et les filtres s'empilaient à côté du champ. Le champ prend la largeur, les filtres passent dessous.


## Lot 417 : « Historique » est un bouton

Petit lien souligné, il écrasait le titre « Analyser une annonce » sur trois lignes au téléphone.


## Lot 418 : le numéro d'un tome possédé se lit

Blanc sur la jaquette, il se perdait dans les images claires : un voile court passe dessous.


## Lot 419 : « Sans verdict » sur une ligne

La pastille de l'historique cassait sur deux lignes au téléphone ; elle dit « ancienne analyse ».


## Lot 420 : les filtres de Collection ne se touchent plus

À 360 px, « À compléter » passait sous « Tout » et le bouton des réglages tombait seul sur une ligne. Chaque filtre part de sa propre largeur.


## Lot 421 : la Liste montre les titres entiers

« Frieren: Beyond Journe… » et les deux Zelda se confondaient : le titre prend deux lignes, et « Chez toi » ne colle plus à « État ».


## Lot 422 : le champ de la palette tient au téléphone

« Un titre, un code-l » était coupé par le bouton Scanner ; il dit « Titre ou code-barres ».


## Lot 423 : plus de « : » en début de ligne dans la valeur

Espace insécable devant le deux-points de la phrase de couverture.


## Lot 424 : le compteur des filtres se pose sur son bouton

Avec un filtre actif, le bouton s'élargissait et tombait seul sur la ligne d'après, au téléphone.


## Lot 425 : une barre nette pour le visiteur

Une capsule de navigation vide restait à côté du logo, l'œil du bandeau tombait seul sur sa ligne au téléphone, et le champ proposait d'« ajouter » à qui ne le peut pas.


## Lot 426 : refaire une analyse, partager une annonce (A-11, N-12)

Une analyse enregistrée rouvre le formulaire rempli ; l'ancienne reste. L'app installée a trois raccourcis (Scanner, À acheter, Analyser une annonce) et reçoit une annonce partagée depuis Android : le lien est relu, rien n'est lancé tout seul. Pas essayé sur un vrai téléphone.


## Lot 427 : photos démesurées et faux codes refusés (A-16)

Au-delà de 50 mégapixels, une photo est écartée d'après son en-tête, sans être ouverte. Un code lu par l'IA doit avoir une clé de contrôle juste. L'estimation de prix périmait déjà (60 jours) et le modèle de secours servait déjà partout.


## Lot 428 : la santé de l'installation (F-05)

Administration, « Cette instance » : dernière passe des sorties, version, comptes, place des jaquettes, une ligne par source. Une source sans clé est « Inactive », pas en alerte. « Réglée » veut dire sans problème connu : aucune source n'est appelée.


## Lot 429 : une sauvegarde avant chaque migration (F-02)

L'API demande un dump au service `backup` par un verrou PostgreSQL, et ne démarre pas sans lui. Restauration essayée sur une pile jetable (V50 à V60, 1 000 œuvres) : mêmes comptes, mêmes sommes de contrôle. L'essai a montré que `restore.sh` échouait après une migration : il restaure maintenant dans une base neuve, puis échange les noms. Le NAS n'est protégé qu'une fois le compose et `scripts/` recopiés.


## Lot 430 : l'IA partagée est comptée par compte (F-07)

Cent questions par compte et par jour (`GEMINI_DAILY_CALLS_PER_ACCOUNT`), réponses en cache gratuites. Au-delà : « Limite du jour atteinte, reviens demain », et l'accueil garde ses idées sans IA. Le compte est en mémoire : un redémarrage le remet à zéro.


## Lot 431 : un export complet, un import sûr (A-13)

L'export ajoute statuts de collection, éléments écartés, préférences, photo et date d'entrée ; du catalogue, seulement les œuvres touchées. Un compte ordinaire ne crée plus ni catégorie ni édition par un fichier. Un test fait l'aller-retour. Restent hors de l'export : les analyses d'annonces et les codes appris.


## Lot 432 : un tome unique est un objet unique (A-20)

Une série terminée d'un seul tome n'affiche plus de fraction. « Je complète cette série ? » ne se pose plus sur un jeu, sauf pour défaire un statut déjà choisi.


## Lot 433 : l'installation apprend les codes-barres (N-08)

Un code inconnu demande « C'est quelle œuvre ? » ; la réponse sert à tous les comptes et se corrige (« Ce n'est pas cette œuvre »). Un ISBN déjà connu d'une source ne se change qu'en administrateur. Le jeu doit déjà être au catalogue. Migration V61.


## Lot 434 : la palette répond (N-13)

« valeur » et « manques » donnent un chiffre, après les titres trouvés. Une section illisible le dit, les autres répondent.


## Lot 435 : changer d'adresse, partir, inviter (A-02)

Dans les Réglages : l'adresse et la suppression du compte, mot de passe exigé et essais comptés ; le seul administrateur ne peut pas partir. Dans Comptes : un lien d'invitation à usage unique, valable sept jours, dont seule l'empreinte est gardée ; il meurt si son auteur n'est plus administrateur. Migration V62. Connu : deux écritures du même compte à quelques millisecondes peuvent s'écraser, comme pour le mot de passe avant ce lot.


## Lot 436 : Spring Boot 3.5.16, et les parcours dans la CI (F-04)

Dernière version libre de la ligne 3, avec des correctifs de sécurité forcés (Tomcat, Jackson, PostgreSQL). Cette ligne n'est plus maintenue gratuitement depuis juin 2026 : le passage à Boot 4 reste à faire, et l'audit des dépendances du serveur attend ce passage, car il serait rouge d'ici là. Les parcours tournent à chaque envoi, sans bloquer les images.


## Lot 437 : la caméra attend la réponse

Pendant qu'un menu est ouvert, la caméra ne lit plus le livre suivant : la boucle gardait la première version de la page et ignorait cette règle. Un seul code par image, et la caméra s'éteint aussi quand on quitte avant qu'elle soit prête, ou quand l'image ne démarre pas.


## Lot 438 : un refus de connexion ne dure pas

Un ancien refus cachait le suivant et restait affiché en changeant de formulaire. Il part maintenant à l'envoi et au changement de formulaire, qui attend la réponse en cours.


## Lot 439 : un code-barres tapé dans la palette (N-13)

La palette annonce « Titre ou code-barres », mais un code menait à la recherche de titres, qui proposait de créer une œuvre du nom du code. Il mène maintenant au scan (`/scan?code=…`), qui le cherche une fois puis l'ôte de l'adresse. Il attend la recherche ou l'ajout en cours, et un ancien ISBN à dix chiffres est lu comme son code à treize. « Mangas seulement » et « (ISBN) » partent : tout code s'apprend depuis le lot 433.


## Lot 440 : trois retouches d'affichage

Le numéro reste sur la ligne du mot « tome ». Les rayons du catalogue se détachent les uns des autres. « Évolution de ma collection » s'ouvre sur les derniers mois et compte des objets, pas des tomes.


## Lot 441 : l'édition d'un lot se tape en entier

Dans l'analyse d'une annonce, le champ de l'édition se refermait après une lettre. Il se ferme maintenant au choix d'une édition ou à la touche Entrée. Une recherche en panne ne dit plus « Aucune édition connue », et changer de série efface l'édition de la précédente.


## Lot 442 : relire un fichier corrigé

Dans « Restaurer une collection », un fichier refusé puis corrigé sous le même nom ne se relisait pas : le navigateur ne signale pas un choix identique. Le compte rendu s'écrit au singulier ou au pluriel, sans « (s) ».


## Lot 443 : le son du blindtest reste coupé

Couper le son juste après avoir bougé le volume le rallumait : l'enregistrement en attente gardait l'ancien interrupteur. Il est maintenant remplacé, et quitter la page enregistre le dernier volume.


## Lot 444 : ne rien affirmer sans l'avoir lu

La suppression d'un tag disait « Aucune œuvre ne le porte » quand les œuvres n'avaient pas pu être lues ; « Ma collection » disait « Aucun objet », et une fiche « Relations : aucune ». Les trois avouent maintenant qu'elles ne savent pas. Un refus de suppression reste avec son tag, et un renommage annulé est oublié.


## Lot 445 : « coeur » trouve « Cœur »

La recherche lit « œ » comme « oe » et « æ » comme « ae », dans l'app comme sur le serveur. Côté app, elle lit aussi les autres écritures : un texte japonais ne trouvait rien dans la palette et laissait tout passer dans le filtre de « Ma collection ». Deux séries lues en japonais sur une photo ne partagent plus leurs corrections.


## Lot 446 : un code-barres tapé dans le Catalogue

Même défaut que la palette (lot 439), même remède : le code mène au scan, sans interroger les sources par titre ni proposer une œuvre du nom du code.

## Lot 447 : une extension n'est pas un tome

Dans « Mes manques », écarter une extension de jeu se disait « Pas ce tome ». C'est maintenant « Pas celui-ci » ; les mangas gardent « Pas ce tome ».


## Lot 448 : un jeu reste possédé quand une extension est au catalogue

Un jeu acheté seul disparaissait de « Ma collection » dès qu'une de ses extensions avait une fiche. L'œuvre elle-même compte maintenant, et les extensions ne sont plus décrites en « tomes » sur les étagères ni dans « À compléter ».


## Lot 450 : l'accueil suit

Une œuvre commencée et finie le même jour ne reste plus « En cours ». Tant que les expériences ne sont pas lues, l'accueil ne dit ni « Pas encore lu » ni « Jamais joué ».


## Lot 451 : les filtres survivent au retour

Le tag et « Incomplètes / Complètes » vivent dans l'adresse (`?tag=…&etat=…`), à côté de `q`. Ouvrir une œuvre puis revenir les garde.


## Lot 452 : un catalogue en panne n'est pas vide

Quand les œuvres ou les exemplaires ne se lisent pas, le Catalogue disait « Aucune œuvre », ou montrait comme manquant ce qu'on possède. Il le dit maintenant, avec « Réessayer ».


## Lot 453 : un scan rejoint son œuvre

Le menu du scan reconnaissait « Hunter × Hunter » pour « Hunter x Hunter », mais l'ajout envoyait le second titre et créait une deuxième fiche. Il envoie celui de l'œuvre montrée.


## Lot 454 : ajouter des tomes sans doublon

Après une panne au milieu d'un ajout, « Ajouter » renvoyait tout et doublait les tomes déjà enregistrés. Chaque tome quitte la liste une fois écrit. Les numéros 0 et 1,5 sont refusés.


## Lot 455 : une annonce remplace l'autre

Dans l'analyse d'une annonce, un second lien gardait le titre, le prix et les photos du premier ; ce qui vient d'une annonce part maintenant avec elle, jamais ce qu'on a tapé. Écrire le titre n'efface plus ce que les photos ont trouvé, et « Nouvelle analyse » remet aussi la plateforme et l'état.


## Lot 460 : le singulier

« 1 tome », « 1 joueur ».


## Lot 449 : annuler rend les envies

« J'ai le tome 7 » retire l'envie du tome 7, mais « Annuler » ne la rendait pas. `quick-add` dit maintenant quel exemplaire il a créé et s'il a fermé une envie, comme « Je l'ai » dans « Mes manques » : la fiche partage la même annulation. À l'inverse, annuler « Vouloir ces tomes » ne supprime plus les envies d'avant. Sans liste d'envies lisible, pas d'« Annuler ».


## Lot 456 : une restauration ne fige plus les totaux

L'export oubliait d'où vient le total d'une édition : restauré, il passait pour saisi à la main et ne se mettait plus à jour. Un élément écarté sans numéro reste écarté après une restauration.


## Lot 457 : un total saisi l'emporte sur la recherche en cours

La recherche des totaux relit l'édition juste avant d'écrire.


## Lot 458 : une promesse de cadeau survit à la fusion

Fusionner deux fiches voulues par la même personne gardait une seule envie et pouvait perdre la réservation d'un ami. Elle suit maintenant l'envie gardée.


## Lot 459 : une information vide se refuse

Envoyer une valeur nulle dans une correction donnait une erreur 500 ; c'est un refus clair (400).


## Lot 461 : l'envie va à la bonne édition

Sur une série à plusieurs éditions, la grille du haut compte une édition et l'étagère du bas peut en montrer une autre : le cœur de la grille visait celle du bas. Chaque geste vise maintenant l'édition qu'il montre.


## Lot 462 : « Je l'ai » sur une extension

Depuis « Mes manques », une extension connue de BoardGameGeek seul ajoutait un second jeu de base et restait manquante. Elle passe maintenant par le même chemin que la fiche.


## Lot 463 : une sortie, une ligne

Un jeu dont la fiche porte la date de sa source comptait deux fois dans le calendrier. À date égale, une seule ligne reste. Une date tapée différente s'affiche toujours à côté de celle de la source.


## Lot 464 : des amis dont la page existe

La page publique ne liste plus un ami dont la page est vide : son lien répondait « Ce profil n'existe pas ».


## Lot 465 : un lien de mot de passe suit son auteur

Comme une invitation, un lien de nouveau mot de passe meurt si l'administrateur qui l'a créé ne l'est plus. Un mot de passe de plus de 72 octets se refuse en français, et sans user le lien.


## Lot 466 : une étagère avec une série sans date

Une fiche de source sans année faisait échouer tout l'import d'une photo d'étagère. Ce que la source ne sait pas est ignoré.


## Lot 467 : réimporter BoardGameGeek

Un second import ajoutait un exemplaire de chaque jeu déjà possédé. Il ne complète plus que ce qui manque, et « déjà présent » veut dire « déjà dans ta collection ».


## Lot 468 : aujourd'hui, à Paris

Le serveur comptait ses jours en temps universel : un tome ajouté à 0 h 30 était daté de la veille. L'image fixe `TZ=Europe/Paris`, qui se change comme toute variable d'environnement.


## Lot 469 : entre amis

Un ami dont la page se ferme peut encore être retiré, depuis cette page ; un inconnu n'y voit toujours rien. « Je l'offre » refusé dit pourquoi, même si l'envie a disparu entre-temps.


## Lot 470 : le profil suit

Une envie, un suivi ou une lecture notée se voient tout de suite sur le profil.


## Lot 471 : annuler rend l'état d'avant

Annuler une précommande suit de nouveau l'œuvre qui l'était. Remettre des envies ne s'arrête plus à la première refusée. « Dates à préciser » donne à chaque sortie son mois.


## Lot 472 : un appareil partagé

Si un autre compte se connecte dans un autre onglet, celui qui reste ouvert oublie ce qu'il gardait du premier. Une déconnexion que le serveur n'a pas confirmée le dit, avec « Réessayer ».


## Lot 473 : un favori retrouve sa place

Retirer un favori puis « Annuler » le remettait en dernier. Il revient devant celui qui le suivait.


## Lot 474 : un tome catalogué deux fois

Le même numéro peut exister avec et sans nom d'édition. La page prenait l'un ou l'autre au hasard, donc un tome possédé pouvait s'afficher manquant. Celui qu'on possède compte d'abord, puis celui qu'on veut.


## Lot 475 : deux exemplaires valent deux

Deux exemplaires du même tome comptaient pour un seul dans la valeur, et pour deux dans « prix connu pour X sur Y ».


## Lot 476 : l'édition d'une autre œuvre

Supprimer un tome d'une œuvre homonyme (ou d'une œuvre renommée depuis) essayait d'effacer l'édition de l'autre, et la suppression échouait.


## Lot 477 : un tome ajouté n'est plus effacé

Une œuvre enregistrée depuis une copie plus ancienne (la jaquette du tome 5, en arrière-plan) effaçait un tome ajouté entre-temps. L'enregistrement ne supprime plus que ce que cette copie a elle-même retiré (`Entity.removedVariantIds`).


## Lot 478 : le mode édition garde ce qu'on tape

Changer la jaquette ou le total pendant une saisie effaçait la saisie. Vider l'éditeur ou le nombre de tomes d'une édition était ignoré sans un mot : le champ se vide vraiment.


## Lot 479 : la jaquette de la bonne série

« J'ai le tome » cherche la jaquette avec l'auteur de l'œuvre, comme le reste de la page : plus de jaquette d'un homonyme.


## Lot 480 : corriger le bon total

Avec la série entière dans les envies, « Corriger » proposait 43 pour une édition de 42 tomes, et l'enregistrer l'augmentait à chaque fois.


## Lot 481 : le classement rapide ne saute personne

Déposer une autre jaquette sur un rang pendant « Classer rapidement » faisait passer l'œuvre demandée sans la classer.


## Lot 482 : un vieil ISBN dans le catalogue

Un ISBN à 10 chiffres saisi dans le catalogue est lu comme un EAN-13, comme sur la page Scan. `isbn.ts` passe dans `common/lib`.


## Lot 483 : le scan lit l'édition scannée

« Pas chez toi » pouvait s'afficher pour un tome possédé dans une autre édition que celle comptée par la page, et l'inverse. Quand l'œuvre a l'édition scannée, c'est elle qui répond.


## Lot 484 : la palette lit ce qui est tapé

« frieren 1 » puis « 4 » et Entrée très vite ajoutait le tome 1.


## Lot 485 : pas d'édition choisie sans avoir cherché

À l'import photo, aller droit au récapitulatif écrivait « Édition standard » pour des séries dont les éditions n'avaient jamais été cherchées. Il faut maintenant la choisir.


## Lot 486 : « À compléter » suit tes choix

Une série dont le seul tome manquant est écarté, ou une série en pause, n'apparaît plus sous « À compléter » dans les rayons.


## Lot 487 : le rayon d'une catégorie n'est plus vide

« À compléter » choisi pour les mangas vidait la page des jeux, sans bouton pour en sortir.


## Lot 488 : deux exemplaires, la date la plus récente

« Récents » prenait la date du dernier exemplaire reçu du serveur, pas la plus récente.


## Lot 489 : deux extensions du même nom à la restauration

Une sauvegarde qui contient deux extensions du même nom (les promos de jeux) remettait les deux exemplaires sur la première. L'identifiant de la source les distingue, comme à l'ajout.


## Lot 490 : la vraie raison d'un refus

Supprimer une catégorie fournie avec l'app répondait « encore utilisée par des œuvres ». Le message du serveur s'affiche.


## Lot 491 : ce qui n'a pas été ajouté reste choisi

« Je les ai » sur plusieurs tomes s'arrête au premier refus, et vidait quand même toute la sélection.


## Lot 492 : une envie ne s'écarte pas

« Pas ce tome » proposait aussi les envies de la ligne, puis disait « 1 écarté » sans rien changer. Une envie se retire par son propre geste.


## Lot 493 : les sorties suivent une série mise en pause

Le calendrier gardait encore quelques secondes les tomes d'une série mise en pause depuis sa fiche.


## Lot 494 : « Mes remarques » privées

Les remarques d'une œuvre étaient un attribut partagé : tous les comptes les lisaient. Chaque compte a maintenant les siennes (`work_remark`, V63, `GET` et `PUT /api/works/{id}/remark`). Celles déjà écrites vont au premier administrateur. Le format de la sauvegarde ne change pas.


## Lot 495 : un jeu vendu ne revient pas

Relancer l'import BoardGameGeek remettait dans la collection un jeu marqué vendu ou perdu.


## Lot 496 : l'édition suit le nouveau titre

Après avoir renommé « X » en « Y », une nouvelle œuvre « X » recevait l'édition de l'ancienne. L'édition de référence prend maintenant le nouveau titre ; V64 aligne celles déjà renommées.


## Lot 497 : les vrais tomes de One Piece

La BnF numérote aussi les coffrets : « One piece. 1 » (2021) en contient douze. Une notice de plusieurs volumes n'est plus un tome. Quand un tome a plusieurs tirages, la jaquette est celle du dernier : la BnF n'a presque pas d'images d'avant 2007. Le stock des recherches se relit (`CHAIN_VERSION` 2).

Le total reste inconnu quand les tomes n'ont pas d'édition : c'est l'édition qui porte le total.


## Lot 498 : « Pour tout avoir » dit ce qu'il sait

Avec 74 prix connus sur 399, le grand chiffre était la somme des 74. Sous 80 % de prix connus, le grand chiffre est le nombre d'éléments, et la somme passe dans la ligne du dessous.


## Lot 499 : la raison d'une idée en entier

Sur l'accueil, la raison sous chaque idée était coupée à deux lignes.


## Lot 500 : « Je l'offre » retiré

À la demande du propriétaire (2026-12-28), un ami ne peut plus dire quelle envie il offre : bouton, routes `/api/friends/{pseudo}/gifts` et code retirés. Les envies d'un ami se lisent toujours. La table `gift_reservation` (V60) reste, sans lecteur : la supprimer effacerait des données.


## Lot 501 : Spring Boot 4

Le serveur passe de Spring Boot 3.5.16 à 4.2.1 : la 3.5 ne reçoit plus de correctif gratuit. Rien ne change à l'écran. Les cinq versions forcées à la main dans le `pom.xml` sont retirées, celles de Boot sont plus récentes.

Trois pièges :

- Jackson 3 refuse un nombre ou un booléen absent. `spring.jackson.deserialization.fail-on-null-for-primitives: false` rend l'ancienne lecture ; sans lui, une ancienne sauvegarde ne se restaure plus.
- Jackson 3 refuse aussi du texte après le JSON. Les réponses de Gemini passent par `GeminiRequests.ANSWER_MAPPER`, qui l'accepte.
- `server.error.include-message` s'appelle `spring.web.error.include-message`. L'ancien nom est ignoré en silence : tous les refus perdaient leur phrase. `PorteSurUnVraiServeurTest` le garde.

L'audit des dépendances couvre maintenant le serveur (Trivy, sur le jar construit) et part à chaque poussée sur `main` qui change une dépendance.


## Lot 502 : la fiche « ambiance »

Choix du propriétaire (2026-12-29) parmi trois styles. La page prend les couleurs de la jaquette sur toute sa hauteur, en sombre comme en clair.

- La note sur 10 est une ligne fine sous le titre, enregistrée au clic. L'avis s'écrit en dessous, sur place (`MonAvis`). Les deux portent sur l'œuvre entière et corrigent toujours la même expérience (`myReviewOf`) ; une relecture ou un tome se note dans le volet.
- « Je complète cette série ? » et ses trois réponses deviennent l'interrupteur « Je la complète ». Éteint, la série est « telle quelle » ; la pause reste dans « Mes manques ».
- La rangée de boutons disparaît. Le volet s'ouvre par « … » en haut à droite, et le favori y est.
- « Suivre » n'est plus proposé : le calendrier contient déjà tout ce qu'on possède ou veut. Une œuvre déjà suivie peut encore ne plus l'être, depuis le volet.

## Lot 503 : les notes font le classement

À la demande du propriétaire (2026-12-29) : une note sur 10 se comprend, des lettres non. Collection ▸ Classement range chaque catégorie par note, la meilleure en haut et en plus grand, puis « À noter ». Une jaquette, puis une note dans la barre du bas ; « Noter à la suite » enchaîne. La note est celle de la fiche (`myReviewOf`), et « Annuler » rend celle d'avant.

- Les lettres S à F du classement général ne se voient plus nulle part : fiche, Liste (colonne « Note »), profil. Elles restent dans la table `entity_rank`, l'export et les routes `/api/tier-lists/general`, sans écran : les effacer serait une perte.
- Les listes nommées (« Mes classements ») gardent leurs rangs.
- Le profil public ne montre pas ce classement : il est ouvert par défaut, et une note est privée.

## Lot 504 : le classement par notes sur le profil

À la demande du propriétaire (2026-12-29). Réglages ▸ « Classement par notes » : « Juste moi » (au départ, pour tous) ou « Sur mon profil ». Ouvert, `/u/<pseudo>` montre un classement par catégorie, notes en tête de rangée, pour ce qui est possédé ; jamais l'avis. Le choix est dans `public_ratings` (V65) et n'est pas dans l'export : une restauration ailleurs repart fermée.

## Lot 505 : des recos justes

Constat du propriétaire (2026-12-29) : l'app sert à enregistrer sa collection et à trouver des recos. Or cinq des huit idées d'un fan de mangas étaient à jeter (« Kingdom Hearts » pour « Kingdom »).

- La recherche écartait tout titre du catalogue commun, même possédé par un autre compte, et un sosie prenait sa place. `GuideService` garde maintenant le vrai titre et n'écarte que ce que le compte possède ou veut, sous tous ses titres et par le numéro de la source (`malId`, `igdbId`, `bggId`).
- Un titre plus long n'est accepté qu'avec un sous-titre (« The Witcher 3: Wild Hunt »).
- Les notes comptent partout (`OwnedWorks.likedOfType`) : les mieux notées d'abord, rien à partir d'une œuvre notée 4 ou moins. Elles partent donc chez Gemini avec les titres.
- Mangas : les recommandations votées par les lecteurs d'AniList, en une seule requête (0,4 s contre 30 à 45 s), une par œuvre aimée à tour de rôle. Gemini n'est demandé que pour les autres catégories, ou si AniList se tait.
- La règle « ma note » du serveur est dans `MyRatings`, partagée avec le profil public.

## Lot 506 : l'accueil propose et enregistre

À la demande du propriétaire (2026-12-29), d'après la cinquième maquette : l'accueil sert à trouver des recos et à enregistrer sa collection.

- Dès trois œuvres : une idée en grand, avec les œuvres qui l'expliquent et leur note, et trois réponses (« Je l'ai », « Je le veux », « Pas pour moi »). Avant : « Qu'est-ce que tu as chez toi ? ».
- Une seule barre enregistre une œuvre : tomes 1 à n, note, « Ajouter ». « Annuler » n'est offert que si les exemplaires trouvés sont exactement ceux qu'on vient d'ajouter.
- « Pas pour moi » vaut pour toujours (`dismissed_idea`, V66), sous tous les titres de l'œuvre. Ces titres partent aussi chez Gemini, pour qu'il ne les redonne pas. Ils ne sont pas dans l'export du compte.
- Les idées portent les attributs de leur source : l'auteur s'affiche, et une œuvre ajoutée depuis une idée a sa fiche remplie.
- Sortis de l'accueil : « À prendre » (reste dans Mes manques) et « Ton année » (reste dans les chiffres de Collection).

## Lot 507 : l'apparence de la maquette

Constat du propriétaire (2026-12-29) : le lot 506 avait pris les fonctions de la maquette, pas son apparence. L'accueil, la barre du haut et Collection la reprennent maintenant.

- Les jaquettes ont toutes la même taille (`Tuile`), en rangées sur l'accueil et en grille sur Collection. Fond uni, pièces plates sans verre, choix en crème, contenu jusqu'à 1 840 px de large.
- Collection s'ouvre sur « Jaquettes » : tout, par catégorie puis par titre, avec les tomes et la note. Étagères, Compact, Liste et Classement restent, en symboles. La vue est gardée dans un nouveau champ (`vue`) : l'ancien réglage « étagères » n'était pas un choix mais la valeur de départ.
- Le fil s'appelle « Tes amis » et réunit par œuvre ce que chacun en dit.
- « Ta collection » n'est sur l'accueil que sans aucune idée.
- Le champ de la barre du haut s'efface quand la page porte déjà le sien ; Ctrl+K marche partout.
- Une idée venue des lecteurs nomme jusqu'à trois œuvres aimées, au lieu d'une.

Pas repris : dans la maquette, cliquer une œuvre possédée ouvre la barre pour changer ses tomes et sa note ; ici, on arrive toujours sur sa fiche. La fiche, « Mes manques », le profil et le Catalogue gardent leur dessin.

## Lot 508 : les étagères reviennent, en pleine largeur

Choix du propriétaire (2026-12-29) entre trois mélanges de l'ancienne et de la nouvelle page Collection : les étagères.

- Collection s'ouvre sur « Étagères » : toutes les œuvres, sur toute la largeur, les tomes vus de dos, le nombre et la note dessous. Le total des objets est en grand au-dessus et suit la catégorie choisie. Les jaquettes d'une seule taille restent à un clic.
- La vue est gardée sous un nouveau nom (`disposition`) : `vue` retenait « jaquettes » sans que personne l'ait choisi. Compact et Liste, choisis à la main, sont repris.
- Les salles montrent tout : « Tout voir » a disparu, le nom de la catégorie mène à sa page. Jeux vidéo et jeux de société restent rangés par console et par éditeur.
- La couleur d'une jaquette revient en fond sur Collection (la dernière œuvre arrivée) et sur l'accueil (l'idée en grand), sans changer la couleur des boutons (`usePleinCadre(url, { fondSeul: true })`). En sombre, l'image est assombrie pour garder un contraste AA même sur une jaquette blanche ou jaune.
- Le voile de la barre du haut n'apparaît qu'une fois la page défilée.
- L'accueil dit « Conseillé par les lecteurs de » quand c'est vrai (AniList), sinon « Parce que tu as ».

## Lot 509 : le profil, la personne d'abord

Maquette validée par le propriétaire (2026-12-29) après une dizaine d'essais.

- La photo ronde, le nom et les amis au centre, les favoris dessous. La page entière prend la teinte du premier favori ; les boutons et les pastilles gardent le turquoise.
- « Activité » remplace « En ce moment » et « Derniers ajouts » : a ajouté, commencé, terminé, abandonné, noté, commenté, avec la note et l'avis. Au plus quatre ajouts sur neuf lignes, pour qu'un import ne cache pas le reste. Sur téléphone, les trois dernières, avant les onglets.
- Les chiffres sont des onglets. Les classements sont devenus des tris : Récents, Note, Titre, puis les listes faites à la main. Au-delà de 30 œuvres, « Voir les N ».
- Qui voit quoi : le propriétaire voit tout sur Profil. Un visiteur voit les ajouts, ce qui est en cours, et les notes si le compte les montre. Un ami voit en plus les avis ouverts aux amis, avec leur note.

Perdu : l'édition (« Kurokawa ») sous les jaquettes du profil ; elle reste sur la fiche.

## Lot 510 : le profil d'un ami garde la barre

Constat du propriétaire (2026-12-29) : cliquer sur un ami faisait disparaître la barre de menu. `/u/pseudo` vivait hors de l'app, pour les visiteurs sans compte. Avec un compte (ou en visite), c'est maintenant une page de l'app comme les autres ; sans session, elle reste nue.

Les amis du profil sont nommés : « 1 ami » ou « 6 amis » devant les photos, avec les pseudos jusqu'à quatre amis. Des photos seules ne disaient pas ce qu'elles étaient.

## Lot 511 : Mes manques, une carte par série

Maquette « la prochaine » choisie par le propriétaire (2026-12-29). Une série se dit par le prochain tome à acheter, avec sa jaquette, et non par la liste de ses trous.

- Un clic sur « J'ai le 7 » enregistre ce tome et fait passer la carte au suivant ; « Annuler » dans le message. Le second clic d'un double clic est ignoré ; plusieurs cartes cliquées de suite partent l'une après l'autre et finissent en un seul message.
- La carte ouvre un volet avec tout ce qui manque : on choisit, puis « Je les ai ».
- Ordre : Vient de sortir, Tes envies, Bientôt complètes (la moitié des tomes ou plus), À continuer, À paraître. La catégorie choisie vit dans l'adresse (`?categorie=`).
- Gardés : l'argent (déjà payé, valeur en neuf et en occasion), le prix par série, le menu « … », les séries en pause, abandonnées et les tomes écartés, le scan, le calendrier, l'analyse.

Perdu : choisir des tomes de plusieurs séries d'un seul coup ; le choix se fait série par série. « 10 sur 13 » a quitté la carte ; il est dans le volet.

## Lot 512 : la fiche d'une œuvre, la grande jaquette et sa grille

Maquette validée par le propriétaire (2026-12-29). La fiche s'adapte au nombre d'éléments : jaquettes grandes jusqu'à 8, moyennes jusqu'à 24, petites jusqu'à 48, numéros au-delà.

- À gauche, la jaquette de l'élément choisi ; le survol en montre une autre, sans rien enregistrer. À droite : le titre, le compte, puis « Tome 7 · J'ai le 7 · Je le veux ». Le prochain manquant est choisi d'avance.
- Un clic choisit, le bouton enregistre. Plusieurs tomes d'un coup : Maj + clic, ou le bouton de choix multiple (téléphone). Sur téléphone, la rangée de boutons reste en haut pendant qu'on parcourt la grille.
- Un objet seul (jeu, livre, affiche) : « Chez toi », la date et le prix, sans grille. Les autres jeux de la licence sont des œuvres à part, sous « Dans la même série ».
- « Ceux qui aiment X lisent aussi » : les votes des lecteurs d'AniList pour cette œuvre (`GET /api/works/{id}/liked-with`), sans ce qui est déjà possédé, voulu ou écarté. Mangas seulement ; les autres catégories n'affichent rien.
- « Analyser une annonce » et l'étoile sont en haut. Dans « … » : « Mettre en pause », « Ne plus suivre », « Je la complète », et le retrait d'un objet entier, en deux clics.

Perdu : l'interrupteur « Je la complète » sur la page (il est dans « … ») et l'éventail d'actions autour d'un tome.

## Lot 513 : chercher et ajouter, la réponse d'abord

Maquette « la réponse d'abord » choisie par le propriétaire (2026-12-29). La palette et l'ancien Catalogue faisaient deux fois la même recherche : il n'y a plus qu'un champ et qu'une page (`/add`).

- Tapé : l'œuvre la plus probable en grand, prête à enregistrer (« Tomes 1 à N · Je l'ai », « Je le veux », « Voir la fiche »), puis une rangée par catégorie. Un clic sur une jaquette la met en grand ; ses deux ronds agissent sans quitter la page. Le second clic d'un double clic est ignoré.
- À titre égal, la catégorie qu'on a le plus l'emporte : un jeu « Bleach » inconnu ne cache plus le manga.
- Vide : les autres façons d'ajouter, une idée « Pour toi » en grand, d'autres idées, puis le catalogue. Sans idée (pas de clé, quota épuisé), une œuvre de l'installation garde la place, sans se dire « pour toi ».
- Gardés de la palette : « frieren 14 », « valeur », « manques », les membres, le code-barres.

Perdu : « Repris récemment » (l'accueil le montre), Ctrl + Entrée (remplacé par Entrée deux fois), la saisie d'ISBN sous Manga (le code se tape dans le champ).

## Lot 514 : la page d'une catégorie se fond dans Collection

Maquette validée par le propriétaire (2026-12-30). La page d'une catégorie montrait la même chose que Collection, filtrée : elle disparaît.

- `/collection/<catégorie>` reste valable et ouvre Collection avec la catégorie choisie, les autres filtres gardés. Le nom d'une salle fait la même chose sur place.
- « Retrouver les jaquettes manquantes » et « Compléter les éditeurs » sont sur la ligne du total quand leur catégorie est choisie, et seulement s'il y a quelque chose à faire.
- Complètes / Incomplètes est dans « Filtres », dès qu'une série est possédée ; « À compléter » suit la catégorie choisie.
- Sur téléphone, la rangée d'icônes tient sur une ligne.

Perdu : un compte de visite ne peut plus ouvrir une catégorie seule ; le catalogue (`/add`) lui montre les œuvres.

## Lot 515 : l'année, mois par mois

Maquette validée par le propriétaire (2026-12-30). La page prend la couleur de l'œuvre préférée. L'année en grand, ses chiffres à droite, « Ce que tu as préféré », puis les arrivées, le dernier mois d'abord.

- Une série achetée sur plusieurs mois est dans chacun, avec le nombre d'objets de ce mois.
- Les mois se calculent dans le navigateur, avec les dates d'acquisition déjà lues par Collection. Si elles manquent, la page montre l'année entière d'un bloc et le dit.

## Lot 516 : les amis, la dernière nouvelle en grand

Maquette validée par le propriétaire (2026-12-30). `/friends` prend toute la largeur : la dernière nouvelle en grand (qui, quand, note, avis, « Je le veux », « Voir la fiche »), les autres en grille.

- Le cœur sur une jaquette ajoute l'œuvre aux envies sans quitter la page ; une œuvre possédée porte une coche. Une série se veut par son tome 1. Rien n'est proposé tant qu'on ne sait pas ce qui est possédé.
- « hier », « lundi », puis la date.
- `GET /friends/activity` dit aussi la catégorie de l'œuvre (`entityTypeId`), pour savoir si c'est une série.
- Plusieurs amis sur une même œuvre restent ensemble. La colonne « Tes amis » de l'accueil ne change pas.

Perdu : le titre « Tes amis » à l'écran quand il y a des nouvelles ; il reste lu par les lecteurs d'écran.

## Lot 517 : une seule largeur de page

Constat du propriétaire (2026-12-30) : les pages n'avaient pas la même largeur, et certaines remplissaient tout l'écran.

- Les pages de jaquettes et la barre du haut s'arrêtent toutes à 1 320 px (`--largeur-page`), au lieu de 1 840, 1 320 ou 960 selon la page. Le bord gauche ne bouge plus quand on navigue.
- Les formulaires et les réglages gardent leur colonne de 760 px, centrée ; « Analyser une annonce » les rejoint.

Perdu : sur un grand écran, une rangée montre moins de jaquettes à la fois.

## Lot 518 : la largeur suit l'écran

Constat du propriétaire (2026-12-30) après le lot 517 : « trop compact et trop zoomé ». À 1 320 px fixes, la page n'occupait que la moitié d'un écran de 2 560 px.

- Une seule largeur pour toutes les pages et la barre, mais proportionnelle : 78 % de l'écran, entre 1 320 et 1 840 px. Les formulaires restent à 760 px.
- À partir de 1 600 px de large, textes, boutons et jaquettes sont réduits de 7,5 %.
- Sur ordinateur, les étagères de Collection passent de 200 à 180 px de haut, un peu plus espacées.

## Lot 519 : tout un cran plus petit, la barre comme IozyTest

Constat du propriétaire (2026-12-30) : « tout est un peu trop gros, surtout la barre de menu (par rapport à iozytest) ».

- La barre du haut passe de 52 à 46 px, ses textes de 16 à 14 px (la taille d'IozyTest), le logo de 44 à 34 px, l'avatar de 52 à 42 px.
- Avec une souris, dès 1 024 px de large, tout est à 87,5 % (remplace les 92,5 % du lot 518). Au doigt, rien ne change. Les petits textes ne descendent pas sous 11,5 px.
- Les étagères de Collection passent de 180 à 160 px de haut.

## Lot 520 : un prix conseillé sans les photos

Constat du propriétaire (2026-12-30) sur l'annonce « FR - Lot dragon ball full color - 6 tomes » : quota d'images atteint, aucun prix conseillé, alors que le titre suffit.

- Quota : Google le compte par modèle (20 questions par jour pour le principal). Le modèle épuisé passe la main au modèle de repli, pour les photos comme pour les textes. Le quota du jour n'est plus réessayé pour rien.
- Titre : « FR » et « VF » ne font plus partie de la série, « Full Color » est lu comme une édition. « Renseigner les tomes » remplit aussi l'édition (`announcedEdition`).
- Édition inconnue : l'IA estime l'édition courante au lieu de répondre « je ne sais pas ».

## Lot 521 : le champ de recherche rouvre un menu flottant

Constat du propriétaire (2026-12-30) : un clic sur le champ ouvrait une page, « une page c'est trop ».

- Le champ de la barre et Ctrl K rouvrent la palette d'avant le lot 513, par-dessus l'écran où l'on est. Échap la ferme.
- La page `/add` reste : « Parcourir le catalogue » et « Chercher … hors du catalogue » y mènent. Sur cette page, on tape dans la barre.
- Téléphone inchangé : le bouton central ouvre la page. Visiteur : il garde le champ simple, dont le clic ne change plus d'écran.

## Lot 522 : les pages s'enchaînent

- Demande du propriétaire : des transitions entre les pages, plus de fluidité. Une page avait une entrée, jamais de sortie.
- `app/PageTransitions` tient l'ancienne page jusqu'à ce que le navigateur l'ait photographiée, puis croise les deux
  (View Transitions) : la nouvelle glisse du côté de son onglet, ou monte vers une fiche. Les barres ne bougent pas, la pastille de l'onglet glisse.
- La jaquette cliquée vole vers sa fiche depuis toutes les pages, plus seulement depuis Collection. La fiche avait perdu
  sa cible (`data-cible-vol`) : le vol ne se voyait plus.
- Les jaquettes d'une rangée se posent l'une après l'autre.
- Les six pages voisines se chargent une seconde après l'ouverture : la première visite figeait l'écran 330 ms, 36 ms depuis.
- Le retour du navigateur reste direct (il remet lui-même le défilement). Sans l'API ou avec le mouvement réduit, rien ne change.
- Vérifié dans Chromium avec des données simulées, à 1 280, 1 920 et 390 px, en sombre et en clair, puis dans Zen (Firefox 162). Pas vérifié : les parcours e2e.
- Repris le même jour : 18 px en 340 ms ne se voyaient pas à 1 920 px (« je vois pas de diff »). Le pas suit la largeur (64 à 180 px), les jaquettes montent de 32 px.

## Lot 523 : les pages bougent vraiment, et une option pour s'en passer

Constat du propriétaire (2026-12-30) : « les pages pop tout d'un coup ». Le lot 522 passait par View Transitions : dans Zen, la capture prise en plein passage était vide, alors que les mesures disaient que l'animation jouait.

- Les blocs de la page sont animés eux-mêmes : l'ancienne page s'efface (120 ms), la nouvelle apparaît en fondu (320 ms), aussi au retour du navigateur.
- Un bloc qui attendait le serveur entre de la même façon, au lieu d'apparaître.
- Aucun glissement au changement de page : essayé puis refusé le même jour (« too much »). Le même fondu partout : l'installation des étagères à l'arrivée sur Collection part aussi.
- Les éléments, eux, arrivent en douceur (« c'est pas mal ») : `rangee-entree` sur l'accueil, Collection, Mes manques, la fiche et les favoris du profil. Le grand chiffre de Collection et de Mes manques monte depuis zéro (`NombreAnime arrivee`). Une seule fois par page, jusqu'au rechargement (`PremiereVisite`) : la page déjà vue est là tout de suite.
- La jaquette qui vole est une copie posée au-dessus de la page : rien ne se fige pendant le chargement.
- La pastille de l'onglet ne glisse plus, elle change en fondu.
- Réglages → Animations : « Système » ou « Réduites ». Gardé sur le compte comme le thème (`motion`, migration V67), avec une copie sur l'appareil. `mouvementReduit` (`common/lib/motion`) est la seule question à poser dans le code.
- Vérifié par une suite d'images dans Zen (Firefox 162), données simulées. Pas vérifié : les parcours e2e.

## Lot 524 : l'idée dit de quoi elle parle, et apprend de « Déjà lu »

Constat (2026-12-30) : l'accueil proposait un titre sans dire de quoi il parle, et ne partait que des œuvres possédées. Maquette cliquable validée, reproduite.

- La grande idée montre un résumé de deux phrases et une ligne de faits : genre, nombre de tomes, fin de la série ; mode de jeu et consoles pour un jeu. Ce que personne ne sait est absent.
- Quatrième réponse, « Déjà lu » (« Déjà joué » pour un jeu) : une note de 1 à 10 à la place des boutons, ou « Sans note ». Rien n'entre dans la collection : `POST /api/home/known-works` crée la page du catalogue et une expérience. « Annuler » la retire.
- À partir de 6, l'idée suivante part de l'œuvre notée (`GET /api/home/recommendations/from`), sans question à l'IA. L'écran attend 4 secondes au plus. « Parce que tu as aimé » remplace « Parce que tu as ».
- `OwnedWorks` : une œuvre lue sans être possédée n'est plus proposée, et compte dans les goûts si elle est bien notée.
- `IdeaPitches` : les résumés de 12 œuvres en une question (20 par jour sur l'offre gratuite), gardés 180 jours par compte dans `ai_response_cache`. Sans réponse, l'idée reste sans résumé.
- `IdeasPreparation` : idées et 24 premiers résumés trouvés une fois par jour pour chaque compte, dès 4 h ou deux minutes après le démarrage. Trois essais au plus : Google répond parfois 503. Coupé sur la pile e2e.
- Vérifié sur :8081 à 390, 1 280, 1 920 et 2 560 px (vraies idées, écritures simulées) ; résumés réels écrits par la préparation. Pas vérifié : les parcours e2e, Zen, le geste avec un vrai compte.
- Repris le même jour : la grande jaquette a une seule taille (7/10, comme les rangées). Une boîte de jeu, carrée, rendait le bloc moins haut et faisait remonter la page. Mesuré sur 14 idées à 1 280, 1 920 et 2 560 px : rien ne bouge.
- Repris encore : « Je l'ai » en bleu se lisait « c'est déjà chez moi ». Partout (accueil, recherche, amis, fiche, Mes manques, sorties), une réponse à donner est neutre, avec un « + » au lieu d'une coche quand elle a un symbole ; le bleu et la coche veulent dire « c'est fait ».

## Lot 525 : trois réponses rondes, « Déjà lu » retiré

- Le propriétaire a jugé « Déjà lu » inutile le jour même. Partis avec lui : `POST /api/home/known-works`, `GET /api/home/recommendations/from`, `useIdees.know`. Restent les résumés, les faits, la préparation du matin et la règle d'`OwnedWorks` (une œuvre notée sans être possédée compte dans les goûts).
- Quatre boutons côte à côte faisaient formulaire. Trois ronds avec leur mot dessous : « Je l'ai », « Je le veux », « Pas pour moi » (cerclé, plus discret). Choisi sur trois variantes posées sur l'écran réel.
- Vérifié sur :8081 à 390, 1 280 et 1 920 px, en sombre et en clair, données simulées. Pas vérifié : les parcours e2e, Zen.

## Lot 526 : une grille, une seule édition

Constat du propriétaire (2026-12-30), sur Berserk : « tu mélanges les éditions ». Les tomes 1, 2, 6, 7, 42 et 43 portaient la jaquette Prestige ou Collector au milieu de l'édition courante.

- Cause : la BnF dit « Éd. prestige » dans le champ 205, qui n'était pas lu. Ces tomes se rangeaient sous « Glénat » et prêtaient leur jaquette, plus récente. Même défaut pour Naruto (32 tomes Hokage) et Death Note.
- `BnfVolumeSearchProvider` lit le champ 205. « Nouvelle éd. », « Éd. française » et « 2e éd. » restent l'édition courante.
- Un nom d'édition se compare sans le mot « édition » (`VolumeCandidate.editionKey`) : « Pika Édition » est « Pika ». La « Dark édition » de Death Note est la Black Édition (même bloc d'ISBN, numéros complémentaires).
- La fiche, le rattrapage et l'ajout ne prennent une jaquette que dans une seule édition (`TomeSearchService.ofOneEdition`, `findBestCoverMatch`) : celle du tome, ou la plus fournie si la recherche ne la connaît pas.
- `MangaCoverBackfill` reprend les jaquettes déjà prêtées à tort. `CHAIN_VERSION` 3 fait relire chaque série.
- Un tome sans jaquette montre son numéro, teinté s'il est possédé ; il n'emprunte plus celle de l'œuvre.
- Vérifié sur :8081 à 390, 1 280 et 1 920 px avec les vraies jaquettes de Berserk (réponses simulées). Pas vérifié : les parcours e2e, Zen. Ni la BnF ni Google n'ont d'image pour les tomes 1, 2, 5 à 10, 13, 27, 29 et 37 de l'édition courante.

## Lot 527 : choisir l'édition au-dessus de la grille

Demande du propriétaire (2026-12-30) : « où est l'édition Prestige ? », puis « Oui, ajoute-le ».

- Une rangée au-dessus de la grille, dès que l'œuvre existe en plusieurs éditions : « Glénat · Prestige · Collector ». Un clic change les jaquettes, le compte, et l'édition de « Je l'ai », « Je le veux » et du popup d'un tome.
- `GET /api/works/{id}?edition=` rend les tomes de l'édition demandée ; sans paramètre, la même qu'avant. `editions` et `edition` sont dans la réponse. La route « Je l'ai » prend le même paramètre : « volume-3 » est un autre objet dans une autre édition.
- Une édition que personne n'a encore ajoutée vient de la recherche de tomes gardée en base : aucun appel de plus. Un tome pas encore sorti n'y figure pas.
- Collector, Limitée, Spéciale, Anniversaire : quelques tomes seulement. Leurs trous ne manquent pas, et leur plus haut numéro n'est plus pris pour un total.
- Regarder une édition n'est pas la suivre : l'accueil et Mes manques comptent toujours la même. Le choix est dans l'adresse (`?edition=`). La page n'a plus qu'une édition affichée, au lieu de deux (grille et volet) ; `editionComptee`, copie de la règle du serveur, est retirée.
- Vérifié sur :8081 à 390, 1 280 et 1 920 px (captures à réponses simulées), et la vraie réponse du serveur pour les trois éditions de Berserk. Pas vérifié : les parcours e2e, Zen, un ajout avec un vrai compte.

## Lot 528 : les jaquettes qui manquaient encore

Demande du propriétaire (2026-12-31) : « il manque quoi pour rendre l'app attractive ? », puis « fais tout ». Trois lots : les images, l'arrivée, le rendez-vous.

- Frieren n'avait aucune image : son titre au catalogue, « Frieren: Beyond Journey's End », est inconnu de la BnF. Quand le titre entier ne donne rien, la recherche reprend sans le sous-titre, avec l'auteur. Plus de tomes que le total connu : c'est la série mère d'une dérivée, rien n'est gardé.
- L'image d'un vieux tirage est morte à la BnF. `MangaCoverBackfill` demande alors l'ISBN du tome à Open Library (`CoversByIsbn`), une requête par série.
- `CHAIN_VERSION` 4 : chaque série est relue une fois.
- Sur les données réelles : Monster 9 sur 9, Vinland Saga 10 sur 10, Frieren 9 sur 12, Berserk 3 sur 6. Aucune source libre n'a trouvé l'image des autres à ce jour ; le rattrapage réessaie toutes les heures.

## Lot 529 : arriver avec une photo de son étagère

- Première case de l'écran d'arrivée : des tranches dans un viseur, « Photographier mon étagère ». Le petit bouton quitte alors la ligne de recherche.
- Le compte rendu de l'import montre les jaquettes des séries avec leurs tomes, au lieu d'une liste de lignes.

## Lot 530 : prévenu le jour de la sortie

Deuxième pas de N-04 (notification web).

- « Me prévenir le jour même » sur le calendrier des sorties, « Rappel de sortie » dans les réglages. Le choix vaut pour un navigateur, car l'autorisation lui appartient. Rien ne s'affiche là où il ne peut pas en recevoir.
- Un message par jour au plus, entre 9 h et 21 h, pour un tome manquant ou voulu dont le jour est connu. Il ouvre la fiche, ou le calendrier s'il y a plusieurs sorties.
- Le message part vide : le navigateur lit le texte sur sa propre session. Google, Mozilla et Apple n'apprennent pas ce que quelqu'un collectionne. Session fermée : « Une sortie aujourd'hui ».
- V68 : `release_reminder` (un navigateur par ligne) et `push_key` (la paire de clés, tirée au premier usage). `REMINDERS_ENABLED=false` coupe tout.
- Limites : un navigateur l'exige en HTTPS ou sur `localhost` ; sur iPhone, l'app doit être sur l'écran d'accueil.
- Vérifié : une vraie notification reçue par Zen à travers le service de Mozilla, envoyée par le code du serveur ; captures à 390, 1 280 et 1 920 px. Pas vérifié : la tâche planifiée un vrai jour de sortie, Chrome, un téléphone, les parcours e2e, un vrai import de photo.

## Lot 531 : un vrai parcours d'arrivée

Demande du propriétaire (2026-12-31) : « un vrai parcours d'onboarding qui permet de renseigner quels types de collection on veut et commencer à enregistrer facilement ».

- Un compte neuf répond d'abord à « Qu'est-ce que tu collectionnes ? », une carte par catégorie de l'installation, avec ses jaquettes. « Passer » est une réponse : la question ne revient pas.
- Puis une étape par collection choisie : recherche, scan, titres connus en grille. La photo d'étagère n'apparaît que pour les catégories en tomes, BoardGameGeek que pour les jeux de société. La grille reste en place d'un ajout à l'autre ; chaque onglet compte ce qui est entré.
- L'étape est dans l'adresse (`/?etape=MANGA`) : retour, rechargement et détour par le scan y reviennent.
- V69 : `account_preferences.collections`, les codes choisis. NULL : jamais demandé ; vide : rien choisi. Un compte de trois œuvres ou plus n'est jamais interrogé.
- Réglages, « Mes collections » : rouvre la question. Le choix règle l'arrivée ; il ne masque aucune catégorie ailleurs.
- Vérifié : parcours joué sur le site avec le vrai catalogue et un compte simulé, à 390, 1 280 et 1 920 px. Pas vérifié : les parcours e2e, adaptés mais pas lancés.

## Lot 532 : l'inscription ouverte à tous

Demande du propriétaire (2026-12-31) : « tout le monde peut ouvrir un compte avec validation d'email (en local pas de validation d'email) ».

- L'écran de connexion propose « Créer un compte ». Deux réglages l'ouvrent, aucun par défaut : un serveur d'e-mail (`SMTP_HOST`, `MAIL_FROM`…), ou `SIGNUP_WITHOUT_EMAIL`, posé par la seule pile locale. Sans l'un ni l'autre, il faut une invitation, comme avant.
- Avec e-mail, le compte n'existe qu'une fois le lien ouvert (24 heures, une seule fois). La demande attend dans `pending_signup` (V70), son secret haché.
- Une adresse déjà connue reçoit la même réponse à l'écran, et un message qui le dit : seul son propriétaire l'apprend. Le lien ne mène qu'à un site de `WEB_ALLOWED_ORIGINS`.
- Cinq comptes ou messages par quart d'heure, par appareil et par adresse.
- Une invitation ou un code marchent toujours, sans e-mail à confirmer. Changer d'adresse dans les réglages ne demande pas de confirmation.
- Vérifié : le parcours HTTP complet et un vrai échange SMTP en test, les écrans à 390, 1 280 et 1 920 px. Pas vérifié : un vrai fournisseur d'e-mail, les parcours e2e.

## Lot 533 : la fin de l'arrivée

Demande du propriétaire (2026-12-31) : « pense ensuite à l'onboarding, présentation des features, premiere collection etc ».

- « Terminer » ouvre un dernier écran (`/?etape=fin`, `ArrivalEnd`) : les œuvres ajoutées, puis une carte par fonction, remplie par elles. Mes manques et leur nombre, la prochaine sortie et son rappel, les idées, l'analyse d'une annonce, le profil et les amis.
- Pas de visite guidée ni de phrase qui explique : chaque carte ouvre la vraie page. Une carte qui n'aurait rien de vrai à montrer n'apparaît pas.
- Sans œuvre ajoutée, « Terminer » mène à la collection, comme avant.
- Vérifié : tests, écrans à 390, 1 280, 1 920 et 2 560 px avec un compte simulé. Pas vérifié : les parcours e2e, un vrai nouveau compte.

## Lot 534 : le lien qui ajoute un ami

Demande du propriétaire (2026-12-31) : « pouvoir faire un lien d'invitation pour qqn et que ça l'ajoute direct en ami ».

- « Inviter un ami », sur le profil et à la fin de l'arrivée, donne un lien `/friend-invitation#secret`, valable une fois, pendant 7 jours. Le créer vaut accord : personne n'a de demande à valider.
- Sans compte, la page montre qui invite et crée le compte. L'amitié se fait à la création ; avec confirmation par e-mail, à l'ouverture du lien reçu (`pending_signup.friend_invitation`, V71). Avec un compte, un clic, ou la connexion.
- Le lien ne contourne rien : l'adresse se confirme toujours, et sur une instance fermée seul le lien d'un administrateur crée un compte.
- Enregistrer un compte l'écrit maintenant tout de suite (`saveAndFlush`) : l'amitié est écrite en SQL dans la même transaction.
- Vérifié : parcours HTTP complets en test, écrans à 390, 1 280 et 1 920 px avec des réponses simulées, un vrai lien inconnu. Pas vérifié : deux vrais comptes, les parcours e2e.

## Lot 535 : l'arrivée commence par la bonne question, et s'anime

Retour du propriétaire (2026-12-31) : « faudrait commencer par le type de collection déjà, et faire des animations. Le lien d'invitation est pas beau ».

- **Le défaut** : la question existait, mais un compte tout neuf ne la voyait pas. La réponse à l'inscription ne dit rien des préférences, et le site la gardait telle quelle. `useAuth` lit maintenant `/me` juste après chaque entrée.
- **La question** : cartes à la hauteur de l'écran, jaquettes distribuées une à une ; choisir ouvre l'éventail et teinte la carte. Au-delà de quatre catégories, les cartes gardent leur petite taille.
- **La suite** : la page sort avant que la suivante entre, les jaquettes se posent en cascade, et chaque œuvre ajoutée vole vers la rangée du titre. Une seule fois par étape ; rien ne bouge avec « réduire les animations ».
- **Le lien** : `/ami#…`, moitié plus court (128 bits), dans un champ avec « Copier ». La page du lien montre les deux visages côte à côte.
- Vérifié : inscription simulée filmée image par image dans Chromium, choix et étape suivante mesurés dans Zen, écrans à 390, 1 280 et 1 920 px. Pas vérifié : un vrai compte neuf, les parcours e2e.

## Lot 536 : l'arrivée, ce qui manquait pour un 9

Le propriétaire a demandé une note (7/10), puis « au moins un 9 ». Chaque point relevé est corrigé :

- **Le message « ajouté » recouvrait la barre d'ajout** quand on enchaînait. La barre donne sa hauteur (`--barre-ajout`), le message se pose au-dessus, à toutes les largeurs.
- **L'écran vide entre deux étapes** : la jaquette de devant voyage de l'éventail à sa place dans la grille, et la page garde sa couleur.
- **Les cartes du choix** : jaquettes plus grandes, éventail jamais coupé.
- **La fin avec une à trois œuvres** : elles sont en grand à côté des cartes.
- **Le lien dans la carte de fin** prend toute la largeur, sur une ligne.
- **« X t'invite »** : les visages d'un côté, le formulaire de l'autre sur grand écran.
- **Sur téléphone**, « Tous, 12 » dépassait de la barre d'ajout.
- Vérifié : tests du site, parcours simulé filmé à 1 920 px, captures à 390, 1 280 et 1 920 px. Pas vérifié : un vrai compte neuf, les parcours e2e.

## Lot 537 : l'arrivée, seconde note

Relue écran par écran et image par image, l'arrivée ne valait pas encore 9 :

- **La fin** montrait trois fois la même jaquette dans des cartes à moitié vides. « Mes manques » dit maintenant quels tomes manquent, série par série ; jusqu'à six œuvres s'affichent en grand.
- **Une œuvre ajoutée** reste à sa place dans la grille avec sa coche. La recherche la trouve aussi : elle répondait « Aucun titre » pour une œuvre déjà ajoutée.
- **Au chargement du choix**, les icônes apparaissaient puis laissaient des cartes vides.
- **Sur téléphone**, « Suivant » et « Scanner » ne prennent plus une ligne chacun.
- **« X t'invite »** : le formulaire est posé sur un panneau sur grand écran.
- Vérifié : tests du site, parcours simulé filmé, captures à 390, 1 280 et 1 920 px, étapes et vol dans Zen. Puis un vrai compte jetable sur l'instance locale : inscription, choix, ajouts, annulation, fin, lien ouvert par un visiteur, suppression du compte ; la base est revenue à l'état d'avant, sauf une réponse d'IA gardée en cache. Pas vérifié : un ami qui accepte le lien, les parcours e2e.

## Lot 538 : l'ancienne adresse des invitations

Le lot 535 a raccourci l'adresse du lien d'ami (`/ami`) sans garder la première (`/friend-invitation`) : un lien déjà envoyé menait à la page de connexion. Les deux ouvrent maintenant l'invitation, et un test le garde.

## Lot 539 : la porte, des jaquettes en diagonale

Choix du propriétaire (2026-12-31), sur maquettes : « un fond avec pleins de jaquettes en diagonale », en plein cadre, avec « L'application centrale de tes collections ».

- **Les jaquettes** : trente titres connus, les mêmes pour tout le monde, jamais le catalogue de l'instance. Le serveur les prépare en tâche de fond et les réduit (moins de 300 Ko en tout) ; `/api/public/showcase` ne rend que cette liste, et une visite ne déclenche aucun appel extérieur. Celles qui manquent sont dessinées par la page. `SHOWCASE_ENABLED=false` les coupe.
- **Le formulaire** : sur une instance ouverte, un navigateur inconnu arrive sur l'inscription, un navigateur où quelqu'un est déjà entré sur la connexion. Le passage de l'une à l'autre est dans la barre. L'œil montre le mot de passe.
- « Visiter sans compte » devient « Voir le catalogue ». La phrase sur la lecture seule quitte la porte : le bandeau de la visite la dit déjà.
- **Le mouvement** : les jaquettes se posent une fois, puis se lèvent sur le premier écran quand on entre. Rien ne bouge avec « réduire les animations ».
- Vérifié : tests du site et du serveur, écrans simulés de 375 à 2 560 px dans les deux thèmes, contraste mesuré sur les pixels (5,1 au moins), passage filmé dans Chromium, page et pose dans Zen. Pas vérifié : les parcours e2e, un vrai compte, le passage dans Zen.

## Lot 540 : l'arrivée, un tri par glissement

Demande du propriétaire (2026-12-31) : « un espèce de tinder, où on glisse à gauche, à droite ou en haut. On commence avec du très connu et on trouve ensuite des trucs proches ». Prototype validé : l'étagère en bas, ni filtre ni menu en haut, aucune raison affichée.

- **Le tri** (`/?etape=tri`) remplace les étapes par catégorie. À droite « Je l'ai », en haut « Je le veux », à gauche « Pas pour moi » ; souris, doigt, boutons ou flèches. « Revenir » et « Terminer » sont dans l'étagère, une jaquette de l'étagère revient sur la pile d'un clic.
- **Chaque réponse est écrite tout de suite**, l'une après l'autre : on peut partir au milieu. Une réponse refusée rend sa carte et dit pourquoi.
- **Les titres connus** : 213 œuvres (`pages/home/sort/knownWorks.json`), adresses de jaquettes et liens entre elles compris. Une installation neuve, sans catalogue ni clé, a donc de quoi trier. Après cinq cartes, l'ordre suit les réponses.
- **Les proches** : `POST /api/home/close-to` demande à AniList ou à IGDB. Les jeux de société n'ont que les liens de la liste. Rien n'est écrit, et un visiteur ne peut pas l'appeler.
- **Les tomes** sont demandés une fois, à la fin. Une série laissée à « ? » garde son tome 1.
- **La note** quitte la barre d'ajout ; elle reste sur la fiche.
- Vérifié : tests du site et du serveur, écrans à 390, 1 280, 1 920 et 2 560 px avec un compte simulé, passage filmé dans Chromium, glissement dans Zen. Pas vérifié : les parcours e2e (mis à jour, pas joués), un vrai compte neuf, un vrai téléphone, les proches avec les vraies sources.

## Lot 541 : un ami se voit des deux côtés

Signalé par le propriétaire (2026-12-31) : l'ami apparaît sur le nouveau compte, pas sur celui qui invite. Le lien était bien enregistré, mais le profil cachait tout ami dont la page est vide, donc tout compte neuf.

- **Son propre profil** liste tous ses amis, même quand leur page est vide ou fermée.
- **Une page encore vide** s'ouvre pour un ami. Pour les autres, elle répond toujours 404.
- **La page publique** ne change pas : un visiteur n'y voit ni les pages fermées ni les pages vides.

## Lot 542 : l'arrivée reprend où on l'a laissée

Question du propriétaire (2026-12-31) : que se passe-t-il si on quitte l'arrivée au milieu ? Les réponses étaient gardées, mais l'accueil ne rouvrait pas le tri, et les tomes n'étaient plus demandés.

- **L'accueil rouvre le tri** tant qu'on n'a pas cliqué « Terminer », sur n'importe quel appareil : le compte retient `sorting` (V72).
- **« Combien de tomes ? »** demande aussi les séries gardées avant la pause et restées à un tome.
- **Changer ses catégories** depuis les réglages, avec trois œuvres ou plus, n'engage pas ce rappel.
- **Corrigé au passage** : une collection relue pendant le tri comptait deux fois ce qu'on venait de garder.
- Reste ouvert, pour le jour où un serveur de mail est réglé : pas de bouton « Renvoyer », et une invitation d'ami morte entre-temps ne le dit pas.

## Lot 543 : une édition est une édition (S1)

Premier lot de la stratégie du catalogue (`docs/produit/17-strategie-catalogue.md`).

- **« éd. » se lit « édition »** : L'Attaque des Titans (34 tomes) et Fairy Tail (63) ne sont plus coupés en deux.
- **Le bloc ISBN l'emporte sur un éditeur faux** : les tomes 76 et 77 de Kingdom, rangés sous un label vidéo, rejoignent Meian. La règle ne joue que pour des numéros qui suivent exactement la série : une édition spéciale recommence au tome 1 et reste à part.
- **Le numérique est écarté** : « 12-21 » doublait Vinland Saga.
- **Les éditeurs renommés ont leur total** : une édition « Crunchyroll » lit la liste « Kazé / Crunchyroll » (Chainsaw Man, Dandadan).
- **Banc d'essai** : dix séries communes telles que les sources les listaient le 2026-12-31 (`src/test/resources/catalogue-bench/`). Une règle qui perd un tome de One Piece fait échouer la suite.
- La version de la chaîne passe à 5 : les listes gardées sont relues à l'ouverture de chaque série.
- Reste : le tome 21 de Chainsaw Man n'est connu des sources qu'en édition limitée.

## Lot 544 : le tome garde son code et ses champs saisis (S2)

- **Un champ saisi sur un tome est protégé**, comme sur une œuvre : la marque vit sur le tome (V73), une source n'écrit plus par-dessus, et vider le champ le rend à la source. L'export et l'import gardent la marque.
- **Chaque tome reçoit son code et sa date** depuis les recherches déjà gardées en base, sans appel extérieur (`MangaVolumeFacts`, toutes les quinze minutes). Un code que deux tomes partagent n'est donné à aucun. Un tome rangé sans édition ne reçoit rien s'il peut appartenir à plusieurs.
- **Le scan regarde d'abord le catalogue** : code appris, puis tome ou œuvre qui porte ce code, puis les sources. Un ISBN à dix chiffres est lu comme son ISBN à treize.
- `PATCH /api/entities/{id}/variants/{id}` prend `origine` (`source` par défaut, `manuelle` pour une saisie).

## Lot 545 : une œuvre se reconnaît par son identifiant (S3)

- **Même identifiant chez une source** (`malId`, `igdbId`, `bggId`) : même œuvre, quel que soit le titre. Un réimport BGG sous un autre titre ne double plus rien.
- **Même titre, identifiants différents** : deux œuvres. Les deux « Resident Evil 4 » coexistent, et l'année les distingue sous le titre. Renommer une œuvre vers ce titre n'est plus refusé dans ce cas.
- **Sans identifiant**, le titre décide, comme avant.
- La règle vit à un seul endroit (`SourceIds`, `EntityRepository.findSameWork`) : ajout, envies, import BGG, import d'une sauvegarde, recherche. Une clé d'attribut qui finit par « Id » est un identifiant de source.

## Lot 546 : les jeux au niveau du manga (S4)

- **Titre français** des jeux vidéo et des jeux de société : lu chez Wikidata (CC0, sans clé) à partir de l'identifiant IGDB ou BoardGameGeek, en un seul appel par recherche. Mesuré sur le socle : 137 jeux trouvés sur 137, 135 avec un titre français.
- **Date de sortie** des jeux vidéo lue chez IGDB : l'année distingue les deux « Resident Evil 4 ». Les fiches déjà au catalogue la reçoivent par la tâche de fond, comme l'éditeur.
- **Code-barres d'un jeu** : la BnF, puis UPCitemdb (100 questions par jour sans clé) donnent un titre, et la source de la catégorie retrouve l'œuvre. Le code reste sur la fiche : la fois d'après, aucune source n'est appelée.
- Ces trois sources sont **générales** (`core/metadata/general`) : un univers les déclare dans ses sources, et elles s'éteignent une par une comme les autres.
- Une source qui ne fait que compléter (Wikidata) ne rend pas une catégorie « cherchable » à elle seule.
- L'exemplaire garde sa console, comme avant. Une édition « Collector » se note dans l'exemplaire : aucune source ouverte ne la donne de façon sûre.

## Lot 547 : le socle livré avec l'app (S5)

- **751 œuvres courantes** (230 mangas, 323 jeux vidéo, 198 jeux de société) avec leur identifiant, leur titre vendu en France, leur date et leur auteur : `catalogue/known-works.json`. Une installation sans aucune clé les trouve, par le titre français ou par le titre d'origine.
- **Produit par un script, jamais à la main** : `backend/scripts/socle/build_works.py` lit trois listes de titres (relues une à une) et Wikidata (CC0). Chaque identifiant a été contrôlé chez AniList, IGDB et BoardGameGeek : seize romans, portages ou secondes éditions pris pour l'œuvre ont été écartés.
- **Les tomes français** (éditions, numéros, ISBN) viennent de la BnF seule (licence ouverte), avec les règles mêmes de l'app : `catalogue/known-volumes.json`, produit par `KnownVolumesBuilder`. Ils complètent les sources et reconnaissent un livre scanné sans réseau.
- Ce titre français l'emporte sur celui de Wikidata. Ces œuvres passent après les sources et ne s'affichent jamais en double ; éteindre toutes les sources d'une catégorie éteint toujours sa recherche.
- **Panini, Delcourt et Soleil** : plusieurs noms à la BnF, une seule édition. 20th Century Boys passe de 13 tomes sur 22 à 22 sur 22.
- Ce qui vient d'IGDB, de BoardGameGeek ou de Google Books n'est pas livré : leurs conditions ne le permettent pas.

## Lot 548 : la veille du catalogue (S6)

- **Administration** montre, par catégorie, combien d'œuvres répondent aux six questions (identité, titre français, image, édition, total, code-barres). Un nombre incomplet ouvre la liste des œuvres en cause.
- **Une fois par jour**, une fiche qui a perdu une réponse, ou dont le titre vendu en France est un autre, rejoint « Corriger les œuvres » avec sa raison. Validée, elle ne revient pas tant que rien ne change (`catalogue_check`, V74).
- Une question qui n'a pas de sens n'est pas posée : pas de total pour un jeu, ni d'identifiant pour une collection créée à la main.
- Les mangas déjà au catalogue reçoivent leur titre français par la même tâche de fond que les jeux.

## Lot 549 : une collection mêle sources et saisie (S7)

- **Une catégorie créée à la main coche ses sources**, dès sa création ou plus tard : BnF, IGDB, BoardGameGeek, Wikidata, UPCitemdb. Les sources du manga ne se prêtent pas : elles lisent un livre comme le tome d'une série.
- **La BnF devient une source générale** (`BnfRecords`, `BnfWorks`) : films, disques, livres, par titre ou par code-barres. Une notice est un objet tel qu'il a été vendu.
- **Relier à une source** : sur une fiche saisie, on choisit la bonne œuvre, et seuls les champs vides se remplissent. Le rechargement ne relie plus tout seul une fiche sans identifiant, sauf même code-barres. Un identifiant déjà porté par une autre fiche est refusé (409).
- **Liste à cocher** : collée ou lue dans un fichier (titre, numéro, année, code, image), ou un simple nombre. Elle donne son total à ce qu'aucune source ne couvre. L'apporter deux fois n'ajoute rien.
- **Le scan interroge toutes les catégories** : il ne demandait que le manga, et les codes-barres des jeux du lot 546 restaient inatteignables. Un article de boutique dit de quel univers il parle : « Catan Board Game » n'est pas le jeu vidéo Catan.
- Mesuré par un contrat HTTP : dix objets d'une source et dix saisis font un total de vingt, et un rechargement n'écrase aucune saisie.

## Lot 550 : la BD, cinquième univers (S8)

- **Une catégorie « BD »** livrée avec l'app (`comic/`, V75), sans clé : la BnF donne les séries, les albums, leur titre, leur éditeur, leur année et leur code-barres ; Open Library prête les images qui manquent.
- **Une série, pas douze notices** : la BnF a une notice par éditeur, par réédition et par édition de luxe. `ComicSeries` les réunit par titre et par auteur. La liste la plus longue numérote ; une autre ne comble un trou que si elle donne les mêmes titres aux mêmes numéros. Un album numéroté de deux façons garde le numéro le plus donné.
- **Mesuré sur les notices réelles de douze séries** : Thorgal, Largo Winch, Les Tuniques bleues (64), Blake et Mortimer, Gaston, Titeuf, Blacksad, XIII et Lanfeust de Troy n'ont aucun trou.
- **Le total vient tout seul** : ajouter une série met tous ses albums au catalogue, possédés ou non, et une relecture chaque mois apporte les nouveaux. Ce qui est saisi n'est jamais touché.
- **Plusieurs albums en un appel** : `quick-add` accepte `volumesUpTo`, tout ou rien, sans doubler ce qu'on a.
- **Le scan demande la BD avant le manga** : sa source reconnaît un manga et se tait, l'inverse n'est pas vrai.
- **La liste à cocher** est ouverte à la BD, pour les séries que la BnF tient mal.
- **Essayé en direct** sur la copie des données : Blacksad ajouté en 7 s avec ses 7 albums. L'essai a corrigé trois défauts : le titre exact passe en tête de la recherche, un refus « trop rapide » de la BnF est retenté une fois, et un code du socle répond avant les sources (le tome 1 de One Piece revenait de Google Books sous le nom « Romance Dawn », sans numéro).
- **Les codes du socle vont aussi aux tomes déjà là** : la recopie (S2) attendait une relecture à la BnF, qui dépasse son délai sur les longues séries. Mesuré sur la vraie collection : de 0 à 206 tomes sur 213 avec leur ISBN.
- Reste : Astérix après le 26, Tintin (17 albums numérotés sur 24) et Le Chat sont incomplets à la BnF ; des albums n'ont aucune image ; la BnF met parfois plusieurs secondes et refuse les appels trop rapprochés (un par seconde).

## Lot 551 : le socle manga sans série vide

- **252 séries, 6 781 tomes, 6 532 codes-barres** (206 séries et 5 618 tomes au lot 547). Aucune série vide, aucun numéro manquant dans l'édition principale. Le socle compte maintenant 773 œuvres.
- **Les règles ont changé, pas les données** : tout reste produit par `build_works.py` et `KnownVolumesBuilder`. Les mêmes règles servent à la recherche de l'app (`CHAIN_VERSION` 6 : les recherches gardées sont refaites).
- **Un autre nom** : `manga.txt` accepte `| autre nom` et `~ auteur`. « Hajime no Ippo », « Kakegurui » ou « Zatch Bell! » retrouvent la série vendue en France.
- **Ce que la BnF écrit autrement** est lu : récit en un tome sans numéro, saisons et arcs numérotés depuis 1 (« Saison 3 », « Arc Or Et Argent »), titre et sous-titre inversés, numéro dans le titre, tome vendu avec un DVD.
- **Une suite ne prête plus ses codes à sa série mère** : 40 tomes de « The Lost Canvas », « Saintia Shô », « Épisode G » et « Dark Wing » étaient rangés sous « Saint Seiya ». Même défaut pour GTO, Gunnm, Innocent, Shaman King, Rosario + Vampire et Card Captor Sakura. Les suites sont devenues des séries du socle.
- **Une réédition ne se mêle plus à l'ancienne** quand il manque une notice à l'une des deux (Saint Seiya 1997 et 2011, Yuyu Hakusho 1997 et 2021).
- **Un tome dont la BnF n'a pas la notice** (Naruto 20, One Piece 13) est là, sans code-barres : le 19 et le 21 existent.
- **Retirés** : Historie, One Outs et Wolf's Rain, sans édition française à la BnF. « Kurosagi » devient « Kurosagi, livraison de cadavres », la seule œuvre de ce nom vendue en France.
- **Verrou** : `KnownVolumesTest` refuse une série vide, un trou, un code faux ou un code donné à deux livres. Tous les identifiants ont été contrôlés chez AniList.

## Lot 552 : les codes-barres que la BnF n'a pas

- **90 codes de plus, 6 599 sur 6 754 tomes.** Il en reste 155 sans code : 100 tomes de kiosque et 55 introuvables.
- **Le Sudoc, deuxième source** : données de l'Agence bibliographique de l'enseignement supérieur (licence ouverte), lues avec les mêmes règles que la BnF. Seules les notices faites par l'Abes ou la BnF servent, les autres ne sont pas libres. Il ne sert qu'à construire le socle : l'app ne l'interroge pas.
- **Un code n'est cru que s'il a un seul numéro, l'éditeur de l'édition et aucun autre tome.** Entre deux tirages, celui qui suit ses voisins (One Piece 13).
- **Un code faux corrigé** : la BnF range le 25 de « Hunter x Hunter » en deuxième 24. Le 24 et le 25 ont chacun le leur.
- **Lu en plus dans la BnF** (`CHAIN_VERSION` 7) : deuxième ISBN d'une notice quand le premier est celui d'un autre tome (Zipang 30 et 31), sous-titre écrit en `$i` (« Vampire Knight : Mémoires » 8), « Panini France-Génération comics » reconnu comme Panini.
- **Contrepartie** : douze premiers tirages Panini (Lone Wolf & Cub, Épisode G 1) cèdent la place à la réédition, une édition n'ayant qu'un code par tome.
- **Sans code exprès** : les intégrales Hachette de kiosque (Naruto, Fairy Tail, Dragon Ball). Elles n'ont pas d'ISBN, et leur code de presse est le même pour toute la collection.

## Lot 553 : les 55 derniers tomes

- **54 codes de plus, 6 653 sur 6 754 tomes.** Il en reste 101 sans code, tous exprès : les 100 tomes de kiosque, et l'« Oshi no Ko » collector 15, dont le code est celui du tome ordinaire.
- **`scripts/socle/tomes.txt`**, nouvelle liste : 52 codes lus un par un sur la fiche du livre (éditeur, notice, libraire, base de fans), chacun avec son adresse. Elle ne remplit qu'un tome vide ; une clé fausse, un titre inconnu ou une ligne devenue inutile arrête la construction.
- **Code-barres de la notice BnF** (champ 073, `CHAIN_VERSION` 8) lu quand l'ISBN est celui d'un autre tome (Rainbow 4 et 6).
- **Codes faux corrigés** : « My Hero Academia » 1 à 3 et 5 à 7 portaient les codes de « Team Up Mission », « Tokyo Ghoul » 1 celui du roman « Moments », de même Food Wars! 8, The Ancient Magus' Bride 1, Saint Seiya Épisode G 1, L'Attaque des Titans 3, Card Captor Sakura (2018) 6 et 7.

## Lot 554 : une série japonaise trouvée sous son titre français

- **Défaut** : « Natsume Arata no Kekkon » n'avait aucun tome, et la fiche accusait les fournisseurs. La BnF répondait pourtant ses onze notices, toutes rejetées : elles s'appellent « Pour le pire ».
- **Le titre original de la notice (454$t) est lu.** Quand rien ne porte le titre demandé, les tomes sont cherchés sous le nom français de ces notices (`CHAIN_VERSION` 9).
- **Un refus passager de la BnF (429) est redemandé une fois**, comme pour la BD : un seul refus vidait la fiche.
- **La BnF donne aussi le titre français**, en premier : c'est un fait, là où Open Library et Google Books devinent. Mesuré sur quatorze séries : le champ est rempli pour dix d'entre elles (Sawako, Hell's Paradise, Call of the Night).

## Lot 555 : une série trouvée sous tous ses noms

- **Mesure avant de corriger** : 209 mangas populaires hors du socle, 98 seulement avaient des tomes. « Natsume Arata » n'était pas un cas isolé.
- **Tous les titres et tous les auteurs** : quand le titre ne donne rien, ou pas tous les tomes, AniList donne les noms de la série et la BnF les livres de ses auteurs (`BnfSeriesFinder`, trois requêtes au plus, `CHAIN_VERSION` 10). « Houseki no Kuni » est « L'ère des cristaux ».
- **Les deux orthographes de l'auteur à la fois** : « Boy's Abyss » passe de 4 à 18 tomes, signés « Ryou » ou « Ryō ».
- **Une suite ne prend plus les tomes de la série mère** : « Fairy Tail: 100 Years Quest » montrait les 63 de Fairy Tail, « Boruto: Two Blue Vortex » ceux de l'autre Boruto.
- **Un titre français deviné n'est plus cru** s'il ne traduit pas l'original (« Claymore » pour « Angel Densetsu »). Si la BnF ne répond pas, le titre d'origine reste.
- **Un éditeur qui change de nom garde une seule édition** : Delcourt puis Delcourt-Tonkam.
- **Après** : 149 sur 209, et 158 sur les 209 autres, jamais regardées pendant la mise au point des noms. Reste connu : « Hoshi no Samidare » a deux noms à la BnF, un seul est suivi ; « Watamote » n'a aucun nom français chez AniList.

## Lot 556 : 300 séries de plus livrées avec l'app

- **Le socle passe de 252 à 552 mangas, 10 631 tomes, 10 480 codes-barres.** Ce sont les séries populaires trouvées à la BnF par la mesure du lot 555, complétées par le Sudoc : « Coq de combat » a ses 34 tomes là où l'app en trouvait 19.
- **Les tomes livrés s'affichent tout de suite** (`GET /api/metadata/volumes/shipped`). Jusque-là, même une série livrée attendait les sources, de 3 à 56 secondes. Leur réponse arrive ensuite, avec les jaquettes ; un tome coché entre-temps le reste.
- **Un homonyme ne reçoit plus les tomes d'un autre** : « Veil » et « Doubt » sont deux mangas chacun, l'auteur les sépare.
- **Un même éditeur, une seule édition** : IDP est la société de Meian, « Noeve » est Noeve Grafx, « Groupe Delcourt » est Delcourt. « Grand Blue » était coupé en deux.
- **Un numéro aberrant est écarté** : la BnF note un tome 115 de « Reincarnated as a Sword » après le 17, l'app montrait 98 trous.
- **Les romans sont retirés** des éditions d'« Overlord », de « Spice & Wolf » et des « Carnets de l'apothicaire » (Ofelbe, Lumen).
- **Écartées** : sept séries dont les sources n'ont que des bouts, ou que l'on ne sait pas séparer de leurs suites (« Scum's Wish », « Baki the Grappler », « Hidamari ga Kikoeru »).
- **Limites** : 151 tomes sans code, dont celui de « Magical Girl of the End » 3 (la BnF lui donne celui de « Prisonnier Riku » 3). Quelques séries livrées sont plus courtes que la réponse en direct, qui les complète (« Hinamatsuri » : 6 livrés, puis 17).

## Lot 557 : jeux vidéo et jeux de société trouvés sous leur nom français

- **Mesure avant de corriger** : sur 237 jeux vidéo courants cherchés par leur titre français, 139 n'étaient pas dans la réponse. Cause : la recherche d'IGDB ignore les noms traduits, et ne donne même pas « Diablo » ou « SimCity » dans ses dix réponses.
- **IGDB est aussi interrogé par nom exact** (nom, noms traduits), le plus connu d'abord, à côté de sa recherche. Une des deux réponses suffit, et un refus passager est redemandé.
- **Wikidata cherche le nom français** quand aucune source ne l'a donné, accents et ponctuation facultatifs (« South Park : Le Bâton de la vérité »). Vaut aussi pour les jeux de société.
- **Après** : 220 sur 237 par les seules sources, au lieu de 98. La liste livrée donne le reste.
- **Le socle passe de 323 à 1 125 jeux vidéo et de 198 à 684 jeux de société.** Titres tapés à la main, le reste lu sur Wikidata ; IGDB et BoardGameGeek n'ont servi qu'au contrôle des numéros. Deux éditions secondaires livrées par erreur (« Inside », « Resident Evil 7 ») ont laissé la place au vrai jeu.
- **Une panne n'est plus gardée comme « rien trouvé »** : BoardGameGeek refuse pendant une minute celui qui demande trop vite, et l'app retenait quinze minutes une réponse vide. Sans ce refus, 37 titres français sur 40 viennent de BoardGameGeek, et les trois autres de la liste livrée.
- **La fiche d'un jeu trouvé par son nom français reçoit sa jaquette** d'IGDB.
- **Limites** : 177 jeux de société livrés n'ont pas d'année (Wikidata ne la donne pas). Wikidata échange les deux suites de « Phoenix Wright » : le socle a les bons noms.

## Lot 558 : des jaquettes dans la recherche des jeux

- **Défaut vu à l'écran** : aucun jeu de société n'avait sa boîte dans la recherche, et un jeu vidéo connu de la seule liste livrée non plus. BoardGameGeek ne donne pas d'image quand on cherche.
- **Une seule question pour tous les résultats sans image** (`MetadataProvider.covers`), vingt jeux à la fois chez BoardGameGeek, cinquante chez IGDB. Gardée un jour.
- **Jamais bloquante** : deux secondes au plus, et une source muette laisse la tuile telle quelle.
- **Mesuré** : 390 jaquettes sur 397 résultats, réponse en 0,7 à 0,9 s (médiane), aucun refus de BoardGameGeek sur 25 recherches à la suite.

## Lot 559 : 324 séries de BD livrées avec l'app

- **324 séries, 4 960 albums, 6 742 codes-barres** (`catalogue/known-comics.json`, produit par `KnownComicsBuilder`). Séries choisies à la main (`bd.txt`), numéros, titres et codes lus à la BnF ; les albums qu'elle numérote mal ou oublie sont corrigés dans `albums.txt`. Wikipédia n'a servi qu'au contrôle.
- **Les albums livrés s'affichent tout de suite** (`GET /api/comics/albums/shipped`) : les 30 de « XIII » en trois secondes, même quand la BnF en met douze. Sa réponse complète ensuite.
- **Lecture de la BnF corrigée par cause**, donc aussi pour les séries non livrées : une série coupée en plusieurs notices, « & » et « et », les ajouts entre crochets du catalogueur, un sous-titre répété pris pour le titre, les DVD pris pour des albums, une série homonyme d'un album (« Kriss de Valnor » dans « Thorgal »), un nom plus long sur les vieux tirages (« Les aventures de Buck Danny »).
- **Une panne de la BnF n'est plus lue comme « aucune BD »** : la recherche redemande au lieu de retenir une réponse vide.
- **Le titre exact passe devant**, pour toutes les catégories : « Louve » était septième, derrière « Petite Louve ».
- **Des jaquettes dans la recherche** : 245 séries sur 324 montrent celle d'un de leurs albums, sans question de plus.
- **Aucun code d'un autre livre** : un titre courant ramenait des romans (« Le Banquet », « Le Cheval de Troie », les romans de Largo Winch et de Nestor Burma). Il faut maintenant le nom de la série, son éditeur ou son auteur. Les 21 codes que la BnF donne à deux livres sont retirés des deux.
- **Limites** : 230 albums sans code, surtout dans les vieilles séries (Ric Hochet, Buck Danny, Achille Talon). L'année d'une série est celle du plus ancien tirage connu de la BnF, parfois après la vraie (« XIII » : 1991). Les 25 premiers « Tanguy et Laverdure » manquent, et une trentaine de séries que la BnF range trop mal sont écartées (« Batman », « Mickey », « Sandman », « Bécassine »).

## Lot 560 : un code-barres pour chaque album de BD livré

- **Plus aucun album sans code** : 324 séries, 4 987 albums, 7 031 codes-barres, tous différents. Il en manquait 230.
- **289 codes relevés un par un** dans `scripts/socle/codes.txt`, chacun avec la page où il a été lu : Sudoc, catalogues suisses RERO et swisscovery, BnF, pages de libraires, Wikipédia pour un seul (« Chlorophylle » 11). Aucun n'est déduit de ses voisins. 168 sont aussi connus d'Open Library, qui ne les contredit pas ; elle n'a servi qu'au contrôle.
- **Une ligne relevée tranche** quand la BnF donne un code à deux albums (« Garfield » 49 et 51), et « -978… » retire un code mal placé. Une ligne fausse, ou devenue inutile, arrête la construction.
- **Codes faux retirés** : ceux des intégrales, que la BnF range sous un album (« Barbe-Rouge », « Achille Talon », « Ric Hochet », « Blueberry »). La règle vaut aussi pour les séries non livrées. « Les Combats d'Agrippine » ne donne plus son code à « Agrippine ».
- **Les codes contrôlés restent** quand la BnF répond en direct : elle remettait les siens à leur place.
- **Tif et Tondu** : 45 vrais albums, au lieu des 13 tomes de l'intégrale.
- **Cinq albums retirés, jamais parus ou à paraître** : « Le Vagabond des limbes » 32 (seules ses planches existent), « Alix » 46, « Jhen » 21, « Seuls » 17, « L'Épervier » 11. Dix titres corrigés.
- **L'année d'un livre** n'est plus celle où l'éditeur a changé d'adresse (« Dupuis, 1966 -, 1985 »).
- **Limites** : les codes des vieux albums sont souvent ceux d'un tirage récent, le premier n'en avait pas. Un album réédité depuis le relevé peut avoir un code de plus. Sept albums n'ont plus d'année, ou ont celle d'une réédition.
