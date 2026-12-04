# Expérience cible

Ce que l'app doit faire sentir, les règles qui tranchent, et comment elle s'organise. Ce fichier remplace la partie « organisation cible » de [10 - Vision cible](../10-vision-cible.md), qui reste dans le dossier pour mémoire. La promesse, elle, ne change pas : **ta collection, ce qu'il te manque, ce que vaut une annonce**.

## En une phrase

**Tu ouvres l'app : tu vois ce que tu as, et la seule chose à faire maintenant.** Pas la liste de tout ce qui manque.

## Les six règles

Elles tranchent d'avance. Une proposition qui en contredit une doit le dire et le justifier.

| # | Règle | Ce qu'elle impose | Ce qu'elle interdit |
|---|---|---|---|
| 1 | **Le prochain, pas le reste** | Chaque chiffre montré se traite maintenant : le prochain tome, la sortie de la semaine, le reste de l'enveloppe | Un arriéré en titre (« 378 tomes à acheter ») |
| 2 | **Choisir, puis agir** | Un appui choisit et montre ; un deuxième geste écrit ; tout se défait | Une écriture sur un simple appui ; un geste caché au survol |
| 3 | **L'objet d'abord** | L'état se lit sur la jaquette ou le dos : plein, contour, filet, gris | Une étiquette par élément, une légende |
| 4 | **Zéro saisie** | L'app déduit, tu confirmes | Un formulaire pour ce qu'elle pourrait savoir |
| 5 | **Un secours, et il se dit** | Hors ligne, source en panne, IA muette : l'écran marche quand même et le dit en une phrase | Un écran vide, un message technique |
| 6 | **La nature, pas l'univers** | Trois natures : série, objet unique, objet à extensions. Les règles s'y attachent | Une règle « pour les mangas » : le nombre de catégories n'est pas fixé |

## Trois boucles

L'app sert trois rythmes. Chaque écran appartient à l'un d'eux.

```mermaid
flowchart LR
  subgraph Semaine["Chaque semaine"]
    S1[Une sortie] --> S2[Sortie, pas chez toi] --> S3[Achat] --> S4[Sur le mur]
  end
  subgraph Mois["Chaque mois"]
    M1[L'enveloppe] --> M2[Les prochains] --> M3[Une annonce, un lot] --> M4[Ce qui reste]
  end
  subgraph Rare["De temps en temps"]
    R1[Montrer] --> R2[Se faire offrir] --> R3[Classer, faire le bilan]
  end
  S4 -.-> M4
  M2 -.-> S3
```

- **La semaine** : Accueil, Sorties, En boutique. Le maillon qui manquait : *sorti, pas encore chez toi*.
- **Le mois** : À acheter, l'enveloppe, l'analyse d'annonce.
- **Le rare** : Partager, le classement, le bilan, l'import, le profil.

Ce qui est rare ne prend pas de place dans la barre.

## Ce que l'app sait sans qu'on le lui dise

| Elle sait | D'où | Elle en tire |
|---|---|---|
| Ce que tu as | tes ajouts | le mur, les étagères |
| Ce qui est sorti | les sources de sorties, chaque nuit | « sorti, pas encore chez toi » |
| Le prix neuf, quand l'édition le porte | l'édition (rare aujourd'hui : 2 objets sur 96 dans la copie vue) | l'enveloppe, le total d'une sélection ; ce qui n'a pas de prix est dit |
| Un prix réellement payé | une annonce analysée puis achetée | la dépense du mois, sans formulaire |
| Ce que tu préfères | ton classement | les idées |

Et **une seule chose qu'elle te demande** : ce que tu comptes faire d'une série (*Je continue*, *En pause*, *Telle quelle*). L'état existe déjà sur la fiche (« En cours », « En pause », « Abandonnée ») ; la cible lui donne une valeur de départ déduite, au lieu de « En cours » pour tout. Par défaut : *Je continue* si tu as le dernier tome sorti ou si tu en as ajouté un depuis six mois ; *Telle quelle* sinon. Tu corriges d'un geste.

## L'app se règle sur ce que tu possèdes

Pas de réglage « mode manga ». Elle regarde la collection :

| Profil | Ce qui change tout seul |
|---|---|
| Surtout des séries | Sorties et « la suite de tes séries » sont en avant |
| Surtout des objets uniques (jeux) | Pas de dos ni de frise vide : des jaquettes, le classement, les envies |
| Mixte | Une salle par catégorie, dans l'ordre de ce que tu as le plus |
| Compte neuf | Les trois portes, et le catalogue de l'installation |
| Très grande collection | Les salles se replient, l'index apparaît, la vue Liste est proposée |

## Usage courant, usage poussé

| | Courant | Poussé |
|---|---|---|
| Trouver | Taper dans la palette | Filtrer une salle, vue Liste |
| Ajouter | « frieren 14 », Entrée | Choisir une plage de dos, barre d'actions |
| Acheter | Les prochains, cocher, « Je les ai » | Analyser un lot, chercher d'occasion |
| Ranger | Rien à faire | Classer, corriger une fiche, fusionner des doublons |
| Clavier | Ctrl K | ↑ ↓, Entrée, Ctrl Entrée, Maj + clic pour une plage, Échap |

L'usage poussé ne coûte rien à l'usage courant : il est derrière un deuxième geste, jamais devant.

## Les contextes

| Contexte | Ce que la cible prévoit |
|---|---|
| **Ordinateur** (d'abord) | La colonne et les objets côte à côte ; le volet prend la place de la colonne |
| **Très grand écran** | Largeur bornée à 1 600 px : les marges grandissent, pas le nombre de colonnes |
| **Tablette** | La forme du téléphone jusqu'à 1 024 px, avec un mur de cinq colonnes |
| **Téléphone** | Cinq places au pouce, dont le bouton central ; « Partager » passe par le profil et par la palette ; le volet est une feuille ; la frise devient verticale |
| **Usage rapide** (boutique, canapé) | La palette à un geste, le scan à deux ; une réponse en grand |
| **Longue séance** (rangement) | Sélection par plage, barre d'actions, retour sur chaque geste |
| **Clair et sombre** | Les deux thèmes de la charte ; les tons de la jaquette sont calculés pour chacun |
| **Accessibilité** | Voir [design-system](../design-system/LISEZMOI.md) : contraste AA calculé, clavier partout, mouvement réductible, cibles de 44 px |

## Ce que la cible ne fait pas

- Pas de réseau social, pas de succès à débloquer, pas de métaphore visuelle.
- Pas d'assistant qui parle. Les réponses sont calculées sur ta collection.
- Pas de suivi de lecture ni de parties jouées : le marque-page « Où j'en étais » suffit.
- Pas de fiche à remplir par exemplaire.

## Comment elle peut grandir

1. **Les prix réels**, à mesure que des annonces sont analysées : l'enveloppe devient plus juste sans rien demander.
2. **Les proches de l'installation** : savoir en boutique qu'un proche a déjà l'objet, puis un prêt. Cela revient à nommer un autre compte, ce que la cible ne fait nulle part : seulement si chacun l'accepte (question ouverte).
3. **D'autres catégories** : la règle 6 garantit qu'une nouvelle catégorie ne demande aucun écran.
4. **Prévenir** : le compteur de l'onglet Sorties d'abord, une notification ensuite.
