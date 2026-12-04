# Architecture de l'information

Les mots, les états, les espaces et les adresses de la cible. Ce fichier dit *comment c'est rangé* ; [01 - Expérience cible](01-experience-cible.md) dit pourquoi, et [03 - Carte des écrans](03-carte-des-ecrans.md) décrit chaque écran.

## Les mots

Un mot par chose, le même sur tous les écrans (proposition [A-05](../06-ameliorations.md)).

| Mot affiché | Ce que c'est |
|---|---|
| **Objet** | Ce qu'on possède ou qu'on veut : un tome, un jeu, une boîte |
| **Série** | Une suite numérotée d'objets |
| **Catégorie** | Manga, jeu vidéo, jeu de société, et celles qu'on crée. Leur nombre n'est pas fixé |
| **Salle** | Une catégorie, vue dans Collection : ses étagères |
| **Édition** | La version publiée d'un objet : éditeur, format, plateforme |
| **Collection** | Ce qui est chez toi. Propre à chaque compte |
| **Catalogue de l'installation** | Tout ce que l'installation connaît. Commun à tous les comptes |
| **Envie** | Ce que tu as mis de côté pour plus tard |
| **Sortie** | La parution datée d'un objet |
| **Enveloppe** | Ce que tu te donnes à dépenser dans le mois |
| **Annonce** | Une offre d'occasion que l'app lit pour toi |

Le code garde ses identifiants (`entity`, `type`) : seuls les textes lus changent.

## Trois natures d'objet

Les règles s'attachent à la **nature**, jamais à la catégorie (règle 6). Une catégorie nouvelle choisit sa nature et hérite de tout.

| Nature | Exemple | Ce qui se compte | Sa fiche |
|---|---|---|---|
| **Série** | Frieren, 14 tomes | les tomes chez toi, le prochain | le fil de la série, l'intention, les sorties |
| **Objet unique** | Hades | rien : on l'a ou on le veut | la jaquette, le rang, l'édition |
| **Objet à extensions** | Terraforming Mars | le jeu, puis ses extensions | le jeu et « ses extensions », sans notion de complet |

Les œuvres liées (suite, hors-série, adaptation) ne sont jamais des manquants : elles sont montrées « Autour ».

## Les états d'un objet

Un état se lit sur l'objet, sans étiquette ni légende (règle 3).

| État | Sens | Sur une jaquette | Sur un dos |
|---|---|---|---|
| **Chez toi** | possédé | pleine | la tranche de la jaquette |
| **Sorti, pas encore chez toi** | paru, dans une série que tu continues | contour en tirets, deux mots | contour en tirets |
| **Le prochain** | le premier tome qui te manque | — | contour en tirets |
| **Mis de côté** | une envie | contour plein | contour plein |
| **Annoncé** | pas encore paru | grise, la date dessous | — |
| **Manquant** | paru, pas chez toi, pas demandé | — | un filet |
| **Une idée** | proposée d'après ton classement | pleine, deux mots | — |

Un dos manquant n'apparaît que pour une série que tu continues, et pour trois tomes au plus : le reste est replié.

**À trancher** : un état « commandé » (acheté, pas encore arrivé). Les maquettes le proposent comme un geste des Sorties (« Je l'ai précommandé ») ; voir [14 - Questions ouvertes](../14-questions-ouvertes.md).

## L'intention sur une série

C'est la seule chose que l'app demande (proposition A-19). L'état existe déjà : *Je continue* est l'actuel « En cours », *En pause* l'actuel « En pause », *Telle quelle* l'actuel « Abandonnée ». La cible change sa valeur de départ, ses mots et ce qu'il fait montrer.

| | Je continue | En pause | Telle quelle |
|---|---|---|---|
| Compte dans « sorties qui t'attendent » | oui | non | non |
| Son prochain tome dans À acheter | oui, dans « La suite de tes séries » | replié, hors du total | non |
| Ses sorties sur la frise | oui | en retrait | non |
| Ses dos manquants sur l'étagère | le prochain, puis deux filets | aucun | aucun |
| Sa fiche | « 13 tomes chez toi » et le prochain | « En pause » et un geste pour reprendre | montrée comme un objet |

Par défaut : *Je continue* si tu as le dernier tome sorti, ou si tu en as ajouté un depuis six mois ; *Telle quelle* sinon. *En pause* ne se choisit qu'à la main.

Un piège de mots, vu sur la fiche actuelle : « En pause » y désigne à la fois la parution de la série et le choix du collectionneur. La cible réserve la première personne au collectionneur (« Je continue », « Je fais une pause », « Je la garde telle quelle ») et dit « Parution en pause » pour la série.

## Les espaces

Cinq destinations dans la barre. Chacune répond à une question et porte **un** chiffre.

| Espace | Rythme | La question | Son chiffre |
|---|---|---|---|
| **Accueil** | la semaine | Quoi de neuf ? Qu'est-ce que j'ai ? | les sorties qui t'attendent ; à défaut, le nombre d'objets |
| **Collection** | à la demande | Où est-il ? Comment je range ? | le nombre d'objets chez toi |
| **Sorties** | la semaine | Qu'est-ce qui sort ? | le compte à rebours de la prochaine |
| **À acheter** | le mois | Qu'est-ce que j'achète maintenant ? | ce qu'il reste de l'enveloppe |
| **Partager** | rare | Qu'est-ce que je montre ? | l'état du lien, en un mot |

Hors de la barre :

| Espace | Comment on y arrive |
|---|---|
| **Palette** | Ctrl K, le champ de la barre, le bouton central du téléphone. Partout |
| **Fiche** | depuis un volet, depuis la palette |
| **Outils** : Analyser une annonce, En boutique, Premiers pas | depuis À acheter, la palette, un compte neuf |
| **Profil** | l'avatar |
| **Administration** | son bouton dans la barre, visible de qui administre (inchangé) |
| **Page publique** | le lien qu'on a partagé ; sans compte |

## Les règles de navigation

1. **Un parent par écran.** Un écran secondaire a un seul retour, et il le nomme (« ← À acheter »).
2. **Choisir n'emmène nulle part.** Le volet s'ouvre sur place. Ouvrir la fiche est un second geste.
3. **Une vue n'est pas une page.** Étagères, Classement et Liste partagent l'adresse de Collection ; un paramètre dit la vue.
4. **Le retour ferme avant de quitter.** Le bouton retour (téléphone, navigateur) ferme le volet, la palette ou la sélection, puis seulement change d'écran.
5. **La barre ne gagne rien.** Cinq destinations, le champ de la palette, et les quatre accès qu'elle a déjà (thème, administration, sortie, profil). Rien ne s'y ajoute.
6. **Un compteur ne compte que ce qui se traite.** L'onglet Sorties compte ce qui est sorti et pas encore chez toi, rien d'autre.
7. **Une adresse retirée redirige.** Aucun lien enregistré ne casse.

## Les entrées et les sorties de l'app

| On entre par | On arrive sur |
|---|---|
| L'icône de l'app installée | Accueil |
| Un raccourci de l'app installée (« Scanner », « Chercher ») | En boutique, la palette (proposition N-12) |
| Une invitation | la création du compte, puis l'Accueil vide et ses trois portes |
| Un lien partagé | la page publique, sans compte |
| Plus tard : une notification de sortie | Sorties (proposition N-04) |

| On sort vers | Depuis |
|---|---|
| Une recherche d'occasion chez un marchand, déjà remplie | le volet, la fiche, la barre d'actions (proposition D-03) |
| Son agenda, par l'abonnement qui existe déjà | Sorties |
| Un fichier d'export | Profil |
| Le lien copié | Partager |

## Les adresses

Trente adresses aujourd'hui (`iozycore/web/src/app/App.tsx`), quatorze dans la cible. Les adresses gardées ne changent pas de nom : une adresse déjà publique reste telle quelle.

| Adresse cible | Écran | Adresses qui y redirigent |
|---|---|---|
| `/` | Accueil | — |
| `/collection` | Collection. Paramètres : `vue`, `categorie`, `q` | `/collection/:id`, `/tier-lists`, `/tier-lists/general/:id`, `/tier-lists/:id`, `/stats`, `/add` |
| `/entity/:id` | Fiche | — |
| `/releases` | Sorties | — |
| `/to-buy` | À acheter | — |
| `/to-buy/analyse` | Analyser une annonce. Paramètre : `id` | `/purchase-analysis`, `/purchase-analysis/history`, `/purchase-analysis/history/:id` |
| `/scan` | En boutique | — |
| `/import` (nouvelle) | Premiers pas | `/import-photo`, `/import-bgg`, `/profile/import` |
| `/share` | Partager | — |
| `/public/share/:token` | Page publique | — |
| `/profile` | Profil | — |
| `/administration` | Administration. Paramètre : `vue` | `/administration/comptes`, `/administration/tags`, `/editions`, `/types` |
| `/types/new`, `/types/:id/edit` | Le formulaire d'une catégorie | — |

Retirée sans remplaçante : `/apercu` (outil de développement).

Le compte : dix-sept adresses fusionnées ou retirées, une créée. Le volet et la palette n'ont pas d'adresse à eux : ils s'ouvrent par un paramètre de l'écran où l'on est, pour qu'un lien copié rouvre la même chose.

## Ce qui n'a pas été vérifié

- Les redirections sont une proposition : aucune n'a été écrite.
- La vue « Classement » remplace trois écrans de classement, dont les listes personnelles. Les maquettes couvrent le classement général par catégorie ; la place des listes personnelles reste à dessiner (voir [Évaluation](../revision/03-evaluation-de-la-cible.md)).
