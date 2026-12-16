# Software factory Claude : conception (étape 1, IozyCore)

## Intention

Réduire le conversationnel. Aujourd'hui, avancer sur IozyCore demande d'ouvrir une session, de coller le prompt d'`AUTONOMIE.local.md`, de superviser puis de trier ce qui en sort. Le propriétaire veut écrire ou approuver des tâches, lancer une commande, puis lire un rapport. L'usine trouve aussi des idées et les propose.

## Objectifs

- Une commande `/factory <durée>` (ex. `/factory 45m`, défaut 45 minutes) lancée à la main, quand il veut.
- Deux métiers : proposer des idées, réaliser les tâches approuvées.
- Un rapport court à la fin, aussi résumé dans la dernière réponse.
- Un squelette réutilisable par IozyTest, IozyAssist et IozyLearn (étapes suivantes).

## Hors périmètre

- Déclenchement planifié (plus tard, une fois la commande éprouvée).
- GitHub Actions.
- Les trois autres dépôts, tant que l'étape 1 n'est pas éprouvée.
- Worktree, branche et pull request : jamais (propriétaire seul, travail direct sur `main`).

## Contraintes

- Les règles du `CLAUDE.md` d'IozyCore priment (langues, dépôt public, pas de texte explicatif, `*.local.md` pour le privé, jamais de push forcé, jamais de migration Flyway déjà livrée modifiée).
- Le mode automatique peut refuser certaines actions : l'usine note le refus et continue.
- Un seul agent écrit dans le dossier à la fois : démarrage refusé si le dossier a des changements non commités.

## Approches considérées

1. **Commande `/factory` manuelle, budget de temps** (retenue pour l'étape 1) : simple, aucun coût de plomberie, le propriétaire garde la main sur le moment.
2. Commande + déclenchement planifié sur le PC : même cœur, ajoute la planification. Reportée après essai.
3. GitHub Actions : tourne sans le PC, mais facturé à l'API et demande un secret. Écartée.

## Décisions

- Flux : lire la base Notion « Backlog Iozy » ; chercher des idées ; réaliser les lots un par un ; relecture par un autre agent ; commit sur `main` ; rapport.
- Un lot = un commit Conventional Commits en anglais, avec test et vérifications du tableau « Vérifier un changement » du `CLAUDE.md`.
- Poussé seulement si les contrôles sont verts et la relecture propre ; sinon commité en local, non poussé, avec la raison dans le rapport.
- Budget : à 75 % du temps, plus de nouveau lot ; à 100 %, tout est poussé ou gardé en local, rapport écrit.
- Idées : ajoutées à la base Notion « Backlog Iozy » avec le statut « Idée », cinq au plus par passage, chacune avec une preuve (fichier et ligne, ou sortie de commande) ; un autre agent écarte celles qui ne tiennent pas ; les refusées ne sont jamais reproposées ; elles respectent les règles écrites du `CLAUDE.md`.
- Backlog : une base Notion « Backlog Iozy » pour les quatre projets. Colonnes : Tâche, Projet, Statut (Idée, À faire, En cours, À revoir, Fait, Refusé), Preuve, Images (captures et maquettes jointes), Résultat (commit ou raison). Sont réalisées les lignes « À faire » et les demandes du propriétaire (une « Idée » sans Preuve) ; il passe une idée de l'usine en « À faire » pour l'approuver ou en « Refusé ». Les correctifs de bug prouvés par un test rouge peuvent partir sans accord. L'adresse de la base ne va jamais dans un fichier suivi (dépôt public).
- Choix ouverts : l'usine applique son propre conseil et le note (« Choisi : … »), ou montre des variantes pour un écran à dessiner. Une question seulement pour une perte de données, la sécurité, une dépense, ou ce que seul le propriétaire sait. (Essai du 2026-12-16 : seize questions, dont quinze avaient déjà un conseil.)
- Pas de GitHub issues. Secours si Notion est inaccessible depuis la session : `BACKLOG.local.md` à la racine (ignoré par git).
- Rapport : `FACTORY-<date>.local.md` à la racine (ignoré par git).

## À la charge du constructeur

- Le skill `/factory` dans `.claude/skills/factory/` d'IozyCore, qui s'appuie sur le `CLAUDE.md` pour les contrôles et les zones interdites (copié dans les autres dépôts à l'étape suivante).
- Vérifier que les sessions `/factory` lancées sur le PC ont accès à Notion ; sinon utiliser le fichier de secours.
- Vérifier que `git push` sur `main` passe en session non surveillée.

## Lancement pour tester

`lancer.bat` à la racine démarre l'API, la base et l'app web (`docker compose up -d` dans `iozycore/backend/`) puis ouvre `http://localhost:8081/`. `lancer.bat build` reconstruit d'abord. Aucun token Claude n'est utilisé : le script se lance d'un double-clic.
