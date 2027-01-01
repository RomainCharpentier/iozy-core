# 14 - Questions ouvertes

Les décisions qui te reviennent. Elles sont classées par poids : les premières changent l'ordre de tout le reste.

Pour chacune : la question, pourquoi elle compte, les réponses possibles, et ce que je recommande.

**Quand tu tranches**, note la date et la réponse sous la question. Au lot suivant, la question passe dans « Décisions prises », en bas du fichier.

**Révisé le 2026-12-04.** La révision ajoute onze questions (R1 à R11) et sept réglages. Elle propose aussi une réponse à plusieurs questions de la v1 : une ligne « Révision » le dit sous chacune. Aucune de ces réponses n'est une décision : elles attendent la tienne.

---

## Les questions de la révision

Classées par la phase qu'elles bloquent ([12](12-feuille-de-route.md)). Les maquettes citées s'ouvrent depuis la [galerie](maquettes/index.html).

### R1 - Le sélecteur d'apps : sa suppression était-elle voulue ? (phase 0, F-10)

**Pourquoi ça compte.** Le commit `cd5a8d22` a supprimé `AppSwitcher.tsx`, que trois fichiers importent encore : `main` ne se construit plus. Le commit portait sur les tuiles de l'accueil ; la suppression ressemble à un accident.

| Réponse | Conséquence |
|---|---|
| **Un accident** | On restaure le fichier depuis le commit précédent. Un lot court |
| **Voulue** | On retire les trois imports et le sélecteur disparaît de la barre et de l'écran de connexion |

**Recommandation : restaurer.** Les maquettes gardent le sélecteur (« Iozy Core ⌄ ») : il mène à IozyTest. Dans les deux cas, il faut **ton accord** : c'est du code de l'app.

**Tranché le 2026-12-04 : un accident.** Le fichier est rétabli tel qu'il était, au lot 247.

### R2 - Les mots de l'intention sur une série (phase 1, A-19)

**Pourquoi ça compte.** L'état existe : « En cours », « En pause », « Abandonnée ». « En pause » désigne aussi la parution d'une série, sur la même fiche. « Abandonnée » se lit comme un reproche pour une série dont on a gardé trois tomes par choix.

| Réponse | Conséquence |
|---|---|
| **La première personne** : « Je continue », « Je fais une pause », « Je la garde telle quelle » | Les mots changent ; la parution devient « Parution en pause » |
| Garder les mots actuels | Seule la parution change de mot |

**Recommandation : la première personne.** Maquette : Fiche, état `serie`.

**Tranché le 2026-12-05 : la première personne** (« fais tout »), livrée au lot 256.

### R3 - Le seuil qui range une série dans « Telles quelles » (phase 1, A-19)

**Pourquoi ça compte.** Sans rien d'enregistré, une série est supposée continuée si tu as son dernier tome sorti ou si tu en as ajouté un depuis six mois. Trop court, le seuil cache des séries que tu suis lentement. Trop long, la liste d'achats reste longue.

**Recommandation : six mois, puis vérifier sur ta collection.** Avant de coder, compter combien de séries tombent de chaque côté pour trois, six et douze mois, et te montrer les listes. Un choix fait à la main n'est jamais recalculé.

**Tranché le 2026-12-05 : six mois.** Sur la copie (14 séries), trois mois en rangeait 4 touchées fin août (Death Note, Jujutsu Kaisen, One Punch-Man, Naruto) ; six et douze mois, aucune. Livré au lot 256.

### R4 - L'enveloppe : accepter une question de prix par série ? (phase 1, N-14)

**Pourquoi ça compte.** L'enveloppe compte au prix neuf de l'édition. Dans la copie vue, ce prix est connu pour 2 objets sur 96. Sans lui, l'enveloppe ne compte presque rien.

| Réponse | Conséquence |
|---|---|
| **Oui : une question, une fois par série** (« 7,20 € le tome ? ») | L'enveloppe marche dès le premier mois. C'est la seule saisie que la cible ajoute |
| Non : seulement ce que les sources donnent | À mesurer d'abord. Si la couverture reste faible, l'enveloppe reste une phrase (A-28) |
| Retirer le budget | Le bloc disparaît d'À acheter |

**Recommandation : oui, après avoir mesuré** ce que les sources donnent (récit N-14.7). Question liée : compter au prix neuf un objet payé moins cher te convient-il ? La règle d'août 2026 (« la valeur est le prix neuf ») dit oui.

### R5 - Faut-il un état « commandé » ? (phase 2, A-21 et A-22)

**Pourquoi ça compte.** Aujourd'hui, un exemplaire d'un tome pas encore paru **est** une précommande (lot 215) : aucun état à part. Rien ne dit « acheté en ligne, pas encore arrivé » pour un tome déjà paru.

**Recommandation : aucun état nouveau.** Garder la règle actuelle. Le geste « Je l'ai précommandé » passe dans le volet des Sorties : il n'est plus sur le premier appui. Maquette : Sorties, état `choix`.

### R6 - Sur téléphone, que fait le bouton central ? (phase 3, A-23 et N-13)

| Réponse | Conséquence |
|---|---|
| **Il ouvre la palette**, dont le premier geste est « Scanner » | Chercher à un appui, scanner à deux |
| Il ouvre le scan | Scanner à un appui ; chercher passe par le champ du haut, hors de portée du pouce |

**Recommandation : la palette.** À confirmer sur un vrai téléphone : rien ne mesure lequel des deux gestes est le plus fréquent. **Tranchée le 2026-12-14 : la palette** (le propriétaire n'avait pas de préférence ; lot 337), avec un bouton « Scanner » à côté de son champ. À revoir à l'usage.

### R7 - « Partager » peut-il quitter la capsule du téléphone ? (phase 3, A-23)

**Pourquoi ça compte.** « Partager » est un des quatre caps du produit. Sur téléphone, la capsule porte six cibles d'environ 59 px. La cible en garde cinq : « Partager » se rejoint par le profil et par la palette, en deux appuis. Sur ordinateur, rien ne change : cinq destinations dans la barre.

| Réponse | Conséquence |
|---|---|
| **Oui, sur téléphone seulement** | Cinq places, des cibles d'environ 72 px |
| Non | La capsule garde six cibles ; « Chercher » reste une cible comme les autres |

**Recommandation : oui.** On partage rarement, et rarement depuis le téléphone. C'est ton cap : à toi de dire.

**Dessiné.** Sur téléphone, une section « Partager » en tête du Profil, et le geste « Partager ma collection » dans la palette. La première version des maquettes ne donnait aucun chemin : c'est le scénario « Montrer à Noël », rejoué au téléphone, qui l'a montré.

### R8 - Où vont les listes de classement personnelles ? (phase 3, A-26)

**Pourquoi ça compte.** La vue Classement de Collection remplace trois écrans. Les maquettes couvrent le classement général par catégorie. Les listes personnelles (`/tier-lists/:id`) ne sont pas dessinées.

| Réponse | Conséquence |
|---|---|
| **Un sélecteur dans la vue Classement** (« Général », puis tes listes) | Une vue, plusieurs listes |
| Les fondre dans les étiquettes personnelles (N-11) | Un seul outil pour ranger à sa façon ; plus de travail |
| Les retirer | Si elles ne servent pas |

**Recommandation : le sélecteur.** À confirmer par un fait : combien de listes personnelles existent, et servent-elles ? Fait mesuré le 2026-12-14 : deux listes, huit œuvres, un seul compte, créées le 2026-10-14. **Tranchée le 2026-12-14 : on les garde** (le propriétaire n'avait pas de préférence ; les retirer perdait ses classements), une pastille par liste dans la vue Classement (lot 340).

### R9 - Qui peut inviter ? (phase 5, A-27)

Aujourd'hui, un code d'invitation commun, réglé par le responsable de l'installation.

**Recommandation : le responsable seul, par un lien nominatif à usage unique** (récit 6.21). Maquette : Administration, état `invitation`.

### R10 - Un compte neuf voit-il tout le catalogue commun ? (phase 5, N-15)

**Pourquoi ça compte.** « Premiers pas » propose de cocher ce qu'on a parmi ce que l'installation connaît. On y voit les œuvres, jamais qui les possède. Mais le catalogue dit, en creux, ce que les autres collectionnent.

**Tranché au lot 381 : oui, sans jamais dire qui.** Un compte de visite voyait déjà tout le catalogue ; un membre n'y voit rien de plus.

**Une limite à connaître.** Avec deux comptes seulement, une œuvre du catalogue qui n'est pas chez toi est chez l'autre : le « sans dire qui » ne protège qu'à partir de trois comptes. Les maquettes n'y changent rien ; c'est à dire aux comptes concernés.

### R11 - La surprise d'un cadeau repose-t-elle sur la bonne foi ? (phase 5, A-12)

**Pourquoi ça compte.** Un visiteur réserve une envie avec un prénom, sans compte. Les autres visiteurs voient ce prénom. La personne qui partage ne voit ni qui, ni quoi : seulement « 2 réservés ». Mais rien ne l'empêche d'ouvrir son propre lien, comme un visiteur.

| Réponse | Conséquence |
|---|---|
| **La bonne foi** | Rien à construire de plus. La page le dit en une phrase |
| Un lien différent pour les visiteurs et pour soi | Une seconde adresse à tenir, et un oubli possible |
| Cacher aussi les prénoms aux visiteurs | Deux proches ne savent plus qui s'occupe de quoi |

**Recommandation : la bonne foi.** C'est une liste entre proches. Maquettes : Page publique, états `prenom` et `reserve` ; Partager, état `cadeaux`.

**Décidé le 2026-12-16 (lot 382)** : entre amis acceptés, avec un compte. Les amis voient qui offre quoi ; le propriétaire de la liste ne reçoit rien, et son propre lien ne le lui montre pas.

### Les réglages

Ils ne bloquent rien. Une valeur est proposée ; dis-le si tu en veux une autre.

| Réglage | Proposition | Valeur proposée |
|---|---|---|
| La part couverte au-dessous de laquelle un chiffre ne s'affiche plus en grand | A-28 | 80 % |
| Le nombre de tuiles du mur au-delà de deux cents objets | A-24 | 120, tirées chaque jour, puis « Voir toute la collection » |
| Le temps d'affichage du message et de son « Annuler » | A-22 | 6 secondes ; le geste se défait ensuite depuis le journal (N-10) |
| La place des réglages rares de la fiche (changer d'édition, fusionner) | A-20 | Derrière « Corriger », sur la page |
| Le nombre d'analyses d'annonce gardées | A-25 | Toutes ; les dix dernières visibles |
| Le nombre de tuiles sous lequel le mur passe à cinq colonnes | A-24 | Trente tuiles |
| Ce que fait un ajout en nombre d'un objet déjà chez toi | N-15, N-07 | Il ne l'ajoute pas, et le dit (« déjà chez toi »). Un second exemplaire s'ajoute à la main, depuis la fiche |

---

## Les quatre qui fixaient l'ordre de la v1

### Q1 - L'installation sert-elle plusieurs personnes ?

**Pourquoi ça compte.** Six propositions en dépendent (F-01, F-03, F-07, A-02, D-06, N-07). Si oui, trois d'entre elles sont critiques. Si non, elles peuvent attendre.

| Réponse | Conséquence |
|---|---|
| **Oui, aujourd'hui** | F-01 et F-03 passent en tout premier. A-02 remonte en phase 1 |
| **Bientôt** (un proche va s'y mettre) | Pareil, avec N-07 (import) en plus : c'est ce qui lui permettra d'arriver |
| **Non, moi seul** | Ces six propositions descendent en P2. À se demander alors : faut-il garder le multi-comptes ? |

**Recommandation.** Réponds d'après les faits : combien de comptes existent, et lesquels ont servi ce mois-ci ? L'écran des comptes le montre.

**Décision du 2026-12-03 : oui, plusieurs personnes s'en servent.** F-01 et F-03 sont critiques sans condition. A-02 et F-07 remontent en phase 1. F-06 passe en P1. D-06 devient une vraie piste.

### Q2 - Quelle place ont les jeux vidéo et de société chez toi ?

**Pourquoi ça compte.** Le manga a 19 600 lignes de code, les jeux environ 1 900 chacun. Quatre propositions visent à combler l'écart (A-10, N-06, N-08, D-04). Elles ne valent le travail que si tu collectionnes vraiment des jeux.

| Réponse | Conséquence |
|---|---|
| **Autant que le manga** | Ces quatre propositions remontent. N-08 (codes appris) devient P1 |
| **Un peu** | N-08 seulement : pouvoir scanner |
| **Presque pas** | Tout reste en bas. Le produit s'assume « manga d'abord » |

### Q3 - Est-ce que tu veux suivre ce que tu lis ?

**Pourquoi ça compte.** N-05 est proposé en P1 parce que c'est un standard et une promesse d'origine du modèle. Mais c'est une saisie de plus chaque soir. Si tu ne le feras pas, c'est du travail perdu, comme les prêts en août.

**Recommandation.** Essaie une semaine sur papier : note chaque soir ce que tu as lu. Si tu tiens, N-05 vaut son prix.

**Révision (2026-12-04).** Tu as retiré « À lire » avant l'audit. La révision le lit comme un « non » et propose de refuser N-05. **À confirmer.**

### Q4 - Prêtes-tu ? Revends-tu ?

**Pourquoi ça compte.** N-02 (prêts) et D-05 (revente) ont été écartés ou jamais ouverts. Ils ne valent que pour un usage réel.

**Révision (2026-12-04).** Les deux sont reportées, avec tout ce qui demande de décrire chaque exemplaire. La question reste ouverte : un « oui » les ferait revenir.

---

## Les décisions de produit

### Q5 - Le budget : le finir ou le retirer ?

Le bloc existe et tourne à vide (aucun prix n'est saisi). Deux issues cohérentes : N-03 (le finir) ou le retirer.

**Recommandation : le finir.** Il ouvre le plan d'achat (D-01) et enrichit le bilan.

**Révision (2026-12-04).** Toujours « le finir », mais sans saisie : N-14 remplace N-03. Voir R4.

### Q6 - L'accueil : le geler ?

Cinq formes en cinq semaines. Proposition : corriger le geste (A-04), puis ne plus y toucher pendant trois mois.

**Recommandation : oui.**

**Révision (2026-12-04).** Recommandation retirée. Tu as fixé la forme de l'accueil le 2026-11-12 (un mur toujours plein, « un peu de tout », dans un ordre tiré au hasard), et l'accueil actuel ne la tient pas encore. A-24 la dessine. Le gel vaudra **après**.

### Q7 - « Partager » dans la barre, ou « Moi » ?

Voir [08](08-decisions-a-revoir.md), point 4. Demande des planches.

**Recommandation : « Moi »**, si N-05 est accepté. Sinon, garder la barre et ajouter des liens.

**Révision (2026-12-04).** Garder « Partager ». A-06 est refusée : les classements et les chiffres deviennent des vues de Collection (A-26). Voir R7 pour le téléphone.

### Q8 - Découvrir : le rebrancher ou le retirer ?

Le serveur l'alimente pour trois univers ; aucun écran ne l'appelle. Les idées de l'accueil font un travail voisin par IA.

| Option | Sens |
|---|---|
| Retirer | Moins de code. L'accueil garde ses idées par IA |
| En faire la source des idées de l'accueil | Gratuit, sans IA, cohérent avec « le calculé d'abord » |

**Recommandation : la seconde.** L'IA ne servirait plus qu'en complément.

### Q9 - L'assistant : un troisième essai ?

Un assistant à question libre a été livré puis retiré en novembre. Il reste deux questions écrites d'avance.

**Recommandation.** Pas avant la phase 8. Et sous la forme de D-07 : des réponses calculées, l'IA seulement pour comprendre la phrase.

**Révision (2026-12-04).** Non. Deux essais ont été retirés. La palette (N-13) donne des réponses calculées, sans conversation ni personnage.

### Q10 - Les types personnalisés : les laisser minces ?

Voir [08](08-decisions-a-revoir.md), point 8. Dépend de ce que tu collectionnes d'autre.

**Question à te poser** : y a-t-il une collection que tu tiens ailleurs (livres, BD, films, vinyles, figurines) et que tu aimerais avoir ici ?

**Révision (2027-01-01).** L'ordre proposé est dans [17](17-strategie-catalogue.md) : réparer l'existant, puis la BD, puis les cartes Pokémon.

### Q11 - Les notifications : jusqu'où ?

| Niveau | Effort | Limite |
|---|---|---|
| Résumé de la semaine dans l'app | Court | Il faut ouvrir l'app |
| Notification sur l'app installée | Long | Sur iPhone, seulement si l'app est sur l'écran d'accueil |
| Message vers un service au choix | Moyen | Un réglage de plus |

**Recommandation.** Commencer par le résumé. Décider de la suite après un mois d'usage.

**Révision (2026-12-04).** Le premier pas est plus petit encore : le compteur de l'onglet Sorties et le chiffre de l'accueil (A-21). La notification vient ensuite, si le compteur ne suffit pas.

### Q12 - Les photos partent chez Google : est-ce acceptable pour un proche ?

La lecture des photos passe par Gemini. C'est dit dans les documents, sur clic seulement. Pour un compte invité, faut-il un avertissement à la première utilisation ?

**Recommandation : oui**, une fois, en une phrase.

---

## Les décisions techniques

### Q13 - La sauvegarde : dans la pile, ou confiée au NAS ?

| Option | Pour | Contre |
|---|---|---|
| Un service de la pile | Marche partout, visible dans l'app | Un conteneur de plus |
| L'outil de sauvegarde du NAS | Rien à ajouter | Dépend du NAS ; invisible de l'app |

**Recommandation : dans la pile**, et la date remonte dans la page de santé. Dans les deux cas, **essayer une restauration**.

### Q14 - Les mises à jour automatiques : les garder ?

Aujourd'hui : dernière image tirée toutes les cinq minutes, sans filet.

**Recommandation : les garder**, avec sauvegarde avant migration et contrôle de santé. Sinon, passer à une mise à jour manuelle.

### Q15 - Le dossier `infra/` : le commiter ?

Il n'est pas suivi par git. Son README dit « dépôt privé », alors que `CLAUDE.md` dit le dépôt public. À relire avant de l'ajouter : rien d'une installation précise ne doit y figurer.

### Q16 - L'écriture hors ligne : jusqu'où ?

A-07 propose de mettre en attente les **ajouts** seulement. Les autres écritures (corriger, supprimer) resteraient en ligne.

**Recommandation : ajouts seulement.** C'est ce dont on a besoin en brocante, et c'est ce qui se fusionne sans conflit.

---

## Ce que je n'ai pas pu savoir

Ces points changeraient certaines recommandations. Tu es le seul à pouvoir y répondre.

1. **Qui se sert de l'app, et à quelle fréquence ?** Rien ne le mesure.
2. **Sur quel appareil surtout ?** Le journal dit que le scan et l'installation n'ont jamais été essayés sur un vrai iPhone.
3. **Quels écrans ouvres-tu vraiment ?** Statistiques, Classements, Partager : leur place dépend de la réponse.
4. **Combien de fois as-tu utilisé l'analyse d'annonce ?** C'est la fonction la plus originale. Si elle sert souvent, la boucle d'achat (A-11, D-03, D-05) remonte.
5. **As-tu déjà perdu des données ou eu peur d'en perdre ?**
6. **Le but est-il seulement de s'en servir, ou aussi le plaisir de construire ?** Les deux sont légitimes. Mais la réponse change la règle « deux lots de fond pour un de surface ». *Révision : cette règle est retirée. Ta règle, notée avant l'audit, est « la moitié des lots doivent se voir » ; la feuille de route v2 la suit.*
7. **Combien d'éditions portent un prix neuf ?** Vu sur la copie : 2 objets sur 96. Ce que les sources de métadonnées savent donner n'a pas été mesuré. C'est ce qui décide de la forme de l'enveloppe (R4).
8. **Les listes de classement personnelles servent-elles ?** (R8)

**Proposition liée (F-09)** : une trace d'usage **locale et privée** (combien de fois chaque écran est ouvert, par semaine), visible du seul administrateur, sans rien envoyer nulle part. Elle répondrait aux questions 1 à 4 par des faits.

---

## Décisions prises

| Date | Question | Décision | Raison |
|---|---|---|---|
| 2026-12-03 | Q1 - L'installation sert-elle plusieurs personnes ? | Oui | Réponse du propriétaire. Le multi-comptes est assumé et doit être fini (option A du point 1 de [08](08-decisions-a-revoir.md)) |
