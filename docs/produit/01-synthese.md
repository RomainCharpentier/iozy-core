# 01 - Synthèse

L'essentiel du dossier, en une page.

## Le diagnostic en cinq phrases

1. **La promesse est bonne et rare** : « ta collection, ce qu'il te manque, et ce que vaut une annonce ». Aucun produit étudié ne réunit ces trois idées pour le marché français.
2. **Le manga est traité en profondeur, le reste non.** Hors manga, l'app est un catalogue de cases cochées : rien n'aide à acheter, le scan ne trouve rien.
3. **L'objet physique n'a pas de vie.** Un exemplaire ne se corrige pas, ne se range pas, ne se prête pas, ne se vend pas. Le budget affiché ne peut pas se remplir, faute de prix.
4. **Les fondations ont trois trous** : aucune sauvegarde automatique, un socle en retard de correctifs, et des règles de base restées à l'époque d'un seul compte.
5. **Le dernier trimestre a beaucoup retouché la surface** (cinq accueils, six barres de navigation) et peu le fond.

## Ce qui est solide

| Force | Preuve |
|---|---|
| L'analyse d'un lot d'occasion | Personne d'autre ne le fait |
| L'honnêteté des données | Jamais un chiffre deviné ; l'app dit quand une source se tait |
| L'architecture | Un cœur, quatre univers, frontières vérifiées à chaque construction |
| Les tests | Environ 1 600 côté serveur, sur une vraie base |
| Le manga | Tomes, éditions françaises, manquants, sorties, import par photo |
| Le mode visiteur et le partage | Rien de privé ne sort, par construction |

## Ce qui doit être réparé d'abord

| Sujet | Constat | Niveau | Fiche |
|---|---|---|---|
| Sauvegarde | Aucune sauvegarde automatique décrite ; aucune restauration essayée ; les mises à jour partent seules | Vérifié | F-02 |
| Socle | Spring Boot 3.3.4 ; aucun audit des dépendances du serveur | Vérifié | F-04 |
| Envies et classement à deux comptes | Les règles d'unicité ignorent le compte : deux comptes ne peuvent pas vouloir le même tome ni classer la même œuvre | Vérifié, reproduit par un test. Corrigé le 2026-12-03 | F-01 |
| Catalogue commun | Tout compte peut supprimer une œuvre ; supprimer un tome emporte les envies des autres | Vérifié | F-03 |
| Sorties | Un appui écrit une précommande, sans annulation | Vérifié | A-03 |
| Accueil | La consigne affichée ne correspond à aucun geste ; il faut deux appuis pour ouvrir une œuvre | Vérifié | A-04 |
| Fonctions sans écran | Vendre, perdre, découvrir, bilan : le serveur sait, aucun écran ne propose | Vérifié | A-15 |

## La direction proposée

**De « catalogue » à « compagnon du collectionneur ».**

Aujourd'hui, l'app répond à « qu'est-ce que j'ai ? » et « qu'est-ce qu'il me manque ? ». Demain, elle répond à **« qu'est-ce que je fais maintenant ? »** : quoi acheter, quoi lire, quoi revendre, quoi récupérer.

Cinq piliers, un socle :

| Pilier | Aujourd'hui | Demain |
|---|---|---|
| **Savoir** | Des cases cochées | Des objets : état, prix, lieu, prêt, vente |
| **Compléter** | Manquants et sorties (manga) | Les jeux aussi, et l'app prévient |
| **Acheter malin** | Analyse d'annonce | Mode boutique, plan d'achat, recherche d'occasion, revente |
| **Vivre** | Enfoui dans un mode Éditer | Pile à lire, journal, parties, bilan |
| **Montrer** | Lien public | Cadeaux réservables, proches de l'installation |
| *Socle* | — | Sauvegarde, comptes autonomes, journal et annulation, page de santé |

La vision ne crée pas un autre produit. Elle **termine** celui qui est commencé, en gardant tous ses principes.

## Les dix propositions qui comptent le plus

| Rang | Id | Proposition | Pourquoi |
|---|---|---|---|
| 1 | F-02 | Sauvegarde automatique, restauration essayée | Sans cela, tout le reste peut disparaître |
| 2 | A-01 | La vie d'un exemplaire | Débloque sept autres propositions |
| 3 | A-07 | Le mode « En boutique » | Le parcours fondateur, aujourd'hui le plus long |
| 4 | N-05 | Lire : état, pile, journal | Promesse d'origine jamais tenue ; standard partout ailleurs |
| 5 | A-11 | Annonce : coller suffit, « je l'ai acheté » | Ferme la boucle de la fonction la plus originale |
| 6 | N-03 | Un budget qui dit vrai | Un bloc existe et tourne à vide |
| 7 | N-04 | Être prévenu des sorties | L'app ne parle jamais la première |
| 8 | F-01 | Cloisonner envies et classement | Plusieurs personnes s'en servent : le défaut les touche aujourd'hui |
| 9 | D-03 | Chercher d'occasion en un geste | Un lot de travail, grande valeur, respecte les principes |
| 10 | D-01 | Le plan d'achat | Ce qui ferait d'IozyCore un produit à part |

## Par où commencer

**Une réponse est acquise** (2026-12-03) : plusieurs personnes utilisent l'installation. Le multi-comptes est donc à finir, pas à retirer.

**Il reste trois réponses à donner** ([14](14-questions-ouvertes.md)) : quelle place ont les jeux ? Veux-tu suivre ce que tu lis ? Prêtes-tu, revends-tu ?

**Si tu n'as que cinq lots** :

1. F-02 : la sauvegarde.
2. F-01 : deux comptes peuvent vouloir le même tome et classer la même œuvre.
3. A-03 : les sorties n'écrivent plus par accident.
4. A-04 : l'accueil ouvre l'œuvre au premier appui.
5. A-01 : la vie d'un exemplaire.

**Une règle pour la suite** : deux lots de fond pour un lot de surface.

## Les chiffres du dossier

| | |
|---|---|
| Propositions | 54 |
| Critiques (P0) | 4 |
| Essentielles (P1) | 17 |
| Forte valeur (P2) | 18 |
| Différenciantes (P3) | 8 |
| Exploratoires (P4) | 7 |
| Questions à trancher | 15 (une tranchée le 2026-12-03) |

## Les limites de cet audit

- Les écrans d'un compte connecté ont été lus dans le code, pas vus en direct. Seul le mode visiteur a été ouvert.
- Aucun test n'a été lancé.
- Rien n'a été essayé sur un vrai téléphone.
- L'usage réel n'est mesuré nulle part : tout ce qui touche à la fréquence d'un besoin est une hypothèse. La proposition F-09 y répond.

Le détail est dans le [README](README.md).
