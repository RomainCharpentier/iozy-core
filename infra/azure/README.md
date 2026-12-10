# Déployer IozyCore sur Azure (exemple)

> **Statut : exemple, jamais appliqué sur un abonnement réel.** Les fichiers de
> ce dossier n'ont été ni compilés ni déployés. Avant la première exécution,
> passe par `az bicep build` et `what-if` (voir « Vérifier avant d'appliquer »).
> Les points les plus fragiles sont listés dans « Limites connues ».

Ce chemin vient **en plus** de ceux de `docs/DEPLOIEMENT.md` (NAS Synology,
Vercel + Railway). Il réutilise les images que `.github/workflows/deploiement.yml`
publie déjà sur GHCR : rien n'est reconstruit, et ni le code ni les
`Dockerfile` ne changent.

## Ce que ça crée

| Ressource Azure | Rôle | Équivalent chez toi |
|---|---|---|
| Container Apps `iozycore-web` (public) | nginx + build React | image `…-web` |
| Container Apps `iozycore-api` (interne) | API Spring Boot, **1 instance** | image `…-api` |
| PostgreSQL Flexible Server 16 | la base | le service `postgres` du compose |
| Azure Files, partage `media` | monté sur `/app/media` | le volume `media_data` |
| Key Vault | mot de passe de la base, jeton GHCR | le fichier `backend/.env` |
| Identité managée | lit Key Vault sans mot de passe | |
| Log Analytics | journaux des conteneurs | `docker logs` |

Le navigateur ne voit qu'**une seule origine** : le conteneur web relaie `/api`
vers l'API, comme `web/nginx.conf` dans la pile Docker.

## Fichiers

| Fichier | Contenu |
|---|---|
| `main.bicep` | toute l'infrastructure |
| `main.bicepparam` | les paramètres ; les secrets viennent de variables d'environnement |
| `nginx.azure.conf` | configuration nginx propre à Container Apps (voir ci-dessous) |
| `azure-deploy.yml.example` | workflow de mise à jour, **inactif** tant qu'il n'est pas copié dans `.github/workflows/` |

## Prérequis

- Un abonnement Azure et le CLI `az` (version récente, Bicep inclus : `az bicep install`).
- Les images déjà publiées par le workflow « Deploiement » (un tag `vX.Y.Z` existe).
- Un jeton GitHub **en lecture seule** (`read:packages`) : le dépôt est privé, donc
  ses images GHCR aussi. C'est le même type de jeton que celui de Watchtower sur le NAS.

## Déploiement

### 1. Renseigner les paramètres

Dans `main.bicepparam`, remplacer `your-github-login/iozycore` par le chemin réel
du dépôt, **en minuscules**. Ce n'est pas un secret, mais c'est une adresse propre
à ton installation : ne la commite pas si le dépôt est public (voir `CLAUDE.md`).

```bash
export GHCR_TOKEN='<jeton read:packages>'
export IOZYCORE_DB_PASSWORD='<12 caractères ou plus>'
```

### 2. Vérifier avant d'appliquer

```bash
az bicep build --file infra/azure/main.bicep --stdout > /dev/null
az login
az group create --name rg-iozycore --location westeurope
az deployment group what-if \
  --resource-group rg-iozycore \
  --parameters infra/azure/main.bicepparam
```

**Vérifier** : `bicep build` n'affiche aucune erreur, et `what-if` annonce la
création d'une quinzaine de ressources, sans rien supprimer.

### 3. Appliquer

```bash
az deployment group create \
  --resource-group rg-iozycore \
  --parameters infra/azure/main.bicepparam
```

La sortie `webUrl` donne l'adresse publique. Si le déploiement échoue sur
l'accès à Key Vault juste après la création du rôle, **relance la même
commande** : l'attribution d'un rôle peut mettre quelques minutes à se propager.

### 4. Vérifier le site

```bash
cd web && npm run check:deploiement https://<webUrl>
```

Onze contrôles en lecture seule, les mêmes que pour les autres chemins.
L'écran attendu dans le navigateur est « Créer un compte » : il prouve que le
relais `/api` fonctionne, puisqu'il vient d'un appel à `/api/auth/etat`.

### 5. Premier compte

Identique aux autres chemins : voir « Le premier compte » dans `docs/DEPLOIEMENT.md`.

## Mettre à jour

À la main, après une nouvelle publication des images :

```bash
az containerapp update -g rg-iozycore -n iozycore-api --image ghcr.io/<depot>-api:v<X.Y.Z>
az containerapp update -g rg-iozycore -n iozycore-web --image ghcr.io/<depot>-web:v<X.Y.Z>
```

Ou automatiquement : copier `azure-deploy.yml.example` dans `.github/workflows/`
et configurer la connexion OIDC (un *federated credential* sur une identité
Entra ID qui a le rôle `Contributor` sur le groupe de ressources, plus les
secrets `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` et la
variable `AZURE_RESOURCE_GROUP`). Aucun mot de passe Azure n'est stocké dans GitHub.

**Une mise à jour de l'API déconnecte tout le monde** : les sessions sont en mémoire.

## Ouvrir à une seconde personne

Le code d'invitation n'est volontairement **pas** dans le Bicep : sans lui, la
création de compte reste fermée après le premier, ce qui est le bon défaut.
Pour l'ouvrir :

```bash
az containerapp secret set -g rg-iozycore -n iozycore-api --secrets invite-code='<valeur>'
az containerapp update -g rg-iozycore -n iozycore-api --set-env-vars IOZYCORE_INVITE_CODE=secretref:invite-code
```

## Clés de fournisseurs (facultatives)

Même principe que le code d'invitation, une variable à la fois, par exemple pour Gemini :

```bash
az containerapp secret set -g rg-iozycore -n iozycore-api --secrets gemini-api-key='<clé>'
az containerapp update -g rg-iozycore -n iozycore-api --set-env-vars GEMINI_API_KEY=secretref:gemini-api-key
```

Sans elles, les fonctions correspondantes s'absentent proprement (voir `backend/.env.example`).

## Pourquoi `nginx.azure.conf`

`web/nginx.conf` est écrit pour Docker Compose : il résout l'API avec
`resolver 127.0.0.11`, le DNS interne de Docker, qui n'existe pas sur Container
Apps. Il envoie aussi l'en-tête `Host` du navigateur, alors que Container Apps
route le trafic interne **selon cet en-tête** : la requête reviendrait vers le
conteneur web, en boucle. Plutôt que de modifier l'image (et risquer de casser
la pile Docker et le NAS), la configuration Azure est montée par-dessus celle de
l'image, depuis un secret.

## Limites connues

- **Jamais appliqué.** Le relais nginx vers l'API par le nom interne
  (`http://iozycore-api`, avec `Host` forcé) suit la documentation de Container
  Apps mais n'a pas été essayé ici. Si `/api` répond 502 ou 404 : lire les
  journaux du conteneur web avant de toucher à autre chose.
- **Une seule instance d'API**, fixée dans le Bicep (`minReplicas` = `maxReplicas` = 1),
  à cause des sessions en mémoire.
- **Base accessible depuis Internet**, protégée par son mot de passe et le pare-feu
  « services Azure » (`0.0.0.0`). C'est le montage le plus simple, pas le plus
  strict : l'intégration à un réseau virtuel (VNet) est l'étape suivante pour de
  la production.
- **Droits du partage de médias** ouverts à tous les utilisateurs du conteneur
  (`0777`), car l'identifiant de l'utilisateur de l'image n'est pas fixé.
- **Key Vault garde les secrets supprimés 7 jours** (suppression douce) : recréer
  le même coffre juste après l'avoir supprimé échoue tant qu'il n'est pas purgé
  (`az keyvault purge`).
- **Coût non chiffré.** La base managée en est probablement le poste principal.
  Vérifie la calculatrice de prix Azure avant de laisser tourner.

## Tout supprimer

```bash
az group delete --name rg-iozycore
```

Les données de la base et des médias sont supprimées avec le groupe : exporte
d'abord depuis l'app (Profil ▸ Paramètres ▸ Administration ▸ Export).
