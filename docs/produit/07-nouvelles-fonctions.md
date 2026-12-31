# 07 - Nouvelles fonctions

Ce qui n'existe pas encore. Trois groupes :

- **N** : fonctions attendues d'une app de collection, absentes aujourd'hui.
- **D** : idées différenciantes, qui feraient d'IozyCore autre chose qu'un catalogue de plus.
- **X** : idées exploratoires, à valider avant d'y passer du temps.

Chaque idée est là parce qu'elle a un sens **pour ce produit** : elle prolonge l'une de ses trois promesses (savoir, compléter, acheter malin) ou l'un de ses principes. Les idées génériques ont été écartées (voir la fin du fichier).

L'échelle d'effort et les priorités sont les mêmes que dans [06](06-ameliorations.md).

---

# Partie 1 - Fonctions attendues

## N-01 - Le rangement : où est l'objet

> **Révision (2026-12-04)** : `reportée`. Reviendrait avec plusieurs lieux de stockage.

- **Constat (vérifié)** : rien ne dit où un objet est rangé. Le mot « emplacement » n'apparaît dans aucun document.
- **Besoin** : retrouver un objet, surtout quand la collection est répartie (plusieurs pièces, cartons, cave, chez un parent).
- **Proposition** : des **lieux** créés par l'utilisateur (« Salon, étagère 2 », « Carton 4 »), et un lieu par exemplaire ou par série.
- **Justification** : c'est le manque le plus cité dans les apps comparables, et presque toujours payant ailleurs.
- **Fonctionnement** : ranger une série entière en un geste. Filtrer la collection par lieu. Sur la fiche : « Salon, étagère 2 ». Un lieu peut être imprimé en étiquette avec un code à scanner.
- **Exemples** : avant un déménagement, je crée huit cartons et j'y range les séries. À l'arrivée, « Carton 4 » me dit ce qu'il contient.
- **Intégration** : A-01, filtres de la collection, X-03 (inventaire), export.
- **Alternatives** : un tag « Carton 4 ». Impossible aujourd'hui : les tags sont communs à tous les comptes.
- **Valeur ajoutée** : l'app devient utile quand on ne cherche pas à acheter.
- **Critères d'acceptation** : ranger une série de 40 tomes prend deux appuis. La collection se filtre par lieu.
- **Dépendances** : A-01.
- **Complexité** : M.
- **Risques** : une saisie de plus. Doit rester facultative et se faire par lots.
- **Priorité** : P2.
- **Confiance** : moyenne. Besoin latent pour une petite collection, fort pour une grande.

## N-02 - Les prêts

> **Révision (2026-12-04)** : `reportée`. Reviendrait si tu prêtes souvent (question ouverte).

- **Constat (vérifié)** : retirés en août (table supprimée), parce que l'écran n'était lié depuis nulle part et qu'aucune ligne n'avait été saisie.
- **Besoin** : savoir à qui j'ai prêté quoi, et depuis quand.
- **Proposition** : le prêt devient un **état de l'exemplaire**, pas un écran à part : « Prêté à … depuis le … ».
- **Justification** : le refus d'août visait un écran orphelin. Posé sur l'exemplaire (A-01), le prêt coûte un champ et un filtre.
- **Fonctionnement** : sélectionner des tomes, « Prêter à », un nom libre. La collection gagne une vue « Prêtés ». L'accueil signale un prêt de plus de trois mois. « Rendu » en un appui.
- **Exemples** : je prête les tomes 1 à 5 à une amie. Trois mois plus tard, l'accueil dit « 5 tomes chez … depuis 94 jours ».
- **Intégration** : A-01, bande « À faire » (A-04), D-06 (entre proches : le prêt peut viser un autre compte).
- **Critères d'acceptation** : un tome prêté reste compté comme possédé, mais se voit comme absent de l'étagère. « Rendu » efface l'état et garde la trace.
- **Dépendances** : A-01.
- **Complexité** : S, une fois A-01 fait.
- **Priorité** : P2.
- **Confiance** : moyenne. À confirmer : prêtes-tu vraiment ? Voir [14](14-questions-ouvertes.md).

## N-03 - Un budget qui dit vrai

> **Révision (2026-12-04)** : `remplacée` par N-14, « L'enveloppe du mois » ([16](16-fiches-de-la-revision.md)). Elle dépendait d'un prix saisi par exemplaire ; l'enveloppe compte seule, au prix neuf.

- **Constat (vérifié)** : le budget du mois et la dépense existent. Mais la dépense additionne des prix payés qu'aucun écran ne saisit. Le bloc affiche des achats « sans prix, non comptés ».
- **Besoin** : savoir ce que la collection coûte, et ce que le mois qui vient va coûter.
- **Proposition** :
  - Le prix se confirme au moment du « Je l'ai » : le toast propose « 7,20 € ? », pré-rempli au prix neuf. Un appui confirme, un autre corrige.
  - Le **coût des sorties à venir** : « En janvier : 4 tomes, 29,80 € ».
  - Le reste du mois : « Il te reste 12 € sur 40 ».
- **Justification** : deux blocs existent déjà et tournent à vide. C'est finir un travail commencé.
- **Exemples** : fin décembre, l'accueil dit « Janvier : 6 sorties suivies, 44 €. Ton budget est de 40 € ».
- **Intégration** : A-01, calendrier, À acheter, D-01, bilan (N-09).
- **Alternatives** : retirer le budget. Cohérent aussi, mais on perd ce qui rend le plan d'achat possible.
- **Critères d'acceptation** : un achat sans prix confirmé n'entre pas dans la dépense, et l'app le dit. Le coût d'un mois à venir se calcule au prix neuf, avec la mention « au prix neuf ».
- **Dépendances** : A-01.
- **Complexité** : M.
- **Priorité** : **P1**. Sinon, retirer le bloc.
- **Confiance** : forte.

## N-04 - Être prévenu des sorties

> **Révision (2026-12-04)** : gardée. Son premier pas devient le compteur de l'onglet Sorties (A-21).
>
> **Livré (2026-12-31, lot 530)** : la notification web, le jour de la sortie. Pas prévus : le résumé de la semaine, ntfy.

- **Constat (vérifié)** : aucune notification. Le flux d'agenda est le seul canal sortant. Le journal du projet note « Suivi et notifications : non construit ».
- **Besoin** : ne pas avoir à ouvrir l'app pour savoir qu'un tome sort.
- **Proposition** : trois canaux, du plus simple au plus riche, chacun facultatif.
  1. **Le résumé de la semaine dans l'app** : visible à l'ouverture le lundi.
  2. **Une notification sur l'app installée** (notification web), le jour de la sortie ou la veille.
  3. **Un message vers un service choisi** par l'administrateur (par exemple ntfy, auto-hébergeable).
- **Justification** : tous les produits comparables le font ; Mangacollec l'a ajouté parce que ses utilisateurs le réclamaient. Aucun des trois canaux n'est indispensable, et aucun ne demande un serveur de courriel.
- **Fonctionnement** : la passe de nuit sait déjà ce qui sort. Elle prépare un message par compte. Réglage par compte : jamais, le jour J, ou un résumé par semaine.
- **Exemples** : mardi 7 h : « Aujourd'hui : tome 12, 7,20 €. Tu as les 11 premiers ».
- **Intégration** : calendrier, N-03 (coût), prêts en retard (N-02), sauvegarde ancienne (F-02).
- **Critères d'acceptation** : aucune notification sans réglage activé. Un message par jour au plus. Chaque message ouvre la fiche.
- **Dépendances** : la passe de nuit tourne aujourd'hui hors de tout compte ; elle doit pouvoir lire les suivis de chaque compte. La notification web demande un abonnement stocké par appareil.
- **Complexité** : L pour la notification web. S pour le résumé dans l'app.
- **Risques** : sur iPhone, la notification web n'arrive que si l'app est installée sur l'écran d'accueil. À dire clairement.
- **Priorité** : **P1** (résumé dans l'app), P2 (notification web).
- **Confiance** : forte sur le besoin.

## N-05 - Lire : état, pile, journal

> **Révision (2026-12-04)** : `refusée`. Le propriétaire a retiré « À lire ». Le marque-page « Où j'en étais » existe déjà.

- **Constat (vérifié)** : les « expériences » existent depuis l'origine (date, note, commentaire), mais sont rangées dans le mode Éditer de la fiche. Pas d'état « en cours », pas de pile à lire, pas de journal. Le résumé « jusqu'ici » s'arrête au dernier tome possédé.
- **Besoin** : savoir ce que j'ai lu, ce qu'il me reste, et reprendre une série sans me faire divulgâcher.
- **Proposition** : un état de lecture **par tome**, à côté de l'état de possession.
- **Justification** : le document de conception le dit dès la première page : « les expériences sont totalement indépendantes des possessions ». C'est une promesse d'origine jamais tenue à l'écran. Ailleurs, le « lu / non lu » est payant et c'est une plainte récurrente.
- **Fonctionnement** :
  - Sur la grille des tomes : un second geste (appui long, ou bascule « Lecture ») marque « lu ».
  - **Ma pile** : ce que je possède et n'ai pas lu, par série, la plus avancée d'abord.
  - **Journal** : la liste datée de ce que j'ai lu, joué, terminé.
  - Le résumé « jusqu'ici » s'arrête au dernier tome **lu**.
  - Lire sans posséder reste possible (emprunt, bibliothèque).
- **Exemples** : j'achète un lot de 14 tomes. Ma pile grimpe de 14. Chaque soir, un appui : « lu ». Trois mois plus tard, je reprends une série : « Jusqu'au tome 8, voici où tu en étais ».
- **Intégration** : fiche, accueil, destination « Moi » (A-06), bilan (N-09), statistiques, résumé.
- **Alternatives** : garder les expériences telles quelles et les sortir du mode Éditer. Moins cher, mais sans pile ni journal.
- **Valeur ajoutée** : l'app sert aussi les jours où l'on n'achète rien.
- **Critères d'acceptation** : marquer un tome lu prend un geste depuis la grille. La pile se vide toute seule. Le résumé ne dépasse jamais le dernier tome lu.
- **Dépendances** : aucune dans le modèle, il est prêt. A-14 pour la place sur la fiche.
- **Complexité** : M.
- **Risques** : charger la grille. Les deux états (possédé, lu) doivent rester lisibles en un regard : à trancher sur planches.
- **Priorité** : **P1**.
- **Confiance** : forte sur le besoin général ; à confirmer pour toi.

## N-06 - Jouer : parties, joueurs, jeux en cours

> **Révision (2026-12-04)** : `reportée`. Reviendrait avec une place plus grande des jeux.

- **Constat (vérifié)** : une expérience n'a ni joueurs, ni score, ni durée. Un jeu vidéo n'a pas d'état « en cours, fini, abandonné ».
- **Besoin** : garder la trace de ses parties et de ses jeux finis.
- **Proposition** :
  - Jeux de société : une partie = date, joueurs (noms libres), gagnant, durée. Sur la fiche : « 12 parties, la dernière il y a 3 semaines ». Une vue « Pas joué depuis un an ».
  - Jeux vidéo : « à faire, en cours, fini, abandonné », et la date de fin.
- **Justification** : c'est l'équivalent, pour les jeux, de ce que N-05 fait pour le manga. Sans cela, les jeux restent des fiches mortes.
- **Critères d'acceptation** : noter une partie prend moins de quinze secondes. Les joueurs déjà saisis sont proposés.
- **Dépendances** : N-05 (même socle).
- **Complexité** : M.
- **Priorité** : P2.
- **Confiance** : moyenne. Dépend de la place des jeux chez toi.

## N-07 - Arriver avec sa collection

> **Révision (2026-12-04)** : gardée. N-15 (cocher dans le catalogue commun) passe avant. Maquette : Premiers pas. Une règle ajoutée par les maquettes : un ajout en nombre n'ajoute jamais deux fois ce qui est déjà chez soi ; il le montre à part (« déjà chez toi »), et le bilan le compte.

- **Constat (vérifié)** : les seules entrées en masse sont la photo d'étagère (manga) et BoardGameGeek (jeux possédés). Aucun import depuis un tableur. Le document de conception décrit un import générique, volontairement non construit « tant qu'aucune source ne le justifie ».
- **Besoin** : ne pas ressaisir 300 objets.
- **Proposition** : un import **par tableur**, le format que tout le monde sait produire.
- **Justification** : un tableur est la source stable que le document de conception attendait. Presque toutes les apps exportent en CSV, et beaucoup de collectionneurs tiennent déjà une liste.
- **Fonctionnement** : déposer un fichier → l'app devine les colonnes (titre, tome, code-barres, état, prix) et fait confirmer → rapprochement avec le catalogue et les sources → trois groupes : « reconnus », « à vérifier », « inconnus » → validation → écriture en une fois, annulable.
- **Exemples** : un proche arrive avec un tableur de 240 jeux vidéo. Dix minutes plus tard : 221 reconnus, 19 à vérifier.
- **Intégration** : même écran de validation que l'import par photo. Journal (N-10).
- **Alternatives** : des adaptateurs par app (Mangacollec, GAMEYE…). Écarté : formats instables, et Mangacollec n'a pas d'export.
- **Critères d'acceptation** : un fichier de 500 lignes s'importe sans bloquer l'écran. Rien n'est écrit avant validation. Tout l'import s'annule d'un geste.
- **Dépendances** : N-08 aide (codes-barres des jeux). F-07 (ne pas vider les quotas).
- **Complexité** : L.
- **Risques** : le rapprochement de 500 titres interroge beaucoup les sources. À étaler, avec une barre d'avancement.
- **Priorité** : P2. Passe en P1 si l'app doit accueillir d'autres personnes.
- **Confiance** : moyenne.

## N-08 - Le code-barres des jeux, et les codes appris

- **Constat (vérifié)** : le scan ne reconnaît que les livres. Sur un jeu, il ne rend rien : aucune source d'identification par code.
- **Besoin** : scanner une boîte de jeu en boutique.
- **Proposition** : **l'installation apprend les codes**. Quand un code est inconnu, l'app demande « C'est quel jeu ? » ; la réponse est gardée. La fois suivante, et pour tous les comptes, le code est reconnu.
- **Justification** : aucune base ouverte fiable ne couvre les codes des jeux en France. Plutôt que de dépendre d'un fournisseur de plus, l'installation construit sa propre table. C'est l'application directe d'« aucun fournisseur indispensable ».
- **Fonctionnement** : scan → code inconnu → recherche par titre (IGDB ou BoardGameGeek) → choix → le lien code ↔ œuvre ↔ édition est stocké. Un secours facultatif peut interroger une base ouverte de codes quand elle répond.
- **Exemples** : je scanne un jeu Switch. Inconnu. Je tape trois lettres, je choisis. Le mois suivant, un proche scanne le même jeu : reconnu.
- **Intégration** : A-07 (mode boutique), N-07 (import par codes), export (la table voyage avec le catalogue).
- **Critères d'acceptation** : un code appris est reconnu hors ligne. Un code mal appris se corrige.
- **Dépendances** : aucune.
- **Complexité** : M.
- **Priorité** : P2.
- **Confiance** : forte sur la faisabilité ; valeur liée à la place des jeux.

## N-09 - Le bilan de l'année, de retour

> **Révision (2026-12-04)** : gardée. Elle dépend maintenant de N-14.

- **Constat (vérifié)** : le serveur calcule un bilan annuel. L'écran a été retiré en novembre ; il reste une image dans Partager. `docs/USER_JOURNEYS.md` note : « toujours sans rappel saisonnier, reste ouvert ».
- **Besoin** : revoir son année, et la montrer.
- **Proposition** : un bilan qui apparaît de lui-même en décembre, en quelques cartes : tomes ajoutés, séries finies, dépense, ce que j'ai le plus lu, mon meilleur achat d'occasion. Chaque carte s'enregistre en image.
- **Justification** : les concurrents font payer leur bilan, et cela fâche leurs utilisateurs. Ici il est gratuit et les chiffres sont les miens. Il devient bien plus riche une fois N-03 et N-05 en place.
- **Critères d'acceptation** : le bilan s'annonce sur l'accueil du 1er décembre au 15 janvier. Aucune carte ne montre un chiffre que l'app ne sait pas calculer.
- **Dépendances** : s'enrichit avec N-03, N-05, N-06. L'année doit se lire dans le fuseau du collectionneur (aujourd'hui : celui du serveur).
- **Complexité** : M.
- **Priorité** : P2.
- **Confiance** : forte.

## N-10 - Journal, annulation, corbeille

> **Révision (2026-12-04)** : gardée, et passe en **P1** : A-22 promet un retour sur chaque geste. Maquette : Formes communes, « Message, retour, secours ». La corbeille (ce qui a été retiré, à remettre d'un geste pendant 30 jours) vit dans Profil ▸ Mes données : maquette Profil, état `corbeille`.

- **Constat (vérifié)** : aucun journal des changements. L'annulation n'existe que dans quelques toasts. Une suppression est définitive. Le serveur a des événements de domaine, dont trois sur cinq ne sont jamais publiés.
- **Besoin** : se tromper sans conséquence, et savoir ce qui a changé.
- **Proposition** :
  - Un **journal par compte** : « hier, 4 tomes ajoutés par scan », « lundi, import de 14 tomes depuis une annonce ».
  - Chaque ligne du journal s'**annule**, y compris un lot entier.
  - Une **corbeille** de 30 jours pour les œuvres et les tomes supprimés.
  - Pour le catalogue commun : qui a corrigé quoi (F-03).
- **Justification** : l'app écrit de plus en plus par lots (photo, annonce, import). Plus un geste écrit, plus il doit pouvoir se défaire.
- **Fonctionnement** : les événements de domaine existants sont publiés pour de bon et enregistrés dans une table. Le journal est la lecture de cette table.
- **Intégration** : A-11, N-07, import photo, scan, F-03, bilan.
- **Critères d'acceptation** : tout import par lot s'annule en un geste pendant 30 jours. Une œuvre supprimée se restaure avec ses exemplaires.
- **Dépendances** : aucune.
- **Complexité** : L.
- **Risques** : garder un historique grossit la base. Trente jours pour la corbeille, un an pour le journal.
- **Priorité** : P2. Passe en P1 dès que les imports par lot se multiplient.
- **Confiance** : forte.

## N-11 - Étiquettes et listes personnelles

- **Constat (vérifié)** : les tags sont communs et gérés par l'administrateur. Aucune étiquette à soi. Les seules listes libres sont les tier lists.
- **Proposition** : des étiquettes **privées** (« à relire », « pour les enfants », « à vendre ») et des listes nommées, ordonnées, partageables par lien.
- **Critères d'acceptation** : une étiquette privée n'est visible d'aucun autre compte. La collection se filtre par plusieurs étiquettes.
- **Complexité** : M.
- **Priorité** : P2.
- **Confiance** : moyenne.

## N-12 - S'installer et arriver par un raccourci

- **Constat (vérifié)** : aucune invite d'installation, aucune aide pour iPhone. Le scan est à quatre appuis.
- **Proposition** :
  - Une invite discrète après quelques visites, avec les deux gestes à faire sur iPhone.
  - Des **raccourcis** sur l'icône de l'app installée : « Scanner », « En boutique », « À acheter ».
  - **« Partager vers IozyCore »** : depuis l'app Vinted, le lien d'une annonce arrive directement dans l'analyse. Disponible sur Android ; sur iPhone, le collage reste le secours.
- **Justification** : l'app web installée est le seul client mobile. Elle doit se comporter comme une app.
- **Critères d'acceptation** : sur Android, partager une annonce ouvre l'analyse pré-remplie. Les raccourcis apparaissent à l'appui long sur l'icône.
- **Complexité** : S à M.
- **Priorité** : P2.
- **Confiance** : forte sur Android ; à vérifier sur un vrai iPhone.

---

# Partie 2 - Idées différenciantes

## D-01 - Le plan d'achat : « avec 30 €, quoi prendre ? »

> **Révision (2026-12-04)** : `remplacée` par A-19 et N-14. « Les prochains » et l'enveloppe montrent le plan sans calculateur.

- **Constat** : l'app sait déjà tout ce qu'il faut : ce qui manque, ce qui sort, le prix neuf, les séries presque finies, le budget. Elle ne réunit pas ces données.
- **Besoin** : décider quoi acheter ce mois-ci, sans feuilleter cinq écrans.
- **Proposition** : sur À acheter, un bouton **« Mon plan du mois »**. L'app propose un panier qui tient dans le budget, et dit pourquoi.
- **Justification** : c'est la réunion des trois promesses en un geste. Aucun produit étudié ne le fait. Et c'est un calcul, pas une IA : il reste gratuit et explicable.
- **Fonctionnement** : règles classées, réglables : (1) les sorties des séries suivies, (2) les séries à un ou deux tomes de la fin, (3) les envies prioritaires, (4) le reste. Chaque ligne porte sa raison : « finit la série », « sort le 14 ». Je retire ou j'ajoute, le total se recalcule.
- **Exemples** : budget 40 €. Plan : « 2 sorties (14,40 €), le dernier tome de … (7,20 €), deux tomes de … pour arriver à 18 sur 20 (15 €). Total 36,60 € ».
- **Intégration** : N-03, A-09, calendrier, D-03 (chercher d'occasion), analyse d'annonce (« ce lot remplace 60 % de ton plan »).
- **Alternatives** : laisser l'IA proposer. Écarté : moins fiable, payant, et contraire à « le gratuit d'abord ».
- **Valeur ajoutée** : l'app passe de « voici ce qui manque » à « voici quoi faire ».
- **Critères d'acceptation** : le plan ne dépasse jamais le budget. Chaque ligne a une raison lisible. Sans prix connu, une ligne est proposée à part, jamais comptée.
- **Dépendances** : N-03, A-09.
- **Complexité** : M.
- **Risques** : les règles ne conviendront pas à tout le monde. Elles doivent être peu nombreuses et réglables.
- **Priorité** : P3.
- **Confiance** : moyenne. L'idée est neuve : à essayer sur une planche d'abord.

## D-02 - La cote d'occasion et l'inventaire

> **Révision (2026-12-04)** : `reportée`. Elle dépend d'A-01.

- **Constat (vérifié)** : la valeur de la collection est au prix neuf, pour le manga seulement. L'app relève pourtant des prix d'occasion à chaque analyse d'annonce.
- **Besoin** : savoir ce que vaut ma collection aujourd'hui, et pouvoir le prouver.
- **Proposition** :
  - Une **fourchette** par série (basse, médiane, haute) tirée des prix relevés, avec le nombre de relevés et leur âge. Sans assez de relevés : « pas assez de données », jamais un chiffre deviné.
  - Les tomes **épuisés** mis en avant : « 6 tomes épuisés ».
  - Un **inventaire** imprimable : liste, état, valeur, date d'achat. Pour une assurance ou une succession.
- **Justification** : les références de prix du marché sont américaines ; rien n'existe pour le manga en français. Les relevés propres à l'installation sont une donnée que personne d'autre n'a.
- **Critères d'acceptation** : aucune fourchette avec moins de trois relevés. L'inventaire sort en un fichier lisible sans l'app.
- **Dépendances** : A-01, A-11 (plus de relevés).
- **Complexité** : M.
- **Priorité** : P3.
- **Confiance** : moyenne. La qualité dépend du nombre de relevés, faible au début.

## D-03 - Chercher d'occasion en un geste

> **Révision (2026-12-04)** : gardée. Le geste vit dans le volet et dans la barre d'actions (A-22).

- **Constat** : l'app refuse, par principe, de lire Leboncoin ou l'API privée de Vinted. Elle ne peut donc pas surveiller les annonces.
- **Besoin** : trouver en occasion ce qui me manque.
- **Proposition** : sur chaque manque et sur le plan d'achat, un bouton **« Chercher d'occasion »** qui ouvre la recherche du site marchand, déjà remplie (titre, tome, prix maximum). L'app n'interroge rien : elle prépare la question.
- **Justification** : c'est la façon de servir le besoin **en respectant** la règle des sources légitimes. Aucun robot, aucune API privée.
- **Fonctionnement** : des modèles d'adresse de recherche par marchand, réglables par l'administrateur. Une **liste de chasse** imprimable ou partageable : « ce que je cherche, et à quel prix », pour une brocante.
- **Exemples** : il me manque les tomes 12 à 20. Un appui : la recherche Vinted s'ouvre sur ce titre, à moins de 30 €. Je trouve un lot, je le partage vers IozyCore, l'analyse démarre.
- **Intégration** : À acheter, D-01, N-12, A-11. La boucle est complète : manque → recherche → annonce → analyse → achat → collection.
- **Critères d'acceptation** : aucun appel sortant depuis le serveur. Le bouton marche même si le marchand change sa page (c'est un simple lien).
- **Complexité** : S.
- **Priorité** : P3. Très bon rapport valeur / effort.
- **Confiance** : forte.

## D-04 - L'analyse d'annonce pour les jeux et les lots mêlés

- **Constat (vérifié)** : l'analyse ne sait traiter que le manga. Le moteur de lecture de photos refuse explicitement les autres univers. Les règles de lecture de texte vivent dans le module manga.
- **Proposition** : remonter dans le cœur ce qui est commun (lecture d'annonce, rapprochement, verdict), et laisser à chaque univers ses règles. Un lot de jeux vidéo : « 8 jeux, tu en as 3, 5 utiles ».
- **Dépendances** : D-02 pour un avis sur le prix. N-08 pour les codes.
- **Complexité** : L.
- **Priorité** : P3.
- **Confiance** : moyenne.

## D-05 - Le cycle de revente

> **Révision (2026-12-04)** : `reportée`. Reviendrait si tu revends souvent (question ouverte).

- **Constat** : acheter un lot produit des doublons. L'app les compte, puis les oublie.
- **Besoin** : revendre ce qui est en double, et savoir ce que le lot a vraiment coûté.
- **Proposition** :
  - Un état **« à revendre »** sur l'exemplaire, et une vue qui les réunit.
  - Pour un groupe d'exemplaires : un **texte d'annonce prêt à copier** (titre, tomes, état, édition) et un prix conseillé tiré des relevés.
  - À la vente : le prix reçu vient en déduction du coût du lot. « Ce lot t'a coûté 45 €, tu en as revendu pour 18 € : coût net 27 €, soit 1,90 € par tome gardé ».
- **Justification** : c'est le prolongement exact de l'analyse d'annonce, de l'autre côté de la transaction. Personne ne le propose.
- **Intégration** : A-01, A-11, D-02, budget.
- **Critères d'acceptation** : le texte d'annonce se copie en un geste. Le coût net d'un lot se met à jour à chaque vente.
- **Dépendances** : A-01, A-11.
- **Complexité** : M.
- **Priorité** : P3.
- **Confiance** : moyenne. À confirmer : revends-tu vraiment tes doublons ?

## D-06 - Entre proches de la même installation

> **Révision (2026-12-04)** : gardée, en attente. Son premier pas est N-15.

- **Constat (vérifié)** : plusieurs comptes vivent sur la même installation sans jamais se voir. Le seul partage passe par un lien public.
- **Besoin** : dans un foyer ou entre amis, savoir qui a quoi.
- **Proposition** : un lien **choisi** entre deux comptes, que chacun accepte.
  - « Chez qui ? » : sur une fiche, « … a les tomes 1 à 12 ».
  - Éviter le doublon : « … l'a déjà » au moment d'acheter.
  - Prêter à un compte : le prêt apparaît des deux côtés.
  - Offrir : la liste d'envies d'un proche, avec réservation.
- **Justification** : c'est ce que le multi-comptes rend possible, et ce qu'aucune app à un seul utilisateur ne peut faire. C'est aussi la raison d'être d'une installation partagée.
- **Alternatives** : ne rien faire et rester sur le lien public.
- **Critères d'acceptation** : rien n'est visible sans accord des deux côtés. Chaque section (collection, envies) s'ouvre séparément.
- **Dépendances** : F-01, F-03, N-02.
- **Complexité** : L.
- **Risques** : la vie privée. Le cloisonnement actuel est une force : toute ouverture doit rester un choix explicite, réversible.
- **Priorité** : P3. La condition est remplie : plusieurs personnes utilisent l'installation (décision du 2026-12-03).
- **Confiance** : moyenne. Reste à savoir si ces personnes veulent se voir entre elles.

## D-07 - Un assistant qui agit

> **Révision (2026-12-04)** : `refusée`. Le propriétaire a retiré « Demander à ma collection ». La palette (N-13) répond sans conversation.

- **Constat (vérifié)** : l'aide de la fiche propose deux questions écrites d'avance. Un assistant à question libre a été livré puis retiré en novembre. Le journal écrit : « l'IA améliore IozyCore, IozyCore ne dépend pas de l'IA ».
- **Besoin** : poser une question sur sa collection, ou demander un geste, sans chercher l'écran.
- **Proposition** : un champ de commande, **calculé d'abord, IA ensuite**.
  - Les questions courantes ont une réponse calculée, sans IA : « que me manque-t-il chez cet auteur ? », « combien j'ai dépensé en novembre ? », « quelles séries sont à un tome de la fin ? ».
  - Les gestes : « ajoute les tomes 5 à 8 de … ». L'app montre ce qu'elle va faire et attend un oui.
  - L'IA n'intervient que pour comprendre une phrase que les règles ne reconnaissent pas, sur clic, et ne fait que traduire la phrase en l'une des questions connues.
- **Justification** : cette forme respecte les trois principes : rien n'est écrit sans geste, le gratuit d'abord, pas de chiffre inventé (la réponse vient toujours d'un calcul).
- **Critères d'acceptation** : aucune écriture sans confirmation. Sans clé d'IA, les questions connues marchent toutes. Chaque réponse cite d'où vient son chiffre.
- **Dépendances** : A-08 (recherche), N-10 (annulation des gestes).
- **Complexité** : L.
- **Risques** : c'est la troisième tentative d'assistant. À ne lancer qu'après une décision claire sur sa place.
- **Priorité** : P3.
- **Confiance** : moyenne.

## D-08 - L'atelier du catalogue

- **Constat (vérifié)** : la qualité des données revient dans plus de quinze lots : jaquettes manquantes, totaux d'édition inconnus, sources muettes. En mode visiteur, les tomes d'une série montrent tous la même jaquette à partir du tome 5 (vu à l'écran).
- **Besoin** : un catalogue propre, sans y passer ses soirées.
- **Proposition** : un écran « À soigner » qui réunit ce que l'app ne sait pas : jaquettes manquantes, séries au total inconnu, doublons probables, dates absentes. Pour chaque ligne, un geste : chercher à nouveau, corriger à la main, ou « laisser ainsi ». Un compteur de complétude du catalogue.
- **Justification** : cela transforme un travail de fond permanent (côté code) en un petit geste d'utilisateur, et rend visibles les trous au lieu de les cacher derrière une fausse jaquette.
- **Critères d'acceptation** : une jaquette de secours se reconnaît comme telle (numéro en grand, pas la jaquette d'un autre tome). L'écran est vide quand tout est renseigné.
- **Dépendances** : F-03 (qui peut corriger), A-18.
- **Complexité** : M.
- **Priorité** : P3.
- **Confiance** : forte sur le constat.

---

# Partie 3 - Idées exploratoires

Ces idées méritent une discussion ou un essai avant tout travail.

| Id | Idée | Pourquoi elle a du sens ici | Ce qu'il faut valider d'abord |
|---|---|---|---|
| X-01 | **De nouveaux univers par connecteur** : livres et BD, films, vinyles, figurines | L'architecture est faite pour ça : un univers = un module et quelques points d'extension. Un type personnalisé pourrait recevoir une source (Open Library, par exemple) sans code | Lequel te servirait vraiment ? La BD franco-belge est le voisin le plus naturel du manga |
| X-02 | **Reconnaître un objet sans code-barres** : photo de la couverture ou de la boîte | Les jeux anciens et les albums d'occasion n'ont pas de code lisible. Le moteur de photos existe déjà pour le manga | Le coût en IA et la fiabilité sur des jeux |
| X-03 | **L'inventaire annuel** : pointer ses étagères une fois par an | Révèle les objets disparus ou prêtés et oubliés. S'appuie sur le rangement (N-01) et la photo d'étagère | Est-ce un besoin, ou une corvée ? |
| X-04 | **Photos de ses propres exemplaires** : dédicace, état, étagère | Utile pour l'assurance, la revente, le plaisir | Le stockage sur le NAS, et la sauvegarde qui grossit |
| X-05 | **Objectifs personnels** : « finir trois séries cette année », « pas plus de 40 € par mois » | Donne une direction, alimente le bilan | Risque de gadget. À essayer sous forme d'une seule ligne sur l'accueil |
| X-06 | **L'étagère fidèle** : ranger virtuellement ses tomes comme dans la vraie pièce | Prolonge le plaisir de « feuilleter ses étagères », l'un des quatre moments d'usage | Beaucoup de travail d'interface pour un bénéfice surtout esthétique |
| X-07 | **Une vitrine publique figée** : une page exportée, sans serveur | Montrer sa collection même quand le NAS dort | Le lien de partage suffit-il déjà ? |

---

# Ajoutées par la révision du 2026-12-04

Trois fonctions nouvelles ont leur fiche dans [16](16-fiches-de-la-revision.md) : **N-13** (la palette), **N-14** (l'enveloppe du mois), **N-15** (premiers pas depuis le catalogue commun). Ce que la révision change aux fiches ci-dessus est dit par une ligne « Révision » sous leur titre, et rassemblé dans le [journal des évolutions](revision/02-journal-des-evolutions.md).

---

# Ce qui a été écarté, et pourquoi

| Idée | Raison de l'écart |
|---|---|
| Un fil social, des abonnés, des commentaires | Hors de la philosophie : outil personnel. Le marché le fait déjà, et mieux |
| Surveiller automatiquement les annonces | Demande des robots ou une API privée : contraire à la règle des sources légitimes. D-03 sert le besoin autrement |
| Un suivi de prix automatique en continu | Même raison. Les relevés restent liés à un geste |
| Des badges et des points | Gadget sans lien avec les trois promesses |
| Une app native | Décision déjà prise et cohérente. N-12 rapproche l'app web d'une app native |
| Une place de marché entre utilisateurs | Hors d'échelle, hors sujet |
| Remplacer les règles par de l'IA partout | Contraire à « le gratuit et le calculé d'abord » |
