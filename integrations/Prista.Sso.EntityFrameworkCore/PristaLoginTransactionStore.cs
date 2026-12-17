using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Prista.Sso;

public sealed class PristaLoginTransactionRow
{
    public int SoftwareAppId { get; set; }
    public string StateHash { get; set; } = "";
    public string BrowserHash { get; set; } = "";
    public string ProtectedPayload { get; set; } = "";
    public DateTime ExpiresAtUtc { get; set; }
    public DateTime? ConsumedAtUtc { get; set; }
}

public static class PristaLoginTransactionModel
{
    public static void AddPristaLoginTransactions(this ModelBuilder model)
    {
        model.Entity<PristaLoginTransactionRow>(entity =>
        {
            entity.ToTable("PristaLoginTransactions");
            entity.HasKey(x => new { x.SoftwareAppId, x.StateHash });
            entity.Property(x => x.StateHash).HasMaxLength(64);
            entity.Property(x => x.BrowserHash).HasMaxLength(64);
            entity.Property(x => x.ProtectedPayload).HasMaxLength(16384);
            entity.HasIndex(x => x.ExpiresAtUtc);
        });
    }

    public static IServiceCollection AddPristaLoginTransactions<TContext>(this IServiceCollection services) where TContext : DbContext =>
        services.AddScoped<IPristaLoginTransactionStore, EfPristaLoginTransactionStore<TContext>>();
}

public sealed class EfPristaLoginTransactionStore<TContext>(TContext db, TimeProvider clock) : IPristaLoginTransactionStore where TContext : DbContext
{
    public async Task Save(PristaLoginTransaction transaction, CancellationToken ct)
    {
        // Retain consumed rows only until their original expiration. No background job is needed.
        await db.Set<PristaLoginTransactionRow>().Where(x => x.ExpiresAtUtc <= clock.GetUtcNow().UtcDateTime).ExecuteDeleteAsync(ct);
        db.Set<PristaLoginTransactionRow>().Add(new()
        {
            SoftwareAppId = transaction.SoftwareAppId, StateHash = transaction.StateHash, BrowserHash = transaction.BrowserHash,
            ProtectedPayload = transaction.ProtectedPayload, ExpiresAtUtc = transaction.ExpiresAtUtc
        });
        await db.SaveChangesAsync(ct);
    }

    public async Task<string?> Consume(int appId, string stateHash, string browserHash, DateTime nowUtc, CancellationToken ct)
    {
        var rows = db.Set<PristaLoginTransactionRow>().Where(x => x.SoftwareAppId == appId && x.StateHash == stateHash &&
            x.BrowserHash == browserHash && x.ConsumedAtUtc == null && x.ExpiresAtUtc > nowUtc);
        // One conditional SQL UPDATE wins across all replicas, even if two callbacks arrive together.
        if (await rows.ExecuteUpdateAsync(update => update.SetProperty(x => x.ConsumedAtUtc, nowUtc), ct) != 1) return null;
        return await db.Set<PristaLoginTransactionRow>().AsNoTracking().Where(x => x.SoftwareAppId == appId && x.StateHash == stateHash)
            .Select(x => x.ProtectedPayload).SingleAsync(ct);
    }
}
