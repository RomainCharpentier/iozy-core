# 13 - Backlog

Les propositions, découpées en **épopées**, **fonctions** et **récits**. Un récit tient en un lot, ou presque.

Chaque récit suit la forme : *En tant que … je veux … pour …*. « Fait quand » donne le critère de fin.

Les identifiants renvoient aux fiches de [06](06-ameliorations.md) et [07](07-nouvelles-fonctions.md). L'ordre des épopées suit [12](12-feuille-de-route.md).

---

## Épopée 1 - Des données en sûreté

### Fonction : sauvegarde et restauration (F-02)

| N° | Récit | Fait quand |
|---|---|---|
| 1.1 | En tant que responsable de l'installation, je veux une sauvegarde chaque nuit pour ne rien perdre | Un fichier daté existe chaque matin ; 30 jours gardés |
| 1.2 | Je veux une sauvegarde juste avant chaque migration pour pouvoir revenir en arrière | Le démarrage refuse de migrer si la sauvegarde échoue |
| 1.3 | Je veux une procédure de restauration écrite et essayée pour savoir que le filet tient | Une restauration complète est faite sur une pile jetable et notée au journal |
| 1.4 | Je veux voir la date de la dernière sauvegarde dans l'app pour ne pas avoir à vérifier | La date s'affiche ; au-delà de 48 h, un avertissement |

### Fonction : socle à jour (F-04)

| N° | Récit | Fait quand |
|---|---|---|
| 1.5 | Je veux un socle sur une version maintenue pour recevoir les correctifs | Toute la suite de tests passe sur la nouvelle version |
| 1.6 | Je veux être prévenu d'une dépendance vulnérable côté serveur | Un contrôle automatique la signale |
| 1.7 | Je veux que les parcours de test tournent à chaque envoi, en largeur téléphone aussi | Deux largeurs dans le contrôle automatique |

### Fonction : plusieurs comptes pour de vrai (F-01, F-03)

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

| N° | Récit | Fait quand |
|---|---|---|
| 2.1 | Je veux feuilleter les sorties sans rien modifier | Un appui ouvre la fiche |
| 2.2 | Je veux précommander par un bouton à part, et pouvoir annuler | Le toast propose « Annuler » |
| 2.3 | En visiteur, je veux un message juste sur l'écran Sorties | « Connecte-toi pour voir les sorties de ta collection » |
| 2.4 | Je veux ouvrir une œuvre en un appui depuis l'accueil | Un appui ouvre ; un petit bouton retourne la tuile |
| 2.5 | Je veux une consigne juste sur l'accueil | Le texte « appui long » disparaît ou devient vrai |
| 2.6 | Je veux voir en tête d'accueil ce qui demande un geste | Bande « À faire », vide quand il n'y a rien |

### Fonction : rien de muet (A-15)

| N° | Récit | Fait quand |
|---|---|---|
| 2.7 | Je veux que chaque route du serveur ait un écran, ou disparaisse | Liste des routes sans appelant : vide |
| 2.8 | En tant que mainteneur, je veux retirer le code gardé en vie par ses seuls tests | Huit fonctions retirées |
| 2.9 | Je veux que le filtre « État de la collection » marche sur la collection, ou n'y soit pas | Plus de filtre sans effet |

### Fonction : les mots et les erreurs (A-05, A-17, F-08)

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

| N° | Récit | Fait quand |
|---|---|---|
| 3.1 | Je veux corriger l'état, le prix, la date et la note d'un exemplaire | Chaque champ se modifie après coup |
| 3.2 | Je veux marquer un exemplaire vendu, donné ou perdu, et revenir en arrière | Il sort des compteurs et reste dans l'historique |
| 3.3 | Je veux marquer plusieurs tomes d'un coup | Sélection d'une plage, puis une action |
| 3.4 | Je veux ajouter un second exemplaire quand je le décide, jamais par accident | Un seul chemin d'ajout côté serveur ; le doublon demande un geste |
| 3.5 | Je veux noter qu'un exemplaire est dédicacé ou collector | Une particularité par exemplaire |

### Fonction : le budget (N-03)

| N° | Récit | Fait quand |
|---|---|---|
| 3.6 | Je veux confirmer le prix au moment du « Je l'ai », sans effort | Prix pré-rempli dans le toast ; un appui confirme |
| 3.7 | Je veux voir ce que j'ai vraiment dépensé ce mois-ci | La dépense ne compte que les prix confirmés, et le dit |
| 3.8 | Je veux savoir ce que les sorties du mois prochain vont me coûter | « Janvier : 4 tomes, 29,80 € au prix neuf » |

### Fonction : de l'annonce à la collection (A-11, D-03)

| N° | Récit | Fait quand |
|---|---|---|
| 3.9 | Je veux lancer une analyse en collant seulement un lien | Un champ suffit ; le reste se déplie |
| 3.10 | Je veux une seule adresse pour l'analyse | L'ancienne redirige |
| 3.11 | Je veux enregistrer l'achat d'un lot en un geste | Tomes utiles ajoutés, prix réparti, doublons marqués, relevé créé ; le tout s'annule d'un geste |
| 3.12 | Je veux savoir ce qu'un lot change à ma collection | « Finit 2 séries, 14 manquants de moins » |
| 3.13 | Je veux chercher un manque en occasion en un appui | Le site marchand s'ouvre sur la recherche remplie ; aucun appel depuis le serveur |

### Fonction : partir avec tout (A-13)

| N° | Récit | Fait quand |
|---|---|---|
| 3.14 | Je veux un export qui contient tout ce qui est à moi | Statut de collection, budget, préférences, partage inclus |
| 3.15 | En tant que mainteneur, je veux un test d'aller-retour | Exporter, vider, importer, comparer : rien de perdu |
| 3.16 | Je veux que l'import respecte les mêmes droits que l'API | Un compte sans droit ne crée pas de catégorie |

---

## Épopée 4 - Des gestes courts

### Fonction : chez moi d'abord (A-08)

| N° | Récit | Fait quand |
|---|---|---|
| 4.1 | Je veux chercher dans ma collection | Un champ dans la barre d'outils |
| 4.2 | Je veux trier par récence, titre, manquants, classement | Le tri est gardé par appareil |
| 4.3 | Je veux filtrer par plusieurs tags | Plusieurs tags à la fois |
| 4.4 | Je veux que l'affichage « Lignes » respecte mes filtres | Même contenu que les autres affichages |
| 4.5 | Je veux que la recherche générale montre d'abord ce que j'ai | Deux groupes de résultats |

### Fonction : en boutique (A-07, N-12)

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

| N° | Récit | Fait quand |
|---|---|---|
| 4.14 | Je veux donner une priorité et un prix visé à une envie | Trois niveaux, un prix |
| 4.15 | Je veux une liste d'achats groupée et triée | « Sorti, pas acheté », « Presque fini », « Envies » |

### Fonction : santé de l'installation (F-05)

| N° | Récit | Fait quand |
|---|---|---|
| 4.16 | En tant que responsable, je veux une page qui dit si tout va bien | Sauvegarde, passe de nuit, sources, quotas, disque |
| 4.17 | Je veux que les conteneurs se relancent seuls | Une vérification de santé par conteneur |

---

## Épopée 5 - Une expérience unifiée

*Planches à faire trancher avant de coder.*

### Fonction : lire (N-05)

| N° | Récit | Fait quand |
|---|---|---|
| 5.1 | Je veux marquer un tome « lu » en un geste depuis la grille | Second geste sur la case |
| 5.2 | Je veux voir ma pile à lire | Par série, la plus avancée d'abord |
| 5.3 | Je veux un journal de ce que j'ai lu et joué | Liste datée |
| 5.4 | Je veux que le résumé s'arrête à ce que j'ai lu | Jamais au-delà du dernier tome lu |
| 5.5 | Je veux marquer « lu » un tome que je ne possède pas | Possible (emprunt) |

### Fonction : une fiche simple (A-14)

| N° | Récit | Fait quand |
|---|---|---|
| 5.6 | Je veux changer d'édition et classer sans ouvrir de volet | Sur la page |
| 5.7 | Je veux une seule grille de tomes | La seconde disparaît |
| 5.8 | Je veux corriger un champ sur place | Plus de mode Éditer |
| 5.9 | Je veux un volet qui garde le focus | Déclaré comme une fenêtre |
| 5.10 | Je veux des boutons d'au moins 44 px | Aide et dos des tuiles corrigés |

### Fonction : la destination « Moi » (A-06)

| N° | Récit | Fait quand |
|---|---|---|
| 5.11 | Je veux trouver ma pile, mes classements et mes statistiques dans la barre | Destination « Moi » |
| 5.12 | Je veux partager depuis cet espace | Le partage devient une action de « Moi » |

### Fonction : un catalogue sans doublons (A-18)

| N° | Récit | Fait quand |
|---|---|---|
| 5.13 | Je veux que « Pokemon » et « Pokémon » soient la même œuvre | Une seule règle de comparaison |
| 5.14 | Je veux être prévenu d'un titre proche à l'ajout | « C'est la même œuvre ? » |
| 5.15 | En tant qu'administrateur, je veux fusionner deux fiches | Exemplaires, envies et notes suivent |

---

## Épopée 6 - De nouvelles capacités

### Fonction : être prévenu (N-04)

| N° | Récit | Fait quand |
|---|---|---|
| 6.1 | Je veux un résumé de la semaine à l'ouverture le lundi | Carte sur l'accueil |
| 6.2 | Je veux choisir : jamais, le jour J, ou par semaine | Réglage par compte |
| 6.3 | Je veux une notification sur l'app installée | Un message par jour au plus ; il ouvre la fiche |
| 6.4 | En tant que responsable, je veux brancher un service de messages au choix | Réglage facultatif |

### Fonction : journal et annulation (N-10)

| N° | Récit | Fait quand |
|---|---|---|
| 6.5 | Je veux voir ce qui a changé dans ma collection | Journal par compte |
| 6.6 | Je veux annuler un import entier | Un geste, pendant 30 jours |
| 6.7 | Je veux retrouver une œuvre supprimée | Corbeille de 30 jours |
| 6.8 | Je veux savoir qui a corrigé une fiche commune | Trace par correction |

### Fonction : arriver avec sa collection (N-07)

| N° | Récit | Fait quand |
|---|---|---|
| 6.9 | Je veux déposer un tableur et confirmer les colonnes | Colonnes devinées, modifiables |
| 6.10 | Je veux voir « reconnus, à vérifier, inconnus » avant d'écrire | Rien n'est écrit avant validation |
| 6.11 | Je veux suivre l'avancement d'un gros import | Barre d'avancement ; l'écran reste libre |

### Fonction : les jeux à niveau (N-08, A-10, N-06)

| N° | Récit | Fait quand |
|---|---|---|
| 6.12 | Je veux que l'app apprenne un code-barres inconnu | Reconnu la fois suivante, pour tous les comptes, même hors ligne |
| 6.13 | Je veux noter l'état de la boîte d'un jeu vidéo | Complet, sans notice, cartouche seule |
| 6.14 | Je veux voir les extensions que j'ai et celles qui manquent | Sur la fiche du jeu de société |
| 6.15 | Je veux noter une partie en quinze secondes | Date, joueurs, gagnant |
| 6.16 | Je veux dire où j'en suis d'un jeu vidéo | À faire, en cours, fini, abandonné |
| 6.17 | Je veux un nom d'élément qui convient à la catégorie | « Jeu », « Extension », plus « Tome » partout |

### Fonction : un compte autonome (A-02, F-07)

*Depuis la décision du 2026-12-03 (plusieurs personnes), ces cinq récits se font en phase 1, avec l'épopée 1. Ils gardent leurs numéros.*

| N° | Récit | Fait quand |
|---|---|---|
| 6.18 | Je veux changer mon mot de passe | Les autres sessions se ferment |
| 6.19 | En tant qu'administrateur, je veux créer un lien de remise à zéro | Usage unique, une heure |
| 6.20 | Je veux supprimer mon compte | Export proposé avant |
| 6.21 | En tant qu'administrateur, je veux inviter par lien nominatif | Un lien par personne |
| 6.22 | Je veux qu'un compte ne vide pas les quotas de tous | Plafond par compte et par jour |

---

## Épopée 7 - Aller plus loin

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
