using API.Data;
using API.Models;
using API.Security;
using API.Services;
using API.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.DataProtection.KeyManagement;

namespace API.Infrastructure.Composition;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<JwtOptions>(configuration.GetSection(JwtOptions.SectionName));
        services.Configure<RazorpayOptions>(configuration.GetSection(RazorpayOptions.SectionName));
        services.Configure<GoogleAuthOptions>(configuration.GetSection(GoogleAuthOptions.SectionName));
        services.Configure<EmailSettingsOptions>(configuration.GetSection(EmailSettingsOptions.SectionName));
        services.Configure<WorkspaceMeetingGatewayOptions>(configuration.GetSection(WorkspaceMeetingGatewayOptions.SectionName));
        services.Configure<WorkspaceTranslationGatewayOptions>(configuration.GetSection(WorkspaceTranslationGatewayOptions.SectionName));
        services.Configure<WorkspaceImageGenerationGatewayOptions>(configuration.GetSection(WorkspaceImageGenerationGatewayOptions.SectionName));
        services.Configure<WorkspacePushGatewayOptions>(configuration.GetSection(WorkspacePushGatewayOptions.SectionName));
        services.Configure<ChatBrainGatewayOptions>(configuration.GetSection(ChatBrainGatewayOptions.SectionName));

        services.AddDbContext<AppDbContext>(options =>
            DatabaseProviderConfiguration.Configure(options, configuration));
        services.AddScoped<DatabaseObjectStore>();
        services.AddDataProtection().SetApplicationName("PristaTech");
        services.AddOptions<KeyManagementOptions>().Configure<IServiceScopeFactory>((options, scopes) =>
            options.XmlRepository = new DatabaseDataProtectionRepository(scopes));

        var jwt = configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>();
        if (jwt is null || string.IsNullOrWhiteSpace(jwt.Issuer) || string.IsNullOrWhiteSpace(jwt.Audience) ||
            string.IsNullOrWhiteSpace(jwt.Secret) || Encoding.UTF8.GetByteCount(jwt.Secret) < 32 ||
            jwt.AccessTokenMinutes is < 1 or > 60 || jwt.RefreshTokenDays is < 1 or > 90)
            throw new InvalidOperationException("Configure Jwt issuer, audience, a random signing secret of at least 32 bytes and valid token lifetimes.");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Secret));

        services
            .AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
            })
            .AddJwtBearer(options =>
            {
                options.IncludeErrorDetails = false;
                options.MapInboundClaims = true;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateIssuerSigningKey = true,
                    ValidateLifetime = true,
                    ValidIssuer = jwt.Issuer,
                    ValidAudience = jwt.Audience,
                    IssuerSigningKey = key,
                    ClockSkew = TimeSpan.Zero
                };
                options.Events = new JwtBearerEvents
                {
                    OnMessageReceived = context =>
                    {
                        if (context.Request.Headers.ContainsKey("Authorization")) return Task.CompletedTask;
                        var accessToken = context.Request.Query["access_token"];
                        if (!string.IsNullOrWhiteSpace(accessToken) && context.HttpContext.Request.Path.StartsWithSegments("/api/hubs/workspace-chat"))
                        {
                            context.Token = accessToken;
                        }
                        else if (string.IsNullOrWhiteSpace(context.Token) && context.Request.Cookies.TryGetValue("prista_access", out var cookieToken))
                        {
                            context.Token = cookieToken;
                        }
                        return Task.CompletedTask;
                    },
                    OnTokenValidated = async context =>
                    {
                        if (context.Principal?.FindFirstValue("purpose") is not null)
                        {
                            context.Fail("Launch credentials cannot authenticate application API requests.");
                            return;
                        }
                        var rawUserId = context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier)
                            ?? context.Principal?.FindFirstValue("sub");
                        if (!long.TryParse(rawUserId, out var userId) || userId <= 0)
                        {
                            context.HttpContext.Items["AuthFailureMessage"] = "Invalid user session.";
                            context.Fail("Invalid user token.");
                            return;
                        }

                        var dbContext = context.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
                        if (!long.TryParse(context.Principal?.FindFirstValue("sessionId"), out var sessionId) || sessionId <= 0 ||
                            !int.TryParse(context.Principal?.FindFirstValue("tenantId"), out var tenantId) || tenantId <= 0)
                        {
                            context.Fail("Session and tenant are required.");
                            return;
                        }
                        var user = await dbContext.LoginActivities.AsNoTracking()
                            .Where(x => x.LoginActivityId == sessionId && x.UserId == userId && !x.IsRevoked && x.User.TenantId == tenantId)
                            .Select(x => new { x.User.UserName, x.User.IsActive, x.User.IsBlocked, x.User.DeletedAtUtc, x.User.IsAdmin, x.LoginMethod, x.User.TwoFactorEnabled, x.User.TwoFactorMethod })
                            .SingleOrDefaultAsync(context.HttpContext.RequestAborted);
                        if (user is null || context.Principal!.IsInRole("Admin") != user.IsAdmin ||
                            (user.IsAdmin && (user.LoginMethod != "TwoFactor" || !SecondFactor.HasAuthenticator(user.TwoFactorEnabled, user.TwoFactorMethod)) && SecondFactor.RequireAdminProof(
                                context.HttpContext.RequestServices.GetRequiredService<IHostEnvironment>(), configuration)) ||
                            !string.Equals(context.Principal.Identity?.Name, user.UserName, StringComparison.OrdinalIgnoreCase))
                        {
                            context.Fail("Session or account permissions changed.");
                            return;
                        }

                        if (user is null || user.DeletedAtUtc != null || user.IsActive != true || user.IsBlocked)
                        {
                            context.HttpContext.Items["AuthFailureMessage"] = user?.IsBlocked == true
                                ? "Your account has been blocked. Please contact the PristaTech admin."
                                : "Your account is inactive. Contact admin.";
                            context.Fail("User account is not active.");
                            return;
                        }

                        var normalizedEmail = (user.UserName ?? string.Empty).Trim().ToLowerInvariant();
                        if (string.IsNullOrWhiteSpace(normalizedEmail))
                        {
                            context.HttpContext.Items["AuthFailureMessage"] = "Invalid user session.";
                            context.Fail("Invalid user token.");
                            return;
                        }

                        var blockedIdentityExists = await dbContext.TenantUsers
                            .AsNoTracking()
                            .AnyAsync(u => u.UserName == normalizedEmail && u.DeletedAtUtc == null && u.IsBlocked);
                        if (blockedIdentityExists)
                        {
                            context.HttpContext.Items["AuthFailureMessage"] = "Your account has been blocked. Please contact the PristaTech admin.";
                            context.Fail("User account is blocked.");
                        }
                    },
                    OnChallenge = async context =>
                    {
                        var message = context.HttpContext.Items["AuthFailureMessage"] as string;
                        if (string.IsNullOrWhiteSpace(message) || context.Response.HasStarted)
                        {
                            return;
                        }

                        context.HandleResponse();
                        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                        context.Response.ContentType = "text/plain; charset=utf-8";
                        await context.Response.WriteAsync(message);
                    }
                };
            });

        services.AddAuthorization(options =>
        {
            options.FallbackPolicy = new Microsoft.AspNetCore.Authorization.AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build();
            options.AddPolicy("AdminOnly", policy => policy.RequireRole("Admin"));
        });

        services.AddHttpClient();
        services.AddHttpClient("SecureGateway").ConfigurePrimaryHttpMessageHandler(() =>
            new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false });
        services.AddScoped<SecondFactor>();
        services.AddScoped<ITokenService, TokenService>();
        services.AddScoped<IEmailSender, SmtpEmailSender>();
        services.AddScoped<IOrderEmailService, OrderEmailService>();
        services.AddScoped<IUserEmailService, UserEmailService>();
        services.AddScoped<IWorkspaceMeetingGateway, WorkspaceMeetingGateway>();
        services.AddScoped<IWorkspaceTranslationGateway, WorkspaceTranslationGateway>();
        services.AddScoped<IWorkspaceImageGenerationGateway, WorkspaceImageGenerationGateway>();
        services.AddScoped<IWorkspacePushGateway, WorkspacePushGateway>();
        services.AddScoped<DeepSeekChatBrainGateway>();
        // Legacy stored-chat endpoints remain available; never substitute canned replies.
        services.AddScoped<IChatBrainGateway>(sp => sp.GetRequiredService<DeepSeekChatBrainGateway>());
        services.AddScoped<ITenantDatabaseProvisioner, TenantDatabaseProvisioner>();
        services.AddSingleton<IBackgroundTaskQueue, BackgroundTaskQueue>();
        services.AddHostedService<QueuedHostedService>();
        services.AddScoped<EmailRecoveryService>();
        services.AddHostedService<EmailRecoveryWorker>();
        services.AddHostedService<AccountDeletionCleanupService>();

        return services;
    }
}
