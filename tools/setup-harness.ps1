$ErrorActionPreference = 'Stop'
$runtimeDirectory = Join-Path $PSScriptRoot 'deepseek-harness'
$nodeVersion = & node -p 'process.versions.node'
if ($LASTEXITCODE -ne 0 -or [version]$nodeVersion -lt [version]'24.9.0') {
    throw 'Install Node.js 24.9 or newer, then run this script again.'
}
Push-Location -LiteralPath $runtimeDirectory
try {
    # Explicitly override user npm settings that suppress required peer packages.
    & npm ci --legacy-peer-deps=false --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'Harness dependency installation failed.' }
    & node 'node_modules/@deepseek-ai/dsh/lib/bin.js' web --help
    if ($LASTEXITCODE -ne 0) { throw 'The official Harness CLI could not start.' }
} finally { Pop-Location }
Write-Host 'Harness installed. Start the API and Angular, then open /chat-brain.'
