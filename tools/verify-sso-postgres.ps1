[CmdletBinding()]
param([string]$MaintenanceRoot)
$ErrorActionPreference = 'Stop'
$repository = Split-Path -Parent $PSScriptRoot
$centralProject = Join-Path $repository 'API/API.csproj'
$centralTests = Join-Path $repository 'API.IntegrationTests/API.IntegrationTests.csproj'
if (-not $MaintenanceRoot) {
    $codeDirectory = Split-Path -Parent (Split-Path -Parent $repository)
    $MaintenanceRoot = Join-Path $codeDirectory 'Maintenance-Management-System-main/Maintenance-Management-System-main'
}
$maintenanceTests = Join-Path $MaintenanceRoot 'maintsys-api/MMS.IntegrationTests/MMS.IntegrationTests.csproj'
if (-not (Test-Path -LiteralPath $maintenanceTests)) { throw 'The Maintenance integration test project is required. Supply -MaintenanceRoot.' }

function Read-VerificationConnection {
    if ($env:PRISTA_TEST_POSTGRES) { return $env:PRISTA_TEST_POSTGRES }
    $connection = $null
    try {
        foreach ($name in @('appsettings.json', 'appsettings.Development.json', 'appsettings.Local.json')) {
            $path = Join-Path (Split-Path -Parent $centralProject) $name
            if (Test-Path -LiteralPath $path) {
                $configuration = Get-Content -LiteralPath $path -Raw | ConvertFrom-Json
                if ($configuration.ConnectionStrings.PostgreSql) { $connection = [string]$configuration.ConnectionStrings.PostgreSql }
            }
        }
        $secretLines = & dotnet user-secrets list --json --project $centralProject 2>$null
        if ($LASTEXITCODE -ne 0) { throw 'Secret-store inspection failed.' }
        $secretText = $secretLines -join [Environment]::NewLine
        $start = $secretText.IndexOf('{'); $end = $secretText.LastIndexOf('}')
        if ($start -ge 0 -and $end -ge $start) {
            $secrets = $secretText.Substring($start, $end - $start + 1) | ConvertFrom-Json
            if ($secrets.'ConnectionStrings:PostgreSql') { $connection = [string]$secrets.'ConnectionStrings:PostgreSql' }
        }
        if ($env:ConnectionStrings__PostgreSql) { $connection = $env:ConnectionStrings__PostgreSql }
    }
    catch { throw 'Unable to read PostgreSQL verification settings. No credentials were printed or configuration changed.' }
    if (-not $connection) { throw 'Set PRISTA_TEST_POSTGRES to a local PostgreSQL connection with CREATE DATABASE permission.' }
    return $connection
}

$previousCentral = $env:PRISTA_TEST_POSTGRES
$previousMaintenance = $env:MMS_TEST_POSTGRES
try {
    $env:PRISTA_TEST_POSTGRES = Read-VerificationConnection
    # The central fixture refuses remote servers and creates/drops only its own
    # UUID-named test database. It verifies the real logout HTTP endpoint first.
    & dotnet test $centralTests --no-restore --filter 'FullyQualifiedName~Real_postgres_central_logout_endpoint' --logger 'console;verbosity=normal'
    if ($LASTEXITCODE -ne 0) { throw 'Central PostgreSQL verification failed; Maintenance tests were not started.' }
    # Use exactly the same loopback connection already checked by that fixture.
    # Maintenance creates independent mms_test_<UUID> databases and applies its
    # actual versioned PostgreSQL migrations before running each test case.
    $env:MMS_TEST_POSTGRES = $env:PRISTA_TEST_POSTGRES
    & dotnet test $maintenanceTests --no-restore --filter 'FullyQualifiedName~PristaConnectionTests' --logger 'console;verbosity=normal'
    if ($LASTEXITCODE -ne 0) { throw 'Maintenance PostgreSQL verification failed.' }
    Write-Output 'PostgreSQL SSO verification passed. Existing application databases and configuration were not changed.'
}
finally {
    $env:PRISTA_TEST_POSTGRES = $previousCentral
    $env:MMS_TEST_POSTGRES = $previousMaintenance
    $previousCentral = $null; $previousMaintenance = $null
}
