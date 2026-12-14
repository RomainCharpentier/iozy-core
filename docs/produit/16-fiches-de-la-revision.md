# 16 - Fiches de la révision du 2026-12-04

Les quatorze propositions ajoutées par la révision, chacune avec sa fiche complète. Les fiches de la v1 restent dans [06](06-ameliorations.md) et [07](07-nouvelles-fonctions.md) ; ce qui a changé entre les deux est dans le [journal des évolutions](revision/02-journal-des-evolutions.md). Le statut de chaque proposition vit dans [11 - Priorités](11-priorites.md).

**Comment lire.** « Vu » : constaté à l'écran sur la copie des données. « Lu » : constaté dans le code. « Hypothèse » : à confirmer. Les maquettes s'ouvrent depuis la galerie [`maquettes/index.html`](maquettes/index.html) ; le nom entre parenthèses est l'état à choisir. Les parcours cités sont dans [`parcours/`](parcours/scenarios.md).

**Effort** : S = un lot court, M = deux à quatre lots, L = cinq lots ou plus.

| Id | Proposition | Priorité | Effort | Phase |
|---|---|---|---|---|
| [F-10](#f-10---un-main-qui-se-construit) | Un `main` qui se construit | P0 | S | 0 |
| [A-19](#a-19---le-prochain-pas-le-reste) | Le prochain, pas le reste | P1 | M | 1 |
| [A-21](#a-21----sorti-pas-encore-chez-toi-) | « Sorti, pas encore chez toi » | P1 | M | 1 |
| [A-24](#a-24---le-mur-plein) | Le mur plein | P1 | M | 1 |
| [N-14](#n-14---lenveloppe-du-mois) | L'enveloppe du mois | P1 | M | 1 |
| [A-28](#a-28---des-chiffres-qui-disent-ce-quils-couvrent) | Des chiffres qui disent ce qu'ils couvrent | P1 | S | 0 |
| [A-22](#a-22---choisir-puis-agir) | Choisir, puis agir | P1 | M | 2 |
| [A-20](#a-20---la-fiche-selon-la-nature-de-lobjet) | La fiche selon la nature de l'objet | P1 | L | 2 |
| [A-23](#a-23---cinq-places-au-pouce) | Cinq places au pouce | P2 | S | 3 |
| [N-13](#n-13---la-palette) | La palette | P1 | M-L | 3 |
| [A-26](#a-26---collection--trois-vues) | Collection : trois vues | P2 | L | 3 |
| [A-25](#a-25---une-seule-page-pour-lanalyse) | Une seule page pour l'analyse | P2 | M | 3 |
| [N-15](#n-15---premiers-pas-depuis-le-catalogue-commun) | Premiers pas depuis le catalogue commun | P2 | S-M | 5 |
| [A-27](#a-27---administration-en-trois-vues) | Administration en trois vues | P2 | M | 5 |

---

## F-10 - Un `main` qui se construit

- **Besoin** : que la branche principale se construise, et qu'une vérification rouge arrête quelque chose.
- **Problème actuel (lu et reproduit)** : le commit `cd5a8d22` a supprimé `iozycore/web/src/common/components/layout/AppSwitcher.tsx`. Trois fichiers l'importent encore : `BarreDuHaut.tsx`, `EnTeteMobile.tsx`, `pages/auth/AuthPage.tsx`. La construction du web échoue. Pour voir l'app, la pile d'aperçu a dû être construite avec ce fichier restauré.
- **Ce qui existe** : les contrôles de la CI tournent à chaque poussée. Rien n'empêche de pousser sur `main` quand ils sont rouges.
- **Solution** : restaurer le fichier depuis `cd5a8d22^` (ou retirer les trois imports si le sélecteur d'apps devait vraiment partir). Puis une garde locale : la fin de lot refuse de conclure si la construction échoue.
- **Fonctionnement** : la commande de construction du web s'ajoute aux contrôles de `/fin-de-lot`, à côté de `npm test`, `npm run typecheck` et `npm run lint`.
- **Maquettes** : aucune. Les maquettes gardent le sélecteur d'apps (« Iozy Core ⌄ ») dans la barre.
- **Avant / après** : avant, `main` ne se construit pas et personne ne le sait. Après, une construction rouge bloque la fin du lot.
- **Parcours** : aucun pour l'utilisateur ; tous pour celui qui développe.
- **Règles** : un lot ne se termine pas sur une construction rouge.
- **Cas limites** : un fichier supprimé encore importé par un test seulement ; une erreur que seul `vite build` voit (le contrôle de types ne suffit pas, voir `iozycore/web/CLAUDE.md`).
- **Alternatives** : protéger la branche sur GitHub. Écartée pour l'instant : le propriétaire pousse seul sur `main`, une garde locale est plus légère.
- **Justification et valeur** : tout le reste de la feuille de route suppose qu'on peut construire et montrer l'app.
- **Dépendances** : aucune.
- **Complexité** : S. Une restauration, une ligne dans un skill.
- **Critères d'acceptation** : la construction du web passe sur `main`. La CI est verte. Un essai avec un import cassé fait échouer la fin de lot.
- **Priorité** : **P0**.
- **Questions ouvertes** : aucune. La suppression était un accident (R1, tranchée le 2026-12-04, voir [14](14-questions-ouvertes.md)).
- **Statut** : livrée. F-10.1 au lot 247 : la CI de `main` est verte depuis `e424648c`. F-10.2 au lot 248 : la suppression était entrée dans le commit après des contrôles verts, donc la fin de lot contrôle le commit lui-même (`npm run check:commit`) avant de le pousser, puis lit la CI de ce commit.

---

## A-19 - Le prochain, pas le reste

- **Besoin** : savoir quoi acheter maintenant. Ne pas se voir reprocher tout ce qu'on n'a pas.
- **Problème actuel (vu)** : l'accueil titre « 378 tomes à acheter pour finir 14 séries ». À acheter affiche « Kingdom, tomes 3 à 77 : il t'en manque 75 », avec un bouton « Je l'ai » sur la ligne. Une série dont on a un tome compte autant qu'une série qu'on suit tome par tome.
- **Ce qui existe (lu)** : l'état du collectionneur existe depuis `V42` : « En cours », « En pause », « Abandonnée ». Il se règle sur la fiche (« Où j'en suis »). Une série en pause ou abandonnée ne compte déjà plus (`ToBuyList`, `CollectorStatus.countsMissing`). **Mais toute série commencée naît « En cours »**, et une série en cours apporte tout son écart en une seule ligne.
- **Solution** : trois changements, aucun état nouveau.
  1. **Une valeur de départ déduite.** Quand rien n'est enregistré : *Je continue* si tu as le dernier tome sorti, ou si tu en as ajouté un depuis six mois ; *Telle quelle* sinon.
  2. **Le prochain tome seulement.** Une série qu'on continue apporte une ligne : son prochain tome. « et 2 autres » se déplie.
  3. **Des mots à la première personne** : « Je continue », « Je fais une pause », « Je la garde telle quelle ».
- **Fonctionnement** : À acheter range par raison (*Sortis, pas encore chez toi* ; *La suite de tes séries* ; *Tes envies* ; *Bientôt*). Les séries en pause et gardées telles quelles sont deux groupes repliés, hors du total, chacun avec un geste « Je reprends ». L'accueil ne montre plus aucun total de tomes manquants. Sur l'étagère, seules les séries qu'on continue montrent des dos manquants, trois au plus.
- **Maquettes** : `haute-fidelite/a-acheter.html` (normal, selection) ; `haute-fidelite/fiche.html` (serie, longue) ; `haute-fidelite/collection.html` (normal).
- **Avant / après** :

  | | Avant | Après |
  |---|---|---|
  | Titre de l'accueil | « 378 tomes à acheter pour finir 14 séries » | « 2 sorties t'attendent. » |
  | Une série suivie | « Frieren, tomes 11 et 12 » | « Frieren, tome 14 · 7,20 € » |
  | Une série à un tome | « Kingdom, tomes 3 à 77 : il t'en manque 75 » | repliée dans « Telles quelles » |
  | Lignes d'À acheter | 18, sans ordre lisible | 4 groupes, moins de dix lignes |

- **Parcours** : « Le début du mois », « Deux sorties cette semaine ».
- **Règles** :
  - Un choix fait à la main n'est jamais recalculé.
  - Une envie sur un tome précis reste affichée quel que soit l'état de sa série (c'est déjà la règle).
  - Ajouter un tome à une série gardée telle quelle propose de la reprendre (« Tome 2 ajouté. Tu continues One Piece ? »), sans le décider.
- **Cas limites** : total inconnu (le prochain est le tome qui suit le dernier possédé, s'il est sorti) ; des tomes épars (le prochain est le plus petit numéro manquant) ; une série terminée et complète (rien) ; un objet à extensions (pas de « prochain »).
- **Alternatives** : garder l'écart entier sur une ligne (l'actuel). Demander l'intention à chaque ajout (une question de plus). Une priorité à trois niveaux par envie (A-09 de la v1 : trois champs à remplir).
- **Justification et valeur** : c'est la règle 1. La liste devient courte et vraie ; le premier chiffre de l'app cesse d'être une dette.
- **Dépendances** : aucune. A-21, A-24 et N-14 s'appuient dessus.
- **Complexité** : M. Le modèle existe ; il faut la règle de départ, la ligne « prochain » et les textes.
- **Critères d'acceptation** : sur la copie des données, À acheter ne montre aucune ligne de plus d'un tome par série. Le titre de l'accueil ne contient aucun total de manquants. Une série sans ajout depuis six mois, dont le dernier tome sorti manque, arrive dans « Telles quelles ». Un choix fait à la main survit à un recalcul. Un test couvre le total inconnu.
- **Priorité** : **P1**.
- **Questions ouvertes** : les mots (« Telle quelle » remplace « Abandonnée » : à valider). Le seuil de six mois.

---

## A-21 - « Sorti, pas encore chez toi »

- **Besoin** : savoir ce qui vient de sortir et qu'on n'a pas encore. C'est la question de chaque semaine.
- **Problème actuel (vu)** : Sorties dit « Rien d'annoncé pour l'année qui vient » alors que deux tomes de séries suivies sont parus et absents. À acheter les fond dans « tomes 11 et 12 ».
- **Ce qui existe (lu)** : la frise des Sorties : un trait pour aujourd'hui, à gauche ce qui est entré, à droite ce qui sort. Chaque élément porte un état (`OWNED`, `MISSING`, `WANTED`, `UPCOMING`) et sa date de sortie. L'information est là ; aucun écran ne la met en avant.
- **Solution** : un état dérivé, montré par **le même objet** (un contour en tirets) à trois endroits : les grandes tuiles et le chiffre de l'Accueil ; à gauche du trait sur la frise ; le premier groupe d'À acheter. L'onglet Sorties porte son compte.
- **Fonctionnement** : entre dans l'état un tome **paru, d'une série que tu continues, dont tu as le tome précédent**. Il en sort par « Je l'ai », ou quand la série passe en pause. Si deux tomes sont parus depuis, seul le premier est montré ; le second prend sa place après l'achat.
- **Maquettes** : `haute-fidelite/accueil.html` (normal, volet) ; `haute-fidelite/sorties.html` (normal, sorti) ; `haute-fidelite/a-acheter.html` (normal).
- **Avant / après** : avant, une sortie disparaît de l'app le jour où elle paraît. Après, elle reste visible jusqu'à ce qu'on l'ait.
- **Parcours** : « Deux sorties cette semaine ».
- **Règles** : un objet unique suivi et paru (un jeu attendu) entre aussi dans l'état. Une date connue au mois seulement fait entrer l'objet le dernier jour du mois.
- **Cas limites** : une date déplacée par la source (la date dit d'où elle vient et quand elle a été lue) ; une source muette depuis longtemps (le bandeau de secours le dit) ; une sortie en double entre deux éditions (celle qu'on collectionne l'emporte).
- **Alternatives** : une notification seule (N-04) : elle prévient, mais ne garde rien à l'écran. Une page « Nouveautés » : un écran de plus.
- **Justification et valeur** : c'est le maillon entre Sorties et À acheter. Il donne à l'accueil un chiffre qui se traite.
- **Dépendances** : A-19 (savoir quelles séries on continue). La fraîcheur des sources de sorties.
- **Complexité** : M. Une lecture dérivée dans le modèle des œuvres, puis trois écrans.
- **Critères d'acceptation** : avec deux tomes parus et absents de séries qu'on continue, l'accueil affiche « 2 », l'onglet Sorties porte « 2 », la frise les montre à gauche du trait, À acheter les liste en premier. « Je l'ai » sur l'un fait passer les quatre endroits à « 1 ».
- **Priorité** : **P1**.
- **Questions ouvertes** : faut-il un état « commandé » entre l'achat et l'arrivée ? Aujourd'hui un appui sur la frise dit « je l'ai précommandé ».

---

## A-24 - Le mur plein

- **Besoin** : ouvrir l'app et voir sa collection, puis ce qui bouge.
- **Problème actuel (vu)** : 13 tuiles, 45 % de l'écran vide, une tuile noire, des tuiles sans jaquette, une légende de quatre codes, et « 18 choses à suivre » en titre.
- **Ce qui existe (lu)** : le mur du lot 219 ne montre que « ce qui bouge » (arrivées, sorties, séries à compléter, envies, idées). Ce qu'on possède simplement n'y est pas. Or le propriétaire a demandé, le 2026-11-12 : un mur **toujours plein**, sans case noire, qui marche avec peu d'objets, **pas centré sur les tomes à finir**, avec « un peu de tout », dans un ordre tiré au hasard.
- **Solution** : le mur montre **toute la collection**, une jaquette par série ou par objet. Quatre grandes tuiles au plus portent deux mots : sorti et pas encore chez toi, annoncé, une idée. L'aplat porte un seul chiffre : les sorties qui attendent ; à défaut, le nombre d'objets.
- **Fonctionnement** : l'ordre est tiré au hasard une fois par jour (le même toute la journée). Les cases sont en portrait : une jaquette s'y voit entière. Le nombre de tuiles ferme toujours la dernière rangée. Avec peu d'objets (moins de trente tuiles : un réglage), les tuiles grandissent : cinq colonnes au lieu de sept sur un ordinateur, deux au lieu de trois sur un téléphone.
- **Maquettes** : `haute-fidelite/accueil.html` (normal, volet, calme, peu, vide, chargement, hors-ligne, erreur ; téléphone, tablette, très grand écran). L'état `peu` est le mur de Nico après ses premiers pas : 35 objets, 17 titres. Variantes écartées : `concepts/accueil-a-la-une.html`, `concepts/accueil-le-fil.html`.
- **Avant / après** : avant, un mur de 13 tuiles sur ce qu'il reste à faire. Après, sa collection en entier, et quatre tuiles qui disent ce qui bouge.
- **Parcours** : « Deux sorties cette semaine », « Nico arrive ».
- **Règles** : jamais de case vide ni noire. Un objet sans jaquette n'entre pas dans le tirage. Une seule jaquette de tome par série, jamais à côté de la jaquette de sa série ; aucune pour une série qui porte déjà une grande tuile. Aucune légende : seules les grandes tuiles parlent.
- **Cas limites** : zéro objet (les trois portes et le catalogue de l'installation, voir N-15) ; 1 200 objets (un tirage, et « Voir toute la collection ») ; rien de neuf (l'état calme : le nombre d'objets) ; des jaquettes carrées ou en paysage (recadrées au centre) ; hors ligne (la copie de la veille, dite).
- **Alternatives** : « À la une » (une grande jaquette et des rails) : ressemble à un service de vidéo. « Le fil » (l'axe du temps en accueil) : met l'actualité devant la collection. La bande « À faire » de la v1 : un arriéré en tête d'écran.
- **Justification et valeur** : c'est l'image de la collection que le propriétaire a retenue ; elle tient à toutes les largeurs.
- **Dépendances** : A-21 (les grandes tuiles), A-22 (le volet).
- **Complexité** : M.
- **Critères d'acceptation** : aucune cellule vide ou noire à 390, 1 280, 1 440 et 2 000 px. Aucune légende. Le même ordre toute la journée, un autre le lendemain. Quatre tuiles à mots au plus. Aucun total de manquants. Deux tuiles d'une même œuvre ne se touchent jamais.
- **Priorité** : **P1**.
- **Questions ouvertes** : combien de tuiles au-delà de deux cents objets ? Sous combien de tuiles le mur passe-t-il à cinq colonnes ?

---

## N-14 - L'enveloppe du mois

- **Besoin** : savoir ce qu'il reste à dépenser, sans tenir de comptes.
- **Problème actuel (vu)** : « Dépensé en décembre : 0,00 € », sur un aplat qui fait toute la hauteur de la page. « Aucun achat noté ce mois-ci. »
- **Ce qui existe (lu)** : un budget mensuel facultatif par compte (`V46`, lot 216), montré par un anneau. La dépense du mois est la somme des prix d'achat **saisis** (`MonthSpending`) ; un exemplaire sans prix est compté à part, jamais deviné. Or « Je l'ai » crée un exemplaire sans prix, et plus aucun écran ne saisit un prix (décision du 2026-08-27). La dépense reste donc à zéro.
- **Solution** : l'aplat dit **ce qu'il reste**, avec sa jauge. La dépense se compte seule : le prix neuf de l'édition pour chaque objet entré ce mois-ci ; le prix réel quand l'objet vient d'une annonce analysée puis achetée (A-25). Ce qui n'a pas de prix est dit : « 2 objets sans prix ».
- **Fonctionnement** : la sélection d'À acheter se compare à l'enveloppe (« dépasse de 4,30 € »), sans jamais bloquer. L'accueil en porte une ligne. Sans enveloppe, aucun chiffre d'argent n'apparaît sur l'accueil.
- **Maquettes** : `haute-fidelite/a-acheter.html` (normal, depasse, sans-enveloppe, reglage) ; `haute-fidelite/profil.html` (normal) ; `haute-fidelite/accueil.html` (normal).
- **Avant / après** : avant, « 0,00 € » en très grand. Après, « 45,60 € sur ton enveloppe », et ce qui n'est pas compté est nommé.
- **Parcours** : « Le début du mois », « Un lot d'occasion ».
- **Règles** : l'enveloppe est facultative. Un objet arrivé par import ou par « Premiers pas » ne compte pas. Le message d'un ajout propose « Je l'avais déjà » pour le sortir du mois. Annuler un ajout rend la somme. Le reste d'un mois ne se reporte pas.
- **Cas limites** : un prix neuf inconnu (compté à part) ; un achat le dernier jour du mois (la date est celle du fuseau du collectionneur, déjà la règle) ; un lot payé moins cher que le neuf (c'est le prix réel qui compte) ; une enveloppe changée en cours de mois.
- **Alternatives** : saisir chaque prix (A-01 de la v1 : retiré en août 2026). Un calculateur « avec 30 €, quoi prendre ? » (D-01 : la liste est déjà le plan).
- **Justification et valeur** : le chiffre le plus grand d'À acheter devient utile.
- **Dépendances** : **le prix neuf d'une édition.** Dans la copie vue, il est connu pour 2 objets sur 96. Sans lui, l'enveloppe ne compte presque rien. Trois sources, dans l'ordre : ce que donnent les sources de métadonnées ; ce qu'apprend une annonce analysée ; une question posée **une fois par série** sur sa ligne (« 7,20 € le tome ? »).
- **Complexité** : M. Risque moyen : tout dépend de la couverture des prix.
- **Critères d'acceptation** : avec 60 € d'enveloppe et deux tomes à 7,20 € entrés ce mois-ci, l'aplat dit « 45,60 € ». Un objet sans prix apparaît dans « n objets sans prix », jamais estimé. Annuler un ajout rend la somme.
- **Priorité** : **P1**.
- **Questions ouvertes** : le montant de départ ; accepter une question de prix par série ; compter au prix neuf ce qu'on a peut-être payé moins.

---

## A-28 - Des chiffres qui disent ce qu'ils couvrent

- **Besoin** : croire les chiffres que l'app affiche.
- **Problème actuel (vu)** : « Valeur de la collection : 29,80 € » en très grand, avec en petit « prix connu sur 2 objets sur 96 ». « Dépensé en décembre : 0,00 € » sur toute une colonne.
- **Ce qui existe (lu)** : le calcul sait ce qu'il couvre (`pricedCount`, `unpricedCount`). L'écran le dit, en petit.
- **Solution** : un chiffre ne s'affiche en grand que s'il couvre au moins 80 % de ce qu'il prétend mesurer. Sinon il devient une phrase (« Prix connu pour 2 objets sur 96 ») avec un geste pour compléter. Un zéro n'est jamais le chiffre d'un aplat.
- **Fonctionnement** : chaque chiffre calculé rend sa couverture. Le composant d'aplat choisit seul entre le chiffre et la phrase.
- **Maquettes** : `haute-fidelite/collection.html` (chiffres) ; `haute-fidelite/a-acheter.html` (sans-enveloppe).
- **Avant / après** : avant, « 29,80 € ». Après, « Valeur estimée : 1 240 €, sur 131 de tes 145 objets », ou une phrase quand la couverture est faible.
- **Parcours** : « Ranger un dimanche ».
- **Règles** : la couverture est écrite à côté du chiffre, dans la même taille de lecture. Une estimation se nomme « estimée ».
- **Cas limites** : une couverture forte dans une catégorie et nulle dans une autre (un chiffre par catégorie) ; une collection vide (une phrase, pas un zéro).
- **Alternatives** : cacher le chiffre. Écartée : dire ce qu'on sait vaut mieux que se taire.
- **Justification et valeur** : le principe d'honnêteté du produit, appliqué à ses propres chiffres.
- **Dépendances** : aucune.
- **Complexité** : S.
- **Critères d'acceptation** : sur la copie des données, aucun aplat n'affiche zéro ni un chiffre couvert à moins de 80 %.
- **Priorité** : **P1**.
- **Questions ouvertes** : le seuil de 80 %.

---

## A-22 - Choisir, puis agir

- **Besoin** : feuilleter sans rien changer ; agir de la même façon partout.
- **Problème actuel (vu et lu)** : chaque écran a son geste. Sur Sorties, un appui dit « je l'ai précommandé ». Sur la fiche, cliquer un emplacement vide ajoute le tome. Sur À acheter, un bouton « Je l'ai » par ligne, même pour 75 tomes. Sur l'accueil, la tuile porte son propre bouton.
- **Ce qui existe (lu)** : « Je l'ai » d'À acheter se défait (« Annuler »). L'étagère de la fiche sait choisir une plage de tomes.
- **Solution** : trois pièces communes, construites une fois.
  1. **Le volet** : ce qu'on a choisi, et ses gestes. Sur ordinateur il prend la place de la colonne ; sur téléphone c'est une feuille.
  2. **La barre d'actions** : dès qu'on choisit plusieurs choses. Le compte, le total, les gestes.
  3. **Le message et son retour** : chaque écriture se dit, avec « Annuler ».
- **Fonctionnement** : un appui choisit et montre ; un deuxième geste écrit. Maj + appui choisit une plage. Échap rend la sélection. La sortie de session suit la même règle : un deuxième geste avant de fermer.
- **Maquettes** : `fil-de-fer/gabarits.html` (volet, selection, retour) ; `haute-fidelite/accueil.html` (volet) ; `haute-fidelite/collection.html` (selection) ; `haute-fidelite/fiche.html` (selection) ; `haute-fidelite/a-acheter.html` (selection, achete).
- **Avant / après** : avant, cinq façons d'agir, dont deux qui écrivent sur un simple appui. Après, une seule.
- **Parcours** : tous.
- **Règles** : aucun geste n'apparaît au survol. La barre est toujours en bas. Le volet a un seul bouton plein : celui qui fait avancer.
- **Cas limites** : au clavier seul (Entrée ouvre le volet, le focus y entre puis revient) ; avec un lecteur d'écran (le volet est une région nommée) ; une action à moitié refusée (« 3 tomes ajoutés sur 4 : le tome 9 n'existe pas dans cette édition ») ; une sélection qui traverse plusieurs séries.
- **Alternatives** : le volet par-dessus, à droite. Essayé en maquette : il cachait la tuile qu'on venait de choisir. Un menu au clic droit : invisible au doigt.
- **Justification et valeur** : la règle 2. Elle généralise A-03 et supprime les écritures par accident.
- **Dépendances** : N-10 (annuler un geste groupé côté serveur).
- **Complexité** : M. Trois composants, puis un écran par lot.
- **Critères d'acceptation** : sur les cinq destinations, aucun appui simple n'écrit. Chaque écriture affiche un message dont « Annuler » rétablit l'état exact. Un test de parcours par écran. Le focus entre dans le volet et en ressort au bon endroit.
- **Priorité** : **P1**.
- **Questions ouvertes** : combien de temps le message reste-t-il ?

---

## A-20 - La fiche selon la nature de l'objet

- **Besoin** : une fiche qui parle de l'objet tel qu'il est.
- **Problème actuel (vu)** : un jeu vidéo affiche « 1/1 Complet ». One Piece, dont on a un tome, montre 45 emplacements vides. Des jeux d'une même licence apparaissent comme des manquants.
- **Ce qui existe (lu)** : la fiche a déjà l'aplat et son chiffre, « Où j'en suis », la rangée de tomes, le résumé « Où j'en étais ». Côté serveur, les éléments facultatifs (extensions, jeux d'une licence) ne comptent jamais comme manquants (`optional`).
- **Solution** : trois formes, choisies par la **nature** de l'objet.
  - **Série** : « 13 tomes chez toi », le fil de la série en dos numérotés, les trois prochains visibles, le reste replié.
  - **Objet unique** : aucun compteur. La jaquette, le rang, l'édition.
  - **Objet à extensions** : le jeu, puis « Ses extensions ». Jamais « complet ».
- **Fonctionnement** : la nature est une propriété de la catégorie, fixée à sa création. Les œuvres liées sont montrées sous « Autour », hors de tout total.
- **Maquettes** : `haute-fidelite/fiche.html` (serie, longue, unique, extensions, envie, total-inconnu, selection, corriger, retirer, introuvable).
- **Avant / après** : avant, un seul modèle : la série. Après, trois formes ; une série gardée telle quelle ne montre aucun vide.
- **Parcours** : « Ranger un dimanche », « Deux sorties cette semaine ».
- **Règles** : aucune fraction sur un objet unique. Un total inconnu se dit (« total inconnu »), sans pourcentage. Un emplacement vide se choisit ; il ne s'ajoute pas d'un appui (A-22).
- **Cas limites** : une série d'un seul tome (montrée comme un objet unique) ; 110 tomes (l'étagère passe sur plusieurs rangées, c'est déjà le cas) ; un jeu possédé sur deux consoles ; une fiche introuvable.
- **Alternatives** : garder la grille de cases (45 cases vides pour un tome). Une page par nature (trois écrans à maintenir).
- **Justification et valeur** : la règle 6. Une catégorie nouvelle n'a besoin d'aucun écran.
- **Dépendances** : A-19, A-22. Elle donne sa forme à A-14.
- **Complexité** : L, par tranches : la forme « objet unique » (S), le pli des manquants (S), la sélection et la barre (M), la découpe du fichier (M).
- **Critères d'acceptation** : aucun objet unique n'affiche de fraction. Une série gardée telle quelle n'affiche aucun emplacement vide. Les éléments facultatifs n'entrent dans aucun total.
- **Priorité** : **P1**.
- **Questions ouvertes** : où ranger les réglages rares (changer d'édition, fusionner) ?

---

## A-23 - Cinq places au pouce

- **Besoin** : sur téléphone, atteindre chaque destination sans viser.
- **Problème actuel (vu)** : six cibles dans la capsule du bas : cinq destinations et « Chercher ».
- **Ce qui existe (lu)** : le thème, l'administration (pour qui administre) et la sortie ont leur bouton dans la barre, à côté de l'avatar. Leur place est une décision écrite et argumentée (`GlobalShortcuts.tsx`, `BoutonSortie.tsx`) : **elle ne change pas**.
- **Solution** : « Chercher » devient le bouton central, plus grand : il ouvre la palette, dont le premier geste est « Scanner ». La capsule garde quatre destinations autour de lui. « Partager », geste rare, se rejoint par le profil et par la palette.
- **Fonctionnement** : Accueil, Collection, le bouton central, Sorties, Achats. L'onglet Sorties porte son compte.
- **Maquettes** : tous les écrans en format téléphone ; `fil-de-fer/structures.html` (b) ; `haute-fidelite/profil.html` sur téléphone (la section « Partager », en tête) ; la palette sur téléphone (le geste « Partager ma collection »).
- **Avant / après** : avant, six cibles d'environ 59 px de large sur un téléphone de 390 px. Après, quatre d'environ 72 px et un bouton central de 56 px.
- **Parcours** : « Samedi en boutique ».
- **Règles** : chaque cible fait au moins 44 px, petits boutons de ligne compris. Le bouton central est le seul bouton plein de la capsule.
- **Cas limites** : un visiteur sans compte (pas de bouton central : il n'ajoute rien) ; un petit téléphone de 320 px.
- **Alternatives** : garder six cibles. Mettre « Partager » dans un menu « Plus » : un menu pour une seule entrée.
- **Justification et valeur** : le geste le plus fréquent en mobilité (chercher, scanner) prend la meilleure place.
- **Dépendances** : N-13.
- **Complexité** : S.
- **Critères d'acceptation** : cinq places ; aucune cible sous 44 px ; « Partager » à deux appuis au plus.
- **Priorité** : P2.
- **Questions ouvertes** : « Partager » peut-il quitter la capsule du téléphone ? C'est un des quatre caps du produit.

---

## N-13 - La palette

- **Besoin** : trouver, savoir, ajouter, sans changer d'écran.
- **Problème actuel (vu)** : le champ « Chercher ou ajouter » ouvre une page « Catalogue » qui a un deuxième champ, trois boutons d'import et une grille. Rien ne cherche dans sa propre collection.
- **Ce qui existe (lu)** : le champ de la barre (lot 210) envoie le texte à la recherche du catalogue, qui interroge l'installation puis les sources. Le scan et la photo sont derrière son « + ».
- **Solution** : le même champ ouvre une palette **par-dessus l'écran où l'on est**.
  - Sans rien taper : les gestes (scanner, photo d'étagère, analyser une annonce) et les objets repris récemment.
  - En tapant : *Chez toi*, *Dans le catalogue de l'installation*, *Ailleurs*. La première ligne est le geste probable.
  - « frieren 14 » devient une question et un geste. « budget » donne une réponse calculée.
- **Fonctionnement** : Ctrl K, le champ de la barre, le bouton central du téléphone. Entrée ouvre, Ctrl + Entrée ajoute. À droite, l'aperçu de la ligne choisie. Sur téléphone : plein écran, le champ en bas.
- **Maquettes** : chaque écran avec `?palette=` (vide, hades, frieren 14, budget, zelda wind, panne) ; `fil-de-fer/gabarits.html` (palette).
- **Avant / après** : avant, trois entrées pour chercher et une page à quitter. Après, un champ, et on reste où l'on est.
- **Parcours** : « Deux sorties cette semaine », « Samedi en boutique ».
- **Règles** : des réponses calculées sur la collection, jamais une conversation. Les résultats des sources arrivent en dernier et ne déplacent pas la ligne choisie.
- **Cas limites** : rien trouvé (élargir, ou créer à la main) ; une source en panne (dit, les autres répondent) ; des homonymes ; un code-barres collé ; hors ligne (cherche dans la copie de poche).
- **Alternatives** : garder la page. Un assistant qui parle (D-07 : deux essais déjà retirés).
- **Justification et valeur** : un seul apprentissage pour trois besoins. Le parcours le plus fréquent (« est-ce que je l'ai ? ») passe de trois écrans à zéro.
- **Dépendances** : la recherche dans sa propre collection côté serveur (partie d'A-08). A-18 pour les doublons. N-12 pour le raccourci de l'app installée.
- **Complexité** : M à L.
- **Critères d'acceptation** : Ctrl K ouvre la palette sur chaque écran. Un titre possédé apparaît en premier. « frieren 14 » puis Ctrl + Entrée ajoute le tome 14, avec message et retour. `/add` redirige. La palette se pilote au clavier et s'annonce aux lecteurs d'écran.
- **Priorité** : **P1**.
- **Questions ouvertes** : aucune. Tranchée le 2026-12-14 : le bouton central ouvre la palette ; le scan est son premier geste et a son bouton à côté du champ (lot 337).

---

## A-26 - Collection : trois vues

- **Besoin** : parcourir, ranger et classer au même endroit.
- **Problème actuel (vu)** : Statistiques et Classements tiennent en trois lignes au bas du profil. Sept adresses pour voir les mêmes objets (`/collection`, `/collection/:id`, trois pour les classements, `/stats`, `/add`).
- **Ce qui existe (lu)** : les salles par catégorie, les classements, la page de chiffres.
- **Solution** : une destination, trois vues : **Étagères**, **Classement**, **Liste**. Le chiffre de l'aplat se déplie à la place de la page Statistiques. On filtre en tapant ; une ligne de catégorie filtre aussi.
- **Fonctionnement** : la vue est un paramètre de l'adresse. En vue Classement, on choisit une jaquette puis un rang : aucun glisser n'est obligatoire.
- **Maquettes** : `haute-fidelite/collection.html` (normal, chiffres, selection, classement, liste, grand, filtre-vide, catalogue).
- **Avant / après** : avant, sept adresses et deux écrans cachés au bas du profil. Après, une destination et trois vues.
- **Parcours** : « Ranger un dimanche », « Montrer à Noël ».
- **Règles** : changer de vue garde le filtre. Le retour du navigateur revient à la vue précédente.
- **Cas limites** : 1 200 objets (salles repliées, index, dos compacts) ; une catégorie sans série (des jaquettes seules) ; un filtre sans résultat (« Rien chez toi. Chercher ailleurs ? » ouvre la palette).
- **Alternatives** : la destination « Moi » de la v1 (A-06, refusée). Des liens dans un menu.
- **Justification et valeur** : sert le besoin d'A-06 sans toucher à la barre, et celui d'A-08 sans page de recherche.
- **Dépendances** : A-22, A-28.
- **Complexité** : L, par tranches (le chiffre déplié, la vue Liste, la vue Classement).
- **Critères d'acceptation** : Classement et chiffres sont à un appui de Collection. Les anciennes adresses redirigent. La vue Liste respecte le filtre et le tri. Le classement se fait au clavier.
- **Priorité** : P2.
- **Questions ouvertes** : la place des listes de classement personnelles, non dessinées.

---

## A-25 - Une seule page pour l'analyse

- **Besoin** : juger un lot d'occasion sans se perdre.
- **Problème actuel (vu)** : un tiroir par-dessus À acheter, dont le contenu se lit à travers le titre. Quatre adresses mènent au même outil.
- **Ce qui existe (lu)** : l'analyse, son historique, le détail d'une analyse passée.
- **Solution** : une page outil, une adresse. Coller, lire, juger, « Je l'ai acheté ». Les analyses gardées sont en bas de la même page.
- **Fonctionnement** : la lecture se fait en étapes ; on peut quitter et reprendre. Le verdict tient en trois réponses séparées : ce qui t'intéresse, le prix, ce qu'il faut vérifier. « Je l'ai acheté » ajoute les tomes et compte la somme dans l'enveloppe.
- **Maquettes** : `haute-fidelite/analyse.html` (coller, lecture, verdict, achete, erreur, reprise).
- **Avant / après** : avant, un tiroir et trois pages. Après, une page.
- **Parcours** : « Un lot d'occasion ».
- **Règles** : jamais une note unique. La part lue par une IA est dite. Si l'IA ne répond pas, on coche soi-même les tomes.
- **Cas limites** : un lot de plusieurs séries ; des tomes déjà possédés (comptés « en trop ») ; une annonce illisible ; la même annonce analysée deux fois.
- **Alternatives** : garder le tiroir. Une fenêtre modale.
- **Justification et valeur** : c'est la fonction la plus propre au produit ; elle devient aussi le seul endroit où l'app apprend un prix réel.
- **Dépendances** : A-11 (son contenu), N-14.
- **Complexité** : M.
- **Critères d'acceptation** : une seule adresse ; les trois autres redirigent. Une analyse interrompue se retrouve. « Je l'ai acheté » se défait.
- **Priorité** : P2.
- **Questions ouvertes** : garder combien d'analyses ?

---

## N-15 - Premiers pas depuis le catalogue commun

- **Besoin** : arriver dans une installation déjà peuplée et remplir son mur sans tout saisir.
- **Problème actuel (vu)** : l'accueil d'un compte vide dit « Utilise l'onglet "Catalogue" », qui n'existe pas. Des filtres s'affichent pour une collection vide.
- **Ce qui existe (lu)** : le catalogue est commun aux comptes. L'import par photo, par fichier et depuis une autre app existent, sur trois pages.
- **Solution** : l'accueil vide propose trois portes (une photo d'étagère, le scan, un fichier) et, dessous, « Déjà dans le catalogue de l'installation » : on coche ce qu'on a, puis « Je les ai ». Le même outil sert plus tard à ajouter une étagère entière, sans mot de bienvenue.
- **Fonctionnement** : la sélection multiple et la barre d'actions d'A-22. Pour une série, un second temps demande lesquels : on touche un tome, on glisse de l'un à l'autre, ou « Tous jusqu'au 13 ». Un bilan dit ce qui est ajouté, ce qui a été laissé de côté et ce qui était déjà là.
- **Maquettes** : `haute-fidelite/accueil.html` (vide, peu) ; `haute-fidelite/premiers-pas.html` (portes, coche, serie, photo, fichier, fait, catalogue-vide, interrompu, et trois planches « déjà chez toi »).
- **Avant / après** : avant, une consigne fausse et un écran vide. Après, un mur rempli en deux minutes.
- **Parcours** : « Nico arrive ».
- **Règles** : on voit les œuvres, jamais qui les possède. Rien n'est écrit avant « Je les ai ». **Rien n'est ajouté deux fois** : ce qui est déjà chez soi est reconnu, montré à part (« déjà chez toi »), et le catalogue ne le repropose pas.
- **Cas limites** : un catalogue vide (les trois portes seules) ; un catalogue de 2 000 œuvres (par catégorie, avec un filtre) ; une série cochée sans aucun tome (laissée de côté, et le bilan le dit) ; la photo d'une étagère déjà rangée (presque rien à ajouter, dit) ; un import interrompu (repris là où il en était, ce qui est fait est gardé) ; avec deux comptes seulement, « pas chez toi » veut dire « chez l'autre » (question R10).
- **Alternatives** : un assistant de démarrage en plusieurs écrans.
- **Justification et valeur** : le chemin le plus court vers un mur plein. Premier pas, prudent, de D-06.
- **Dépendances** : A-22, F-03.
- **Complexité** : S à M.
- **Critères d'acceptation** : un compte neuf ajoute vingt objets sans rien taper. Aucun texte ne nomme un onglet absent. Aucune information sur les autres comptes. Un ajout en nombre n'ajoute jamais une seconde fois un objet déjà chez soi.
- **Priorité** : P2.
- **Questions ouvertes** : montrer tout le catalogue commun à un nouvel arrivant convient-il à tous les comptes ? Un second exemplaire voulu (une édition collector à côté de l'édition simple) s'ajoute-t-il seulement à la main, depuis la fiche ?

---

## A-27 - Administration en trois vues

- **Besoin** : savoir si l'installation va bien ; gérer les comptes ; soigner le catalogue.
- **Problème actuel (vu)** : cinq pages (administration, comptes, tags, catégories, éditions), trois façons de les titrer.
- **Ce qui existe (lu)** : ces cinq pages, réservées aux administrateurs. La sauvegarde de nuit (F-02, en cours), dont la date s'affiche dans « Cette instance » (lot 249).
- **Solution** : une page, trois vues. **Santé** : la sauvegarde (la dernière, le nombre gardé, le dernier essai de restauration), les sources, l'IA, la base, la version. **Comptes** : qui, depuis quand, les invitations. **Catalogue** : les catégories, les doublons à fusionner, les éditions, les tags.
- **Fonctionnement** : ce qui demande une action remonte en tête. Une nuit sans sauvegarde passe en attention (26 h, lot 249).
- **Maquettes** : `haute-fidelite/administration.html` (sante, attention, erreur, restauration, comptes, invitation, retirer-compte, catalogue, fusion).
- **Avant / après** : avant, cinq pages et aucune vue d'ensemble. Après, une page qui dit d'abord si tout va bien.
- **Parcours** : « Tenir l'installation ».
- **Règles** : une fusion montre l'avant et l'après, et se défait ; elle montre des nombres (« 2 comptes · 13 tomes, chacun les siens »), jamais le contenu d'un autre compte. La vue Comptes est le seul écran qui nomme les comptes, pour la personne qui tient l'installation. Le bouton d'administration garde sa place dans la barre.
- **Cas limites** : une sauvegarde en échec ; une source en panne depuis plusieurs jours ; une invitation expirée ; un seul compte.
- **Alternatives** : garder cinq pages et ajouter une sixième pour la santé (F-05 seule).
- **Justification et valeur** : porte F-05 et A-18 dans un écran qui existe déjà.
- **Dépendances** : F-02, F-05, A-18, F-03.
- **Complexité** : M.
- **Critères d'acceptation** : une sauvegarde de plus de 48 heures s'affiche en tête. Chaque source dit sa dernière réponse. Les anciennes adresses redirigent.
- **Priorité** : P2.
- **Questions ouvertes** : qui peut inviter ?
