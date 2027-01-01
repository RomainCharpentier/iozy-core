# Dossier produit d'IozyCore

Ce dossier répond à une question : **que devrait devenir IozyCore, et par où commencer ?**

Il a été écrit le 2026-12-03, à partir du code, des documents du dépôt, de l'app lancée en local et d'une étude des produits comparables. Il a été **révisé le 2026-12-04** : l'audit a été relu d'un œil critique, puis transformé en une cible dessinée (structure, écrans, maquettes, parcours). Il ne change aucune ligne de l'app.

## Par où lire

| Si tu veux | Lis |
|---|---|
| **Voir la cible** | La galerie des maquettes : ouvre [`maquettes/index.html`](maquettes/index.html) dans un navigateur |
| L'essentiel de la révision en cinq minutes | [Relecture critique](revision/01-relecture-critique.md), puis [Expérience cible](vision/01-experience-cible.md) |
| Savoir quoi faire en premier | [12 - Feuille de route](12-feuille-de-route.md), puis [11 - Priorités](11-priorites.md) |
| Trancher les sujets qui t'attendent | [14 - Questions ouvertes](14-questions-ouvertes.md) : les onze questions de la révision sont en tête |
| Juger la cible après coup | [Évaluation de la cible](revision/03-evaluation-de-la-cible.md) : ce qu'elle apporte, ce qu'elle coûte, ce qu'elle risque |
| Comprendre une proposition | [16 - Fiches de la révision](16-fiches-de-la-revision.md) pour les quatorze nouvelles ; [06](06-ameliorations.md) et [07](07-nouvelles-fonctions.md) pour celles de la v1 |
| Savoir ce qui a changé depuis la v1 | [Journal des évolutions](revision/02-journal-des-evolutions.md) |

## La révision du 2026-12-04

Ce que la révision devait produire, et où cela se trouve.

| Attendu | Où |
|---|---|
| 1. Relecture critique de l'audit | [revision/01-relecture-critique.md](revision/01-relecture-critique.md) |
| 2. Expérience cible : organisation, espaces, hiérarchie, usage quotidien et avancé | [vision/01-experience-cible.md](vision/01-experience-cible.md), [vision/02-architecture-information.md](vision/02-architecture-information.md) |
| 3. Plusieurs concepts comparés, puis une recommandation | [vision/04-concepts.md](vision/04-concepts.md) ; fil de fer des trois structures et variantes écartées dans la galerie |
| 4. Carte des écrans et de la navigation | [vision/03-carte-des-ecrans.md](vision/03-carte-des-ecrans.md) |
| 5. Maquettes : fil de fer, haute fidélité, prototype qui se parcourt | [maquettes/](maquettes/LISEZMOI.md) |
| 6. États : premier usage, vide, chargement, erreur, grand volume… | Un état par planche dans la galerie ; la table des états est dans [maquettes/LISEZMOI.md](maquettes/LISEZMOI.md) |
| 7. Scénarios réalistes, en suites de maquettes | [parcours/scenarios.md](parcours/scenarios.md) |
| 8. Ce que les maquettes ont fait changer | [revision/02-journal-des-evolutions.md](revision/02-journal-des-evolutions.md), [revision/03-evaluation-de-la-cible.md](revision/03-evaluation-de-la-cible.md) |
| 9. Système de design | [design-system/LISEZMOI.md](design-system/LISEZMOI.md) ; le kit des maquettes dans `maquettes/kit/` |
| 10. Contextes d'usage : ordinateur, tablette, téléphone, clair et sombre | [design-system/LISEZMOI.md](design-system/LISEZMOI.md), section « Contextes » |
| 11. Fiches de proposition | [16-fiches-de-la-revision.md](16-fiches-de-la-revision.md) |
| 12. Évaluation de la cible | [revision/03-evaluation-de-la-cible.md](revision/03-evaluation-de-la-cible.md) |
| 13. Feuille de route révisée | [12](12-feuille-de-route.md), [11](11-priorites.md), [13](13-backlog.md) |
| 14. Galerie par domaine | [`maquettes/index.html`](maquettes/index.html) |

Rien de la v1 n'est effacé. Les fiches remplacées, refusées ou reportées restent en place, avec une ligne « Révision ».

**Les maquettes et le dépôt.** Une règle écrite du dépôt dit : « Le dépôt ne garde aucune maquette » (`iozycore/web/CLAUDE.md`). Elle n'a pas été changée sans toi. Tant que tu n'as pas tranché, le dossier `maquettes/` reste sur le poste où il a été fait, hors du dépôt : les liens de ce dossier vers la galerie ne s'ouvrent que là. Ses images (jaquettes, captures) n'iront au dépôt dans aucun cas.

## Les fichiers

| N° | Fichier | Contenu |
|---|---|---|
| 01 | [Synthèse](01-synthese.md) | Le diagnostic et la direction de la v1, en une page |
| 02 | [Vision actuelle](02-vision-actuelle.md) | Ce que le produit est aujourd'hui, ses principes, ses utilisateurs |
| 03 | [Fonctions existantes](03-fonctions-existantes.md) | Chaque fonction, son état réel, ses limites |
| 04 | [Besoins et écarts](04-besoins-et-ecarts.md) | Ce qu'un collectionneur attend, et ce qui manque |
| 05 | [Parcours et expérience](05-parcours-et-experience.md) | Les parcours joués un par un, l'idéal face au réel |
| 06 | [Améliorations](06-ameliorations.md) | Fiches de la v1 : ce qui existe et doit être réparé ou approfondi |
| 07 | [Nouvelles fonctions](07-nouvelles-fonctions.md) | Fiches de la v1 : ce qui n'existe pas encore |
| 08 | [Décisions à revoir](08-decisions-a-revoir.md) | Les choix actuels qui méritent d'être rediscutés |
| 09 | [Technique](09-technique.md) | Les fondations : ce qu'elles permettent, ce qu'elles risquent |
| 10 | [Vision cible](10-vision-cible.md) | La cible de la v1. Remplacée par [vision/](vision/01-experience-cible.md) |
| 11 | [Priorités](11-priorites.md) | Le tableau de toutes les propositions, avec leur statut (révisé) |
| 12 | [Feuille de route](12-feuille-de-route.md) | Les phases, dans l'ordre (révisée) |
| 13 | [Backlog](13-backlog.md) | Épopées, fonctions et récits prêts à découper en lots (révisé) |
| 14 | [Questions ouvertes](14-questions-ouvertes.md) | Les décisions qui te reviennent (révisé) |
| 15 | [Produits comparables](15-produits-comparables.md) | Ce que font les autres, et les places libres |
| 16 | [Fiches de la révision](16-fiches-de-la-revision.md) | Les quatorze propositions nouvelles |
| 17 | [Stratégie du catalogue](17-strategie-catalogue.md) | Des fiches solides dans chaque catégorie, et l'ordre des prochaines |

| Dossier | Contenu |
|---|---|
| [revision/](revision/01-relecture-critique.md) | La relecture critique, le journal des évolutions, l'évaluation de la cible |
| [vision/](vision/01-experience-cible.md) | L'expérience cible, l'architecture de l'information, la carte des écrans, les concepts comparés |
| [parcours/](parcours/scenarios.md) | Huit scénarios, chacun en suite de maquettes |
| [design-system/](design-system/LISEZMOI.md) | Les principes, les rôles de couleur, les composants, les états, l'accessibilité |
| [maquettes/](maquettes/LISEZMOI.md) | Les pages HTML autonomes : fil de fer, haute fidélité, concepts écartés, et la galerie |

## Comment lire un constat

Chaque constat porte l'un de ces trois niveaux :

- **Vérifié** : lu dans le code, le schéma de la base ou vu à l'écran. La référence du fichier est donnée. La révision précise « vu » (à l'écran) ou « lu » (dans le code).
- **Déduit** : conclusion tirée de ce qui a été lu, sans l'avoir exécutée.
- **Hypothèse** : supposition sur un besoin ou un usage. À confirmer avec toi.

## Ce que ce dossier n'a pas pu vérifier

- **Les écrans d'un compte connecté ont été vus pour la révision**, sur une pile locale jetable, avec une copie des données : ordinateur en sombre et en clair, largeur de téléphone, et un compte vide. La v1 ne les avait lus que dans le code.
- **`main` ne se construisait pas** pendant la révision (voir F-10) : l'app a été vue avec le fichier manquant restauré dans la pile jetable seulement. Le fichier est rétabli dans le dépôt depuis le lot 247.
- **Les maquettes ne sont pas l'app.** Elles montrent des données fictives. Aucune n'a été essayée avec la vraie collection, ni par quelqu'un d'autre que leur auteur.
- **Ce qui a été contrôlé sur les maquettes** : les 163 planches se capturent sans erreur de script, sans image cassée et sans débordement ; la galerie a été vérifiée par un script (visionneuse, filtre, ancres, deux largeurs) ; chaque planche a été relue à l'œil et les huit scénarios rejoués de bout en bout ; le contraste des tons de jaquette a été calculé ; le mur a été mesuré sur quatre états et cinq largeurs. **Ce qui ne l'a pas été** : un lecteur d'écran, l'ordre de tabulation, le zoom à 200 %, Firefox et Safari, un vrai téléphone.
- **Les estimations en lots** de la feuille de route (80 à 112 lots) sont des ordres de grandeur, pas des devis.
- **Rien n'a été essayé sur un vrai téléphone**, ni dans Firefox, ni sur l'installation réelle.
- **Aucun test de l'app n'a été lancé pour la révision** : elle ne change aucun code.
- **Les défauts à plusieurs comptes** (voir F-01) ont été lus dans le schéma, puis reproduits par un test le 2026-12-03. Ceux de F-03 restent lus dans le code, pas reproduits.
- **L'usage réel** (qui se sert de l'app, à quelle fréquence, pour quels gestes) n'est mesuré nulle part : l'app ne garde aucune trace d'usage. Tout ce qui touche à la fréquence d'un besoin est donc une hypothèse.
- **Le prix neuf des éditions** : connu pour 2 objets sur 96 dans la copie vue. Ce que les sources savent donner n'a pas été mesuré.

## Faire vivre ce dossier

Ce dossier n'est pas un rapport à ranger. C'est la mémoire des idées et des décisions du produit.

1. **Chaque proposition a un identifiant fixe** (`F-01`, `A-03`, `N-07`…). Il ne change jamais, même si la proposition est refusée. Les messages de commit et le journal des lots peuvent le citer.
2. **Le statut vit dans un seul endroit** : le tableau de [11 - Priorités](11-priorites.md). Statuts possibles : `proposée`, `acceptée`, `en cours`, `livrée`, `reportée`, `refusée`, `remplacée` (suivi de l'identifiant qui prend la suite).
3. **Une proposition refusée ou remplacée reste dans le dossier**, avec la raison écrite à côté de son statut. C'est ce qui évite de rediscuter la même idée dans six mois.
4. **Une idée nouvelle** s'ajoute en bas de `16` avec l'identifiant suivant, puis une ligne dans `11`.
5. **Une décision prise** sur une question de `14` y est notée avec sa date, puis retirée des questions ouvertes au lot suivant.
6. **En fin de lot**, si le lot livre ou change une proposition, mets à jour sa ligne dans `11`. Rien d'autre à faire.
7. **Une maquette qui contredit une fiche fait changer la fiche**, et la ligne s'ajoute au [journal des évolutions](revision/02-journal-des-evolutions.md).
8. **Deux fois par an**, relis `11` de haut en bas : ce qui était urgent l'est-il encore ? Ce qui était reporté doit-il revenir ?

Le journal des lots (`docs/DESIGN_MIGRATION_V1.2.md`) reste le lieu du « comment c'est fait ». Ce dossier est le lieu du « pourquoi et dans quel ordre ».

## Les identifiants

| Préfixe | Groupe |
|---|---|
| `F-` | Fondations : ce qui doit tenir avant tout le reste |
| `A-` | Améliorations de ce qui existe |
| `N-` | Nouvelles fonctions |
| `D-` | Idées différenciantes |
| `X-` | Idées exploratoires, à valider avant d'y mettre du temps |
