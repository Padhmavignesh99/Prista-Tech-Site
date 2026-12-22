# Integrating any app with Prista SSO

For Harness/MCP business operations across apps, implement the
[shared task API contract](../docs/shared-app-task-contract.md) in addition to SSO.
The `Prista.Tasks.AspNetCore` and `Prista.Tasks.EntityFrameworkCore` packages supply
versioned endpoints, schema validation, execution reservations and recovery.

These packages implement the destination side of Prista SSO independently of
Maintenance. Every app keeps its own database, local IDs, business permissions,
and signed session. Prista owns central credentials, MFA, sessions, and licenses.
Use the same integration for each independently deployed app; register a distinct
product ID, credential, API origin, and frontend origin for each deployment.

## Packages

| Package | Purpose |
| --- | --- |
| `Prista.Sso.AspNetCore` | Ticket exchange, identity validation, PKCE/state, safe return paths, sign-in endpoints, and per-request grant validation |
| `Prista.Sso.EntityFrameworkCore` | Persistent five-minute transactions with atomic SQL consumption across API replicas. Targets matching .NET and EF Core versions 8, 9 and 10. Use 10 for new deployments. |
| `@prista/sso-browser` | Framework-independent fragment capture, direct/portal exchange, and safe return paths; no credential storage |
| `Prista.Sso.SampleApp` | Runnable reference with its own SQLite users, memberships, and business data; not a replacement for a catalog product |

Use project/file references while these projects live in this workspace, or pack
the .NET projects and browser package for distribution through your own package
registry. Pin the EF integration to the app's EF major version. Maintenance uses
the shared libraries through a small adapter, retaining its versioned routes and
legacy linking flow.

## Backend setup

Add references to `Prista.Sso.AspNetCore` and, when using EF, the matching
`Prista.Sso.EntityFrameworkCore` build. Configure these values on the destination
API through deployment configuration (never the browser):

```json
{
  "PristaSso": {
    "Enabled": true,
    "SoftwareAppId": 123,
    "Issuer": "PristaTech",
    "ApiOrigin": "https://accounts-api.example.com",
    "FrontendOrigin": "https://accounts.example.com",
    "DefaultReturnUrl": "/dashboard"
  }
}
```

Supply `PristaSso:ConnectorSecret` from the deployment secret store. It must match
only this app's central connector and contain at least 32 characters. Origins
must use HTTPS, except HTTP loopback in development. Do not register seed or
third-party domains as if they were app deployments you control.

```csharp
builder.Services.AddPristaSso(options =>
    builder.Configuration.GetSection("PristaSso").Bind(options));
builder.Services.AddPristaLoginTransactions<YourDbContext>();
builder.Services.AddScoped<IPristaSsoSessionIssuer, YourSessionIssuer>();
builder.Services.AddScoped<IPristaSsoSessionResolver, YourSessionResolver>();

// Add inside YourDbContext.OnModelCreating:
modelBuilder.AddPristaLoginTransactions();

// After building the app:
app.UseAuthentication();
app.UsePristaSsoSessionValidation();
app.UseAuthorization();
app.MapPristaSso("/api/integrations/prista");
```

Create and apply an additive EF migration for `PristaLoginTransactions` before
enabling sign-in. This table contains app ID, hashed state/browser binding,
encrypted verifier/return path, expiry, and consumption timestamp. It has no
passwords. A conditional SQL update permits one callback across replicas. Rows
are removed after expiration when the next transaction starts. Supply your own
`IPristaLoginTransactionStore` with the same atomic contract if using another
database; there is deliberately no in-memory production fallback.

MVC apps can inherit `PristaSignInControllerBase` under their existing versioned
route instead of mapping the minimal endpoints. Maintenance does this. Keep an
existing portal `/exchange` endpoint if its wire contract is already deployed.

### Local account/session adapter

`IPristaSsoSessionIssuer.Issue` receives verified identity and context. Implement it
using the app's current account and session systems:

1. Look up the external mapping by unique `(Issuer, UserId)`; create a passwordless
   standard account when missing. Never use email as the identity key or merge an
   existing account solely because the email matches.
2. Find/create the local membership for the verified app and context. Personal and
   group memberships must remain separate. Keep the app's local roles and data
   permissions; central sign-in does not grant administrator privileges.
3. Create the app's own signed cookie/token, binding the local membership and
   opaque grant to it. Do not issue an independent refresh token for SSO access.
4. Return the app's existing session response, without exposing connector keys.
   Existing authenticated account-linking flows must still require explicit local
   account ownership verification and user approval.

`IPristaSsoSessionResolver` must detect SSO sessions and resolve their current
local account/membership to `PristaSessionBinding`, including issuer, subject,
central tenant ID, app ID, group ID, context, and the bound grant. A malformed or
inactive SSO membership returns null; it must never downgrade to legacy login.
The middleware compares every field with central validation on every protected
request and denies access on outages. Place it before business-data middleware.
Legacy sessions continue through the app's normal authorization path.

`Prista.Sso.SampleApp` contains a concrete local issuer, resolver, and database
model demonstrating these requirements. Run the reference with `dotnet run
--project integrations/Prista.Sso.SampleApp --framework net8.0` and supply its
configuration through environment variables or user secrets. Use a different
SQLite path, product ID, origins, and credential for every instance. Its
`EnsureCreated` initialization is for this new sample database; use migrations
for existing application databases.

## Group plan member list

Group ticket exchange and session validation include `groupId` and `ownerId`.
`userId` remains the signed-in member's ID; `ownerId` is the group's current
owner, falling back to its creator for older groups. Personal identities have
null group and owner IDs. These values come from the central database.

From each app backend, resolve its verified `PristaSessionBinding` and call
`PristaSsoClient.GroupDirectory(binding, cancellationToken)`. This returns
`{ contextKey, groupId, ownerId, name, members: [{ id, name, isAdmin }] }` for
display. The sample exposes this through authenticated `GET /api/group`.
The shared central endpoint is
`POST /api/software-app-connections/{appId}/sessions/group` with `{ grant }`
and the app's server-only connector key. The grant selects the group; never
use browser-supplied owner or group IDs to authorize a member-list request.
Each read checks the current session, license, and membership and returns the
current owner and active members. Keep responses uncached (`Cache-Control:
no-store`); directory roles are display information, not local admin grants.

## Frontend setup

Expose a **Sign in with Prista** action and route anonymous protected-page access
to the app's sign-in route, preserving a safe local return path. Leave existing
legacy login available. Use the same site for app frontend/API, or a same-origin
proxy. Allow only the app frontend in credentialed CORS.

```javascript
const client = new PristaBrowserSso({
  apiBase: '/api/integrations/prista', defaultReturnUrl: '/dashboard'
});
location.assign(await client.start(requestedLocalPath));
```

The backend creates a five-minute transaction, sets an app-specific HttpOnly
browser cookie (Secure outside development), and returns the central
`/sso/authorize?appId=...&state=...&codeChallenge=...` destination. Central login/MFA
resumes that request; one workspace is automatic, multiple require selection,
and no entitlement denies access.

At the registered `/prista/connect` frontend callback, capture and erase the
fragment immediately, before analytics or other requests:

```javascript
const handoff = capturePristaHandoff(); // keep only in component memory
const result = await client.complete(handoff);
// Accept result.auth through the app's existing session mechanism.
location.replace(result.returnUrl);
```

Direct callbacks require the original browser cookie and state; the backend
exchanges the ticket with its stored PKCE verifier. Portal callbacks retain the
existing `/exchange` contract. Removing state cannot redeem a direct-entry ticket
without its verifier. `link` handoffs belong to the app's explicit linking UI and
are not automatically exchanged by this client. On failure, show retry and legacy
login actions. After revocation, require an explicit retry instead of redirecting
automatically in a loop.

If loading this module itself requires a network request, first copy the fragment
into a local variable and remove it from history in an inline script. Then import
the module and pass the saved location snapshot to `capturePristaHandoff`; the
sample callback demonstrates this. Never write tickets or standalone grants to
storage, logs, analytics, or task/model results.

## Central registration and rollout

Register one `PurchasedApps:Connectors` entry with the actual product ID,
`ApiOrigin`, `FrontendOrigin`, unique `SecretReference`, `Enabled=true`, and
`SsoEnabled=true`. Use `Adapter=prista-sso` for browser-only apps. This adapter
advertises no Chat Brain task actions. Keep an existing app-specific adapter when
the product also supports tasks. Central callbacks are derived exclusively from
the registered frontend origin, never a user-provided destination URL.

`tools/register-sso-app.ps1` can configure any local destination's user-secret
store and the central connector. It finds a free connector index, preserves
existing credentials/adapters and enablement, refuses app-ID collisions, and starts
new registrations with SSO disabled. Use `-DryRun` to inspect a registration without changing configuration;
use `-EnableSso` after the destination has passed its tests. Supply the destination
project and real origins; no repository or catalog mapping is inferred by name.
For Maintenance, pass `-DestinationSection PristaIntegration`.
Initialize a new local project's user-secret store with `dotnet user-secrets init
--project <project.csproj>` before using the registration helper. Include the
app's own login/logout/recovery routes in `ExcludedReturnPrefixes` so return
navigation cannot loop back into its authentication flow.

In production, use the deployment configuration/secret store instead of user
secrets. Persist/share Data Protection keys within each application's replicas,
with a separate application name/key scope per app. Deploy schema and compatible
APIs first, then frontends, then enable each verified connector. Tickets expire
after five minutes, grants after eight hours. Logout, blocking, or license removal
denies subsequent requests. Observe `Prista.Sso` meter / `prista.sso.requests`
counts by app, operation, and status; credentials and identity data are not tags.

## Verification

```powershell
dotnet test API.IntegrationTests/API.IntegrationTests.csproj --filter "FullyQualifiedName~Multiple_independent_apps|FullyQualifiedName~All_apps_isolate"
npm --prefix integrations/prista-sso-browser test
```

The protocol suite runs the actual central API with three independent destination
hosts, SQLite databases, credentials, app sessions, and business records. It
covers direct/repeat/portal login, account/email isolation, personal/group
membership, wrong-app tickets, replay, central blocking/logout, per-app license
revocation, and central outage. Maintenance's integration/browser suites additionally
cover its legacy login/linking, MFA continuation tests live in the Prista frontend,
and the SDK browser tests check immediate fragment removal and safe return paths.
Run these plus the destination's own authorization tests for every real app.

Passing reference tests does not prove that SPC, IoT Nexus, Edge Manager, or any
other external deployment implements this protocol. Their real source projects
and deployment configuration must be integrated and verified before enabling
those connectors.
