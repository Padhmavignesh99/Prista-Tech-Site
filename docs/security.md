# Security review and release checklist

**Release decision** — Keep production rollout on hold until the P0 checks pass. An unchecked box needs evidence from the target environment. An unavailable live test remains open even if a simulated test passes.

## Findings and changes

| Priority | Finding | Implemented control and verification |
| --- | --- | --- |
| P0 | Configuration and old build files contained usable credentials. Seed code supplied predictable access. | Removed active secrets and automatic passwords, rejected the two old JWT key fingerprints in production, excluded development settings from publish and made admin provisioning explicit. The migration disables recognized unchanged legacy seeds. Review rehashed accounts separately. |
| P0 | Account recovery, authenticator enrollment and existing sessions could outlive authorization decisions. | Mailbox proof for deleted accounts, single-use session-bound authenticator enrollment, protected TOTP secrets, limited challenge attempts and database checks of account, session, tenant and admin status. Browser tests cover authorization changes. The SignalR filter rechecks identity on each invocation. |
| P0 | Payment confirmation, privileged routes and app execution results require server-side authorization independent of caller input. | Owner checks, authenticated payment capture, refund balance reservations, reviewed action catalog, entitlement checks on receipt retrieval, app-specific backchannel credentials and isolated execution identities. Encrypted results are bound to the tenant, user, operation ID, action and input hash. Database copies of Harness files use a separate protection purpose bound to the tenant, owner and file path. History requires current app and workspace permissions. Verify against sandbox payment and deployed app accounts. |
| P0 | Browser tokens, reset URLs, service logs and child process environments exposed unnecessary data. | Strict HttpOnly session cookies, scoped API interceptor, native secure storage, fragment-based reset links and history cleanup, validated handoff URLs, encryption of pending private chat edits on the device, reduced diagnostics and an environment allowlist. Call admission issues short-lived TURN credentials and chat audits omit user content. Protect legacy data, proxies and process isolation separately. |
| P1 | Cross-origin requests, unbounded payloads, HTML insertion and dependency drift increased exposure. | Origin and antiforgery enforcement, request limits, per-source throttling, chat escaping, response headers, .NET 10, updated lockfiles and CI checks. Review browser and native device behavior on the deployed origins. |

The review covers the API and service layers, EF models and migrations, Angular browser and SSR code, Harness and MCP integration, SDKs, sample destination, tests, CI and configuration. External application internals, cloud policies, build history and production data require separate verification. Use [the deployment guide](../DEPLOYMENT.md) and [the MCP guide](../MCP.md) with this checklist.

## Local validation record, 21–22 December 2026

| Area | Evidence and remaining limits |
| --- | --- |
| Release build | 0 warnings and 0 errors. The only published application settings file was the base configuration. The release verifier accepted 121 API, 244 storefront and 124 mobile files. The published API assembly matched the one used for integration tests. Angular production and mobile web builds passed with CommonJS optimization warnings. Checked per-response script nonces on the rendered storefront and the static client shell. Android plugin registration passed. Native packaging, trusted device stores, relay connectivity and external provider screens still need platform testing. |
| Published API | On loopback with a disposable TLS PostgreSQL instance, both health endpoints returned 200. Missing or invalid credentials returned 401, the untrusted MCP origin returned 403, and a protected response had no-store. Both Swagger routes matched an unmapped route. Captured API stdout and stderr omitted the synthetic token marker, test JWT secret and database password. This check did not cover a deployed proxy or external telemetry. |
| Automated suites | 355 of 357 .NET tests passed with zero failures in the final Release run. This included both MCP Inspector checks, SQL Server LocalDB refund reservations, PostgreSQL central logout and authenticator replay protection, two-step administrator enrollment, the Word API and real Maintenance client and department workflows. The model-backed Maintenance web workflow and unpaid Razorpay sandbox order were skipped in this run and passed separately during the upgrade. All 238 Angular tests passed, including administrator enrollment, QR verification, factor changes, pending payment recovery and private state recovery after reconnect and account changes. Twenty Node checks cover SSO, per-workspace receipt matching, catalog coverage, release artifact filtering, mobile configuration, property-list compatibility and the compiled SSR server. |
| Live integrations | The real Maintenance API completed client create, list, single read, update and delete through Harness with a deterministic model. A direct MCP test used the same API for department CRUD. Independent PostgreSQL reads verified that replay produced one record, entitlement removal blocked deletion and restored access allowed deletion. Receipt retrieval was also denied during revocation. A separate PostgreSQL test verified central logout across independent apps. The real Word API passed document CRUD, authenticated browser API checks, DOCX transfer, tenant and group isolation and central revocation on temporary SQLite. The configured model profile passed the Maintenance read through the web gateway. One live Chat Brain request retrieved separate synthetic Word and Maintenance records and produced new execution receipts for both. Two profiles lacked a provider and default model. No profile borrowed credentials from another user. Other app fixtures do not establish deployed coverage. |
| Databases | SQL Server LocalDB and PostgreSQL 18 ran migrations twice, protected account secrets and ran offline revocation on disposable databases. A production-mode PostgreSQL run rejected a wrong CA, accepted verified TLS, protected legacy TOTP secrets, execution results and Harness files, checked repeated protection, stored certificate-encrypted key XML and protected a second value after restart. SQL Server LocalDB confirmed that the offline revocation command invalidates an approved, unclaimed QR sign-in. PostgreSQL rejected a duplicate authenticator time step across two database contexts. SQL Server LocalDB rejected a second refund for more than the remaining balance while a simulated provider handled the original request. The test database was removed. SQL Server certificate and production restore tests remain open. |
| Source and output checks | A pattern scan of 709 tracked and unignored text files for signed tokens, several provider key formats and private key headers found only a synthetic header in a rejection test. It excluded binary and oversized files. A separate scan of 16 selected test and build logs returned no matches for the configured credential patterns. Neither check covers historical versions or proves that every secret is absent. |
| Package checks | NuGet reported no known vulnerabilities across ten projects, including transitive dependencies. Angular and Harness npm audits each reported zero vulnerabilities. The Capacitor tooling uses [the patched plist parser](https://github.com/advisories/GHSA-rwwr-mcmf-whxp) through a local adapter to preserve native-run’s binary pairing records. Recheck the actual deployment lockfiles before each release. |

## Administrator and factor-change acceptance

- [ ] Before rollout, verify that every active administrator controls their verified mailbox or has a working authenticator. Check delivery to an isolated mailbox and document the existing identity recovery process. Outside Development, privileged access requires a session created by authenticator verification. Set `Security__RequireAdminMfa=true` to exercise the same rule in Development. A false setting cannot disable it outside Development.
- [ ] Sign in as a new administrator with a verified mailbox. The mailbox code enables setup only. The next response must have `requiresTwoFactor=true` and `twoFactorMethod=admin_setup`. Check that no session, refresh token or administrator action is available at either intermediate step. Scan the QR code or enter the key locally, confirm the next authenticator code and verify that the original destination opens. Check that the browser discards all setup data. Never record the QR image, key, code or challenge in a screenshot or log.
- [ ] Test a returning administrator by password and QR. Both must require the authenticator. Test Google sign-in with a sandbox identity before enabling it. Verify that a stale password-only administrator session cannot access a protected route or refresh credentials. Test a replay of the same authenticator time step against independent API instances. At most one may commit. Wait for the next code after a successful use.
- [ ] Change factors in account security. Both enrollment APIs refuse replacement until the current factor is verified and removed. The removal endpoint accepts a six-digit `code`. Email users must first call `POST /api/users/me/security/email/start` and include the returned `challengeToken` with the removal request. A login code, enrollment challenge or another session’s proof must fail. An authenticator user submits the current app code. Other sessions, active refresh credentials, device registrations and pending QR approvals must be revoked. Administrator removal signs out the current session too. Verify that the security notification arrives without credentials.

The flow follows [OWASP guidance on changing factors](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html#changing-mfa-factors). Existing ordinary accounts can still select email verification for compatibility. Email does not provide the assurance of a separate authenticator under [NIST SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html). Authenticator codes are susceptible to phishing. Do not claim phishing resistance or a formal assurance level for this deployment.

## Build artifact containment

The Web SDK previously copied local Harness JSON into build, test and publish output. A local publish contained 36 such files, including user session-cache records. Existing generated directories may still contain them. The project now excludes `App_Data` from item discovery and explicitly selects published configuration and seed files. The clean API publish contained no runtime workspace. The release check rejected the previous output.

- [ ] Quarantine previous archives and build caches, including copies made on development hosts. Review access and any downstream copies. Treat leaked session material as an incident. Preserve authoritative data and approved backups before retiring duplicates. The tracked legacy `.build-verify` output is excluded from source archives. Do not deploy it or use it as a dependency.
- [ ] Publish into a new empty directory outside working data. Verify the release before starting the API or mounting runtime data. Check both the actual archive contents and the deployed service permissions. Do not upload the directory after a running instance has populated it.

For native packages, follow [the mobile build instructions](../Angular/iot-ecommerce/MOBILE_BUILD.md) and run the mobile release check after generating the public configuration. Confirm the configured endpoint matches the signed release environment.

The release verifier checks known sensitive paths, unexpected API JSON, populated credential settings, signed-token and key patterns, static source maps and unexpected storefront configuration. It does not certify arbitrary compiled binaries or replace issuer-side rotation and repository history review. CI checks synthetic runtime-file exclusion and checks the build outputs again before upload. A nonzero exit blocks release.

## P0 — before serving traffic

- [ ] **Incident response** — Rotate every previously distributed JWT, SQL, SMTP, payment, webhook, OAuth, TURN and connector secret at its issuer. Invalidate legacy sessions using the offline command below. Check repository history, fork access, CI logs and old artifacts. Retire old builds. Remove the fallback database credential in the separate Maintenance checkout and rotate it there. Record rotation identifiers only.
- [ ] **Identity** — Review every active admin and historical seed account, especially tenant 1 and users 1–3. Disable unused accounts and reset any reused seed passwords. Complete the [administrator and factor-change checks](#administrator-and-factor-change-acceptance) for privileged operators. A one-time `--seed` can provision a new admin from `BootstrapAdmin__Email` and `BootstrapAdmin__Password` (at least 16 characters). Review other seed effects first, remove both settings immediately and confirm normal sign-in. Existing accounts are not overwritten.
- [ ] **Keys and storage** — Back up and restore-test both the database and the application key ring with its private certificate. Encrypt storage volumes, snapshots, backups and Harness workspaces. Mount the certificate read-only outside the application and user workspaces. Plan rewrapping for legacy unencrypted keys. Preserve decryption access to data protected with older keys during rotation. Test a protected value after restart and failover.
- [ ] **Network** — Serve the storefront and API through a trusted HTTPS origin. Restrict direct backend access, strip inbound forwarded headers and configure only the actual proxy hop. Verify client address attribution. Keep health output minimal. Limit outbound access to approved hosts, including the MCP internal API and app origins. Disable unconfigured connectors.
- [ ] **Harness isolation** — Outside Development the local Harness is disabled by default. The child process inherits a restricted environment and still runs under the host identity. For untrusted users, keep `DeepSeekHarness__Enabled=false` until separate OS identities or isolated workers prevent reading API secrets, certificates, other workspaces or host files. Prove isolation in staging before enabling command tools. Apply network and resource limits to each worker.
- [ ] **Release evidence** — Require successful CI for the exact commit, protected main branch and reviewer approval for the migration environment. Confirm both a clean installation and an upgrade from a sanitized backup, with rollback rehearsed. Gate each enabled app on the live acceptance tests below.

### Required production configuration

Inject secrets from a secret manager. Never put secret values in command arguments, source, app bundles or uploaded test evidence. Development supports .NET user secrets and ignored `API/appsettings.Local.json`. Without a configured development signing key, tokens expire on restart. Development still needs a database connection.

| Environment settings | Acceptance criteria |
| --- | --- |
| `ASPNETCORE_ENVIRONMENT`, `AllowedHosts`, `PurchasedApps__FrontendOrigin`, `Cors__AllowedOrigins__0` and subsequent indexes, `NG_ALLOWED_HOSTS` | Production environment, explicit API hosts separated by semicolons, public HTTPS storefront and exact approved origins. SSR host list uses commas. Check the effective merged CORS list, including mobile origins. |
| `DatabaseSettings__DBProvider` and matching `ConnectionStrings__PostgreSql` or `ConnectionStrings__SqlServer` | PostgreSQL uses `SSL Mode=VerifyFull` with trusted CA and diagnostics off. SQL Server requires encryption and `TrustServerCertificate=False`. Both disable persisted security info. Give DDL privileges only to the migration identity. |
| `Jwt__Secret`, `Jwt__Issuer`, `Jwt__Audience` | Use at least 32 random bytes encoded as a secret unique to this environment. Use distinct issuer and audience. Default access lifetime is 15 minutes and refresh lifetime is 30 days. |
| `DataProtection__CertificatePath` and `DataProtection__CertificatePassword` | Current PFX with private key, shared by approved replicas. Verify new key records are encrypted and readable after restart. |
| `ApplicationMcp__InternalApiBaseUrl` and `PurchasedApps__Connectors__N__*` | Use trusted HTTPS origins. Each enabled connector has exactly one matching software ID, the reviewed adapter, explicit SSO setting and a distinct `SecretReference` such as `PurchasedAppSecrets:Maintenance` backed by `PurchasedAppSecrets__Maintenance`. Use at least 32 random bytes per connector. |
| `EmailSettings__*`, `Razorpay__*`, `GoogleAuth__ClientId`, `GoogleSheets__*` and gateway options | Configure only the services used. Require SMTP TLS, HTTPS callbacks and credential-bearing service URLs. When enabling Razorpay, configure the key pair together with an independent webhook secret of at least 32 characters. Leave all three empty to disable payments. Register the precise OAuth redirect. |
| `WorkspaceTurn__Urls__0` and subsequent indexes, `WorkspaceTurn__SharedSecret`, `WorkspaceTurn__LifetimeSeconds` | Optional Coturn REST relay. Configure trusted relay URLs and a dedicated server-side secret with at least 32 random bytes, shared only with the relay. The default lifetime is 3600 seconds, limited to 300–14400. Prefer `turns:` over TLS. Verify relay access after admission, denial before admission and expiry during a reconnect. |
| `Security__RequestsPerMinute`, `Security__AuthRequestsPerMinute` and `Security__McpRequestsPerMinute` | Defaults are 300, 10 and 120 per process respectively. Calibrate for NAT and expected traffic. Apply shared edge limits across replicas. |

### Offline rollout

Stop all API and Harness processes after taking the backup. Run each command separately from the published API directory with production settings. Use the migration identity only for the first command. Run import and verification only when migrating local storage, on the original data host. Rehearse against an isolated copy first.

```sh
dotnet API.dll --migrate
dotnet API.dll --import-local-objects
dotnet API.dll --verify-object-storage
dotnet API.dll --protect-account-secrets
dotnet API.dll --revoke-sessions
```

The protection command encrypts existing authenticator secrets, MCP execution results and managed Harness files in batches using the application key ring. It can resume after interruption. Verify every nonempty result in `ApplicationActionExecutions.ResultJson` has the `dp1:` prefix and sample a legitimate read after restart. Check that every non-directory Harness object has a stored byte length greater than its original `SizeBytes`. Verify the decrypted content hash and exercise an authenticated file read. Local working files still require encrypted disks and restricted OS access. Restore the matching backup before using a release that expects plaintext.

The last command deliberately signs everyone out and invalidates outstanding refresh tokens, password resets, QR sign-in approvals and MFA challenges. Run it once for the credential incident. Repeating it will revoke newly created sessions. Verify zero unprotected nonempty TOTP secrets and zero pre-upgrade active sessions before startup. Roll back by restoring the matching backup, key ring and compatible binaries offline. The SQL migration refuses to truncate protected data. Never restore compromised credentials or reopen access with old sessions.

Deploy the browser and API together. Cookie-based refresh sends `X-Prista-Refresh: 1` with a JSON body. Native clients use their own refresh credential. Set the public `PRISTA_API_BASE_URL`, run `npm run mobile:sync` from the Angular directory and rebuild mobile packages on each target platform. Legacy token storage is cleared, so existing devices may need a new login.

## P1 — testing and acceptance criteria

Use synthetic accounts in two tenants, distinct personal and group workspaces, a nonmember, an administrator, an expired purchase and an isolated database. Use sandbox providers only. Capture commit, environment, timestamps, status codes, test counts and opaque execution IDs. Never save request bodies, credentials or private model transcripts as evidence.

```sh
npm ci --prefix tools/deepseek-harness
npm audit --prefix tools/deepseek-harness --audit-level=high
node --test tools/verify-release.test.mjs tools/audit-app-task-coverage.test.mjs integrations/prista-sso-browser/test/browser.test.js Angular/iot-ecommerce/tools/configure-mobile.test.mjs
dotnet restore E-Commerence.sln -p:NuGetAuditMode=all "-warnaserror:NU1900,NU1901,NU1902,NU1903,NU1904"
dotnet build E-Commerence.sln -c Release --no-restore --warnaserror
dotnet test E-Commerence.sln -c Release --no-build
dotnet list E-Commerence.sln package --vulnerable --include-transitive --no-restore
npm ci --prefix Angular/iot-ecommerce
node --test Angular/iot-ecommerce/tools/native-plist.test.mjs
npm test --prefix Angular/iot-ecommerce -- --watch=false
npm run build --prefix Angular/iot-ecommerce
node --test Angular/iot-ecommerce/tools/ssr-security.test.mjs
dotnet publish API/API.csproj -c Release --no-restore -o artifacts/api
node tools/verify-release.mjs --api artifacts/api --storefront Angular/iot-ecommerce/dist/iot-ecommerce
npm run ng --prefix Angular/iot-ecommerce -- build --configuration mobile
npm audit --prefix Angular/iot-ecommerce --audit-level=high
```

| Check | Required outcome |
| --- | --- |
| Authentication and recovery | Register, authenticate, complete MFA, refresh, reset and log out successfully. Incorrect, expired, replayed and other-user proofs fail. Reused refresh credentials revoke the session. A deactivated user cannot resume with an old token. |
| API and browser | Anonymous protected access returns 401. Wrong roles, users or tenants receive 403 or a nondisclosing 404 without writes. Cookie mutations without valid XSRF fail. Untrusted origins receive 403. Excess requests receive 429. Frontend links render as text or safe anchors, foreign requests receive no app credentials and auth responses are never cached. |
| Database and commerce | Migrations succeed twice on each provider. Verify existing row counts, encrypted secrets, parameterized data access, least privilege and failed connections for invalid certificates. Check catalog, cart, invoice export, checkout and entitlement grants. Reject incorrect signatures, changed owners, mismatched totals, currencies and provider identifiers. An authorization alone leaves the order unpaid. A matching capture fulfills once even if both the webhook and browser callback are replayed. Concurrent refunds cannot exceed the order total. Incomplete or mismatched refund confirmations retain the reserved balance and require reconciliation. |
| MCP and app sessions | Validate the bearer and active session on every request. Reject invalid origins, oversized requests, malformed input, unreviewed actions, expired purchases, mismatched workspace, cross-app tickets and replayed grants before dispatch. Retried writes produce one change at most. Recheck permissions for receipts. Verify central logout in every destination. |
| Device and operations | Verify CSP allows storefront hydration, Google sign-in and Razorpay checkout while blocking inline executable code. Verify SSR and browser login, native secure-store restoration, account switching, logout, revocation and background resume. Confirm chat, attachments, protected downloads and push enrollment. Simulate an offline draft, disconnect, change accounts and verify that only the original account can resume its pending sync. Confirm no plaintext drafts or credentials appear in local storage. Verify failures emit only safe metadata throughout proxy, trace, application and destination logs. |
| CI and artifacts | Zero failing tests, zero unreviewed skipped release checks, no known high or critical vulnerabilities and no unresolved secret findings. Fail deployment if a credential, local settings file or private key appears in output. |

### Purchased app release gate

Rerun the integration suite with the applicable environment variables set securely. `PRISTA_TEST_POSTGRES` needs an isolated database. `PRISTA_TEST_INSPECTOR=1` enables the Windows Inspector tests. Set `PRISTA_MAINTENANCE_PROJECT` and `PRISTA_MAINTENANCE_TEST_CONNECTION` for the Maintenance tests using a disposable PostgreSQL server on loopback. If the Maintenance runtime is installed separately from the .NET 10 SDK, set `PRISTA_MAINTENANCE_DOTNET_ROOT` to its absolute installation directory. Set `PRISTA_WORD_ROOT` and `PRISTA_WORD_PYTHON` for Word. Use an isolated, restricted `PRISTA_HARNESS_MODEL_PATCH` profile for the model-backed web workflow. Confirm a sandbox Google Sheets OAuth connection, permission removal and readback in a disposable spreadsheet.

The following checks are separate from local API tests. Keep each app unavailable until its own deployment passes. Use unique synthetic identities and disposable workspaces. Capture only opaque IDs, timestamps and pass or fail status.

| Destination | Local evidence | Required deployment check |
| --- | --- | --- |
| Word | FastAPI and SQLite, MCP document operations, authenticated API reads and a live cross-app request | Verify document sharing, export ownership, transfer integrity and central revocation on the target build. |
| Maintenance | Actual API and PostgreSQL, client and department CRUD, model-backed reads and execution receipts | Repeat the client and department workflows against the intended deployment. Verify the complete operation inventory, permission removal and no duplicate writes after a timeout. Remove the separately maintained API’s fallback credential. |
| Google Sheets | Simulated provider and MCP integration checks | Use a disposable authorized spreadsheet for consent, list, read, append, independent readback and token revocation. |
| SPC and unmapped products | No verified target contracts | Establish ownership, API origins, application identifiers and action contracts before enabling a connector. Demonstrate unauthorized calls are denied. |
| Razorpay | The sandbox created one ₹10 order. Independent readback showed ₹0 paid. A repeated request reused the same payment attempt. Local tests simulate capture, signature failure, replay, delayed authorization and refund responses. | With the dedicated webhook secret configured, test a sandbox capture, a lost browser callback, repeated signed delivery, a partial refund and a timeout. Reconcile the app, provider and ledger before retrying any uncertain refund. |
| Device providers | Mobile web build and configuration checks | Use signed mobile test builds to check native key storage, relay admission, revocation and push enrollment. |

Set `PRISTA_TEST_LOCALDB_REFUNDS=1` on Windows with SQL Server LocalDB installed to test refund reservations in a disposable database. The test uses independent database connections and a simulated gateway. While the first ₹6 refund is in progress, a second ₹6 request on a ₹10 order must return 409. Verify that the database contains only the first reservation and that the disposable database is removed after the test.

For the optional unpaid order test, provide a test-mode key pair via API user secrets or the Razorpay environment settings in [deployment](../DEPLOYMENT.md). Set `PRISTA_TEST_RAZORPAY=1` for one run of `dotnet test API.IntegrationTests -c Release --filter FullyQualifiedName~Test_gateway_creates_and_reads_back_one_unpaid_synthetic_order`. Each run creates a new unpaid sandbox order. Remove the switch afterwards. The test does not initiate a charge, issue a refund or receive a provider webhook.

For the cross-app test, set `PRISTA_WORD_MULTI_APP=1` alongside the Word, Maintenance and model profile settings. Run `dotnet test API.IntegrationTests -c Release --no-build --filter FullyQualifiedName~Real_Word_API_executes_MCP_CRUD`. Use only a profile authorized for provider charges. Never substitute one user’s model credentials for another. Omit the flag for ordinary Word acceptance.

Export the actual authorized catalog and per-workspace action inventory as sanitized JSON outside the repository. Review every operation in [the coverage manifest](app-task-coverage.json). Record a distinct execution ID, deployment and timestamp for each operation in each licensed workspace. Follow the [receipt and context format](shared-app-task-contract.md#coverage-and-acceptance). The gate rejects unexpected advertised tools, conflicting readiness states, reused receipts, ambiguous test identities and mixed deployments. Run the following with paths to the sanitized exports.

```sh
node tools/audit-app-task-coverage.mjs --manifest docs/app-task-coverage.json --catalog catalog.json --inventory inventory.json
```

Require exit code 0 and resolve unmapped products before claiming complete coverage. Supply the release identifier as `catalog.deployment` to require evidence from that deployment. Incomplete catalogs, duplicate IDs, invalid timestamps and unreviewed operations block acceptance. The manifest currently lacks operation coverage for SPC and mappings for Calculator, Sheet, Shop, Group Sample, Billing Software, IoT Nexus and Edge Manager. Keep unsupported operations unavailable. The verified client and department workflows do not cover other Maintenance business operations.

## P2 — monitoring and ongoing verification

- [ ] Send `Prista.Security` metrics to a restricted HTTPS collector via `OTEL_EXPORTER_OTLP_ENDPOINT`. Without an endpoint there is no automatic export. Test alerts for repeated 401, 403, 429 and 5xx responses, refresh reuse, MFA failures and denied app activity. Route alerts to the incident owner and verify delivery.
- [ ] Limit audit access, protect records from alteration, enforce retention and purge legacy sensitive fields under the approved retention policy. Disable raw URL, query, header and body logging at every proxy, particularly WebSocket negotiation and OAuth callbacks.
- [ ] Schedule dependency review, certificate renewal, restore drills and role and app permission recertification. Re-run negative tests for every new API, tool, role or connector. Record exceptions with an owner and expiry.
