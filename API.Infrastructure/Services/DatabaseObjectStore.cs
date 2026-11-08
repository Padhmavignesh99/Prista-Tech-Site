using System.Security.Cryptography;
using System.Text;
using API.Data;
using API.Models;
using Microsoft.EntityFrameworkCore;

namespace API.Services;

public readonly record struct ObjectScope(string Area, int TenantId, long OwnerId);
public sealed record StoredObjectInfo(string Key, long SizeBytes, string ContentHash, bool IsDirectory);

public sealed class DatabaseObjectStore(AppDbContext db)
{
    public static ObjectScope Brain(int tenantId, long userId) => new("chat-brain", tenantId, userId);
    public static ObjectScope Chat(int tenantId, int groupId) => new("workspace-chat", tenantId, groupId);
    public static ObjectScope Harness(int tenantId, long userId) => new("harness", tenantId, userId);

    public IQueryable<StoredObject> Query(ObjectScope scope) => db.StoredObjects.Where(x =>
        x.Area == scope.Area && x.TenantId == scope.TenantId && x.OwnerId == scope.OwnerId);

    public async Task<byte[]?> ReadAsync(ObjectScope scope, string key, CancellationToken cancellationToken = default)
    {
        var hash = HashKey(key);
        return await Query(scope).AsNoTracking().Where(x => x.KeyHash == hash && x.ObjectKey == key)
            .Select(x => x.Content).SingleOrDefaultAsync(cancellationToken);
    }

    public async Task<bool> ExistsAsync(ObjectScope scope, string key, CancellationToken cancellationToken = default)
    {
        var hash = HashKey(key);
        return await Query(scope).AnyAsync(x => x.KeyHash == hash && x.ObjectKey == key, cancellationToken);
    }

    public Task<List<StoredObjectInfo>> ListAsync(ObjectScope scope, CancellationToken cancellationToken = default) =>
        Query(scope).AsNoTracking().Select(x => new StoredObjectInfo(x.ObjectKey, x.SizeBytes, x.ContentHash, x.IsDirectory)).ToListAsync(cancellationToken);

    public async Task PutAsync(ObjectScope scope, string key, byte[] content, CancellationToken cancellationToken = default, bool isDirectory = false)
    {
        if (scope.TenantId <= 0 || scope.OwnerId <= 0) throw new ArgumentException("Objects require a tenant and owner.");
        var hash = HashKey(key);
        var row = await Query(scope).SingleOrDefaultAsync(x => x.KeyHash == hash, cancellationToken);
        if (row is null)
        {
            row = new StoredObject { StoredObjectId = Guid.NewGuid(), Area = scope.Area, TenantId = scope.TenantId,
                OwnerId = scope.OwnerId, ObjectKey = key, KeyHash = hash };
            db.StoredObjects.Add(row);
        }
        else if (row.ObjectKey != key) throw new InvalidOperationException("Object key hash collision.");
        row.Content = content;
        row.ContentHash = Convert.ToHexString(SHA256.HashData(content));
        row.SizeBytes = content.LongLength;
        row.IsDirectory = isDirectory;
        row.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task DeleteAsync(ObjectScope scope, string key, CancellationToken cancellationToken = default)
    {
        var hash = HashKey(key);
        var row = await Query(scope).SingleOrDefaultAsync(x => x.KeyHash == hash && x.ObjectKey == key, cancellationToken);
        if (row is null) return;
        db.StoredObjects.Remove(row);
        await db.SaveChangesAsync(cancellationToken);
    }

    private static string HashKey(string key)
    {
        if (string.IsNullOrWhiteSpace(key) || key.Length > 2048 || key.Contains('\\') || key.StartsWith('/')
            || key.Split('/').Any(x => x is "" or "." or "..")) throw new ArgumentException("Invalid object key.");
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(key)));
    }
}
