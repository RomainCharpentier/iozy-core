# Journal des évolutions (v1 du 2026-12-03 → v2 du 2026-12-04)

Ce que la révision change à l'audit, proposition par proposition. Rien n'est effacé : les fiches de la v1 restent dans [06](../06-ameliorations.md) et [07](../07-nouvelles-fonctions.md), chacune avec une ligne « Révision » quand elle bouge. Le statut de chacune vit toujours dans [11 - Priorités](../11-priorites.md).

Pourquoi ces changements : voir la [relecture critique](01-relecture-critique.md).

## En chiffres

| | v1 | v2 |
|---|---|---|
| Propositions | 54 | 68 |
| Nouvelles | — | 14 |
| Remplacées par une proposition plus large | — | 6 |
| Refusées, avec leur raison | 0 | 3 |
| Reportées | 0 | 6 |
| Gardées, dont 9 désormais dessinées | 54 | 39 |

Un statut nouveau s'ajoute à la liste du dossier : **`remplacée`**, suivi de l'identifiant qui prend la suite.

## Ce qui est nouveau

| Id | Proposition | En une phrase | Vient de |
|---|---|---|---|
| **F-10** | Un `main` qui se construit | Le dépôt ne se construit plus depuis le commit `cd5a8d22` : un fichier supprimé est encore importé | vu en lançant l'app |
| **A-19** | Le prochain, pas le reste | L'état d'une série existe (« En cours », « En pause », « Abandonnée ») : il reçoit une valeur de départ déduite et des mots plus justes ; les écrans ne montrent que le prochain tome | « 378 tomes à acheter » en titre |
| **A-20** | La fiche selon la nature de l'objet | Série, objet unique, objet à extensions : trois formes, plus de « 1 sur 1 complet » | précise A-14 |
| **A-21** | « Sorti, pas encore chez toi » | Un état à part entière, montré par le même objet sur l'Accueil, les Sorties et À acheter | maillon absent de la v1 |
| **A-22** | Choisir, puis agir | Un volet, une barre d'actions, un retour : une seule façon d'agir sur tous les écrans | généralise A-03 |
| **A-23** | Cinq places au pouce | Sur téléphone, « Chercher » devient le bouton central ; la sortie demande un deuxième geste. Le thème, l'administration et la sortie gardent leur place | six cibles au pouce |
| **A-24** | Le mur plein | L'accueil montre toute la collection, sans trou, avec un seul chiffre d'actualité | remplace A-04 |
| **A-25** | Une seule page pour l'analyse | Un outil, une adresse, l'historique en bas ; « je l'ai acheté » y vit | porte A-11 |
| **A-26** | Collection : trois vues | Étagères, Classement, Liste ; le chiffre se déplie à la place de la page Statistiques | besoin d'A-06 et d'A-08 |
| **A-27** | Administration en trois vues | Santé, Comptes, Catalogue : cinq pages deviennent une | porte F-05 |
| **A-28** | Des chiffres qui disent ce qu'ils couvrent | « Valeur estimée : 1 240 €, sur 131 des 145 objets » | chiffre faux affiché en grand |
| **N-13** | La palette | Un champ partout : chercher, savoir, ajouter | remplace la page Catalogue et D-07 |
| **N-14** | L'enveloppe du mois | Le budget du mois existe et affiche 0,00 € : il compte désormais tout seul, montre ce qu'il reste et dit ce qu'il ne sait pas | remplace N-03 et D-01 |
| **N-15** | Premiers pas depuis le catalogue commun | Un compte neuf coche ce qu'il a parmi ce que l'installation connaît déjà | premier pas de D-06 |

## Ce qui change

| Id | La v1 disait | La v2 dit | Statut |
|---|---|---|---|
| **A-01** La vie d'un exemplaire | Une fiche par exemplaire : état, prix, date, devenir. « Débloque cinq autres propositions » | Trop de saisie pour un produit dont la règle est « zéro saisie ». Seul le prix réellement payé est gardé, et il vient d'une annonce achetée (A-25). Le reste attend un besoin exprimé | `reportée` |
| **A-03** Sorties : un appui n'écrit plus | Corriger le seul écran qui écrit par accident | Le principe vaut pour tous les écrans | `remplacée` par A-22 |
| **A-04** Un accueil qui ne bouge plus | Appui = ouvrir ; une bande « À faire » ; geler la forme trois mois | L'appui ouvre le volet (A-22). La bande « À faire » est un arriéré en tête d'écran : écartée. Le gel contredit la direction que le propriétaire a retenue depuis | `remplacée` par A-24 |
| **A-06** Une destination « Moi » | Remplacer « Partager » par « Moi » (statistiques, classements, bilan) | Supprime une destination que le cap du produit pose comme essentielle, et crée un sous-menu. Le besoin (trouver ses classements et ses chiffres) est servi par A-26 | `refusée` |
| **A-08** Chercher, trier, filtrer | Un champ de filtre dans la collection, deux groupes dans la recherche | Coupée en deux : chercher partout va dans la palette (N-13) ; filtrer et trier vont dans Collection (A-26) | `remplacée` par N-13 et A-26 |
| **A-09** Une liste d'achats qui s'organise | Priorité à trois niveaux, prix visé et note sur chaque envie | Trois champs à remplir par envie. L'ordre vient de l'intention par série (A-19) et des groupes par raison | `remplacée` par A-19 |
| **A-11** Annonce : coller suffit | Coller, puis « je l'ai acheté » | Inchangée, mais elle vit dans la page unique d'A-25 | gardée |
| **A-14** Simplifier la fiche | Ranger les gestes, une seule grille, plus de mode Éditer | Gardée ; A-20 lui donne sa forme, dessinée | gardée |
| **N-03** Un budget qui dit vrai | Un budget calculé sur les prix payés, saisis par exemplaire | Dépendait d'A-01. L'enveloppe (N-14) arrive au même résultat sans saisie | `remplacée` par N-14 |
| **N-04** Être prévenu des sorties | Résumé dans l'app, puis notification | Gardée. Son premier pas devient le compteur de l'onglet Sorties (A-21) | gardée |
| **N-05** Lire : état, pile, journal | Suivre sa lecture, une pile « à lire », un journal | Le propriétaire a retiré « À lire ». Le marque-page « Où j'en étais » existe déjà et suffit | `refusée` |
| **N-10** Journal, annulation, corbeille | P2 | A-22 promet un retour sur chaque geste : il faut l'annulation avant | gardée, passe en **P1** |
| **D-01** Le plan d'achat | Un calcul « avec 30 €, quoi prendre ? » | « Les prochains » et l'enveloppe montrent le plan sans calculateur | `remplacée` par A-19 et N-14 |
| **D-03** Chercher d'occasion | Un lien, sur la fiche | Gardée. Le geste vit dans le volet et la barre d'actions | gardée |
| **D-06** Entre proches | Voir les collections des autres comptes, prêts | Reste exploratoire. Son premier pas est N-15 | gardée, en attente |
| **D-07** Un assistant qui agit | Un troisième essai d'assistant | Le propriétaire a retiré « Demander à ma collection ». La palette répond sans conversation | `refusée` |
| **A-10** Mettre les jeux au niveau du manga | Dépendait d'A-01 | Dépend d'A-20 : la nature de l'objet règle l'essentiel | gardée |
| **N-09** Le bilan de l'année | Dépendait de N-03 et N-05 | Dépend de N-14 | gardée |

## Ce qui est reporté

Ces propositions demandent toutes de décrire chaque exemplaire à la main. Elles ne sont pas refusées : elles attendent un besoin exprimé.

| Id | Proposition | Ce qui la ferait revenir |
|---|---|---|
| A-01 | La vie d'un exemplaire | Vouloir connaître la valeur réelle de sa collection |
| N-01 | Le rangement | Avoir plusieurs lieux de stockage |
| N-02 | Les prêts | Prêter souvent (question ouverte) |
| N-06 | Jouer : parties, jeux en cours | Une place plus grande des jeux |
| D-02 | Cote d'occasion et inventaire | A-01 |
| D-05 | Le cycle de revente | Revendre souvent (question ouverte) |

## Ce qui ne change pas

Toutes les fondations (F-01 à F-09), A-02, A-05, A-07, A-12, A-13, A-15, A-16, A-17, A-18, N-07, N-08, N-11, N-12, D-04, D-08 et les idées exploratoires (X-01 à X-07).

Neuf d'entre elles ont maintenant une maquette : A-02 (Profil), A-07 (En boutique), A-11 (Analyser une annonce), A-12 (Partager et page publique), A-14 (Fiche), A-18 (Administration, vue Catalogue), F-05 (Administration, vue Santé), N-07 (Premiers pas) et N-10 (le message et son retour).

## Ce que les maquettes ont fait changer

Dessiner a contredit le texte à plusieurs endroits. Chaque ligne a modifié une proposition.

| Ce qu'on a vu en dessinant | Ce qui a changé |
|---|---|
| Posé par-dessus à droite, le volet cachait la tuile qu'on venait de choisir | Sur ordinateur, le volet prend la place de la colonne (A-22) |
| Sur le mur, une idée ou une envie sans mot ne se distingue pas d'un objet possédé | Seules quatre grandes tuiles portent un état, avec deux mots (A-24) |
| Deux tomes d'une même série côte à côte ressemblent à un doublon | Une seule jaquette de tome par série sur le mur (A-24) |
| Un mur dont la dernière rangée est incomplète paraît cassé | Le nombre de tuiles ferme toujours la dernière rangée (A-24) |
| Sur téléphone, un champ de recherche en haut est hors de portée du pouce | La palette met son champ en bas (N-13) |

La suite de cette liste (lignes 6 à 25), issue des écrans dessinés ensuite puis des scénarios rejoués de bout en bout, est dans l'[évaluation de la cible](03-evaluation-de-la-cible.md).

## 2026-12-11 : plus d'écran « Partager »

Décision du propriétaire, livrée au lot 288 : la page publique à son pseudo se règle dans Profil (ouverte ou fermée)
et montre la collection et les envies. L'écran « Partager », le lien secret, la liste de cadeaux avec réservation et
« Mes incontournables » sortent de la cible : A-12 se réduit à cette page. Les maquettes « Partager » et « Page
publique » (réserver, classements) ne font plus foi.
