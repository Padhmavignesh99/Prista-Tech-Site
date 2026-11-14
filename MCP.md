# Application MCP and Chat Brain

## Purchased Maintenance account setup

The first purchased-app adapter connects product **5 (Maintance)** to the separate Maintenance application. It supports `ensure_account` only; conversion and Maintenance CRUD operations are not advertised or executed.

Run `tools/setup-maintenance-connector.ps1` once to install a fresh shared connector credential in both APIs' development user-secret stores. Pass `-MaintenanceRoot` if the separate project is not at `D:/AI/CodeX/Maintenance-Management-System-main/Maintenance-Management-System-main`. Re-running this command rotates the credential; restart both APIs together afterwards. No secrets are stored in source or passed through the model.

1. Start one Maintenance API instance using `dotnet run --project <MaintenanceRoot>/maintsys-api/MMS.API/MMS.API.csproj --launch-profile http` (port 5000). Its startup applies the additive external-identity/membership/receipt migration.
2. Start one PristaTech API instance on port 5200. Its development PostgreSQL schema update adds connection/ticket tables; SQL Server uses `AddPurchasedAppConnections`. Production uses the existing controlled migration process.
3. Start the PristaTech frontend on 4200 and Maintenance frontend on 4600, using their development configurations. Do not leave extra verification API instances running on these ports.
4. Sign in to PristaTech with a current individual or group-assigned Maintenance license. Ask: **Connect my purchased Maintenance app and create my account.** For group licenses, select the correct group context when asked.

The model calls `list_purchased_apps`, `inspect_app_action`, `execute_app_action` and `get_app_execution`. The input to `ensure_account` is `{}`; email, tenant, license context and user identity come from the authenticated session. Files, passwords and another person's identity are rejected.

New users receive a passwordless SSO account with the standard Maintenance User role. Existing email matches return an owned PristaTech connection page. The user signs into Maintenance there and explicitly approves linking; the existing password, account roles and legacy tenant remain intact. Group workspaces have separate tenant mappings, so linking a personal account never shares its old workspace with group members. SSO sessions use their mapped tenant and standard User permissions, and must be renewed by reopening through PristaTech rather than an independent long-lived Maintenance refresh grant.

Tickets are random, hashed at rest, single-use, five-minute credentials bound to the login session, user, app, context, purpose and execution ID. The backchannel rechecks session and entitlement at consumption. Browser tickets travel only in the handoff URL fragment and component memory, and never appear in model results. MCP receives only the owned connection-page URL.

The connector-specific `/api/v1/integrations/prista/health` endpoint authenticates the backchannel and checks database connectivity. It does not make account setup depend on unrelated blob/Redis features. Connection diagnostics distinguish a missing adapter/credential from an unavailable app. Chat Brain reports PristaTech MCP initialization and purchased-tool discovery separately from Harness UI readiness.

Execution IDs are reserved before dispatch. Retries of the same ID return the recorded outcome. After an uncertain result, `get_app_execution` reads Maintenance's committed receipt without sending account creation again. Receipt identity and context must match before PristaTech confirms success.

Production configuration uses the same `PurchasedApps` connector settings and `PristaIntegration` settings through deployment secrets. Use HTTPS for non-loopback origins and a unique credential per app connector. Configure the Maintenance integration before enabling the PristaTech connector. Existing users are never linked by database migration.

Maintenance-side sources are under `maintsys-api/MMS.API/Integrations`, `maintsys-api/MMS.API/Controllers/PristaIntegrationController.cs`, `maintsys-api/MMS.Infrastructure/Identity/PristaConnections.cs`, and the `prista/connect` frontend route. Its relational integration tests run with `dotnet test <MaintenanceRoot>/maintsys-api/MMS.IntegrationTests/MMS.IntegrationTests.csproj`; they use an isolated SQLite database and ephemeral HTTP ports.

Chat Brain automatically connects its embedded DeepSeek Harness to the application's authenticated MCP endpoint. Explicit requests execute with the signed-in user's existing permissions and tenant/ownership checks. Action progress and results appear in the Harness conversation.

## Run locally

1. Install dependencies with `dotnet restore` and `tools/setup-harness.ps1`.
2. Start the API on port 5200 and Angular using their existing startup commands. Development startup creates the execution-history table. For a deployed database, run the existing `dotnet API.dll --migrate` deployment step first.
3. Sign in and open `/chat-brain`. Use **Restart** once if a Harness process was running before this change.
4. Try “Find sensors and add one to my cart”, “Create a department named Research”, or, as an administrator, “Create a CMS page called Contact”. Chat Brain asks for missing information, runs permitted actions, and reports confirmed results.

The model provider still needs its usual Harness account/model configuration. MCP does not replace model authentication.

## Configuration

```json
{
  "ApplicationMcp": {
    "Enabled": true,
    "InternalApiBaseUrl": "http://127.0.0.1:5200",
    "TimeoutSeconds": 55,
    "MaxResultBytes": 262144
  }
}
```

`InternalApiBaseUrl` is a trusted, server-configured API origin, never a client/model argument. Use HTTPS for a remote origin; HTTP is permitted only for loopback. In production, configure the API's HTTPS origin so HTTPS redirection does not interrupt internal dispatch. For environment configuration use `ApplicationMcp__InternalApiBaseUrl` and the other corresponding keys. Setting `Enabled` to `false` disables the endpoint and new Harness connections; restart existing Harness runtimes after changing enablement.

Harness receives an application-owned `prista-mcp.patch.yml` overlay below its tenant/user data directory. User profiles, settings, and sessions are preserved. The overlay contains an opaque MCP-only credential; the original login JWT remains in API memory. Credentials are checked against the login session on every MCP request and are revoked when the runtime stops or the API restarts. Within the same login session, token renewal updates the existing opaque credential in memory, so the running MCP client keeps its headers and tools. Chat Brain polls connection state and renews the backing access grant through its normal authenticated requests. A different login session requires a new grant; use **Reconnect apps** if tool synchronization has not resumed. The UI does not report an application connection as ready solely because Harness itself loaded.

## External clients

Connect a Streamable HTTP MCP client to `http://localhost:5200/mcp` locally, or `https://<api-host>/mcp` in deployment, with:

```text
Authorization: Bearer <application access token>
```

Use the bearer token from an active application login session. Ambient browser cookies, software-launch tokens, and OAuth auto-discovery are not supported as connection methods. Client connections must follow the MCP initialization and transport protocol. MCP calls also use the existing application rate limits.

## Tools

| Tool | Purpose |
| --- | --- |
| `discover_actions` | List permitted action names by optional module/search. |
| `inspect_action` | Read an action's input schema and declared permissions. |
| `list_attachments` | Find owned attachment references usable by uploads. |
| `execute_action` | Execute an action with `actionName`, UUID `executionId`, and `input`. |

For example, inspect `Cart.Upsert.put`, then execute:

```json
{
  "actionName": "Cart.Upsert.put",
  "executionId": "378db6c0-cb57-407a-bd58-2607ebd91b71",
  "input": {
    "body": {
      "items": [{ "productId": 1, "quantity": 1 }],
      "shippingPrice": 0,
      "discountPrice": 0
    }
  }
}
```

Inspect first: the current endpoint contract is authoritative. Inputs are grouped into `path`, `query`, `headers`, `body`, and `form` as applicable. Authentication/host headers cannot be overridden. Existing endpoint validation and business rules run for every action.

Use a new execution UUID for each requested operation. Reusing the same UUID with the same inputs returns its recorded outcome without dispatching again. A UUID cannot be reused with different inputs. Outcomes are `completed`, `failed`, `cancelled`, or `indeterminate`. An interrupted/reserved execution is never automatically replayed. For an indeterminate result, inspect current application state before deciding on another write. Stopping a chat does not undo earlier changes.

File upload fields accept an object from `list_attachments`, for example `{ "attachmentId": 123 }` for a privately owned legacy Chat Brain upload, or `{ "harnessSha256": "<64 lowercase hex characters>", "kind": "file", "name": "report.pdf" }` for a file attached in the current Harness runtime. Collections of files take an array of references. Harness image references use `kind: "image"`. Files are limited to 32 MiB each and are verified against their content digest. No arbitrary filesystem paths, URLs, or base64 file content are accepted by this attachment interface. External bearer clients can use their owned database attachment IDs; Harness store access requires a runtime-scoped credential.

JSON results are bounded and credentials/binary fields are redacted before storage or model delivery. Large results return a notice to narrow the query. Binary download responses are omitted from chat; use the existing application download flow. Payment provider checkout, verification, and callbacks retain their existing flows.

## Extending and verifying

`API/Presentation/Mcp/action-reviews.json` explicitly registers or excludes each controller action. Add a reviewed entry when adding an endpoint. Unregistered actions are unavailable, and the coverage test fails until each endpoint has a classification. Input schemas come from ASP.NET API Explorer and the application's serializer contracts; controller role/policy checks filter discovery, while all endpoint authorization and business checks are enforced during dispatch.

Execution history is stored in `ApplicationActionExecutions`, keyed by tenant, user, and execution UUID. It records action name, input hash (not raw inputs), start/completion times, HTTP status, and sanitized result. Preserve these records for as long as execution UUIDs may be retried. A running record after a crash means the outcome is unconfirmed, not permission to repeat the action.

Run:

```powershell
dotnet test API.IntegrationTests/API.IntegrationTests.csproj
cd Angular/iot-ecommerce
npm test -- --watch=false --include=src/app/pages/chat-brain.page.spec.ts
npm run build
```

The MCP tests cover protocol/authentication, action coverage/schema handling, permissions, catalog/cart writes and replay, CMS, organization, workspace messages, owned uploads, and uncertain write recovery. With the installed Harness runtime, a smoke test verifies real MCP discovery, credential revocation, and workspace preservation without requiring a model API call.
