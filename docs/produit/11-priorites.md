# 11 - Priorités

Le tableau de toutes les propositions. **C'est ici, et seulement ici, que vit le statut de chacune.**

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

**Statuts** : `proposée`, `acceptée`, `en cours`, `livrée`, `reportée`, `refusée`. Tout est `proposée` au 2026-12-03, sauf F-01 (`livrée` le 2026-12-03 ; pas encore vérifiée sur le NAS).

**Décision du 2026-12-03** : l'installation sert plusieurs personnes (question 1 de [14](14-questions-ouvertes.md)). Les priorités de F-01, F-03, F-07 et D-06 ne sont donc plus sous condition, et F-06 passe en P1.

---

## P0 - Critique

| Id | Proposition | Val | Fréq | Coh | Strat | Diff | Effort | Risque | Dépend de | Confiance | Statut |
|---|---|---|---|---|---|---|---|---|---|---|---|
| F-02 | Sauvegarde automatique et restauration essayée | 3 | 1 | 2 | 3 | 1 | M | faible | — | forte | proposée |
| F-04 | Remettre le socle à jour | 2 | 1 | 2 | 3 | 1 | M | moyen | — | moyenne | proposée |
| F-01 | Cloisonner envies, classement, statistiques | 3 | 3 | 3 | 3 | 1 | S-M | moyen | — | forte | livrée |
| F-03 | Protéger le catalogue commun | 3 | 2 | 3 | 3 | 1 | M | faible | F-01 | forte | proposée |

## P1 - Essentielle

| Id | Proposition | Val | Fréq | Coh | Strat | Diff | Effort | Risque | Dépend de | Confiance | Statut |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A-03 | Sorties : un appui n'écrit plus | 3 | 3 | 3 | 2 | 1 | S | faible | — | forte | proposée |
| A-15 | Brancher ou retirer ce qui est muet | 2 | 2 | 3 | 2 | 1 | S | faible | — | forte | proposée |
| A-05 | Un seul vocabulaire | 2 | 3 | 3 | 2 | 1 | S | faible | — | forte | proposée |
| A-04 | Un accueil qui ne bouge plus | 2 | 3 | 3 | 2 | 1 | S | faible | — | forte | proposée |
| A-01 | La vie d'un exemplaire | 3 | 2 | 3 | 3 | 2 | M | moyen | — | forte | proposée |
| N-03 | Un budget qui dit vrai | 3 | 2 | 3 | 3 | 2 | M | faible | A-01 | forte | proposée |
| A-11 | Annonce : coller suffit, « je l'ai acheté » | 3 | 2 | 3 | 3 | 3 | M | moyen | A-01 | forte | proposée |
| A-07 | Le mode « En boutique » | 3 | 3 | 3 | 3 | 2 | L | moyen | clé d'unicité par ajout | forte | proposée |
| N-05 | Lire : état, pile, journal | 3 | 3 | 3 | 3 | 2 | M | moyen | — | forte | proposée |
| A-08 | Chercher, trier, filtrer dans ma collection | 3 | 3 | 2 | 2 | 1 | M | faible | — | forte | proposée |
| N-04 | Être prévenu des sorties (résumé dans l'app d'abord) | 3 | 3 | 2 | 3 | 1 | S puis L | moyen | table de tâches | forte | proposée |
| A-02 | Gérer son compte | 3 | 1 | 2 | 2 | 1 | M | moyen | — | forte | proposée |
| A-13 | Export complet, import sûr | 2 | 1 | 2 | 3 | 1 | M | faible | — | forte | proposée |
| A-17 | Des erreurs qui se rattrapent | 2 | 2 | 2 | 2 | 1 | M | faible | — | forte | proposée |
| F-05 | Page « Santé de l'installation » | 2 | 2 | 2 | 2 | 2 | M | faible | F-02 | forte | proposée |
| F-06 | Tenir avec une grande collection (mesurer d'abord) | 2 | 1 | 2 | 2 | 1 | S puis M-L | moyen | mesure d'abord | moyenne | proposée |
| F-07 | Garder les quotas partagés | 2 | 1 | 2 | 2 | 1 | M | faible | — | forte | proposée |

## P2 - Forte valeur

| Id | Proposition | Val | Fréq | Coh | Strat | Diff | Effort | Risque | Dépend de | Confiance | Statut |
|---|---|---|---|---|---|---|---|---|---|---|---|
| N-10 | Journal, annulation, corbeille | 3 | 2 | 3 | 3 | 2 | L | moyen | événements publiés | forte | proposée |
| A-14 | Simplifier la fiche | 3 | 3 | 3 | 2 | 1 | L | fort | planches | forte | proposée |
| A-06 | Une destination « Moi » | 2 | 2 | 3 | 2 | 1 | M | moyen | N-05, planches | moyenne | proposée |
| A-09 | Une liste d'achats qui s'organise | 2 | 3 | 2 | 2 | 1 | M | faible | — | moyenne | proposée |
| N-07 | Arriver avec sa collection (tableur) | 3 | 1 | 2 | 3 | 2 | L | moyen | F-07, table de tâches | moyenne | proposée |
| N-08 | Code-barres des jeux, codes appris | 3 | 2 | 2 | 2 | 3 | M | faible | — | forte | proposée |
| A-10 | Mettre les jeux au niveau du manga | 2 | 2 | 3 | 3 | 2 | M | faible | A-01 | moyenne | proposée |
| N-06 | Jouer : parties, jeux en cours | 2 | 2 | 2 | 2 | 1 | M | faible | N-05 | moyenne | proposée |
| N-01 | Le rangement | 2 | 1 | 2 | 2 | 2 | M | faible | A-01 | moyenne | proposée |
| N-02 | Les prêts | 2 | 1 | 2 | 1 | 1 | S | faible | A-01 | moyenne | proposée |
| N-09 | Le bilan de l'année | 2 | 1 | 2 | 2 | 2 | M | faible | N-03, N-05 | forte | proposée |
| N-11 | Étiquettes et listes personnelles | 2 | 2 | 2 | 1 | 1 | M | faible | — | moyenne | proposée |
| N-12 | S'installer et arriver par un raccourci | 2 | 3 | 2 | 2 | 2 | S-M | moyen | — | forte | proposée |
| A-12 | Liste de cadeaux avec réservation | 2 | 1 | 2 | 1 | 2 | S-M | faible | — | moyenne | proposée |
| A-18 | Soigner les doublons du catalogue | 2 | 1 | 3 | 2 | 1 | M | moyen | — | forte | proposée |
| A-16 | Fiabiliser l'IA | 2 | 1 | 2 | 2 | 1 | S-M | faible | — | forte | proposée |
| F-08 | Documents d'accord avec le code | 1 | 1 | 3 | 2 | 1 | S-M | faible | — | forte | proposée |
| F-09 | Une trace d'usage locale et privée | 1 | 1 | 2 | 3 | 1 | S | faible | F-05 | forte | proposée |

## P3 - Différenciante

| Id | Proposition | Val | Fréq | Coh | Strat | Diff | Effort | Risque | Dépend de | Confiance | Statut |
|---|---|---|---|---|---|---|---|---|---|---|---|
| D-03 | Chercher d'occasion en un geste | 3 | 2 | 3 | 3 | 3 | S | faible | — | forte | proposée |
| D-01 | Le plan d'achat | 3 | 2 | 3 | 3 | 3 | M | moyen | N-03, A-09 | moyenne | proposée |
| D-05 | Le cycle de revente | 2 | 1 | 3 | 3 | 3 | M | faible | A-01, A-11 | moyenne | proposée |
| D-02 | Cote d'occasion et inventaire | 2 | 1 | 2 | 3 | 3 | M | moyen | A-01, A-11 | moyenne | proposée |
| D-08 | L'atelier du catalogue | 2 | 2 | 3 | 2 | 2 | M | faible | F-03, A-18 | forte | proposée |
| D-07 | Un assistant qui agit | 2 | 2 | 2 | 2 | 3 | L | fort | A-08, N-10 | moyenne | proposée |
| D-04 | Analyse d'annonce pour les jeux | 2 | 1 | 3 | 3 | 3 | L | moyen | D-02, N-08 | moyenne | proposée |
| D-06 | Entre proches de l'installation | 3 | 2 | 2 | 3 | 3 | L | fort | F-01, F-03, N-02 | moyenne | proposée |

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

## Les gains rapides

Effort court, effet immédiat. À faire en premier, quel que soit le reste.

| Id | Proposition | Pourquoi maintenant |
|---|---|---|
| A-03 | Sorties : un appui n'écrit plus | Seul écran qui écrit par accident |
| A-04 | Accueil : appui = ouvrir, consigne juste | Une consigne fausse est affichée |
| A-05 | Un seul vocabulaire | Chaque écran neuf aggrave le mélange |
| A-15 | Brancher ou retirer ce qui est muet | Règle du dépôt : « livré mais inatteignable » |
| D-03 | Chercher d'occasion en un geste | Un simple lien, grande valeur |
| N-02 | Les prêts | Un champ, une fois A-01 fait |
| F-01 | Ajouter le compte aux clés | Une migration courte |

## Les chantiers qui débloquent les autres

| Chantier | Ce qu'il débloque |
|---|---|
| **A-01 - La vie d'un exemplaire** | N-01, N-02, N-03, A-10, A-11, D-02, D-05 |
| **Table de tâches** (voir [09](09-technique.md)) | N-04, N-07, analyses longues |
| **Événements publiés et table d'historique** | N-10, F-03, N-09 |
| **Clé d'unicité par ajout** | A-07 (écriture hors ligne) |
| **N-03 - Budget vrai** | D-01, N-09 |
| **N-05 - Lire** | A-06, N-06, N-09 |

## Ce qui demande une décision avant tout travail

| Proposition | La décision |
|---|---|
| A-06, A-14, N-05 | Planches à faire trancher (règle du dépôt) |
| N-02, D-05 | Prêtes-tu ? Revends-tu ? |
| A-10, N-06, N-08, D-04 | Quelle place ont les jeux chez toi ? |
| D-07 | Veux-tu un troisième essai d'assistant ? |
