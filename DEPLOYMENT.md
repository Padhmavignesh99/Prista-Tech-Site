# Native deployment and database storage

The API, storefront SSR server, and PristaTech Harness run as native .NET/Node processes. Install the .NET 9 SDK/runtime, Node.js 24.9 or newer, and PostgreSQL or SQL Server. The repository's CI publishes native artifacts rather than images.

Publish the API with `dotnet publish API/API.csproj -c Release -o release/api`. Keep `tools/deepseek-harness` beside `api` under the release directory, with its pinned `package.json` and `package-lock.json`, and run `npm ci --legacy-peer-deps=false` in that runtime directory. From `Angular/iot-ecommerce`, run `npm ci` and `npm run build`; start its SSR server with `node dist/iot-ecommerce/server/server.mjs`. Use a native service manager and HTTPS reverse proxy for the API and SSR processes.

Run `dotnet API.dll --migrate` from the published API directory before starting a new revision. The protected `production-migrations` workflow performs this command for a reviewed commit using the configured database secrets. Stop the previous API before running `dotnet API.dll --import-local-objects` on its existing data directory. This idempotently imports legacy attachments, Harness homes/workspaces, and the host's existing encryption key ring. Original files are retained for verification; import markers prevent deleted database objects from being resurrected by those copies. The API also imports on startup.

`StoredObjects` holds binary attachments and managed Harness files/directories with tenant/owner/area isolation and content hashes. Existing catalog/media, messages, account data and MCP execution records remain in their database tables. `DataProtectionKeys` holds the application's encryption key ring. Back up the database, including both new tables. No separate object-storage service is required.

Browser application state (including wishlists, carts, saved profile text, drafts, and display preferences) is saved through `/api/client-state`. Existing local values are adopted when the browser next opens the updated application. Authenticated values are scoped to the user's tenant/account; guest values use an opaque, protected HttpOnly cookie. Private chat drafts/outbox text is encrypted on the device before database storage. Device authentication, browser permission decisions, and non-exportable encryption keys remain device security material. Offline pending changes are retained locally and retried; they cannot reach the database while the network is unavailable.

Immediately after importing, `dotnet API.dll --verify-object-storage` compares existing local object hashes with the database copies without starting the server. After normal use, retained legacy files may legitimately differ from newer database objects; this command is an import-verification tool.

Harness requires a local filesystem while its tools execute. `DeepSeekHarness:DataDirectory` is its working cache: state is restored from the database at launch, checkpointed during gateway activity and every two seconds, and flushed when the runtime stops. A sudden host/power failure can lose changes made after the last checkpoint. Files users explicitly select outside the managed home/workspace remain external files. Executable `node_modules` dependencies and transient Harness home lock/temp files are rebuilt rather than stored as user objects.

For the application MCP endpoint and automatic Chat Brain connection, see [MCP.md](MCP.md). Configure `ApplicationMcp__InternalApiBaseUrl` to the API's trusted HTTPS origin in deployment and apply the execution-history migration before serving MCP traffic.

Production secrets must come from Azure Key Vault references or environment variables, never source control. At minimum configure:

- `DatabaseSettings__DBProvider` (`PostgreSql` or `SqlServer`)
- `ConnectionStrings__PostgreSql` or `ConnectionStrings__SqlServer`
- `Jwt__Secret`
- `Razorpay__KeyId`, `Razorpay__KeySecret`, and `Razorpay__WebhookSecret`
- `EmailSettings__Username` and `EmailSettings__Password`
- `OTEL_EXPORTER_OTLP_ENDPOINT`
- `NG_ALLOWED_HOSTS` on the SSR process (comma-separated public hosts)

Use a managed identity for database and Key Vault access where supported. Run `dotnet API.dll --seed` separately only when seed data has been reviewed. The native host must be able to reach the selected database, and the migration workflow requires database network access from its runner.

Because credentials previously existed in `API/appsettings.json`, rotate the SQL password, Razorpay key secret, and SMTP app password before the next deployment. Removing them from the current file does not remove them from Git history.
