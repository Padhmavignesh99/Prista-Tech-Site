# Deployment configuration

For the application MCP endpoint and automatic Chat Brain connection, see [MCP.md](MCP.md). Configure `ApplicationMcp__InternalApiBaseUrl` to the API's trusted HTTPS origin in deployment and apply the execution-history migration before serving MCP traffic.

Production secrets must come from Azure Key Vault references or environment variables, never source control. At minimum configure:

- `ConnectionStrings__DefaultConnection`
- `Jwt__Secret`
- `Razorpay__KeyId`, `Razorpay__KeySecret`, and `Razorpay__WebhookSecret`
- `EmailSettings__Username` and `EmailSettings__Password`
- `OTEL_EXPORTER_OTLP_ENDPOINT`
- `NG_ALLOWED_HOSTS` on the SSR container (comma-separated public Front Door hosts)

Use a managed identity for Azure SQL, Blob Storage, Service Bus, App Configuration, and Key Vault access. Run `dotnet API.dll --migrate` only through the protected `production-migrations` GitHub environment before shifting traffic to a new revision. Run `dotnet API.dll --seed` separately only when seed data has been reviewed.

Because credentials previously existed in `API/appsettings.json`, rotate the SQL password, Razorpay key secret, and SMTP app password before the next deployment. Removing them from the current file does not remove them from Git history.
