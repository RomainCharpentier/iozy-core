# Dossier produit d'IozyCore

Ce dossier répond à une question : **que devrait devenir IozyCore, et par où commencer ?**

Il a été écrit le 2026-12-03, à partir du code, des documents du dépôt, de l'app lancée en local et d'une étude des produits comparables. Il ne change aucune ligne de l'app.

## Par où lire

| Si tu veux | Lis |
|---|---|
| L'essentiel en cinq minutes | [01 - Synthèse](01-synthese.md) |
| Savoir quoi faire en premier | [11 - Priorités](11-priorites.md), puis [12 - Feuille de route](12-feuille-de-route.md) |
| Trancher les sujets qui t'attendent | [14 - Questions ouvertes](14-questions-ouvertes.md) |
| Comprendre une proposition | [06 - Améliorations](06-ameliorations.md) et [07 - Nouvelles fonctions](07-nouvelles-fonctions.md) |

## Les fichiers

| N° | Fichier | Contenu |
|---|---|---|
| 01 | [Synthèse](01-synthese.md) | Le diagnostic et la direction, en une page |
| 02 | [Vision actuelle](02-vision-actuelle.md) | Ce que le produit est aujourd'hui, ses principes, ses utilisateurs |
| 03 | [Fonctions existantes](03-fonctions-existantes.md) | Chaque fonction, son état réel, ses limites |
| 04 | [Besoins et écarts](04-besoins-et-ecarts.md) | Ce qu'un collectionneur attend, et ce qui manque |
| 05 | [Parcours et expérience](05-parcours-et-experience.md) | Les parcours joués un par un, l'idéal face au réel |
| 06 | [Améliorations](06-ameliorations.md) | Fiches : ce qui existe et doit être réparé ou approfondi |
| 07 | [Nouvelles fonctions](07-nouvelles-fonctions.md) | Fiches : ce qui n'existe pas encore, idées différenciantes comprises |
| 08 | [Décisions à revoir](08-decisions-a-revoir.md) | Les choix actuels qui méritent d'être rediscutés |
| 09 | [Technique](09-technique.md) | Les fondations : ce qu'elles permettent, ce qu'elles risquent |
| 10 | [Vision cible](10-vision-cible.md) | Le produit visé, ses piliers, une journée type |
| 11 | [Priorités](11-priorites.md) | Le tableau de toutes les propositions, avec leur statut |
| 12 | [Feuille de route](12-feuille-de-route.md) | Les phases, dans l'ordre |
| 13 | [Backlog](13-backlog.md) | Épopées, fonctions et récits prêts à découper en lots |
| 14 | [Questions ouvertes](14-questions-ouvertes.md) | Les décisions qui te reviennent |
| 15 | [Produits comparables](15-produits-comparables.md) | Ce que font les autres, et les places libres |

## Comment lire un constat

Chaque constat porte l'un de ces trois niveaux :

- **Vérifié** : lu dans le code, le schéma de la base ou vu à l'écran. La référence du fichier est donnée.
- **Déduit** : conclusion tirée de ce qui a été lu, sans l'avoir exécutée.
- **Hypothèse** : supposition sur un besoin ou un usage. À confirmer avec toi.

## Ce que cet audit n'a pas pu vérifier

- **Les écrans d'un compte connecté n'ont pas été vus en direct.** Seul le mode « Visiter sans compte » a été ouvert (catalogue, fiche, sorties, sur ordinateur et en largeur de téléphone). Le reste vient de la lecture du code.
- **Aucun test n'a été lancé**, ni côté serveur ni côté web.
- **Rien n'a été essayé sur un vrai téléphone** ni sur l'installation en ligne.
- **Les défauts à plusieurs comptes** (voir F-01) ont été lus dans le schéma, puis reproduits par un test le 2026-12-03. Ceux de F-03 restent lus dans le code, pas reproduits.
- **L'usage réel** (qui se sert de l'app, à quelle fréquence, pour quels gestes) n'est mesuré nulle part : l'app ne garde aucune trace d'usage. Tout ce qui touche à la fréquence d'un besoin est donc une hypothèse.

## Faire vivre ce dossier

Ce dossier n'est pas un rapport à ranger. C'est la mémoire des idées et des décisions du produit.

1. **Chaque proposition a un identifiant fixe** (`F-01`, `A-03`, `N-07`…). Il ne change jamais, même si la proposition est refusée. Les messages de commit et le journal des lots peuvent le citer.
2. **Le statut vit dans un seul endroit** : le tableau de [11 - Priorités](11-priorites.md). Statuts possibles : `proposée`, `acceptée`, `en cours`, `livrée`, `reportée`, `refusée`.
3. **Une proposition refusée reste dans le dossier**, avec la raison du refus écrite à côté de son statut. C'est ce qui évite de rediscuter la même idée dans six mois.
4. **Une idée nouvelle** s'ajoute en bas de `06` ou `07` avec l'identifiant suivant, puis une ligne dans `11`.
5. **Une décision prise** sur une question de `14` y est notée avec sa date, puis retirée des questions ouvertes au lot suivant.
6. **En fin de lot**, si le lot livre ou change une proposition, mets à jour sa ligne dans `11`. Rien d'autre à faire.
7. **Deux fois par an**, relis `11` de haut en bas : ce qui était urgent l'est-il encore ? Ce qui était reporté doit-il revenir ?

Le journal des lots (`docs/DESIGN_MIGRATION_V1.2.md`) reste le lieu du « comment c'est fait ». Ce dossier est le lieu du « pourquoi et dans quel ordre ».

## Les identifiants

| Préfixe | Famille |
|---|---|
| `F-` | Fondations : ce qui doit tenir avant tout le reste |
| `A-` | Améliorations de ce qui existe |
| `N-` | Nouvelles fonctions |
| `D-` | Idées différenciantes |
| `X-` | Idées exploratoires, à valider avant d'y mettre du temps |
