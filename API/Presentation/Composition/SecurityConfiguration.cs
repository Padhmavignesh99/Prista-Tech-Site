using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using API.Infrastructure.Persistence;
using API.Presentation.Mcp;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Data.SqlClient;
using Npgsql;

namespace API.Presentation.Composition;

public static class SecurityConfiguration
{
    public static void ConfigureSecurity(this WebApplicationBuilder builder, bool migration)
    {
        var config = builder.Configuration;
        if (!migration) _ = new API.Services.WorkspaceTurn(config, TimeProvider.System).Issue();
        builder.WebHost.ConfigureKestrel(options => options.AddServerHeader = false);
        if (builder.Environment.IsDevelopment())
        {
            if (string.IsNullOrWhiteSpace(config["Jwt:Secret"]))
                config["Jwt:Secret"] = Convert.ToBase64String(RandomNumberGenerator.GetBytes(48));
            return;
        }

        // Reject fingerprints of the two signing keys previously committed to this repository.
        var keyId = Convert.ToHexStringLower(SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(config["Jwt:Secret"] ?? "")));
        if (keyId is "bfc5e296c09dc0bcce7b06be27050e7a023ae2cea8b577b4de62c935c6cde48b" or
            "afc92b10ad904462028c89016e347d5a3acdd67728ced98cb4e1e9d3ba35440f")
            throw new InvalidOperationException("Replace the previously distributed JWT signing key.");
        ValidateDatabase(config);
        if (migration) return;
        if (config.GetValue("ApplicationMcp:Enabled", true)) RequireHttps(config, "ApplicationMcp:InternalApiBaseUrl");
        var frontend = PurchasedAppOptions.Origin(config["PurchasedApps:FrontendOrigin"] ?? "");
        if (frontend.Scheme != Uri.UriSchemeHttps || frontend.IsLoopback)
            throw new InvalidOperationException("Set PurchasedApps:FrontendOrigin to the public HTTPS storefront origin.");
        if (string.IsNullOrWhiteSpace(config["AllowedHosts"]) || config["AllowedHosts"]!.Contains('*'))
            throw new InvalidOperationException("Set AllowedHosts to the API host names.");
        if (!string.IsNullOrEmpty(config["EmailSettings:Password"]) && !config.GetValue<bool>("EmailSettings:EnableSsl"))
            throw new InvalidOperationException("SMTP credentials require TLS.");
        foreach (var key in new[] { "WorkspaceMeetingGateway", "WorkspaceTranslationGateway", "WorkspaceImageGenerationGateway",
            "WorkspacePushGateway", "ChatBrainGateway" })
            if (!string.IsNullOrEmpty(config[$"{key}:ApiKey"])) RequireHttps(config, $"{key}:BaseUrl");
        foreach (var key in new[] { "OTEL_EXPORTER_OTLP_ENDPOINT", "OTEL_EXPORTER_OTLP_TRACES_ENDPOINT", "OTEL_EXPORTER_OTLP_METRICS_ENDPOINT" })
            if (!string.IsNullOrWhiteSpace(config[key])) RequireHttps(config, key);
        if (!string.IsNullOrWhiteSpace(config["GoogleSheets:ClientSecret"])) RequireHttps(config, "GoogleSheets:RedirectUri");
        var secrets = new HashSet<string>(StringComparer.Ordinal) { config["Jwt:Secret"] ?? "" };
        var payment = config.GetSection("Razorpay").Get<API.Security.RazorpayOptions>();
        if (payment is not null && new[] { payment.KeyId, payment.KeySecret, payment.WebhookSecret }.Any(x => !string.IsNullOrWhiteSpace(x)) &&
            (!API.Services.RazorpayGateway.Configured(payment) || string.IsNullOrWhiteSpace(payment.WebhookSecret) ||
             payment.WebhookSecret.Length < 32 || payment.WebhookSecret == payment.KeyId || payment.KeySecret == payment.KeyId ||
             !secrets.Add(payment.KeySecret) || !secrets.Add(payment.WebhookSecret)))
            throw new InvalidOperationException("Configure Razorpay API credentials and an independent webhook signing secret of at least 32 characters together.");
        foreach (var connector in config.GetSection("PurchasedApps:Connectors").Get<PurchasedAppConnectorOptions[]>() ?? [])
        {
            if (!connector.Enabled) continue;
            if (PurchasedAppOptions.Origin(connector.ApiOrigin).Scheme != "https" ||
                PurchasedAppOptions.Origin(connector.FrontendOrigin).Scheme != "https" ||
                !connector.SecretReference.StartsWith("PurchasedAppSecrets:", StringComparison.OrdinalIgnoreCase) ||
                string.IsNullOrWhiteSpace(config[connector.SecretReference]) || config[connector.SecretReference]!.Length < 32 ||
                !secrets.Add(config[connector.SecretReference]!))
                throw new InvalidOperationException("Enabled connectors require HTTPS and a dedicated PurchasedAppSecrets reference.");
        }

        var certificatePath = config["DataProtection:CertificatePath"];
        if (string.IsNullOrWhiteSpace(certificatePath))
            throw new InvalidOperationException("Mount a private key certificate and set DataProtection:CertificatePath.");
        var certificate = X509CertificateLoader.LoadPkcs12FromFile(certificatePath, config["DataProtection:CertificatePassword"]);
        if (!certificate.HasPrivateKey || certificate.NotAfter <= DateTime.Now || certificate.NotBefore > DateTime.Now)
            throw new InvalidOperationException("Data Protection requires a current private key certificate.");
        builder.Services.AddDataProtection().ProtectKeysWithCertificate(certificate);
    }

    private static void RequireHttps(IConfiguration config, string key)
    {
        if (!Uri.TryCreate(config[key], UriKind.Absolute, out var url) || url.Scheme != Uri.UriSchemeHttps ||
            url.UserInfo.Length != 0 || url.Query.Length != 0 || url.Fragment.Length != 0)
            throw new InvalidOperationException($"Configure {key} as an HTTPS URL without embedded credentials, query or fragment.");
    }

    public static void ValidateDatabase(IConfiguration config)
    {
        if (DatabaseProviderConfiguration.GetProvider(config).Equals(DatabaseProviderConfiguration.SqlServer, StringComparison.OrdinalIgnoreCase))
        {
            var cs = config.GetConnectionString("SqlServer");
            if (string.IsNullOrWhiteSpace(cs)) cs = config.GetConnectionString("DefaultConnection");
            var sql = new SqlConnectionStringBuilder(cs);
            if (!string.IsNullOrWhiteSpace(sql.DataSource) && !sql.TrustServerCertificate &&
                sql.Encrypt != SqlConnectionEncryptOption.Optional && !sql.PersistSecurityInfo) return;
        }
        else
        {
            var pg = new NpgsqlConnectionStringBuilder(config.GetConnectionString("PostgreSql"));
            if (!string.IsNullOrWhiteSpace(pg.Host) && pg.SslMode == SslMode.VerifyFull &&
                !pg.IncludeErrorDetail && !pg.PersistSecurityInfo && !pg.LogParameters) return;
        }
        throw new InvalidOperationException("Configure certificate-verified database TLS and disable sensitive diagnostics.");
    }
}
