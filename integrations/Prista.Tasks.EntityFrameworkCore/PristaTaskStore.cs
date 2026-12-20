using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Prista.Tasks;

public sealed class PristaTaskExecution
{
    public string Scope { get; set; } = "";
    public Guid ExecutionId { get; set; }
    public string InputHash { get; set; } = "";
    public string ReceiptJson { get; set; } = "";
    public string Revision { get; set; } = "";
}

public static class PristaTaskPersistence
{
    public static void AddPristaTaskExecutions(this ModelBuilder model) => model.Entity<PristaTaskExecution>(entity =>
    {
        entity.ToTable("PristaTaskExecutions");
        entity.HasKey(x => new { x.Scope, x.ExecutionId });
        entity.Property(x => x.Scope).HasMaxLength(320);
        entity.Property(x => x.InputHash).HasMaxLength(64);
        entity.Property(x => x.Revision).HasMaxLength(32).IsConcurrencyToken();
    });

    public static IServiceCollection AddPristaTaskStore<TContext>(this IServiceCollection services) where TContext : DbContext
    {
        services.AddScoped<IPristaTaskStore, PristaTaskStore<TContext>>();
        return services;
    }
}

public sealed class PristaTaskStore<TContext>(TContext db) : IPristaTaskStore where TContext : DbContext
{
    public async Task<bool> Reserve(PristaStoredTask execution, CancellationToken ct)
    {
        var row = new PristaTaskExecution { Scope = execution.Scope, ExecutionId = execution.ExecutionId,
            InputHash = execution.InputHash, ReceiptJson = JsonSerializer.Serialize(execution.Receipt, PristaTaskProtocol.Json), Revision = execution.Revision };
        db.Set<PristaTaskExecution>().Add(row);
        try { await db.SaveChangesAsync(ct); return true; }
        catch (DbUpdateException)
        {
            db.Entry(row).State = EntityState.Detached;
            if (await Read(execution.Scope, execution.ExecutionId, ct) is not null) return false;
            throw;
        }
    }

    public async Task<PristaStoredTask?> Read(string scope, Guid executionId, CancellationToken ct)
    {
        var row = await db.Set<PristaTaskExecution>().AsNoTracking().SingleOrDefaultAsync(x => x.Scope == scope && x.ExecutionId == executionId, ct);
        return row is null ? null : new(row.Scope, row.ExecutionId, row.InputHash,
            JsonSerializer.Deserialize<PristaTaskReceipt>(row.ReceiptJson, PristaTaskProtocol.Json)!, row.Revision);
    }

    public async Task<bool> Save(PristaStoredTask execution, CancellationToken ct)
    {
        var json = JsonSerializer.Serialize(execution.Receipt, PristaTaskProtocol.Json);
        var revision = Guid.NewGuid().ToString("N");
        return await db.Set<PristaTaskExecution>().Where(x => x.Scope == execution.Scope && x.ExecutionId == execution.ExecutionId &&
            x.InputHash == execution.InputHash && x.Revision == execution.Revision).ExecuteUpdateAsync(set => set
                .SetProperty(x => x.ReceiptJson, json).SetProperty(x => x.Revision, revision), ct) == 1;
    }
}
