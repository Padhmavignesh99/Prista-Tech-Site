param([switch]$SkipInstall)
$ErrorActionPreference = 'Stop'
$projectDirectory = Split-Path -Parent $PSScriptRoot
if (-not $SkipInstall) { & (Join-Path $PSScriptRoot 'setup-harness.ps1') }
# The API owns port 5300 and launches user runtimes on demand. No separate dsh
# command is needed, and no tokenized Harness startup URL is exposed here.
Push-Location -LiteralPath $projectDirectory
try {
    & dotnet run --project API/API.csproj --launch-profile http
    if ($LASTEXITCODE -ne 0) { throw 'The API failed to start. Check its startup output.' }
} finally { Pop-Location }
