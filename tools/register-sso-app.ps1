[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidateRange(1, 2147483647)][int]$SoftwareAppId,
    [Parameter(Mandatory)][ValidatePattern('^[A-Za-z][A-Za-z0-9_-]{0,63}$')][string]$AppKey,
    [Parameter(Mandatory)][string]$AppApiOrigin,
    [Parameter(Mandatory)][string]$AppFrontendOrigin,
    [Parameter(Mandatory)][string]$DestinationProject,
    [string]$PristaApiOrigin = 'http://127.0.0.1:5200',
    [string]$PristaFrontendOrigin = 'http://localhost:4200',
    [ValidateSet('PristaSso', 'PristaIntegration')][string]$DestinationSection = 'PristaSso',
    [int]$ConnectorIndex = -1,
    [switch]$EnableSso,
    [switch]$EnableTasks,
    [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
if ($EnableTasks -and -not $EnableSso) { throw 'EnableTasks requires EnableSso and a deployed, tested task API v1.' }
$apiProject = Join-Path (Split-Path -Parent $PSScriptRoot) 'API/API.csproj'
$destinationPath = (Resolve-Path -LiteralPath $DestinationProject).Path
foreach ($value in @($PristaApiOrigin, $PristaFrontendOrigin, $AppApiOrigin, $AppFrontendOrigin)) {
    $origin = [uri]$value
    if (-not $origin.IsAbsoluteUri -or $origin.UserInfo -or $origin.AbsolutePath -ne '/' -or $origin.Query -or $origin.Fragment -or
        -not ($origin.Scheme -eq 'https' -or ($origin.Scheme -eq 'http' -and $origin.IsLoopback))) {
        throw 'Each origin must use HTTPS or HTTP loopback, without paths, queries or credentials.'
    }
}
if ($ConnectorIndex -lt -1) { throw 'ConnectorIndex must be nonnegative when supplied.' }

function Read-Secrets([string]$project) {
    $content = & dotnet user-secrets list --json --project $project 2>$null
    if ($LASTEXITCODE -ne 0) { throw 'The project needs a UserSecretsId. Run dotnet user-secrets init for that project, then retry.' }
    $result = @{}
    $jsonText = $content -join [Environment]::NewLine
    $jsonStart = $jsonText.IndexOf('{'); $jsonEnd = $jsonText.LastIndexOf('}')
    if ($jsonStart -lt 0 -or $jsonEnd -lt $jsonStart) { throw 'The secret store did not return a JSON object. No configuration was changed.' }
    try { $json = $jsonText.Substring($jsonStart, $jsonEnd - $jsonStart + 1) | ConvertFrom-Json }
    catch { throw 'The secret store could not be parsed. No configuration was changed.' }
    foreach ($property in $json.PSObject.Properties) { $result[$property.Name] = [string]$property.Value }
    return $result
}
$central = Read-Secrets $apiProject
$destination = Read-Secrets $destinationPath
$defaults = Get-Content -LiteralPath (Join-Path (Split-Path -Parent $apiProject) 'appsettings.json') -Raw | ConvertFrom-Json
$issuer = [string]$defaults.PurchasedApps.Issuer
if ($central.ContainsKey('PurchasedApps:Issuer')) { $issuer = $central['PurchasedApps:Issuer'] }
if ($central.ContainsKey('PurchasedApps:FrontendOrigin')) {
    if ($PSBoundParameters.ContainsKey('PristaFrontendOrigin') -and $PristaFrontendOrigin.TrimEnd('/') -ne $central['PurchasedApps:FrontendOrigin'].TrimEnd('/')) {
        throw 'Use the existing central frontend origin. App registration must not change other apps'' identity configuration.'
    }
    $PristaFrontendOrigin = $central['PurchasedApps:FrontendOrigin']
}
# Include checked-in registrations when selecting an index; never replace another product's connector.
$known = @{}
foreach ($name in @('appsettings.json', 'appsettings.Development.json', 'appsettings.Local.json')) {
    $path = Join-Path (Split-Path -Parent $apiProject) $name
    if (Test-Path -LiteralPath $path) {
        $configuration = Get-Content -LiteralPath $path -Raw | ConvertFrom-Json
        $index = 0
        foreach ($connector in $configuration.PurchasedApps.Connectors) {
            if ($null -ne $connector.SoftwareAppId) { $known[$index] = [int]$connector.SoftwareAppId }
            $index++
        }
    }
}
foreach ($key in $central.Keys) {
    if ($key -match '^PurchasedApps:Connectors:(\d+):SoftwareAppId$') { $known[[int]$Matches[1]] = [int]$central[$key] }
}
$existing = @($known.Keys | Where-Object { $known[$_] -eq $SoftwareAppId })
if ($existing.Count -gt 1) { throw 'This app already has duplicate registrations. Resolve them before continuing.' }
if ($ConnectorIndex -eq -1) {
    if ($existing.Count -eq 1) { $ConnectorIndex = $existing[0] }
    else { $ConnectorIndex = 0; while ($known.ContainsKey($ConnectorIndex)) { $ConnectorIndex++ } }
}
if ($known.ContainsKey($ConnectorIndex) -and $known[$ConnectorIndex] -ne $SoftwareAppId) { throw 'That connector index belongs to another app.' }
if ($existing.Count -eq 1 -and $existing[0] -ne $ConnectorIndex) { throw 'Use this app''s existing connector index.' }
$prefix = "PurchasedApps:Connectors:${ConnectorIndex}:"
$ssoEnabled = [bool]$EnableSso
if (-not $PSBoundParameters.ContainsKey('EnableSso') -and $existing.Count -eq 1) {
    if ($central.ContainsKey($prefix + 'SsoEnabled')) { $ssoEnabled = $central[$prefix + 'SsoEnabled'] -eq 'true' }
    elseif ($ConnectorIndex -lt $defaults.PurchasedApps.Connectors.Count) { $ssoEnabled = [bool]$defaults.PurchasedApps.Connectors[$ConnectorIndex].SsoEnabled }
}
$adapter = 'prista-sso'
if ($central.ContainsKey($prefix + 'Adapter')) { $adapter = $central[$prefix + 'Adapter'] }
elseif ($existing.Count -eq 1) {
    $defaults = Get-Content -LiteralPath (Join-Path (Split-Path -Parent $apiProject) 'appsettings.json') -Raw | ConvertFrom-Json
    if ($ConnectorIndex -lt $defaults.PurchasedApps.Connectors.Count -and $defaults.PurchasedApps.Connectors[$ConnectorIndex].Adapter) {
        $adapter = [string]$defaults.PurchasedApps.Connectors[$ConnectorIndex].Adapter
    }
}
$secretReference = "PurchasedAppSecrets:$AppKey"
if ($EnableTasks) { $adapter = 'prista-tasks-v1' }
if ($central.ContainsKey($prefix + 'SecretReference') -and $central[$prefix + 'SecretReference'] -ne $secretReference) {
    throw 'The existing registration uses another AppKey. Keep its original AppKey to preserve credentials.'
}
if ($destination.ContainsKey("${DestinationSection}:SoftwareAppId") -and [int]$destination["${DestinationSection}:SoftwareAppId"] -ne $SoftwareAppId) {
    throw 'The destination project is already configured for another app. Use a separate deployment configuration.'
}
if ($DryRun) {
    [pscustomobject]@{ SoftwareAppId = $SoftwareAppId; ConnectorIndex = $ConnectorIndex; Adapter = $adapter;
        ApiOrigin = $AppApiOrigin; FrontendOrigin = $AppFrontendOrigin; DestinationProject = $destinationPath;
        DestinationSection = $DestinationSection; SsoEnabled = $ssoEnabled } | ConvertTo-Json
    return
}
$credential = $central[$secretReference]
$destinationCredential = $destination["${DestinationSection}:ConnectorSecret"]
if ($credential -and $destinationCredential -and $credential -ne $destinationCredential) { throw 'The two existing credentials differ. No configuration was changed.' }
if (-not $credential) { $credential = $destinationCredential }
if (-not $credential) {
    $bytes = New-Object byte[] 32
    $generator = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $generator.GetBytes($bytes); $credential = [Convert]::ToBase64String($bytes) } finally { $generator.Dispose() }
}
if ($credential.Length -lt 32) { throw 'The existing connector credential is too short. No configuration was changed.' }
foreach ($key in $central.Keys) {
    if ($key -like 'PurchasedAppSecrets:*' -and $key -ne $secretReference -and $central[$key] -eq $credential) { throw 'Another app uses this credential. Each app requires its own credential.' }
}
$centralUpdate = @{
    'PurchasedApps:Issuer' = $issuer; 'PurchasedApps:FrontendOrigin' = $PristaFrontendOrigin.TrimEnd('/')
    ($prefix + 'SoftwareAppId') = "$SoftwareAppId"; ($prefix + 'Adapter') = $adapter
    ($prefix + 'ApiOrigin') = $AppApiOrigin.TrimEnd('/'); ($prefix + 'FrontendOrigin') = $AppFrontendOrigin.TrimEnd('/')
    ($prefix + 'SecretReference') = $secretReference; ($prefix + 'Enabled') = 'true'
    ($prefix + 'SsoEnabled') = $ssoEnabled.ToString().ToLowerInvariant(); $secretReference = $credential
}
$destinationUpdate = @{
    ("${DestinationSection}:Enabled") = 'true'; ("${DestinationSection}:SoftwareAppId") = "$SoftwareAppId"
    ("${DestinationSection}:Issuer") = $issuer; ("${DestinationSection}:ApiOrigin") = $PristaApiOrigin.TrimEnd('/')
    ("${DestinationSection}:FrontendOrigin") = $PristaFrontendOrigin.TrimEnd('/'); ("${DestinationSection}:ConnectorSecret") = $credential
}
if ($DestinationSection -eq 'PristaIntegration') { $destinationUpdate['PristaIntegration:PortalUrl'] = $PristaFrontendOrigin.TrimEnd('/') + '/my-apps' }
if ($EnableTasks) { $destinationUpdate['PristaTasks:Enabled'] = 'true' }
# Send credentials over stdin, never through process arguments, files, or console output.
$destinationUpdate | ConvertTo-Json | & dotnet user-secrets set --project $destinationPath
if ($LASTEXITCODE -ne 0) { throw 'Destination configuration failed. Central enablement was not changed.' }
$centralUpdate | ConvertTo-Json | & dotnet user-secrets set --project $apiProject
if ($LASTEXITCODE -ne 0) { throw 'Central registration failed. The destination is configured; retry with the same AppKey to preserve its credential.' }
$credential = $null; $destinationCredential = $null; $central = $null; $destination = $null
Write-Output "Registered app $SoftwareAppId at connector index $ConnectorIndex. Existing credentials were preserved."
Write-Output 'Apply destination migrations and restart both APIs. Enable SSO only after the app passes the contract suite.'
