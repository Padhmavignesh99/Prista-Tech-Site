using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.OpenApi.Models;
using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using API.Hubs;
using API.Services;
using API.Presentation.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.Antiforgery;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;
using API.Presentation.Mcp;
using ModelContextProtocol.Server;
using ModelContextProtocol.AspNetCore;

namespace API.Presentation.Composition;

public static class DependencyInjection
{
    public static IServiceCollection AddPresentation(this IServiceCollection services, IConfiguration configuration, IHostEnvironment environment)
    {
        var allowedOrigins = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];

        var origins = allowedOrigins.Append(configuration["PurchasedApps:FrontendOrigin"])
            .Where(o => !string.IsNullOrWhiteSpace(o)).Select(o => o!.TrimEnd('/'))
            .Where(o => environment.IsDevelopment() || o.StartsWith("https://", StringComparison.OrdinalIgnoreCase) || o == "capacitor://localhost")
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        services.AddSingleton(new RequestSecurity(origins));
        services.AddCors(options => options.AddPolicy("AngularClient", policy =>
            policy.WithOrigins(origins.ToArray()).AllowAnyHeader().AllowAnyMethod().AllowCredentials()));

        var ipLimit = Math.Clamp(configuration.GetValue("Security:RequestsPerMinute", 300), 1, 100000);
        var authLimit = Math.Clamp(configuration.GetValue("Security:AuthRequestsPerMinute", 10), 1, 1000);
        var mcpLimit = Math.Clamp(configuration.GetValue("Security:McpRequestsPerMinute", 120), 1, 10000);
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
            {
                var userId = httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier);
                var ip = httpContext.Connection.RemoteIpAddress?.ToString();
                var partitionKey = userId ?? ip ?? "anonymous";

                return RateLimitPartition.GetTokenBucketLimiter(
                    partitionKey: partitionKey,
                    factory: _ => new TokenBucketRateLimiterOptions
                    {
                        TokenLimit = ipLimit,
                        TokensPerPeriod = ipLimit,
                        ReplenishmentPeriod = TimeSpan.FromMinutes(1),
                        AutoReplenishment = true,
                        QueueLimit = 0
                    });
            });
            options.AddPolicy("mcp", context => RateLimitPartition.GetFixedWindowLimiter(
                context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = mcpLimit, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
            options.AddPolicy("checkout", httpContext => RateLimitPartition.GetFixedWindowLimiter(
                httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? httpContext.Connection.RemoteIpAddress?.ToString() ?? "anonymous",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 30, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
            options.AddPolicy("payment-webhook", httpContext => RateLimitPartition.GetFixedWindowLimiter(
                httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 120, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
            options.AddPolicy("authentication", httpContext => RateLimitPartition.GetFixedWindowLimiter(
                httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = authLimit,
                    Window = TimeSpan.FromMinutes(1),
                    QueueLimit = 0,
                    AutoReplenishment = true
                }));
        });

        services.AddProblemDetails(options => options.CustomizeProblemDetails = context =>
        {
            context.ProblemDetails.Extensions["traceId"] = context.HttpContext.TraceIdentifier;
            context.ProblemDetails.Extensions["correlationId"] = context.HttpContext.Response.Headers["X-Correlation-ID"].ToString();
        });
        services.AddAntiforgery(options =>
        {
            // ASP.NET's cookie token and the request token sent by Angular are
            // different values. Keep the framework cookie private and expose
            // only the request token through the conventional XSRF cookie.
            options.Cookie.Name = "prista_antiforgery";
            options.Cookie.HttpOnly = true;
            options.Cookie.SameSite = SameSiteMode.Strict;
            options.Cookie.SecurePolicy = environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
            // Keep the private antiforgery cookie off Angular/Vite document,
            // asset, and HMR requests. All protected API routes live below /api.
            options.Cookie.Path = "/api";
            options.HeaderName = "X-XSRF-TOKEN";
        });
        services.AddExceptionHandler<CommerceExceptionHandler>();
        services.AddHealthChecks();
        // MVC's ResponseCacheAttribute requires this service whenever an
        // endpoint varies its cache by query string. Keep it registered even
        // though Latest News no longer uses that attribute, so another cached
        // endpoint cannot fail the request pipeline in the same way.
        services.AddResponseCaching();
        services.AddOutputCache(options => options.AddPolicy("public-catalog", policy => policy.Expire(TimeSpan.FromSeconds(30)).SetVaryByQuery("*")));
        var telemetry = services.AddOpenTelemetry()
            .ConfigureResource(resource => resource.AddService("prista-tech-api"));
        var export = !string.IsNullOrWhiteSpace(configuration["OTEL_EXPORTER_OTLP_ENDPOINT"]);
        telemetry.WithMetrics(metrics =>
        {
            metrics.AddMeter(SecurityEvents.MeterName).AddAspNetCoreInstrumentation().AddHttpClientInstrumentation().AddRuntimeInstrumentation();
            if (export) metrics.AddOtlpExporter();
        });
        if (export)
            telemetry.WithTracing(tracing => tracing.AddAspNetCoreInstrumentation().AddHttpClientInstrumentation()
                .AddProcessor(new SafeHttpTraceProcessor()).AddOtlpExporter());

        services.AddControllers().AddJsonOptions(options =>
        {
            options.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles;
            options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
            options.JsonSerializerOptions.DictionaryKeyPolicy = JsonNamingPolicy.CamelCase;
        });
        services.AddHttpContextAccessor();
        services.AddSingleton<Microsoft.Extensions.Options.IValidateOptions<PristaMcpOptions>, PristaMcpOptionsValidator>();
        services.AddOptions<PristaMcpOptions>().Bind(configuration.GetSection(PristaMcpOptions.SectionName)).ValidateOnStart();
        services.AddSingleton<McpRuntimeCredentials>();
        services.AddSingleton<ApplicationActionRegistry>();
        services.AddScoped<ApplicationActionExecutor>();
        services.AddScoped<McpAttachments>();
        services.Configure<PurchasedAppOptions>(configuration.GetSection(PurchasedAppOptions.SectionName));
        services.AddDataProtection();
        services.Configure<GoogleSheetsOptions>(configuration.GetSection(GoogleSheetsOptions.SectionName));
        services.AddScoped<GoogleSheetsAppService>();
        services.AddHttpClient("GoogleSheets", client => client.Timeout = TimeSpan.FromSeconds(30))
            .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false });
        services.AddScoped<SoftwareEntitlementService>();
        services.AddScoped<SoftwareSsoService>();
        services.AddScoped<PurchasedAppService>();
        services.AddSingleton<ExecutionReceiptProtection>();
        services.AddSingleton<McpTaskActivityStore>();
        services.AddScoped<MaintenanceAppService>();
        services.AddScoped<MaintenanceClientActions>();
        services.AddScoped<PurchasedAppAdapterRegistry>();
        services.AddScoped<IPurchasedAppActions, MaintenanceAppActions>();
        services.AddScoped<IPurchasedAppActions, BrowserSsoAppActions>();
        services.AddScoped<IPurchasedAppActions, GoogleSheetsAppActions>();
        services.AddScoped<IPurchasedAppActions, SharedTaskAppActions>();
        services.AddScoped<IPurchasedAppConnector, MaintenanceAppConnector>();
        services.AddScoped<McpConnectionProbe>();
        services.AddHttpClient("PurchasedApps", client => client.Timeout = TimeSpan.FromSeconds(35))
            .RedactLoggedHeaders(_ => true)
            .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false, UseProxy = false });
        services.AddHttpClient("ApplicationMcp").ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler
        { AllowAutoRedirect = false, UseCookies = false, UseProxy = false });
        if (configuration.GetValue("ApplicationMcp:Enabled", true))
            services.AddMcpServer(options => options.ServerInstructions = ApplicationMcpTools.Instructions)
                .WithHttpTransport(options => options.SessionMode = HttpServerSessionMode.Stateless)
                .WithTools<ApplicationMcpTools>().WithTools<PurchasedAppTools>();
        services.AddSignalR(options => options.AddFilter<ActiveSessionFilter>());
        // Local command execution must be explicitly enabled on a production worker.
        services.Configure<HarnessOptions>(options => options.Enabled = environment.IsDevelopment());
        services.Configure<HarnessOptions>(configuration.GetSection(HarnessOptions.SectionName));
        services.AddSingleton(TimeProvider.System);
        services.AddSingleton<WorkspaceTurn>();
        services.AddSingleton<HarnessAccessStore>();
        services.AddSingleton<HarnessStateStore>();
        services.AddScoped<LegacyObjectImporter>();
        services.AddSingleton<LocalHarnessRuntimeProvider>();
        services.AddSingleton<IHarnessRuntimeProvider>(sp => sp.GetRequiredService<LocalHarnessRuntimeProvider>());
        services.AddHostedService(sp => sp.GetRequiredService<LocalHarnessRuntimeProvider>());
        services.AddSingleton<HarnessGateway>();
        services.AddHostedService(sp => sp.GetRequiredService<HarnessGateway>());
        services.AddScoped<ICommerceQuoteService, CommerceQuoteService>();
        services.AddHostedService<WorkspaceChatDeliveryService>();
        services.AddHostedService<WorkspaceScheduledCallExpiryService>();
        services.AddHostedService<WorkspaceChatRetentionService>();
        services.AddHostedService<CommerceMaintenanceService>();

        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new OpenApiInfo { Title = "Prista Tech IoT Ecommerce API", Version = "v1" });
            options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                Name = "Authorization",
                In = ParameterLocation.Header,
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT"
            });

            options.AddSecurityRequirement(new OpenApiSecurityRequirement
            {
                [new OpenApiSecurityScheme
                {
                    Reference = new OpenApiReference
                    {
                        Type = ReferenceType.SecurityScheme,
                        Id = "Bearer"
                    }
                }] = Array.Empty<string>()
            });
        });

        return services;
    }

    public static WebApplication UsePresentation(this WebApplication app)
    {
        app.UseMiddleware<SecurityEvents>();
        app.UseExceptionHandler();
        app.Use(async (context, next) =>
        {
            var incoming = context.Request.Headers["X-Correlation-ID"].ToString();
            var correlationId = Guid.TryParse(incoming, out var parsed) ? parsed.ToString("D") : Guid.NewGuid().ToString("D");
            context.TraceIdentifier = correlationId;
            context.Response.Headers["X-Correlation-ID"] = correlationId;
            await next();
        });

        if (app.Environment.IsDevelopment())
        {
            app.UseSwagger();
            app.UseSwaggerUI();
        }
        else
        {
            app.UseHsts();
        }

        if (!app.Environment.IsDevelopment())
        {
            app.UseHttpsRedirection();
        }

        app.Use(async (context, next) =>
        {
            context.Response.Headers.TryAdd("X-Content-Type-Options", "nosniff");
            context.Response.Headers.TryAdd("X-Frame-Options", "DENY");
            context.Response.Headers.TryAdd("Referrer-Policy", "strict-origin-when-cross-origin");
            context.Response.Headers.TryAdd("X-XSS-Protection", "0");
            context.Response.Headers.TryAdd("Content-Security-Policy", "default-src 'self'");
            await next();
        });

        app.Use(app.Services.GetRequiredService<RequestSecurity>().Validate);
        app.UseCors("AngularClient");
        app.UseRateLimiter();
        app.Use(McpIdentityMiddleware.ResolveCredential);
        app.UseAuthentication();
        app.Use(McpIdentityMiddleware.ValidateSession);
        app.Use(async (context, next) =>
        {
            var isUnsafe = !HttpMethods.IsGet(context.Request.Method) && !HttpMethods.IsHead(context.Request.Method)
                && !HttpMethods.IsOptions(context.Request.Method) && !HttpMethods.IsTrace(context.Request.Method);
            var usesBrowserCookie = context.Request.Cookies.ContainsKey("prista_access");
            var isClientState = context.Request.Path.StartsWithSegments("/api/client-state");
            var usesStateCookie = context.Request.Cookies.ContainsKey("prista_state");
            var isAuthenticated = context.User.Identity?.IsAuthenticated == true;
            var isWebhook = context.Request.Path.StartsWithSegments("/api/payments/razorpay/webhook");
            // SignalR performs its own authenticated negotiate POST outside
            // Angular's HttpClient pipeline. Its origin is already restricted
            // by CORS and the authentication cookie is SameSite=Strict.
            var isSignalRTransport = context.Request.Path.StartsWithSegments("/api/hubs");
            var allowsAnonymous = context.GetEndpoint()?.Metadata.GetMetadata<IAllowAnonymous>() is not null;
            var antiforgery = context.RequestServices.GetRequiredService<IAntiforgery>();

            // Refresh the Angular-readable request token during normal safe
            // requests. This also repairs sessions holding the legacy swapped
            // XSRF cookie after the application is upgraded.
            if (!isUnsafe && ((usesBrowserCookie && isAuthenticated) || isClientState))
            {
                var tokens = antiforgery.GetAndStoreTokens(context);
                if (!string.IsNullOrWhiteSpace(tokens.RequestToken))
                {
                    context.Response.Cookies.Append("XSRF-TOKEN", tokens.RequestToken, new CookieOptions
                    {
                        HttpOnly = false,
                        Secure = !app.Environment.IsDevelopment(),
                        SameSite = SameSiteMode.Strict,
                        Path = "/"
                    });
                }
            }

            if (isUnsafe && !isWebhook && !isSignalRTransport &&
                ((usesBrowserCookie && isAuthenticated && (!allowsAnonymous || isClientState))
                    || (isClientState && usesStateCookie && !isAuthenticated)))
            {
                await antiforgery.ValidateRequestAsync(context);
            }
            await next();
        });
        app.UseAuthorization();
        app.UseResponseCaching();
        app.UseOutputCache();

        app.MapControllers();
        if (app.Configuration.GetValue("ApplicationMcp:Enabled", true))
            app.MapMcp("/mcp").RequireAuthorization().RequireRateLimiting("mcp");
        app.MapHub<WorkspaceChatHub>("/api/hubs/workspace-chat", options => options.CloseOnAuthenticationExpiration = true);
        app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false }).AllowAnonymous();
        app.MapHealthChecks("/health/ready").AllowAnonymous();

        return app;
    }
}

public sealed class CommerceExceptionHandler(ILogger<CommerceExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        if (exception is Microsoft.EntityFrameworkCore.DbUpdateConcurrencyException ||
            exception is Microsoft.EntityFrameworkCore.DbUpdateException duplicate &&
            duplicate.InnerException is (Npgsql.PostgresException { SqlState: "23505" } or
                Microsoft.Data.SqlClient.SqlException { Number: 2601 or 2627 }) &&
            duplicate.Entries.Any(entry => entry.Entity is API.Models.UserTwoFactorCode { Method: "totp_used" }))
        {
            context.Response.StatusCode = StatusCodes.Status409Conflict;
            await Results.Problem(statusCode: 409, title: "The request has already been used or changed.").ExecuteAsync(context);
            return true;
        }
        if (exception is BadHttpRequestException invalidRequest)
        {
            logger.LogWarning("Invalid HTTP request. Status: {StatusCode}; TraceId: {TraceId}", invalidRequest.StatusCode, context.TraceIdentifier);
            if (context.Response.HasStarted) return false;
            context.Response.StatusCode = invalidRequest.StatusCode;
            if (context.RequestAborted.IsCancellationRequested) return true;
            try
            {
                await Results.Problem(statusCode: invalidRequest.StatusCode, title: "The HTTP request is invalid or incomplete.",
                    type: "https://pristatech.example/problems/invalid-http-request",
                    extensions: new Dictionary<string, object?> { ["traceId"] = context.TraceIdentifier }).ExecuteAsync(context);
            }
            catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested) { }
            return true;
        }
        if (exception is AntiforgeryValidationException)
        {
            context.Response.StatusCode = StatusCodes.Status400BadRequest;
            await Results.Problem(statusCode: 400, title: "The anti-forgery token is missing or invalid.",
                type: "https://pristatech.example/problems/invalid-antiforgery-token",
                extensions: new Dictionary<string, object?> { ["traceId"] = context.TraceIdentifier })
                .ExecuteAsync(context);
            return true;
        }
        logger.LogError("Unhandled {ErrorType}. TraceId {TraceId}", exception.GetType().Name, context.TraceIdentifier);
        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        await Results.Problem(statusCode: 500, title: "An unexpected error occurred.", type: "https://pristatech.example/problems/internal-error",
            extensions: new Dictionary<string, object?> { ["traceId"] = context.TraceIdentifier }).ExecuteAsync(context);
        return true;
    }
}
