# 14 - Questions ouvertes

Les décisions qui te reviennent. Elles sont classées par poids : les premières changent l'ordre de tout le reste.

Pour chacune : la question, pourquoi elle compte, les réponses possibles, et ce que je recommande.

**Quand tu tranches**, note la date et la réponse sous la question. Au lot suivant, la question passe dans « Décisions prises », en bas du fichier.

---

## Les quatre qui fixent l'ordre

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

### Q4 - Prêtes-tu ? Revends-tu ?

**Pourquoi ça compte.** N-02 (prêts) et D-05 (revente) ont été écartés ou jamais ouverts. Ils ne valent que pour un usage réel.

---

## Les décisions de produit

### Q5 - Le budget : le finir ou le retirer ?

Le bloc existe et tourne à vide (aucun prix n'est saisi). Deux issues cohérentes : N-03 (le finir) ou le retirer.

**Recommandation : le finir.** Il ouvre le plan d'achat (D-01) et enrichit le bilan.

### Q6 - L'accueil : le geler ?

Cinq formes en cinq semaines. Proposition : corriger le geste (A-04), puis ne plus y toucher pendant trois mois.

**Recommandation : oui.**

### Q7 - « Partager » dans la barre, ou « Moi » ?

Voir [08](08-decisions-a-revoir.md), point 4. Demande des planches.

**Recommandation : « Moi »**, si N-05 est accepté. Sinon, garder la barre et ajouter des liens.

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

### Q10 - Les types personnalisés : les laisser minces ?

Voir [08](08-decisions-a-revoir.md), point 8. Dépend de ce que tu collectionnes d'autre.

**Question à te poser** : y a-t-il une collection que tu tiens ailleurs (livres, BD, films, vinyles, figurines) et que tu aimerais avoir ici ?

### Q11 - Les notifications : jusqu'où ?

| Niveau | Effort | Limite |
|---|---|---|
| Résumé de la semaine dans l'app | Court | Il faut ouvrir l'app |
| Notification sur l'app installée | Long | Sur iPhone, seulement si l'app est sur l'écran d'accueil |
| Message vers un service au choix | Moyen | Un réglage de plus |

**Recommandation.** Commencer par le résumé. Décider de la suite après un mois d'usage.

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
6. **Le but est-il seulement de s'en servir, ou aussi le plaisir de construire ?** Les deux sont légitimes. Mais la réponse change la règle « deux lots de fond pour un de surface ».

**Proposition liée (F-09)** : une trace d'usage **locale et privée** (combien de fois chaque écran est ouvert, par semaine), visible du seul administrateur, sans rien envoyer nulle part. Elle répondrait aux questions 1 à 4 par des faits.

---

## Décisions prises

| Date | Question | Décision | Raison |
|---|---|---|---|
| 2026-12-03 | Q1 - L'installation sert-elle plusieurs personnes ? | Oui | Réponse du propriétaire. Le multi-comptes est assumé et doit être fini (option A du point 1 de [08](08-decisions-a-revoir.md)) |
