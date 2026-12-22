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

An action has `name`, `description`, JSON Schema 2020-12 `inputSchema` and `outputSchema`,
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

### Optional owned-file transport

An app can mark a root input property with `x-prista-attachment: true`,
`x-prista-max-bytes` (1 through 33554432) and optional `x-prista-media-types`
(1 through 16 MIME strings). Its schema describes an owned reference from
`list_attachments`, never a URL, host path or base64 payload. The central server
resolves ownership and integrity using the signed-in account before reservation
or dispatch. At most four files and 32 MiB total may be sent. Field names must
match `[A-Za-z][A-Za-z0-9_]{0,63}` and cannot be `request` or `attachments`.

With files, POST `executions` uses multipart form data: `request` contains the
ordinary request JSON, `attachments` contains an array of `{field,name,
contentType,sizeBytes,sha256}`, and each named binary part contains its file.
SHA-256 values are lowercase hex. The destination must authenticate the ticket,
bound parsing, validate exact part/metadata correspondence and byte integrity,
and bind the metadata to the durable input hash before performing its real API
operation. Hash the canonical `{input,attachments}` wrapper for file operations.
Requests without files retain their original JSON body and input hashing.

File-capable destinations must implement this optional transport explicitly;
the current .NET handler SDK accepts JSON requests only. Word implements both.
Exports return bounded metadata and an authenticated app download URL without
credential query parameters. Download authorization must validate the current
session and workspace. The model never receives raw file bytes.

The shared adapter explicitly selects Draft 2020-12, preserving extension
annotations while enforcing ordinary schema constraints. JsonSchema.Net 9's
default dialect rejects unknown annotations; see its
[dialect selection documentation](https://docs.json-everything.net/schema/basics/).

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

Export the active software catalog with a top-level `deployment` identifier and an `apps` array of products containing `softwareAppId` and `name`. Combine sanitized `list_purchased_apps` results from licensed test identities in the inventory's `apps` array. Preserve each row's `softwareAppId`, `groupId`, `availability`, `taskState`, `authorizationRequired` and `actions`. Remove connection URLs, private names and credentials. Include the matching deployment identifier. Every advertised action must have been reviewed.

For each operation, record a separate verified receipt per licensed test context in its `acceptance` array. Each receipt needs `passed`, `executionId`, `verifiedAt`, `deployment` and the matching `groupId` (null for personal access). If multiple identities share the same workspace, assign each an opaque `contextId` in both inventory and receipts. Include the action and product ID when exporting receipts. The verifier checks those fields when present. The original single-receipt object remains valid for a single matching context. An execution ID cannot count twice, even for different products.

Run the check with the sanitized exports.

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
