# 12 - Feuille de route

**Version 2, du 2026-12-04.** Elle remplace celle du 2026-12-03, gardée en bas de page. Elle découpe en phases la cible décrite dans [vision/](vision/01-experience-cible.md) et dessinée dans [maquettes/](maquettes/index.html). Les raisons du changement sont dans la [relecture critique](revision/01-relecture-critique.md).

Chaque phase livre quelque chose d'utile toute seule : on peut s'arrêter après n'importe laquelle.

**Pas de dates.** Le rythme du projet est irrégulier (des salves de plusieurs dizaines de lots, puis des creux). Les phases se comptent en lots. Les nombres de lots sont des estimations tirées de l'échelle d'effort de [06](06-ameliorations.md) (S = un lot, M = deux à quatre, L = cinq ou plus) : aucune n'a été vérifiée par un essai.

## Ce qui change par rapport à la v1

| La v1 | La v2 | Pourquoi |
|---|---|---|
| Deux lots de fond pour un lot de surface ; dix à treize lots de fond avant le premier gain visible | **Dans chaque phase, un lot sur deux se voit.** Chaque fondation voyage avec le gain qui en a besoin | C'est la règle du propriétaire, notée avant l'audit : « la moitié des lots doivent se voir » |
| Tout tournait autour d'A-01 (la vie d'un exemplaire) : sept propositions en dépendaient | Tout tourne autour d'**A-19** (le prochain) et d'**A-22** (choisir, puis agir) | A-01 demande de décrire chaque objet à la main ; la règle du produit est « zéro saisie » |
| Une phase « Trancher » avant d'écrire une ligne | Les questions sont dans [14](14-questions-ouvertes.md) ; chacune est rattachée à la phase qu'elle bloque | Aucune ne bloque les phases 0 et 1 ; l'accord pour F-10 est donné (2026-12-04) |
| Une phase « Unifier » qui attendait des planches | Les planches existent : chaque phase renvoie à ses maquettes | — |
| Rien sur l'état du dépôt | Une phase 0 : `main` ne se construit plus | Vu en lançant l'app pour la révision |

## Vue d'ensemble

| Phase | Nom | Le gain qui se voit | La fondation qui voyage avec | Lots estimés |
|---|---|---|---|---|
| 0 | Remettre d'aplomb | Plus un chiffre ni un texte faux en grand | Un `main` qui se construit ; la sauvegarde close | 8 à 11 |
| 1 | « Le prochain » | L'Accueil, les Sorties et À acheter montrent ce qui se traite maintenant, pas l'arriéré | Le socle à jour ; la mesure avec une grande collection | 12 à 18 |
| 2 | « Choisir, puis agir » | Un volet, une barre d'actions, un retour : la même façon d'agir partout. Une fiche selon la nature de l'objet | L'historique des gestes ; le catalogue commun protégé | 15 à 20 |
| 3 | « Un champ » | La palette, Collection en trois vues, une seule page d'analyse. Trente adresses deviennent quatorze | Les redirections ; des erreurs qui se rattrapent | 17 à 23 |
| 4 | « Dehors » | En boutique : la réponse en deux appuis, même sans réseau | La clé d'unicité par ajout ; un essai sur un vrai téléphone | 8 à 12 |
| 5 | « Arriver et partager » | Un compte neuf est chez lui en dix minutes ; la page publique ; l'administration en une page | Les quotas partagés ; la table de tâches ; l'export complet | 20 à 28 |
| Ensuite | Selon l'usage | Être prévenu, le bilan de l'année, les jeux | — | selon l'envie |

Les phases 1 à 3 se suivent : chacune s'appuie sur la précédente. Les phases 4 et 5 peuvent s'échanger, ou passer avant la 3.

---

## Phase 0 - Remettre d'aplomb

*Ce qui est livré mais cassé.* Que des lots courts.

| Ordre | Id | Proposition | Pourquoi ici |
|---|---|---|---|
| 1 | F-10 | Un `main` qui se construit | Rien ne se livre tant que le dépôt ne se construit pas. Accord donné le 2026-12-04 : F-10.1 faite au lot 247, F-10.2 reste |
| 2 | F-02 (fin) | La sauvegarde avant chaque migration, la restauration sur l'installation réelle, la date de la dernière sauvegarde à l'écran | La sauvegarde de nuit est livrée (lot 246) ; il reste ces trois points pour la clore |
| 3 | A-28 | Des chiffres qui disent ce qu'ils couvrent | « Valeur 29,80 € » s'affiche en grand alors que le prix est connu pour 2 objets sur 96 |
| 4 | A-15 | Brancher ou retirer ce qui est muet | Règle du dépôt : « livré mais inatteignable » |
| 5 | A-05 | Un seul vocabulaire | Les mots de la cible (objet, série, catégorie) se posent avant de redessiner les écrans |
| 6 | F-08 | Documents d'accord avec le code | Les lots suivants s'appuient sur ces documents |

**À la fin** : `main` se construit et un contrôle l'empêche de casser à nouveau. Une restauration a été faite sur l'installation réelle. Aucun chiffre ne s'affiche sans dire ce qu'il couvre.

**Maquettes** : Collection, état « le chiffre déplié » ; Administration, vue Santé (la ligne de sauvegarde).

---

## Phase 1 - « Le prochain »

*La boucle de la semaine : qu'est-ce qui sort, qu'est-ce que j'achète.* C'est le cœur du produit, et l'endroit où l'app trompe le plus aujourd'hui (« 378 tomes à acheter », « Dépensé en décembre 0,00 € »).

| Ordre | Id | Proposition | Pourquoi ici |
|---|---|---|---|
| 1 | A-19 | Le prochain, pas le reste | Les trois autres lisent l'intention posée sur la série. L'état existe déjà : il reçoit une valeur de départ et des mots |
| 2 | A-21 | « Sorti, pas encore chez toi » | Le maillon qui manque entre Sorties et À acheter. Il donne son compteur à l'onglet Sorties (premier pas de N-04) |
| 3 | N-14 | L'enveloppe du mois | Le budget existe et reste à zéro : il compte tout seul, au prix neuf |
| 4 | A-24 | Le mur plein | L'Accueil montre toute la collection, sans trou. En phase 1 un appui ouvre la fiche ; le volet arrive en phase 2 |
| en parallèle | F-04 | Socle à jour, audit des dépendances, parcours automatiques en deux largeurs | P0. Les parcours automatiques protègent toutes les phases suivantes, qui touchent chaque écran |
| en parallèle | F-06 (mesure) | Mesurer l'app avec une grande collection | Le mur montre tout : savoir d'abord s'il tient à plusieurs milliers d'objets |

**À la fin** : À acheter titre « 12 prochains » et plus « 378 tomes ». Un tome sorti la semaine dernière se voit au même endroit sur trois écrans. L'enveloppe dit ce qu'il reste et ce qu'elle ne sait pas. L'Accueil n'a plus de case vide.

**À valider avant** : compter ce que les sources de métadonnées donnent réellement comme prix neuf. Si la couverture reste faible, N-14 commence par la question posée une fois par série. Les mots de l'intention et le seuil de six mois sont des questions ouvertes ([14](14-questions-ouvertes.md)).

**Risque** : N-14 repose sur une donnée presque absente aujourd'hui (2 objets sur 96 dans la copie vue).

**Maquettes** : Accueil ; Sorties ; À acheter. Scénarios « Deux sorties cette semaine » et « Le début du mois ».

---

## Phase 2 - « Choisir, puis agir »

*Une seule façon d'agir.* Aujourd'hui chaque écran a la sienne : un appui écrit sur Sorties, ouvre ailleurs, et les gestes groupés n'existent que sur la fiche.

| Ordre | Id | Proposition | Pourquoi ici |
|---|---|---|---|
| 1 | A-22 (premier écran) | Sur Sorties, un appui ouvre le volet au lieu d'écrire | C'est l'ancien A-03 : le seul écran qui écrit par accident. Sans dépendance |
| 2 | N-10 (annulation) | Annuler un geste, même groupé | A-22 promet un retour sur chaque geste : l'annulation côté serveur vient avant la barre d'actions |
| 3 | A-22 (le reste) | Le volet, la barre d'actions, le message : puis un écran par lot | Accueil, Sorties, À acheter, Collection |
| 4 | D-03 | Chercher d'occasion en un geste | Un lien, dans le volet et dans la barre |
| 5 | A-20 | La fiche selon la nature de l'objet | Série, objet unique, objet à extensions. Par tranches : la forme « objet unique » d'abord. Les simplifications d'A-14 suivent la même maquette, plus tard |
| 6 | N-10 (le reste) | Le journal, la corbeille | « Un appui ne détruit jamais » devient vrai partout |
| en parallèle | F-03 | Protéger le catalogue commun | Partage la table d'historique avec N-10 |

**À la fin** : aucun écran n'écrit au premier appui. Chaque écriture se défait. Un jeu vidéo n'affiche plus « 1 sur 1, complet ». Personne ne peut retirer un tome qu'un autre compte possède.

**Chantier structurant** : la publication des événements et la table d'historique ([09](09-technique.md)).

**Risque** : A-20 touche le plus gros fichier de l'app. À livrer par tranches, chacune vérifiée sur les trois natures.

**Maquettes** : Formes communes (le volet, la barre d'actions, le message) ; Fiche, trois natures. Scénario « Ranger un dimanche ».

---

## Phase 3 - « Un champ »

*Moins d'endroits, un seul champ.* C'est la phase qui change la structure : à faire **une fois**.

| Ordre | Id | Proposition | Pourquoi ici |
|---|---|---|---|
| 1 | — | Les redirections | Dix-sept adresses bougent : aucun lien enregistré ne doit casser (règle 7 de l'[architecture](vision/02-architecture-information.md)) |
| 2 | N-13 | La palette | Chercher, savoir, ajouter. Remplace la page Catalogue et le second champ de recherche |
| 3 | A-23 | Cinq places au pouce | Sur téléphone, « Chercher » devient le bouton central. Dépend de la palette |
| 4 | A-26 | Collection : trois vues | Étagères, Classement, Liste. Le chiffre déplié remplace la page Statistiques |
| 5 | A-25 (avec A-11) | Une seule page pour l'analyse | Trois adresses deviennent une ; « je l'ai acheté » ferme la boucle et donne un prix payé à l'enveloppe |
| en parallèle | A-17 | Des erreurs qui se rattrapent | Une barrière d'erreur avant de déplacer des écrans |

**À la fin** : Ctrl K répond de partout. La barre garde cinq destinations et n'a plus de page « Catalogue ». Quatorze adresses, et les anciennes redirigent.

**À valider avant** : la place des listes de classement personnelles, que les maquettes ne couvrent pas ([14](14-questions-ouvertes.md)). Ce que le bouton central ouvre sur téléphone : la palette ou le scan.

**Risque** : la recherche dans sa propre collection n'existe pas côté serveur. Sans elle la palette ne tient pas sa promesse « chez toi d'abord ».

**Maquettes** : Palette ; Collection ; Analyser une annonce. Scénario « Un lot d'occasion ».

---

## Phase 4 - « Dehors »

*L'app hors de la maison.*

| Ordre | Id | Proposition | Pourquoi ici |
|---|---|---|---|
| 1 | A-07 (lecture) | « En boutique » : un écran, une réponse, « tu l'as déjà » avant d'écrire | La question la plus fréquente hors de chez soi |
| 2 | N-12 | S'installer et arriver par un raccourci | Du lancement à la réponse en deux appuis |
| 3 | N-08 | Code-barres des jeux, codes appris | « En boutique » doit répondre aussi pour un jeu |
| 4 | A-07 (écriture) | Ajouts en attente sans réseau | Demande la clé d'unicité par ajout |

**À la fin** : du lancement de l'app à « est-ce que je l'ai ? », deux appuis. Sans réseau, l'app répond avec la copie de la veille et le dit.

**À valider avant** : essayer le scan et l'installation sur un vrai iPhone. Le journal dit que cela n'a jamais été fait.

**Maquettes** : En boutique. Scénario « Samedi en boutique ».

---

## Phase 5 - « Arriver et partager »

*Les autres : celui qui arrive, celui à qui l'on montre, celui qui administre.*

| Ordre | Id | Proposition | Pourquoi ici |
|---|---|---|---|
| 1 | A-02 | Gérer son compte | Changer ou retrouver son mot de passe sans passer par la base. **Sans dépendance : ce lot peut remonter à tout moment**, et doit le faire dès qu'un compte est bloqué |
| 2 | N-15 | Premiers pas depuis le catalogue commun | Un compte neuf coche ce qu'il a parmi ce que l'installation connaît déjà |
| 3 | N-07 | Arriver avec sa collection (tableur) | Demande la table de tâches et F-07 |
| 4 | A-12 | La page publique, la liste de cadeaux avec réservation | Ce qu'on montre à quelqu'un qui n'a pas de compte |
| 5 | A-27 (avec F-05, A-18) | Administration en trois vues | Santé, Comptes, Catalogue : cinq pages deviennent une |
| en parallèle | F-07 | Garder les quotas partagés | Un import ne doit pas couper l'IA et la recherche pour tous |
| en parallèle | A-13 | Export complet, import sûr | Partir avec tout |

**À la fin** : un compte neuf a ses cinquante premiers objets en dix minutes, sans rien taper. Le responsable lit sur une page si tout va bien.

**À valider avant** : qui a le droit d'inviter ; ce qu'un compte neuf voit du catalogue commun ([14](14-questions-ouvertes.md)).

**Maquettes** : Premiers pas ; Partager et page publique ; Profil ; Administration. Scénarios « Nico arrive », « Montrer à Noël », « Tenir l'installation ».

---

## Ensuite - selon l'usage

Rien ici n'est nécessaire à la cible. À choisir quand le besoin se présente.

| Id | Proposition | Condition |
|---|---|---|
| N-04 | Être prévenu des sorties (la notification) | Le compteur existe depuis la phase 1 ; la notification demande la table de tâches |
| N-09 | Le bilan de l'année | N-14. À livrer avant un mois de décembre |
| A-14 | Simplifier la fiche : ce qu'A-20 n'a pas déjà fait (une seule grille, corriger sur place) | A-20 |
| A-10 | Mettre les jeux au niveau du manga | A-20 |
| N-11 | Étiquettes et listes personnelles | La décision sur les classements personnels |
| A-16 | Fiabiliser l'IA | — |
| F-06 (corrections) | Corriger ce qui dépasse une seconde | La mesure de la phase 1 |
| F-09 | Une trace d'usage locale et privée | F-05 |
| D-08 | L'atelier du catalogue | F-03, A-18 |
| D-04 | Analyse d'annonce pour les jeux | Si les jeux comptent |
| D-06 | Entre proches | N-15 est son premier pas. À demander aux autres comptes : veulent-ils se voir ? |
| X-01 à X-07 | Idées exploratoires | Un essai sur planche d'abord |

**Reportées**, jusqu'à ce qu'un besoin s'exprime : A-01, N-01, N-02, N-06, D-02, D-05 (voir le [journal des évolutions](revision/02-journal-des-evolutions.md)).

---

## Les dépendances, en un schéma

```
F-10 ─► tout le reste
F-02 ─► F-05 ─► A-27

A-19 ─┬─► A-21 ─┬─► A-24 (les grandes tuiles)
      │         └─► N-04 (le compteur, puis la notification)
      ├─► N-14 ─┬─► A-25
      │         └─► N-09
      └─► A-20 ─► A-14, A-10

Prix neuf des éditions ─► N-14, A-28 ─► A-26

Événements publiés ─┬─► N-10 ─► A-22 ─┬─► A-24 (le volet)
                    │                 ├─► A-20
                    │                 ├─► A-26
                    │                 ├─► D-03
                    │                 └─► N-15
                    └─► F-03 ─► N-15, A-27

Recherche chez soi ─► N-13 ─► A-23
Redirections ─► N-13, A-26, A-25, A-27

Clé d'unicité par ajout ─► A-07 (écriture hors ligne)
Table de tâches ─┬─► N-07
                 └─► N-04 (la notification)
F-07 ─► N-07
```

## Si tu n'as que cinq lots

Dans cet ordre :

1. **F-10** : `main` se construit à nouveau.
2. **F-02** : la sauvegarde avant migration, et une restauration sur l'installation réelle.
3. **A-22, premier écran** : les Sorties n'écrivent plus au premier appui.
4. **A-28** : chaque chiffre dit ce qu'il couvre.
5. **A-19, premier lot** : À acheter titre les prochains, pas les 378.

Les trois premiers réparent ce qui est cassé ; les deux derniers se voient dès l'ouverture de l'app.

## Ce que la feuille de route évite

- **Aucune phase sans rien à voir.** Un lot sur deux change un écran.
- **Aucune refonte d'un bloc.** La cible s'atteint écran par écran ; l'app reste cohérente après chaque lot. La barre ne change pas avant la phase 3.
- **Aucune adresse retirée sans redirection.**
- **Aucune saisie nouvelle.** Ce qui demande de décrire chaque exemplaire à la main est reporté.
- **Aucun chantier technique sans besoin** : chaque brique (historique, table de tâches, clé d'unicité) arrive avec la fonction qui en a besoin.

## Ce qui n'a pas été vérifié

- Les nombres de lots : des estimations.
- La couverture réelle du prix neuf par les sources de métadonnées : non mesurée. Elle décide de la forme de N-14.
- La tenue du mur avec plusieurs milliers d'objets : c'est l'objet de F-06.
- L'ordre des phases 4 et 5 dépend de l'usage réel hors de chez soi, que rien ne mesure.

---

## Pour mémoire : la feuille de route de la v1 (2026-12-03)

Les neuf phases de la v1, et ce que chacune devient.

| Phase v1 | Ce qu'elle contenait | Ce qu'elle devient |
|---|---|---|
| 0 - Trancher | Quatre questions | « Plusieurs personnes » : tranché le 2026-12-03. « Lire » : considéré tranché par le retrait de « À lire » (à confirmer). Les jeux, les prêts et la revente restent ouverts dans [14](14-questions-ouvertes.md) |
| 1 - Mettre en sûreté | F-02, F-04, F-01, F-03, A-02, F-07 | F-01 livrée. F-02 se clôt en phase 0. F-04 voyage avec la phase 1, F-03 avec la phase 2, A-02 et F-07 avec la phase 5 |
| 2 - Réparer ce qui trompe | A-03, A-04, A-15, A-05, A-17, F-08 | A-03 et A-04 sont remplacées par A-22 et A-24. A-15, A-05 et F-08 sont en phase 0, A-17 en phase 3 |
| 3 - Rendre sa vie à l'objet | A-01, N-03, A-11, A-13, D-03 | A-01 reportée. N-03 remplacée par N-14 (phase 1). D-03 en phase 2, A-11 en phase 3, A-13 en phase 5 |
| 4 - Raccourcir les gestes | A-08, A-07, N-12, A-09, F-05, F-06 | A-08 devient N-13 et A-26 (phase 3). A-09 est remplacée par A-19. A-07 et N-12 font la phase 4. F-06 se mesure en phase 1, F-05 arrive en phase 5 |
| 5 - Unifier | N-05, A-14, A-06, A-18 | N-05 et A-06 refusées. A-14 suit la maquette d'A-20 (phase 2), ses restes passent « ensuite ». A-18 en phase 5 |
| 6 - Ouvrir de nouvelles capacités | N-04, N-10, N-07, N-08, A-10, N-06 | N-10 remonte en phase 2. N-08 en phase 4, N-07 en phase 5. N-04 et A-10 : « ensuite ». N-06 reportée |
| 7 - Aller plus loin | N-01, N-02, N-09, N-11, A-12, A-16 | N-01 et N-02 reportées. A-12 en phase 5. Le reste : « ensuite » |
| 8 - Se distinguer | D-01 à D-08, X-01 à X-07 | D-01 remplacée, D-07 refusée, D-02 et D-05 reportées. D-03 en phase 2. Le reste : « ensuite » |

La v1 complète de ce fichier se retrouve dans l'historique du dépôt (commit `5fb20dba`).
