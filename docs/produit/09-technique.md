# 09 - Technique

Les fondations : ce qu'elles permettent, ce qu'elles risquent, et ce qu'il faut changer pour que le produit aille où [10](10-vision-cible.md) le décrit.

Chaque recommandation est reliée à un besoin du produit ou à un risque précis. Rien n'est proposé « pour faire propre ».

Les chemins partent de `iozycore/backend/` ou `iozycore/web/`.

## En bref

| Sujet | Note | Pourquoi |
|---|---|---|
| Architecture | Très bonne | Un cœur, quatre univers, frontières vérifiées à chaque construction |
| Tests côté serveur | Très bons | Environ 1 600 tests, vraie base, pas de faux objets, tests d'isolation |
| Tests côté web | Bons | Environ 730 tests, 27 parcours. Un seul navigateur, pas de largeur téléphone |
| Sécurité de base | Bonne | Session, protection des écritures, frein aux essais, cloisonnement |
| Sécurité à plusieurs comptes | Incomplète | F-01, F-03, F-07 |
| Protection des données | Faible | Pas de sauvegarde automatique, restauration jamais essayée |
| Suivi de l'installation | Absent | Pas de sonde, pas de mesure |
| Montée en volume | Inconnue | Rien n'est paginé ; rien n'est mesuré |
| Mises à jour du socle | En retard | Spring Boot 3.3.4 |
| Documentation | En retard sur le code | Parcours, conception, charte, README web |

## Ce que l'architecture rend facile

**Vérifié** dans le code.

- **Ajouter un univers** : un module, quelques points d'extension (`MetadataProvider`, `WorkElementsSource`, `ReleaseSource`, `DiscoverySource`…). `ModulesTest` refuse toute dépendance interdite.
- **Changer de fournisseur** : chacun se désactive seul quand sa clé manque.
- **Ajouter une source d'annonce ou un moteur de photos** : une interface chacun.
- **Tester** : doubles écrits à la main, base réelle, contrats HTTP.
- **Créer un type sans code**, depuis l'écran.

## Ce qu'elle rend difficile

| Besoin du produit | Ce qui manque | Proposition liée |
|---|---|---|
| Prévenir d'une sortie | Aucune tâche de fond liée à un compte : la passe de nuit tourne hors de tout compte. Aucun abonnement d'appareil stocké | N-04 |
| Écrire sans réseau | Pas de clé d'unicité par ajout, pas de version sur les lignes : un envoi rejoué crée un doublon | A-07 |
| Importer 500 lignes | Tout est synchrone : la requête attend la fin | N-07 |
| Annuler, garder une trace | Trois événements de domaine sur cinq ne sont jamais publiés ; aucune table d'historique | N-10 |
| Grandes collections | Aucune pagination ; recherche filtrée en mémoire | F-06 |
| Analyse d'annonce hors manga | Les règles de lecture et de rapprochement vivent dans le module manga | D-04 |
| Plusieurs instances | Sessions, caches et freins en mémoire | Non recommandé : une seule instance suffit |

## Les risques, classés

| Rang | Risque | Preuve | Conséquence | Proposition |
|---|---|---|---|---|
| 1 | **Perte de données** | Aucune sauvegarde automatique décrite, aucune restauration écrite. Migrations au démarrage | Une mise à jour ratée ou un disque mort emporte tout | F-02 |
| 2 | **Mise à jour sans filet** | Le NAS tire la dernière image toutes les cinq minutes, sans contrôle de santé. Image de l'outil non épinglée, accès au socket Docker | Une version cassée se déploie seule | F-02 |
| 3 | **Unicités non cloisonnées** | `V12__tier_lists.sql`, `V21__wishlist_entry_variant.sql` | Un second compte ne peut pas vouloir ou classer la même chose | F-01 |
| 4 | **Socle en retard** | `pom.xml` : Spring Boot 3.3.4. Aucun audit des dépendances du serveur | Correctifs de sécurité manquants sur une app exposée | F-04 |
| 5 | **Quotas partagés** | Aucune limite de débit hors connexion | Un compte coupe l'IA et la recherche pour tous | F-07 |
| 6 | **Catalogue commun sans garde** | `SecurityConfig.java`, `VariantDeletionService.java` | Un compte abîme ce que voient les autres | F-03 |
| 7 | **Rien n'est surveillé** | Ni sonde, ni mesure, ni vérification de santé des conteneurs | Une panne se découvre à l'écran | F-05 |
| 8 | **Cloisonnement par convention** | Les lectures directes par identifiant, les suppressions et le SQL écrit à la main échappent au filtre automatique. La liste des routes du visiteur se tient à la main | Une route oubliée ouvre une fuite | Voir plus bas |
| 9 | **Contrats fragiles** | Contenu de page Vinted, noms de modèles d'IA en dur, quota Google Books | Une fonction tombe sans prévenir | A-16, F-05 |
| 10 | **Montée en volume** | Zéro pagination, 77 lectures complètes de table | Lenteurs avec le temps | F-06 |

## Recommandations

### Sécurité

| Recommandation | Bénéfice | Effort |
|---|---|---|
| Ajouter le compte aux clés d'unicité (F-01) | Le multi-comptes devient vrai | S à M |
| Un test qui parcourt toutes les routes de lecture en visiteur et refuse toute route non déclarée | Une route nouvelle ne s'ouvre plus par oubli | S |
| Un test qui échoue si une table privée n'a pas la colonne du compte dans ses clés uniques | F-01 ne peut plus revenir | S |
| Validation des entrées sur les routes d'écriture | Moins de messages d'erreur faits à la main (70 aujourd'hui), entrées bornées | M |
| Un seul format d'erreur, aucun message interne vers l'écran (`include-message: always` aujourd'hui) | Rien de technique ne fuit | S |
| Borner la taille en pixels des images reçues | Pas de saturation mémoire par une image piégée | S |
| En-têtes de sécurité posés par l'app elle-même, pas seulement par le proxy | Protection même sur une installation mal configurée | S |
| Vérifier le rôle à l'import, comme à l'API (A-13) | Un compte ne crée pas de catégorie par un détour | S |

### Données

| Recommandation | Bénéfice | Effort |
|---|---|---|
| Sauvegarde de nuit, sauvegarde avant migration, restauration essayée (F-02) | La promesse « tes données chez toi » devient sûre | M |
| Une table d'historique alimentée par les événements de domaine | Socle du journal, de l'annulation, de la corbeille (N-10) | M |
| Une clé d'unicité par ajout, envoyée par le client | Un ajout rejoué n'écrit qu'une fois : condition de l'écriture hors ligne (A-07) | M |
| Sortir les identifiants externes du JSON vers des colonnes | Unicité garantie, rapprochement plus sûr (A-18) | M |
| Une règle d'unicité en base sur (catégorie, titre normalisé) | Plus de doublon par deux ajouts simultanés | S |
| Faire expirer l'estimation de prix par IA | Un prix de 2026 n'est pas servi en 2028 | S |

### Traitements longs et notifications

Une seule brique nouvelle : **une table de tâches** dans la base (type, compte, état, avancement, résultat), lue par une passe planifiée.

| Sert à | Proposition |
|---|---|
| Préparer et envoyer les notifications | N-04 |
| Importer un tableur sans bloquer l'écran | N-07 |
| Analyser huit photos sans attendre 45 secondes devant un écran figé | A-11 |
| Rejouer une tâche après une panne de fournisseur | F-07 |

Aucun serveur de files à installer. Cela respecte le choix d'une pile minimale pour un NAS.

### Performance

Mesurer avant de corriger (F-06). Les pistes, dans l'ordre probable :

1. Paginer les listes d'œuvres côté serveur.
2. Passer la recherche en base (recherche approchée de PostgreSQL), avec la même règle de normalisation que la création.
3. Défilement optimisé des longues grilles côté web.
4. Vider le cache du service worker à chaque version (le nom du cache est fixe aujourd'hui, les anciens fichiers ne partent jamais - **déduit**).

### Suivi de l'installation

| Recommandation | Bénéfice | Effort |
|---|---|---|
| Une vérification de santé par conteneur | Le NAS sait redémarrer ce qui est tombé | S |
| La page « Santé » (F-05) | Tout se lit sans ligne de commande | M |
| Un identifiant par requête dans les journaux | Retrouver l'origine d'une erreur | S |
| Compter les appels à chaque fournisseur et leurs échecs | Voir un quota s'épuiser avant la panne | S |

### Qualité et outillage

| Recommandation | Bénéfice | Effort |
|---|---|---|
| Parcours de test dans le contrôle automatique, en largeur téléphone aussi (F-04) | Une refonte d'écran ne casse plus la branche principale (arrivé quatre fois) | M |
| Parcours manquants : scan, hors ligne, comptes | Les parcours fondateurs sont couverts | M |
| Une barrière d'erreur côté web (A-17) | Plus de page blanche | S |
| Une couche commune pour les appels aux fournisseurs | 28 clients HTTP écrits à la main : délais et reprises au même endroit | M |
| Découper les très longs fichiers au moment où on les touche | `EntityDetailPage.tsx` (1 679 lignes), `TomeSearchService` (959) | Au fil de l'eau |
| Retirer le code gardé en vie par ses seuls tests (A-15) | Moins à lire | S |

### Dépôt et déploiement

- Un réglage nouveau touche cinq fichiers (trois fichiers de pile, la configuration, l'exemple). Un seul fichier d'environnement partagé réduirait le risque d'oubli. Sept réglages documentés n'arrivaient pas à l'API avant novembre.
- Le dossier `infra/` n'est pas suivi par git ; son README parle d'un dépôt « privé », alors que `CLAUDE.md` le dit public. À décider avant de le commiter.
- Un fichier de pile suivi nomme un compte d'hébergement d'images. À passer en variable, pour respecter la règle « rien d'une installation précise dans un fichier suivi ».

## Ce qu'il ne faut pas faire

- **Pas de découpage en services.** Le modulith suffit et le restera longtemps.
- **Pas de serveur de files, pas de cache externe.** La base fait l'affaire.
- **Pas de réécriture du modèle générique.** Il tient ; trois retouches suffisent (voir [08](08-decisions-a-revoir.md), point 7).
- **Pas de pagination partout par principe.** Mesurer d'abord.
- **Pas de bibliothèque de traduction.** L'app est en français pour des francophones.

## Non vérifié

- Aucun test ni aucune construction n'ont été lancés.
- Le calendrier de maintenance de Spring Boot n'a pas été relu en ligne.
- Le comportement réel sur le NAS (proxy, certificats) n'a pas été observé.
- Les défauts F-01 ont été reproduits par un test le 2026-12-03 (voir le suivi de la fiche F-01).
