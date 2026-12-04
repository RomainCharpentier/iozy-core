# Évaluation de la cible

La cible est dessinée : douze écrans en haute fidélité, 163 planches, huit scénarios ([galerie](../maquettes/index.html)). Ce fichier la juge après coup : ce qu'elle apporte, ce qu'elle coûte, ce qu'elle risque, et ce que personne n'a encore vérifié.

Il finit le [journal des évolutions](02-journal-des-evolutions.md) : la liste « ce que les maquettes ont fait changer » continue ici.

## Le verdict, en une page

**La cible tient, et son risque n'est pas dans le dessin.** Elle range trente adresses en quatorze, donne une seule façon d'agir sur un objet, et remplace l'arriéré par ce qui se traite maintenant. Les maquettes le montrent sans trou dans huit moments réels.

Trois choses peuvent la faire échouer, et aucune n'est une question de forme :

1. **Les prix.** L'enveloppe, la valeur de la collection et le total d'une sélection reposent sur le prix neuf des éditions. Dans la copie vue, il est connu pour **2 objets sur 96**. Tant que ce chiffre n'a pas monté, la moitié du gain du « mois » est une promesse.
2. **Les dates de sortie.** « Sorti, pas encore chez toi » est le maillon le plus utile de la cible. Il dépend de sources de sorties justes, et la frise n'a jamais été vue avec des données : la copie n'avait aucune sortie à venir.
3. **La règle qui devine ton intention.** Une série rangée par erreur dans « Telles quelles » disparaît des achats sans bruit. La règle (six mois) n'a été comptée sur aucune collection.

**Recommandation.** Faire les phases 0 et 1 de la [feuille de route](../12-feuille-de-route.md), et ouvrir la phase 1 par **trois mesures sur la vraie collection** (récits N-14.7, A-19.7 et A-21.5 du [backlog](../13-backlog.md)) : combien de prix les sources donnent, combien de sorties elles connaissent, combien de séries la règle des six mois range de chaque côté. Si l'une des trois mesures est mauvaise, l'écran qui en dépend se simplifie avant d'être construit, pas après.

## Ce que la cible change, en chiffres

Les chiffres d'aujourd'hui viennent de l'audit : **lu** dans le code ou **vu** à l'écran. Ceux de la cible se comptent sur les maquettes.

| Mesure | Aujourd'hui | Cible | D'où |
|---|---|---|---|
| Écrans à adresse propre | 30 | 14 | lu (`App.tsx`) ; [carte des écrans](../vision/03-carte-des-ecrans.md) |
| Entrées pour chercher | 3 | 1 (la palette) | vu |
| Façons d'agir sur un objet | 5 | 1 (le volet, puis la barre) | vu |
| Cibles dans la capsule du téléphone | 6 | 5 | vu |
| Appuis avant de viser un code en boutique | 4 | 2 | lu ; maquette |
| Champs pour juger une annonce | 12 | 1 (coller) | lu ; maquette |
| Gestes après l'achat d'un lot | ajouter chaque tome à la main | 1 (« Je l'ai acheté ») | lu ; maquette |
| Premier chiffre de l'accueil | « 378 tomes à acheter pour finir 14 séries » | les sorties de la semaine qui attendent | vu ; maquette |
| Pages d'administration | 5 | 1, en trois vues | lu ; maquette |
| Saisies nouvelles demandées | — | 1 au plus : un prix par série, **si tu réponds oui à R4** | [questions ouvertes](../14-questions-ouvertes.md) |

Un chiffre ne s'améliore pas : **ouvrir une fiche depuis l'accueil demande toujours deux appuis.** Aujourd'hui le premier retourne la tuile ; dans la cible il ouvre le volet, qui porte déjà le geste utile. Le compte est le même, le premier appui sert enfin à quelque chose.

## Cohérence

**Ce qui tient.**

- **Une seule grammaire.** Cinq destinations ont la même forme (un aplat, trois lignes, les objets). Quatre outils ont la leur (une colonne, de haut en bas). Le volet, la barre d'actions et le message sont les mêmes partout.
- **Un seul objet pour « le prochain ».** Le même tome apparaît en tirets sur l'Accueil, sur la frise des Sorties et dans À acheter. Trois calculs différents aujourd'hui, un seul demain.
- **Les mêmes mots.** Objet, série, catégorie, « chez toi », « mis de côté », « le prochain » : posés dans l'[architecture de l'information](../vision/02-architecture-information.md), tenus sur les douze écrans.
- **Les mêmes chiffres.** Toutes les maquettes lisent un seul jeu d'essai : 145 objets, 31 titres, 41 œuvres au catalogue commun. Avant cette règle, trois écrans donnaient trois totaux.

**Ce qui reste fragile.**

- **Collection porte beaucoup** : trois vues, un filtre, le chiffre déplié, le catalogue commun, la sélection par plage. C'est l'écran le plus dense de la cible (neuf états dessinés). Il remplace quatre pages, mais il peut redevenir le fourre-tout que la page « Catalogue » était.
- **La palette répond à des questions** (« budget », « frieren 14 »). C'est voulu, et borné : des réponses calculées, pas de conversation. La frontière avec l'assistant retiré deux fois tient à une liste fermée de questions, qui n'est pas encore écrite.
- **La fiche a trois formes.** La règle (« la nature, pas l'univers ») est claire ; le cas d'un objet qui change de nature (un jeu qui reçoit sa première extension) n'est pas dessiné.

## Simplicité

Ce qu'une personne doit apprendre pour se servir de la cible : **cinq destinations, un champ, un geste** (choisir, puis agir), et trois mots pour une série (« Je continue », « En pause », « Telle quelle »).

Ce qui disparaît de sa vue : la page Catalogue, les pages Statistiques et Tier Lists, le tiroir d'analyse, la légende de l'accueil, le mode Éditer de la fiche.

Ce qui est plus compliqué qu'avant, et doit le rester le moins possible :

| Ajout | Pourquoi il vaut son prix | Garde-fou |
|---|---|---|
| L'intention par série | Sans elle, « à acheter » reste un arriéré | Déduite ; un choix fait à la main n'est jamais recalculé |
| L'enveloppe | Le budget existe déjà et affiche 0,00 € | Jamais bloquante ; se coupe d'une bascule |
| La sélection par plage | Ajouter douze tomes d'un geste | N'apparaît que si on choisit ; rien au survol |
| La liste de cadeaux | Le seul usage où un proche agit | Fermée par défaut |

## Efficacité : les huit moments

Chaque ligne renvoie à un [scénario](../parcours/scenarios.md).

| Moment | Aujourd'hui | Cible | Gain |
|---|---|---|---|
| Deux sorties cette semaine | Sorties dit « Rien d'annoncé » alors que deux tomes suivis sont parus (**vu**) | La sortie reste visible, en tirets, jusqu'à ce qu'elle soit chez toi | La question de chaque semaine a enfin une réponse |
| Le début du mois | 18 lignes dont « tomes 3 à 77 » ; budget à 0,00 € (**vu**) | Le prochain de chaque série suivie, le reste de l'enveloppe | Une liste qu'on peut finir |
| Samedi en boutique | 4 appuis avant de viser ; « déjà connu » dit après l'ajout (**lu**) | 2 appuis ; « Tu l'as. » avant tout geste ; marche hors ligne | Le doublon évité, pas constaté |
| Un lot d'occasion | 12 champs, puis tout ajouter à la main (**lu**) | Coller, lire trois réponses, « Je l'ai acheté » | L'analyse va jusqu'à l'achat, et apprend un prix réel |
| Nico arrive | « Utilise l'onglet Catalogue », qui n'existe pas (**vu**) | Cocher dans le catalogue de l'installation, une photo, un fichier | Un mur plein sans rien taper : **hypothèse**, jamais essayé |
| Montrer à Noël | Un lien de cadeaux de 30 jours, sans réservation (**lu**) | Un prénom suffit pour réserver | Pas de doublon ; la surprise tient à une limite, voir plus bas |
| Ranger un dimanche | Ni filtre ni tri dans sa collection ; classements et chiffres sur d'autres pages (**lu**) | Trois vues, une plage, une barre | La longue séance ne quitte plus un écran |
| Tenir l'installation | La sauvegarde de nuit existe ; aucun écran ne dit sa date (**lu**) | Une page : tout va bien, ou quoi faire | On sait sans ouvrir un terminal |

## Ce que les maquettes ont révélé (suite)

Les cinq premières lignes sont dans le [journal](02-journal-des-evolutions.md). Celles-ci viennent de la relecture des planches, une par une, puis des scénarios joués de bout en bout. Chacune a changé une maquette, et souvent une fiche.

| # | Ce qu'on a vu | Ce qui a changé | Proposition |
|---|---|---|---|
| 6 | Deux aplats affichaient un « 0 » géant : exactement ce que la révision reprochait à l'app, et ce que le récit A-28.3 interdit | Un aplat sans chiffre porte un mot : « À toi. », « À jour. », « Ouvert. » Règle écrite : **un zéro ne s'écrit jamais en grand** | A-28 |
| 7 | Plusieurs écrans nommaient un autre compte (« ajouté par Léa ») | Aucun écran ne dit qui possède ou qui a ajouté. Trois exceptions : la liste des comptes (pour qui tient l'installation), « confier l'installation », et le nom de qui la tient | N-15, A-27 |
| 8 | L'écran de fusion montrait les tomes, le rang et les notes d'un autre compte, sous la phrase « tu n'en vois que le nombre d'objets » | La fusion ne montre que des comptes : « 2 comptes · 13 tomes, chacun les siens » | A-27, A-18 |
| 9 | La page publique disait « Elle l'a déjà ? » | L'app ne connaît pas le genre de son propriétaire : elle écrit son pseudo. Règle de rédaction ajoutée | A-12, A-05 |
| 10 | Le formulaire de réservation ne disait pas que les autres visiteurs voient le prénom | Dit, avant le bouton | A-12 |
| 11 | La fiche promettait « la corbeille de ton profil » ; le profil n'en avait pas | Une ligne « Corbeille » dans Profil ▸ Mes données : 30 jours, « Remettre » rend tout | N-10 |
| 12 | Sur tablette, le mur du téléphone (3 colonnes) donnait des tuiles de 270 px | 5 colonnes de 700 à 1 023 px | A-24 |
| 13 | Sur téléphone, la barre du verdict d'une annonce débordait | Le prix quitte la barre (il est déjà au-dessus) : trois gestes tiennent à 390 px | A-25 |
| 14 | La palette comptait les envies parmi « chez toi » | « 31 œuvres chez toi · 41 dans le catalogue commun » | N-13 |
| 15 | Trois écrans donnaient trois totaux (107 fiches, 250 objets, 41 œuvres) | Un seul jeu d'essai, lu par toutes les maquettes | méthode |
| 16 | **Sur téléphone, « Partager » n'était atteignable nulle part** : ni capsule, ni profil, ni palette | Une entrée en tête du Profil et un geste dans la palette, sur téléphone seulement | A-23, question R7 |
| 17 | Le scénario disait « le bouton central ouvre le viseur » ; il ouvre la palette | La phrase dit vrai : deux appuis avant de viser (quatre aujourd'hui) | A-23, question R6 |
| 18 | Sous un doigt, des boutons de 36 px et des dos de 22 px | 44 px pour tout bouton sur téléphone, 24 px au moins pour un dos numéroté. Les dos d'une étagère de Collection ne sont pas des cibles au doigt : l'appui prend la série | A-22, [système de design](../design-system/LISEZMOI.md) |
| 19 | Les visiteurs qui avaient réservé portaient le prénom de deux comptes | D'autres prénoms : un visiteur n'est pas un compte | A-12 |
| 20 | Le texte promettait « le mur gagne des colonnes » sur grand écran ; la maquette borne la page à 1 600 px | Le texte suit la maquette : les marges grandissent | A-24 |
| 21 | La règle de l'outil (« pas d'aplat ») était contredite par le verdict d'une annonce | L'aplat d'un outil n'arrive qu'avec son résultat | A-25 |
| 22 | Dans « Nico arrive », la photo d'étagère relisait quatre tomes qu'il venait de cocher : ils auraient été ajoutés deux fois | Règle écrite et dessinée : **rien n'est ajouté deux fois**. Ce qui est déjà chez soi est reconnu, montré à part (« déjà chez toi »), et le catalogue ne le repropose pas. Trois planches, dont la photo d'une étagère déjà rangée | N-15, N-07 |
| 23 | L'outil « Premiers pas » disait « Bienvenue, ton mur est vide » à un compte qui y revenait avec ses objets, et montrait le compte de Nico quand Camille l'ouvrait depuis la palette | Le même outil a deux têtes : l'accueil d'un compte neuf, et « Ajouter une étagère entière » pour un compte qui a déjà des objets | N-15 |
| 24 | Les chiffres de Nico ne se suivaient pas : 23 objets ajoutés, 11 sur son mur, 38 dans la liste des comptes | Un seul jeu de chiffres : 16 cochés, 19 venus de la photo, 35 sur son mur, à son profil et dans la liste des comptes | méthode |
| 25 | Sur le mur, le tome d'une série tombait parfois à côté de la jaquette de sa série : on croit à un doublon. L'œil ne l'avait pas vu ; une mesure l'a trouvé dans cinq des six formats essayés | Deux tuiles d'une même œuvre ne se touchent jamais : un tome se place à une demi-longueur de mur de sa série, et une série qui porte une grande tuile n'a pas de tuile de tome. Mesuré ensuite : aucune paire, sur quatre états et cinq largeurs | A-24 |

**La leçon.** La plupart de ces lignes sont des écarts entre deux écrans, ou entre un texte et un écran : un chiffre, un nom, une promesse non tenue ailleurs. Aucun ne se voyait en regardant un écran seul. C'est le scénario, joué de la première planche à la dernière, qui les montre. Et ce que l'œil ne voit pas se mesure : la dernière ligne vient d'un script, pas d'une relecture.

## Les risques

| Risque | Pourquoi il est réel | Ce qui le réduit |
|---|---|---|
| **Les prix manquent** | 2 objets sur 96 ont un prix dans la copie vue | Mesurer ce que les sources donnent avant la phase 1 ; question R4 (un prix par série) ; A-28 : en dessous de 80 % couverts, le chiffre devient une phrase |
| **Les sorties sont fausses ou absentes** | La frise n'a jamais été vue avec des données | Mesurer sur la vraie collection ; l'état « source en panne » est dessiné |
| **L'intention est mal devinée** | Une série mal rangée sort des achats sans bruit | Montrer les listes des deux côtés avant d'activer (question R3) ; « Telles quelles » reste visible, replié, en bas d'À acheter |
| **La surprise d'un cadeau ne tient qu'à la bonne foi** | Déconnecté, le propriétaire peut ouvrir son lien public et voir ce qui est pris | À trancher : l'accepter et le dire, ou ne montrer « réservé » qu'après avoir donné un prénom. Non dessiné |
| **Le catalogue commun parle en creux** | Avec deux comptes, « pas chez toi » veut dire « chez l'autre » | La page Catalogue d'aujourd'hui montre déjà le catalogue commun (lu dans l'audit, pas revérifié) : la cible ne révèle rien de plus, mais le met en avant. Le dire à l'invitation ; question R10 |
| **Le mur plein coûte cher à afficher** | 31 titres dans les maquettes ; rien n'a été mesuré à 1 200 objets | Le réglage proposé (120 tuiles tirées chaque jour) ; la mesure prévue en phase 1 |
| **Des jaquettes manquent** | Le jeu d'essai a 41 belles jaquettes ; l'app d'aujourd'hui montre des tuiles sans image | Le secours d'image est dans le kit (le titre sur la couleur de la catégorie), mais aucune planche ne montre un mur où un tiers des images manquent |
| **La palette glisse vers l'assistant** | Deux essais déjà retirés | Une liste fermée de questions, écrite avant de coder |
| **Les habitudes cassent** | Statistiques, classements et Catalogue changent de place | Les anciennes adresses redirigent (non écrit) ; chaque phase laisse l'app cohérente |
| **Firefox** | Verre, flou, couleurs animées : vus dans Chromium seulement | Un essai dans le navigateur du propriétaire en phase 1 |

## Les limites voulues

La cible ne règle pas, et ne prétend pas régler :

- **Le suivi de lecture, les prêts, la revente, le rangement** : reportés, tant qu'aucun besoin n'est exprimé (voir le [journal](02-journal-des-evolutions.md)).
- **Être prévenu** : seul le compteur de l'onglet Sorties est dessiné. Aucune notification.
- **Les listes de classement personnelles** : non dessinées (question R8).
- **Le mot de passe oublié** : l'écran de connexion n'est pas dans les maquettes ; A-02 reste une fiche.
- **Le formulaire d'une catégorie** : garde son adresse, n'est pas redessiné.
- **Un compte qui change de responsable** est dessiné ; **une installation sans responsable** ne l'est pas.

## Adoption

| Qui | Ce qui l'aide | Ce qui peut la freiner |
|---|---|---|
| **Toi**, qui connais l'app | Le mur reste ; les cinq destinations restent ; les adresses gardées ne changent pas de nom | Trois choses changent de place d'un coup (phase 3). À livrer avec un écran « ce qui a bougé », non dessiné |
| **Un proche qui arrive** | Cocher ce qu'on a parmi ce que l'installation connaît | « Dix minutes » est une hypothèse. Personne d'autre que l'auteur n'a vu ces écrans |
| **Un visiteur** | Ni compte ni adresse | Le prénom est visible des autres visiteurs : c'est dit, mais c'est un choix |

**Le premier essai utile** : montrer la galerie à une personne qui n'a jamais vu l'app, et lui demander de dire ce que fait chaque écran du scénario « Nico arrive » avant de lire la phrase.

## Effort

Les phases de la [feuille de route](../12-feuille-de-route.md), en lots estimés (aucune estimation n'a été vérifiée par un essai) :

| Phase | Lots | Ce qu'on a si on s'arrête là |
|---|---|---|
| 0 - Remettre d'aplomb | 8 à 11 | Un dépôt qui se construit, plus un chiffre faux en grand |
| 1 - « Le prochain » | 12 à 18 | La boucle de la semaine : le gain le plus fort de la cible |
| 2 - « Choisir, puis agir » | 15 à 20 | Une seule façon d'agir, une fiche juste |
| 3 - « Un champ » | 17 à 23 | Quatorze adresses, la palette |
| 4 - « Dehors » | 8 à 12 | En boutique |
| 5 - « Arriver et partager » | 20 à 28 | Les proches |
| **Total** | **80 à 112** | |

Le projet en est au lot 246. **La cible entière pèse donc entre un tiers et près de la moitié de tout ce qui a été fait.** Ce n'est pas un chantier à lancer d'un bloc.

Ce que ce poids conseille :

- **Les phases 0 et 1 font 20 à 29 lots et portent l'essentiel de la valeur.** Elles ne demandent aucun écran nouveau : l'Accueil, les Sorties et À acheter existent.
- **La phase 3 est la plus risquée** (elle déplace) et la moins urgente. Elle peut attendre que les phases 1 et 2 aient été vécues.
- **La phase 5 est la plus longue pour l'usage le plus rare.** Elle ne se justifie que si un proche arrive vraiment.

## Ce que cette évaluation ne peut pas dire

- **Rien n'a été essayé par quelqu'un d'autre que l'auteur.** Ni le propriétaire, ni un proche, ni un visiteur.
- **Rien n'a été vu avec la vraie collection.** Les maquettes montrent 41 œuvres choisies ; la copie des données a servi à voir l'app d'aujourd'hui, pas la cible.
- **Rien n'a été vu sur un vrai téléphone, ni dans Firefox.** Les planches « téléphone » sont des fenêtres de 390 × 844 dans Chromium.
- **Aucun lecteur d'écran, aucun zoom du texte à 200 %.**
- **Les temps** (« dix minutes », « deux minutes », « une seconde ») sont des intentions de conception, pas des mesures.
- **Le nombre de lots** de chaque phase est une estimation tirée de l'échelle de l'audit.
- **L'usage réel** n'est toujours mesuré nulle part : quel moment revient le plus souvent reste une hypothèse.
