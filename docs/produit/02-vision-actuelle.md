# 02 - Vision actuelle

Ce que le produit est aujourd'hui : sa raison d'être, ses principes, ses utilisateurs.

## La promesse

L'écran de connexion la dit en une ligne : **« Ta collection, ce qu'il te manque, et ce que vaut une annonce. »**

Trois idées tiennent dans cette phrase :

1. **Savoir** ce qu'on possède.
2. **Compléter** : voir ce qui manque et ce qui sort.
3. **Acheter malin** : juger une annonce d'occasion avant de payer.

C'est une promesse nette, et rare : aucun produit étudié ne réunit ces trois idées pour le marché français (voir [15](15-produits-comparables.md)).

## Ce que le produit est

- **Un catalogue de collection personnel**, pour mangas, jeux vidéo, jeux de société et types créés à la main.
- **Hébergé chez soi** (un NAS, ou un hébergeur), sans abonnement.
- **À plusieurs comptes sur une même installation** depuis le 2026-08-29 : le catalogue des œuvres est commun, tout le reste est privé à chaque compte.
- **Un seul client** : l'app web, installable sur le téléphone. L'app iOS a été retirée le 2026-11-19.

## D'où il vient

| Moment | Ce qui change |
|---|---|
| Décembre 2025 | Amorce : un « second cerveau » générique (œuvre, exemplaire, expérience) |
| Août 2026 | Un mois de travail quotidien : environ 140 lots. Retrait des prêts et du prix payé. Passage à plusieurs comptes |
| Septembre 2026 | Découpage en un cœur et quatre univers. Calendrier des sorties. Import d'étagère par photo |
| Octobre 2026 | Charte graphique, regroupement puis séparation des dépôts |
| Novembre 2026 | Refonte de l'interface : cinq destinations, mur d'accueil, À acheter et budget, retrait de Découvrir et du Bilan. Retrait de l'app iOS |
| Décembre 2026 | Consolidation : sécurité, erreurs dites, charte réintégrée |

**Vérifié** : 987 commits, 47 migrations de base, environ 1 600 tests côté serveur et 780 côté web.

## Les principes qui reviennent partout

Ces règles sont écrites dans le dépôt et tenues dans le code. Elles font l'identité du produit.

| Principe | Ce que ça donne |
|---|---|
| **Ne jamais inventer un chiffre** | « Au moins 44 » quand le total est inconnu. Pas de date approximative au calendrier. « Non calculable » plutôt qu'un nombre deviné |
| **Aucun fournisseur n'est indispensable** | Chaque écran a un secours. L'app dit quand elle s'en sert |
| **L'IA aide, l'app n'en dépend pas** | Le gratuit et le local d'abord. L'appel payant seulement sur un clic |
| **Rien n'est écrit sans un geste** | Un scan ou une analyse ne modifie jamais la collection tout seul |
| **Pas d'enfermement** | Export complet, import, flux de calendrier |
| **Vie privée** | Le partage est filtré côté serveur. Un visiteur ne voit la collection de personne |
| **Consolider plutôt qu'ajouter** | Réparer ce qui est cassé, puis ce qui est inatteignable, puis ce qui est fragile |
| **Sources légitimes seulement** | Pas de site de scans, pas d'API privée contournée |

Ces principes sont une force. La vision cible ([10](10-vision-cible.md)) les garde tous.

## Les utilisateurs

Le document de conception décrit quatre **moments d'usage** d'une même personne, pas quatre personnes :

| Moment | Besoin | État aujourd'hui |
|---|---|---|
| **En boutique, pressé** | Ajouter en quelques secondes | Bien servi pour le manga (scan). Faible pour les jeux : le code-barres n'y trouve rien |
| **Avant d'acheter** | Vérifier en deux secondes si je l'ai déjà | Servi, hors ligne compris, en lecture seule |
| **Le soir, au calme** | Enrichir : noter, classer, ranger | Partiel : notes par œuvre, tier lists. Pas d'état de lecture, pas de rangement |
| **Pour le plaisir** | Feuilleter ses étagères | Servi : mur, salles, jaquettes |

Depuis le passage à plusieurs comptes, deux autres profils existent, sans avoir été pensés jusqu'au bout :

| Profil | Besoin | État aujourd'hui |
|---|---|---|
| **Le proche invité** | Avoir sa propre collection sur l'installation | Possible, mais avec des défauts sérieux (voir F-01) et sans gestion de son compte |
| **Celui qui fait tourner l'installation** | Savoir que tout va bien, sauvegarder, réparer | Peu servi : pas de page de santé, pas de sauvegarde automatique décrite |

**Confirmé le 2026-12-03** : plusieurs personnes utilisent l'installation. Ces deux profils sont donc réels, et leurs manques passent en tête des priorités. Le journal cite par ailleurs une collection modeste pour le premier compte (19 séries de mangas, 35 œuvres, 96 exemplaires).

## Ce que le produit refuse, et pourquoi

Ces refus sont écrits dans `docs/USER_JOURNEYS.md`. Certains méritent d'être rediscutés : voir [08](08-decisions-a-revoir.md).

| Refus | Raison donnée à l'époque |
|---|---|
| Les prêts | Écran lié depuis nulle part, aucune donnée saisie |
| Le prix payé et la note par exemplaire | « Ajouter tient en un clic » |
| Le suivi de prix automatique | Rien n'est collecté sans geste |
| La note personnelle libre | Un tag décrit l'œuvre, il est commun |
| L'app native | Remplacée par l'app web installée |
| Leboncoin en lecture directe | Protection contre les robots, non contournée par principe |

## Les forces réelles

1. **Le manga est traité en profondeur** : tomes, éditions françaises, manquants, prix neuf, sorties, analyse d'un lot d'occasion, import d'une étagère par photo.
2. **L'honnêteté des données** : l'app dit ce qu'elle ne sait pas. C'est rare et précieux.
3. **Une architecture propre** : un cœur, quatre univers, des frontières vérifiées à chaque construction. Ajouter un univers est facile.
4. **Une couverture de tests solide** côté serveur.
5. **L'analyse d'annonce** : une fonction que personne d'autre ne propose.

## Les tensions

1. **Un produit à deux vitesses.** Le manga pèse autant que tout le cœur (environ 19 600 lignes contre 20 700). Les jeux vidéo et de société n'ont qu'une fiche, une possession et une envie. Les types personnalisés n'ont rien de plus qu'un formulaire.
2. **La surface bouge plus que le fond.** L'accueil a pris cinq formes en cinq semaines ; la direction visuelle a changé trois fois en novembre. Pendant ce temps, un exemplaire ne peut toujours pas être corrigé après sa création.
3. **Plusieurs comptes, sans les garanties de plusieurs comptes.** Des règles de la base datent de l'époque à un seul compte (voir F-01), et un compte ne peut pas changer son mot de passe.
4. **L'objet physique est absent.** Le produit connaît l'œuvre et le tome. Il ne sait presque rien de l'exemplaire : où il est, ce qu'il a coûté, s'il est prêté, vendu, dédicacé.
5. **L'app ne parle jamais la première.** Aucune notification. Le seul canal sortant est un flux de calendrier.
6. **La documentation des parcours a pris du retard.** `docs/USER_JOURNEYS.md` annonce « complets » des parcours qui n'ont plus d'écran (vendre ou perdre un exemplaire), et ne décrit ni le mur d'accueil, ni À acheter, ni l'assistant.

## En une phrase

IozyCore est aujourd'hui **un excellent outil pour acheter des mangas, posé sur un catalogue générique encore mince**. La suite consiste à donner au reste la même profondeur, et à solidifier ce qui porte l'ensemble.
