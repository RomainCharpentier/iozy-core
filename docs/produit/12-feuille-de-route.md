# 12 - Feuille de route

La vision de [10](10-vision-cible.md), découpée en phases. Chaque phase livre quelque chose d'utile toute seule : on peut s'arrêter après n'importe laquelle.

**Pas de dates.** Le rythme du projet est irrégulier (des salves de plusieurs dizaines de lots, puis des creux). Les phases se comptent en lots.

**Règle de conduite proposée** : deux lots de fond pour un lot de surface (voir [08](08-decisions-a-revoir.md), point 12).

## Vue d'ensemble

| Phase | Nom | Ce qu'on a à la fin | Lots estimés |
|---|---|---|---|
| 0 | Trancher | Les réponses qui fixent l'ordre du reste | — |
| 1 | Mettre en sûreté | Les données sont protégées, le socle est à jour, plusieurs comptes cohabitent sans défaut | 10 à 13 |
| 2 | Réparer ce qui trompe | Plus aucun écran n'écrit par accident ni n'affiche un texte faux | 5 à 7 |
| 3 | Rendre sa vie à l'objet | L'exemplaire se corrige, se vend, a un prix ; le budget dit vrai | 8 à 10 |
| 4 | Raccourcir les gestes | Le mode boutique, la recherche chez soi | 8 à 12 |
| 5 | Unifier | Lire, la destination « Moi », une fiche simple | 10 à 14 |
| 6 | Ouvrir de nouvelles capacités | Notifications, import, journal, jeux | 12 à 16 |
| 7 | Aller plus loin | Rangement, prêts, bilan, étiquettes | 8 à 12 |
| 8 | Se distinguer | Plan d'achat, revente, cote, proches, assistant | selon l'envie |

---

## Phase 0 - Trancher

Avant d'écrire une ligne. Les questions sont dans [14](14-questions-ouvertes.md). Quatre d'entre elles changent l'ordre de la suite :

1. L'installation sert-elle plusieurs personnes ? **Tranché le 2026-12-03 : oui.** La phase 1 ci-dessous en tient compte.
2. Quelle place ont les jeux vidéo et de société dans ta collection ?
3. Est-ce que tu lis en suivant ce que tu possèdes ? (N-05)
4. Prêtes-tu, revends-tu ?

**Livrable** : les réponses notées dans `14`, les statuts mis à jour dans `11`.

---

## Phase 1 - Mettre en sûreté

*Consolidation des fondations.*

| Ordre | Id | Proposition | Pourquoi ici |
|---|---|---|---|
| 1 | F-02 | Sauvegarde automatique, restauration essayée | Rien d'autre ne compte si les données peuvent disparaître |
| 2 | F-04 | Socle à jour, audit des dépendances, parcours dans le contrôle automatique | Une app exposée doit recevoir ses correctifs. Les parcours automatiques protègent toutes les phases suivantes |
| 3 | F-01 | Cloisonner envies, classement, statistiques | Plusieurs personnes s'en servent : ce défaut les touche aujourd'hui. Migration courte |
| 4 | F-03 | Protéger le catalogue commun | Un compte ne doit pas abîmer ce que voient les autres |
| 5 | A-02 | Gérer son compte | Un invité doit pouvoir changer ou retrouver son mot de passe sans passer par la base |
| 6 | F-07 | Garder les quotas partagés | Un compte ne doit pas couper l'IA et la recherche pour tous |

F-01 peut passer avant F-04 : c'est une migration courte et sans dépendance, alors que la montée du socle est longue.

**À la fin** : une restauration a été faite pour de vrai. Le socle est sur une version maintenue. Deux comptes peuvent vouloir le même tome. Chaque compte gère son mot de passe.

**Chantier structurant** : F-04 (la montée de version touche tout).

---

## Phase 2 - Réparer ce qui trompe

*Résolution des lacunes critiques.* Que des gains rapides.

| Ordre | Id | Proposition |
|---|---|---|
| 1 | A-03 | Sorties : un appui n'écrit plus |
| 2 | A-04 | Accueil : appui = ouvrir, consigne juste, bande « À faire » |
| 3 | A-15 | Brancher ou retirer ce qui est muet |
| 4 | A-05 | Un seul vocabulaire |
| 5 | A-17 | Barrière d'erreur, messages réseau réécrits |
| 6 | F-08 | Documents d'accord avec le code |

**À la fin** : aucun écran n'écrit sans geste voulu. Aucun texte à l'écran n'est faux. Aucune route sans écran. Les documents décrivent l'app d'aujourd'hui.

---

## Phase 3 - Rendre sa vie à l'objet

*Complétude fonctionnelle.*

| Ordre | Id | Proposition | Pourquoi ici |
|---|---|---|---|
| 1 | A-01 | La vie d'un exemplaire | Débloque sept autres propositions |
| 2 | N-03 | Un budget qui dit vrai | Le bloc existe et tourne à vide |
| 3 | A-11 | Annonce : coller suffit, « je l'ai acheté » | Ferme la boucle d'achat |
| 4 | A-13 | Export complet, import sûr | Les nouveaux champs doivent voyager |
| 5 | D-03 | Chercher d'occasion en un geste | Un lot, grande valeur, complète A-11 |

**À la fin** : je corrige un exemplaire, je note ce que j'ai payé, je marque « vendu ». Le budget affiche de vrais chiffres. Un lot acheté entre en collection en un geste.

**Chantier structurant** : A-01.

---

## Phase 4 - Raccourcir les gestes

*Amélioration de l'existant.*

| Ordre | Id | Proposition |
|---|---|---|
| 1 | A-08 | Chercher, trier, filtrer dans ma collection |
| 2 | A-07 (lecture) | « En boutique » : un écran, une réponse, « tu l'as déjà » avant d'écrire |
| 3 | N-12 | Invite d'installation, raccourcis, « partager vers IozyCore » |
| 4 | A-07 (écriture) | Ajouts en attente sans réseau |
| 5 | A-09 | Une liste d'achats qui s'organise |
| 6 | F-05 | Page « Santé de l'installation » |
| 7 | F-06 | Mesurer l'app avec une grande collection, puis corriger ce qui dépasse une seconde |

**À la fin** : du lancement de l'app à « est-ce que je l'ai ? », deux appuis. La brocante sans réseau marche. On sait, chiffres à l'appui, si l'app tient avec plusieurs grandes collections.

**Chantier structurant** : l'écriture hors ligne (clé d'unicité par ajout).

**À valider avant** : essayer le scan et l'installation sur un vrai iPhone. Le journal dit que cela n'a jamais été fait.

---

## Phase 5 - Unifier

*Simplification et unification de l'expérience.* **Planches à faire trancher avant de coder.**

| Ordre | Id | Proposition |
|---|---|---|
| 1 | N-05 | Lire : état, pile, journal |
| 2 | A-14 | Simplifier la fiche |
| 3 | A-06 | La destination « Moi » |
| 4 | A-18 | Soigner les doublons du catalogue |

**À la fin** : la fiche se lit de haut en bas sans ouvrir de volet. Lire a sa place. La barre a cinq destinations qui disent chacune une intention.

**Risque** : c'est la phase qui touche le plus à la surface. À faire **une fois**, puis geler.

---

## Phase 6 - Ouvrir de nouvelles capacités

*Introduction de nouvelles capacités.*

| Ordre | Id | Proposition | Brique technique |
|---|---|---|---|
| 1 | — | Table de tâches | Voir [09](09-technique.md) |
| 2 | N-04 | Être prévenu des sorties | Table de tâches, abonnements d'appareil |
| 3 | N-10 | Journal, annulation, corbeille | Événements publiés, table d'historique |
| 4 | N-07 | Arriver avec sa collection | Table de tâches |
| 5 | N-08 | Code-barres des jeux, codes appris | — |
| 6 | A-10 | Mettre les jeux au niveau du manga | — |
| 7 | N-06 | Jouer : parties, jeux en cours | — |

**À la fin** : l'app prévient. Tout import s'annule. Les jeux ont la même profondeur que le manga pour posséder et vivre.

---

## Phase 7 - Aller plus loin

*Fonctionnalités avancées.*

| Id | Proposition |
|---|---|
| N-01 | Le rangement |
| N-02 | Les prêts |
| N-09 | Le bilan de l'année (à livrer avant un mois de décembre) |
| N-11 | Étiquettes et listes personnelles |
| A-12 | Liste de cadeaux avec réservation |
| A-16 | Fiabiliser l'IA |

---

## Phase 8 - Se distinguer

*Innovations et différenciation.* À choisir selon l'envie et l'usage réel.

| Id | Proposition | Condition |
|---|---|---|
| D-01 | Le plan d'achat | N-03 et A-09 livrés |
| D-05 | Le cycle de revente | Si tu revends |
| D-02 | Cote d'occasion et inventaire | Assez de relevés de prix |
| D-08 | L'atelier du catalogue | — |
| D-04 | Analyse d'annonce pour les jeux | Si les jeux comptent |
| D-06 | Entre proches | Condition remplie (plusieurs comptes). À demander aux autres comptes : veulent-ils se voir ? |
| D-07 | Un assistant qui agit | Décision sur sa place |
| X-01 à X-07 | Idées exploratoires | Un essai sur planche d'abord |

---

## Les dépendances, en un schéma

```
F-02 ─┐
F-04 ─┼─► socle sûr
F-01 ─► F-03

A-01 ─┬─► N-03 ─┬─► D-01
      │         └─► N-09
      ├─► A-11 ─┬─► D-05
      │         └─► D-02
      ├─► N-01
      ├─► N-02 ───► D-06
      └─► A-10

N-05 ─┬─► A-06
      ├─► N-06
      └─► N-09

Table de tâches ─┬─► N-04
                 └─► N-07

Événements publiés ─► N-10 ─► D-07

Clé d'unicité par ajout ─► A-07 (écriture hors ligne)
```

## Si tu n'as que cinq lots

Dans cet ordre :

1. **F-02** : la sauvegarde.
2. **F-01** : deux comptes peuvent vouloir le même tome et classer la même œuvre.
3. **A-03** : les sorties n'écrivent plus par accident.
4. **A-04** : l'accueil ouvre l'œuvre au premier appui.
5. **A-01** : la vie d'un exemplaire.

Cet ordre tient compte de la décision du 2026-12-03 (plusieurs personnes). A-15 vient juste après.

## Ce que la feuille de route évite

- **Aucune refonte d'ensemble.** Chaque phase retouche des morceaux.
- **Aucune phase sans résultat visible** ou sans risque en moins.
- **Aucun chantier technique sans besoin** : chaque brique (table de tâches, historique, clé d'unicité) arrive avec la fonction qui en a besoin.
