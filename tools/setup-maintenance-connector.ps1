param(
    [string]$MaintenanceRoot,
    [string]$PristaApiOrigin = 'http://127.0.0.1:5200',
    [string]$PristaFrontendOrigin = 'http://localhost:4200',
    [string]$MaintenanceApiOrigin = 'http://localhost:5000',
    [string]$MaintenanceFrontendOrigin = 'http://localhost:4600'
)
$ErrorActionPreference = 'Stop'
$projectDirectory = Split-Path -Parent $PSScriptRoot
if (-not $MaintenanceRoot) {
    $codeDirectory = Split-Path -Parent (Split-Path -Parent $projectDirectory)
    $MaintenanceRoot = Join-Path $codeDirectory 'Maintenance-Management-System-main/Maintenance-Management-System-main'
}
$apiProject = Join-Path $projectDirectory 'API/API.csproj'
$maintenanceProject = Join-Path $MaintenanceRoot 'maintsys-api/MMS.API/MMS.API.csproj'
if (-not (Test-Path -LiteralPath $apiProject) -or -not (Test-Path -LiteralPath $maintenanceProject)) {
    throw 'Both PristaTech and Maintenance API projects must exist. Supply -MaintenanceRoot if Maintenance is elsewhere.'
}
foreach ($originText in @($PristaApiOrigin, $PristaFrontendOrigin, $MaintenanceApiOrigin, $MaintenanceFrontendOrigin)) {
    $origin = [uri]$originText
    if (-not $origin.IsAbsoluteUri -or $origin.UserInfo -or $origin.AbsolutePath -ne '/' -or $origin.Query -or $origin.Fragment -or
        -not ($origin.Scheme -eq 'https' -or ($origin.Scheme -eq 'http' -and $origin.IsLoopback))) {
        throw 'Origins must be HTTPS, or HTTP loopback in development, without paths or credentials.'
    }
}
$random = [Security.Cryptography.RandomNumberGenerator]::Create()
try { $bytes = New-Object byte[] 32; $random.GetBytes($bytes); $connectorSecret = [Convert]::ToBase64String($bytes) }
finally { $random.Dispose() }
# Feed secret values over stdin rather than command-line arguments or logs.
@{
    'PurchasedApps:Issuer' = 'PristaTech'
    'PurchasedApps:FrontendOrigin' = $PristaFrontendOrigin
    'PurchasedApps:Connectors:0:SoftwareAppId' = '5'
    'PurchasedApps:Connectors:0:Adapter' = 'maintenance'
    'PurchasedApps:Connectors:0:ApiOrigin' = $MaintenanceApiOrigin
    'PurchasedApps:Connectors:0:FrontendOrigin' = $MaintenanceFrontendOrigin
    'PurchasedApps:Connectors:0:SecretReference' = 'PurchasedAppSecrets:Maintenance'
    'PurchasedApps:Connectors:0:Enabled' = 'true'
    'PurchasedApps:Connectors:0:SsoEnabled' = 'true'
    'PurchasedAppSecrets:Maintenance' = $connectorSecret
} | ConvertTo-Json | dotnet user-secrets set --project $apiProject
if ($LASTEXITCODE -ne 0) { throw 'PristaTech connector configuration failed.' }
@{
    'PristaIntegration:Enabled' = 'true'
    'PristaIntegration:SoftwareAppId' = '5'
    'PristaIntegration:Issuer' = 'PristaTech'
    'PristaIntegration:ApiOrigin' = $PristaApiOrigin
    'PristaIntegration:FrontendOrigin' = $PristaFrontendOrigin
    'PristaIntegration:PortalUrl' = "$PristaFrontendOrigin/my-apps"
    'PristaIntegration:ConnectorSecret' = $connectorSecret
} | ConvertTo-Json | dotnet user-secrets set --project $maintenanceProject
if ($LASTEXITCODE -ne 0) { throw 'Maintenance connector configuration failed.' }
$connectorSecret = $null
Write-Output 'Configured the Maintenance connector in both user-secret stores. No credentials were written to the repository.'
Write-Output 'Start or restart one instance of each API. Maintenance startup applies its additive integration migration.'
Write-Output 'Start both frontends, then use Chat Brain: Connect my purchased Maintenance app and create my account.'
