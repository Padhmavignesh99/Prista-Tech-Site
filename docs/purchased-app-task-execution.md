# Purchased app task execution

All-app integration now has a reusable `prista-tasks-v1` adapter and destination
SDKs. See [shared app task contract](shared-app-task-contract.md) for endpoints,
registration, durability requirements, multi-app Harness tests and the real-product
coverage gate. Existing Maintenance and Google Sheets adapters remain supported.

Harness receives a task, discovers the licensed app with `list_purchased_apps`, inspects each advertised action, executes it through `execute_app_action`, and returns its verified result. `get_app_execution` recovers the same execution without dispatching another write. MCP transport readiness and destination app capability/authorization are separate checks.

Chat Brain exposes **App execution status**, populated from the signed-in account's MCP call outcomes and durable application receipts. It refreshes every three seconds while the page is visible. The panel starts closed and only opens or closes when its toolbar button is clicked; new operations and outcomes do not open it automatically. Validation errors, running operations, failed app responses and indeterminate writes retain their actual statuses and error details. Inspection is labeled `inspected`, never completed. Historical receipts survive API restarts; live call activity is limited to the current login and API process. The embedded conversation indicator says **Response finished**; finishing a model response is not proof that an application task succeeded.

Maintenance's client-facing 4xx rejection messages and validation errors are preserved in the recorded outcome shown by Chat Brain, with bounded content. HTTP status and indeterminate-write handling remain intact; response headers and server exception/debug payloads are not copied into chat receipts.

`discover_actions` searches storefront endpoints, not Maintenance records. An empty search now includes licensed purchased-app capabilities and the next tool to call. Empty MCP resources likewise do not imply that a destination has no records. Maintenance uses automatic SSO during execution, so its inventory does not incorrectly require a separate interactive authorization step; destination permissions still apply.

Action inspection now returns a fresh `executionId` UUID for the next operation. Wait for the inspection result before constructing the execution call; these calls must run sequentially. Copy the UUID exactly; placeholders such as `uuid-1` are not valid IDs. Invalid execution IDs return an actionable MCP error and appear in Chat Brain without dispatching a write. Every new operation needs a fresh ID; reusing an ID with different inputs returns `execution_id_conflict`. Recover an already dispatched operation using its original UUID instead of repeating the write.

The managed web runtime also sets an application-workflow persona in its application-owned overlay. This replaces the upstream web profile's generic coding-agent prefix without changing the user's profiles or settings. The MCP tools retain their `mcp__prista__` callable names in Harness.

## Implementation and coverage

The original gap was missing destination task capabilities. The authenticated Harness/MCP path already existed. Maintenance's connector implemented account setup but no business operations. Other catalog entries had no destination task adapters. A second issue allowed any HTTP 200 tool call, including a protocol-level error, to mark Harness tools synchronized. Synchronization now requires a successful tool-list response containing all four purchased-app tools.

| App | Implemented operations | Prerequisites / remaining work |
| --- | --- | --- |
| Maintenance | `ensure_account`, `list_clients`, `get_client`, `create_client`, `update_client`, `delete_client`, `list_departments`, `get_department`, `create_department`, `update_department`, `delete_department` | Deploy the existing Maintenance API with Prista SSO enabled. Other Maintenance entities need separately implemented and verified actions. |
| Google Sheets | `find_spreadsheets`, `read_sheet`, `append_rows` | Configure Google OAuth and connect an account with access to the target sheet. |
| Word | `list_documents`, `get_document`, `create_document`, `update_document`, `delete_document` through `prista-tasks-v1` | The actual Word backend and frontend now support Prista sign-in and isolated personal/group document workspaces. Run `tools/setup-word-connector.ps1 -SoftwareAppId <actual-id> -WordRoot <checkout>`, start Word using `tools/start-word-api.ps1`, and restart the central API. Existing cloud/legacy files are not automatically linked. MCP file-transfer actions remain to be implemented. |
| SPC, IoT Nexus, Edge Manager, other catalog products | No destination task operations implemented | Supply the actual backend repository/API contract, deployed origin, authorization flow, and representative tasks. Catalog launch URLs do not supply these capabilities. |

Unsupported products remain visible with an explicit integration diagnostic and no executable actions. Do not map an unrelated product to the Maintenance adapter to hide a missing integration.

## Maintenance configuration and behavior

Keep the existing `PurchasedApps:Connectors` Maintenance mapping and shared server-side connector credential. Set `Enabled=true` and `SsoEnabled=true` only after deploying the Maintenance SSO implementation described in [prista-app-sso.md](prista-app-sso.md). Client actions are advertised per product only when this SSO configuration is enabled. Restart Prista's API and the Harness workspace after deploying new actions; start Maintenance's API at the configured `ApiOrigin`.

The connector exchanges a single-use SSO ticket on the server, keeps the returned app access token in memory for the operation, and calls Maintenance's normal client endpoints. Destination tenant filters and permissions still apply. Neither the ticket nor the access token is returned to the model or saved in the execution result.

Client action input is the flat schema returned by `inspect_app_action`; the model cannot select URLs, identity headers, or tenants. `list_clients` accepts optional `page`, `pageSize`, `search`, and `isActive`. `get_client` and `delete_client` require a client UUID. `create_client` requires `name`, `contactPerson`, `email`, `phone`, and `address`; `isActive` defaults to true. `update_client` requires the UUID and all six client fields. Read the existing client before updates and retain fields the user did not ask to change. Ask the user to resolve ambiguous client matches.

Department actions use the same SSO identity, app permissions, execution reservation and independent read-back as client actions. Create requires an existing client UUID in `clientId`, `name` (up to 200 characters) and `description` (up to 500); `isActive` defaults to true. Update also requires the department `id` and explicit `isActive`. List accepts client filters and pagination; get/delete require the department UUID. Recover uncertain writes with the original execution UUID instead of creating another execution. Restart the central API and refresh MCP discovery after deploying the adapter update.

Schema rejections return MCP `isError=true` with `reasonCode=invalid_input`, field errors and the exact `inputSchema`. They do not reserve or dispatch the request. In particular, `create_client` requires `contactPerson` and does not accept `agentId`; `create_department` accepts `clientId`, `name`, `description` and optional `isActive`, not `departmentName` or `managerId`. Do not invent missing business values. Recovery of an unrecorded UUID returns `execution_not_found` rather than a generic invocation exception. A missing receipt alone does not authorize repeating a write that timed out.



Every write is reserved under its execution UUID before dispatch. Reusing that UUID with different inputs or context is rejected. Creates and updates are completed only after reading the returned client ID and comparing every requested field. Deletes first confirm the client exists, then confirm its absence after deletion. A successful receipt includes `verified=true` and `clientId`.

An uncertain write returns `indeterminate`. When a target and expected values were saved, `get_app_execution` retries read-back only. A lost create response without a returned record ID, or a crash before a recovery receipt was saved, cannot be automatically confirmed; inspect the app manually before requesting another write. No automatic retry or rollback is implied. Each requested outcome must be reported separately in Harness.

## Verification

Run the authentication, discovery, action, and Harness regression checks:

```powershell
dotnet test API.IntegrationTests/API.IntegrationTests.csproj --filter 'FullyQualifiedName~ApplicationMcpTests|FullyQualifiedName~McpToolSynchronizationTests|FullyQualifiedName~HarnessTests' --blame-hang-timeout 240s
```

The opt-in test `Harness_executes_real_Maintenance_client_CRUD_and_verifies_persisted_changes` launches the actual Maintenance API, applies its real migrations to a new disposable PostgreSQL database, and drives create/read/update/delete through the installed official Harness runtime and authenticated Prista MCP endpoint. It independently checks the persisted destination record before dropping only its generated test database. The separate `Real_Maintenance_departments_recheck_entitlements_and_persist_only_verified_operations` test uses MCP directly for department CRUD. It replays a creation request and checks the record count in PostgreSQL. It also removes the purchase entitlement and checks both receipt denial and the absence of a deletion before restoring access. Both tests require an isolated loopback PostgreSQL instance with permission to create and drop disposable databases.

Use the .NET 10 SDK for the central project and the shared integration projects. If the Maintenance runtime is in a different installation, set `PRISTA_MAINTENANCE_DOTNET_ROOT` to the absolute directory containing its dotnet executable. The test isolates the child environment and provides a generated connector secret.

```powershell
$env:PRISTA_MAINTENANCE_PROJECT = '<absolute path to MMS.API.csproj>'
# Set PRISTA_MAINTENANCE_TEST_CONNECTION through your private local environment;
# do not put connection credentials in scripts or commit them.
dotnet test API.IntegrationTests/API.IntegrationTests.csproj --filter 'FullyQualifiedName~Harness_executes_real_Maintenance|FullyQualifiedName~Real_Maintenance_departments' --blame-hang-timeout 240s
```

This test performs real destination operations. Its model is a deterministic tool-call driver, so it verifies wiring, identity exchange, execution, read-back, and result delivery, rather than live DeepSeek reasoning. A final deployment acceptance check must use a configured live model and a test account through Chat Brain. Example task: create a fully specified test client, read it, update its name, delete it, and report the verified results. Check matching record IDs and execution receipts. Google Sheets also needs acceptance against a real authorized test sheet; simulated Google responses do not prove account access.

For an opt-in run using the model provider already configured in a local Harness profile, set `PRISTA_HARNESS_MODEL_PATCH` to that profile's `cordis.patch.yml` and run the same live Maintenance test. The test uses its configured provider/model without printing provider credentials. It assigns the full create/list/read/update/delete task to the actual model, checks every requested operation's recorded receipt, reads the created client from Maintenance's list API, and independently checks the real destination database. The model and app run against a new disposable database, never the user's existing client records. The destination build uses `.codex-build/maintenance-live-destination` to avoid replacing a running development API.

The separate `Chat_Brain_web_gateway_executes_real_Maintenance_read_and_displays_receipts` gate verifies the reported client-list scenario through the actual **web** profile, including the screenshot's `cordis` Creator-mode preset. With the same live-test environment variables configured, run:

```powershell
dotnet test API.IntegrationTests/API.IntegrationTests.csproj --filter 'FullyQualifiedName~Chat_Brain_web_gateway_executes_real_Maintenance' --blame-hang-timeout 300s
```

This creates a client through MCP in the disposable real Maintenance database, launches the Chat Brain runtime through its authenticated controller, exchanges the real gateway bootstrap cookie, loads the served chat module, submits the natural-language task over the browser's HTTP RPC endpoint and reads the result from its multiplexed WebSocket event stream. It checks every returned client field and ID, the completed receipt exposed to Chat Brain, and the independently persisted database row. Neither a mocked model nor a fabricated app response can satisfy this gate. Normal local use still requires the Prista and destination APIs to be running.

Do not mark all catalog apps integrated until each has a real destination adapter and has passed its own live acceptance workflow.

## Real Word API acceptance

Set `PRISTA_WORD_ROOT` to the Word checkout and `PRISTA_WORD_PYTHON` to its Python
executable, with `backend/requirements.txt` installed. Run:

```powershell
dotnet test API.IntegrationTests/API.IntegrationTests.csproj --filter 'FullyQualifiedName~Real_Word_API_executes_MCP'
```

The opt-in test launches Word's actual FastAPI server on a server-reserved port
with a disposable SQLite database. It dynamically discovers and inspects Word
tools through the central MCP server, executes document CRUD, verifies the same
records through real authenticated browser API sessions and an independent
SQLite connection, and checks real MCP DOCX upload/import/export/download,
file ownership and integrity, group sharing/isolation, UUID replay,
browser-bound sign-in and central logout revocation. It uses no fabricated Word
API responses. To include a real Harness agent task, also set
`PRISTA_WORD_HARNESS=1` and `PRISTA_HARNESS_MODEL_PATCH` to a configured private
Harness web-profile patch. The test uses its actual model and private credential
store, requires a new completed Word execution receipt and verifies the final
answer contains the real persisted document. With no provider patch, the opt-in
Harness step uses the deterministic model driver; that mode proves wiring only.
A local live Chat Brain request with the configured model retrieved records from both Word and Maintenance and verified their separate receipts. Target-deployment acceptance remains open.

For a task spanning two real applications, also set `PRISTA_WORD_MULTI_APP=1`,
`PRISTA_MAINTENANCE_PROJECT`, `PRISTA_MAINTENANCE_TEST_CONNECTION` and
`PRISTA_HARNESS_MODEL_PATCH`, then run the same Word test. It launches both
actual APIs with separate disposable databases, submits one task through the
real Chat Brain web RPC/WebSocket gateway, and requires new completed receipts
and independent persisted data for both Word and Maintenance. No destination
or model responses are mocked in this mode.
This mixed-app live-model check passed locally on 2026-12-21, including fresh
completed receipts for both APIs and independent database assertions.

Chat Brain execution status now retains app IDs/names and group IDs/names for
both live activity and durable receipts. A failed recovery lookup is displayed
separately and cannot hide the original operation's completed receipt.
