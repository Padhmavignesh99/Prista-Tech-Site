# Test the PristaTech MCP connection

PristaTech exposes **Streamable HTTP** at `http://localhost:5200/mcp`. It is a protocol endpoint, not a browser page. An address-bar visit has no bearer header and is expected to return **401**. Signing in to Swagger or another browser tab does not authenticate Inspector.

## Recommended: sign in and launch a configured Inspector

From the repository root in PowerShell:

```powershell
./tools/connect-mcp-inspector.ps1
```

Enter your application email and password at the prompts (password and any two-factor code are hidden). The helper completes the existing application login, verifies initialization/tool listing/read-only action discovery, and launches Inspector with the `Authorization` header already configured (verified with **2.18.0**). Open Inspector's printed local URL and connect **prista**. No manual token copying or OAuth registration is needed.

The helper stores the short-lived access token in a temporary Inspector session file restricted to your Windows account, then deletes it when Inspector exits. Keep the terminal open and press Ctrl+C when finished. Abruptly killing the terminal/PC may prevent cleanup; remove that run's `prista-inspector-*` folder from your Windows temporary directory if this occurs. Do not export or share the server configuration; it contains the token. Sign out/revoke the application's login session when finished if you want to invalidate it immediately. Node/npm must be installed; npx may download Inspector on first use.

To verify login and MCP without launching Inspector, use `./tools/connect-mcp-inspector.ps1 -VerifyOnly`. For another API origin add `-BaseUrl https://your-api.example.com`. The helper accepts an existing PowerShell `PSCredential` through `-Credential` for local automation; do not put passwords in command arguments or scripts. The manual alternatives below remain available.

## Obtain an application access token

Start the API on port 5200 (or substitute its actual address). In Postman, send:

```http
POST http://localhost:5200/api/auth/login
Content-Type: application/json
X-Prista-Client: capacitor
```

```json
{
  "email": "your-email@example.com",
  "password": "your-password"
}
```

Use your own account. The existing `X-Prista-Client: capacitor` client mode returns an access `token` in JSON. Without it, browser login deliberately clears the response token and uses an HttpOnly cookie scoped to `/api`; that cookie cannot authenticate `/mcp`.

If `requiresTwoFactor` is true, the login is not complete. Send `POST /api/auth/twofactor/verify` with the same headers and this body, substituting the login response's `twoFactorToken` and your current verification code:

```json
{
  "twoFactorToken": "challenge-from-login-response",
  "code": "your-verification-code"
}
```

Use the final access `token`, not the two-factor challenge token. Never use a refresh token, Google ID token, or the `MCP_INSPECTOR_API_TOKEN` from Inspector's browser URL as your application access token. Do not paste credentials or tokens into chat, commit them, or include them in screenshots.

## Verify outside Inspector first

From the repository root in PowerShell:

```powershell
./tools/test-mcp-connection.ps1
# For a different API origin:
./tools/test-mcp-connection.ps1 -BaseUrl https://your-api.example.com
```

Paste only the token into the hidden prompt (without `Bearer`). The script sends the authorization header, initializes MCP, sends the initialized notification, lists all tool pages, and calls read-only `discover_actions`. It prints counts and pass/fail messages, not tokens or application records. It does not execute application write actions. A successful run includes:

```text
PASS initialize (protocol 2025-11-25).
PASS tools/list (... tools; all required application tools present).
PASS tools/call discover_actions (... permitted actions).
MCP bearer-token connection verified. No application write actions were called.
```

For a single-request curl sanity check, the following example is for **Bash**, with `MCP_TOKEN` set privately to the application access token:

```bash
curl -i --max-time 30 -X POST http://localhost:5200/mcp \
  -H "Authorization: Bearer $MCP_TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"curl","version":"1"}}}'
```

Expect HTTP 200 **and a JSON-RPC `result` containing `protocolVersion`**. The result may be wrapped in SSE `data:` lines. HTTP 200 with a JSON-RPC error does not prove successful initialization. The verification script checks the result as well as HTTP status.

## Connect MCP Inspector

```powershell
npx @modelcontextprotocol/inspector
```

Open the local browser link printed by Inspector. For Inspector 2.x, edit your server's HTTP configuration and add a custom header; labels may appear under **Edit**, **Settings**, **Headers**, or **Authentication**, depending on the release.

| Setting | Value |
| --- | --- |
| Transport | Streamable HTTP |
| URL | `http://localhost:5200/mcp` |
| Custom header name | `Authorization` |
| Custom header value | `Bearer YOUR_APPLICATION_ACCESS_TOKEN` |

Use one space after `Bearer`. Save and connect. In Inspector's network log, confirm the outgoing POST `initialize` carries the authorization header (some versions redact its value). Do not choose OAuth sign-in for this connection. If a stale OAuth setting overrides the header, clear that server's OAuth state/settings and reconnect with the custom header.

CLI alternative in PowerShell, where `MCP_TOKEN` is a privately supplied environment variable:

```powershell
npx @modelcontextprotocol/inspector --cli http://localhost:5200/mcp --transport http --header "Authorization: Bearer $env:MCP_TOKEN" --method tools/list
```

This CLI passes the header as a process argument; use the hidden-prompt script above when you want to avoid placing the token in process arguments. Inspector's proxy/session token secures the Inspector UI-to-proxy connection; it is separate from the application bearer token. Do not disable either authentication requirement to work around a connection error.

List tools and confirm these eight names are present: `discover_actions`, `inspect_action`, `execute_action`, `list_attachments`, `list_purchased_apps`, `inspect_app_action`, `execute_app_action`, and `get_app_execution`. Then call `discover_actions` with `{}` and check the returned `actions` array. Permissions can legitimately limit this list. Do not call write tools merely to check connectivity.

## Verify DeepSeek Harness / Chat Brain

The API already generates an application-owned `prista-mcp.patch.yml` per workspace. It configures `@deepseek-ai/dsh-mcp-client` with Streamable HTTP, the `/mcp` URL and an `Authorization: Bearer pmcp_...` header. This scoped runtime credential resolves to the active application login on the API; do not replace it with a pasted long-lived token or copy it into Inspector. The overlay enables reconnection and tool synchronization.

1. In an isolated development environment, enable `ApplicationMcp:Enabled` and `DeepSeekHarness:Enabled`. Set `ApplicationMcp:InternalApiBaseUrl` to the API origin reachable by the Harness. Outside Development, follow the [isolation requirements](security.md) before opting in and use HTTPS. Install the runtime with `./tools/setup-harness.ps1` if missing.
2. Sign into the Angular application, open `/chat-brain`, and wait for the runtime. Use **Reconnect apps** if shown; saved sessions and files are preserved.
3. Inspect `GET /api/chat-brain/runtime/application-connection` from the signed-in application or Postman with a valid application bearer token. `connected` means the endpoint probe and workspace tool synchronization passed. `reconnecting` means the endpoint probe passed but the workspace has not synchronized tools.
4. In Chat Brain ask: **“Use the application tools to list my purchased applications and their integration status.”** Verify actual tool activity, not only a fluent answer: successful handshake, `tools/list`, and `tools/call` requests in API diagnostics, and licensed app data matching My Apps. Inspector's legacy handshake is `initialize`; the installed Harness client can negotiate the modern `server/discover` handshake instead. Both are covered by integration checks. A user with no licenses may legitimately get an empty list. Never log authorization header values. A correlation ID can locate a failed request without sharing tokens.

`connected` does not grant access to every product. Maintenance currently advertises only `ensure_account`. Its connector must be configured/enabled on both applications before account setup works; business record actions are separate work. See `tools/setup-maintenance-connector.ps1` and `docs/google-sheets-task-connector.md` for provider setup. Do not enable a connector whose app API or credentials have not been configured.

## Troubleshooting

| Symptom | Cause / next check | Fix |
| --- | --- | --- |
| 401 on initialize; no Authorization in request | Missing custom header | Add `Authorization: Bearer ...` to this server's HTTP request headers. |
| 401 with a header | Wrong/expired token, revoked login, inactive user, wrong issuer/audience/signature, or missing session claims | Complete login/2FA again and use the final application token. Inspect API logs by correlation ID if it persists. |
| 404 on `/.well-known/...` or `/register` after 401 | Inspector fell back to OAuth; these endpoints are not implemented | Supply the bearer header. These 404s do not mean `/mcp` is absent. |
| Login response token is empty | Browser client mode stores authentication in a cookie | Use Postman with `X-Prista-Client: capacitor` for manual token testing. |
| 401 after working earlier | Token expired or session revoked | Obtain a new final access token; update Inspector and reconnect. |
| Connection refused / timeout | API stopped, wrong URL, or wrong internal origin | Confirm the listening port and `ApplicationMcp:InternalApiBaseUrl`. |
| Connected but no permitted actions | Tool sync, account permissions, or module filtering | Inspect `tools/list`, then `discover_actions` and the account's permissions. |
| Chat Brain says reconnecting | MCP endpoint responds but Harness tool sync has not completed | Use Reconnect apps; inspect runtime startup/connector errors. |
| MCP works but a purchased app fails | Disabled/missing connector, unavailable app API, missing authorization/license, or unsupported action | Read `list_purchased_apps` diagnostics and configure that app separately. |

OAuth browser login is a separate project: integrate an authorization server, publish protected-resource and authorization-server metadata, return a discovery challenge, implement authorization-code flow with PKCE and a token endpoint, and support a suitable client registration method. Adding placeholder metadata or `/register` alone is insufficient. No OAuth endpoints or authentication bypasses are needed for the bearer-token test path.

## Regression checks

```powershell
dotnet test API.IntegrationTests/API.IntegrationTests.csproj --filter 'FullyQualifiedName~ApplicationMcpTests|FullyQualifiedName~HarnessTests'
```

The suite uses isolated test accounts and databases. Install the official Harness runtime before running it so runtime smoke tests are not skipped. It covers missing/cookie-only/invalid/expired/revoked credentials, permission denials, real tool execution, and the official Harness connection with scoped credentials and tool synchronization. This is separate from verifying a signed-in user's live Chat Brain conversation above.

`Harness_prompt_reads_real_application_data_through_authenticated_MCP_tools` also submits a prompt to the official Harness agent loop. A deterministic test model requests action discovery, schema inspection and a catalog read through the actual MCP client; the test checks HTTP 200 responses, synchronized tools and the real API's product data in the resulting conversation. Only the external model is replaced, so this needs neither a personal login nor a paid model call. It verifies the prompt-to-tool path, not the quality of a live DeepSeek response or a user's browser session.

For the external Inspector CLI smoke test on Windows, cache Inspector first, then opt in:

```powershell
npm exec --yes --package=@modelcontextprotocol/inspector -- mcp-inspector --version
$env:PRISTA_TEST_INSPECTOR = '1'
try {
  dotnet test API.IntegrationTests/API.IntegrationTests.csproj --filter FullyQualifiedName~Inspector_cli
} finally {
  Remove-Item Env:PRISTA_TEST_INSPECTOR
}
```

This test uses npm's offline cache and a temporary configuration containing only an isolated test token; it verifies actual Inspector initialization, tool listing, and read-only action discovery, then removes the configuration. No application credentials are required. Inspector 2.18.0 is the version used for this verification.

References: [Inspector HTTP configuration](https://github.com/modelcontextprotocol/inspector/blob/main/docs/mcp-server-configuration.md), [Inspector CLI](https://github.com/modelcontextprotocol/inspector/blob/main/clients/cli/README.md), [MCP authorization](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization).
