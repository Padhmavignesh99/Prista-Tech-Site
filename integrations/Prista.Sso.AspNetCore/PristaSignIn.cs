using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;

namespace Prista.Sso;

public sealed class PristaSignIn(IOptions<PristaSsoOptions> options, IDataProtectionProvider protection,
    IPristaLoginTransactionStore store, TimeProvider clock, IHostEnvironment environment)
{
    private sealed record Payload(string Verifier, string ReturnUrl);
    private PristaSsoOptions Settings => options.Value;
    private string CookieName => "prista_signin_" + Settings.SoftwareAppId;
    private IDataProtector Protector => protection.CreateProtector("Prista.Sso.Transaction.v1", Settings.Issuer, Settings.SoftwareAppId.ToString());
    private CookieOptions Cookie() => new() { HttpOnly = true, Secure = !environment.IsDevelopment(), SameSite = SameSiteMode.Strict,
        Path = Settings.CookiePath, MaxAge = TimeSpan.FromMinutes(5), IsEssential = true };
    private static string Encode(byte[] value) => Convert.ToBase64String(value).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    private static string Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));

    public async Task<PristaSignInStart> Start(HttpContext context, string? returnUrl, CancellationToken ct)
    {
        Settings.Validate();
        var state = Encode(RandomNumberGenerator.GetBytes(32));
        var browser = Encode(RandomNumberGenerator.GetBytes(32));
        var verifier = Encode(RandomNumberGenerator.GetBytes(32));
        var payload = new Payload(verifier, Settings.SafeReturnUrl(returnUrl) ? returnUrl! : Settings.DefaultReturnUrl);
        await store.Save(new(Settings.SoftwareAppId, Hash(state), Hash(browser), Protector.Protect(JsonSerializer.Serialize(payload)), clock.GetUtcNow().AddMinutes(5).UtcDateTime), ct);
        context.Response.Cookies.Append(CookieName, browser, Cookie());
        var challenge = Encode(SHA256.HashData(Encoding.ASCII.GetBytes(verifier)));
        return new(new Uri(PristaSsoOptions.Origin(Settings.FrontendOrigin), "sso/authorize") +
            $"?appId={Settings.SoftwareAppId}&state={state}&codeChallenge={challenge}");
    }

    public async Task<PristaSignInProof> Complete(HttpContext context, string state, CancellationToken ct)
    {
        Settings.Validate();
        var browser = context.Request.Cookies[CookieName];
        if (state is null || state.Length != 43 || browser is null || browser.Length != 43)
            throw new UnauthorizedAccessException("Sign-in expired or does not match this browser. Start again from the app.");
        var encrypted = await store.Consume(Settings.SoftwareAppId, Hash(state), Hash(browser), clock.GetUtcNow().UtcDateTime, ct);
        if (encrypted is null) throw new UnauthorizedAccessException("Sign-in expired or does not match this browser. Start again from the app.");
        var cookie = Cookie(); cookie.MaxAge = null;
        context.Response.Cookies.Delete(CookieName, cookie);
        Payload? payload;
        try { payload = JsonSerializer.Deserialize<Payload>(Protector.Unprotect(encrypted)); }
        catch (Exception e) when (e is CryptographicException or JsonException or ArgumentException) { payload = null; }
        if (payload is null || !Settings.SafeReturnUrl(payload.ReturnUrl))
            throw new UnauthorizedAccessException("The sign-in transaction is invalid. Start again from the app.");
        return new(payload.Verifier, payload.ReturnUrl);
    }
}
