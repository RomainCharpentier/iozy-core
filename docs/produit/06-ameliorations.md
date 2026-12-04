# 06 - Améliorations de l'existant

Ce qui existe déjà et doit être réparé, terminé ou simplifié. Les fonctions nouvelles sont dans [07](07-nouvelles-fonctions.md).

**Échelle d'effort** : **S** = un lot court. **M** = deux à quatre lots. **L** = un chantier de cinq lots ou plus.

**Priorité** : P0 critique, P1 essentielle, P2 forte valeur, P3 différenciante, P4 exploratoire. Le détail est dans [11](11-priorites.md).

Les propositions les plus lourdes ont une fiche complète. Les autres ont une fiche courte.

**Révision du 2026-12-04.** Les fiches ci-dessous sont celles de la v1 : aucune n'est effacée. Une ligne « Révision » dit ce que chacune devient quand elle change. Les dix améliorations ajoutées par la révision (F-10, A-19 à A-28) sont dans [16](16-fiches-de-la-revision.md).

---

# Partie 1 - Fondations

## F-01 - Cloisonner par compte les envies, le classement et les statistiques

- **Constat (vérifié, reproduit par un test le 2026-12-03 ; décrit l'état d'avant la correction)** : trois règles datent de l'époque à un seul compte.
  - `entity_rank` a pour seule clé l'œuvre (`V12__tier_lists.sql`, ligne 13). Le test a montré pire que prévu : le second compte qui classe une œuvre **écrase sans rien dire** le rang du premier.
  - Les deux index uniques des envies portent sur l'œuvre et le tome, sans le compte (`V21__wishlist_entry_variant.sql`, lignes 34 à 40). Deux comptes ne peuvent pas vouloir le même tome.
  - Les statistiques comptent les œuvres et les tags de tout le catalogue commun (`core/application/insights/StatsService.java`).
  - Aucune migration ultérieure ne corrige ces règles.
- **Besoin** : qu'un second compte puisse se servir de l'app normalement.
- **Proposition** : une migration qui ajoute le compte à ces clés. Les statistiques se calculent sur ce que le compte possède.
- **Justification** : l'app se présente comme « à plusieurs comptes ». Ces trois points la rendent fausse dès le deuxième compte.
- **Fonctionnement** : nouvelle migration (les anciennes ne bougent pas). Clé de `entity_rank` : compte + œuvre. Index des envies : compte + œuvre (+ tome). Statistiques : requêtes jointes sur les possessions du compte.
- **Exemples** : deux proches veulent tous deux le tome 20 de la même série : chacun a son envie. Chacun classe la série à sa façon.
- **Intégration** : tier lists, envies, À acheter, lien cadeaux, statistiques, export.
- **Alternatives** : revenir à un seul compte par installation. Écartée le 2026-12-03 : plusieurs personnes s'en servent (voir [14](14-questions-ouvertes.md), question 1).
- **Valeur ajoutée** : le multi-comptes devient vrai.
- **Critères d'acceptation** : un test avec deux comptes qui veulent le même tome et classent la même œuvre passe. Les statistiques d'un compte vide affichent zéro, même si le catalogue est plein.
- **Dépendances** : aucune.
- **Complexité** : S à M. La migration est courte ; les tests à deux comptes sont à écrire.
- **Risques** : la migration touche des clés. À jouer d'abord sur une copie de la base.
- **Priorité** : **P0**. Plusieurs personnes utilisent l'installation (décision du 2026-12-03).
- **Confiance** : forte. Le défaut est reproduit par un test, puis corrigé.
- **Suivi (2026-12-03)** : livrée (commit `fix: keep wishes, ranks and statistics apart for each account`).
  - Migration `V50__wishes_and_ranks_per_account.sql` : les deux index des envies portent le compte ; `entity_rank` reçoit son propre identifiant et une règle « un rang par œuvre et par compte ». Aucune ligne n'est supprimée.
  - Statistiques : « œuvres », « fiches » par type et tags les plus utilisés se comptent sur ce que le compte possède. Le libellé de l'écran passe de « Œuvres au catalogue » à « Œuvres dans ma collection ».
  - Tests : cinq cas à deux comptes dans `IsolationParProprietaireTest` (quatre échouaient avant la correction), et un test de garde, `UniqueKeysNameTheOwnerTest`, qui échoue si une table privée oublie le compte dans une clé unique (récit 1.12 du [backlog](13-backlog.md)).
  - Vérifié : toute la suite du serveur (1 629 tests) et les contrôles du web passent. La migration a été jouée sur la base de dev dans une transaction annulée.
  - Pas vérifié : à l'écran avec deux vrais comptes ; sur la base du NAS. À jouer après une sauvegarde (voir F-02).

## F-02 - Sauvegarde automatique et restauration essayée

- **Constat (vérifié)** : la seule voie décrite est l'export manuel, par compte. Un script `backup.sh` existe mais n'est cité que par une ligne du README, et son nom de conteneur ne correspond pas à celui de `docs/EXPLOITATION.md`. Aucune procédure de restauration n'est écrite. Les mises à jour arrivent seules sur le NAS, et les migrations partent au démarrage.
- **Besoin** : ne jamais perdre sa collection.
- **Proposition** : une sauvegarde de nuit intégrée à la pile, et une restauration essayée pour de vrai, décrite pas à pas.
- **Justification** : le produit promet « tes données chez toi ». Chez soi, personne d'autre ne sauvegarde.
- **Fonctionnement** : un service de la pile fait un `pg_dump` chaque nuit, garde 30 jours, et écrit la date de la dernière réussite. L'app la lit et l'affiche à l'administrateur (voir F-05). Une sauvegarde est prise juste avant chaque migration.
- **Exemples** : une mise à jour casse une table. L'administrateur lit « dernière sauvegarde : cette nuit, 4 h 10 », suit six étapes, retrouve tout.
- **Intégration** : `docker-compose.nas.yml`, `docs/EXPLOITATION.md`, page de santé.
- **Alternatives** : s'en remettre à la sauvegarde du NAS (Hyper Backup). Valable, à condition de l'écrire et de l'essayer.
- **Valeur ajoutée** : la confiance. C'est ce qui permet de dire à un proche « mets ta collection ici ».
- **Critères d'acceptation** : une restauration complète a été faite une fois sur une pile jetable et le résultat est noté dans le journal. La date de la dernière sauvegarde est visible dans l'app. Une sauvegarde de plus de 48 h déclenche un avertissement.
- **Dépendances** : aucune.
- **Complexité** : M.
- **Risques** : place sur le disque. Un fichier de sauvegarde contient les mots de passe hachés : à ranger hors du dossier servi.
- **Priorité** : **P0**.
- **Confiance** : forte.
- **Suivi (2026-12-04)** : la sauvegarde de nuit et le script de restauration sont livrés (lot 246), essayés sur une pile jetable. La date de la dernière sauvegarde est à l'écran (lot 249, dans Administration ▸ Cette instance en attendant la vue Santé d'A-27), en attention dès qu'une nuit manque. Restent, pour clore : la sauvegarde avant chaque migration, une restauration sur l'installation réelle.

## F-03 - Protéger le catalogue commun

- **Constat (vérifié)** : tout compte peut renommer, corriger ou supprimer une œuvre commune, et créer des relations (`core/api/config/SecurityConfig.java`). Supprimer un tome ne regarde que les exemplaires du compte courant, et emporte sans prévenir les envies des autres comptes (`core/application/VariantDeletionService.java`).
- **Besoin** : qu'un compte ne puisse pas abîmer ce que voient les autres.
- **Proposition** : trois règles simples.
  1. Corriger une fiche reste ouvert à tous, mais chaque correction est tracée (qui, quand, ancienne valeur).
  2. Supprimer une œuvre ou un tome est réservé à l'administrateur dès qu'un **autre** compte y est lié.
  3. La suppression compte les liens de **tous** les comptes avant d'agir.
- **Justification** : le catalogue partagé est une bonne idée (on ne ressaisit pas deux fois la même série). Il lui faut un minimum de garde.
- **Fonctionnement** : la suppression répond « 2 autres comptes possèdent ce tome : demande à l'administrateur ». Les corrections vont dans le journal (N-10).
- **Exemples** : un invité supprime par erreur le tome 3 d'une série. Aujourd'hui, les envies des autres disparaissent. Demain, l'app refuse.
- **Intégration** : fiche, administration, journal.
- **Alternatives** : réserver toute écriture du catalogue à l'administrateur. Plus sûr, mais chaque faute de frappe passerait par lui.
- **Valeur ajoutée** : un catalogue commun qui reste fiable.
- **Critères d'acceptation** : un test à deux comptes prouve qu'un compte ne peut pas supprimer un tome possédé ou voulu par un autre.
- **Dépendances** : F-01. N-10 pour la trace.
- **Complexité** : M.
- **Risques** : gêner l'usage à un seul compte. La règle ne doit jouer que si un autre compte est lié.
- **Priorité** : **P0**. Plusieurs personnes utilisent l'installation (décision du 2026-12-03).
- **Confiance** : forte.

## F-04 - Remettre le socle à jour

- **Constat** : Spring Boot 3.3.4 (**vérifié**, `pom.xml`). Cette ligne n'est plus maintenue en version libre depuis mi-2025 (**déduit**, à confirmer en ligne). L'audit de dépendances ne couvre que le web. Les tests de parcours ne tournent dans aucun contrôle automatique. Ils ne visent qu'un navigateur d'ordinateur.
- **Besoin** : une app exposée sur internet avec des comptes doit recevoir ses correctifs de sécurité.
- **Proposition** : passer à une ligne maintenue de Spring Boot ; ajouter l'audit des dépendances du serveur ; lancer les tests de parcours dans le contrôle automatique, avec un second passage en largeur de téléphone.
- **Critères d'acceptation** : la version du socle est sur une ligne maintenue. Un contrôle signale une dépendance vulnérable côté serveur. Les parcours tournent à chaque envoi, en deux largeurs.
- **Dépendances** : aucune.
- **Complexité** : M. La montée de version demande une passe de tests complète.
- **Risques** : régressions à la montée. La couverture de tests (environ 1 600 côté serveur) est faite pour ça.
- **Priorité** : **P0**.
- **Confiance** : moyenne sur le calendrier de maintenance, forte sur le reste.

## F-05 - Une page « Santé de l'installation »

> **Révision (2026-12-04)** : gardée. Elle vit dans la vue Santé d'A-27 ([16](16-fiches-de-la-revision.md)). Maquette : Administration, états `sante`, `attention`, `erreur`.

- **Constat (vérifié)** : aucune sonde, aucune mesure, aucun indicateur. Une panne se découvre à l'écran. Le serveur sait pourtant déjà des choses utiles : chaque passe de nuit est tracée (`release_refresh_run`).
- **Besoin** : celui qui fait tourner l'installation veut savoir d'un coup d'œil si tout va bien.
- **Proposition** : une page d'administration, en clair :
  - dernière sauvegarde ;
  - dernière passe des sorties, et ce qu'elle a relu ;
  - état de chaque source (répond, se tait, quota épuisé) ;
  - quota d'IA consommé aujourd'hui ;
  - version, espace disque des jaquettes, nombre de comptes.
- **Justification** : c'est le prolongement naturel du principe « l'app dit quand elle utilise un secours ».
- **Critères d'acceptation** : chaque ligne a un état lisible (bien, à surveiller, en panne) et une phrase qui dit quoi faire. Les conteneurs ont une vérification de santé.
- **Dépendances** : F-02 pour la ligne de sauvegarde.
- **Complexité** : M.
- **Priorité** : P1.
- **Confiance** : forte.

## F-06 - Tenir avec une grande collection

- **Constat (vérifié)** : aucune pagination dans tout le serveur. La recherche charge les œuvres puis filtre en mémoire. Le web affiche toute une catégorie sans défilement optimisé.
- **Besoin** : que l'app reste rapide à 1 000 œuvres et 5 000 tomes.
- **Proposition** : mesurer d'abord. Charger un jeu de données de cette taille sur une pile jetable et chronométrer cinq écrans. Corriger seulement ce qui dépasse une seconde.
- **Justification** : la collection réelle est petite aujourd'hui. Corriger à l'aveugle serait du travail sans preuve.
- **Critères d'acceptation** : un script crée le jeu de données. Les cinq écrans s'ouvrent en moins d'une seconde.
- **Complexité** : S pour mesurer. M à L pour corriger.
- **Priorité** : **P1** pour la mesure, depuis la décision du 2026-12-03 : le catalogue commun grossit avec chaque compte. La correction dépend de ce que la mesure montre.
- **Confiance** : moyenne, tant que rien n'est mesuré.

## F-07 - Garder les quotas partagés

- **Constat (vérifié)** : aucune limite de débit hors connexion. Une seule clé par fournisseur pour toute l'installation. Les idées de l'accueil n'ont aucun cache côté serveur : chaque demande consomme le quota d'IA.
- **Besoin** : qu'un compte, ou une boucle, ne coupe pas l'IA et la recherche pour tout le monde.
- **Proposition** : un plafond par compte et par jour sur les appels payants ou à quota (photos, idées, recherche de tomes). Un cache d'un jour pour les idées. Le compteur est visible dans la page de santé.
- **Critères d'acceptation** : au-delà du plafond, l'app répond « limite du jour atteinte, reviens demain », sans appeler le fournisseur.
- **Complexité** : M.
- **Priorité** : **P1**. Plusieurs personnes partagent les mêmes quotas (décision du 2026-12-03).
- **Confiance** : forte.

## F-08 - Remettre les documents d'accord avec le code

- **Constat (vérifié)** :
  - `docs/USER_JOURNEYS.md` annonce « complet » le parcours « vendu ou perdu », qui n'a plus d'écran. Il ne décrit ni le mur d'accueil, ni À acheter, ni le budget.
  - `docs/CONCEPTION.md` dit l'assistant Izy « livré » ; le code ne le contient plus.
  - `docs/CHARTE.md` décrit une direction « verre » que le lot 225 a restreinte.
  - `iozycore/web/README.md` cite des dossiers disparus.
  - Un commentaire de code cite une route qui n'existe pas (`PATCH /api/ownerships/{id}/purchase-price`).
- **Proposition** : une passe de mise d'accord, puis une règle : `USER_JOURNEYS.md` ne garde que l'état présent, daté.
- **Complexité** : S à M.
- **Priorité** : P2.
- **Confiance** : forte.

## F-09 - Une trace d'usage locale et privée

- **Constat (vérifié)** : rien ne mesure l'usage. On ne sait pas quels écrans servent, ni à quelle fréquence. Toutes les priorités de ce dossier reposent donc sur des hypothèses de fréquence.
- **Besoin** : décider sur des faits. C'est un principe écrit dans le journal du projet : « compter en base avant de trancher ».
- **Proposition** : un compteur par écran et par semaine, gardé dans la base de l'installation, visible du seul administrateur. Rien ne sort de l'installation. Aucun détail par personne : des totaux.
- **Critères d'acceptation** : la page de santé montre les dix écrans les plus ouverts du mois et ceux jamais ouverts. Un réglage coupe la trace.
- **Dépendances** : F-05 pour l'affichage.
- **Complexité** : S.
- **Risques** : la vie privée, même en local. D'où les totaux seulement, et le réglage pour couper.
- **Priorité** : P2. Peu coûteux, et il éclaire tout le reste.
- **Confiance** : forte.

---

# Partie 2 - Améliorations

## A-01 - La vie d'un exemplaire

> **Révision (2026-12-04)** : `reportée`. Elle demande de décrire chaque objet à la main, contre la règle « zéro saisie ». Seul le prix réellement payé est gardé, et il vient d'une annonce achetée (A-25). Voir le [journal des évolutions](revision/02-journal-des-evolutions.md).

- **Constat (vérifié)** : un exemplaire naît « neuf, aujourd'hui, sans prix », et ne se modifie plus : aucune route, aucun champ. Vendre, perdre et récupérer existent côté serveur sans écran. Avoir deux exemplaires dépend du chemin pris.
- **Besoin** : décrire l'objet réel : son état, ce qu'il a coûté, ce qu'il est devenu.
- **Proposition** : une petite fiche d'exemplaire, ouverte en touchant un tome possédé.
- **Justification** : une app de collection parle d'objets. Aujourd'hui, elle ne connaît que des cases cochées.
- **Fonctionnement** :
  - Champs : état (neuf, bon, abîmé), prix payé, date d'achat, note, particularité (dédicacé, collector, édition limitée).
  - Devenir : « vendu » (date, prix), « donné », « perdu », avec retour possible.
  - « Ajouter un second exemplaire » comme geste voulu, jamais par accident.
  - Un seul chemin d'acquisition côté serveur au lieu de trois.
- **Exemples** : j'achète le tome 5 d'occasion à 3 € : je corrige « bon état, 3 € ». Je revends une série finie : je sélectionne les tomes, « vendu, 40 € le lot ».
- **Intégration** : budget (N-03), valeur (D-02), revente (D-05), rangement (N-01), prêt (N-02), statistiques, export.
- **Alternatives** : garder le refus d'août (« ajouter tient en un clic »). Il était juste quand personne ne saisissait rien. Il ne l'est plus depuis que le budget dépend du prix.
- **Valeur ajoutée** : débloque cinq autres propositions.
- **Critères d'acceptation** : chaque champ se modifie après coup. « Vendu » sort l'exemplaire des compteurs et le garde dans l'historique. Un seul chemin d'ajout, avec une règle claire pour les doublons.
- **Dépendances** : aucune.
- **Complexité** : M.
- **Risques** : alourdir le geste « Je l'ai ». Il doit rester à un appui ; la fiche d'exemplaire est facultative.
- **Priorité** : **P1**.
- **Confiance** : forte.

## A-02 - Gérer son compte

> **Révision (2026-12-04)** : gardée. Maquette : Profil.

- **Constat (vérifié)** : on peut changer de pseudo, rien d'autre. Pas de changement de mot de passe ni d'adresse, pas de mot de passe oublié, pas de suppression de son compte. Un seul code d'invitation, commun et réutilisable. Un second administrateur demande du SQL.
- **Besoin** : qu'un compte invité soit autonome.
- **Proposition** :
  - Changer son mot de passe et son adresse depuis le profil.
  - Mot de passe oublié **sans courriel** : l'administrateur crée un lien de remise à zéro à usage unique, valable une heure, et le transmet lui-même.
  - Supprimer son compte, après un export proposé.
  - Invitations nominatives : un lien par personne, à usage unique.
  - Nommer un second administrateur depuis l'écran des comptes.
- **Justification** : pas de serveur de courriel à installer, ce qui respecte « aucun fournisseur indispensable ».
- **Exemples** : un proche oublie son mot de passe. L'administrateur ouvre Comptes, appuie sur « Lien de remise à zéro », l'envoie par message.
- **Critères d'acceptation** : aucun de ces gestes ne demande la ligne de commande. Changer de mot de passe ferme les autres sessions.
- **Dépendances** : aucune.
- **Complexité** : M.
- **Risques** : le lien de remise à zéro est sensible : usage unique, durée courte, tracé.
- **Priorité** : **P1**.
- **Confiance** : forte.

## A-03 - Sorties : un appui n'écrit plus

> **Révision (2026-12-04)** : `remplacée` par A-22, « Choisir, puis agir » ([16](16-fiches-de-la-revision.md)). Le principe vaut pour tous les écrans ; le premier lot d'A-22 est exactement cette fiche.

- **Constat (vérifié)** : toucher une sortie non possédée crée aussitôt un exemplaire « précommandé », sans annulation, sans passer par la fiche (`pages/releases/ReleasesPage.tsx`, `useJeLAiSortie.ts`). La frise se fait défiler au doigt : l'écriture par accident est probable.
- **Besoin** : feuilleter les sorties sans rien changer.
- **Proposition** : l'appui ouvre la fiche. « Précommandé » devient un bouton à part, avec « Annuler » dans le toast. En mode visiteur, le message devient « Connecte-toi pour voir les sorties de ta collection ».
- **Justification** : c'est le seul écran qui viole le principe « rien n'est écrit sans un geste ».
- **Critères d'acceptation** : aucun appui simple sur la frise ne modifie la collection. La précommande s'annule.
- **Complexité** : S.
- **Priorité** : **P1**.
- **Confiance** : forte.

## A-04 - Un accueil qui ne bouge plus

> **Révision (2026-12-04)** : `remplacée` par A-24, « Le mur plein ». L'appui ouvre le volet. La bande « À faire » est écartée : un arriéré en tête d'écran. Le gel de l'accueil aussi : il contredit la forme que le propriétaire a retenue le 2026-11-12.

- **Constat (vérifié)** : l'accueil a pris cinq formes en cinq semaines. Aujourd'hui, un appui retourne la tuile au lieu d'ouvrir l'œuvre, et la consigne à l'écran (« appui long ») ne correspond à aucun geste codé. Sur téléphone, les détails sont masqués.
- **Besoin** : ouvrir l'app et voir ce qui demande mon attention.
- **Proposition** :
  1. Appui = ouvrir. Un petit bouton sur la tuile la retourne.
  2. Une bande « À faire » en tête, courte : sorties non achetées, séries à un tome de la fin, prêts en retard, sauvegarde ancienne.
  3. Geler la forme pendant trois mois. Toute nouvelle idée d'accueil passe par une planche et une décision écrite dans [14](14-questions-ouvertes.md).
- **Justification** : chaque refonte a cassé des tests de parcours et consommé plusieurs lots. Le temps passé là n'a pas été passé sur le fond.
- **Critères d'acceptation** : un appui ouvre l'œuvre. Le texte d'aide dit vrai. La bande « À faire » est vide quand il n'y a rien à faire.
- **Complexité** : S pour les deux premiers points.
- **Priorité** : P1 (points 1 et 2), décision produit (point 3).
- **Confiance** : forte sur le constat ; le gel est une proposition de méthode.

## A-05 - Un seul vocabulaire

- **Constat (vérifié)** : sept formules pour « envie », deux sens pour « suivre », quatre noms pour l'écran de recherche, du jargon anglais à l'écran. Voir le tableau de [05](05-parcours-et-experience.md).
- **Proposition** : un lexique d'une page dans `docs/`, puis une passe de remplacement. Les messages d'erreur réseau passent au tutoiement et perdent leur vocabulaire technique.
- **Critères d'acceptation** : chaque idée a un seul mot à l'écran. Un test cherche les mots bannis (« Ownership », « Label », « wishlist ») dans les textes affichés.
- **Complexité** : S.
- **Priorité** : P1.
- **Confiance** : forte.

## A-06 - Rendre trouvables Statistiques et Classements

> **Révision (2026-12-04)** : `refusée`. Elle retire « Partager » de la barre, que le cap du produit pose comme essentiel. Le besoin (trouver ses classements et ses chiffres) est servi par A-26, « Collection : trois vues ».

- **Constat (vérifié)** : Statistiques et Tier Lists n'ont que trois lignes en bas du profil. Partager, geste rare, a une place dans la barre.
- **Proposition** : remplacer la destination « Partager » par **« Moi »** : statistiques, classements, bilan, journal de lecture, et le partage comme une action de cet espace. Le profil (réglages du compte) reste derrière l'avatar.
- **Alternatives** : garder cinq destinations et ajouter des liens dans le menu « Plus d'outils ». Plus léger, mais ne règle pas la place de Partager.
- **Critères d'acceptation** : Statistiques et Classements sont à un appui de la barre.
- **Dépendances** : s'accorde avec N-05 (lecture) et N-09 (bilan).
- **Complexité** : M. Demande des planches et une décision.
- **Priorité** : P2.
- **Confiance** : moyenne. La fréquence réelle de ces écrans n'est pas mesurée.

## A-07 - Le mode « En boutique »

> **Révision (2026-12-04)** : gardée. Maquette : En boutique.

- **Constat (vérifié)** : scanner demande quatre appuis avant de viser. « Tu l'as déjà » n'arrive qu'après l'ajout, qui crée un doublon sans annulation. L'écran hors ligne est vide tant qu'on ne tape rien, limité à 40 résultats, sans code-barres, et porte un texte fautif (« Un title… »).
- **Besoin** : debout dans une boutique, une main prise, répondre en deux secondes à « est-ce que je le prends ? ».
- **Proposition** : un seul écran, le même avec ou sans réseau.
- **Justification** : c'est le parcours fondateur du produit (« moins de cinq secondes »), et l'argument numéro un des apps comparables.
- **Fonctionnement** :
  - Ouverture en un appui : case de la barre, et raccourci sur l'icône de l'app installée.
  - Je scanne ou je tape. La réponse tient en une ligne : **« Tu l'as »**, **« Il te manque »**, **« Tu le veux »**, **« Inconnu »**, avec l'édition.
  - Sous la réponse : prix neuf, dernier prix vu en occasion.
  - Actions : « Je l'ai », « Envie », « Second exemplaire ». Chaque ligne s'annule.
  - Sans réseau : la réponse vient de la copie de poche ; les ajouts sont mis en attente et envoyés au retour du réseau, avec un compteur visible.
  - À l'ouverture, sans rien taper : mes séries incomplètes et mes envies.
- **Exemples** : en brocante, sans réseau, je scanne six tomes. Quatre « Il te manque », deux « Tu l'as ». J'ajoute les quatre. En sortant, l'app dit « 4 ajouts envoyés ».
- **Intégration** : scan, copie de poche, À acheter, N-08 (codes des jeux), N-03 (prix).
- **Alternatives** : garder le hors ligne en lecture seule. Plus simple, mais le parcours reste coupé en deux.
- **Valeur ajoutée** : le cœur de la promesse, tenu partout.
- **Critères d'acceptation** : du lancement à la réponse, deux appuis au plus. « Tu l'as déjà » s'affiche avant toute écriture. Un ajout fait sans réseau arrive une seule fois au retour, même si l'envoi est rejoué.
- **Dépendances** : l'écriture en attente demande une clé d'unicité par ajout côté serveur (absente aujourd'hui).
- **Complexité** : L. La lecture en un écran est M ; l'écriture hors ligne est le gros morceau.
- **Risques** : conflits si la même collection change ailleurs. À limiter aux ajouts simples, qui se fusionnent sans conflit.
- **Priorité** : **P1**.
- **Confiance** : forte.

## A-08 - Chercher, trier et filtrer dans ma collection

> **Révision (2026-12-04)** : `remplacée` par N-13 (la palette, pour chercher partout) et A-26 (filtrer et trier dans Collection).

- **Constat (vérifié)** : aucune recherche dans sa propre collection, aucun tri au choix, un seul tag à la fois. L'affichage « Lignes » ignore les filtres. La recherche ne lit ni les notes ni les tomes.
- **Proposition** : un champ « Filtrer ma collection » dans la barre d'outils, un tri (récent, titre, le plus de manquants, le mieux classé), plusieurs tags. La recherche générale donne deux groupes : « Dans ta collection » d'abord, « Dans le catalogue et les sources » ensuite.
- **Critères d'acceptation** : taper un titre montre d'abord ce que je possède. L'affichage « Lignes » respecte la vue et les tags.
- **Complexité** : M.
- **Priorité** : P1.
- **Confiance** : forte.

## A-09 - Une liste d'achats qui s'organise

> **Révision (2026-12-04)** : `remplacée` par A-19, « Le prochain, pas le reste ». Trois champs à remplir par envie étaient une saisie de plus ; l'ordre vient de l'intention posée sur la série.

- **Constat (vérifié)** : la liste « À trouver » n'a ni tri, ni filtre, ni regroupement. Une envie n'a qu'une date.
- **Proposition** : sur une envie : priorité (trois niveaux), prix visé, note. Sur la liste : tri par priorité, par série, par prix ; groupes « Sorti, pas encore acheté », « Presque fini », « Envies ».
- **Critères d'acceptation** : la liste s'ouvre triée par ce qui fait le plus avancer la collection. Le prix visé sert au plan d'achat (D-01) et à l'analyse d'annonce.
- **Complexité** : M.
- **Priorité** : P2.
- **Confiance** : moyenne.

## A-10 - Mettre les jeux au niveau du manga

> **Révision (2026-12-04)** : gardée. Elle ne dépend plus d'A-01 mais d'A-20 (la fiche selon la nature de l'objet).

- **Constat (vérifié)** : hors manga, l'app est un catalogue avec fiche, possession et envie. Pas de valeur, pas de progression, pas de code-barres, pas d'aide à l'achat. Le libellé d'un élément est toujours « Tome N », quel que soit le type.
- **Proposition** : pour les jeux vidéo : état de la boîte (complet, sans notice, cartouche seule), région, support (physique ou dématérialisé). Pour les jeux de société : extensions possédées, état, nombre de joueurs sur la fiche. Un libellé d'élément par catégorie (tome, jeu, extension, numéro).
- **Critères d'acceptation** : un jeu vidéo porte son état de boîte. La fiche d'un jeu de société montre ses extensions possédées et manquantes.
- **Dépendances** : A-01.
- **Complexité** : M.
- **Priorité** : P2.
- **Confiance** : moyenne. Dépend de la place réelle des jeux dans la collection.

## A-11 - Analyse d'annonce : coller suffit, et « je l'ai acheté »

> **Révision (2026-12-04)** : gardée. Elle vit dans la page unique d'A-25. Maquette : Analyser une annonce.

- **Constat (vérifié)** : douze champs à remplir. Le même écran à deux adresses. Après l'achat, rien : les tomes sont à ajouter à la main.
- **Besoin** : passer de « ça vaut le coup » à « c'est dans ma collection » sans ressaisie.
- **Proposition** :
  - Un seul champ au départ : le lien, ou le texte collé, ou des photos. Le reste se déplie.
  - Une seule adresse.
  - Un bouton **« Je l'ai acheté »** : les tomes utiles entrent en collection, le prix payé est réparti entre eux, les doublons sont marqués « à revendre », l'annonce devient un relevé de prix.
  - Dans le verdict : « ce que ça change : 2 séries finies, 14 tomes de moins à trouver ».
- **Exemples** : un lot de 20 tomes à 45 €. Verdict : 14 utiles, 6 doublons, 3,20 € par tome utile. J'achète. Un appui : 14 tomes entrent à 3,20 €, 6 sont « à revendre ».
- **Intégration** : A-01 (prix, état), N-03 (budget), D-05 (revente), journal.
- **Critères d'acceptation** : une analyse se lance avec un seul champ rempli. « Je l'ai acheté » écrit tout en une fois, et s'annule en une fois.
- **Dépendances** : A-01.
- **Complexité** : M.
- **Priorité** : **P1**.
- **Confiance** : forte.

## A-12 - Liste de cadeaux avec réservation

> **Révision (2026-12-04)** : gardée. Maquettes : Partager, Page publique. Les maquettes ont précisé qui voit quoi : le visiteur donne un prénom, sans compte ; les autres visiteurs voient ce prénom ; la personne qui partage ne voit ni qui, ni quoi, seulement combien. La surprise repose sur la bonne foi (question R11).

- **Constat (vérifié)** : le lien cadeaux vaut 30 jours. Personne ne peut réserver : deux proches peuvent offrir la même chose.
- **Proposition** : sur la page publique, « Je m'en occupe » à côté de chaque envie, sans compte. Le propriétaire ne voit pas qui a réservé quoi, sauf s'il le demande.
- **Critères d'acceptation** : une envie réservée apparaît réservée aux autres visiteurs du lien. Le propriétaire garde la surprise.
- **Complexité** : S à M.
- **Priorité** : P2.
- **Confiance** : moyenne.

## A-13 - Un export vraiment complet, un import sûr

- **Constat (vérifié)** : l'export emporte tout le catalogue commun, et oublie le statut de collection, le budget, les préférences et les réglages de partage. L'import crée des catégories sans vérifier le rôle (`core/export/ImportService.java`), alors que l'API les réserve à l'administrateur.
- **Proposition** : l'export contient tout ce qui est à moi, et du catalogue seulement ce que je touche. L'import applique les mêmes droits que l'API. Un test fait l'aller-retour : exporter, vider, importer, comparer.
- **Critères d'acceptation** : le test d'aller-retour ne perd rien. Un compte sans droit ne crée pas de catégorie par l'import.
- **Complexité** : M.
- **Priorité** : P1.
- **Confiance** : forte.

## A-14 - Simplifier la fiche

> **Révision (2026-12-04)** : gardée. A-20 lui donne sa forme. Maquette : Fiche.

- **Constat (vérifié)** : 1 679 lignes. Le volet « Notes, tags et outils » porte des gestes courants (changer d'édition, classer, envie par tome) à côté de gestes rares (renommer, supprimer). Deux grilles de tomes. Des blocs en double selon le mode Éditer. Deux jugements (lettre et note sur 10). Le volet n'est pas déclaré comme une fenêtre.
- **Proposition** :
  - Sur la page : éditions, classement, lecture.
  - Dans le volet : corriger et supprimer, rien d'autre.
  - Une seule grille de tomes, avec sélection de plage.
  - Un seul jugement visible : la lettre. La note sur 10 reste dans l'expérience.
  - Le mode Éditer disparaît : chaque champ se corrige sur place.
- **Critères d'acceptation** : aucun geste courant ne demande d'ouvrir le volet. Le fichier est découpé en parties de moins de 400 lignes.
- **Complexité** : L. Planches à faire trancher avant.
- **Risques** : c'est l'écran le plus retouché du projet (plus de douze lots). À faire une fois, après décision.
- **Priorité** : P2.
- **Confiance** : forte sur le constat.

## A-15 - Brancher ou retirer ce qui est muet

- **Constat (vérifié)** : routes sans appelant : découvrir, dernière sortie, vérification d'envie, vendre, perdre, récupérer. Bilan de l'année sans écran. Trois événements de domaine sur cinq jamais publiés. Huit fonctions web gardées en vie par leurs seuls tests. Un filtre sans effet sur la collection.
- **Proposition** : une décision par élément, écrite dans [14](14-questions-ouvertes.md) :
  - vendre, perdre, récupérer : **brancher** (A-01) ;
  - bilan : **brancher** (N-09) ;
  - découvrir : **retirer**, ou en faire la source des idées de l'accueil ;
  - événements : **garder** ceux que le journal utilisera (N-10), retirer les autres ;
  - fonctions gardées par leurs tests : **retirer**.
- **Critères d'acceptation** : aucune route sans appelant, aucun export de code sans usage hors tests.
- **Complexité** : S.
- **Priorité** : P1. C'est le deuxième cas de la règle « consolider plutôt qu'ajouter ».
- **Confiance** : forte.

## A-16 - Fiabiliser l'IA

- **Constat** :
  - L'estimation de prix par IA ne périme jamais (**vérifié**).
  - Deux conseillers ignorent le modèle de secours réglé (**vérifié**).
  - Les codes-barres sur image WebP ne sont probablement jamais lus (**déduit**).
  - Aucune borne sur la taille en pixels d'une image avant décodage (**déduit**).
  - Un code-barres lu par l'IA est accepté sans vérifier sa clé de contrôle (**vérifié**).
  - Les noms de modèles sont écrits en dur.
- **Proposition** : une estimation périme après 90 jours et affiche sa date. La clé de contrôle d'un code est vérifiée. Le WebP est lu ou refusé clairement. Les images sont bornées.
- **Complexité** : S à M.
- **Priorité** : P2.
- **Confiance** : forte sur les points vérifiés.

## A-17 - Des erreurs qui se rattrapent

- **Constat** : aucune barrière d'erreur côté web : une erreur d'affichage donne une page blanche (**déduit**). Deux formats d'erreur côté serveur. Un message d'exception interne peut sortir tel quel (**vérifié**, `include-message: always`). Aucune validation déclarative des entrées.
- **Proposition** : une barrière autour des écrans, avec « Recharger » et « Revenir à l'accueil ». Un seul format d'erreur. Aucun message interne vers l'écran. Validation des entrées sur les routes d'écriture.
- **Complexité** : M.
- **Priorité** : P1.
- **Confiance** : forte.

## A-18 - Soigner les doublons du catalogue

> **Révision (2026-12-04)** : gardée. Elle vit dans la vue Catalogue d'A-27. Maquette : Administration, états `catalogue`, `fusion`.

- **Constat (vérifié)** : « Pokemon » et « Pokémon » créent deux œuvres. Deux œuvres du même nom fusionnent sans le dire. Aucun moyen de fusionner ni de séparer. Aucune règle d'unicité en base.
- **Proposition** : une seule règle de comparaison (sans casse, sans accents) partout. À l'ajout d'un titre proche d'un existant : « C'est la même œuvre ? ». Un geste d'administrateur « Fusionner ces deux fiches ».
- **Complexité** : M.
- **Priorité** : P2.
- **Confiance** : forte.
