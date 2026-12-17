# SSO implementation audit

The goal objective expands the plan to **all apps**, not only Maintenance. This
audit separates the shared implementation and verified integrations from real
destinations whose source/deployment configuration is still unavailable. The
original goal has not been reduced to the reference apps.

## Requirements and evidence

| Requirement | Current evidence / status |
| --- | --- |
| One central identity; each app owns its data | Prista keeps `TenantUsers`, credentials, MFA and sessions. The multi-app suite runs three actual destination hosts with independent SQLite databases, local IDs and business records. No central user-ID migration or AuthDB split. |
| Support every registered app, independently of Maintenance | `SoftwareSsoService` and `/api/sso` select by registered product ID. `integrations/Prista.Sso.AspNetCore`, the matching EF stores and browser package contain no Maintenance app ID/origins. `BrowserSsoAppActions` supports SSO without granting task capabilities. |
| Direct entry, portal entry, repeat login and central session reuse | Multi-app tests execute the real authorization, ticket-consumption and session-validation endpoints for three products; direct/repeat/portal flows reuse the same central login session. Prista frontend tests cover central-session reuse and login/MFA continuation, including administrators. |
| Choose eligible workspace or deny missing entitlement | The central workspace service rechecks each personal/group entitlement. Frontend tests cover one/multiple/no workspaces; backend group and multi-app tests cover cross-tenant assignment and workspace/data isolation. |
| Stable identity mapping and passwordless provisioning | Maintenance and the reference issuer key by issuer/subject. Multi-app and Maintenance tests verify local account reuse, null SSO password hashes, and isolation from a same-email legacy account. |
| Preserve existing accounts, explicit linking and app permissions | Maintenance retains password login and authenticated account-link approval. Its tests check the original password/roles and scoped SSO profile. Local roles are preserved within the original tenant; another group tenant receives standard-user access. |
| Five-minute persistent transactions and browser binding | Shared EF model/migrations store hashed state/browser bindings and encrypted verifier/return path. Conditional SQL consumption works across separate contexts. Tests cover expiry, incorrect browser/state, replay, and Secure/HttpOnly/SameSite attributes. |
| PKCE-bound direct tickets; compatible portal contracts | Central tickets have nullable `CodeChallenge`; consumption accepts optional `codeVerifier`. Missing/wrong proof is denied without consuming a legitimate ticket. Existing portal launch/exchange remains supported. |
| Registered callback only; safe return paths | Central destinations are constructed only from registered origins. SDK/browser tests reject unsafe origins, cross-app use, external/encoded/looping return paths. Frontend callbacks erase fragments and retain handoffs only in memory. |
| Check every protected SSO request and deny on outage | The shared middleware/client compare issuer, subject, central tenant, app, group, context and expiry. Maintenance's tenant middleware uses that same client. Real multi-app tests verify per-app license removal, account blocking, central-session revocation and outage denial. |
| Five-minute tickets, eight-hour grants, no independent SSO refresh | Central issuance retains those lifetimes. Expiry/concurrent redemption tests cover tickets/grants. Maintenance returns no SSO refresh token; the reference uses a non-sliding app cookie and validates the central grant each request. |
| App-specific credentials and isolated failures | Central connector validation rejects credential reuse among enabled apps. Connector defaults no longer inherit Maintenance origins/credential references. Tests cover missing, disabled, duplicate, unsafe, offline and wrong-app configurations. |
| Additive migrations and production key/HTTPS requirements | Central PKCE migration plus PostgreSQL initializer; Maintenance SQL Server/PostgreSQL transaction/tenant-binding migrations. Both destination migration scripts generate successfully. Shared integration documentation specifies schema/API-first rollout, HTTPS, per-app persistent/shared key scope, credentialed same-site proxy/CORS, and explicit retry. |
| Aggregate diagnostics without credential logging | Shared client emits app/operation/status counters and redacts HTTP headers. Tickets/grants are excluded from MCP actions. Test inventory exposes no connector credentials or business actions for SSO-only apps. |
| Onboard additional real applications | `tools/register-sso-app.ps1` supports arbitrary product IDs and destination projects, with read-only dry run, unique credentials, preserved existing configuration and disabled new registrations. Backend/browser packages pack successfully; the reference app demonstrates the complete adapter contract. |

## Verified commands

- Prista backend: targeted SDK, multi-app, credential, group, configuration,
  controller-review, direct/portal and expiry suites passed (46 cases in the
  combined run; 3 additional backchannel/unsafe-origin checks passed separately).
  The final SDK-only suite passed all 26 cases, including interrupted response
  streams, production cookie attributes, encrypted storage and concurrent SQL consumption.
- Maintenance backend: `PristaConnectionTests` cover provisioning, explicit
  linking, local permissions, contexts, direct callbacks and central validation;
  all 26 cases passed after the scoped-role and profile changes.
- Prista frontend: 16 tests passed across login/MFA continuation, authorization,
  My Apps and cookie/antiforgery interceptor tests.
- Maintenance frontend: 8 headless Chrome tests passed for login, callback
  completion and expired-session recovery. Its Angular development build passed.
- Browser SDK: 4 Node tests passed; npm package dry run contains only its runtime,
  declarations and package metadata.
- Both .NET integration packages produce NuGet packages; Maintenance API builds
  without warnings. SQL Server and PostgreSQL destination migration scripts
  contain only the additive transaction table and central tenant-binding field.
- Registration script parses successfully and its Maintenance dry run preserves
  the existing connector index, adapter and enablement without changing secrets.

## Remaining real-app integration work

| Destination | Source/configuration status |
| --- | --- |
| Maintenance | Source is present under `D:/AI/CodeX/Maintenance-Management-System-main/Maintenance-Management-System-main`; it uses the shared SDK. Deploy its migrations/API/frontend together with Prista's schema/API/frontend changes. |
| SPC | Catalog seed is present; actual destination source and controlled API/frontend deployment origins have not been supplied or located. |
| IoT Nexus | Catalog seed is present; actual destination source and controlled API/frontend deployment origins have not been supplied or located. |
| Edge Manager | Catalog seed is present; actual destination source and controlled API/frontend deployment origins have not been supplied or located. |
| Any other apps intended by “all apps” | Need their product IDs, source repositories and deployment origins to implement and verify their local identity/session adapters. |

The local search covered project manifests under `D:/AI/CodeX` and the neighboring
Antigravity/DeepSeek workspaces. Calculator, Sheet, shop, billing, and sample
projects were not silently mapped onto unrelated catalog products. The reference
test applications are explicitly not SPC, IoT Nexus, or Edge Manager.

No production deployment or all-catalog completion is claimed. Keep unverified
connectors disabled. The request for the real repositories/origins is pending;
the full goal remains active until those destinations are integrated and tested.
