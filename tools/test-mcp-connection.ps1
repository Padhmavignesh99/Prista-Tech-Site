[CmdletBinding()]
param(
    [uri]$BaseUrl = 'http://localhost:5200',
    [Security.SecureString]$AccessToken
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Net.Http
if (-not $BaseUrl.IsAbsoluteUri -or $BaseUrl.UserInfo -or $BaseUrl.Query -or $BaseUrl.Fragment -or
    $BaseUrl.AbsolutePath -ne '/' -or
    ($BaseUrl.Scheme -ne 'https' -and -not ($BaseUrl.Scheme -eq 'http' -and $BaseUrl.IsLoopback))) {
    throw 'BaseUrl must be an HTTPS origin or an HTTP loopback origin, without a path or credentials.'
}
if (-not $AccessToken) { $AccessToken = Read-Host 'Application access token (hidden; without Bearer prefix)' -AsSecureString }
if ($AccessToken.Length -eq 0) { throw 'An application access token is required. See docs/mcp-inspector.md.' }

$handler = New-Object System.Net.Http.HttpClientHandler
$handler.AllowAutoRedirect = $false
$handler.UseCookies = $false
$handler.UseProxy = $false
$client = New-Object System.Net.Http.HttpClient($handler)
$client.Timeout = [TimeSpan]::FromSeconds(30)
$endpoint = New-Object uri($BaseUrl, '/mcp')
$protocol = '2025-11-25'
$pointer = [IntPtr]::Zero
$plainToken = $null

function Invoke-McpRpc($Payload, [switch]$Notification) {
    $request = New-Object System.Net.Http.HttpRequestMessage([System.Net.Http.HttpMethod]::Post, $endpoint)
    $response = $null
    try {
        $request.Headers.Accept.ParseAdd('application/json, text/event-stream')
        $request.Headers.Add('MCP-Protocol-Version', $script:protocol)
        $request.Content = New-Object System.Net.Http.StringContent(($Payload | ConvertTo-Json -Depth 20 -Compress), [Text.Encoding]::UTF8, 'application/json')
        try { $response = $client.SendAsync($request).GetAwaiter().GetResult() }
        catch { throw 'Could not reach MCP. Verify the API is running and BaseUrl matches its listening address.' }
        $status = [int]$response.StatusCode
        $correlation = ''
        if ($response.Headers.Contains('x-correlation-id')) {
            $correlation = ' Correlation ID: ' + (($response.Headers.GetValues('x-correlation-id')) -join ',')
        }
        if ($status -eq 401) { throw "MCP rejected the bearer token (401). Log in again, complete 2FA if required, and use the final application token.$correlation" }
        if ($status -eq 403) { throw "MCP denied access (403). Check this account's permissions.$correlation" }
        if (-not $response.IsSuccessStatusCode) { throw "MCP returned HTTP $status. Check endpoint configuration and API logs.$correlation" }
        if ($Notification) { return }
        $body = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        if ($body.Length -gt 1048576) { throw 'MCP response exceeded the diagnostic size limit.' }
        if ($response.Content.Headers.ContentType.MediaType -eq 'text/event-stream') {
            # Streamable HTTP may return SSE even though this is a POST request.
            $body = (($body -split '\r?\n' | Where-Object { $_.StartsWith('data:') } |
                ForEach-Object { $_.Substring(5).TrimStart() }) -join "`n")
        }
        try { $rpc = $body | ConvertFrom-Json }
        catch { throw 'MCP returned an invalid JSON-RPC response.' }
        if ($rpc.PSObject.Properties.Name -contains 'error') { throw "MCP returned a JSON-RPC error for $($Payload.method). Check API logs.$correlation" }
        if ($rpc.jsonrpc -ne '2.0' -or $rpc.id -ne $Payload.id -or -not ($rpc.PSObject.Properties.Name -contains 'result')) {
            throw 'MCP response is missing the expected JSON-RPC result or request ID.'
        }
        return $rpc.result
    }
    finally {
        if ($response) { $response.Dispose() }
        $request.Dispose()
    }
}

try {
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($AccessToken)
    $plainToken = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer).Trim()
    if ($plainToken -match '\s' -or -not $plainToken) { throw 'Supply only the token, without the Bearer prefix or whitespace.' }
    $client.DefaultRequestHeaders.Authorization = New-Object System.Net.Http.Headers.AuthenticationHeaderValue('Bearer', $plainToken)
    $initialized = Invoke-McpRpc @{ jsonrpc = '2.0'; id = 1; method = 'initialize'; params = @{
        protocolVersion = $protocol; capabilities = @{}; clientInfo = @{ name = 'prista-mcp-check'; version = '1' }
    } }
    if ($initialized.protocolVersion -notin @('2025-03-26', '2025-06-18', '2025-11-25')) {
        throw 'MCP negotiated an unsupported protocol version. Update this diagnostic client.'
    }
    $script:protocol = $initialized.protocolVersion
    Write-Output "PASS initialize (protocol $protocol)."
    Invoke-McpRpc @{ jsonrpc = '2.0'; method = 'notifications/initialized' } -Notification
    $names = @()
    $cursor = $null
    $pageCount = 0
    do {
        $parameters = @{}
        if ($cursor) { $parameters.cursor = $cursor }
        $listed = Invoke-McpRpc @{ jsonrpc = '2.0'; id = 2; method = 'tools/list'; params = $parameters }
        $names += @($listed.tools | ForEach-Object { $_.name })
        $cursor = $listed.nextCursor
        $pageCount++
        if ($cursor -and $pageCount -ge 100) { throw 'MCP tool pagination exceeded 100 pages.' }
    } while ($cursor)
    $required = @('discover_actions', 'inspect_action', 'execute_action', 'list_attachments',
        'list_purchased_apps', 'inspect_app_action', 'execute_app_action', 'get_app_execution')
    $missing = @($required | Where-Object { $_ -notin $names })
    if ($missing.Count) { throw ('MCP is missing required tools: ' + ($missing -join ', ')) }
    Write-Output "PASS tools/list ($($names.Count) tools; all required application tools present)."
    $discovered = Invoke-McpRpc @{ jsonrpc = '2.0'; id = 3; method = 'tools/call'; params = @{ name = 'discover_actions'; arguments = @{} } }
    if ($discovered.isError) { throw 'discover_actions returned a tool error. Check account permissions and API logs.' }
    $textBlocks = @($discovered.content | Where-Object { $_.type -eq 'text' } | ForEach-Object { $_.text })
    try { $actions = ($textBlocks -join "`n") | ConvertFrom-Json }
    catch { throw 'discover_actions did not return the expected application data.' }
    if (-not ($actions.PSObject.Properties.Name -contains 'actions')) { throw 'discover_actions response is missing actions.' }
    Write-Output "PASS tools/call discover_actions ($(@($actions.actions).Count) permitted actions)."
    Write-Output 'MCP bearer-token connection verified. No application write actions were called.'
}
finally {
    $client.DefaultRequestHeaders.Authorization = $null
    $plainToken = $null
    if ($pointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
    $client.Dispose()
    $handler.Dispose()
}
