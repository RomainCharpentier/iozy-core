---
name: fin-de-lot
description: Clôt un lot : e2e, vérification en direct, journal, revue de code, commit, contrôle du commit lui-même, push. Termine en conseillant de vider la conversation.
disable-model-invocation: true
---

# Fin de lot

1. **E2E** (si le lot touche `iozycore/web/` ou l'API qu'il appelle) : `npm run test:e2e` depuis `iozycore/web/`. Lis le résultat. Si le lot crée ou change un parcours d'écran, ajoute ou étends un `e2e/*.spec.ts` (règles dans `web/CLAUDE.md`, section Tests).
2. **Vérification en direct** sur des données jetables, avec retour à l'état exact d'avant. Méthode dans `iozycore/web/CLAUDE.md` (« Vérifier l'interface dans le navigateur de l'app »). Pour IozyTest ou tout ce qui touche un service worker : le navigateur de l'app n'en inscrit aucun, utilise Playwright (Chromium) contre la pile locale `http://localhost:8081` avec un profil sous un chemin court (moins de 260 caractères sous Windows). Piège : une analyse d'achat jetable laisse une ligne dans `market_price_observation` ; compte la table avant et après.
3. **Journal** : une section dans `docs/DESIGN_MIGRATION_V1.2.md`.
4. **Revue** : lance `/code-review` sur le diff du lot. Corrige les défauts de **correction** ou d'exigence non tenue ; ignore le reste (style, abstractions en plus), il pousse à sur-concevoir.
5. **Commit** : lance le skill `commit`.
6. **Le commit lui-même** (si le lot touche `iozycore/web/`) : `npm run check:commit` depuis `iozycore/web/`. Il extrait le commit seul dans un dossier jetable, installe depuis le verrou et rejoue les étapes du job « Contrôles web » de la CI. Les contrôles de la copie de travail ne suffisent pas : au lot 245, ils passaient alors que le commit supprimait un fichier encore importé. Rouge : corrige dans un nouveau commit, relance, et ne pousse qu'au vert.
7. **Push** : `git push` (sur `main` si c'est le propriétaire, sinon `git push -u origin <branche>`). Jamais de push forcé. Un push sur `main` lance la CI.
8. **Contrôles de la CI** : on ne déploie pas, on reste en local. Regarde seulement les jobs de contrôle du run de ton commit (`gh run list --branch main --commit <sha>`, puis `gh run view <id>`) : un rouge veut dire que le lot n'est pas clos, et il passe avant tout le reste (trois fusions de suite sont passées avec « Contrôles IozyTest » en échec parce que personne ne regardait). Pour le backend, c'est la seule garde du commit lui-même. N'attends pas le job de publication des images.
9. **Conclusion** : dis que le lot est clos et poussé (contrôles de la CI verts) et conseille `/clear` avant le suivant. Ne vide pas la conversation toi-même.
