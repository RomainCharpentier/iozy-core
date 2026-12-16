# Software factory IozyCore, étape 1 : plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objectif :** une commande `/factory <durée>` qui réalise les lignes « À faire » du Backlog Notion d'IozyCore, propose des idées et écrit un rapport.

**Architecture :** un seul skill Markdown, `.claude/skills/factory/SKILL.md`. Il s'appuie sur le `CLAUDE.md` racine (tableau « Vérifier un changement ») et sur le skill `commit`. Pas de script ni de dépendance. Notion est lu et écrit par les outils Notion de la session ; `BACKLOG.local.md` sert de secours.

**Technologies :** skill Claude Code (Markdown), Notion, git. `gh` n'est pas requis.

**Spec :** `docs/superpowers/specs/2026-12-16-software-factory-design.md`

## Contraintes globales

- `.md` en français ; code, tests et commits en anglais simple (règle du `CLAUDE.md`).
- Dépôt public : aucune adresse ni aucun identifiant (Notion compris) dans un fichier suivi. La base se retrouve par son titre « Backlog Iozy ».
- Travail direct sur `main` : ni branche, ni worktree, ni PR. Jamais de push forcé.
- Jamais de migration Flyway déjà livrée modifiée, ni de route ou clé publique renommée.
- Un lot = un commit Conventional Commits avec la ligne `Co-Authored-By`, après les vérifications du tableau « Vérifier un changement ».
- Budget par défaut 45 minutes ; plus de nouveau lot à 75 % du temps.
- Au plus cinq idées par passage, chacune avec une preuve (fichier et ligne, ou sortie de commande).

## Points de revue

1. Dossier avec des changements non commités au départ : refus net, rien n'est touché.
2. Notion injoignable depuis la session : repli sur `BACKLOG.local.md`, sans plantage.
3. Un lot échoue aux contrôles ou à la relecture : non poussé, statut « À revoir » avec la raison.
4. Budget épuisé en plein lot : aucune modification à moitié faite ne reste dans le dossier.
5. `git push` refusé par le mode automatique : le lot reste en local, signalé au rapport.

---

### Task 1 : Aligner les règles sur « solo, direct sur main »

**Fichiers :**
- Modifier : `CLAUDE.md` (section « Git »)
- Modifier : `docs/superpowers/specs/2026-12-16-software-factory-design.md`

**Interfaces :** produit la règle « tout sur `main`, y compris l'usine » que le skill cite.

- [ ] **Étape 1 :** dans `CLAUDE.md`, section Git, remplacer le paragraphe « Le propriétaire peut commiter directement sur `main`. Pour tout le reste… » par : le propriétaire travaille seul, tout se fait sur `main`, jamais de branche, de worktree ni de PR, jamais de push forcé ; un changement risqué se protège par des tests et un `git revert`, pas par une branche.
- [ ] **Étape 2 :** dans la spec, remplacer « Le skill `/factory` (au niveau utilisateur) et `.claude/factory.md` d'IozyCore » par « Le skill `/factory` dans `.claude/skills/factory/` d'IozyCore (copié dans les autres dépôts à l'étape suivante) ».
- [ ] **Étape 3 :** vérifier : `grep -n "branche" CLAUDE.md` ne montre plus de consigne de branche pour l'usine ; `grep -n "factory.md" docs/superpowers/specs/*.md` ne renvoie rien.

### Task 2 : Le skill `/factory`

**Fichiers :**
- Créer : `.claude/skills/factory/SKILL.md`
- Modifier : `.gitignore` (ajouter `.factory.lock`)

**Interfaces :** consomme le tableau « Vérifier un changement » (`CLAUDE.md`) et le skill `commit`. Produit la commande `/factory [durée]` (ex. `45m`, défaut `45m`).

- [ ] **Étape 1 :** en-tête du skill : `name: factory`, `disable-model-invocation: true`, description d'une phrase (réalise le backlog, propose des idées, rapporte). Texte en français.
- [ ] **Étape 2 :** section « Avant de commencer », dans cet ordre : lire `date +%s` et la garder ; refuser si `git status --porcelain` n'est pas vide ou si `.factory.lock` existe (le dire et s'arrêter) ; créer `.factory.lock` ; retrouver la base Notion par `notion-search` sur « Backlog Iozy » (jamais d'identifiant écrit dans le skill) ; si les outils Notion manquent ou échouent, lire `BACKLOG.local.md` à la place.
- [ ] **Étape 3 :** section « Les lots » : prendre les lignes « À faire » du Projet IozyCore, une par une ; passer le statut à « En cours » ; télécharger les images jointes pour s'en servir comme maquette ; implémenter avec un test ; lancer les vérifications du tableau du `CLAUDE.md`, codes de sortie lus ; faire relire le diff par un sous-agent qui n'a pas écrit le code ; commiter via le skill `commit` sur `main`.
- [ ] **Étape 4 :** section « Pousser ou garder » : pousser seulement si contrôles verts et relecture propre ; sinon laisser le commit local, statut « À revoir », raison dans Résultat. Si le push est refusé, ne pas le contourner : même traitement. Succès : statut « Fait », hash du commit dans Résultat.
- [ ] **Étape 5 :** section « Les idées » : après les lots, s'il reste du temps, chercher au plus cinq idées (livré mais cassé, muet, fragile, puis fonctionnalité utile, dans l'ordre du `CLAUDE.md`) ; chacune avec preuve ; un sous-agent écarte celles qui ne tiennent pas ; ne jamais reproposer une ligne dont le statut est « Refusé » ; respecter les règles écrites du `CLAUDE.md` (pas de texte explicatif, etc.) ; créer les lignes au statut « Idée », Projet IozyCore. Un bug prouvé par un test rouge peut partir tout de suite sans accord.
- [ ] **Étape 6 :** section « Le budget » : à 75 % du temps, plus de nouveau lot ; à 100 %, annuler toute modification non commitée (`git restore .` et suppression des fichiers non suivis créés par le lot), supprimer `.factory.lock`.
- [ ] **Étape 7 :** section « Le rapport » : écrire `FACTORY-<date>.local.md` à la racine, avec : lots poussés, lots gardés en local et pourquoi, idées proposées, actions refusées, ce qui n'a pas été vérifié ; terminer par le même résumé en quelques lignes dans la réponse.
- [ ] **Étape 8 :** ajouter `.factory.lock` à `.gitignore` ; vérifier avec `git check-ignore .factory.lock` (doit afficher le nom).

### Task 3 : Essai à blanc et vérification

**Fichiers :** aucun nouveau ; une ligne de test dans Notion.

**Interfaces :** consomme `/factory` (Task 2).

- [ ] **Étape 1 :** dans Notion, créer une ligne « Corriger une faute dans un `.md` de `docs/` », Projet IozyCore, Statut « À faire ».
- [ ] **Étape 2 :** dans une session sur le dossier d'IozyCore, lancer `/factory 10m`. Attendu : la ligne passe à « Fait » avec un hash, ou à « À revoir » avec une raison ; `FACTORY-<date>.local.md` existe ; `git status` est propre ; `.factory.lock` a disparu.
- [ ] **Étape 3 :** point de revue 1 : modifier un fichier sans le commiter, relancer `/factory 5m`. Attendu : refus net, rien d'autre ne bouge.
- [ ] **Étape 4 :** point de revue 2 : lancer sans Notion (outil indisponible). Attendu : lecture de `BACKLOG.local.md`, mention dans le rapport.
- [ ] **Étape 5 :** points de revue 3 à 5 : à constater au fil des premiers vrais passages (contrôle rouge, budget coupé en plein lot, push refusé) ; noter chaque cas dans le rapport.
- [ ] **Étape 6 :** retirer la mention « en cours de construction » du mode d'emploi de la base Notion.
