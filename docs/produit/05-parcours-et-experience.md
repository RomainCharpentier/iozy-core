# 05 - Parcours et expérience

Les parcours importants, joués un par un : ce qui se passe aujourd'hui, ce qui devrait se passer, et l'écart.

**Rappel de méthode.** Les écrans d'un compte connecté ont été étudiés dans le code, pas vus en direct. Le mode visiteur a été vu à l'écran. Les chemins de fichiers partent de `iozycore/web/src/`.

## L'organisation de l'app aujourd'hui

**Cinq destinations** dans la barre : Accueil, Collection, Sorties, À acheter, Partager. Sur téléphone, une sixième case « Chercher ».

**Hors de la barre**, donc plus durs à trouver : Statistiques, Tier Lists, Profil, Administration, Analyse d'annonce, Scan, Import par photo, Import BoardGameGeek.

Ce découpage est bon : il range par intention, pas par univers. Deux défauts :

1. **Partager occupe une place de premier rang** alors que c'est un geste rare. **Statistiques et Tier Lists**, plus fréquents pour un collectionneur, n'ont que trois lignes en bas du profil.
2. **Aucune destination ne répond à « où j'en suis dans mes lectures et mes parties »**. La barre parle de posséder et d'acheter, jamais de vivre sa collection.

## Parcours 1 - La première fois

| | Aujourd'hui | Idéal |
|---|---|---|
| Arrivée | Jaquettes en diagonale, une phrase, le formulaire. « Voir le catalogue » toujours proposé | Pareil |
| Compte vide | « Ta première jaquette ira ici », trois actions | Un vrai démarrage : « Tu as déjà une collection ? » puis trois portes : photographier une étagère, importer un fichier, ajouter à la main |
| Arriver avec 300 mangas | Photo d'étagère (manga seulement) ou saisie une par une | Import d'un tableur, d'un export d'une autre app, ou photo. Un bilan à la fin : « 287 reconnus, 13 à vérifier » |
| Installer sur le téléphone | Aucune invite dans l'app, aucune aide pour iPhone | Une ligne discrète après quelques visites : « Ajoute IozyCore à ton écran d'accueil », avec les deux gestes à faire sur iPhone |
| Comprendre les trois états | Possédé, envie, suivi : expliqués nulle part | Une phrase sous chaque bouton la première fois |

**Écart principal** : rien n'aide celui qui arrive avec une collection existante hors manga. C'est le premier frein à l'adoption par un proche.

## Parcours 2 - Ajouter en boutique

| | Aujourd'hui | Idéal |
|---|---|---|
| Ouvrir le scan sur téléphone | Chercher → « + » → Scanner un code → démarrer la caméra : 4 appuis avant de viser | 1 appui depuis la barre ou depuis l'icône de l'app (raccourci d'installation) |
| Scanner un manga | Lu, identifié, « Ajouter à ma collection » | Pareil, plus rapide |
| Scanner un jeu | Rien : seuls les livres sont reconnus | Reconnu, ou « je ne connais pas ce code : choisis le jeu, je m'en souviendrai » |
| Savoir si je l'ai déjà | Le menu dit « Déjà connu d'IozyCore », pas « tu l'as déjà ». L'information n'arrive qu'**après** l'ajout, qui crée un second exemplaire | **Avant** tout geste : « Tu l'as déjà (tome 12, édition Kana) ». Second exemplaire sur demande seulement |
| Se tromper | Pas d'annulation sur un ajout par scan | « Annuler » sur chaque ligne scannée |
| Sans réseau | Le scan ne marche pas hors ligne | Le scan lit le code, cherche dans la copie de poche, et met l'ajout en attente |

**Écart principal** : c'est le parcours qui justifie l'app (« moins de cinq secondes » dans le document de conception), et c'est celui qui a le plus de frottements. Voir A-07 et N-08.

## Parcours 3 - Vérifier avant d'acheter

| | Aujourd'hui | Idéal |
|---|---|---|
| Avec réseau | Chercher le titre, ouvrir la fiche, lire la grille | Un écran « En boutique » : je tape ou je scanne, la réponse tient en une ligne |
| Sans réseau | Écran « Ta collection, sans réseau » : recherche par titre, « tu as 1 à 12, il te manque 13 » | Pareil, mais l'écran montre déjà mes séries incomplètes et mes envies sans que je tape |
| Défauts vus | Écran vide tant qu'on ne tape rien. Texte « Un title… ». 40 résultats au plus. Pas de code-barres | Corrigés |
| Décider | Rien sur le prix | « Neuf : 7,20 €. Tu l'as vu à 4 € d'occasion le mois dernier » |

**Écart principal** : la réponse existe, mais elle n'a pas son écran. Elle est éparpillée entre la recherche, la fiche et l'écran hors ligne.

## Parcours 4 - Voir où j'en suis

| | Aujourd'hui | Idéal |
|---|---|---|
| L'accueil | Un mur de jaquettes de ce qui bouge | Garder le mur. Y ajouter ce qui demande un geste : « 3 tomes sortis que tu n'as pas », « 2 séries à un tome de la fin » |
| Ouvrir une œuvre depuis le mur | Un appui **retourne** la tuile, l'œuvre s'ouvre au second | Un appui ouvre |
| La consigne à l'écran | « Appui long sur une jaquette pour la retourner » : aucun appui long n'est codé (`pages/home/Affiche.tsx`) | Texte juste, ou pas de texte |
| La collection | Salles par catégorie, trois affichages, vues Tout / À compléter / Suivies / Envies | Pareil, avec recherche et tri dans **ma** collection |
| Chercher dans ma collection | Impossible : le champ cherche dans le catalogue commun | Un champ « Filtrer ma collection » |
| Trier | Impossible : récent dans les salles, alphabétique en catégorie | Récent, titre, le plus de manquants, le mieux noté |
| Affichage « Lignes » | Ignore la vue et le tag choisis ; ne change rien dans une catégorie (`pages/collection/ShelfPage.tsx`) | Respecte les filtres |

## Parcours 5 - La fiche d'une œuvre

C'est l'écran le plus important, et le plus chargé (`pages/entity/EntityDetailPage.tsx`, 1 679 lignes).

| | Aujourd'hui | Idéal |
|---|---|---|
| Marquer un tome possédé | 1 appui, annulable. Très bien | Pareil |
| Voir ce qui manque | Panneau « X / Y », manquants, prochaine sortie. Très bien | Pareil |
| Changer d'édition, classer, mettre un tome en envie | Dans le volet « Notes, tags et outils » | Sur la page : ce sont des gestes courants |
| Le volet | Fait tout : éditions, seconde grille de tomes, ajout, classement, expériences, tags, relations, renommage, suppression. Des blocs en double selon le mode Éditer | Le volet ne garde que corriger et supprimer |
| Noter | Lettre S à F d'un côté, note sur 10 dans une « expérience » de l'autre | Un seul jugement visible, l'autre en découle |
| « Suivre » | Deux sens sur la même fiche : suivre l'œuvre (calendrier), suivre une édition (celle qu'on compte) | Deux mots différents |
| Corriger un exemplaire | Impossible | Appui sur un tome possédé : état, prix, date, rangement, prêt |
| Jaquettes des tomes | En mode visiteur, sur une série de 43 tomes, tous les tomes affichés à partir du cinquième montrent la même jaquette (**vérifié** à l'écran) | Une jaquette de secours qui se voit comme telle : le numéro en grand, pas une fausse image |

## Parcours 6 - Juger une annonce d'occasion

| | Aujourd'hui | Idéal |
|---|---|---|
| Entrer | Depuis À acheter, ou depuis la fiche. Deux adresses pour le même écran | Une seule entrée. Et depuis Vinted : « Partager vers IozyCore » (sur Android) |
| Remplir | Douze champs : plateforme, lien, prix, port, protection, titre, description, photos, série, tomes, édition, état | Coller le lien suffit. Le reste se déplie si besoin |
| Lire le verdict | Tomes utiles, doublons, prix par tome utile, vigilance, négociation | Pareil, plus « que revendre du lot » et « ce que ça change à ta collection : 2 séries finies » |
| Après l'achat | Rien : il faut ajouter les tomes à la main | « Je l'ai acheté » : les tomes utiles entrent, avec le prix payé réparti, les doublons sont marqués « à revendre » |
| Hors manga | Rien | Jeux vidéo et jeux de société |

**Écart principal** : l'analyse s'arrête au conseil. Elle ne va pas jusqu'à l'achat, alors qu'elle sait déjà tout ce qu'il faut pour l'enregistrer.

## Parcours 7 - Suivre les sorties

| | Aujourd'hui | Idéal |
|---|---|---|
| Voir | Frise horizontale, aujourd'hui au milieu | Pareil |
| Être prévenu | Jamais. Il faut ouvrir l'app ou s'abonner au flux d'agenda | Un message le jour J, ou un résumé le lundi : « 2 sorties cette semaine, 14,40 € » |
| Toucher une sortie | **Écrit aussitôt une précommande**, sans annulation, sans passer par la fiche (`pages/releases/ReleasesPage.tsx`) | L'appui ouvre la fiche. « Précommandé » est un bouton à part, annulable |
| Savoir ce que ça coûte | Rien | Le coût du mois à venir, face au budget |
| En visiteur | « Aucune sortie annoncée pour cette collection » (**vérifié** à l'écran) | « Connecte-toi pour voir les sorties de ta collection » |

**Écart principal** : le geste par défaut écrit dans la collection par accident. C'est contraire au principe « rien n'est écrit sans un geste ».

## Parcours 8 - Acheter ce qui manque

| | Aujourd'hui | Idéal |
|---|---|---|
| La liste | « À trouver » : manquants et envies réunis. « Je l'ai » en un appui, annulable. Le meilleur geste de l'app | Pareil |
| Organiser | Ni tri, ni filtre, ni regroupement | Par série, par prix, par priorité, « séries presque finies d'abord » |
| Budget | Plafond du mois, dépense du mois. Mais aucun écran ne saisit le prix : le bloc affiche des achats « sans prix, non comptés » | Le prix se confirme au moment du « Je l'ai » (pré-rempli au prix neuf) |
| Décider | Rien | « Avec 30 €, voici ce que je prendrais » |
| Trouver d'occasion | Rien | Un bouton « Chercher d'occasion » qui ouvre la recherche chez le marchand, déjà remplie |

## Parcours 9 - Vivre sa collection (lire, jouer)

| | Aujourd'hui | Idéal |
|---|---|---|
| Dire « j'ai lu le tome 12 » | Ouvrir la fiche, ouvrir le volet, passer en mode Éditer, créer une expérience | Un appui long sur le tome, ou un bouton « Lu » à côté de « Je l'ai » |
| Voir ce qu'il me reste à lire | Impossible | « Ma pile » : ce que je possède et n'ai pas lu, par série |
| Reprendre une série | Le résumé « jusqu'ici » s'arrête au dernier tome **possédé** | Il s'arrête au dernier tome **lu** |
| Noter une partie de jeu de société | Une expérience, sans joueurs ni score | Qui a joué, qui a gagné, combien de temps |
| Revoir son année | L'écran du bilan a été retiré | Un bilan en décembre, en image à partager |

**Écart principal** : le modèle prévoit depuis le premier jour que « vivre une expérience est indépendant de posséder ». L'interface a enterré cette idée dans un mode Éditer.

## Parcours 10 - Se tromper et revenir en arrière

| | Aujourd'hui | Idéal |
|---|---|---|
| Annuler un « Je l'ai » | Oui, dans le toast | Pareil |
| Annuler un scan, une précommande | Non | Oui |
| Supprimer une œuvre par erreur | Définitif | Une corbeille de 30 jours |
| Savoir ce que j'ai fait hier | Impossible | Un journal : « hier, 4 tomes ajoutés, 1 envie retirée » |
| Corriger un exemplaire mal saisi | Supprimer et recréer | Modifier |
| Une erreur d'affichage | Page blanche probable : aucune barrière d'erreur (**déduit**) | « Quelque chose a cassé. Recharger » |

## Parcours 11 - Après deux ans d'usage

Ce parcours n'existe pas encore, mais il décide si l'app dure.

| Situation | Ce qui se passera aujourd'hui |
|---|---|
| 800 œuvres, 4 000 tomes | Tout est chargé d'un coup, sans pagination ni défilement optimisé |
| Je déménage, tout est en cartons | Rien ne dit dans quel carton est quoi |
| J'ai prêté 12 tomes à trois personnes | Rien ne le retient |
| Je revends une série | Aucun écran pour marquer « vendu » |
| Mon NAS meurt | Aucune sauvegarde automatique n'est décrite, aucune restauration n'a été testée |
| J'ai oublié mon mot de passe | Il faut passer par la base de données |
| L'assurance me demande un inventaire | Un export CSV, sans valeur d'occasion ni photos |

## Le vocabulaire

> Réglé au lot 379 : le vocabulaire retenu est dans [`LEXIQUE.md`](../LEXIQUE.md). Ce qui suit est le constat d'avant.

Le même état porte plusieurs noms selon l'écran. **Vérifié** dans le code.

| Idée | Mots rencontrés | Proposition |
|---|---|---|
| Vouloir | Envies, Je le veux, Mettre de côté, Ajouter à mes envies, À trouver, Liste de cadeaux | **Envie** pour l'état. **À acheter** pour la liste |
| Suivre | Suivre cette œuvre, Suivre cette édition, choses à suivre | **Suivre les sorties** (œuvre). **Compter cette édition** (édition) |
| Chercher | Chercher ou ajouter, Chercher, Catalogue, Ajouter | **Chercher** partout. « Catalogue » seulement pour le mode visiteur |
| Catégories | Catégories, Types, Types de collection | **Catégorie** partout à l'écran |
| Classer | Tier Lists, Classements, Mon classement | **Classements** |
| Annonce | Analyser une annonce, Évaluer une annonce, Analyse d'achat | **Analyser une annonce** |
| Ce qu'on compte | objets, titres, œuvres, exemplaires, fiches, choses, lignes | **Œuvre** (le titre), **tome** ou **élément** (la partie), **exemplaire** (l'objet) |

Autres défauts de texte vus :

- Du jargon à l'écran : « Une Ownership active référence déjà ce tome » (`pages/scan/ScanPage.tsx`), « Label », « Code », « READ, PLAYED » dans le formulaire des catégories.
- Les messages d'erreur réseau vouvoient, tout le reste tutoie. Ils parlent de « serveur démarré » à quelqu'un sur son téléphone (`common/api/client.ts`).
- Un état vide renvoie à « l'onglet Catalogue », qui n'existe pas.

## Accessibilité et écrans

**Bon niveau général** : groupes de choix annoncés, focus piégé dans les fenêtres, mouvement réduit respecté, contraste vérifié par un script.

À corriger :

- Le volet de la fiche prend tout l'écran sur téléphone mais n'est pas déclaré comme une fenêtre : le focus peut en sortir.
- Quelques boutons sous 44 px : fermeture de l'aide (28 px), actions au dos des tuiles du mur (36 px).
- Pas de lien « aller au contenu ».
- Les tests de parcours ne tournent que sur un navigateur d'ordinateur. Ni largeur de téléphone, ni Safari, alors que le téléphone est l'usage premier.

## Ce qui revient dans tous les parcours

1. **Le geste le plus fréquent n'est pas le plus court.** Scanner demande quatre appuis. Ouvrir une œuvre depuis l'accueil en demande deux.
2. **L'app sait, mais ne le dit pas au bon moment.** « Tu l'as déjà » arrive après l'ajout.
3. **Trop de choses vivent dans un volet ou un mode Éditer.**
4. **Les parcours s'arrêtent un pas trop tôt.** L'analyse conseille mais n'enregistre pas l'achat. Le calendrier montre mais ne prévient pas.
5. **Rien ne se rattrape**, hors quelques toasts.
