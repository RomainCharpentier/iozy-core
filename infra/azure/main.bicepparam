using './main.bicep'

// Replace the repository path with yours. The CI publishes the images in
// lower case: ghcr.io/<owner>/<repo>-api and ghcr.io/<owner>/<repo>-web.
param imageRepository = 'your-github-login/iozycore'
param imageTag = 'latest'
param ghcrUser = 'your-github-login'

// Secrets are read from the environment of the shell, never written here.
//   export GHCR_TOKEN=...            (GitHub token, read:packages only)
//   export IOZYCORE_DB_PASSWORD=...  (12 characters or more)
param ghcrToken = readEnvironmentVariable('GHCR_TOKEN')
param databasePassword = readEnvironmentVariable('IOZYCORE_DB_PASSWORD')

// Optional: set it once a custom domain is attached to the web app.
// param publicOrigin = 'https://iozycore.example.com'
