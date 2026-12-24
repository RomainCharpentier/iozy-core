---
name: factory
description: Réalise le backlog Notion d'IozyCore sans conversation, propose des idées, puis écrit un rapport. À lancer à la main avant de s'absenter, par exemple /factory 45m.
argument-hint: "[durée, ex. 45m]"
disable-model-invocation: true
shell: bash
allowed-tools: Bash(git status *) Bash(git diff *) Bash(git log *) Bash(git add *) Bash(git commit *) Bash(git push origin main) Bash(date *) Bash(npm *) Bash(docker compose *) mcp__Notion__notion-search mcp__Notion__notion-fetch mcp__Notion__notion-query-data-sources mcp__Notion__notion-update-page mcp__Notion__notion-create-pages mcp__Notion__notion-get-file-download-urls
---

# Factory

Budget de temps : $ARGUMENTS (par défaut `45m`).

Personne ne répond pendant ce temps : décide seul, note chaque décision dans le rapport, ne pose aucune question. Travaille directement sur `main` (règle du propriétaire : ni branche, ni worktree, ni PR, jamais de push forcé).

## 1. Avant de commencer

1. Heure de départ en secondes : !`date +%s`. Garde cette valeur ; relance `date +%s` avant chaque lot.
2. État du dossier au lancement (vide = propre) : !`git status --porcelain`. Refuse de démarrer, en le disant et sans rien toucher, si cette sortie n'est pas vide ou si `.factory.lock` existe.
3. Crée `.factory.lock`. Supprime-le à la fin quoi qu'il arrive.
4. Lis `CLAUDE.md` (racine et dossier touché). Il prime sur ce skill.
5. Retrouve la base Notion par `notion-search` sur « Backlog Iozy » (jamais d'identifiant dans un fichier suivi), puis `notion-fetch`. Si les outils Notion manquent ou échouent, lis `BACKLOG.local.md` à la place (une ligne = une tâche) et dis-le dans le rapport.

## 2. Les lots

Lis toutes les lignes du Projet IozyCore (`notion-query-data-sources`), et le corps de chaque page (`notion-fetch`) : le propriétaire y détaille parfois sa demande. Les lots sont, dans cet ordre, les lignes « À faire », puis les lignes « Idée » dont la Preuve est vide : ce sont ses demandes, car tes propres idées ont toujours une Preuve. Commence par les petites et claires. Une par une :

1. Passe le statut à « En cours » (`notion-update-page`).
2. S'il y a des images, télécharge-les (`notion-get-file-download-urls`) hors du dépôt, regarde-les comme maquette, supprime-les ensuite. Aucune image n'entre dans le dépôt.
3. Écris d'abord le test qui prouve la tâche, vois-le échouer, puis implémente.
4. Lance les vérifications du tableau « Vérifier un changement » du `CLAUDE.md`, plus `npm run check:commit` dans `iozycore/web/` si `web/` a changé. Lis le code de sortie de chaque commande. Contrôle rouge : corrige et relance, deux tentatives au plus ; au-delà, abandonne le lot (statut « À revoir », avec la sortie en cause dans Résultat).
5. Fais relire le diff par un sous-agent qui n'a pas écrit le code : défauts de correction ou exigence non tenue seulement, pas le style.
6. Commite avec le skill `commit` (un lot = un commit).
7. Pousse par `git push origin main`, seul dans son appel (avec autre chose sur la ligne, le garde-fou peut croire à un push forcé), et seulement si les contrôles sont verts et la relecture propre. Sinon le commit reste local : statut « À revoir », raison dans Résultat. Un push refusé ne se contourne pas : même traitement, puis **passe au lot suivant**. Retente cette même commande après chaque lot.
8. Succès : statut « Fait », hash du commit dans Résultat.

Décide à la place du propriétaire. Quand une demande laisse un choix ouvert (règle métier, droits, source de données), applique le conseil que tu lui aurais donné et écris-le dans Résultat : « Choisi : … ». Dans le doute, prends l'option la plus simple, qui se défait, et la plus privée : rien de visible par d'autres sans que chacun l'active.

- **Trop grande** : réalise la première tranche utile. Le reste devient de nouvelles lignes « À faire », chacune avec son choix déjà fait.
- **Déjà livrée** : statut « Fait », et Résultat dit où la trouver. S'il y manque quelque chose de concret, ajoute-le en « Idée » avec sa Preuve.
- **Écran à dessiner** : si les composants existants suffisent, construis. Sinon, fais deux ou trois variantes en images (bureau, vraies jaquettes) sur une planche privée : statut « À revoir », Résultat commence par « Proposition : », avec le lien et celle que tu prendrais.
- **Question** : une seule par ligne, et seulement pour une perte de données, un réglage de sécurité, une dépense, ou une information que lui seul possède. Statut « À revoir », Résultat commence par « Question : » et donne ton conseil.

Refuse la ligne (statut « À revoir », raison dans Résultat) si elle demande de modifier une migration Flyway déjà livrée, de renommer une route ou une clé publique, ou d'écrire une adresse, un identifiant ou une clé dans un fichier suivi.

## 3. Les idées

S'il reste du temps après les lots :

1. Relis d'abord toutes les lignes, « Refusé » en tête : ne repropose jamais une idée déjà refusée ou déjà présente, quel que soit son statut.
2. Cherche au plus cinq idées, dont deux qui se voient à l'écran, dans l'ordre du `CLAUDE.md` : livré mais cassé, livré mais muet ou inatteignable, fragile, puis fonctionnalité utile. Chacune dit précisément ce que tu ferais, pas un sujet à creuser. Respecte les règles écrites (par exemple pas de texte explicatif).
3. Chaque idée a une preuve : fichier et ligne, ou commande et sortie. Un sous-agent indépendant écarte celles qui ne tiennent pas.
4. Crée les survivantes avec `notion-create-pages` : Projet IozyCore, Statut « Idée », Preuve toujours remplie (une Idée sans Preuve est lue comme une demande du propriétaire).
5. Un bug prouvé par un test rouge peut être corrigé tout de suite, sans accord, comme un lot.

## 4. Le budget

- Le temps donné est un temps de travail : avant 75 %, ne t'arrête pas. Un refus (push, suppression, outil) bloque une action, jamais l'usine : note-le et continue en local. Plus de lot ni d'idée ? Cherche d'autres bugs prouvés par un test rouge, écran par écran.
- Deux raisons seulement de finir plus tôt : le dossier ne peut pas être remis au vert, ou il n'y a plus rien à corriger avec une preuve. Le rapport dit laquelle.
- Parcours e2e : par `npm run test:e2e`, qui monte et démonte sa pile. Ne la monte pas à la main : tu ne pourrais pas supprimer ses volumes.
- À 75 % du temps : plus de nouveau lot.
- À 100 % : tout est poussé ou gardé en local. Si un lot est en cours, mets-le de côté par `git stash push -u -m "factory: <lot>"` (rien n'est perdu, le rapport le cite), statut « À revoir » avec la raison. Le dossier doit être propre à la fin.

## 5. Le rapport

Écris `FACTORY-<AAAA-MM-JJ>.local.md` à la racine (ignoré par git), court :

- lots poussés et ce que ça change pour le propriétaire ;
- lots gardés en local, et pourquoi ;
- choix faits à la place du propriétaire, une ligne chacun ;
- propositions et idées ;
- temps utilisé sur le temps donné ;
- actions refusées par le mode automatique ou le garde-fou ;
- ce qui n'a pas été vérifié.

Supprime `.factory.lock`, puis termine par le même résumé en quelques lignes dans ta réponse.
