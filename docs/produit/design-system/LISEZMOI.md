# Système de design de la cible

Ce que les maquettes ont fixé, pour que les écrans se ressemblent sans se copier. Ce fichier **ne remplace pas la charte** : la charte Iozy (couleurs, polices, boutons, verre) reste décrite dans [`docs/CHARTE.md`](../../CHARTE.md) et vit dans `iozycore/web/src/common/theme/charte/`. Il décrit ce que la cible ajoute au-dessus, et les règles d'usage.

Tout ce qui suit existe dans le kit des maquettes : [`maquettes/kit/kit.css`](../maquettes/kit/kit.css) (classes `m-*` et `t-*`) et [`maquettes/kit/kit.js`](../maquettes/kit/kit.js). Les classes `iozy-*` viennent de la charte, copiée telle quelle le 2026-12-03.

**Ce kit n'est pas du code d'app.** Il sert à dessiner. À la construction, chaque pièce se réécrit dans l'app, avec ses tests.

## Les principes

Les six règles de l'[expérience cible](../vision/01-experience-cible.md) deviennent six règles de dessin.

| Règle | Ce que le dessin en fait |
|---|---|
| Le prochain, pas le reste | **Un seul aplat par écran**, pour un seul chiffre qui se traite maintenant. Jamais un total d'arriéré |
| Choisir, puis agir | Un appui **choisit** (contour, fond qui s'assombrit autour). L'action est dans le volet ou la barre du bas, toujours au même endroit |
| L'objet d'abord | L'état se lit sur la jaquette ou le dos. **Aucune étiquette d'état par élément, aucune légende** |
| Zéro saisie | Les champs sont rares. Un réglage est une bascule ou un choix entre deux ou trois mots |
| Un secours, et il se dit | Un bandeau d'une phrase dit sur quoi l'écran tourne. L'écran reste utilisable |
| La nature, pas l'univers | Une couleur par catégorie sert à **repérer une salle**, jamais à changer une règle |

Trois règles de forme s'y ajoutent, tirées des choix du propriétaire :

1. **La couleur vient de la jaquette.** L'aplat, le bouton principal et le fond flou de l'écran prennent le ton de la jaquette du moment. Sans jaquette, l'accent de la charte.
2. **L'aplat pour le chiffre, le verre pour les commandes.** La barre, la palette, la barre d'actions et les boutons secondaires sont en verre. Rien d'autre n'est coloré.
3. **Pas de bord net autour des objets.** Les jaquettes sont posées bord à bord (le mur) ou debout sur une planche (l'étagère). Pas de carte, pas de cadre.

## Les couleurs

Les rôles de la charte ne changent pas (fond, surfaces, textes, accent, succès, avertissement, erreur, lignes, verre) : voir la table de [`docs/CHARTE.md`](../../CHARTE.md). La cible n'ajoute que trois groupes.

| Groupe | Variables | Rôle | D'où |
|---|---|---|---|
| **Les tons de la jaquette** | `--teinte-vive`, `--teinte-encre`, `--teinte-sombre` | L'aplat et le bouton principal (vive), ce qui s'écrit dessus (encre), le fond flou (sombre) | Existent déjà dans l'app ; calculés par jaquette et par thème |
| **La couleur d'une catégorie** | `--u-manga`, `--u-game`, `--u-board` | La planche d'une étagère, une barre de répartition. Jamais du texte courant | Une par catégorie, une valeur par thème. Une catégorie nouvelle prend sa couleur dans sa fiche de catégorie |
| **La couleur d'un rang** | `--rang-S` à `--rang-F` | La lettre d'un classement | Reprend les tons de la charte (erreur, accent, avertissement, succès…) |

Règles d'usage :

- **Un écran, un aplat.** Deux blocs de couleur sur le même écran se disputent le regard : le second devient une ligne.
- **L'état d'un objet ne passe pas par une couleur nouvelle.** Il passe par la forme : plein, contour, tirets, filet, gris (voir « Les états d'un objet »).
- **Le rouge ne crie pas.** Une action qui détruit se dit par un fond teinté (`danger-tint`) et un texte, jamais par un bouton rouge plein en premier choix.
- **Contraste.** Les paires de la charte tiennent AA, contrôlées par `npm run check:contrast` dans l'app (non relancé pour la révision : la charte n'a pas changé). Les tons des 41 jaquettes du jeu d'essai ont été **calculés** : l'encre sur l'aplat et le ton écrit sur le fond de page font au moins **6,3:1 en clair et 7,8:1 en sombre** (seuil AA : 4,5:1).
- **Non vérifié** : le texte blanc posé sur une jaquette (les deux mots d'une grande tuile du mur) repose sur un dégradé sombre, pas sur un calcul. À mesurer à la construction, avec la pire jaquette claire.

## La typographie

Deux polices, celles de la charte : **Space Grotesk** pour les titres et les chiffres, **Inter** pour le reste. Une seule échelle, sept tailles.

| Classe | Taille | Sert à |
|---|---|---|
| `t-mention` | 12 px | Une précision, une source |
| `t-secondaire` | 14 px | Le détail d'une ligne, une aide |
| `t-corps` | 16 px | Le texte courant |
| `t-section` | 20 px, gras | Le titre d'une section ; la phrase d'un aplat |
| `t-bloc` | 28 px, gras | Le titre d'un bloc ; le chiffre d'une ligne |
| `t-outil` | 48 px, gras (36 px sur téléphone) | Le titre d'une page outil ; une réponse en grand (« Tu l'as. ») |
| `m-aplat__chiffre` | 104 à 168 px (88 px sur téléphone) | **Le** chiffre de l'écran |
| `m-aplat__mot` | 76 px (56 px sur téléphone) | Un mot à la place du chiffre : « Ouvert. », « À jour. », « À toi. » |
| `t-sur` | 11 px, capitales espacées | Le mot au-dessus d'un chiffre (« Cette semaine ») |

Règles :

- **Un zéro ne s'écrit jamais en grand.** Quand le chiffre vaut zéro, l'aplat porte un mot (`m-aplat__mot`). Règle trouvée en relisant les maquettes : voir l'[évaluation](../revision/03-evaluation-de-la-cible.md).
- **Un chiffre dit ce qu'il couvre** (A-28) : « ≈ 1 074 € », puis « Prix connu pour 132 objets sur 145 ». Le signe ≈ accompagne tout chiffre estimé.
- Les chiffres alignés en colonne utilisent des chiffres à chasse fixe (`t-chiffres`).
- Le texte **tutoie**, dit ce qui est vrai et calculé, et ne dépasse pas deux lignes sous un chiffre.

## L'espace et les grilles

| | Ordinateur (1 024 px et plus) | Téléphone et tablette (moins de 1 024 px) |
|---|---|---|
| Largeur de page | `min(100 % − 64 px, 1 600 px)` | `100 % − 24 px` |
| **Destination** | Une colonne de 400 px (le chiffre, puis ses lignes), 56 px, puis les objets | Une seule colonne : le chiffre en haut, les objets dessous |
| **Outil** | Une colonne de 760 px au plus, centrée | Pleine largeur |
| Entre deux blocs | 28 px dans une colonne, 44 px entre deux groupes d'objets | 16 à 20 px |
| Bas de page | 96 px libres | 120 px libres, pour la capsule du pouce |

Un seul point de bascule : **1 024 px**. Dessous, la barre du haut laisse ses destinations à la capsule du bas. La tablette garde la forme du téléphone, avec un mur plus large.

**Le mur** (Accueil) compte ses colonnes selon la largeur, et son nombre de tuiles ferme toujours la dernière rangée :

| Largeur | Colonnes | Avec peu d'objets |
|---|---|---|
| 1 200 px et plus | 7 | 5 |
| 1 024 à 1 199 px | 6 | 5 |
| Tablette (700 à 1 023 px) | 5 | 4 |
| Téléphone | 3 | 2 |

Au-delà de 1 600 px la page ne s'élargit plus : les marges grandissent, pas le nombre de colonnes.

Deux tuiles d'une même œuvre ne se touchent jamais : côte à côte, la jaquette d'une série et celle d'un de ses tomes se lisent comme un doublon. Le tome se place à une demi-longueur de mur de sa série ; une série qui porte une grande tuile n'a pas de tuile de tome. « Peu d'objets » veut dire moins de trente tuiles (un réglage).

## Les composants

Chaque composant a une planche dans la [galerie](../maquettes/index.html), domaine « Structure », et vit dans au moins un écran en haute fidélité.

### Les pièces de la page

| Composant | Classe | Rôle | Règle |
|---|---|---|---|
| **Aplat** | `m-aplat` | Le chiffre de l'écran, sa phrase, un détail | Un par écran. Cliquable quand il mène quelque part |
| **Lignes** | `m-ligne` | Sous l'aplat : un chiffre, quelques mots, une entrée | Trois au plus sur une destination |
| **Section** | `m-section` | Un titre, et au plus une sortie à droite | Pas de sous-titre décoratif |
| **Rang** | `m-rang` | Une vignette, un titre, un fait, un chiffre | La ligne entière se choisit ; le geste n'est pas sur la ligne |
| **Table** | `m-table` | La vue Liste, pour qui veut des lignes | Les colonnes secondaires disparaissent sur téléphone |
| **Barres** | `m-barres`, `m-jauge` | Une part d'un tout, avec son chiffre | Toujours le chiffre écrit à côté de la barre |

### Les objets

| Composant | Classe | Rôle | Règle |
|---|---|---|---|
| **Jaquette** | `m-jaquette` | L'image d'un objet | Angles presque droits ; l'ombre prend le ton de l'objet |
| **Mur** | `m-mur`, `m-tuile` | Toute la collection, bord à bord | Jamais de trou ; quatre grandes tuiles au plus portent deux mots |
| **Étagère** | `m-etagere`, `m-face`, `m-dos` | Une série : sa jaquette de face, puis ses dos | Le dos montre une tranche de la vraie jaquette |
| **Secours d'image** | (fonction `secours` du kit) | Un objet sans jaquette | Le titre en grand sur le ton de la catégorie : jamais une fausse image |

### Choisir et agir

| Composant | Classe | Rôle | Règle |
|---|---|---|---|
| **Volet** | `m-volet` | Ce qu'on a choisi, et ce qu'on peut en faire | Sur ordinateur il **prend la place de la colonne** : rien ne recouvre les objets. Sur téléphone, une feuille qui monte |
| **Barre d'actions** | `m-actions` | Apparaît dès que plusieurs choses sont choisies | En bas, au centre, toujours au même endroit. Elle dit le compte, puis trois gestes au plus |
| **Message et retour** | `m-toast` | Dit ce qui vient d'être écrit | Avec « Annuler » dès que le geste a écrit quelque chose ; au même endroit que la barre d'actions |
| **Palette** | `m-palette` | Chercher, savoir, ajouter | Le champ est en haut sur ordinateur, **en bas sur téléphone** (sous le pouce) |
| **Coche** | `m-coche` | La marque d'un choix sur une jaquette | Dans le ton de l'écran |

### Dire, régler

| Composant | Classe | Rôle | Règle |
|---|---|---|---|
| **Avis** | `m-avis` (`--ok`, `--attention`, `--erreur`) | Un fait, sa cause, quoi faire | Trois parties, dans cet ordre. Un geste au plus, à droite |
| **Bandeau de secours** | `m-bandeau` | Dit que l'écran tourne sur un secours | Une phrase, en haut, en verre. Jamais bloquant |
| **Bouton** | `iozy-btn` + `m-btn--primaire`, `--verre`, `--discret` | Un geste | **Un seul bouton principal par écran ou par volet** |
| **Choix de vue** | `m-segment` | Deux à quatre vues d'un même contenu | La vue courante est pleine, à l'encre du thème |
| **Bascule** | `m-bascule` | Oui ou non | Dit par sa place et sa couleur ; le libellé est à gauche |
| **Réglage** | `m-reglage` | Ce que c'est, ce que ça fait, sa commande | Ce qui se déplie s'ouvre sous la ligne, pas dans une fenêtre |
| **Champ** | `m-champ`, `iozy-field` | Une saisie | Avec son libellé visible, jamais un simple texte d'exemple |
| **Étapes** | `m-etapes` | Une tâche longue : fait, en cours, à venir | Dit qu'on peut quitter la page |
| **Dépôt** | `m-depot` | Où poser un fichier ou une photo | Contour en tirets dans le ton de l'écran |
| **Squelette** | `m-squelette` | Ce qui arrive | Prend la place exacte de ce qui va venir |
| **Place vide** | `m-vide` | Rien encore | Dit ce qui la remplira, et propose le geste |
| **Zone de danger** | `m-danger` | Ce qui détruit | Fond teinté, deux temps, ce qui est perdu et ce qui reste |

## Les états d'un objet

Un objet dit son état par sa forme. La même forme veut dire la même chose sur le mur, l'étagère, la frise et la fiche.

| État | Sur un dos | Sur une tuile ou une jaquette |
|---|---|---|
| **Chez toi** | Une tranche de la jaquette | La jaquette, au naturel |
| **Le prochain** (celui à prendre maintenant) | Contour en **tirets**, dans le ton | — |
| **Sorti, pas encore chez toi** | Contour en tirets | Un cadre en tirets **dans** la jaquette, et deux mots sur une grande tuile |
| **Mis de côté** (une envie) | Contour **plein**, dans le ton | Contour plein |
| **Manquant** | Un filet, presque vide | — (ce qui manque ne se montre pas sur le mur) |
| **Annoncé** | Un filet plus pâle | La jaquette en **gris**, la date dessous |
| **Choisi** | Remonte de 10 px, contour | Contour dans le ton ; le reste s'assombrit |

Limite connue : tirets, plein et filet se distinguent par la forme, donc sans la couleur. Le gris d'« annoncé » se double toujours d'une date écrite.

## Les états d'un écran

Chaque écran dessiné couvre ceux de ces états qui le concernent. La table écran par écran est dans [`maquettes/LISEZMOI.md`](../maquettes/LISEZMOI.md).

| État | Forme | Mots |
|---|---|---|
| **Premier usage** | L'aplat porte un mot (« À toi. »), puis trois portes et le catalogue de l'installation | Jamais « aucun résultat » |
| **Vide** | L'aplat porte un mot (« À jour. »), et l'écran propose autre chose (quelques idées) | Dit pourquoi c'est vide |
| **Chargement** | Squelettes à la place exacte | Aucun mot |
| **Traitement long** | Les étapes ; la page peut être quittée | « Tu peux quitter cette page » |
| **Réussite** | Le message du bas, avec « Annuler » | Dit ce qui a été écrit, avec le nom de l'objet |
| **Erreur** | Un avis : le fait, la cause, quoi faire | Pas de code, pas de mot technique |
| **Avertissement** | Un avis teinté ; rien n'est bloqué | « Ce choix dépasse ton enveloppe. Rien ne t'empêche de tout prendre » |
| **Secours** | Le bandeau du haut | « Hors ligne. Les réponses viennent de ta copie de poche, à jour à 14 h 05 » |
| **Donnée incomplète** | Le chiffre dit ce qu'il couvre | « Prix connu pour 132 objets sur 145 » |
| **Grand volume** | Salles repliées, index, dos compacts, vue Liste | — |
| **Suppression** | Deux temps ; ce qui est perdu, ce qui reste ; un retour pendant un délai | « Pendant 7 jours, te reconnecter suffit à tout rétablir » |
| **Reprise** | Un avis en tête de l'outil | « Ton import t'attend. Ce qui est fait est gardé » |
| **Sans droit** | La commande n'est pas montrée ; une ligne dit qui s'en charge | « C'est Camille qui s'en charge » |

## Les états d'une commande

Repris de la charte, sans exception.

| État | Forme |
|---|---|
| Repos | Verre, ou ton de l'écran pour le bouton principal |
| Survol | La luminosité change. **Jamais un geste qui n'existe qu'au survol** |
| Pression | La surface se rétracte de 2 % |
| Focus clavier | 2 px d'accent, décalés de 2 px, sur `:focus-visible` seulement |
| Choisi, courant | Plein, à l'encre du thème (`aria-pressed`, `aria-current`) |
| Désactivé | Surface 2 et texte discret, avec la raison écrite à côté (« encore 3 caractères ») |
| En cours | L'icône tourne ; le libellé ne change pas de largeur |

## Le mouvement

| Quoi | Durée | Courbe |
|---|---|---|
| Un dos ou une jaquette qui remonte | 220 à 280 ms | sortie douce (`cubic-bezier(0.2, 0.8, 0.2, 1)`) |
| Le volet, la barre d'actions, le message | 240 à 280 ms | la même |
| La palette | 180 ms | fondu |
| Le ton de l'écran qui change | 700 ms | — |
| Un squelette | 1,6 s, en boucle | — |

Le mouvement **dit d'où vient une chose** (le volet arrive du côté où il reste, la feuille monte du bas). Il ne décore pas. Sous `prefers-reduced-motion`, la charte coupe les animations et les transitions ; les maquettes en héritent.

## L'accessibilité

| Sujet | Ce que la cible prévoit | État |
|---|---|---|
| Contraste des textes | AA partout (4,5:1) | Charte : contrôlée par script dans l'app. Tons des jaquettes du jeu d'essai : calculés, 6,3:1 au moins |
| Texte sur une jaquette | Un dégradé sombre sous les deux mots d'une grande tuile | **Non mesuré** |
| État sans la couleur | La forme porte l'état (tirets, plein, filet), le gris se double d'une date | Dessiné |
| Clavier | Tout ce qui s'appuie est un vrai bouton ou un vrai lien. Palette : Ctrl K, ↑ ↓, Entrée, Ctrl Entrée, Échap | Joué dans le prototype. **L'ordre de tabulation et le piège de focus du volet et de la palette ne sont pas faits dans les maquettes** : à écrire dans l'app |
| Sélection par plage | Maj + clic sur ordinateur | Joué dans le prototype. Sur téléphone, on choisit dos par dos : le glissement du doigt n'a pas été essayé |
| Taille des cibles | 44 px de haut pour les commandes. Sous un doigt, les petits boutons de ligne passent de 36 à 44 px. Un dos numéroté fait au moins 24 px de large | Dessiné. Les dos de l'étagère de Collection (5 à 15 px) **ne sont pas des cibles au doigt** : sur téléphone, l'appui prend la série |
| Lecteur d'écran | Les groupes de choix sont annoncés (`radiogroup`, `aria-pressed`), la barre d'actions est une barre d'outils nommée, chaque jaquette porte le titre de l'objet comme texte de remplacement | Écrit dans le kit. **Aucun essai avec un lecteur d'écran** |
| Zoom du texte | La page tient à 200 % | **Non vérifié** |
| Mouvement | Coupé sous `prefers-reduced-motion` | Hérité de la charte |

## Les contextes

| Contexte | Ce qui change | Planche à voir |
|---|---|---|
| **Ordinateur**, 1 280 à 1 440 px | La colonne et les objets côte à côte ; le volet prend la place de la colonne ; la palette au centre | Toutes les planches « Ordinateur » |
| **Grand écran**, 2 000 px | La page s'arrête à 1 600 px | `accueil-normal-large`, `collection-normal-large` |
| **Tablette**, 834 × 1 112 | La forme du téléphone ; le mur passe à 5 colonnes | `accueil-normal-tablette` |
| **Téléphone**, 390 × 844 | Une colonne ; quatre destinations et le bouton central dans la capsule du pouce ; le volet est une feuille ; la frise devient verticale ; le champ de la palette est en bas. « Partager » passe par le Profil | Les planches « Téléphone » |
| **Usage rapide** (boutique, canapé) | Une réponse en 48 px, deux gestes au plus, la copie de poche hors ligne | Domaine « Chercher, agir », En boutique |
| **Longue séance** (rangement) | Sélection par plage, barre d'actions, retour sur chaque geste, vue Liste | Scénario « Ranger un dimanche » |
| **Clair et sombre** | Les deux thèmes de la charte ; chaque jaquette a ses tons pour chacun | Planches « Clair » de l'Accueil, de Sorties, d'À acheter, de Collection et de la Fiche |
| **Petit écran d'ordinateur**, moins de 1 200 px | Le mur passe à 6 colonnes | Non capturé |

## Ce qui reste à décider à la construction

- **Où vivent ces pièces dans l'app.** La charte porte déjà les boutons, le verre et la barre. L'aplat, le mur, l'étagère et le volet existent en partie dans les écrans d'aujourd'hui : la construction dira ce qui remonte dans la charte et ce qui reste dans un écran.
- **La couleur d'une catégorie nouvelle** : choisie à la création de la catégorie, avec un contrôle de contraste.
- **Le texte sur une jaquette** : garder le dégradé, ou poser les deux mots sous la tuile.
- **Firefox** : le flou du verre et les variables de couleur animées (`@property`) sont à vérifier dans le navigateur du propriétaire. Les maquettes n'ont été vues que dans Chromium.
