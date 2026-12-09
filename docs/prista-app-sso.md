# PristaTech app single sign-on

Sign in to PristaTech, then use **My Apps → Open App**. An integrated app signs
the user in automatically, including on first use. App accounts are keyed by
PristaTech issuer and user ID; no password is copied, generated, or passed in a URL.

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
ASP.NET Data Protection key ring across PristaTech API replicas. No new database
tables are needed beyond the existing purchased-app connection/ticket migration.
Losing the key ring invalidates outstanding SSO session grants; users reopen
their apps to sign in again.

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
