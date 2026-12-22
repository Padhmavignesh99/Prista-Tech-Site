[CmdletBinding()]
param([string]$ProfilePath = (Join-Path $env:LOCALAPPDATA 'PristaTech/Word/connector.json'))
$ErrorActionPreference = 'Stop'
$wordProfile = Get-Content -LiteralPath $ProfilePath -Raw | ConvertFrom-Json
$uri = [uri]$wordProfile.WORD_API_ORIGIN
if ($uri.Scheme -ne 'http' -or -not $uri.IsLoopback -or $uri.Port -le 0) { throw 'This development launcher requires an HTTP loopback API origin. Use your managed HTTPS server in production.' }
$allowed = @('PRISTA_SSO_ENABLED','PRISTA_SOFTWARE_APP_ID','PRISTA_ISSUER','PRISTA_API_ORIGIN','PRISTA_CENTRAL_FRONTEND_ORIGIN',
    'PRISTA_CONNECTOR_SECRET','PRISTA_SESSION_KEY','PRISTA_FRONTEND_URL','PRISTA_DB_PATH','PRISTA_COOKIE_SECURE','PRISTA_PUBLIC_API_ORIGIN')
$previous = @{}
try {
    foreach ($name in $allowed) {
        $previous[$name] = [Environment]::GetEnvironmentVariable($name,'Process')
        [Environment]::SetEnvironmentVariable($name, [string]$wordProfile.$name, 'Process')
    }
    Push-Location (Join-Path $wordProfile.WORD_ROOT 'backend')
    try {
        $bindHost = $uri.DnsSafeHost
        if ($bindHost -eq 'localhost') { $bindHost = '127.0.0.1' }
        & (Join-Path $wordProfile.WORD_ROOT '.venv/Scripts/python.exe') -m uvicorn app:app --host $bindHost --port $uri.Port
        if ($LASTEXITCODE -ne 0) { throw 'Word API stopped with an error. Check the startup log above.' }
    } finally { Pop-Location }
} finally {
    foreach ($name in $previous.Keys) { [Environment]::SetEnvironmentVariable($name,$previous[$name],'Process') }
    $wordProfile = $null
}
