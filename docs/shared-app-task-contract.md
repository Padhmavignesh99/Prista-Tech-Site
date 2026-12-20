# Shared task execution across PristaTech apps

The central adapter `prista-tasks-v1` supports any registered product implementing
this contract. The four existing MCP tools remain unchanged. New capabilities
come from the destination API, using the caller's local app permissions and
personal/group workspace, rather than from a central hardcoded action list.

## Destination API v1

All routes are under `/api/integrations/prista/tasks/v1`:

| Method and route | Request | Response |
| --- | --- | --- |
| GET `health` | No credentials | `{ "protocolVersion": 1 }` |
| GET `actions` | One-time task ticket | `{ "protocolVersion": 1, "actions": [...] }` |
| POST `executions` | Task ticket, `{ executionId, actionName, input }` | Execution receipt |
| GET `executions/{uuid}` | A new task ticket for the original UUID | Execution receipt; never replay a write |

Each authenticated request carries `X-Prista-Task-Ticket` and `X-Correlation-ID`.
The central API issues a new ticket with purpose `task`, bound to the product,
user, central tenant, workspace and execution UUID. The destination consumes it
through the existing authenticated ticket backchannel with its own connector
credential. Browser SSO tickets cannot authenticate task endpoints and task
tickets cannot be exchanged into browser sessions. Tickets never enter URLs,
model messages or execution receipts. Existing SSO session grants are unchanged.

An action has `name`, `description`, JSON Schema `inputSchema` and `outputSchema`,
`requiredPermissions` (an array of app permission names), and `changesData`.
Names match `[a-z][a-z0-9_.-]{0,99}`. Only permitted actions are advertised; the
same permission checks run again for execution and recovery. App actions must
call their existing business services and preserve app validation and data filters.

A receipt has `executionId`, `softwareAppId`, `userId`, `tenantId`, `contextKey`,
`actionName`, `status`, `message`, `result` and `verified`. Status is `running`,
`completed`, `failed`, `cancelled` or `indeterminate`. A completed result must
match the advertised output schema; changed data also requires independent
read-back or authoritative operation evidence with `verified=true`. HTTP 200
alone does not mean completion. The central adapter checks receipt identity,
schema and verification before returning a completed MCP result.

Reserve each execution durably **before** calling business code. The uniqueness
scope includes issuer, product, user, central tenant, workspace and UUID. Compare
the action and canonical input hash on replay; different inputs must fail.
Concurrent requests and replicas must not dispatch the same reservation twice.
Recovery may inspect state or poll an existing job, but must never re-run the
write. Preserve receipts across app restarts and do not automatically expire
reservations. A crash without enough verification evidence remains indeterminate.
There is no automatic rollback or distributed transaction between apps.

## .NET destination integration

Reference `integrations/Prista.Tasks.AspNetCore` and the matching .NET 8/9 build
of `integrations/Prista.Tasks.EntityFrameworkCore`. Existing Prista SSO setup
provides `PristaSsoClient` and the destination's own connector configuration.

```csharp
using Prista.Tasks;

builder.Services.AddPristaTasks().AddPristaTaskStore<YourDbContext>();
builder.Services.AddScoped<IPristaTaskAuthorization, YourTaskAuthorization>();
builder.Services.AddScoped<IPristaTaskHandler, YourBusinessOperation>();

// In YourDbContext.OnModelCreating:
modelBuilder.AddPristaTaskExecutions();

// After app authentication/authorization middleware:
app.MapPristaTasks();
```

`IPristaTaskAuthorization.Resolve` maps the verified central identity to an app
principal with the correct local user/membership and existing roles. Account
provisioning must create standard users, keep group and personal data separate,
and never merge accounts by email. `Permitted` enforces the action's local
permissions. `IPristaTaskHandler.Execute` performs the business operation and
verifies its outcome. Override `Recover` for jobs and operations whose original
state can be verified; the default returns indeterminate without dispatch.

Generate and apply an **additive destination migration** after adding the model
mapping. It creates `PristaTaskExecutions` with a composite scope/UUID key, input
hash, receipt JSON and optimistic concurrency revision. Deploy the schema before
enabling task endpoints. The sample uses `EnsureCreated` only for new disposable
databases; it is not an upgrade path for an existing app database.

`Prista.Sso.SampleApp` demonstrates note listing and verified note creation when
`PristaTasks:Enabled=true`. Its resolver is a reference for its simple permissions,
not a replacement for any real product's account or authorization implementation.
Other languages must implement the identical HTTP and reservation semantics.

## Central registration and compatibility

Keep existing Maintenance and Google Sheets mappings until their replacement
passes destination acceptance. Existing execution prefixes continue to route
to their original adapters; `tasks-v1:` receipts route to the new adapter.
Completed legacy receipts remain readable. Before switching a real Maintenance
mapping, settle pending legacy account/link executions and verify recovery against
its legacy endpoints; this change does not migrate or enable any real product.

Register a deployed shared-contract app using `tools/register-sso-app.ps1` with
its **actual product ID**, unique AppKey, real API/frontend origins and destination
project, adding `-EnableSso -EnableTasks`. `-DryRun` prints public registration
details without writing configuration. `-EnableTasks` selects `prista-tasks-v1`
and sets `PristaTasks:Enabled`; it does not generate handlers, migrate a database,
or prove deployment acceptance. Credentials are preserved and passed over stdin.
Use deployment-managed secrets in production. Do not enable an unsupported product
or point it at the reference app merely to make a status indicator turn green.

My Apps now distinguishes sign-in without task actions, app permission failures,
and the number of usable task actions. The API exposes a separate `taskState`:
`ready`, `no_task_actions`, `authorization_required`, or an integration failure.
Harness/MCP connectivity remains a separate check.

## Coverage and acceptance

`docs/app-task-coverage.json` records current real-product gaps. Reconcile its
IDs against the deployed catalog and extend each product's operation inventory
from its real routes and UI. Set `operationInventoryReviewed=true` only after
that review, then record a verified live acceptance execution and deployment
for **every** operation. Missing repositories, frontend-only apps, and service
scaffolds are blockers, not completed integrations.

Export the authoritative active software catalog as `{ "apps": [{
"softwareAppId": 123, "name": "..." }] }`. Save the `list_purchased_apps`
result as inventory JSON using test accounts licensed for the relevant contexts.
The files must contain no credentials. Run:

```powershell
node tools/audit-app-task-coverage.mjs --manifest docs/app-task-coverage.json --catalog catalog.json --inventory inventory.json
```

Exit 0 means all products in the supplied catalog pass; exit 1 lists coverage
blockers; exit 2 means invalid input. The caller must supply the complete actual
catalog, not a filtered list of working products. Reference products never satisfy
another product's coverage. This gate checks recorded evidence, not its authenticity;
live execution and independent verification remain required.

Regression checks:

```powershell
dotnet test API.IntegrationTests/API.IntegrationTests.csproj --filter 'FullyQualifiedName~ApplicationMcpTests|FullyQualifiedName~McpToolSynchronizationTests|FullyQualifiedName~HarnessTests'
node --test tools/audit-app-task-coverage.test.mjs
```

`Harness_assigned_task_executes_through_shared_contract_in_multiple_independent_apps`
uses the installed official Harness runtime, authenticated MCP and independent
destination APIs/databases. A deterministic model assigns operations; it proves
routing, identity, persistence and results reaching the conversation. It does
not prove live DeepSeek reasoning or any real catalog product deployment.

For production acceptance, use a live configured model through Chat Brain and
real test deployments. Test each operation, a task spanning two apps, one blocked
app alongside a working app, revoked access, app outages, restarts and uncertain
writes. Match execution IDs and independently inspect destination state. Observe
correlated app/execution/status events without recording task tickets or tokens.
