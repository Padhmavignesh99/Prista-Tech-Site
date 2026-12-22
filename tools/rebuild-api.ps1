param(
    [ValidateSet('Debug', 'Release')]
    [string]$Configuration = 'Debug'
)

$ErrorActionPreference = 'Stop'
$repositoryPath = Split-Path -Parent $PSScriptRoot
$outputPath = [System.IO.Path]::GetFullPath((Join-Path $repositoryPath "API/bin/$Configuration/net10.0"))
$executablePath = Join-Path $outputPath 'API.exe'
$assemblyPath = Join-Path $outputPath 'API.dll'

# Stop only this checkout's API in the selected configuration. Never stop every
# dotnet process: Visual Studio and other applications may be running alongside it.
$apiProcesses = Get-CimInstance Win32_Process | Where-Object {
    $_.ExecutablePath -eq $executablePath -or
    ($_.Name -eq 'dotnet.exe' -and $_.CommandLine -match
        ('(?i)(?:"' + [regex]::Escape($assemblyPath) + '"|(?<=\s)' + [regex]::Escape($assemblyPath) + '(?=\s|$))'))
}
foreach ($apiProcess in $apiProcesses) {
    $runningProcess = Get-Process -Id $apiProcess.ProcessId -ErrorAction SilentlyContinue
    if ($null -eq $runningProcess) { continue }
    # Recheck the executable identity in case the process exited during discovery.
    if ($runningProcess.Path -ne $apiProcess.ExecutablePath) { continue }
    Write-Host "Stopping local API process $($runningProcess.Id) to release build files."
    Stop-Process -InputObject $runningProcess
    if (-not $runningProcess.WaitForExit(10000)) {
        throw "Local API process $($runningProcess.Id) did not exit; build cancelled."
    }
}

Push-Location -LiteralPath $repositoryPath
try {
    & dotnet build E-Commerence.sln --configuration $Configuration --nologo
    if ($LASTEXITCODE -ne 0) { throw "Build failed with exit code $LASTEXITCODE." }
} finally {
    Pop-Location
}
