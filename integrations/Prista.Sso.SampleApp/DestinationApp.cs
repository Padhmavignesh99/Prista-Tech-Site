using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Prista.Tasks;

namespace Prista.Sso.SampleApp;

/// <summary>Runnable integration reference, not an implementation of any named catalog product.</summary>
public static class DestinationApp
{
    public static WebApplication Build(string[] args, Action<WebApplicationBuilder>? configure = null)
    {
        var builder = WebApplication.CreateBuilder(args);
        configure?.Invoke(builder);
        var settings = builder.Configuration.GetSection("PristaSso").Get<PristaSsoOptions>() ?? new();
        builder.Services.AddDbContext<DestinationDatabase>(options => options.UseSqlite(
            builder.Configuration.GetConnectionString("App") ?? "Data Source=prista-sso-sample.db"));
        builder.Services.AddPristaSso(options => builder.Configuration.GetSection("PristaSso").Bind(options));
        builder.Services.AddPristaLoginTransactions<DestinationDatabase>();
        builder.Services.AddDataProtection().SetApplicationName("Prista.Sso.Sample." + settings.SoftwareAppId);
        builder.Services.AddHttpContextAccessor();
        builder.Services.AddScoped<DestinationSessions>();
        builder.Services.AddScoped<IPristaSsoSessionIssuer>(sp => sp.GetRequiredService<DestinationSessions>());
        builder.Services.AddScoped<IPristaSsoSessionResolver>(sp => sp.GetRequiredService<DestinationSessions>());
        builder.Services.AddAuthentication("app").AddCookie("app", cookie =>
        {
            cookie.Cookie.Name = "prista_sample_" + settings.SoftwareAppId;
            cookie.Cookie.HttpOnly = true;
            cookie.Cookie.SecurePolicy = builder.Environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
            cookie.Cookie.SameSite = SameSiteMode.Strict;
            cookie.SlidingExpiration = false;
            cookie.Events.OnRedirectToLogin = context =>
            {
                if (context.Request.Path.StartsWithSegments("/api")) context.Response.StatusCode = 401;
                else context.Response.Redirect("/prista/sign-in?returnUrl=" + Uri.EscapeDataString(context.Request.Path + context.Request.QueryString));
                return Task.CompletedTask;
            };
        });
        builder.Services.AddAuthorization();
        var tasksEnabled = builder.Configuration.GetValue<bool>("PristaTasks:Enabled");
        if (tasksEnabled)
        {
            builder.Services.AddPristaTasks().AddPristaTaskStore<DestinationDatabase>();
            builder.Services.AddScoped<IPristaTaskAuthorization, DestinationTaskAuthorization>();
            builder.Services.AddScoped<IPristaTaskHandler, ReadNotesTask>();
            builder.Services.AddScoped<IPristaTaskHandler, CreateNoteTask>();
        }
        var app = builder.Build();
        using (var scope = app.Services.CreateScope())
            scope.ServiceProvider.GetRequiredService<DestinationDatabase>().Database.EnsureCreated();
        app.UseAuthentication();
        app.UsePristaSsoSessionValidation();
        app.UseAuthorization();
        app.MapPristaSso();
        if (tasksEnabled) app.MapPristaTasks();
        app.MapGet("/api/me", async (HttpContext context, DestinationDatabase db) =>
        {
            var id = Guid.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var user = await db.Users.SingleAsync(x => x.Id == id);
            return new { localUserId = id, user.Subject, user.Email, context = (await db.Memberships.SingleAsync(x => x.Id == Guid.Parse(context.User.FindFirstValue("prista_membership")!))).ContextKey };
        }).RequireAuthorization();
        app.MapGet("/api/group", async (HttpContext context, DestinationSessions sessions, PristaSsoClient client, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var binding = await sessions.Resolve(context.User, ct);
            var directory = binding is null ? null : await client.GroupDirectory(binding, ct);
            return directory is null ? Results.NotFound() : Results.Ok(directory);
        }).RequireAuthorization();
        app.MapGet("/api/notes", async (HttpContext context, DestinationDatabase db) =>
        {
            var membershipId = Guid.Parse(context.User.FindFirstValue("prista_membership")!);
            return await db.Notes.Where(x => x.MembershipId == membershipId).Select(x => x.Text).ToListAsync();
        }).RequireAuthorization();
        app.MapGet("/", () => Results.Content("<h1>Prista SSO sample app</h1><p>Your business data belongs in this app's database.</p><a href='/api/me'>View current identity</a>", "text/html")).RequireAuthorization();
        app.MapGet("/prista/sign-in", () => Html(false)).AllowAnonymous();
        app.MapGet("/prista/connect", () => Html(true)).AllowAnonymous();
        app.MapGet("/prista-sso.js", () =>
        {
            using var stream = typeof(DestinationApp).Assembly.GetManifestResourceStream("PristaSsoBrowser.js")!;
            using var reader = new StreamReader(stream);
            return Results.Text(reader.ReadToEnd(), "text/javascript");
        }).AllowAnonymous();
        return app;
    }

    private static IResult Html(bool callback) => Results.Content("""
        <!doctype html><html lang="en"><meta charset="utf-8"><meta name="referrer" content="no-referrer">
        <title>Prista sign-in</title><main><h1>Sign in with Prista</h1><p id="status">Opening your app…</p>
        <a href="/prista/sign-in">Start sign-in again</a></main><script>
        (async () => {
          const snapshot = { hash: location.hash, pathname: location.pathname, search: location.search };
          history.replaceState(history.state, '', snapshot.pathname + snapshot.search);
          try {
            const { PristaBrowserSso, capturePristaHandoff } = await import('/prista-sso.js');
            const client = new PristaBrowserSso({ apiBase: '/api/integrations/prista' });
        """ + (callback
            ? "const result = await client.complete(capturePristaHandoff(snapshot, history)); location.replace(result.returnUrl);"
            : "location.assign(await client.start(new URLSearchParams(location.search).get('returnUrl')));") + """
          } catch { document.querySelector('#status').textContent = 'Sign-in could not complete. Start again to retry.'; }
        })();
        </script></html>
        """, "text/html");
}
