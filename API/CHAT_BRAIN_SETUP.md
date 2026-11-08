# Chat Brain: PristaTech Harness (native processes, database persistence)

Chat Brain embeds the official `@deepseek-ai/dsh` web UI, pinned to **0.2.1-rc.5** in `tools/deepseek-harness/package-lock.json`. It uses real Harness sessions, plugins, tools, model settings, and workspace files. No Docker and no development-response fallback are used.

## Run locally on Windows

1. Install Node.js **24.9 or newer** and the project's .NET SDK. Harness resolves PowerShell 7 when installed and can fall back to Windows PowerShell for supported tools; PowerShell 7 is recommended for the best command-tool compatibility.
2. From the repository root run `./tools/setup-harness.ps1`. This runs `npm ci --legacy-peer-deps=false` and checks the official CLI. The explicit peer setting is required even if your npm user configuration enables legacy peer handling.
3. Start the API normally in Visual Studio, or run `./tools/start-harness-local.ps1 -SkipInstall`. It starts the Harness gateway automatically at `http://localhost:5300`.
4. In a second terminal, run `npm start` from `Angular/iot-ecommerce` and open `http://localhost:4200/chat-brain`. Sign in with an existing application account.
5. In the official UI, use **Settings → Models** to configure your DeepSeek API key. Choose/add your private workspace in the Harness workspace picker. Its directory is listed below. Missing credentials produce a real configuration error, never a synthetic reply.

The API must be restarted after updating this integration. Stop an older API instance first if it holds the API or gateway port. The Restart button in Chat Brain restarts only the current user's Harness process and preserves its data.

## Storage and lifecycle

Each tenant/user receives separate directories:

```text
API/App_Data/harness/<tenantId>/<userId>/home       # DSH_HOME: settings, sessions, credentials, plugins
API/App_Data/harness/<tenantId>/<userId>/workspace  # initial working directory, user files
```

These directories are runtime working caches. `StoredObjects` in the configured database stores the managed home/workspace files and empty directories, including sessions, settings, credentials, and attachment bytes. Launch restores that user's database objects. Gateway activity, a two-second checkpoint loop, and runtime shutdown save changes; a hard host failure can lose changes since the last checkpoint. Executable `node_modules` dependencies and transient home lock/temp files are excluded. Explicitly selected folders outside the managed workspace remain external files.

Apply the schema with `dotnet run --project API -- --migrate`, then stop existing runtimes and run `dotnet run --project API -- --import-local-objects` to import existing data without starting the server. Startup performs the same idempotent import. Legacy Chat Brain and workspace-chat attachments are imported into their database object areas; retained files are no longer the attachment read/write store. Import markers prevent a deleted object from being restored from an old disk copy. Existing numeric Chat Brain records are retained separately from Harness sessions.

Back up the database as private application data; it now includes configured provider credentials and the `DataProtectionKeys` encryption key ring. Restore tests delete cached files and verify recovery from database bytes.

There is one runtime per tenant/user, with duplicate starts serialized. HTTP transfers and WebSocket activity update its idle timer. Idle runtimes stop after 30 minutes; opening Chat Brain again restarts them. API shutdown stops owned process trees. Restarting the API invalidates bootstrap tickets and gateway browser grants, requiring the embedded frame to be reopened.

## Configuration

`DeepSeekHarness` in `appsettings.json` controls:

| Setting | Default |
| --- | --- |
| `Enabled` | `true` |
| `GatewayUrl` | `http://localhost:5300` |
| `ParentOrigins` | local Angular origins on port 4200 |
| `NodeExecutable` | `node` |
| `RuntimeScript` | `../tools/deepseek-harness/node_modules/@deepseek-ai/dsh/lib/bin.js` |
| `DataDirectory` | `App_Data/harness` |
| `IdleMinutes` | `30` |
| `StartupSeconds` | `120` |
| `MaxProcesses` | `8` |

Relative paths resolve against the API content root. Change the gateway port if 5300 is occupied, and add the exact Angular origin to `ParentOrigins` if you use a different port. This provider accepts only an HTTP loopback gateway. For an HTTPS parent, provide an HTTPS gateway/reverse proxy before embedding; browsers block HTTP content inside HTTPS pages.

`ChatBrainGateway` configuration now applies only to legacy API endpoints; it does not configure the official Harness. User models and keys belong in the official settings UI. The process environment is filtered so application database, JWT, and provider secrets are not inherited by Harness tools.

## Authentication and local trust

The authenticated API issues a single-use entry ticket valid for 60 seconds. The gateway exchanges it for an HttpOnly cookie scoped to that runtime, checks the original application user/session on every request, and rechecks open WebSocket authorization every 10 seconds. Logout/revocation or expiry removes access. Application cookies and authorization headers never reach Harness. Upstream launch tokens and cookies remain server-side.

This mode is for **trusted local users**: processes run under the host Windows account, and command/plugin tools have that account's filesystem permissions. Separate folders are not an OS sandbox. Do not expose the gateway publicly or use this provider as isolation for untrusted tenants. The runtime reads only its explicitly selected Harness home, while users can select other folders through its official workspace picker under the accepted local trust model.

`IHarnessRuntimeProvider` is the boundary for a future remote service; preserve the gateway access checks when replacing the local provider.

## Verification

Run `dotnet test API.IntegrationTests/API.IntegrationTests.csproj --filter HarnessTests`. It checks single-use tickets, ownership, cookie stripping, WebSocket transport, session revocation, missing dependencies, real official UI startup, per-user processes, and persisted files after restart. The real-runtime smoke test is skipped when the pinned npm dependency is not installed. Run setup first to include it.

Run the Angular Chat Brain tests and production build. Configure a valid DeepSeek key in the official UI for the final live-answer check; runtime readiness alone does not mean a provider key has been configured.
