# Scénarios

Huit moments réels, chacun raconté en une suite de planches. Un scénario sert à deux choses : montrer que la cible tient **d'un écran à l'autre**, et faire apparaître ce qu'un écran seul cache. La plupart des défauts trouvés en relisant les maquettes l'ont été ici (voir l'[évaluation](../revision/03-evaluation-de-la-cible.md)).

**Pour les voir** : ouvre [`maquettes/index.html`](../maquettes/index.html) dans un navigateur, section « Huit moments réels ». Chaque lien « Dérouler » ci-dessous ouvre le scénario à sa première planche ; les flèches du clavier passent à la suivante. Les images ne sont pas dans le dépôt : elles se régénèrent d'une commande (voir [`maquettes/LISEZMOI.md`](../maquettes/LISEZMOI.md)).

Les phrases de chaque étape viennent du fichier `maquettes/kit/planches.js` : c'est lui que lit la galerie.

## Les personnes

Toutes sont inventées, comme leurs collections.

| Qui | Sa place | Ce qu'elle a | Son appareil |
|---|---|---|---|
| **Camille** (elle) | Tient l'installation depuis mars 2024 | 145 objets : 131 tomes de 17 séries de mangas, 8 jeux vidéo, 6 jeux de société. 5 envies. Une enveloppe de 60 € par mois | L'ordinateur d'abord ; le téléphone en boutique |
| **Léa** (elle) | Un compte de l'installation | 212 objets | N'apparaît que dans la liste des comptes |
| **Nico** (il) | Un compte arrivé début novembre 2026 | Une étagère pleine chez lui, un mur vide dans l'app | Ordinateur |
| **Inès** (elle) | Une proche de Camille, **sans compte** | — | Téléphone |

Le jour du jeu d'essai est le **jeudi 3 décembre 2026**.

Les pronoms sont ceux des personnages, posés ici pour raconter. **L'app, elle, ne connaît pas le genre de ses comptes** : aucun écran n'écrit « il » ou « elle » pour parler de quelqu'un, il écrit son pseudo.

## Comment lire un scénario

- **Aujourd'hui** dit ce que ce moment coûte dans l'app actuelle. **Vu** : constaté à l'écran pour la révision. **Lu** : tiré du code ou de l'audit.
- La colonne **Sert** nomme la proposition que l'étape met en œuvre ([11 - Priorités](../11-priorites.md)).
- **Ce que le scénario ne prouve pas** est à lire avant de conclure : une maquette montre une intention, pas un résultat.

---

## 1. Deux sorties cette semaine

**Qui** : Camille. **Quand** : un jeudi soir, sur l'ordinateur, deux minutes. **Pour** : savoir ce qui est sorti, l'acheter, le ranger.

**Aujourd'hui.** L'accueil titre « 378 tomes à acheter pour finir 14 séries ». L'écran Sorties dit « Rien d'annoncé » alors que deux tomes de séries suivies sont parus et absents (**vu**). Toucher une sortie écrit aussitôt une précommande, sans retour (**lu**).

[Dérouler les six planches](../maquettes/index.html#parcours=sorties&etape=1)

| # | Planche | Ce qui se passe | Sert |
|---|---|---|---|
| 1 | `accueil-normal` | L'accueil dit le chiffre de la semaine : deux sorties l'attendent. | A-24 |
| 2 | `accueil-volet` | Un appui sur la grande tuile ouvre le volet : le tome 14 de Frieren, son prix, un seul geste plein. | A-22 |
| 3 | `sorties-sorti` | Dans Sorties, ce qui est sorti sans être chez elle reste là, en tirets, tant qu'elle ne l'a pas. | A-21 |
| 4 | `palette-question` | Le lendemain, tome en main : « frieren 14 », Entrée. Le tome est ajouté sans ouvrir la fiche. | N-13 |
| 5 | `acheter-achete` | L'enveloppe de décembre s'est mise à jour seule, au prix neuf. Le message offre d'annuler. | N-14, N-10 |
| 6 | `accueil-calme` | La semaine suivante est calme : l'accueil montre le mur, et la prochaine date. | A-24 |

**Ce que le scénario ne prouve pas.** Que les sources de sorties donnent des dates justes : la frise n'a jamais été vue avec de vraies données. Que le prix neuf soit connu : sans lui, l'étape 5 ne compte rien.

---

## 2. Le début du mois

**Qui** : Camille. **Quand** : début décembre, dix minutes, avant de passer commande. **Pour** : décider quoi acheter ce mois-ci sans dépasser ce qu'elle s'est donné.

**Aujourd'hui.** « À acheter » montre 18 lignes, dont « Kingdom, tomes 3 à 77 : il t'en manque 75 », avec le même bouton « Je l'ai » sur chacune. Le budget affiche « Dépensé en décembre 0,00 € » sur toute la hauteur de la page : plus aucun écran ne saisit de prix (**vu**).

[Dérouler les six planches](../maquettes/index.html#parcours=mois&etape=1)

| # | Planche | Ce qui se passe | Sert |
|---|---|---|---|
| 1 | `acheter-normal` | La liste montre le prochain tome de chaque série suivie, pas les seize qui manquent. | A-19 |
| 2 | `acheter-selection` | Elle coche trois lignes : la barre dit le total, et ce qu'il restera. | A-22, N-14 |
| 3 | `acheter-depasse` | Un tome de plus et le choix dépasse : l'app le dit, sans rien bloquer. | N-14 |
| 4 | `acheter-reglage` | L'enveloppe se règle depuis le même écran : quatre montants courants, ou le sien. Un repère, pas une limite. | N-14 |
| 5 | `acheter-sans-enveloppe` | Sans enveloppe, la même liste donne seulement le total de ce qui est coché. | N-14 |
| 6 | `fiche-serie` | Une série qu'elle ne veut plus suivre : « En pause » sur sa fiche, et elle quitte la liste. | A-19, A-20 |

**Ce que le scénario ne prouve pas.** Que l'app devine bien quelles séries Camille continue : la règle de départ (six mois) n'a été comptée sur aucune collection. Que les prix soient là : dans la copie vue, 2 objets sur 96 en ont un.

---

## 3. Samedi en boutique

**Qui** : Camille. **Quand** : debout devant un rayon, le téléphone dans une main. **Pour** : savoir en une seconde si elle a déjà le tome qu'elle tient.

**Aujourd'hui.** Quatre appuis avant de viser un code. Le menu dit « Déjà connu d'IozyCore », pas « tu l'as déjà » : l'information n'arrive qu'après l'ajout, qui crée un second exemplaire. Le scan ne marche pas sans réseau, et ne connaît que les livres (**lu**).

[Dérouler les sept planches](../maquettes/index.html#parcours=boutique&etape=1)

| # | Planche | Ce qui se passe | Sert |
|---|---|---|---|
| 1 | `boutique-pret-mobile` | Le bouton central, puis « Scanner » : deux appuis avant de viser, contre quatre aujourd'hui. | A-23, A-07 |
| 2 | `boutique-tu-las-mobile` | Premier code : « Tu l'as. » La réponse se lit à bout de bras. | A-07 |
| 3 | `boutique-il-te-manque-mobile` | Deuxième code : « Il te manque », c'est le prochain, 7,99 €. Elle le prend. | A-07, A-19 |
| 4 | `boutique-inconnu-mobile` | Un code que personne ne connaît : chercher par le titre, ou créer la fiche. | N-08 |
| 5 | `boutique-hors-ligne-mobile` | Au sous-sol, plus de réseau : la copie de poche répond, et le dit. | A-07 |
| 6 | `boutique-panier-mobile` | En caisse : trois objets, 23,59 €, ce qu'il restera sur l'enveloppe. | A-07, N-14 |
| 7 | `boutique-fin-mobile` | Un geste ajoute tout. Cinq doublons évités ; l'ajout s'annule d'un appui. | A-22, N-10 |

**Ce que le scénario ne prouve pas.** Rien n'a été tenu dans une main : ce sont des fenêtres de 390 × 844 sur un ordinateur. La lecture d'un code par la caméra, la lumière d'une boutique, le temps de réponse sans réseau : non essayés. Le raccourci qui ouvrirait ce mode en un appui (N-12) n'est pas dessiné.

---

## 4. Un lot d'occasion

**Qui** : Camille. **Quand** : une annonce vue le soir : douze tomes pour 40 €. **Pour** : savoir si le lot vaut le coup pour elle, pas en général.

**Aujourd'hui.** Douze champs à remplir. L'outil est un tiroir posé sur une page, atteint par deux adresses. Après l'achat, rien : il faut ajouter chaque tome à la main (**lu** et **vu**).

[Dérouler les six planches](../maquettes/index.html#parcours=occasion&etape=1)

| # | Planche | Ce qui se passe | Sert |
|---|---|---|---|
| 1 | `analyse-coller` | Elle colle le texte de l'annonce. Une page, une adresse. | A-25, A-11 |
| 2 | `analyse-lecture` | La lecture se fait en étapes ; elle peut quitter, le travail continue. | A-25 |
| 3 | `analyse-verdict` | Trois réponses : neuf tomes lui manquent, 4,44 € le tome utile, trois points à vérifier. | A-11 |
| 4 | `analyse-erreur` | Si l'IA ne répond pas, elle coche les tomes elle-même : le calcul reste le même. | A-25 |
| 5 | `analyse-achete` | « Je l'ai acheté » : les tomes s'ajoutent, la somme entre dans l'enveloppe. | A-11, N-14 |
| 6 | `analyse-reprise` | Une analyse gardée se retrouve en bas de la même page. | A-25 |

**Ce que le scénario ne prouve pas.** Que l'IA lise juste une vraie annonce : l'annonce de la maquette est écrite pour être lisible. Que le prix d'occasion « constaté » existe : il vient des annonces déjà analysées, donc il est vide au début.

---

## 5. Nico arrive

**Qui** : Camille, puis Nico. **Quand** : début novembre : Camille invite Nico, qui a déjà une étagère pleine. **Pour** : qu'un compte neuf ait son mur en dix minutes, sans rien taper.

**Aujourd'hui.** Un code d'invitation commun à tous. Le compte vide dit « Utilise l'onglet "Catalogue" », qui n'existe pas, et montre des filtres pour une collection vide (**vu**). Pour arriver avec une collection : une photo d'étagère (mangas seulement) ou une saisie titre par titre (**lu**).

[Dérouler les sept planches](../maquettes/index.html#parcours=nico&etape=1)

| # | Planche | Ce qui se passe | Sert |
|---|---|---|---|
| 1 | `administration-invitation` | Camille crée une invitation : un lien à usage unique, qu'elle envoie elle-même. | A-27 |
| 2 | `accueil-vide` | Nico arrive sur un mur vide, avec trois portes et le catalogue de l'installation dessous. | N-15, A-24 |
| 3 | `premiers-pas-coche` | Il coche ce qu'il a aussi : douze jaquettes, une barre, un geste. | N-15, A-22 |
| 4 | `premiers-pas-serie` | Pour une série, une question : lesquels ? Il touche un tome, ou glisse de l'un à l'autre. La barre compte : 16 objets. | N-15 |
| 5 | `premiers-pas-photo-deja` | Pour le reste, une photo de l'étagère : 23 dos lus. Quatre sont déjà chez lui : l'app les met à part. | N-07, N-15 |
| 6 | `premiers-pas-fait-deja` | Le bilan : 19 objets ajoutés, rien laissé de côté, et quatre qui étaient déjà là. | N-07 |
| 7 | `accueil-peu` | Son accueil : 35 objets, donc de grandes tuiles. Le mur est déjà plein. | A-24 |

**Les chiffres se suivent** : 16 objets cochés, puis 19 venus de la photo, 35 sur son mur. Les quatre tomes de Death Note que la photo relit étaient déjà cochés : ils ne sont pas ajoutés deux fois. C'est en rejouant ce scénario que la règle est apparue ; la première version de la photo les aurait comptés une seconde fois.

**Ce que le scénario ne prouve pas.** « Dix minutes » est une intention : personne n'a essayé. Reconnaître qu'un dos lu sur une photo est déjà dans la collection suppose que la lecture donne le bon titre et le bon numéro : non mesuré. Le catalogue de l'installation dit, en creux, ce que les autres collectionnent : avec deux comptes seulement, « pas chez toi » veut dire « chez l'autre » (question R10). La lecture d'une photo d'étagère n'existe aujourd'hui que pour les mangas.

---

## 6. Montrer à Noël

**Qui** : Camille, puis Inès (sans compte). **Quand** : début décembre : on lui demande ce qu'elle veut. **Pour** : recevoir ce qu'elle veut vraiment, sans doublon et sans gâcher la surprise.

**Aujourd'hui.** Un lien de cadeaux existe, valable 30 jours. Personne ne peut y réserver : deux proches peuvent offrir la même chose (**lu**).

[Dérouler les six planches](../maquettes/index.html#parcours=noel&etape=1)

| # | Planche | Ce qui se passe | Sert |
|---|---|---|---|
| 1 | `partager-ouvert` | Camille ouvre son lien et voit exactement ce que verront ses visiteurs. | A-12 |
| 2 | `partager-cadeaux` | Elle allume la liste de cadeaux. Elle saura combien sont réservés, jamais lesquels. | A-12 |
| 3 | `publique-envies-mobile` | Inès ouvre le lien sur son téléphone : cinq envies, trois encore libres. | A-12 |
| 4 | `publique-prenom-mobile` | Pour réserver : un prénom. Ni compte, ni adresse. | A-12 |
| 5 | `publique-reserve-mobile` | « C'est noté. » Les autres visiteurs voient que c'est pris. | A-12 |
| 6 | `partager-ferme` | Après les fêtes, Camille ferme le lien : il ne répond plus, sans rien effacer. | A-12 |

**Ce que le scénario ne prouve pas.** **La surprise ne tient qu'à la bonne foi** : déconnectée, Camille peut ouvrir son propre lien et voir ce qui est pris. Un prénom n'est pas une identité : n'importe qui peut libérer une réservation depuis le téléphone qui l'a faite, et seulement depuis lui (non dessiné : ce qui se passe si Inès change de téléphone).

---

## 7. Ranger un dimanche

**Qui** : Camille. **Quand** : une heure tranquille, sur l'ordinateur. **Pour** : mettre à jour, classer, corriger : la longue séance.

**Aujourd'hui.** On ne peut ni chercher ni trier dans sa propre collection : le champ cherche dans le catalogue commun. Les classements et les statistiques sont sur d'autres pages, atteintes par le profil. La fiche range ses gestes courants dans un volet et un mode Éditer (**lu**).

[Dérouler les sept planches](../maquettes/index.html#parcours=dimanche&etape=1)

| # | Planche | Ce qui se passe | Sert |
|---|---|---|---|
| 1 | `collection-normal` | Ses étagères, par catégorie. Le tiret marque le prochain tome de chaque série. | A-26, A-19 |
| 2 | `collection-selection` | Maj + clic choisit une plage de tomes ; la barre dit combien, et ce que ça coûte. | A-22 |
| 3 | `fiche-selection` | Même geste sur la fiche : trois tomes choisis, un seul bouton. | A-22, A-20 |
| 4 | `collection-classement` | Vue Classement : elle choisit une jaquette, puis un rang. Rien ne se glisse au survol. | A-26 |
| 5 | `collection-chiffres` | Le chiffre se déplie : répartition, valeur au prix neuf, ce qui est entré cette année. | A-26, A-28 |
| 6 | `fiche-corriger` | Une jaquette fausse : « Corriger la fiche », dans le volet, sans quitter la page. | A-14, F-03 |
| 7 | `collection-liste` | Vue Liste pour finir : tout trier, tout vérifier d'un coup d'œil. | A-26 |

**Ce que le scénario ne prouve pas.** Que Collection reste lisible avec la vraie collection : la planche « grande collection » (1 200 objets) est fabriquée. Les listes de classement personnelles ne sont pas dessinées (question R8).

---

## 8. Tenir l'installation

**Qui** : Camille. **Quand** : une fois par mois, ou quand quelque chose cloche. **Pour** : savoir si l'installation va bien, et quoi faire sinon.

**Aujourd'hui.** La sauvegarde de nuit existe depuis le lot 246, mais aucun écran ne dit quand elle a tourné. Cinq pages d'administration. Un mot de passe oublié se répare dans la base (**lu**).

[Dérouler les sept planches](../maquettes/index.html#parcours=responsable&etape=1)

| # | Planche | Ce qui se passe | Sert |
|---|---|---|---|
| 1 | `administration-sante` | « Tout va bien » : sept contrôles, la dernière sauvegarde, le dernier essai de restauration. | F-05, A-27 |
| 2 | `administration-attention` | Un jour, la sauvegarde n'a pas tourné depuis trois nuits : l'écran dit quoi faire. | F-05, F-02 |
| 3 | `administration-erreur` | Pire : le disque est plein et une source est tombée. Chaque point a sa cause et son geste. | F-05 |
| 4 | `administration-restauration` | Elle lance un essai de restauration : il se fait à côté, la vraie base n'est pas touchée. | F-02 |
| 5 | `administration-comptes` | Les comptes : qui est là, les invitations, et ce que chacun peut faire. | A-27 |
| 6 | `administration-fusion` | Deux fiches pour une même œuvre : elle choisit ce qui diffère, personne ne perd rien. | A-18 |
| 7 | `profil-export` | Avant de toucher à quoi que ce soit, elle exporte tout : un fichier qui se relit sans l'app. | A-13 |

**Ce que le scénario ne prouve pas.** L'essai de restauration « à côté » est une proposition : aujourd'hui la restauration est décrite dans la documentation et n'a pas été faite sur l'installation réelle. Les sept contrôles sont une liste proposée, pas un inventaire de ce que l'app sait mesurer.

---

## Ce que les huit scénarios couvrent, et ce qu'ils laissent

| Boucle | Scénarios | Écrans traversés |
|---|---|---|
| Chaque semaine | 1, 3 | Accueil, Sorties, Palette, À acheter, En boutique |
| Chaque mois | 2, 4 | À acheter, Fiche, Analyser une annonce |
| De temps en temps | 5, 6, 7, 8 | Administration, Premiers pas, Partager, Page publique, Collection, Fiche, Profil |

Les douze écrans dessinés apparaissent au moins une fois. Ne sont dans aucun scénario : le mot de passe (Profil, états `mot-de-passe`), la corbeille, la suppression d'un compte, le retrait d'un compte par qui tient l'installation, et les états de panne de l'Accueil. Ils ont chacun leur planche dans la galerie, domaine « Arriver et régler » ou « La semaine ».
