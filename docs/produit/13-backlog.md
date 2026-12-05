# 13 - Backlog

Les propositions, découpées en **épopées**, **fonctions** et **récits**. Un récit tient en un lot, ou presque.

Chaque récit suit la forme : *En tant que … je veux … pour …*. « Fait quand » donne le critère de fin.

**Révisé le 2026-12-04.** La première partie donne les épopées de la feuille de route v2 ([12](12-feuille-de-route.md)) et les récits des quatorze propositions nouvelles ([16](16-fiches-de-la-revision.md)). La seconde garde tous les récits de la v1, avec leurs numéros : une ligne « Révision » dit ce que chacun devient.

Les récits nouveaux portent l'identifiant de leur proposition (A-19.1, N-14.3). Les récits de la v1 gardent leur numéro (1.1, 6.12).

---

# Partie 1 - Les épopées de la v2

Une épopée par phase. Chaque ligne dit où sont les récits.

| Épopée | Phase | Fonctions | Récits |
|---|---|---|---|
| **A - Remettre d'aplomb** | 0 | F-10, F-02 (fin), A-28, A-15, A-05, F-08 | F-10.1 et F-10.2, A-28.1 à A-28.3 ; v1 : 1.2 à 1.4, 2.7 à 2.11, 2.14 |
| **B - « Le prochain »** | 1 | A-19, A-21, N-14, A-24, F-04, F-06 (mesure) | A-19.1 à A-19.7, A-21.1 à A-21.5, N-14.1 à N-14.7, A-24.1 à A-24.7 ; v1 : 1.5 à 1.7, 2.5, 7.7 |
| **C - « Choisir, puis agir »** | 2 | A-22, N-10, D-03, A-20, F-03 | A-22.1 à A-22.7, A-20.1 à A-20.7 ; v1 : 6.5 à 6.8, 3.4, 3.13, 1.11 |
| **D - « Un champ »** | 3 | N-13, A-23, A-26, A-25, A-11, A-17 | N-13.1 à N-13.7, A-23.1 à A-23.3, A-26.1 à A-26.5, A-25.1 à A-25.5 ; v1 : 3.9, 3.12, 2.12, 2.13 ; T.10, T.11 |
| **E - « Dehors »** | 4 | A-07, N-12, N-08 | v1 : 4.6 à 4.13, 6.12 ; T.3 |
| **F - « Arriver et partager »** | 5 | A-02, N-15, N-07, A-12, A-27, F-05, A-18, F-07, A-13 | N-15.1 à N-15.6, A-27.1 à A-27.4 ; v1 : 6.18 à 6.22, 6.9 à 6.11, 7.5, 4.17, 5.13 à 5.15, 3.14 à 3.16 |
| **Ensuite** | — | N-04, N-09, A-14, A-10, N-11, A-16, F-09, D-04, D-06, D-08 | v1 : 6.2 à 6.4, 7.3, 5.6 à 5.10, 6.13, 6.17, 7.4, 7.6, 8.6 à 8.8, 8.11 |

---

## Épopée A - Remettre d'aplomb

### Fonction : un dépôt qui se construit (F-10)

| N° | Récit | Fait quand |
|---|---|---|
| F-10.1 | En tant que mainteneur, je veux que `main` se construise | La construction du web passe ; les contrôles automatiques sont verts. **Livrée au lot 247** ; la CI de `main` est verte depuis `e424648c` |
| F-10.2 | Je veux qu'un lot ne se termine pas sur une construction rouge | Un import cassé dans le commit fait échouer la fin de lot, même quand la copie de travail passe ses contrôles. **Livrée au lot 248** : `npm run check:commit` |

### Fonction : des chiffres qui disent ce qu'ils couvrent (A-28)

*Suivi (2026-12-04) : A-28.1 à A-28.3 sont livrés (lot 252). Le geste pour compléter n'est offert qu'à l'administrateur, seul à renseigner les prix neufs.*

| N° | Récit | Fait quand |
|---|---|---|
| A-28.1 | Je veux lire, à côté d'un chiffre, ce qu'il couvre | « Valeur estimée : 1 240 €, sur 131 de tes 145 objets », dans la même taille de lecture |
| A-28.2 | Je veux qu'un chiffre peu couvert ne s'affiche pas en grand | Sous 80 % de couverture : une phrase, et un geste pour compléter |
| A-28.3 | Je veux ne jamais lire un zéro en très grand | Un aplat à zéro devient une phrase |

---

## Épopée B - « Le prochain »

### Fonction : l'intention sur la série (A-19)

*Suivi (2026-12-05) : A-19.2 et A-19.6 livrés au lot 253, A-19.4 au lot 254 ; A-19.1, A-19.3, A-19.5 et A-19.7 au lot 256 (seuil de six mois, mesuré sur la copie de la collection).*

| N° | Récit | Fait quand |
|---|---|---|
| A-19.1 | Je veux que chaque série ait une intention sans rien saisir | Valeur de départ déduite ; un choix fait à la main n'est jamais recalculé |
| A-19.2 | Je veux ne voir que le prochain tome d'une série que je continue | Une ligne par série dans À acheter ; « et 2 autres » se déplie |
| A-19.3 | Je veux des mots à la première personne | « Je continue », « Je fais une pause », « Je la garde telle quelle » ; « Parution en pause » pour la série |
| A-19.4 | Je veux qu'une série en pause ou gardée telle quelle sorte de mes totaux | Deux groupes repliés, hors du total, chacun avec « Je reprends » |
| A-19.5 | Je veux qu'on me propose de reprendre une série quand j'y ajoute un tome | « Tome 2 ajouté. Tu continues One Piece ? », sans le décider à ma place |
| A-19.6 | Je veux qu'aucun écran ne titre un total de manquants | Ni l'Accueil ni À acheter |
| A-19.7 | En tant que mainteneur, je veux compter, sur la vraie collection, ce que la règle de départ range de chaque côté, avant de coder | Trois listes (seuil de trois, six et douze mois), montrées au propriétaire ; voir la question R3 |

### Fonction : sorti, pas encore chez toi (A-21)

| N° | Récit | Fait quand |
|---|---|---|
| A-21.1 | Je veux voir ce qui est sorti et que je n'ai pas encore | Un tome paru, d'une série que je continue, dont j'ai le précédent |
| A-21.2 | Je veux le retrouver sous la même forme sur trois écrans | Accueil, frise des Sorties (à gauche du trait), premier groupe d'À acheter : le même contour en tirets |
| A-21.3 | Je veux que l'onglet Sorties porte ce compte | « Sorties 2 » ; « Je l'ai » le fait passer à 1 partout |
| A-21.4 | Je veux savoir d'où vient une date et quand elle a été lue | La source et la date de lecture sont sur la sortie |
| A-21.5 | En tant que mainteneur, je veux mesurer ce que les sources de sorties savent, avant de coder | Pour les séries continuées : combien ont une prochaine date, combien de tomes parus sont connus, par source |

### Fonction : l'enveloppe du mois (N-14)

| N° | Récit | Fait quand |
|---|---|---|
| N-14.1 | Je veux voir ce qu'il me reste ce mois-ci | L'aplat dit le reste, avec sa jauge |
| N-14.2 | Je veux que la dépense se compte seule | Le prix neuf de l'édition pour chaque objet entré dans le mois ; annuler rend la somme |
| N-14.3 | Je veux savoir ce qui n'est pas compté | « 2 objets sans prix », jamais estimés |
| N-14.4 | Je veux donner un prix une fois par série quand l'app ne le connaît pas | « 7,20 € le tome ? » sur la ligne de la série |
| N-14.5 | Je veux comparer ce que je choisis à l'enveloppe | « Dépasse de 4,30 € », sans jamais bloquer |
| N-14.6 | Je veux sortir du mois un objet que j'avais déjà | « Je l'avais déjà » dans le message de l'ajout |
| N-14.7 | En tant que mainteneur, je veux mesurer la couverture du prix neuf avant de coder | Un chiffre par source de métadonnées |

### Fonction : le mur plein (A-24)

| N° | Récit | Fait quand |
|---|---|---|
| A-24.1 | Je veux voir toute ma collection en ouvrant l'app | Une jaquette par série ou par objet |
| A-24.2 | Je veux un mur sans case vide ni noire, à toutes les largeurs | 390, 1 280, 1 440 et 2 000 px ; la dernière rangée est toujours pleine |
| A-24.3 | Je veux un mur qui marche avec peu d'objets | Les tuiles grandissent |
| A-24.4 | Je veux savoir ce qui bouge sans légende | Quatre grandes tuiles au plus, deux mots chacune |
| A-24.5 | Je veux le même ordre toute la journée, un autre demain | Un tirage par jour |
| A-24.6 | Je veux un seul chiffre d'actualité | Les sorties qui attendent ; à défaut, le nombre d'objets |
| A-24.7 | Je ne veux pas croire à un doublon sur mon mur | Deux tuiles d'une même œuvre ne se touchent jamais, à aucune largeur ; une série qui porte une grande tuile n'a pas de tuile de tome |

---

## Épopée C - « Choisir, puis agir »

### Fonction : une seule façon d'agir (A-22)

*Suivi (2026-12-04) : A-22.1 est livré (lot 251), avec le volet de Sorties (A-22.2 pour cet écran) et l'annulation de la précommande (A-22.4 pour ce geste).*

| N° | Récit | Fait quand |
|---|---|---|
| A-22.1 | Je veux feuilleter les Sorties sans rien modifier | Un appui ouvre le volet (reprend 2.1 et 2.2) |
| A-22.2 | Je veux que ce que je choisis s'ouvre toujours au même endroit | Le volet : à la place de la colonne sur ordinateur, une feuille sur téléphone |
| A-22.3 | Je veux agir sur plusieurs objets d'un coup | Maj + appui choisit une plage ; la barre dit le compte, le total, les gestes (reprend 3.3) |
| A-22.4 | Je veux défaire chaque écriture | Le message propose « Annuler », qui rétablit l'état exact |
| A-22.5 | Je veux tout faire au clavier | Entrée ouvre le volet ; le focus y entre et en ressort au bon endroit ; Échap rend la sélection (reprend 5.9) |
| A-22.6 | Je veux qu'une action à moitié refusée me le dise | « 3 tomes ajoutés sur 4 : le tome 9 n'existe pas dans cette édition » |
| A-22.7 | Je veux ne pas quitter l'app sur un seul appui | La sortie demande un deuxième geste |

### Fonction : la fiche selon la nature de l'objet (A-20)

| N° | Récit | Fait quand |
|---|---|---|
| A-20.1 | Je veux qu'un objet unique n'affiche aucun compteur | Plus de « 1/1 Complet » |
| A-20.2 | Je veux qu'une série gardée telle quelle ne montre aucun vide | Aucun emplacement vide sur sa fiche |
| A-20.3 | Je veux voir les trois prochains tomes, le reste replié | Trois dos, puis « et n autres » |
| A-20.4 | Je veux voir un jeu et ses extensions sans notion de complet | « Ses extensions », jamais « complet » (reprend 6.14) |
| A-20.5 | Je veux que les œuvres liées ne soient jamais des manquants | Sous « Autour », hors de tout total |
| A-20.6 | Je veux qu'un total inconnu se dise | « total inconnu », sans pourcentage |
| A-20.7 | En tant que mainteneur, je veux une nature déclarée par catégorie | Fixée à la création ; trois valeurs |

---

## Épopée D - « Un champ »

### Fonction : la palette (N-13)

| N° | Récit | Fait quand |
|---|---|---|
| N-13.1 | Je veux ouvrir un champ de partout | Ctrl K, le champ de la barre, le bouton central du téléphone |
| N-13.2 | Je veux voir d'abord ce qui est chez moi | Trois groupes : chez toi, dans le catalogue de l'installation, ailleurs (reprend 4.1 et 4.5) |
| N-13.3 | Je veux ajouter sans quitter l'écran | « frieren 14 », puis Ctrl + Entrée : le tome 14 est ajouté, avec message et retour |
| N-13.4 | Je veux une réponse calculée à une question courante | « budget » donne le reste de l'enveloppe ; jamais de conversation (reprend 8.9) |
| N-13.5 | Sans rien taper, je veux les gestes et ce que j'ai repris récemment | Scanner, photo d'étagère, analyser une annonce |
| N-13.6 | Je veux savoir quand une source ne répond pas | C'est dit dans la palette ; les autres répondent |
| N-13.7 | Sur téléphone, je veux le champ sous le pouce | Plein écran, le champ en bas |

### Fonction : cinq places au pouce (A-23)

| N° | Récit | Fait quand |
|---|---|---|
| A-23.1 | Sur téléphone, je veux atteindre chaque destination sans viser | Cinq places ; aucune cible sous 44 px |
| A-23.2 | Je veux chercher et scanner depuis la meilleure place | Le bouton central ouvre la palette ; son premier geste est « Scanner » |
| A-23.3 | Sur téléphone, je veux encore atteindre « Partager » | Une entrée en tête du Profil et un geste dans la palette : deux appuis au plus |

### Fonction : Collection en trois vues (A-26)

| N° | Récit | Fait quand |
|---|---|---|
| A-26.1 | Je veux passer d'Étagères à Classement à Liste sans changer d'adresse | La vue est un paramètre ; le filtre est gardé |
| A-26.2 | Je veux mes chiffres à un appui | Le chiffre de l'aplat se déplie ; l'ancienne adresse redirige (reprend 5.11) |
| A-26.3 | Je veux filtrer en tapant | Un filtre sans résultat propose de chercher ailleurs (reprend 4.2 à 4.4) |
| A-26.4 | Je veux classer sans glisser | Choisir une jaquette, puis un rang ; faisable au clavier |
| A-26.5 | Je veux une grande collection lisible | 1 200 objets : salles repliées, index, dos compacts |

### Fonction : une seule page pour l'analyse (A-25)

| N° | Récit | Fait quand |
|---|---|---|
| A-25.1 | Je veux un seul endroit pour juger une annonce | Une adresse ; les trois autres redirigent (reprend 3.10) |
| A-25.2 | Je veux quitter une analyse et la retrouver | La lecture se fait par étapes et se reprend |
| A-25.3 | Je veux trois réponses, pas une note | Ce qui m'intéresse, le prix, ce qu'il faut vérifier |
| A-25.4 | Je veux que « Je l'ai acheté » compte le prix payé | Les tomes entrent ; la somme va dans l'enveloppe ; le tout se défait (reprend 3.11) |
| A-25.5 | Si l'IA ne répond pas, je veux cocher moi-même | Le secours est dit |

---

## Épopée E - « Dehors »

Aucun récit nouveau : ceux de la v1 tiennent (4.6 à 4.13, 6.12).

---

## Épopée F - « Arriver et partager »

### Fonction : premiers pas depuis le catalogue commun (N-15)

| N° | Récit | Fait quand |
|---|---|---|
| N-15.1 | En arrivant, je veux trois portes claires | Une photo d'étagère, le scan, un fichier ; aucun texte ne nomme un onglet absent |
| N-15.2 | Je veux cocher ce que j'ai parmi ce que l'installation connaît | Rien n'est écrit avant « Je les ai » ; vingt objets sans rien taper |
| N-15.3 | Pour une série, je veux dire lesquels | Un second temps demande les tomes |
| N-15.4 | Je veux que personne ne sache ce que je possède | On voit les œuvres, jamais qui les a |
| N-15.5 | Je ne veux jamais ajouter deux fois le même objet | Un ajout en nombre (catalogue, photo, fichier) reconnaît ce qui est déjà chez moi, le montre à part et ne l'ajoute pas ; le bilan le compte |
| N-15.6 | Plus tard, je veux le même outil pour ajouter une étagère entière | Sans mot de bienvenue ; le catalogue ne repropose pas ce que j'ai déjà |

### Fonction : administration en trois vues (A-27)

| N° | Récit | Fait quand |
|---|---|---|
| A-27.1 | En tant que responsable, je veux lire d'abord si tout va bien | Vue Santé ; ce qui demande une action remonte en tête (reprend 4.16) |
| A-27.2 | Je veux gérer les comptes et les invitations au même endroit | Vue Comptes |
| A-27.3 | Je veux soigner le catalogue au même endroit | Vue Catalogue : catégories, doublons, éditions, tags (reprend 5.15) |
| A-27.4 | Je veux que mes anciens liens marchent | Les cinq adresses redirigent |

---

# Partie 2 - Les récits de la v1

Gardés tels quels, avec leurs numéros. L'ordre des épopées est celui de la feuille de route du 2026-12-03.

---

## Épopée 1 - Des données en sûreté

### Fonction : sauvegarde et restauration (F-02)

*Suivi (2026-12-04) : 1.1 est livré (lot 246), 1.4 aussi (lot 249), avec l'avertissement dès la première nuit manquée plutôt qu'à 48 h. 1.3 est fait sur une pile jetable ; il reste l'installation réelle. 1.2 reste. Phase 0.*

| N° | Récit | Fait quand |
|---|---|---|
| 1.1 | En tant que responsable de l'installation, je veux une sauvegarde chaque nuit pour ne rien perdre | Un fichier daté existe chaque matin ; 30 jours gardés |
| 1.2 | Je veux une sauvegarde juste avant chaque migration pour pouvoir revenir en arrière | Le démarrage refuse de migrer si la sauvegarde échoue |
| 1.3 | Je veux une procédure de restauration écrite et essayée pour savoir que le filet tient | Une restauration complète est faite sur une pile jetable et notée au journal |
| 1.4 | Je veux voir la date de la dernière sauvegarde dans l'app pour ne pas avoir à vérifier | La date s'affiche ; au-delà de 48 h, un avertissement |

### Fonction : socle à jour (F-04)

*Révision : inchangée. Phase 1.*

| N° | Récit | Fait quand |
|---|---|---|
| 1.5 | Je veux un socle sur une version maintenue pour recevoir les correctifs | Toute la suite de tests passe sur la nouvelle version |
| 1.6 | Je veux être prévenu d'une dépendance vulnérable côté serveur | Un contrôle automatique la signale |
| 1.7 | Je veux que les parcours de test tournent à chaque envoi, en largeur téléphone aussi | Deux largeurs dans le contrôle automatique |

### Fonction : plusieurs comptes pour de vrai (F-01, F-03)

*Suivi : 1.8 à 1.10 et 1.12 sont livrés (F-01, le 2026-12-03). 1.11 reste (F-03, phase 2).*

| N° | Récit | Fait quand |
|---|---|---|
| 1.8 | En tant que second compte, je veux mettre en envie un tome qu'un autre veut déjà | Un test à deux comptes passe |
| 1.9 | Je veux classer une œuvre qu'un autre a déjà classée | Idem |
| 1.10 | Je veux des statistiques sur **ma** collection | Un compte vide affiche zéro |
| 1.11 | Je veux qu'aucun compte ne supprime un tome que je possède ou que je veux | La suppression est refusée avec un message clair |
| 1.12 | En tant que mainteneur, je veux un test qui échoue si une table privée oublie le compte dans ses clés | Le test existe et couvre toutes les tables privées |

---

## Épopée 2 - Plus rien ne trompe

### Fonction : gestes sûrs (A-03, A-04)

*Révision : A-03 et A-04 sont remplacées par A-22 et A-24. 2.1 et 2.2 sont repris par A-22.1. 2.3 et 2.5 restent à faire (deux textes faux). 2.4 devient le volet (A-22.2). 2.6 est abandonné : pas de bande « À faire ».*

| N° | Récit | Fait quand |
|---|---|---|
| 2.1 | Je veux feuilleter les sorties sans rien modifier | Un appui ouvre la fiche |
| 2.2 | Je veux précommander par un bouton à part, et pouvoir annuler | Le toast propose « Annuler » |
| 2.3 | En visiteur, je veux un message juste sur l'écran Sorties | « Connecte-toi pour voir les sorties de ta collection » |
| 2.4 | Je veux ouvrir une œuvre en un appui depuis l'accueil | Un appui ouvre ; un petit bouton retourne la tuile |
| 2.5 | Je veux une consigne juste sur l'accueil | Le texte « appui long » disparaît ou devient vrai |
| 2.6 | Je veux voir en tête d'accueil ce qui demande un geste | Bande « À faire », vide quand il n'y a rien |

### Fonction : rien de muet (A-15)

*Révision : inchangée. Phase 0.*

| N° | Récit | Fait quand |
|---|---|---|
| 2.7 | Je veux que chaque route du serveur ait un écran, ou disparaisse | Liste des routes sans appelant : vide |
| 2.8 | En tant que mainteneur, je veux retirer le code gardé en vie par ses seuls tests | Huit fonctions retirées |
| 2.9 | Je veux que le filtre « État de la collection » marche sur la collection, ou n'y soit pas | Plus de filtre sans effet |

### Fonction : les mots et les erreurs (A-05, A-17, F-08)

*Révision : inchangée. 2.10, 2.11 et 2.14 en phase 0 ; 2.12 et 2.13 en phase 3.*

| N° | Récit | Fait quand |
|---|---|---|
| 2.10 | Je veux un seul mot par idée | Lexique écrit ; passe de remplacement faite |
| 2.11 | Je veux ne jamais lire de jargon à l'écran | Un test refuse « Ownership », « Label », « wishlist » dans les textes affichés |
| 2.12 | Je veux des messages d'erreur qui me tutoient et me disent quoi faire | Messages réseau réécrits |
| 2.13 | Je veux un écran de secours quand quelque chose casse | « Recharger » et « Revenir à l'accueil » au lieu d'une page blanche |
| 2.14 | En tant que mainteneur, je veux des documents qui décrivent l'app d'aujourd'hui | Parcours, conception, charte et README web relus |

---

## Épopée 3 - L'objet a une vie

### Fonction : l'exemplaire (A-01)

*Révision : A-01 est reportée. 3.3 est repris par A-22.3. 3.4 reste utile et voyage avec A-22. 3.1, 3.2 et 3.5 attendent un besoin exprimé.*

| N° | Récit | Fait quand |
|---|---|---|
| 3.1 | Je veux corriger l'état, le prix, la date et la note d'un exemplaire | Chaque champ se modifie après coup |
| 3.2 | Je veux marquer un exemplaire vendu, donné ou perdu, et revenir en arrière | Il sort des compteurs et reste dans l'historique |
| 3.3 | Je veux marquer plusieurs tomes d'un coup | Sélection d'une plage, puis une action |
| 3.4 | Je veux ajouter un second exemplaire quand je le décide, jamais par accident | Un seul chemin d'ajout côté serveur ; le doublon demande un geste |
| 3.5 | Je veux noter qu'un exemplaire est dédicacé ou collector | Une particularité par exemplaire |

### Fonction : le budget (N-03)

*Révision : N-03 est remplacée par N-14. 3.6 est abandonné : plus aucun écran ne saisit un prix (décision du 2026-08-27). 3.7 devient N-14.1 à N-14.3. 3.8 reste : c'est le groupe « Bientôt » d'À acheter.*

| N° | Récit | Fait quand |
|---|---|---|
| 3.6 | Je veux confirmer le prix au moment du « Je l'ai », sans effort | Prix pré-rempli dans le toast ; un appui confirme |
| 3.7 | Je veux voir ce que j'ai vraiment dépensé ce mois-ci | La dépense ne compte que les prix confirmés, et le dit |
| 3.8 | Je veux savoir ce que les sorties du mois prochain vont me coûter | « Janvier : 4 tomes, 29,80 € au prix neuf » |

### Fonction : de l'annonce à la collection (A-11, D-03)

*Révision : inchangée. 3.10 et 3.11 sont précisés par A-25.1 et A-25.4. 3.13 vit dans le volet et la barre d'actions (phase 2).*

| N° | Récit | Fait quand |
|---|---|---|
| 3.9 | Je veux lancer une analyse en collant seulement un lien | Un champ suffit ; le reste se déplie |
| 3.10 | Je veux une seule adresse pour l'analyse | L'ancienne redirige |
| 3.11 | Je veux enregistrer l'achat d'un lot en un geste | Tomes utiles ajoutés, prix réparti, doublons marqués, relevé créé ; le tout s'annule d'un geste |
| 3.12 | Je veux savoir ce qu'un lot change à ma collection | « Finit 2 séries, 14 manquants de moins » |
| 3.13 | Je veux chercher un manque en occasion en un appui | Le site marchand s'ouvre sur la recherche remplie ; aucun appel depuis le serveur |

### Fonction : partir avec tout (A-13)

*Révision : inchangée. Phase 5.*

| N° | Récit | Fait quand |
|---|---|---|
| 3.14 | Je veux un export qui contient tout ce qui est à moi | Statut de collection, budget, préférences, partage inclus |
| 3.15 | En tant que mainteneur, je veux un test d'aller-retour | Exporter, vider, importer, comparer : rien de perdu |
| 3.16 | Je veux que l'import respecte les mêmes droits que l'API | Un compte sans droit ne crée pas de catégorie |

---

## Épopée 4 - Des gestes courts

### Fonction : chez moi d'abord (A-08)

*Révision : A-08 est remplacée par N-13 (chercher) et A-26 (filtrer, trier). 4.1 et 4.5 sont repris par N-13.2 ; 4.2 à 4.4 par A-26.3.*

| N° | Récit | Fait quand |
|---|---|---|
| 4.1 | Je veux chercher dans ma collection | Un champ dans la barre d'outils |
| 4.2 | Je veux trier par récence, titre, manquants, classement | Le tri est gardé par appareil |
| 4.3 | Je veux filtrer par plusieurs tags | Plusieurs tags à la fois |
| 4.4 | Je veux que l'affichage « Lignes » respecte mes filtres | Même contenu que les autres affichages |
| 4.5 | Je veux que la recherche générale montre d'abord ce que j'ai | Deux groupes de résultats |

### Fonction : en boutique (A-07, N-12)

*Révision : inchangée. Phase 4.*

| N° | Récit | Fait quand |
|---|---|---|
| 4.6 | Je veux ouvrir le scan en un appui | Case de la barre et raccourci de l'icône |
| 4.7 | Je veux savoir si je l'ai **avant** d'ajouter | « Tu l'as déjà (tome 12, édition …) » avant toute écriture |
| 4.8 | Je veux annuler un ajout par scan | « Annuler » par ligne |
| 4.9 | Sans réseau, je veux voir mes séries incomplètes sans rien taper | L'écran s'ouvre rempli ; plus de limite à 40 |
| 4.10 | Sans réseau, je veux scanner et avoir la réponse | La copie de poche connaît les codes |
| 4.11 | Sans réseau, je veux ajouter, et que ça parte au retour | Compteur « 4 en attente » ; un envoi rejoué n'écrit qu'une fois |
| 4.12 | Je veux qu'on me propose d'installer l'app | Invite après quelques visites ; aide pour iPhone |
| 4.13 | Sur Android, je veux partager une annonce vers IozyCore | L'analyse s'ouvre pré-remplie |

### Fonction : une liste qui s'organise (A-09)

*Révision : A-09 est remplacée par A-19. 4.14 est abandonné : trois champs à remplir par envie. 4.15 devient A-19.2 et A-21.2.*

| N° | Récit | Fait quand |
|---|---|---|
| 4.14 | Je veux donner une priorité et un prix visé à une envie | Trois niveaux, un prix |
| 4.15 | Je veux une liste d'achats groupée et triée | « Sorti, pas acheté », « Presque fini », « Envies » |

### Fonction : santé de l'installation (F-05)

*Révision : vit dans la vue Santé d'A-27 (A-27.1). Phase 5.*

| N° | Récit | Fait quand |
|---|---|---|
| 4.16 | En tant que responsable, je veux une page qui dit si tout va bien | Sauvegarde, passe de nuit, sources, quotas, disque |
| 4.17 | Je veux que les conteneurs se relancent seuls | Une vérification de santé par conteneur |

---

## Épopée 5 - Une expérience unifiée

*Planches à faire trancher avant de coder.*

### Fonction : lire (N-05)

*Révision : N-05 est refusée. Le propriétaire a retiré « À lire ». Récits gardés pour mémoire.*

| N° | Récit | Fait quand |
|---|---|---|
| 5.1 | Je veux marquer un tome « lu » en un geste depuis la grille | Second geste sur la case |
| 5.2 | Je veux voir ma pile à lire | Par série, la plus avancée d'abord |
| 5.3 | Je veux un journal de ce que j'ai lu et joué | Liste datée |
| 5.4 | Je veux que le résumé s'arrête à ce que j'ai lu | Jamais au-delà du dernier tome lu |
| 5.5 | Je veux marquer « lu » un tome que je ne possède pas | Possible (emprunt) |

### Fonction : une fiche simple (A-14)

*Révision : gardée. A-20 lui donne sa forme ; 5.9 est repris par A-22.5.*

| N° | Récit | Fait quand |
|---|---|---|
| 5.6 | Je veux changer d'édition et classer sans ouvrir de volet | Sur la page |
| 5.7 | Je veux une seule grille de tomes | La seconde disparaît |
| 5.8 | Je veux corriger un champ sur place | Plus de mode Éditer |
| 5.9 | Je veux un volet qui garde le focus | Déclaré comme une fenêtre |
| 5.10 | Je veux des boutons d'au moins 44 px | Aide et dos des tuiles corrigés |

### Fonction : la destination « Moi » (A-06)

*Révision : A-06 est refusée. Le besoin de 5.11 est servi par A-26.1 et A-26.2. 5.12 est abandonné.*

| N° | Récit | Fait quand |
|---|---|---|
| 5.11 | Je veux trouver ma pile, mes classements et mes statistiques dans la barre | Destination « Moi » |
| 5.12 | Je veux partager depuis cet espace | Le partage devient une action de « Moi » |

### Fonction : un catalogue sans doublons (A-18)

*Révision : inchangée. 5.15 vit dans la vue Catalogue d'A-27. Phase 5.*

| N° | Récit | Fait quand |
|---|---|---|
| 5.13 | Je veux que « Pokemon » et « Pokémon » soient la même œuvre | Une seule règle de comparaison |
| 5.14 | Je veux être prévenu d'un titre proche à l'ajout | « C'est la même œuvre ? » |
| 5.15 | En tant qu'administrateur, je veux fusionner deux fiches | Exemplaires, envies et notes suivent |

---

## Épopée 6 - De nouvelles capacités

### Fonction : être prévenu (N-04)

*Révision : le premier pas est le compteur de l'onglet Sorties (A-21.3), en phase 1. 6.1 est servi par l'aplat de l'Accueil (A-24.6). 6.2 à 6.4 : ensuite.*

| N° | Récit | Fait quand |
|---|---|---|
| 6.1 | Je veux un résumé de la semaine à l'ouverture le lundi | Carte sur l'accueil |
| 6.2 | Je veux choisir : jamais, le jour J, ou par semaine | Réglage par compte |
| 6.3 | Je veux une notification sur l'app installée | Un message par jour au plus ; il ouvre la fiche |
| 6.4 | En tant que responsable, je veux brancher un service de messages au choix | Réglage facultatif |

### Fonction : journal et annulation (N-10)

*Révision : passe en P1. A-22 en dépend : l'annulation d'un geste groupé vient en premier. Phase 2.*

| N° | Récit | Fait quand |
|---|---|---|
| 6.5 | Je veux voir ce qui a changé dans ma collection | Journal par compte |
| 6.6 | Je veux annuler un import entier | Un geste, pendant 30 jours |
| 6.7 | Je veux retrouver une œuvre supprimée | Corbeille de 30 jours |
| 6.8 | Je veux savoir qui a corrigé une fiche commune | Trace par correction |

### Fonction : arriver avec sa collection (N-07)

*Révision : inchangée. Phase 5, après N-15.*

| N° | Récit | Fait quand |
|---|---|---|
| 6.9 | Je veux déposer un tableur et confirmer les colonnes | Colonnes devinées, modifiables |
| 6.10 | Je veux voir « reconnus, à vérifier, inconnus » avant d'écrire | Rien n'est écrit avant validation |
| 6.11 | Je veux suivre l'avancement d'un gros import | Barre d'avancement ; l'écran reste libre |

### Fonction : les jeux à niveau (N-08, A-10, N-06)

*Révision : N-06 est reportée (6.15, 6.16). 6.12 est en phase 4. 6.14 est repris par A-20.4. 6.13 et 6.17 : ensuite (A-10).*

| N° | Récit | Fait quand |
|---|---|---|
| 6.12 | Je veux que l'app apprenne un code-barres inconnu | Reconnu la fois suivante, pour tous les comptes, même hors ligne |
| 6.13 | Je veux noter l'état de la boîte d'un jeu vidéo | Complet, sans notice, cartouche seule |
| 6.14 | Je veux voir les extensions que j'ai et celles qui manquent | Sur la fiche du jeu de société |
| 6.15 | Je veux noter une partie en quinze secondes | Date, joueurs, gagnant |
| 6.16 | Je veux dire où j'en suis d'un jeu vidéo | À faire, en cours, fini, abandonné |
| 6.17 | Je veux un nom d'élément qui convient à la catégorie | « Jeu », « Extension », plus « Tome » partout |

### Fonction : un compte autonome (A-02, F-07)

*Révision : dans la feuille de route v2, ces cinq récits sont en phase 5. 6.18 et 6.19 n'ont aucune dépendance : ils peuvent remonter à tout moment, et doivent le faire dès qu'un compte est bloqué.*

| N° | Récit | Fait quand |
|---|---|---|
| 6.18 | Je veux changer mon mot de passe | Les autres sessions se ferment |
| 6.19 | En tant qu'administrateur, je veux créer un lien de remise à zéro | Usage unique, une heure |
| 6.20 | Je veux supprimer mon compte | Export proposé avant |
| 6.21 | En tant qu'administrateur, je veux inviter par lien nominatif | Un lien par personne |
| 6.22 | Je veux qu'un compte ne vide pas les quotas de tous | Plafond par compte et par jour |

---

## Épopée 7 - Aller plus loin

*Révision : 7.1 (N-01) et 7.2 (N-02) sont reportés. 7.5 est en phase 5, 7.7 en phase 1. Le reste : ensuite.*

| N° | Id | Récit | Fait quand |
|---|---|---|---|
| 7.1 | N-01 | Je veux ranger une série dans un lieu en deux appuis | La collection se filtre par lieu |
| 7.2 | N-02 | Je veux noter à qui j'ai prêté des tomes | Vue « Prêtés » ; rappel après trois mois |
| 7.3 | N-09 | Je veux mon bilan en décembre | Cartes enregistrables en image |
| 7.4 | N-11 | Je veux des étiquettes à moi | Invisibles des autres comptes |
| 7.5 | A-12 | Je veux qu'un proche réserve un cadeau | « Je m'en occupe », sans compte |
| 7.6 | A-16 | Je veux qu'une estimation de prix affiche sa date et périme | 90 jours |
| 7.7 | F-06 | En tant que mainteneur, je veux mesurer l'app avec 5 000 tomes | Cinq écrans chronométrés |

---

## Épopée 8 - Se distinguer

*Révision : 8.1 (D-01) est remplacé par A-19 et N-14. 8.2 à 8.5 (D-05, D-02) sont reportés. 8.9 et 8.10 (D-07) sont refusés ; le besoin de 8.9 est servi par N-13.4. Le reste : ensuite.*

| N° | Id | Récit | Fait quand |
|---|---|---|---|
| 8.1 | D-01 | Je veux un panier proposé qui tient dans mon budget | Chaque ligne a sa raison ; jamais au-delà du budget |
| 8.2 | D-05 | Je veux voir mes doublons à revendre et un texte d'annonce prêt | Texte copiable, prix conseillé |
| 8.3 | D-05 | Je veux le coût net d'un lot après revente | Mis à jour à chaque vente |
| 8.4 | D-02 | Je veux une fourchette de valeur d'occasion | Jamais avec moins de trois relevés |
| 8.5 | D-02 | Je veux un inventaire imprimable | Lisible sans l'app |
| 8.6 | D-08 | Je veux un écran qui liste ce que le catalogue ne sait pas | Vide quand tout est renseigné |
| 8.7 | D-08 | Je veux qu'une jaquette de secours se voie comme telle | Numéro en grand, pas la jaquette d'un autre tome |
| 8.8 | D-06 | Je veux voir ce qu'un proche possède, s'il est d'accord | Rien sans accord des deux côtés |
| 8.9 | D-07 | Je veux poser une question courante et avoir une réponse calculée | Marche sans clé d'IA |
| 8.10 | D-07 | Je veux demander un geste et le confirmer | Aucune écriture sans oui |
| 8.11 | D-04 | Je veux analyser un lot de jeux | « 8 jeux, 5 utiles » |

---

## Récits techniques

Ils n'ont pas de valeur visible seuls. Chacun arrive avec la fonction qui en a besoin.

| N° | Récit | Sert à |
|---|---|---|
| T.1 | Table de tâches lue par une passe planifiée | 6.3, 6.11 |
| T.2 | Publier les événements de domaine et les enregistrer | 6.5 à 6.8 |
| T.3 | Clé d'unicité par ajout | 4.11 |
| T.4 | Un seul format d'erreur, aucun message interne à l'écran | 2.12, 2.13 |
| T.5 | Validation des entrées sur les routes d'écriture | Sécurité |
| T.6 | Test qui refuse toute route de lecture non déclarée pour le visiteur | Sécurité |
| T.7 | Identifiants externes en colonnes | 5.13 à 5.15 |
| T.8 | Rôle déclaré par champ (« auteur », « date de sortie ») | 7.3, 6.17 |
| T.9 | Borner la taille des images reçues | Sécurité |
| T.10 | Rediriger chaque adresse retirée (dix-sept) | A-26.2, A-25.1, A-27.4 |
| T.11 | Chercher dans sa propre collection, côté serveur | N-13.2 |
| T.12 | Chaque chiffre calculé rend sa couverture | A-28.1 à A-28.3, N-14.3 |
| T.13 | L'intention de départ : une lecture déduite, jamais écrite en base | A-19.1 |
| T.14 | « Sorti, pas encore chez toi » : une lecture dérivée du modèle des œuvres | A-21.1 à A-21.3 |
