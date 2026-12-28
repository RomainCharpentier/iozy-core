# 11 - Priorités

Le tableau de toutes les propositions. **C'est ici, et seulement ici, que vit le statut de chacune.**

**Révisé le 2026-12-04.** Soixante-huit propositions : les cinquante-quatre de la v1 et quatorze nouvelles. Quinze propositions de la v1 sortent des tableaux de niveau (six remplacées, trois refusées, six reportées) ; elles sont en bas de page, avec leur raison. Le détail est dans le [journal des évolutions](revision/02-journal-des-evolutions.md).

## Les niveaux

| Niveau | Sens |
|---|---|
| **P0 - Critique** | Sans cela, le produit ment sur ce qu'il promet, ou met les données en danger |
| **P1 - Essentielle** | Nécessaire pour une expérience complète |
| **P2 - Forte valeur** | Améliore nettement le produit |
| **P3 - Différenciante** | Ce qui ferait d'IozyCore un produit à part |
| **P4 - Exploratoire** | À discuter ou à essayer avant d'y passer du temps |

## Comment lire les notes

Notes de 1 (faible) à 3 (fort) :

- **Val** : valeur pour l'utilisateur.
- **Fréq** : fréquence du besoin.
- **Coh** : effet sur la cohérence de l'ensemble.
- **Strat** : poids pour la direction du produit.
- **Diff** : ce que ça apporte de différent des autres.

Puis **Effort** (S, M, L), **Risque** (faible, moyen, fort) et **Confiance** dans le besoin (faible, moyenne, forte).

**Un effort faible ne fait pas une priorité haute.** D-03 est court et malin, mais reste P3 : il vient après ce qui est cassé.

**Statuts** : `proposée`, `acceptée`, `en cours`, `livrée`, `reportée`, `refusée`, et depuis la révision `remplacée` (suivi de l'identifiant qui prend la suite). Le statut de chacune est dans les tableaux, relu dans le code le 2026-12-24. Précisions sur les premières livrées :

- F-01, `livrée` le 2026-12-03 (pas encore vérifiée sur l'installation réelle) ;
- F-02, `en cours` : la sauvegarde de nuit est livrée (lot 246), sa date est à l'écran (lot 249) ; la sauvegarde avant migration aussi (lot 429) ; il reste la restauration sur l'installation réelle ;
- F-10, `livrée` le 2026-12-04 : `main` se construit de nouveau (lot 247), et la fin de lot contrôle le commit lui-même avant de le pousser (lot 248) ;
- A-28, `livrée` le 2026-12-04 : un chiffre peu couvert devient une phrase, et un zéro ne s'écrit plus en grand (lot 252) ;
- A-19, `livrée` : une série n'apporte que son prochain tome (lot 253) ; À acheter rangée par raison, séries en pause repliées (lot 254) ; mots à la première personne et valeur de départ à six mois (lot 256) ;
- les quinze propositions du bas de page.

Les statuts `remplacée`, `refusée` et `reportée` posés par la révision sont des **propositions de l'audit** : ils attendent ton accord, comme le reste.

**Décision du 2026-12-03** : l'installation sert plusieurs personnes (question 1 de [14](14-questions-ouvertes.md)). Les priorités de F-01, F-03, F-07 et D-06 ne sont donc plus sous condition, et F-06 passe en P1.

**Phase** : la phase de la [feuille de route](12-feuille-de-route.md) où la proposition arrive. « ens. » : ensuite, selon l'usage.

Les fiches : [06](06-ameliorations.md) et [07](07-nouvelles-fonctions.md) pour la v1, [16](16-fiches-de-la-revision.md) pour les quatorze nouvelles (en gras ci-dessous).

---

## P0 - Critique

| Id | Proposition | Val | Fréq | Coh | Strat | Diff | Effort | Risque | Dépend de | Confiance | Phase | Statut |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **F-10** | Un `main` qui se construit | 2 | 3 | 2 | 3 | 1 | S | faible | — | forte | 0 | livrée |
| F-02 | Sauvegarde automatique et restauration essayée | 3 | 1 | 2 | 3 | 1 | M | faible | — | forte | 0 | en cours : sauvegarde de nuit, date à l'écran, copie avant migration, restauration essayée (lots 246, 249, 429) ; reste la restauration sur l'installation réelle |
| F-04 | Remettre le socle à jour | 2 | 1 | 2 | 3 | 1 | M | moyen | — | moyenne | 1 | en cours : Spring Boot 3.5.16, parcours dans la CI (lot 436) ; restent Boot 4 (la 3.5 n'est plus maintenue gratuitement depuis juin 2026) et l'audit du serveur |
| F-01 | Cloisonner envies, classement, statistiques | 3 | 3 | 3 | 3 | 1 | S-M | moyen | — | forte | — | livrée |
| F-03 | Protéger le catalogue commun | 3 | 2 | 3 | 3 | 1 | M | faible | F-01, table d'historique | forte | 2 | livrée (lot 330) |

## P1 - Essentielle

| Id | Proposition | Val | Fréq | Coh | Strat | Diff | Effort | Risque | Dépend de | Confiance | Phase | Statut |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **A-28** | Des chiffres qui disent ce qu'ils couvrent | 2 | 3 | 3 | 2 | 1 | S | faible | — | forte | 0 | livrée |
| A-15 | Brancher ou retirer ce qui est muet | 2 | 2 | 3 | 2 | 1 | S | faible | — | forte | 0 | livrée (lot 380) |
| A-05 | Un seul vocabulaire | 2 | 3 | 3 | 2 | 1 | S | faible | — | forte | 0 | livrée (lot 379) |
| **A-19** | Le prochain, pas le reste | 3 | 3 | 3 | 3 | 2 | M | moyen | — | forte | 1 | livrée (lot 256) |
| **A-21** | « Sorti, pas encore chez toi » | 3 | 3 | 3 | 3 | 2 | M | moyen | A-19, fraîcheur des sorties | forte | 1 | livrée (lots 254, 255, 257) ; mesure A-21.5 faite le 2026-12-08 : aucune date à venir connue (journal des lots) |
| **N-14** | L'enveloppe du mois | 3 | 2 | 3 | 3 | 2 | M | moyen | A-19, prix neuf des éditions | moyenne | 1 | proposée ; le budget du mois a quitté l'écran à la demande du propriétaire (lots 265, 380) : à confirmer avant de la reprendre |
| **A-24** | Le mur plein | 3 | 3 | 3 | 3 | 2 | M | moyen | A-21 ; A-22 pour le volet | forte | 1 | livrée (lot 255) |
| F-06 | Tenir avec une grande collection (mesurer d'abord) | 2 | 1 | 2 | 2 | 1 | S puis M-L | moyen | mesure d'abord | moyenne | 1 | proposée ; rien n'est mesuré |
| **A-22** | Choisir, puis agir | 3 | 3 | 3 | 3 | 1 | M | moyen | N-10 pour l'annulation groupée | forte | 2 | en cours : Sorties (lot 251), À acheter (254), accueil (258) ; close sur Collection (330), plage à choisir sur l'étagère de la fiche ; restent les tuiles de la fiche, qui ajoutent en un appui, et la déconnexion en un appui |
| N-10 | Journal, annulation, corbeille | 3 | 2 | 3 | 3 | 2 | L | moyen | événements publiés | forte | 2 | en cours : tout retrait se défait (lot 328) ; restent le journal, la corbeille de 30 jours, l'annulation d'un import |
| **A-20** | La fiche selon la nature de l'objet | 3 | 3 | 3 | 3 | 2 | L | fort | A-19, A-22 | forte | 2 | en cours : objet unique, longue série repliée, extensions, série d'un tome (lots 331 à 333, 432) ; reste la nature par catégorie |
| **N-13** | La palette | 3 | 3 | 3 | 3 | 2 | M-L | moyen | recherche chez soi, A-18, N-12 | forte | 3 | en cours : bureau et téléphone, « frieren 14 », réponses calculées (lots 334 à 337, 434) ; restent l'aperçu, le prix et « Mettre de côté » sous le geste |
| A-11 | Annonce : coller suffit, « je l'ai acheté » | 3 | 2 | 3 | 3 | 3 | M | moyen | A-25 | forte | 3 | en cours : « je l'ai acheté », refaire une analyse (lots 376, 426) ; restent les doublons « à revendre » |
| A-17 | Des erreurs qui se rattrapent | 2 | 2 | 2 | 2 | 1 | M | faible | — | forte | 3 | en cours : écran de secours, messages internes tus (lot 377) ; restent un seul format d'erreur, la validation déclarative des saisies |
| A-07 | Le mode « En boutique » | 3 | 3 | 3 | 3 | 2 | L | moyen | clé d'unicité par ajout | forte | 4 | en cours : où en est le tome au scan (lots 268, 399), copie, recherche et liste de magasin sans réseau (240, 356, 362) ; restent l'ajout et le scan sans réseau, les prix sous la réponse |
| A-02 | Gérer son compte | 3 | 1 | 2 | 2 | 1 | M | moyen | — | forte | 5 | livrée (lots 378, 435) |
| A-13 | Export complet, import sûr | 2 | 1 | 2 | 3 | 1 | M | faible | — | forte | 5 | livrée (lot 431) |
| F-05 | Page « Santé de l'installation » | 2 | 2 | 2 | 2 | 2 | M | faible | F-02 ; vit dans A-27 | forte | 5 | livrée (lot 428) |
| F-07 | Garder les quotas partagés | 2 | 1 | 2 | 2 | 1 | M | faible | — | forte | 5 | livrée pour l'IA (lot 430) ; la recherche de tomes n'est pas plafonnée |
| N-04 | Être prévenu des sorties (le compteur d'abord) | 3 | 3 | 2 | 3 | 1 | S puis L | moyen | A-21, puis table de tâches | forte | 1 puis ens. | proposée ; le compteur est refusé (2026-12-10), reste la notification |

## P2 - Forte valeur

| Id | Proposition | Val | Fréq | Coh | Strat | Diff | Effort | Risque | Dépend de | Confiance | Phase | Statut |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| F-08 | Documents d'accord avec le code | 1 | 1 | 3 | 2 | 1 | S-M | faible | — | forte | 0 | livrée (2026-12-24) |
| **A-23** | Cinq places au pouce | 2 | 3 | 2 | 2 | 1 | S | faible | N-13 | moyenne | 3 | livrée (lot 338) |
| **A-26** | Collection : trois vues | 3 | 2 | 3 | 2 | 1 | L | moyen | A-22, A-28 | moyenne | 3 | en cours : cinq tranches (lots 339 à 343) ; restent les éditeurs dans les chiffres, la lecture d'une très grande collection, le sort de « Compact » |
| **A-25** | Une seule page pour l'analyse | 2 | 2 | 3 | 2 | 2 | M | faible | A-11, N-14 | forte | 3 | en cours : « Je l'ai acheté » (lot 376), une analyse gardée se relance (2026-12-24) ; reste une seule adresse au lieu de quatre |
| N-12 | S'installer et arriver par un raccourci | 2 | 3 | 2 | 2 | 2 | S-M | moyen | — | forte | 4 | en cours : raccourcis et partage (lot 426) ; reste l'invite d'installation |
| N-08 | Code-barres des jeux, codes appris | 3 | 2 | 2 | 2 | 3 | M | faible | — | forte | 4 | livrée (lot 433) |
| **N-15** | Premiers pas depuis le catalogue commun | 3 | 1 | 2 | 3 | 3 | S-M | moyen | A-22, F-03 | moyenne | 5 | livrée (lot 381) |
| N-07 | Arriver avec sa collection (tableur) | 3 | 1 | 2 | 3 | 2 | L | moyen | F-07, table de tâches | moyenne | 5 | proposée |
| A-12 | Liste de cadeaux avec réservation | 2 | 1 | 2 | 1 | 2 | S-M | faible | — | moyenne | 5 | retirée (lot 500), refusée par le propriétaire le 2026-12-28 |
| **A-27** | Administration en trois vues | 2 | 1 | 3 | 2 | 1 | M | faible | F-02, F-05, A-18, F-03 | forte | 5 | en cours : sauvegarde (lot 249), rôles (352), doublons (365), œuvres à corriger (366, 367) ; santé et invitations (428, 435) ; reste la page unique en trois vues |
| A-18 | Soigner les doublons du catalogue | 2 | 1 | 3 | 2 | 1 | M | moyen | — | forte | 5 | en cours : accents repliés (lots 349, 353), fusion (365), titres proches au scan (399) ; reste « C'est la même œuvre ? » à l'ajout hors du scan |
| A-14 | Simplifier la fiche | 3 | 3 | 3 | 2 | 1 | L | fort | A-20 (dessinée) | forte | 2 puis ens. | en cours : notes et commentaires sur la page (lots 360, 361) ; restent éditions et classement à sortir du volet, le mode Éditer, le découpage du fichier (1 796 lignes) |
| A-10 | Mettre les jeux au niveau du manga | 2 | 2 | 3 | 3 | 2 | M | faible | A-20 | moyenne | ens. | en cours : console de l'exemplaire (lot 203), extensions possédées et manquantes (300, 333) ; restent l'état de la boîte, la région, le support |
| N-09 | Le bilan de l'année | 2 | 1 | 2 | 2 | 2 | M | faible | N-14 | forte | ens. | livrée |
| N-11 | Étiquettes et listes personnelles | 2 | 2 | 2 | 1 | 1 | M | faible | — | moyenne | ens. | proposée |
| A-16 | Fiabiliser l'IA | 2 | 1 | 2 | 2 | 1 | S-M | faible | — | forte | ens. | livrée (lot 427) |
| F-09 | Une trace d'usage locale et privée | 1 | 1 | 2 | 3 | 1 | S | faible | F-05 | forte | ens. | proposée |

## P3 - Différenciante

| Id | Proposition | Val | Fréq | Coh | Strat | Diff | Effort | Risque | Dépend de | Confiance | Phase | Statut |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| D-03 | Chercher d'occasion en un geste | 3 | 2 | 3 | 3 | 3 | S | faible | vit dans A-22 | forte | 2 | livrée (lot 329) |
| D-08 | L'atelier du catalogue | 2 | 2 | 3 | 2 | 2 | M | faible | F-03, A-18 | forte | ens. | en cours : œuvres à vérifier et à corriger (lots 366, 367) ; restent la liste des jaquettes, totaux et dates qui manquent, et son compteur |
| D-04 | Analyse d'annonce pour les jeux | 2 | 1 | 3 | 3 | 3 | L | moyen | N-08 ; D-02 (reportée) | moyenne | ens. | proposée |
| D-06 | Entre proches de l'installation | 3 | 2 | 2 | 3 | 3 | L | fort | F-03, N-15 | moyenne | ens. | en cours : amis (lots 308, 309), activité et commentaires ouverts (358, 359), cadeaux (382) ; restent « Chez qui ? » sur la fiche et « l'a déjà » au moment d'acheter |

## P4 - Exploratoire

| Id | Proposition | Ce qu'il faut valider d'abord | Statut |
|---|---|---|---|
| X-01 | Nouveaux univers par connecteur | Lequel te servirait ? | proposée |
| X-02 | Reconnaître un objet sans code-barres | Coût et fiabilité | proposée |
| X-03 | L'inventaire annuel | Besoin ou corvée ? | proposée |
| X-04 | Photos de ses exemplaires | Stockage et sauvegarde | proposée |
| X-05 | Objectifs personnels | Risque de gadget | proposée |
| X-06 | L'étagère fidèle | Beaucoup d'interface pour peu d'usage | proposée |
| X-07 | Vitrine publique figée | Le lien de partage suffit-il ? | proposée |

---

## Remplacées, refusées, reportées par la révision

Aucune fiche n'est effacée : elles restent dans [06](06-ameliorations.md) et [07](07-nouvelles-fonctions.md), avec une ligne « Révision ».

| Id | Proposition | Niveau en v1 | Statut | La raison, en une phrase |
|---|---|---|---|---|
| A-03 | Sorties : un appui n'écrit plus | P1 | `remplacée` par A-22 | Le principe vaut pour tous les écrans ; A-22 commence par celui-ci |
| A-04 | Un accueil qui ne bouge plus | P1 | `remplacée` par A-24 | La bande « À faire » est un arriéré en tête d'écran ; le gel contredit la direction retenue |
| A-08 | Chercher, trier, filtrer dans ma collection | P1 | `remplacée` par N-13 et A-26 | Chercher partout va dans la palette ; filtrer et trier vont dans Collection |
| A-09 | Une liste d'achats qui s'organise | P2 | `remplacée` par A-19 | Trois champs à remplir par envie ; l'ordre vient de l'intention par série |
| N-03 | Un budget qui dit vrai | P1 | `remplacée` par N-14 | Dépendait d'une saisie par exemplaire ; l'enveloppe compte seule |
| D-01 | Le plan d'achat | P3 | `remplacée` par A-19 et N-14 | « Les prochains » et l'enveloppe montrent le plan sans calculateur |
| A-06 | Une destination « Moi » | P2 | `refusée` | Retire « Partager », que le cap du produit pose comme essentiel, et crée un sous-menu |
| N-05 | Lire : état, pile, journal | P1 | `refusée` | Le propriétaire a retiré « À lire » ; le marque-page « Où j'en étais » suffit |
| D-07 | Un assistant qui agit | P3 | `refusée` | Le propriétaire a retiré « Demander à ma collection » ; la palette répond sans conversation |
| A-01 | La vie d'un exemplaire | P1 | `reportée` | Demande de décrire chaque objet à la main. Reviendrait avec le besoin de connaître la valeur réelle de sa collection |
| N-01 | Le rangement | P2 | `reportée` | Reviendrait avec plusieurs lieux de stockage |
| N-02 | Les prêts | P2 | `reportée` | Reviendrait si tu prêtes souvent (question ouverte) |
| N-06 | Jouer : parties, jeux en cours | P2 | `reportée` | Reviendrait avec une place plus grande des jeux |
| D-02 | Cote d'occasion et inventaire | P3 | `reportée` | Dépend d'A-01 |
| D-05 | Le cycle de revente | P3 | `reportée` | Reviendrait si tu revends souvent (question ouverte) |

---

## Les gains rapides

Effort court, effet immédiat. À faire en premier, quel que soit le reste.

| Id | Proposition | Pourquoi maintenant |
|---|---|---|
| F-10 | Un `main` qui se construit | Rien ne se livre sans cela |
| F-02 (fin) | Sauvegarde avant migration, restauration sur l'installation réelle | Deux points pour clore |
| A-22 (premier écran) | Sorties : un appui n'écrit plus | Seul écran qui écrit par accident (l'ancien A-03) |
| A-28 | Des chiffres qui disent ce qu'ils couvrent | Un chiffre faux est affiché en grand |
| A-05 | Un seul vocabulaire | Chaque écran neuf aggrave le mélange |
| A-15 | Brancher ou retirer ce qui est muet | Règle du dépôt : « livré mais inatteignable » |
| D-03 | Chercher d'occasion en un geste | Un simple lien, grande valeur |

## Les chantiers qui débloquent les autres

| Chantier | Ce qu'il débloque |
|---|---|
| **A-19 - L'intention sur la série** | A-21, A-24, N-14, A-20 |
| **A-22 - Le volet, la barre d'actions, le message** | A-24, A-20, A-26, D-03, N-15 |
| **Événements publiés et table d'historique** (voir [09](09-technique.md)) | N-10 (donc A-22), F-03, N-09 |
| **Le prix neuf des éditions** | N-14, A-28, N-09 |
| **La recherche dans sa collection, côté serveur** | N-13 (donc A-23) |
| **Table de tâches** | N-04, N-07, analyses longues |
| **Clé d'unicité par ajout** | A-07 (écriture hors ligne) |

## Ce qui demande une décision avant tout travail

Le détail de chaque question est dans [14](14-questions-ouvertes.md).

| Proposition | La décision |
|---|---|
| F-10 | Tranché le 2026-12-04 : la suppression était un accident, le fichier est rétabli (lot 247) |
| A-19 | Les trois mots de l'intention ; le seuil de six mois |
| N-14 | Accepter une question de prix par série quand les sources ne le donnent pas |
| A-21, A-22 | L'état « commandé » existe-t-il ? |
| A-23, N-13 | Ce qu'ouvre le bouton central du téléphone : la palette ou le scan |
| A-26 | La place des classements personnels |
| N-15, A-27 | Qui peut inviter ; ce qu'un compte neuf voit du catalogue commun |
| A-10, N-08, D-04 | Quelle place ont les jeux chez toi ? |
| N-02, D-05 (reportées) | Prêtes-tu ? Revends-tu ? |
