// IozyCore on Azure Container Apps - example infrastructure.
//
// Creates: a Container Apps environment, the API (internal) and the web app
// (public), a PostgreSQL flexible server, an Azure Files share for /app/media
// and a Key Vault that holds the secrets.
//
// Not applied to a real subscription yet: run `what-if` first (see README.md).

targetScope = 'resourceGroup'

@description('Azure region. Defaults to the region of the resource group.')
param location string = resourceGroup().location

@description('Short prefix for resource names (lowercase letters and digits).')
@minLength(3)
@maxLength(10)
param prefix string = 'iozycore'

@description('GitHub repository path in lower case, for example owner/iozycore. Images are ghcr.io/<this>-api and ghcr.io/<this>-web.')
param imageRepository string

@description('Image tag to run, for example v1.3.1. The CI also publishes "latest".')
param imageTag string = 'latest'

@description('GitHub login used to pull the private images from GHCR.')
param ghcrUser string

@secure()
@description('GitHub token with the read:packages scope only. It never has to publish.')
param ghcrToken string

@secure()
@minLength(12)
@description('Password of the PostgreSQL administrator. It is set once, at the first deployment.')
param databasePassword string

@description('Public origin when a custom domain is used, for example https://iozycore.example.com. Empty means the default Azure domain.')
param publicOrigin string = ''

var suffix = uniqueString(resourceGroup().id)
var apiAppName = '${prefix}-api'
var webAppName = '${prefix}-web'
var databaseName = 'iozycore'
var databaseUser = 'iozycore'
var imageBase = 'ghcr.io/${imageRepository}'
var keyVaultName = 'kv-${prefix}-${take(suffix, 8)}'
var storageAccountName = '${prefix}${take(suffix, 10)}'
var postgresName = '${prefix}-pg-${take(suffix, 8)}'
// Built-in role "Key Vault Secrets User".
var keyVaultSecretsUserRoleId = '4633458b-17de-408a-b874-0445c86b69e6'

// ─── Observability ────────────────────────────────────────────────────

resource logs 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: '${prefix}-logs'
  location: location
  properties: {
    sku: { name: 'PerGB2018' }
    retentionInDays: 30
  }
}

// ─── Identity and secrets ─────────────────────────────────────────────

resource identity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: '${prefix}-id'
  location: location
}

resource vault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: keyVaultName
  location: location
  properties: {
    tenantId: subscription().tenantId
    sku: { family: 'A', name: 'standard' }
    enableRbacAuthorization: true
    enableSoftDelete: true
    softDeleteRetentionInDays: 7
  }
}

resource vaultSecretsUser 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: vault
  name: guid(vault.id, identity.id, keyVaultSecretsUserRoleId)
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', keyVaultSecretsUserRoleId)
    principalId: identity.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

resource databasePasswordSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'database-password'
  properties: { value: databasePassword }
}

resource ghcrTokenSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: vault
  name: 'ghcr-token'
  properties: { value: ghcrToken }
}

// ─── Media storage (/app/media) ───────────────────────────────────────

resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: storageAccountName
  location: location
  kind: 'StorageV2'
  sku: { name: 'Standard_LRS' }
  properties: {
    minimumTlsVersion: 'TLS1_2'
    allowBlobPublicAccess: false
    supportsHttpsTrafficOnly: true
  }
}

resource fileService 'Microsoft.Storage/storageAccounts/fileServices@2023-05-01' = {
  parent: storage
  name: 'default'
}

resource mediaShare 'Microsoft.Storage/storageAccounts/fileServices/shares@2023-05-01' = {
  parent: fileService
  name: 'media'
  properties: { shareQuota: 10 }
}

// ─── Database ─────────────────────────────────────────────────────────

resource postgres 'Microsoft.DBforPostgreSQL/flexibleServers@2024-08-01' = {
  name: postgresName
  location: location
  sku: { name: 'Standard_B1ms', tier: 'Burstable' }
  properties: {
    version: '16'
    administratorLogin: databaseUser
    administratorLoginPassword: databasePassword
    storage: { storageSizeGB: 32 }
    backup: { backupRetentionDays: 7, geoRedundantBackup: 'Disabled' }
    highAvailability: { mode: 'Disabled' }
    network: { publicNetworkAccess: 'Enabled' }
  }
}

resource postgresDatabase 'Microsoft.DBforPostgreSQL/flexibleServers/databases@2024-08-01' = {
  parent: postgres
  name: databaseName
  properties: { charset: 'UTF8', collation: 'en_US.utf8' }
}

// 0.0.0.0 is the documented way to allow Azure services only. A private
// network (VNet integration) is the stricter option - see README.md.
resource allowAzureServices 'Microsoft.DBforPostgreSQL/flexibleServers/firewallRules@2024-08-01' = {
  parent: postgres
  name: 'AllowAllAzureServicesAndResourcesWithinAzureIps'
  properties: { startIpAddress: '0.0.0.0', endIpAddress: '0.0.0.0' }
  dependsOn: [postgresDatabase]
}

// ─── Container Apps environment ───────────────────────────────────────

resource environment 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: '${prefix}-env'
  location: location
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logs.properties.customerId
        sharedKey: logs.listKeys().primarySharedKey
      }
    }
  }
}

resource mediaStorage 'Microsoft.App/managedEnvironments/storages@2024-03-01' = {
  parent: environment
  name: 'media'
  properties: {
    azureFile: {
      accountName: storage.name
      accountKey: storage.listKeys().keys[0].value
      shareName: mediaShare.name
      accessMode: 'ReadWrite'
    }
  }
}

var resolvedPublicOrigin = empty(publicOrigin) ? 'https://${webAppName}.${environment.properties.defaultDomain}' : publicOrigin

// ─── API (internal only) ──────────────────────────────────────────────

resource api 'Microsoft.App/containerApps@2024-03-01' = {
  name: apiAppName
  location: location
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: { '${identity.id}': {} }
  }
  properties: {
    managedEnvironmentId: environment.id
    configuration: {
      activeRevisionsMode: 'Single'
      // Internal ingress: only the web app reaches the API. The browser sees one origin.
      ingress: {
        external: false
        targetPort: 8080
        transport: 'auto'
        allowInsecure: true
      }
      registries: [
        { server: 'ghcr.io', username: ghcrUser, passwordSecretRef: 'ghcr-token' }
      ]
      secrets: [
        { name: 'ghcr-token', keyVaultUrl: ghcrTokenSecret.properties.secretUri, identity: identity.id }
        { name: 'database-password', keyVaultUrl: databasePasswordSecret.properties.secretUri, identity: identity.id }
      ]
    }
    template: {
      containers: [
        {
          name: 'api'
          image: '${imageBase}-api:${imageTag}'
          resources: { cpu: json('1.0'), memory: '2Gi' }
          env: [
            { name: 'DB_HOST', value: postgres.properties.fullyQualifiedDomainName }
            { name: 'DB_PORT', value: '5432' }
            { name: 'DB_NAME', value: databaseName }
            { name: 'DB_USER', value: databaseUser }
            { name: 'DB_PASSWORD', secretRef: 'database-password' }
            { name: 'SESSION_COOKIE_SECURE', value: 'true' }
            { name: 'WEB_ALLOWED_ORIGINS', value: resolvedPublicOrigin }
          ]
          volumeMounts: [
            { volumeName: 'media', mountPath: '/app/media' }
          ]
          probes: [
            {
              type: 'Startup'
              httpGet: { path: '/api/auth/etat', port: 8080 }
              initialDelaySeconds: 10
              periodSeconds: 5
              failureThreshold: 36
            }
            {
              type: 'Liveness'
              httpGet: { path: '/api/auth/etat', port: 8080 }
              periodSeconds: 30
              failureThreshold: 3
            }
          ]
        }
      ]
      // Sessions live in memory: a second replica would log people out
      // one request out of two. Keep exactly one.
      scale: { minReplicas: 1, maxReplicas: 1 }
      volumes: [
        {
          name: 'media'
          storageType: 'AzureFile'
          storageName: mediaStorage.name
          // The image runs as a non-root user whose id is not fixed here,
          // so the share is opened to any user of the container.
          mountOptions: 'dir_mode=0777,file_mode=0777,nobrl'
        }
      ]
    }
  }
  dependsOn: [
    vaultSecretsUser
    allowAzureServices
  ]
}

// ─── Web app (public) ─────────────────────────────────────────────────

resource web 'Microsoft.App/containerApps@2024-03-01' = {
  name: webAppName
  location: location
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: { '${identity.id}': {} }
  }
  properties: {
    managedEnvironmentId: environment.id
    configuration: {
      activeRevisionsMode: 'Single'
      ingress: {
        external: true
        targetPort: 80
        transport: 'auto'
        allowInsecure: false
      }
      registries: [
        { server: 'ghcr.io', username: ghcrUser, passwordSecretRef: 'ghcr-token' }
      ]
      secrets: [
        { name: 'ghcr-token', keyVaultUrl: ghcrTokenSecret.properties.secretUri, identity: identity.id }
        // nginx.azure.conf replaces the nginx configuration of the image
        // (see the comments in that file for why).
        { name: 'nginx-conf', value: replace(loadTextContent('nginx.azure.conf'), '__API_HOST__', apiAppName) }
      ]
    }
    template: {
      containers: [
        {
          name: 'web'
          image: '${imageBase}-web:${imageTag}'
          resources: { cpu: json('0.25'), memory: '0.5Gi' }
          volumeMounts: [
            { volumeName: 'nginx-conf', mountPath: '/etc/nginx/conf.d' }
          ]
          probes: [
            {
              type: 'Readiness'
              httpGet: { path: '/', port: 80 }
              periodSeconds: 10
            }
          ]
        }
      ]
      scale: { minReplicas: 1, maxReplicas: 2 }
      volumes: [
        {
          name: 'nginx-conf'
          storageType: 'Secret'
          secrets: [
            { secretRef: 'nginx-conf', path: 'default.conf' }
          ]
        }
      ]
    }
  }
  dependsOn: [
    vaultSecretsUser
    api
  ]
}

output webUrl string = 'https://${web.properties.configuration.ingress.fqdn}'
output apiInternalHost string = apiAppName
output postgresHost string = postgres.properties.fullyQualifiedDomainName
output keyVaultName string = vault.name
