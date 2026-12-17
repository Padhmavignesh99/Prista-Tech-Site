# PristaTech app single sign-on

The central protocol supports every registered app ID. Destination apps can use
the shared backend, EF transaction store, and browser packages in
[`integrations`](../integrations/README.md); they do not need Maintenance's source
or task adapter. The cross-app contract suite exercises three independent app
hosts and databases against the real Prista API. The runnable sample is an
integration reference, not a replacement implementation of any catalog product.

Sign in to PristaTech, then use **My Apps → Open App**. An integrated app signs
the user in automatically, including on first use. App accounts are keyed by
PristaTech issuer and user ID; no password is copied, generated, or passed in a URL.

Maintenance also supports direct entry. Anonymous protected-page visits open
`/prista/sign-in`; existing accounts can still use `/auth/login`. Central sign-in
reuses a valid Prista session, or resumes `/sso/authorize` after login/MFA. Users
with several eligible personal/group workspaces select one before continuing.
The requested Maintenance page is restored after successful exchange.

### Direct-entry contract

1. Maintenance POSTs `{ returnUrl }` to its own
   `/api/v1/integrations/prista/sign-in/start` with credentials enabled. The API
   creates a five-minute transaction in its own `PristaLoginTransactions` table.
   State and browser binding are hashed; the PKCE verifier and return path are
   encrypted using app-scoped Data Protection. An app-specific HttpOnly cookie
   contains only the browser binding. A newer start replaces the prior browser
   binding; conditional SQL consumption permits one callback across replicas.
2. The returned destination is Prista's registered frontend `/sso/authorize`,
   with `appId`, `state`, and S256 `codeChallenge`. Only the challenge reaches
   JavaScript; the verifier remains encrypted in the destination database.
3. The Prista page validates the central session and calls authenticated
   `GET /api/sso/{appId}/workspaces`, followed by `POST /api/sso/authorize` with
   `{ appId, state, codeChallenge, groupId }`. Both endpoints are excluded from
   MCP. Zero eligible workspaces denies access; one proceeds automatically.
4. Prista sends a single-use ticket and the original state in the registered
   `/prista/connect` fragment. Maintenance removes the fragment and POSTs
   `{ ticket, state }` to its `/sign-in/complete` endpoint with credentials.
5. Maintenance atomically validates/consumes browser binding, state, and expiry before exchanging
   the ticket server-to-server with `codeVerifier`. Prista verifies the stored
   S256 challenge before consuming the ticket. Maintenance clears the transaction,
   issues its existing app session, and restores the local page.

Existing My Apps tickets have no PKCE challenge and retain their existing exchange
contract. A direct-entry ticket cannot be redeemed through that legacy exchange
without its verifier. Failures offer an explicit retry and legacy login; revoked
app sessions do not automatically loop through central login.

## Maintenance setup

The destination implementation is in the separate local project
`D:/AI/CodeX/Maintenance-Management-System-main/Maintenance-Management-System-main`.
Deploy both API changes and its `maintsys-web` frontend together.

For a new development installation, run `tools/setup-maintenance-connector.ps1`.
It installs a shared credential in both APIs' user-secret stores and enables
`PurchasedApps:Connectors:0:SsoEnabled`. It rotates the credential when rerun;
restart both APIs together afterward. For an already configured installation,
retain the existing shared credential and set only `SsoEnabled=true` after
deploying the updated destination. Ports remain PristaTech API 5200/frontend
4200 and Maintenance API 5000/frontend 4600.

Production must use HTTPS, deployment-managed secrets, and a persistent/shared
ASP.NET Data Protection key ring across PristaTech API replicas, and a persistent
shared key ring across Maintenance replicas for pending login transactions.
Apply the additive `AddSsoTicketPkce` SQL Server migration; PostgreSQL's existing
schema initializer adds the nullable `CodeChallenge` column. No user IDs change.
Maintenance has an additive `AddPristaSsoTransactions` migration for both SQL Server
and PostgreSQL. It adds the transaction table and central tenant ID to external
identity mappings. Existing SSO sessions without that tenant binding must reopen
through Prista to refresh it. Legacy accounts and passwords remain unchanged.
Losing the key ring invalidates outstanding SSO session grants; users reopen
their apps to sign in again.

Set Maintenance `PristaIntegration:FrontendOrigin` to the Prista frontend origin
(development default `http://localhost:4200`) and `PristaIntegration:PortalUrl`
to its `/my-apps` URL for the existing login-options UI. New-install setup writes
both values. For existing installations, set these public configuration values
without rerunning the credential-rotation script. Keep the configured API origin
and shared connector credential unchanged.

Maintenance's frontend and API must be on the same site (for example
`maintenance.example.com` and `api.maintenance.example.com`), or use its same-origin
API proxy. Use matching `localhost` hostnames in development. Allow only the
Maintenance frontend origin in API CORS; credentialed requests are required for
the transaction cookie. Production cookies require HTTPS.

Deploy the compatible APIs/schema first, then both frontends. Validate direct
entry, portal entry, MFA continuation, state/PKCE failures, deep-link restoration,
and central revocation. Log aggregate status codes without callback credentials.

## Contract for every Prista app

Register one `PurchasedApps:Connectors` entry per product with `SoftwareAppId`,
`ApiOrigin`, `FrontendOrigin`, `SecretReference`, `Enabled=true`, and
`SsoEnabled=true`. The referenced secret must contain at least 32 characters and
be unique to that app. Only HTTPS origins and HTTP loopback origins are accepted;
origins cannot contain credentials, paths, queries, or fragments. Browser SSO
does not require a Chat Brain task adapter. Do not reuse the `maintenance` adapter
for an unrelated task API; an SSO-only app can set `Adapter=prista-sso` and add its
own task adapter later.

1. The authenticated portal calls `POST /api/softwareapps/{id}/launch`, with an
   optional `?groupId=...`. The response contains `launchUrl` and `destination`
   pointing to `{FrontendOrigin}/prista/connect#purpose=sso&ticket=...`.
2. The destination frontend immediately removes the fragment from history,
   retains the ticket only in memory, and POSTs it to its own backend. Exchange
   automatically; do not ask for login, registration, or a Continue click.
3. The destination backend sends `{ "ticket": "...", "purpose": "sso" }` to
   `POST /api/software-app-connections/{id}/tickets/consume`, authenticated using
   its server-side `X-Prista-Connector-Key`. Never send that key to the browser.
4. Check the returned issuer, product, user, tenant, workspace context, execution
   ID, and purpose. Resolve the app account by issuer/user ID, creating a
   passwordless standard-user account and workspace membership if missing.
   Do not attach an existing account based only on a matching email. Keep
   personal workspaces separate from group workspaces.
5. Create the app's normal signed session. Bind the opaque `sessionGrant` returned
   by consumption to that session, together with the verified identity/context.
   Maintenance carries it inside its signed access token using its existing
   bearer-session architecture; the grant alone cannot authenticate any API.
6. On each protected request, the backend POSTs `{ "grant": "..." }` to
   `POST /api/software-app-connections/{id}/sessions/validate` with its connector
   key. Check that the response identity and context match the local session.
   Deny access on any invalid response or network failure. Never cache a positive
   result when immediate logout revocation is required.

Tickets expire after five minutes, are hashed in the database, and can be
consumed once, including across concurrent requests. Grants expire after eight
hours and recheck the original login session, account status, and current
entitlement on every validation. PristaTech logout therefore denies subsequent
protected app requests. Existing rendered pages are not remotely erased.
Reopening through PristaTech creates a fresh grant; no independent app refresh
token extends SSO access. Tickets and grants must not be written to logs,
analytics, task results, or error messages. Never persist a raw handoff ticket
or a standalone grant in browser storage. Maintenance retains its existing
app access-token storage; do not extract the embedded opaque grant into a
separate browser field.

## Existing accounts and rollout

Maintenance's explicit legacy account-link flow remains available. Automatic
opening does not require it: an email collision creates a separate passwordless
SSO account with an internal unique email, while the signed-in profile displays
the verified PristaTech email. The existing account, password, roles, and data
remain intact. An already mapped identity is always reused; this flow does not
move legacy data into the SSO account.
After explicit linking, a session in the account's existing local tenant keeps
its local roles. Access to a different group tenant uses the standard User role;
an administrator role from the original tenant is never copied into that group.

The Open button no longer issues the old reusable `email`/`ssoToken` query-string
handoff. Unconfigured apps show an SSO setup error instead of falling back to an
unverified login. Older destination sessions without a session grant must reopen
through PristaTech after deployment.

Maintenance is the implemented destination. SPC, IoT Nexus, and Edge Manager
catalog URLs are seed entries; they do not supply destination source code or
prove SSO support. Keep their SSO disabled until their actual repositories and
deployment origins implement and pass this contract. Unrelated local Calculator,
Sheet, and sample projects are not automatically mapped to catalog products.

Validate first open, repeat open, same-email isolation, personal/group isolation,
ticket replay/expiry/wrong-app rejection, and central logout/license revocation
before enabling each connector. Monitor aggregate launch and validation status
codes without recording tickets, grants, or connector keys.
