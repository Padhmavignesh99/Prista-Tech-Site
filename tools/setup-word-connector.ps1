[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidateRange(1,2147483647)][int]$SoftwareAppId,
    [Parameter(Mandatory)][string]$WordRoot,
    [string]$PristaApiOrigin = 'http://127.0.0.1:5200',
    [string]$PristaFrontendOrigin = 'http://localhost:4200',
    [string]$WordApiOrigin = 'http://localhost:8000',
    [string]$WordFrontendOrigin = 'http://localhost:4000',
    [string]$ProfilePath = (Join-Path $env:LOCALAPPDATA 'PristaTech/Word/connector.json')
)
$ErrorActionPreference = 'Stop'
$WordRoot = (Resolve-Path -LiteralPath $WordRoot).Path
$python = Join-Path $WordRoot '.venv/Scripts/python.exe'
$backend = Join-Path $WordRoot 'backend'
if (-not (Test-Path -LiteralPath $python) -or -not (Test-Path -LiteralPath (Join-Path $backend 'prista.py'))) {
    throw 'Install the Word Prista integration and its Python requirements before registering the connector.'
}
foreach ($originText in @($PristaApiOrigin,$PristaFrontendOrigin,$WordApiOrigin,$WordFrontendOrigin)) {
    $uri = [uri]$originText
    if (-not $uri.IsAbsoluteUri -or $uri.UserInfo -or $uri.Query -or $uri.Fragment -or $uri.AbsolutePath -ne '/' -or $uri.Port -eq 0 -or
        -not ($uri.Scheme -eq 'https' -or ($uri.Scheme -eq 'http' -and $uri.IsLoopback))) {
        throw 'Origins must be HTTPS or HTTP loopback origins, without paths, credentials, or port zero.'
    }
}
$apiProject = Join-Path (Split-Path -Parent $PSScriptRoot) 'API/API.csproj'
$secretOutput = & dotnet user-secrets list --json --project $apiProject 2>$null
if ($LASTEXITCODE -ne 0) { throw 'Could not read the Prista API development secret store.' }
$secretText = $secretOutput -join [Environment]::NewLine
$first = $secretText.IndexOf('{'); $last = $secretText.LastIndexOf('}')
if ($first -lt 0 -or $last -lt $first) { throw 'The secret store did not return JSON.' }
$central = @{}
foreach ($property in ($secretText.Substring($first,$last-$first+1) | ConvertFrom-Json).PSObject.Properties) { $central[$property.Name] = [string]$property.Value }
$defaults = Get-Content -LiteralPath (Join-Path (Split-Path -Parent $apiProject) 'appsettings.json') -Raw | ConvertFrom-Json
$issuer = [string]$defaults.PurchasedApps.Issuer
if ($central.ContainsKey('PurchasedApps:Issuer')) { $issuer = $central['PurchasedApps:Issuer'] }
if ($central.ContainsKey('PurchasedApps:FrontendOrigin')) {
    if ($PSBoundParameters.ContainsKey('PristaFrontendOrigin') -and $PristaFrontendOrigin.TrimEnd('/') -ne $central['PurchasedApps:FrontendOrigin'].TrimEnd('/')) {
        throw 'Keep the existing central frontend origin so other app registrations are preserved.'
    }
    $PristaFrontendOrigin = $central['PurchasedApps:FrontendOrigin']
}
$known = @{}
for ($index = 0; $index -lt $defaults.PurchasedApps.Connectors.Count; $index++) { $known[$index] = [int]$defaults.PurchasedApps.Connectors[$index].SoftwareAppId }
foreach ($key in $central.Keys) { if ($key -match '^PurchasedApps:Connectors:(\d+):SoftwareAppId$') { $known[[int]$matches[1]] = [int]$central[$key] } }
$indices = @($known.Keys | Where-Object { $known[$_] -eq $SoftwareAppId })
if ($indices.Count -gt 1) { throw 'This app has duplicate connector mappings. Correct them before registration.' }
if ($indices.Count) { $index = $indices[0] } else { $index = 0; while ($known.ContainsKey($index)) { $index++ } }
$prefix = "PurchasedApps:Connectors:${index}:"
$reference = $central[$prefix + 'SecretReference']
if (-not $reference) { $reference = 'PurchasedAppSecrets:Word' }
$existing = @{}
if (Test-Path -LiteralPath $ProfilePath) {
    foreach ($property in (Get-Content -LiteralPath $ProfilePath -Raw | ConvertFrom-Json).PSObject.Properties) { $existing[$property.Name] = [string]$property.Value }
    if ([int]$existing['PRISTA_SOFTWARE_APP_ID'] -ne $SoftwareAppId) { throw 'This Word profile belongs to another catalog app. Use a separate profile path.' }
}
$credential = $central[$reference]
if ($credential -and $existing['PRISTA_CONNECTOR_SECRET'] -and $credential -ne $existing['PRISTA_CONNECTOR_SECRET']) {
    throw 'The existing Word and central connector credentials differ. No configuration was changed.'
}
if (-not $credential) { $credential = $existing['PRISTA_CONNECTOR_SECRET'] }
function New-WordSecret {
    $bytes = New-Object byte[] 32
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes); return [Convert]::ToBase64String($bytes).Replace('+','-').Replace('/','_') } finally { $rng.Dispose() }
}
if (-not $credential) { $credential = New-WordSecret }
foreach ($key in $central.Keys) {
    if ($key -like 'PurchasedAppSecrets:*' -and $key -ne $reference -and $central[$key] -eq $credential) { throw 'Each app must have its own connector credential.' }
}
$key = $existing['PRISTA_SESSION_KEY']
if (-not $key) { $key = $env:PRISTA_SESSION_KEY }
$database = $existing['PRISTA_DB_PATH']
if (-not $database) { $database = Join-Path $backend 'prista.sqlite3' }
if (-not $key -and (Test-Path -LiteralPath $database)) {
    $count = & $python -c "import sqlite3,sys,pathlib; c=sqlite3.connect(pathlib.Path(sys.argv[1]).as_uri()+'?mode=ro',uri=True); print(c.execute('SELECT count(*) FROM cloud_sessions').fetchone()[0] if c.execute('SELECT count(*) FROM sqlite_master WHERE name=?',('cloud_sessions',)).fetchone()[0] else 0)" $database
    if ($LASTEXITCODE -ne 0) { throw 'Could not inspect the existing Word session store safely.' }
    if ([int]$count -gt 0) { throw 'Word has stored provider sessions. Supply its existing PRISTA_SESSION_KEY through the environment; a new key would invalidate those sessions.' }
}
if (-not $key) { $key = New-WordSecret }
$key | & $python -c "import sys; from cryptography.fernet import Fernet; Fernet(sys.stdin.readline().strip().encode())"
if ($LASTEXITCODE -ne 0) { throw 'The Word session encryption key is invalid.' }
$wordProfile = @{
    PRISTA_SSO_ENABLED = 'true'; PRISTA_SOFTWARE_APP_ID = "$SoftwareAppId"; PRISTA_ISSUER = $issuer
    PRISTA_API_ORIGIN = $PristaApiOrigin.TrimEnd('/'); PRISTA_CENTRAL_FRONTEND_ORIGIN = $PristaFrontendOrigin.TrimEnd('/')
    PRISTA_CONNECTOR_SECRET = $credential; PRISTA_SESSION_KEY = $key
    PRISTA_FRONTEND_URL = $WordFrontendOrigin.TrimEnd('/'); PRISTA_DB_PATH = $database
    PRISTA_PUBLIC_API_ORIGIN = $WordApiOrigin.TrimEnd('/')
    PRISTA_COOKIE_SECURE = (([uri]$WordApiOrigin).Scheme -eq 'https').ToString().ToLowerInvariant()
    WORD_ROOT = $WordRoot; WORD_API_ORIGIN = $WordApiOrigin.TrimEnd('/')
}
$directory = Split-Path -Parent ([IO.Path]::GetFullPath($ProfilePath))
[IO.Directory]::CreateDirectory($directory) | Out-Null
$userSid = [Security.Principal.WindowsIdentity]::GetCurrent().User
$acl = Get-Acl -LiteralPath $directory
$rules = @($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]))
$unsafeRules = @($rules | Where-Object { $_.AccessControlType -eq 'Allow' -and $_.IdentityReference.Value -notin @($userSid.Value,'S-1-5-18') })
$userRules = @($rules | Where-Object { $_.IdentityReference.Value -eq $userSid.Value -and $_.AccessControlType -eq 'Allow' -and
    ($_.FileSystemRights -band [Security.AccessControl.FileSystemRights]::FullControl) -eq [Security.AccessControl.FileSystemRights]::FullControl })
if (-not $acl.AreAccessRulesProtected -or $unsafeRules.Count -or -not $userRules.Count) {
    # Modify only the DACL on the existing descriptor. Replacing an entire new
    # descriptor can request audit/owner privileges unnecessary for a private file.
    $acl.SetAccessRuleProtection($true,$false)
    foreach ($rule in @($acl.GetAccessRules($true,$false,[Security.Principal.SecurityIdentifier]))) { $acl.RemoveAccessRuleSpecific($rule) }
    foreach ($sid in @($userSid, (New-Object Security.Principal.SecurityIdentifier 'S-1-5-18'))) {
        $acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow')))
    }
    Set-Acl -LiteralPath $directory -AclObject $acl
}
$temporary = Join-Path $directory ('connector-' + [guid]::NewGuid().ToString('N') + '.tmp')
[IO.File]::WriteAllText($temporary, ($wordProfile | ConvertTo-Json), (New-Object Text.UTF8Encoding($false)))
Move-Item -LiteralPath $temporary -Destination ([IO.Path]::GetFullPath($ProfilePath)) -Force
@{
    ($prefix + 'SoftwareAppId') = "$SoftwareAppId"; ($prefix + 'Adapter') = 'prista-tasks-v1'
    ($prefix + 'ApiOrigin') = $WordApiOrigin.TrimEnd('/'); ($prefix + 'FrontendOrigin') = $WordFrontendOrigin.TrimEnd('/')
    ($prefix + 'SecretReference') = $reference; ($prefix + 'Enabled') = 'true'; ($prefix + 'SsoEnabled') = 'true'; $reference = $credential
} | ConvertTo-Json | & dotnet user-secrets set --project $apiProject
if ($LASTEXITCODE -ne 0) { throw 'Central registration failed. The private Word profile was preserved; rerun to reuse its credentials.' }
$runtimePath = Join-Path $WordRoot 'frontend/public/prista-runtime.js'
[IO.File]::WriteAllText($runtimePath, ('window.pristaWordConfig = ' + (@{ apiBase = $WordApiOrigin.TrimEnd('/') } | ConvertTo-Json -Compress) + ';'), (New-Object Text.UTF8Encoding($false)))
$credential = $null; $key = $null; $central = $null; $wordProfile = $null; $existing = $null
Write-Output "Registered Word app $SoftwareAppId at connector index $index. Other app registrations were preserved."
Write-Output "Private startup profile: $ProfilePath"
Write-Output 'Start Word with tools/start-word-api.ps1, restart the central API, and refresh MCP discovery.'
