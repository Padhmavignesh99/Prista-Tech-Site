# Purchased app task execution

All-app integration now has a reusable `prista-tasks-v1` adapter and destination
SDKs. See [shared app task contract](shared-app-task-contract.md) for endpoints,
registration, durability requirements, multi-app Harness tests and the real-product
coverage gate. Existing Maintenance and Google Sheets adapters remain supported.

Harness receives a task, discovers the licensed app with `list_purchased_apps`, inspects each advertised action, executes it through `execute_app_action`, and returns its verified result. `get_app_execution` recovers the same execution without dispatching another write. MCP transport readiness and destination app capability/authorization are separate checks.

## Implementation and coverage

The original gap was missing destination task capabilities. The authenticated Harness/MCP path already existed. Maintenance's connector implemented account setup but no business operations. Other catalog entries had no destination task adapters. A second issue allowed any HTTP 200 tool call, including a protocol-level error, to mark Harness tools synchronized. Synchronization now requires a successful tool-list response containing all four purchased-app tools.

| App | Implemented operations | Prerequisites / remaining work |
| --- | --- | --- |
| Maintenance | `ensure_account`, `list_clients`, `get_client`, `create_client`, `update_client`, `delete_client`, `list_departments`, `get_department`, `create_department`, `update_department`, `delete_department` | Deploy the existing Maintenance API with Prista SSO enabled. Other Maintenance entities need separately implemented and verified actions. |
| Google Sheets | `find_spreadsheets`, `read_sheet`, `append_rows` | Configure Google OAuth and connect an account with access to the target sheet. |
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

The opt-in test `Harness_executes_real_Maintenance_client_CRUD_and_verifies_persisted_changes` launches the actual Maintenance API, applies its real migrations to a new disposable PostgreSQL database, and drives create/read/update/delete through the installed official Harness runtime and authenticated Prista MCP endpoint. It independently checks the persisted destination record before dropping only its generated test database. It requires a PostgreSQL account allowed to create/drop databases:

```powershell
$env:PRISTA_MAINTENANCE_PROJECT = '<absolute path to MMS.API.csproj>'
# Set PRISTA_MAINTENANCE_TEST_CONNECTION through your private local environment;
# do not put connection credentials in scripts or commit them.
dotnet test API.IntegrationTests/API.IntegrationTests.csproj --filter 'FullyQualifiedName~Harness_executes_real_Maintenance' --blame-hang-timeout 240s
```

This test performs real destination operations. Its model is a deterministic tool-call driver, so it verifies wiring, identity exchange, execution, read-back, and result delivery, rather than live DeepSeek reasoning. A final deployment acceptance check must use a configured live model and a test account through Chat Brain. Example task: create a fully specified test client, read it, update its name, delete it, and report the verified results. Check matching record IDs and execution receipts. Google Sheets also needs acceptance against a real authorized test sheet; simulated Google responses do not prove account access.

Do not mark all catalog apps integrated until each has a real destination adapter and has passed its own live acceptance workflow.
