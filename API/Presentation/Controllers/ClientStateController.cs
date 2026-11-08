using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using API.Data;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

public sealed record SaveClientStateRequest(string Scope, string? Value);

[ApiController, AllowAnonymous, Route("api/client-state")]
public sealed partial class ClientStateController(AppDbContext db, IDataProtectionProvider protection) : ControllerBase
{
    private const string GuestCookie = "prista_state";
    private readonly DatabaseObjectStore _store = new(db);
    private readonly IDataProtector _protector = protection.CreateProtector("PristaTech.ClientState.v1");

    [HttpGet]
    public async Task<IActionResult> Read(CancellationToken cancellationToken)
    {
        var owner = await Owner(cancellationToken);
        if (owner is null) return Unauthorized();
        Response.Headers.CacheControl = "no-store";
        var entries = await _store.Query(owner.Value.Scope).AsNoTracking()
            .Where(x => x.ObjectKey.StartsWith(owner.Value.Prefix)).Select(x => new { x.ObjectKey, x.Content }).ToListAsync(cancellationToken);
        return Ok(new { scope = owner.Value.Identity, values = entries.ToDictionary(x => x.ObjectKey[owner.Value.Prefix.Length..], x => Encoding.UTF8.GetString(x.Content)) });
    }

    [HttpPut("{key}")]
    [RequestSizeLimit(17 * 1024 * 1024)]
    public async Task<IActionResult> Write(string key, SaveClientStateRequest request, CancellationToken cancellationToken)
    {
        if (!AllowedKey(key)) return BadRequest("This value is device state or is not an application preference.");
        if ((key.StartsWith("workspace-chat-conversation-drafts-v1", StringComparison.Ordinal)
                || key.StartsWith("workspace-chat-offline-outbox", StringComparison.Ordinal)
                || key.StartsWith("workspace-chat-quick-replies", StringComparison.Ordinal))
            && (!key.Contains(":device:", StringComparison.Ordinal) || (request.Value is not null && !request.Value.StartsWith("encrypted:v1:", StringComparison.Ordinal))))
            return BadRequest("Private message drafts must use device-encrypted storage.");
        if (request.Value is not null && Encoding.UTF8.GetByteCount(request.Value) > 16 * 1024 * 1024) return BadRequest("Saved application state is too large.");
        var owner = await Owner(cancellationToken);
        if (owner is null) return Unauthorized();
        // A queued write from a previous login must never land in another account.
        if (request.Scope != owner.Value.Identity) return Conflict("The application account changed. Reload its saved state.");
        if (request.Value is null) await _store.DeleteAsync(owner.Value.Scope, owner.Value.Prefix + key, cancellationToken);
        else await _store.PutAsync(owner.Value.Scope, owner.Value.Prefix + key, Encoding.UTF8.GetBytes(request.Value), cancellationToken);
        return NoContent();
    }

    private async Task<(ObjectScope Scope, string Prefix, string Identity)?> Owner(CancellationToken cancellationToken)
    {
        if (User.Identity?.IsAuthenticated == true)
        {
            if (!long.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub"), out var id)) return null;
            var user = await db.TenantUsers.AsNoTracking().Where(x => x.UserId == id && x.IsActive == true && !x.IsBlocked && x.DeletedAtUtc == null)
                .Select(x => new { x.TenantId, x.UserId }).SingleOrDefaultAsync(cancellationToken);
            return user is null ? null : (new("browser-state", user.TenantId, user.UserId), "", $"user:{user.TenantId}:{user.UserId}");
        }
        Guid guest = default;
        if (Request.Cookies.TryGetValue(GuestCookie, out var cookie))
        {
            try { Guid.TryParseExact(_protector.Unprotect(cookie), "N", out guest); }
            catch (CryptographicException) { }
        }
        if (guest == Guid.Empty)
        {
            guest = Guid.NewGuid();
            Response.Cookies.Append(GuestCookie, _protector.Protect(guest.ToString("N")), new CookieOptions {
                HttpOnly = true, IsEssential = true, SameSite = SameSiteMode.Strict, Secure = Request.IsHttps,
                Path = "/api", MaxAge = TimeSpan.FromDays(365) });
        }
        return (new("browser-guest", 1, 1), guest.ToString("N") + "/", "guest:" + guest.ToString("N"));
    }

    private static bool AllowedKey(string key) => KeyFormat().IsMatch(key)
        && (key is "cart:v1" or "wishlist:v1" or "prista:selected-group-account" or "group-sidebar-collapsed" or "app-mobile-font-scale"
            || key.StartsWith("pristatech.displayedInviteReads.", StringComparison.Ordinal)
            || (key.StartsWith("workspace-chat-", StringComparison.Ordinal) && !key.Contains("passcode", StringComparison.Ordinal)
                && !key.Contains("biometric", StringComparison.Ordinal)
                && !key.StartsWith("workspace-chat-device-permissions:", StringComparison.Ordinal)));

    [GeneratedRegex("^[A-Za-z0-9:._-]{1,120}$")]
    private static partial Regex KeyFormat();
}
