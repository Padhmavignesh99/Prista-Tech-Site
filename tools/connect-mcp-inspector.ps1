[CmdletBinding()]
param(
    [uri]$BaseUrl = 'http://localhost:5200',
    [Management.Automation.PSCredential]$Credential,
    [switch]$VerifyOnly
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Net.Http
if (-not $BaseUrl.IsAbsoluteUri -or $BaseUrl.UserInfo -or $BaseUrl.Query -or $BaseUrl.Fragment -or
    $BaseUrl.AbsolutePath -ne '/' -or
    ($BaseUrl.Scheme -ne 'https' -and -not ($BaseUrl.Scheme -eq 'http' -and $BaseUrl.IsLoopback))) {
    throw 'BaseUrl must be an HTTPS origin or an HTTP loopback origin, without a path or credentials.'
}
if (-not $Credential) {
    $email = Read-Host 'Application email'
    $password = Read-Host 'Application password (hidden)' -AsSecureString
    $Credential = New-Object Management.Automation.PSCredential($email, $password)
}

$handler = New-Object System.Net.Http.HttpClientHandler
$handler.AllowAutoRedirect = $false
$handler.UseCookies = $false
$handler.UseProxy = $false
$client = New-Object System.Net.Http.HttpClient($handler)
$client.Timeout = [TimeSpan]::FromSeconds(30)
$client.DefaultRequestHeaders.Add('X-Prista-Client', 'capacitor')
$secureToken = $null
$temporaryDirectory = $null
$login = $null

function Invoke-Login($Path, $InputData) {
    $content = New-Object System.Net.Http.StringContent(($InputData | ConvertTo-Json -Compress), [Text.Encoding]::UTF8, 'application/json')
    $response = $null
    try {
        try { $response = $client.PostAsync((New-Object uri($BaseUrl, $Path)), $content).GetAwaiter().GetResult() }
        catch { throw 'Could not reach the application login API. Confirm the API is running and BaseUrl is correct.' }
        if (-not $response.IsSuccessStatusCode) {
            throw "Application login failed (HTTP $([int]$response.StatusCode)). Check your credentials or verification code; no MCP connection was attempted."
        }
        return ($response.Content.ReadAsStringAsync().GetAwaiter().GetResult() | ConvertFrom-Json)
    }
    finally {
        if ($response) { $response.Dispose() }
        $content.Dispose()
    }
}

try {
    # Use the API's existing native-client login; never mint tokens or bypass session validation.
    $loginBody = @{ email = $Credential.UserName; password = $Credential.GetNetworkCredential().Password; deviceName = 'MCP Inspector' }
    try { $login = Invoke-Login '/api/auth/login' $loginBody }
    finally { $loginBody.password = $null; $loginBody = $null }
    if ($login.requiresTwoFactor) {
        $code = Read-Host 'Two-factor verification code (hidden)' -AsSecureString
        $codePointer = [IntPtr]::Zero
        $verification = $null
        try {
            $codePointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($code)
            $verification = @{ twoFactorToken = $login.twoFactorToken; code = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($codePointer); deviceName = 'MCP Inspector' }
            $login = Invoke-Login '/api/auth/twofactor/verify' $verification
        }
        finally {
            if ($verification) { $verification.code = $null; $verification = $null }
            if ($codePointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($codePointer) }
            $code.Dispose()
        }
    }
    if ($login.requiresTwoFactor -or [string]::IsNullOrWhiteSpace($login.token)) {
        throw 'Login did not return a final access token. Complete application sign-in before connecting MCP.'
    }
    $secureToken = ConvertTo-SecureString $login.token -AsPlainText -Force
    & (Join-Path $PSScriptRoot 'test-mcp-connection.ps1') -BaseUrl $BaseUrl -AccessToken $secureToken
    if ($VerifyOnly) { return }

    if ($env:OS -ne 'Windows_NT') { throw 'The Inspector launcher currently supports Windows. Use -VerifyOnly or the manual Inspector instructions on other platforms.' }
    $temporaryDirectory = Join-Path ([IO.Path]::GetTempPath()) ('prista-inspector-' + [guid]::NewGuid().ToString('N'))
    [IO.Directory]::CreateDirectory($temporaryDirectory) | Out-Null
    # Restrict access before writing the short-lived login token to Inspector's session configuration.
    $acl = Get-Acl -LiteralPath $temporaryDirectory
    $acl.SetAccessRuleProtection($true, $false)
    $identity = [Security.Principal.WindowsIdentity]::GetCurrent().User
    $rule = New-Object Security.AccessControl.FileSystemAccessRule($identity, 'FullControl', 'ContainerInherit, ObjectInherit', 'None', 'Allow')
    $acl.AddAccessRule($rule)
    Set-Acl -LiteralPath $temporaryDirectory -AclObject $acl
    $configPath = Join-Path $temporaryDirectory 'inspector.json'
    $config = @{ mcpServers = @{ prista = @{ type = 'http'; url = (New-Object uri($BaseUrl, '/mcp')).AbsoluteUri;
        headers = @{ Authorization = 'Bearer ' + $login.token } } } } | ConvertTo-Json -Depth 6
    [IO.File]::WriteAllText($configPath, $config, (New-Object Text.UTF8Encoding($false)))
    $config = $null
    $login = $null
    Write-Output 'Starting MCP Inspector with PristaTech bearer authentication preconfigured.'
    Write-Output 'Open the local URL printed by Inspector and connect the prista server. Keep this terminal open; press Ctrl+C when finished.'
    & npx.cmd '@modelcontextprotocol/inspector' '--config' $configPath
    if ($LASTEXITCODE -ne 0) { throw "Inspector exited with code $LASTEXITCODE. Check Node/npm installation and Inspector output." }
}
finally {
    $login = $null
    if ($secureToken) { $secureToken.Dispose() }
    $client.Dispose()
    $handler.Dispose()
    # Delete only files this helper created, without recursively deleting a computed path.
    if ($temporaryDirectory) {
        $configPath = Join-Path $temporaryDirectory 'inspector.json'
        if (Test-Path -LiteralPath $configPath) { Remove-Item -LiteralPath $configPath -Force }
        [IO.Directory]::Delete($temporaryDirectory)
    }
}
