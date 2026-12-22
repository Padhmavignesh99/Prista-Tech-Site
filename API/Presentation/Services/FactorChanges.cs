using API.Data;
using API.Models;
using API.Presentation.Mcp;
using API.Security;
using Microsoft.EntityFrameworkCore;

namespace API.Services;

internal static class FactorChanges
{
    public static string EmailDigest(long sessionId, bool removing, string token) =>
        SecondFactor.Digest(removing ? $"remove:{sessionId}" : $"enroll:{sessionId}", token);

    public static async Task SaveAsync(AppDbContext db, HttpContext context, TenantUser user, long currentSession)
    {
        var now = DateTime.UtcNow;
        var id = user.UserId;
        // Save the factor, challenge consumption and other-device revocations as one EF transaction.
        foreach (var proof in await db.UserTwoFactorCodes.Where(x => x.UserId == id && !x.IsUsed && x.ExpiresAtUtc > now).ToListAsync())
            proof.IsUsed = true;
        foreach (var qr in await db.AuthQrLoginChallenges.Where(x => x.ApprovedByUserId == id && x.ClaimedAtUtc == null && x.ExpiresAtUtc > now).ToListAsync())
            qr.ClaimedAtUtc = now;
        var sessions = await db.LoginActivities.Where(x => x.UserId == id && x.LoginActivityId != currentSession && !x.IsRevoked).ToListAsync();
        foreach (var other in sessions)
        {
            other.IsRevoked = true;
            other.RevokedAtUtc = now;
        }
        foreach (var token in await db.UserRefreshTokens.Where(x => x.UserId == id && x.SessionId != currentSession &&
                     x.RevokedAtUtc == null && x.UsedAtUtc == null && x.ExpiresAtUtc > now).ToListAsync())
        {
            token.RevokedAtUtc = now;
            token.RevokedReason = "SecondFactorChanged";
        }
        foreach (var device in await db.WorkspacePushDevices.Where(x => x.UserId == id && x.SessionId != currentSession && x.IsActive).ToListAsync())
            device.IsActive = false;
        db.SecurityAuditLogs.Add(new SecurityAuditLog
        {
            UserId = id, TenantId = user.TenantId, EventType = user.TwoFactorEnabled ? "SecondFactorEnabled" : "SecondFactorDisabled",
            Severity = "Information", ActionResult = "Success", OccurredAtUtc = now, RetentionUntilUtc = now.AddDays(180)
        });
        await db.SaveChangesAsync();
        context.RequestServices.GetRequiredService<IUserEmailService>().QueueFactorChangeNotice(user.UserName, user.TwoFactorEnabled);
        foreach (var other in sessions)
        {
            context.RequestServices.GetService<HarnessAccessStore>()?.Revoke(other.LoginActivityId);
            context.RequestServices.GetService<McpRuntimeCredentials>()?.RevokeSession(other.LoginActivityId);
        }
    }
}
