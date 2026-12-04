# Concepts comparés

Avant de dessiner, trois façons d'organiser l'app ont été posées, de la plus prudente à la plus ambitieuse. Elles sont dessinées en fil de fer dans [`maquettes/fil-de-fer/structures.html`](../maquettes/fil-de-fer/structures.html). Les variantes d'un seul écran, plus bas, sont dessinées en haute fidélité dans `maquettes/concepts/`.

## Les trois structures

### A — « Ranger » (prudent)

Les mêmes écrans, chacun à sa place. Chaque écran secondaire n'a plus qu'un parent, un seul vocabulaire, une seule façon de titrer. Les compteurs passent sur les onglets.

| | |
|---|---|
| **Bénéfices** | Corrige les 14 constats de surface sans rien réapprendre. Aucun risque sur l'habitude |
| **Limites** | Garde trois entrées pour chercher, la page Catalogue, la page Statistiques, deux adresses pour l'analyse. Ne répond pas au maillon manquant (« sorti, pas chez toi ») |
| **Compromis** | On range sans simplifier : autant d'écrans qu'avant |
| **Impacts** | Routes inchangées ; textes, titres et liens seulement |
| **Complexité** | Faible : une dizaine de lots courts |

### B — « Un chiffre, une vue » (optimisé) — **retenu**

Cinq destinations inchangées. Chacune porte **un chiffre vrai** et montre ses objets ; ce qui était une page à part devient une **vue** ou un **dépliant** de la destination qui en a besoin. La recherche et l'ajout passent dans une **palette**. Ce qu'on choisit s'ouvre dans un **volet**, toujours au même endroit.

| | |
|---|---|
| **Bénéfices** | Moins d'écrans (voir le tableau), une seule façon d'agir, le maillon manquant montré à trois endroits par le même objet. Respecte le cap et les décisions déjà prises |
| **Limites** | La palette demande un apprentissage (un champ qui fait trois choses). Les classements perdent leur page : ils deviennent une vue |
| **Compromis** | La page Catalogue disparaît comme porte d'entrée ; le parcours libre du catalogue devient une vue rare de Collection |
| **Impacts** | Seize adresses de moins : dix-sept fusionnées ou retirées (avec redirection), une créée. Deux formes nouvelles à construire une fois : le volet, la palette |
| **Complexité** | Moyenne. Les formes communes d'abord, puis un écran par lot |

### C — « Le fil » (ambitieux)

Trois lieux au lieu de cinq : **Chez moi** (le mur et les salles), **Le fil** (un seul axe du temps où se suivent arrivées, sorties et achats à faire), **Montrer**. Sorties et À acheter fusionnent : acheter, c'est répondre à une date.

| | |
|---|---|
| **Bénéfices** | Le plus simple à expliquer. Le temps devient la colonne vertébrale : hier ce qui est arrivé, aujourd'hui ce qui t'attend, demain ce qui sort |
| **Limites** | Une envie n'a pas de date ; un lot d'occasion non plus. Les deux se retrouvent mal rangés sur un axe du temps. L'enveloppe du mois n'a plus d'écran à elle |
| **Compromis** | On gagne en récit, on perd l'outil d'achat. Le propriétaire a posé « gérer mes achats » comme un cap à part entière |
| **Impacts** | Deux destinations supprimées, toutes les habitudes déplacées |
| **Complexité** | Forte, et un risque d'adoption : c'est un autre produit |

### Le compte des écrans

| | Aujourd'hui | A | **B** | C |
|---|---|---|---|---|
| Destinations dans la barre | 5 | 5 | **5** | 3 |
| Accès hors destinations (thème, administration, sortie, profil) | 4 | 4 | **4** | 4 |
| Écrans à adresse propre | 30 | 30 | **14** | 11 |
| Entrées pour chercher ou ajouter | 3 | 2 | **1** | 1 |
| Façons d'agir sur un objet (selon l'écran) | 5 | 5 | **1** (volet, barre) | 1 |
| Cibles de la capsule mobile | 6 | 6 | **5** | 4 |

### Pourquoi B

1. **Il garde le cap du propriétaire** : suivre, voir les sorties, gérer ses achats, partager. C supprime une destination qu'il a posée comme essentielle ; A ne lui apporte rien de visible.
2. **Il fait gagner à chaque lot** : chaque étape supprime un écran ou un geste, et se voit. A range des placards ; C demande un grand saut avant le premier gain.
3. **Il se construit par morceaux** : le volet et la palette servent tous les écrans, dès le premier.
4. **Il laisse la porte ouverte à C** : l'idée du fil vit déjà dans la frise des Sorties. Si elle prouve sa valeur, elle pourra s'étendre.

Ce que B reprend à C : l'axe du temps comme forme (la frise), et « sorti, pas encore chez toi » comme un état à part entière. Ce que B reprend à A : un seul parent par écran, un seul vocabulaire.

## Les variantes d'un seul écran

| Écran | Retenu | Écarté | Pourquoi |
|---|---|---|---|
| **Accueil** | *Le mur plein* : toute la collection, un chiffre d'actualité | *À la une* : une grande jaquette et des rails | Le rail ressemble à un service de vidéo ; le mur est l'image de la collection, et c'est celle que le propriétaire a retenue |
| | | *Le fil* : l'axe du temps en accueil | Met l'actualité devant la collection |
| **À acheter** | *Les prochains* : des groupes par raison, l'enveloppe | *La table* : dense, triable | Bon outil de gros acheteur ; trop lourd pour cinq lignes par semaine. La vue Liste de Collection sert déjà ce public |
| | | *La chasse* : les lots d'occasion d'abord | Demande des annonces qu'aucune source ne fournit ; reste un geste (« chercher d'occasion ») |
| **Sorties** | *La frise* : un axe, des jaquettes | *L'agenda* : un mois en cases | Cinq sorties par mois dans trente cases : du vide |
| **Fiche** | *Le fil de la série* : des dos numérotés | *La grille de cases* (l'actuel) | 45 cases vides pour un tome possédé |
| **Volet** | *Dans la colonne* | *Par-dessus, à droite* | Essayé en maquette : il cachait la tuile qu'on venait de choisir (voir [Évaluation](../revision/03-evaluation-de-la-cible.md)) |

## Ce qui reste ouvert

Les choix qui reviennent au propriétaire sont dans [14 - Questions ouvertes](../14-questions-ouvertes.md) : la place de « Partager » sur téléphone, les valeurs par défaut de l'intention d'une série, le montant de l'enveloppe.
