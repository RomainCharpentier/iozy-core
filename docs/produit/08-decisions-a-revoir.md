# 08 - Décisions à revoir

Les choix actuels qui méritent d'être rediscutés. Aucun n'est une erreur évidente : chacun avait sa raison. La question est de savoir si la raison tient encore.

Pour chaque décision : ce qui a été décidé, pourquoi, ce qui a changé, les options, et une recommandation.

---

## 1. « Plusieurs comptes » : jusqu'où ?

**La décision.** Depuis le 2026-08-29, une installation accueille plusieurs comptes. Le catalogue est commun, le reste est privé.

**Ce qui a changé.** Le cloisonnement a été bien fait pour la lecture (un filtre automatique par propriétaire, neuf tests dédiés). Mais plusieurs morceaux sont restés à l'époque d'un seul compte : unicité des envies et du classement (F-01), statistiques (F-01), suppression d'un tome (F-03), gestion du compte (A-02), quotas partagés (F-07).

| Option | Avantages | Inconvénients |
|---|---|---|
| **A. Assumer le multi-comptes** et le finir | Ouvre l'usage familial, et D-06 | Cinq chantiers (F-01, F-03, A-02, F-07, D-06) |
| **B. Revenir à une personne par installation** | Tout se simplifie. Le visiteur et le lien public suffisent pour montrer | Perd le travail fait. Un proche doit installer la sienne |
| **C. Laisser en l'état** | Aucun effort | Un second compte tombe sur des défauts incompréhensibles |

**Décision du 2026-12-03 : option A.** Plusieurs personnes utilisent l'installation. Le multi-comptes est assumé et doit être fini : F-01 et F-03 d'abord, puis A-02 et F-07.

---

## 2. Le retrait des prêts, du prix payé et de la note d'exemplaire

**La décision.** Août 2026 : retirés parce que personne ne saisissait rien et que les écrans étaient orphelins. Règle retenue : « ajouter tient en un clic ».

**Ce qui a changé.** En novembre, le budget du mois est revenu, et il a besoin du prix payé. Le résultat : un bloc affiché qui ne peut pas se remplir. Par ailleurs, vendre et perdre ont perdu leur seul écran avec l'app iOS.

| Option | Avantages | Inconvénients |
|---|---|---|
| **A. Rendre sa vie à l'exemplaire**, en gardant l'ajout en un clic (A-01) | Débloque budget, valeur, revente, rangement, prêt | Un écran de plus, facultatif |
| **B. Retirer aussi le budget et les routes de vente** | Cohérent avec le choix d'août | L'app reste un catalogue de cases cochées |

**Recommandation : A.** La raison d'août était juste (« personne ne saisit »). Elle se traite en rendant la saisie facultative et presque gratuite (prix pré-rempli dans le toast), pas en l'interdisant.

---

## 3. Le catalogue commun modifiable par tous

**La décision.** Tout compte corrige et supprime les œuvres communes. Seuls les tags, les catégories et les éditions de référence sont réservés à l'administrateur.

**Ce qui pose question.** La frontière est étrange : un invité ne peut pas créer un tag, mais il peut supprimer une œuvre.

**Recommandation.** F-03 : correction ouverte et tracée, suppression gardée dès qu'un autre compte est lié.

---

## 4. Cinq destinations, dont « Partager »

**La décision.** La barre porte Accueil, Collection, Sorties, À acheter, Partager.

**Ce qui pose question.** Partager est un geste rare. Statistiques et Classements, plus fréquents, sont en bas du profil. Et rien ne parle de lire ou de jouer.

| Option | Avantages | Inconvénients |
|---|---|---|
| **A. Remplacer « Partager » par « Moi »** (lecture, classements, statistiques, bilan, partage) | Donne une place à ce que je vis, pas seulement à ce que j'achète | Encore un changement de barre |
| **B. Garder la barre, ajouter des liens** | Rien ne bouge | Ne règle pas le fond |

**Recommandation : A**, en une seule fois, en même temps que N-05. La barre a déjà changé six fois : ce changement doit être le dernier avant longtemps.

---

## 5. L'accueil en mur de jaquettes

**La décision.** Un mur de ce qui bouge, où un appui retourne la tuile.

**Ce qui pose question.** Cinq formes en cinq semaines. Le geste par défaut (retourner) n'est pas celui qu'on attend (ouvrir). La consigne à l'écran est fausse.

**Recommandation.** Garder le mur, qui est beau et propre au produit. Corriger le geste (A-04). **Geler la forme trois mois.** Le temps mis dans l'accueil est le plus visible et le moins utile du dernier trimestre.

---

## 6. L'analyse d'annonce réservée au manga, logée à moitié dans le cœur

**La décision.** La lecture d'une annonce vit dans le cœur ; l'analyse, les prix et les règles vivent dans le module manga.

**Ce qui pose question.** Le cœur héberge une fonction qu'un seul univers utilise. Dans l'autre sens, des détails du manga ont fui dans le cœur : `variant.manga_edition_id`, le format d'export, le compteur de références.

**Recommandation.** Ne rien bouger tant que D-04 (analyse pour les jeux) n'est pas décidée. Si elle l'est : remonter la partie commune dans le cœur à ce moment-là. Déplacer du code sans besoin serait du travail pour rien.

---

## 7. Le moteur générique « Entité, Variante, Expérience »

**La décision.** Dès l'origine, un modèle générique avec des attributs libres en JSON.

**Ce qui marche.** Créer un type sans code. Ajouter un univers sans toucher au schéma.

**Ce qui pose question.**
- Tout élément s'appelle « Tome N », quel que soit le type.
- Les identifiants externes (IGDB, BoardGameGeek) vivent dans le JSON, sans contrainte.
- Les champs déclarés par un type ne sont pas vérifiés.
- Le bilan cherche l'auteur dans deux clés écrites en dur (`mangaka`, `studio`).
- Les « expériences », pilier du modèle, sont presque invisibles à l'écran.

**Recommandation.** Garder le modèle, il tient. Trois retouches : un libellé d'élément par catégorie (A-10), un rôle déclaré par champ (« auteur », « date de sortie ») au lieu de clés en dur, et sortir les expériences de l'ombre (N-05).

---

## 8. Les types personnalisés sans aucune source

**La décision.** Un type créé à la main n'a ni recherche, ni code-barres, ni sorties.

**Ce qui pose question.** C'est un formulaire, pas un univers. Il sert peu.

| Option | Avantages | Inconvénients |
|---|---|---|
| **A. Laisser ainsi** | Simple | Reste un gadget |
| **B. Permettre de brancher une source à un type** (X-01) | Livres, BD, films sans écrire un module | Chantier important |
| **C. Écrire un cinquième univers** (livres et BD) | Profondeur réelle sur le voisin naturel du manga | Un module de plus à entretenir |

**Recommandation.** Attendre de savoir si tu collectionnes autre chose. Si oui, **C** pour le premier, puis **B** si un troisième arrive.

---

## 9. Tout est synchrone, tout tient dans une seule instance

**La décision.** Aucune file d'attente, aucune tâche de fond liée à un compte. Sessions, caches et freins vivent en mémoire.

**Pourquoi c'est bon.** Pour un NAS et une poignée de comptes, c'est le bon choix : rien à installer de plus.

**Ce que ça bloque.** Les notifications (N-04), les imports longs (N-07), l'écriture hors ligne (A-07).

**Recommandation.** Garder une seule instance. Ajouter **une seule** brique : une table de tâches dans la base, lue par une passe planifiée. Pas de serveur de files. Elle sert N-04, N-07 et les analyses longues.

---

## 10. Les mises à jour automatiques sur le NAS

**La décision.** Le NAS tire la dernière image toutes les cinq minutes et redémarre. Les migrations partent au démarrage.

**Ce qui pose question.** Aucune sauvegarde avant, aucun contrôle de santé après, aucun retour arrière. `docs/EXPLOITATION.md` le dit lui-même : la sauvegarde est « le seul filet qui reste », et elle n'est pas automatique.

**Recommandation.** Garder la mise à jour automatique, qui est confortable, mais poser le filet : sauvegarde avant migration, contrôle de santé, version épinglée (F-02).

---

## 11. Le journal des lots comme seule mémoire

**La décision.** `docs/DESIGN_MIGRATION_V1.2.md` raconte chaque lot. Les commentaires du code racontent aussi l'histoire des lots.

**Ce qui pose question.** Le journal fait 191 Ko pour les seuls lots 148 à 245. Il dit **comment**, rarement **pourquoi dans cet ordre**. Les parcours (`USER_JOURNEYS.md`) n'ont pas suivi. Les commentaires qui racontent l'histoire vieillissent mal.

**Recommandation.** Trois documents, trois rôles : le journal (comment), ce dossier (pourquoi et dans quel ordre), les parcours (l'état présent, daté). Les commentaires de code décrivent ce que fait le code, pas d'où il vient.

---

## 12. Le rythme : beaucoup de surface, peu de fond

Ce n'est pas une décision écrite, mais un fait du journal.

**Ce qu'on observe.** En novembre : six changements de navigation, cinq accueils, trois directions visuelles, un aller-retour complet sur l'organisation des dépôts. Dans le même temps, rien n'a bougé sur l'exemplaire, la lecture, les comptes ou la sauvegarde.

**Pourquoi.** La surface se voit et se juge en un regard. Le fond demande de savoir ce qu'on veut.

**Recommandation.** Une règle simple pour les trois prochains mois : **deux lots de fond pour un lot de surface**. Ce dossier donne la liste du fond.

---

## Ce qu'il ne faut pas remettre en question

Pour être complet : ces choix sont bons et doivent rester.

- Le découpage en un cœur et des univers, vérifié à chaque construction.
- « Ne jamais inventer un chiffre ».
- « Aucun fournisseur indispensable », et l'app qui dit quand elle passe sur un secours.
- Les sources légitimes seulement.
- Rien n'est écrit sans un geste.
- L'app web installée comme seul client.
- Le mode visiteur sans réglage.
- Les tests sur une vraie base, sans faux objets.
