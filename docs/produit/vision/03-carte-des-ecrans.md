# Carte des écrans

Tous les écrans de la cible, ce qu'ils remplacent, et pour chacun : à quoi il sert, ce qu'on y voit, ce qu'on y fait, ses états. Les maquettes sont dans [`../maquettes/`](../maquettes/LISEZMOI.md) ; chaque écran ci-dessous nomme son fichier.

Les règles de conception citées ici (« le prochain, pas le reste », « choisir, puis agir »…) sont posées dans [01 - Expérience cible](01-experience-cible.md). Les mots, les états et la table complète des adresses sont dans [02 - Architecture de l'information](02-architecture-information.md).

## La navigation, avant et après

```mermaid
flowchart LR
  subgraph Barre["Barre du haut (bureau) · onglets du pouce (mobile)"]
    A[Accueil] --- C[Collection] --- S[Sorties] --- B[À acheter] --- P[Partager]
  end
  K{{"Palette · Ctrl K · bouton central"}}
  V([Profil])
  A --> F[Fiche]
  C --> F
  S --> F
  B --> F
  K --> F
  K --> BO[En boutique]
  K --> PP[Premiers pas : catalogue, photo, fichier]
  A -->|mur vide| PP
  W([Administration, pour qui administre])
  K --> AN[Analyser une annonce]
  B --> AN
  B --> BO
  P --> PU[Page publique]
```

- **Cinq destinations, inchangées** : c'est le cap (suivre, voir les sorties, acheter, partager). Aucune destination nouvelle.
- **La palette** remplace la page « Catalogue » comme porte d'entrée de la recherche et de l'ajout. Elle s'ouvre partout, sans quitter l'écran.
- **Profil** reste derrière l'avatar. Le thème, l'administration (pour qui administre) et la sortie **gardent leur place** à côté de lui : ce sont des décisions écrites et argumentées dans le code (`GlobalShortcuts.tsx`, `BoutonSortie.tsx`). Un seul ajout : la sortie demande un deuxième geste.
- **Mobile** : cinq places dont une centrale, qui ouvre la palette ; le scan est à deux appuis. « Partager », rare, passe par le profil et par la palette : c'est dessiné (une section « Partager » en tête du Profil, un geste dans la palette). Décision à confirmer, voir R6 et R7 dans [14](../14-questions-ouvertes.md).

## Ce qui change d'adresse

| Aujourd'hui | Cible | Geste |
|---|---|---|
| `/` Accueil : bandeau « 18 choses à suivre », mur à moitié vide, légende | **Accueil** : le mur plein, un chiffre vrai | repensé |
| `/add` page « Catalogue » (un 2ᵉ champ de recherche, 3 boutons d'import, une grille) | **Palette** (recherche, réponses, gestes) + vue « Catalogue » de Collection | supprimé, réparti |
| `/collection`, `/collection/:type` | **Collection** : étagères, classement, liste | gardé, simplifié |
| `/tier-lists`, `/tier-lists/general/:type`, `/tier-lists/:id` | Vue **Classement** de Collection | fusionné |
| `/stats` | Le **chiffre déplié** de Collection, et les chiffres de chaque écran | fusionné |
| `/entity/:id` | **Fiche**, qui change de forme selon la nature de l'objet | repensé |
| `/releases` | **Sorties** : la frise montre aussi « sorti, pas encore chez toi » | repensé |
| `/to-buy` | **À acheter** : « les prochains », par raison, avec l'enveloppe | repensé |
| `/to-buy/analyse` (tiroir), `/purchase-analysis`, `/purchase-analysis/history(/:id)` | **Analyser une annonce** : une page outil, une adresse, l'historique en bas | fusionné |
| `/scan` | **En boutique** : le scan qui répond « tu l'as » | repensé |
| `/import-photo`, `/import-bgg`, `/profile/import` | **Premiers pas** (`/import`) : cocher dans le catalogue de l'installation, photo d'étagère, fichier | fusionné, étendu |
| `/share`, lien depuis Profil | **Partager** (une seule entrée) | gardé |
| `/public/share/:token` | **Page publique**, avec réservation de cadeau | étendu |
| `/profile` | **Profil** : compte, apparence, appareil, enveloppe, données | étendu (mot de passe, corbeille, suppression) |
| `/administration`, `/administration/comptes`, `/administration/tags`, `/types`, `/editions` | **Administration** : Santé, Comptes, Catalogue. Le formulaire d'une catégorie garde son adresse | fusionné, étendu (santé, invitations) |
| `/apercu` | retiré de la navigation (outil de développement) | supprimé |

## Les formes communes

| Forme | Rôle | Où |
|---|---|---|
| **Destination** | Une colonne (400 px) qui porte le chiffre de l'écran, puis les objets. | Accueil, Collection, Sorties, À acheter, Partager |
| **Outil** | Une colonne étroite (760 px), une tâche de haut en bas. | Analyse, Premiers pas, Profil, Administration |
| **Volet** | Ce qu'on a choisi, et ce qu'on peut en faire. Sur grand écran il **prend la place de la colonne** (rien ne recouvre les objets) ; sur mobile c'est une feuille qui monte. | toutes les destinations |
| **Barre d'actions** | Apparaît dès qu'on a choisi plusieurs choses ; toujours au même endroit, en bas. | Collection, Fiche, À acheter, Premiers pas |
| **Palette** | Un champ : chercher, obtenir une réponse, lancer un geste. | partout |
| **Message et retour** | Chaque écriture se dit en bas, avec « Annuler ». | partout |
| **Bandeau de secours** | Dit que l'app tourne sur un secours (hors ligne, source en panne). | partout |

---

## Les écrans

### Accueil — `haute-fidelite/accueil.html`

- **But** : voir d'un coup d'œil sa collection et ce qui bouge cette semaine.
- **Répond à** : « quoi de neuf ? », « qu'est-ce que j'ai déjà ? ».
- **On y voit** : l'aplat avec *un* chiffre d'actualité (les sorties qui attendent ; à défaut, le nombre d'objets), trois lignes (prochaine sortie, reste de l'enveloppe, total), et le mur : tout ce qui est chez soi, dans l'ordre du jour, toujours plein. Quelques tuiles plus grandes portent deux mots : sorti et pas encore chez soi (contour), annoncé (gris), une idée.
- **On y fait** : choisir une tuile ouvre le volet ; le volet propose le prochain geste (« J'ai le tome 14 », « Le mettre de côté », « Ouvrir la fiche »).
- **États** : `normal`, `volet`, `calme` (rien de neuf), `peu` (peu d'objets : moins de colonnes, des tuiles plus grandes, toujours aucun trou ; c'est le mur de Nico après ses premiers pas), `vide` (premier usage : trois portes et le catalogue de l'installation), `chargement`, `hors-ligne`, `erreur` (serveur injoignable, aucune copie), mobile, tablette, très grand écran.
- **Supprimé** : la légende, le chiffre « tomes à acheter pour finir », les tuiles sans jaquette.

### Palette — s'ouvre sur chaque écran (`?palette=…`)

- **But** : trouver, savoir, ajouter, sans changer d'écran.
- **Répond à** : « est-ce que je l'ai ? », « ajoute-le », « où est… ? ».
- **On y voit** : sans rien taper, les gestes (scanner, photo d'étagère, analyser une annonce, parcourir le catalogue) et les objets repris récemment. En tapant : *Chez toi*, *Dans le catalogue de l'installation*, *Ailleurs*. À droite, l'aperçu de la ligne choisie.
- **On y fait** : « frieren 14 » devient une question et un geste (« Ajouter le tome 14 », ou « Oui, tu l'as »). « budget » donne une réponse calculée. Entrée ouvre, Ctrl + Entrée ajoute.
- **États** : `vide`, `hades` (résultats), `frieren 14` (geste), `budget` (réponse), `zelda wind` (rien trouvé), `panne` (une source ne répond pas).
- **Limite voulue** : ni personnage, ni conversation. Ce sont des réponses calculées sur la collection.

### Collection — `haute-fidelite/collection.html`

- **But** : parcourir, retrouver, ranger et classer ce qu'on possède.
- **On y voit** : la colonne (aplat : nombre d'objets ; lignes : une par catégorie) et les étagères, une salle par catégorie. Une série = sa jaquette de face puis ses dos (possédé : tranche de jaquette ; prochain : contour en tirets ; manquant : filet ; mis de côté : contour plein). Un objet unique = sa jaquette.
- **On y fait** : filtrer en tapant ; changer de vue (Étagères, Classement, Liste) ; choisir une jaquette (volet) ; choisir plusieurs dos par plage puis agir depuis la barre.
- **États** : `normal`, `volet` (une jaquette choisie), `chiffres` (l'aplat déplié : répartition, valeur estimée avec sa couverture, ajouts par mois), `selection` (plage de tomes + barre d'actions), `classement` (paliers S à E, « à classer » ; on choisit une jaquette puis un rang), `liste` (table dense), `grand` (1 200 objets : salles repliées, index, dos compacts), `filtre-vide`, `catalogue` (tout ce que l'installation connaît), mobile.
- **Fusionne** : Tier Lists (vue Classement), Statistiques (chiffre déplié).

### Fiche — `haute-fidelite/fiche.html?id=…`

- **But** : tout savoir d'un objet et agir dessus.
- **Règle** : la forme dépend de la **nature** de l'objet, jamais de son univers. *Série* : « 13 tomes chez toi », le fil de la série en dos numérotés. *Objet unique* : pas de « 1/1 complet » ; son rang ou rien. *Objet à extensions* : le jeu et ses extensions. Les œuvres liées (suite, hors-série, adaptation) sont montrées « Autour », jamais comptées comme manquantes.
- **On y voit** : la jaquette, le titre, l'aplat (chiffre + phrase), le fil de la série (les 3 prochains visibles, le reste replié), « Où j'en suis » (Je continue, En pause, Telle quelle), les prochaines sorties, le résumé « Où j'en étais » (écrit par une IA, dit comme tel), l'édition, « Autour », notes et tags repliés.
- **On y fait** : choisir un ou plusieurs dos puis « Je les ai », « Mettre de côté », « Chercher d'occasion » ; changer d'intention ; corriger la fiche ; retirer de sa collection (avec retour).
- **États** : `serie` (Frieren), `longue` (One Piece : 1 tome, gardée telle quelle, aucun mur de cases vides), `unique` (Hades), `extensions` (Terraforming Mars), `envie` (Zelda TOTK), `total-inconnu` (Kingdom), `selection`, `corriger`, `retirer` (confirmation), `introuvable`, mobile.

### Sorties — `haute-fidelite/sorties.html`

- **But** : savoir ce qui sort, et ce qui est sorti sans être encore chez soi.
- **On y voit** : l'aplat (le compte à rebours de la prochaine sortie), les lignes (sorties pas encore chez soi, annoncées, dates à préciser), la frise : un axe du temps, des jaquettes posées dessus à leur date. Arrivé chez soi : au naturel. Sorti, pas chez soi : contour en tirets. À venir : gris, la date dessous. Date à préciser : au mois, en retrait. Sous la frise, la même chose en liste par mois.
- **On y fait** : choisir une sortie (volet) : « Je l'ai », « Je l'ai précommandé », « Le mettre de côté ». L'abonnement d'agenda, qui existe déjà, reste en bas de l'écran.
- **Ce qui existe déjà** : la frise, le trait d'aujourd'hui, ce qui est entré à gauche, ce qui sort à droite. La cible y ajoute ce qui est **sorti sans être entré**.
- **États** : `normal`, `choix` (une sortie à venir), `sorti` (une sortie pas encore chez soi), `plus-loin` (la frise plus loin : une date à préciser), `vide`, `source-en-panne` (dates de la dernière lecture, dit en clair), `chargement`, mobile (frise verticale).

### À acheter — `haute-fidelite/a-acheter.html`

- **But** : décider quoi acheter maintenant, avec ce qu'il reste à dépenser.
- **Règle** : *le prochain, pas le reste*. Une série qu'on continue montre son prochain tome, pas ses 16 manquants. Les séries en pause ou gardées telles quelles ne comptent pas.
- **On y voit** : l'aplat (ce qu'il reste de l'enveloppe du mois, sa jauge), puis des groupes par raison : *Sortis, pas encore chez toi* ; *La suite de tes séries* ; *Tes envies* ; *Bientôt* ; replié, *En pause* et *Telles quelles*. Chaque ligne : jaquette, quoi, pourquoi, prix.
- **On y fait** : choisir des lignes ; la barre dit le total et propose « Je les ai », « Chercher d'occasion », « Retirer ». Deux outils : « Analyser une annonce », « En boutique ».
- **États** : `normal`, `selection`, `depasse` (la sélection dépasse l'enveloppe : dit, jamais bloqué), `achete` (message avec retour), `vide` (tout est à jour : quelques idées), `sans-enveloppe`, `reglage` (fixer l'enveloppe), mobile.

### Analyser une annonce — `haute-fidelite/analyse.html`

- **But** : savoir si un lot d'occasion vaut le coup *pour soi*.
- **On y voit** : trois réponses séparées, jamais une note : ce qui t'intéresse (tomes utiles, prix par tome utile), le prix (par rapport au neuf et à l'occasion constatée), ce qu'il faut vérifier. La part lue par une IA est dite.
- **On y fait** : coller un texte, lire le verdict, « Je l'ai acheté » (tomes ajoutés, somme comptée, retour possible), garder pour plus tard.
- **États** : `coller`, `lecture` (traitement, on peut quitter), `verdict`, `achete`, `erreur` (l'IA ne répond pas : cocher soi-même), `reprise` (une analyse laissée en route), mobile.

### En boutique — `haute-fidelite/boutique.html` (pensé pour le téléphone)

- **But** : devant un rayon, savoir en une seconde si on a déjà l'objet.
- **On y voit** : le viseur, puis une réponse en grand : « Tu l'as. », « Il te manque. », « Pas chez toi. ».
- **On y fait** : « Je le prends » (va dans le panier de la séance), « Pas cette fois » ; à la fin, tout ajouter d'un geste.
- **États** : `pret`, `tu-las`, `il-te-manque`, `inconnu`, `panier`, `hors-ligne` (répond avec la copie de poche, ajouts en attente), `fin`.

### Partager — `haute-fidelite/partager.html` et `page-publique.html`

- **But** : montrer sa collection, se faire offrir ce qu'on veut.
- **On y voit** : l'aplat dit l'état du lien en un mot (« Ouvert. », « Fermé. ») ; à droite, ce que voient les visiteurs, et ce qu'on montre (collection, envies, classements, incontournables, liste de cadeaux).
- **On y fait** : copier le lien, le fermer, choisir ses incontournables, ouvrir la réservation de cadeaux.
- **Page publique** : le visiteur parcourt, cherche un titre, et réserve un cadeau avec un prénom, sans compte. Il voit les prénoms de ceux qui ont réservé ; la personne qui partage ne voit ni qui, ni quoi : seulement combien. La surprise repose sur la bonne foi (voir R11 dans [14](../14-questions-ouvertes.md)).
- **États** : `ouvert`, `ferme`, `incontournables`, `cadeaux`, mobile. Page publique : `collection`, `cherche` (un visiteur cherche un titre), `envies`, `prenom` (réserver : un prénom, pas de compte), `reserve` (c'est noté), `classements` (s'ils sont montrés), `ferme` (lien coupé), mobile.

### Profil — `haute-fidelite/profil.html`

- **But** : régler son compte et cet appareil. Tout est en clair, sans sous-menu.
- **On y voit** : Mon compte, Apparence, Cet appareil (installer, copie de poche), Mon enveloppe, Mes données (exporter, importer, la corbeille, supprimer mon compte). Ni sortie ni administration : elles ont leur bouton dans la barre. Sur téléphone, une section « Partager » en tête : c'est là que passe la cinquième destination.
- **Règle** : aucun autre compte n'y est nommé, sauf la personne qui tient l'installation (« Tenue par Camille »), que voit un compte invité.
- **États** : `normal`, `mot-de-passe` (la règle pas encore tenue), `mot-de-passe-fait`, `export` (traitement), `export-pret`, `corbeille` (ce qui a été retiré revient d'un geste), `supprimer` (confirmation en deux temps), `invite` (compte sans droits d'administration), mobile.

### Administration — `haute-fidelite/administration.html`

- **But** : savoir si l'installation va bien, gérer les comptes, soigner le catalogue commun.
- **On y voit** : trois vues. *Santé* : sauvegarde (dernière, nombre gardé, dernier essai de restauration), sources de métadonnées, IA, base, version, tâches de nuit. *Comptes* : qui, depuis quand, invitations. *Catalogue* : catégories, doublons à fusionner, éditions, tags.
- **Règle** : c'est le seul écran qui nomme les comptes, pour la personne qui tient l'installation. Une fusion de fiches montre des nombres, jamais le contenu d'un autre compte.
- **États** : `sante`, `attention` (sauvegarde ancienne), `erreur` (sauvegarde en échec, source en panne), `restauration` (essai en cours), `comptes`, `invitation` (un lien à usage unique, à copier), `retirer-compte`, `catalogue`, `fusion` (avant / après).

### Premiers pas — `haute-fidelite/premiers-pas.html`

- **But** : arriver avec sa collection, sans rien taper. Le même outil sert plus tard à ajouter une étagère entière.
- **On y voit** : trois portes (une photo d'étagère, scanner les codes-barres, importer un fichier), puis le catalogue de l'installation, par catégorie, à cocher. On y voit des œuvres, jamais qui les a.
- **On y fait** : cocher des jaquettes puis « Je les ai » ; pour une série, dire lesquels (toucher un tome, glisser de l'un à l'autre, « Tous jusqu'au 13 ») ; valider ce qu'une photo a lu (reconnus, à vérifier, inconnus) ; vérifier les colonnes d'un fichier avant de lancer la recherche, qui continue sans soi.
- **Règles** : rien n'est ajouté avant « Je les ai ». **Rien n'est ajouté deux fois** : ce qui est déjà chez soi est reconnu, montré à part, et n'est pas reproposé dans le catalogue. Chaque ajout se dit, avec son retour.
- **États** : `portes`, `coche` (douze jaquettes cochées), `serie` (lesquels ?), `photo` (une photo lue), `fichier` (les colonnes devinées), `fait` (le bilan : ajoutés, laissés de côté), `catalogue-vide` (une installation neuve : les trois portes seules), `interrompu` (un import à reprendre), mobile. Avec `deja=` dans l'adresse, le même outil pour un compte qui a déjà des objets : pas de mot de bienvenue, et « déjà chez toi » mis à part.
- **Non dessiné** : le dépôt de la photo et sa lecture en cours ; l'import depuis une autre app (seul le tableur l'est) ; la lecture de photo indisponible.

---

## Les propositions non retenues, gardées pour comparaison

| Fichier | Idée | Pourquoi pas |
|---|---|---|
| `concepts/accueil-a-la-une.html` | Une grande jaquette et des rails | Ressemble à un service de vidéo ; le mur est plus à lui |
| `concepts/accueil-le-fil.html` | Un seul axe du temps qui mêle sorties et achats (concept C) | Fort, mais cache la collection derrière l'actualité |
| `concepts/a-acheter-table.html` | Une table dense, triable | Utile aux gros acheteurs ; trop d'outil pour l'usage courant |
| `concepts/a-acheter-chasse.html` | Les lots d'occasion d'abord | Dépend de sources qu'on n'a pas |
| `concepts/sorties-agenda.html` | Un calendrier mensuel | Des cases vides pour 5 sorties par mois |

Les fils de fer des trois structures comparées sont dans `fil-de-fer/`. Le choix est argumenté dans [04 - Concepts](04-concepts.md).
