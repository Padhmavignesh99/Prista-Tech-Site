param(
    [Parameter(Mandatory = $true)][string]$CredentialsJsonPath,
    [int]$SoftwareAppId = 0,
    [string]$PristaFrontendOrigin = 'http://localhost:4200',
    [string]$RedirectUri = 'http://localhost:4200/api/software-app-connections/google/callback'
)
$ErrorActionPreference = 'Stop'
$origin = [uri]$PristaFrontendOrigin
$redirect = [uri]$RedirectUri
if (-not $origin.IsAbsoluteUri -or $origin.UserInfo -or $origin.AbsolutePath -ne '/' -or $origin.Query -or $origin.Fragment -or
    -not ($origin.Scheme -eq 'https' -or ($origin.Scheme -eq 'http' -and $origin.IsLoopback))) {
    throw 'Frontend origin must be HTTPS or HTTP loopback without a path or credentials.'
}
if (-not $redirect.IsAbsoluteUri -or $redirect.UserInfo -or $redirect.Query -or $redirect.Fragment -or
    -not ($redirect.Scheme -eq 'https' -or ($redirect.Scheme -eq 'http' -and $redirect.IsLoopback)) -or
    $redirect.AbsolutePath -ne '/api/software-app-connections/google/callback') {
    throw 'RedirectUri must end in /api/software-app-connections/google/callback on an HTTPS or HTTP loopback address.'
}
$credentials = Get-Content -LiteralPath $CredentialsJsonPath -Raw | ConvertFrom-Json
if (-not $credentials.web.client_id -or -not $credentials.web.client_secret) { throw 'Use a Google OAuth Web application credentials JSON file.' }
if ($credentials.web.redirect_uris -notcontains $RedirectUri) { throw 'Register this exact RedirectUri in the Google OAuth client, then download its credentials again.' }
$apiProject = Join-Path (Split-Path -Parent $PSScriptRoot) 'API/API.csproj'
# Keep credentials out of source files, shell arguments, and console output.
@{
    'GoogleSheets:SoftwareAppId' = $SoftwareAppId
    'GoogleSheets:ClientId' = $credentials.web.client_id
    'GoogleSheets:ClientSecret' = $credentials.web.client_secret
    'GoogleSheets:RedirectUri' = $RedirectUri
    'PurchasedApps:FrontendOrigin' = $PristaFrontendOrigin
} | ConvertTo-Json | dotnet user-secrets set --project $apiProject
if ($LASTEXITCODE -ne 0) { throw 'Google Sheets connector configuration failed.' }
$credentials = $null
Write-Output 'Google Sheets OAuth configured in API user secrets. Restart the API, open My Apps, and select Connect Google Sheets.'
