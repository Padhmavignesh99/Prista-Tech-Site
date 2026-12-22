# Native deployment and database storage

Complete the [security checklist and release tests](docs/security.md) before rollout. Review the credential rotation, session reset and key backup steps before migrating.

The API, storefront SSR server, and PristaTech Harness run as native .NET/Node processes. Install the .NET 10 SDK/runtime, Node.js 24.9 or newer, and PostgreSQL or SQL Server. The repository's CI publishes native artifacts rather than images.

Use a fresh release directory for every build. Previous outputs may contain private session-cache JSON under `App_Data`. Isolate those copies and follow [the containment checklist](docs/security.md#build-artifact-containment). Keep the real working directories separate from build and archive locations.

Publish the API with `dotnet publish API/API.csproj -c Release -o release/api`. Keep `tools/deepseek-harness` beside `api` under the release directory, with its pinned `package.json` and `package-lock.json`, and run `npm ci --legacy-peer-deps=false` in that runtime directory. From `Angular/iot-ecommerce`, run `npm ci` and `npm run build`; start its SSR server with `node dist/iot-ecommerce/server/server.mjs`. Use a native service manager and HTTPS reverse proxy for the API and SSR processes.

From the repository root, run the following before uploading either output or starting the application. A failed check blocks deployment. Keep the original data host and key ring available for the offline upgrade.

```sh
node tools/verify-release.mjs --api release/api --storefront Angular/iot-ecommerce/dist/iot-ecommerce
```

The migration workflow injects only the selected database connection and generates a throwaway JWT secret for offline configuration validation. Running API instances still require their managed signing key.

Run `dotnet API.dll --migrate` from the published API directory before starting a new revision. The protected `production-migrations` workflow performs this command for a reviewed commit using the configured database secrets. Stop the previous API before running `dotnet API.dll --import-local-objects` on its existing data directory. This idempotently imports legacy attachments, Harness homes/workspaces, and the host's existing encryption key ring. Original files are retained for verification; import markers prevent deleted database objects from being resurrected by those copies. The API also imports on startup.

For this upgrade, keep the API offline after migration and import verification. Follow [the offline rollout](docs/security.md#offline-rollout) with the original key ring and certificate available. Run `dotnet API.dll --protect-account-secrets` to encrypt legacy MFA secrets, execution results and Harness files, then `dotnet API.dll --revoke-sessions` once for the credential rotation. Plan for all clients to sign in again. Deploy the updated sign-in UI with the API. Verify administrator mailbox ownership, SMTP delivery and access to an authenticator before the cutover. A new administrator must finish authenticator enrollment after proving mailbox ownership. Existing authenticator users sign in with a fresh app code. Confirm [administrator acceptance](docs/security.md#administrator-and-factor-change-acceptance) before serving traffic. The migration workflow alone does not perform these steps.

Local Harness execution defaults to disabled outside Development. Verify OS and network isolation before explicitly enabling it. Configure optional relay access with the [server-side TURN settings](Angular/iot-ecommerce/README.md#webrtc-call-relay-configuration) and rotate previously distributed static relay credentials.

`StoredObjects` holds binary attachments and managed Harness files/directories with tenant/owner/area isolation and content hashes. Existing catalog/media, messages, account data and MCP execution records remain in their database tables. The stored Harness file payloads are encrypted per tenant, user and file path. Keep the working directories on protected storage accessible only to the relevant service identity. `DataProtectionKeys` holds the application's encryption key ring. Back up the database, including both new tables. No separate object-storage service is required.

Browser application state (including wishlists, carts, saved profile text, drafts, and display preferences) is saved through `/api/client-state`. Existing local values are adopted when the browser next opens the updated application. Authenticated values are scoped to the user's tenant/account; guest values use an opaque, protected HttpOnly cookie. Private chat drafts, quick replies and outbox entries use a non-exportable device key before local queue or database storage. Keep IndexedDB available. After a full reload they become readable once the server confirms the account scope. During an outage the running page retains its in-memory values. Device authentication, browser permission decisions, and non-exportable encryption keys remain device security material. Offline pending changes are retained locally and retried; they cannot reach the database while the network is unavailable.

Immediately after importing, `dotnet API.dll --verify-object-storage` compares existing local object hashes with the database copies without starting the server. After normal use, retained legacy files may legitimately differ from newer database objects; this command is an import-verification tool.

Harness requires a local filesystem while its tools execute. `DeepSeekHarness:DataDirectory` is its working cache: state is restored from the database at launch, checkpointed during gateway activity and every two seconds, and flushed when the runtime stops. A sudden host/power failure can lose changes made after the last checkpoint. Files users explicitly select outside the managed home/workspace remain external files. Executable `node_modules` dependencies and transient Harness home lock/temp files are rebuilt rather than stored as user objects.

For the application MCP endpoint and automatic Chat Brain connection, see [MCP.md](MCP.md). Configure `ApplicationMcp__InternalApiBaseUrl` to the API's trusted HTTPS origin in deployment and apply the execution-history migration before serving MCP traffic.

Production secrets must come from Azure Key Vault references or environment variables, never source control. At minimum configure:

- `DatabaseSettings__DBProvider` (`PostgreSql` or `SqlServer`)
- `ConnectionStrings__PostgreSql` or `ConnectionStrings__SqlServer`
- `Jwt__Secret`, `AllowedHosts`, `PurchasedApps__FrontendOrigin` and `ApplicationMcp__InternalApiBaseUrl`
- `DataProtection__CertificatePath` and the mounted PFX password in `DataProtection__CertificatePassword`
- `Razorpay__KeyId`, `Razorpay__KeySecret`, and `Razorpay__WebhookSecret`
- `EmailSettings__Username` and `EmailSettings__Password`
- `OTEL_EXPORTER_OTLP_ENDPOINT` for optional HTTPS telemetry export
- `NG_ALLOWED_HOSTS` on the SSR process (comma-separated public hosts)

If payments are enabled, supply the Razorpay key pair and a separate high-entropy webhook secret of at least 32 characters. Leave all three unset when disabled. Register the public HTTPS endpoint `/api/payments/razorpay/webhook` for `payment.captured`. Pass the original signed body through the proxy unchanged. Allow outbound HTTPS to `api.razorpay.com` for [order creation](https://razorpay.com/docs/api/orders/create/), [payment lookup](https://razorpay.com/docs/api/payments/fetch-with-id/) and [refunds](https://razorpay.com/docs/api/refunds/create-normal/).

Verify automatic capture in the merchant account. Until capture is confirmed, checkout can recheck a pending payment using the proof held in memory. Closing the page discards that proof. The signed webhook allows the server to finish fulfillment independently. Monitor refunds in `processing` or `pending`. Match the local refund ID, payment ID, amount and currency against provider records before resolving a timeout or resubmitting. Preserve the reservation while the outcome is uncertain.

Use a managed identity for database and Key Vault access where supported. Run `dotnet API.dll --seed` separately only when seed data has been reviewed. The native host must be able to reach the selected database, and the migration workflow requires database network access from its runner.

Because credentials previously existed in `API/appsettings.json`, rotate all previously distributed signing, database, payment, webhook, connector and SMTP credentials before the next deployment. Removing them from the current file does not remove them from Git history.
