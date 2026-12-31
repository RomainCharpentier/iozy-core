# 03 - Fonctions existantes

Chaque fonction, ce qu'elle fait vraiment, et son état. Une fonction n'est pas jugée bonne parce qu'elle est codée : elle l'est si elle répond au besoin.

**Légende des états**

| État | Sens |
|---|---|
| Solide | Répond au besoin, peu de limites |
| Partielle | Marche, mais il manque un morceau attendu |
| Fragile | Marche chez une personne, casse ou trompe dans un cas réel |
| Muette | Le serveur sait le faire, aucun écran ne le propose |
| Mince | Existe, mais trop peu pour servir |

Les chemins sont donnés depuis `iozycore/backend/src/main/java/com/iozycore/` (serveur) ou `iozycore/web/src/` (web).

## 1. Le catalogue (œuvres, tomes, types)

| Fonction | État | Ce qui marche | Limites |
|---|---|---|---|
| Ajouter une œuvre par recherche | Solide | Recherche dans les sources, fiche pré-remplie, doublon signalé | « Pokemon » et « Pokémon » créent deux œuvres : la création compare sans la casse, la recherche replie aussi les accents (`core/application/CatalogEntityResolver.java`, `core/metadata/catalog/CatalogSearchService.java`) |
| Corriger une fiche | Solide | Un champ saisi à la main n'est jamais écrasé par une source | Tout compte peut renommer ou supprimer une œuvre commune (voir F-03) |
| Deux œuvres du même nom | Fragile | — | Un remake et son original fusionnent. Aucun moyen de fusionner ni de séparer deux fiches |
| Supprimer un tome | Fragile | Bloqué si le compte en a un exemplaire | Ne regarde que le compte courant. Les envies des autres comptes sur ce tome partent sans prévenir (`core/application/VariantDeletionService.java`) |
| Types personnalisés | Mince | Créer un type avec ses champs, une couleur, une icône | Aucune recherche, aucun code-barres, aucune sortie. Les champs déclarés ne sont pas vérifiés |
| Tags | Partielle | Tags communs, gérés par l'administrateur | Aucune étiquette personnelle |
| Relations entre œuvres | Mince | Lier deux œuvres par un type libre | Aucun effet ailleurs dans l'app. Doublons possibles |

## 2. Ce qu'on possède

| Fonction | État | Ce qui marche | Limites |
|---|---|---|---|
| Marquer « je l'ai » | Solide | Un geste, depuis la fiche ou la liste d'achats | Trois chemins coexistent avec trois règles différentes pour les doublons (`quick-add`, `works/.../own`, `purchases/acquire`) |
| Plusieurs exemplaires | Partielle | Possible par l'ajout rapide | Impossible par « je l'ai » |
| Corriger un exemplaire | **Absente** | — | État, prix payé, date d'achat et note ne se modifient plus après création. Aucune route (`core/domain/ownership/Ownership.java`) |
| Vendre, perdre, récupérer | **Muette** | Le serveur a les trois routes | Aucun écran ne les appelle depuis le retrait de l'app iOS. Ni date ni prix de revente |
| Prêter | Absente | — | Retiré en août (table supprimée) |
| Ranger (où est l'objet) | Absente | — | Jamais modélisé |
| Console d'un jeu | Solide | Se choisit et se corrige | — |

## 3. Ce qu'on veut

| Fonction | État | Ce qui marche | Limites |
|---|---|---|---|
| Mettre en envie | Fragile | Par tome ou par œuvre. Se ferme toute seule à l'achat | Deux comptes ne pouvaient pas vouloir le même tome : corrigé le 2026-12-03 (F-01) |
| Détail d'une envie | Mince | Une date | Ni priorité, ni prix visé, ni note, ni lien |
| Suivre une œuvre | Solide | Troisième état, à côté de possédé et voulu | Suivre une œuvre déjà possédée en entier n'est pas refusé |
| En pause, abandonnée | Solide | Retire les manquants des compteurs, des achats et du calendrier | Non exporté |
| Liste « À acheter » | Solide | Réunit manquants et envies | — |
| Budget du mois | Fragile | Plafond réglable, dépense du mois | La dépense additionne les prix payés. Or aucun écran ne saisit plus ce prix : le suivi tourne presque à vide (`core/domain/purchase/MonthSpending.java`) |

## 4. Ce qui sort

| Fonction | État | Ce qui marche | Limites |
|---|---|---|---|
| Calendrier des sorties | Solide | Mangas (au jour), jeux vidéo (au jour ou au mois). Jamais de date devinée | Jeux de société et types personnalisés : seulement la date saisie à la main |
| Relecture de nuit | Partielle | Dix séries par nuit, les plus anciennes d'abord, rattrapage si la nuit est manquée | Dépend du quota Google Books. Sujet revenu dans plus de dix lots |
| Flux de calendrier (.ics) | Solide | S'abonne depuis un agenda | C'est le **seul** moyen d'être prévenu |
| Notifications | Absente | — | Reconnu comme non construit |

## 5. Acheter d'occasion (manga)

| Fonction | État | Ce qui marche | Limites |
|---|---|---|---|
| Analyse d'un lot | Solide | Tomes utiles, doublons, prix par tome utile, points de vigilance, marge de négociation. Sans IA, le calcul reste complet | Manga seulement |
| Lecture d'un lien d'annonce | Fragile | Pré-remplit depuis Vinted | Dépend du contenu de la page Vinted. Leboncoin est illisible par principe |
| Lecture des photos | Partielle | Codes-barres en local, texte par règles, image par Gemini sur clic | Les photos partent chez Google. Sans clé, une étagère vue de tranche ne livre presque rien |
| Référence de prix | Mince | Prix relevés dans l'app, regroupés par annonce | Peu de relevés au début. L'estimation de l'IA ne périme jamais (`manga/.../JpaAiPriceEstimateCacheRepositoryAdapter.java`) |
| Historique des analyses | Solide | Retrouver une analyse passée | Non exporté |
| Jeux vidéo, jeux de société | Absente | — | Aucune aide à l'achat hors manga |

## 6. Entrer et sortir ses données

| Fonction | État | Ce qui marche | Limites |
|---|---|---|---|
| Scan de code-barres | Partielle | Caméra, y compris sur iPhone. Saisie à la main en secours | **Livres seulement.** Sur un jeu, le scan ne trouve rien |
| Import d'étagère par photo | Partielle | Propose, fait valider, écrit en une fois | Manga seulement. État « neuf » imposé. Jamais essayé avec la caméra d'un vrai téléphone |
| Import BoardGameGeek | Partielle | Importe les jeux possédés par pseudo | Ni envies, ni notes, ni images |
| Import d'un tableur ou d'une autre app | Absente | — | Écarté tant qu'aucune source stable n'existe |
| Export | Partielle | JSON et CSV, restauration en deux passes | Emporte tout le catalogue commun. Oublie : statut de collection, budget, préférences, réglages de partage |
| Import d'un export | Fragile | Rattache sans écraser | Crée des catégories sans vérifier le rôle, alors que l'API les réserve à l'administrateur (`core/export/ImportService.java`) |

## 7. Vivre sa collection

| Fonction | État | Ce qui marche | Limites |
|---|---|---|---|
| Expériences (lu, joué, terminé) | Mince | Date, note sur 10, commentaire, par œuvre ou par tome | Aucun journal d'ensemble, aucun « en cours », aucune pile à lire. Rangé dans le mode Éditer de la fiche |
| Tier lists | Solide | Classement général par univers, listes nommées | Pas d'ordre à l'intérieur d'un rang. Deux comptes ne pouvaient pas classer la même œuvre : corrigé le 2026-12-03 (F-01) |
| Statistiques | Fragile | Compteurs, valeur, progression | Le nombre d'œuvres et les tags les plus utilisés sont comptés sur **tout le catalogue commun**, pas sur le compte (`core/application/insights/StatsService.java`) |
| Valeur de la collection | Partielle | Au prix neuf | Manga seulement. Pas de valeur d'occasion |
| Bilan de l'année | Muette | Le serveur le calcule | L'écran a été retiré en novembre ; la route renvoie vers Partager. Aucun rappel de saison |
| Résumé « jusqu'ici » | Partielle | Résumé par IA de l'histoire | S'arrête au dernier tome **possédé**, pas au dernier lu |
| Recommandations d'accueil | Fragile | L'IA propose, les sources confirment | Aucun cache : chaque ouverture consomme le quota |
| Découvrir | **Muette** | Trois univers l'alimentent côté serveur | L'écran a été retiré. Aucun appel depuis le web |

## 8. Montrer

| Fonction | État | Ce qui marche | Limites |
|---|---|---|---|
| Lien de partage | Solide | Sections au choix, quatre incontournables, rien de privé ne sort | Le lien n'expire pas. Aucun compteur de visites |
| Lien cadeaux | Partielle | Valable 30 jours | Personne ne peut réserver un cadeau : deux proches peuvent offrir le même |
| Entre comptes de l'installation | Absente | — | Deux proches sur la même installation ne peuvent ni se voir ni se comparer |

## 9. Comptes et installation

| Fonction | État | Ce qui marche | Limites |
|---|---|---|---|
| Créer un compte | Partielle | Premier compte libre, suivants sur code | Un seul code, commun et réutilisable |
| Se connecter | Solide | Session par cookie, frein aux essais | Session perdue à chaque redémarrage |
| Gérer son compte | **Mince** | Changer son mot de passe, le retrouver par un lien de l'administrateur (lot 378) | Pas de changement d'adresse, pas de suppression de son compte |
| Voir le catalogue (visite sans compte) | Solide | Catalogue en lecture seule, rien de personnel | Message trompeur aux Sorties : « aucune sortie annoncée pour cette collection », alors qu'un visiteur n'a pas de collection (**vérifié** à l'écran) |
| Administration | Mince | Liste et suppression des comptes, tags | Pas de second administrateur sans SQL. Pas de page de santé |
| Hors ligne | Partielle | Copie datée de la collection, en lecture | Aucune écriture hors ligne |

## 10. L'assistant

| Fonction | État | Ce qui marche | Limites |
|---|---|---|---|
| Aide sur la fiche (bouton « Aide ») | Mince | Bouton flottant, deux questions écrites d'avance, réponse calculée sur les données déjà chargées (`pages/entity/AideFlottante.tsx`) | Pas de question libre. Le bouton de fermeture fait 28 px |
| Idées de l'accueil | Fragile | L'IA propose des œuvres, les sources les confirment | 30 à 45 secondes la première fois du jour. Aucun cache côté serveur |
| Assistant « Izy » | **N'existe plus sous ce nom** | — | `docs/CONCEPTION.md` le dit « livré » ; deux commits de novembre l'ont introduit avec un modèle de langage. Le code actuel ne contient plus ce nom, et la fiche affirme « jamais un appel à un modèle de langage ». La documentation et le code se contredisent |

## Ce que cette carte montre

1. **Trois fonctions sont cassées à plusieurs comptes** : envies, classement, statistiques.
2. **Quatre fonctions existent côté serveur sans écran** : vendre ou perdre, découvrir, bilan, dernière sortie. D'après la règle du dépôt (« ce qui est livré mais inatteignable »), elles passent avant toute nouveauté : soit on les branche, soit on les retire.
3. **L'exemplaire est le parent pauvre** : on ne peut ni le corriger, ni le ranger, ni le prêter, ni le vendre.
4. **Hors manga, l'app n'aide pas à acheter.**
5. **Rien n'a de mémoire** : ni journal des changements, ni annulation, ni corbeille.
