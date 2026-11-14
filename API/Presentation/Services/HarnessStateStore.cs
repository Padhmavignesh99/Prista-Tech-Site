using System.Collections.Concurrent;
using System.Security.Cryptography;
using API.Data;
using Microsoft.EntityFrameworkCore;

namespace API.Services;

/// <summary>SQL persistence for the managed Harness home and workspace. Disk is a runtime working cache.</summary>
public sealed class HarnessStateStore(IServiceScopeFactory scopes)
{
    private const string Initialized = ".prista/initialized";
    private readonly ConcurrentDictionary<HarnessOwner, SemaphoreSlim> _gates = new();

    public async Task<int> VerifyAsync(HarnessOwner owner, string root, CancellationToken cancellationToken)
    {
        await using var scope = scopes.CreateAsyncScope();
        var store = scope.ServiceProvider.GetRequiredService<DatabaseObjectStore>();
        var objectScope = DatabaseObjectStore.Harness(owner.TenantId, owner.UserId);
        var entries = (await store.ListAsync(objectScope, cancellationToken)).ToDictionary(x => x.Key, StringComparer.Ordinal);
        var count = 0;
        foreach (var path in Entries(root))
        {
            var key = Key(root, path);
            var isDirectory = Directory.Exists(path);
            if (!entries.TryGetValue(key, out var item) || item.IsDirectory != isDirectory)
                throw new IOException("A local Harness object has not been imported into the database.");
            if (!isDirectory)
            {
                await using var input = File.OpenRead(path);
                var hash = Convert.ToHexString(await SHA256.HashDataAsync(input, cancellationToken));
                var bytes = await store.ReadAsync(objectScope, key, cancellationToken);
                if (item.ContentHash != hash || bytes is null || Convert.ToHexString(SHA256.HashData(bytes)) != hash)
                    throw new IOException("A local Harness object differs from its database copy.");
            }
            count++;
        }
        return count;
    }

    public async Task ImportAsync(HarnessOwner owner, string root, CancellationToken cancellationToken)
    {
        var gate = _gates.GetOrAdd(owner, _ => new(1));
        await gate.WaitAsync(cancellationToken);
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            var store = scope.ServiceProvider.GetRequiredService<DatabaseObjectStore>();
            var objectScope = DatabaseObjectStore.Harness(owner.TenantId, owner.UserId);
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            await using var transaction = db.Database.IsRelational() ? await db.Database.BeginTransactionAsync(cancellationToken) : null;
            if (!await store.ExistsAsync(objectScope, Initialized, cancellationToken))
            {
                await SaveCore(store, objectScope, root, cancellationToken);
                await store.PutAsync(objectScope, Initialized, [1], cancellationToken);
            }
            if (transaction is not null) await transaction.CommitAsync(cancellationToken);
        }
        finally { gate.Release(); }
    }

    public async Task RestoreAsync(HarnessOwner owner, string root, CancellationToken cancellationToken)
    {
        var gate = _gates.GetOrAdd(owner, _ => new(1));
        await gate.WaitAsync(cancellationToken);
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            var store = scope.ServiceProvider.GetRequiredService<DatabaseObjectStore>();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            await using var transaction = db.Database.IsRelational() ? await db.Database.BeginTransactionAsync(cancellationToken) : null;
            var objectScope = DatabaseObjectStore.Harness(owner.TenantId, owner.UserId);
            if (!await store.ExistsAsync(objectScope, Initialized, cancellationToken))
            {
                // Adopt legacy files once, retaining the originals until their DB copies are committed.
                await SaveCore(store, objectScope, root, cancellationToken);
                await store.PutAsync(objectScope, Initialized, [1], cancellationToken);
            }
            var objects = await store.ListAsync(objectScope, cancellationToken);
            var byKey = objects.ToDictionary(x => x.Key, StringComparer.Ordinal);
            foreach (var path in Entries(root).OrderByDescending(x => x.Length))
            {
                if (byKey.TryGetValue(Key(root, path), out var item) && item.IsDirectory == Directory.Exists(path)) continue;
                if (Directory.Exists(path))
                {
                    // Non-persisted dependency caches can keep parent directories alive.
                    if (!Directory.EnumerateFileSystemEntries(path).Any()) Directory.Delete(path);
                }
                else DeleteManagedFile(path);
            }
            foreach (var item in objects.Where(x => x.Key != Initialized).OrderBy(x => x.Key.Length))
            {
                var path = Resolve(root, item.Key);
                EnsureNoLinks(path);
                if (item.IsDirectory) { Directory.CreateDirectory(path); continue; }
                Directory.CreateDirectory(Path.GetDirectoryName(path)!);
                var bytes = await store.ReadAsync(objectScope, item.Key, cancellationToken)
                    ?? throw new IOException("A Harness database object disappeared during restore.");
                if (Convert.ToHexString(SHA256.HashData(bytes)) != item.ContentHash)
                    throw new IOException("A Harness database object failed its integrity check.");
                await RestoreFileAsync(path, bytes, item.ContentHash, cancellationToken);
            }
            if (transaction is not null) await transaction.CommitAsync(cancellationToken);
        }
        finally { gate.Release(); }
    }

    public async Task SaveAsync(HarnessOwner owner, string root, CancellationToken cancellationToken)
    {
        var gate = _gates.GetOrAdd(owner, _ => new(1));
        await gate.WaitAsync(cancellationToken);
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            var store = scope.ServiceProvider.GetRequiredService<DatabaseObjectStore>();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            await using var transaction = db.Database.IsRelational() ? await db.Database.BeginTransactionAsync(cancellationToken) : null;
            await SaveCore(store, DatabaseObjectStore.Harness(owner.TenantId, owner.UserId), root, cancellationToken);
            if (transaction is not null) await transaction.CommitAsync(cancellationToken);
        }
        finally { gate.Release(); }
    }

    private static async Task SaveCore(DatabaseObjectStore store, ObjectScope scope, string root, CancellationToken cancellationToken)
    {
        var existing = (await store.ListAsync(scope, cancellationToken)).ToDictionary(x => x.Key, StringComparer.Ordinal);
        var present = new HashSet<string>(StringComparer.Ordinal) { Initialized };
        foreach (var file in Entries(root))
        {
            cancellationToken.ThrowIfCancellationRequested();
            var key = Key(root, file);
            var isDirectory = Directory.Exists(file);
            byte[] bytes;
            // Open before reading: a rename/unlink during a save must not turn into a false database deletion.
            if (isDirectory) bytes = [];
            else await using (var input = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
            {
                await using var output = new MemoryStream();
                await input.CopyToAsync(output, cancellationToken);
                bytes = output.ToArray();
            }
            present.Add(key);
            var hash = Convert.ToHexString(SHA256.HashData(bytes));
            if (!existing.TryGetValue(key, out var previous) || previous.ContentHash != hash || previous.IsDirectory != isDirectory)
                await store.PutAsync(scope, key, bytes, cancellationToken, isDirectory);
        }
        foreach (var key in existing.Keys.Where(x => !present.Contains(x)))
            await store.DeleteAsync(scope, key, cancellationToken);
    }

    private static string Key(string root, string file) => Path.GetRelativePath(root, file).Replace('\\', '/');

    private static async Task RestoreFileAsync(string path, byte[] bytes, string contentHash, CancellationToken cancellationToken)
    {
        // Harness publishes immutable attachments as read-only files. Do not rewrite
        // matching objects, or change their permissions just to launch a workspace.
        FileAttributes? attributes = null;
        if (File.Exists(path))
        {
            attributes = File.GetAttributes(path);
            await using var input = File.OpenRead(path);
            if (Convert.ToHexString(await SHA256.HashDataAsync(input, cancellationToken)) == contentHash) return;
        }

        var temporary = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            await File.WriteAllBytesAsync(temporary, bytes, cancellationToken);
            cancellationToken.ThrowIfCancellationRequested();
            if (attributes.HasValue && (attributes.Value & FileAttributes.ReadOnly) != 0)
                File.SetAttributes(path, attributes.Value & ~FileAttributes.ReadOnly);
            // Publish only a complete, integrity-checked database copy.
            File.Move(temporary, path, overwrite: true);
        }
        finally
        {
            if (attributes.HasValue && File.Exists(path)) File.SetAttributes(path, attributes.Value);
            if (File.Exists(temporary)) File.Delete(temporary);
        }
    }

    private static void DeleteManagedFile(string path)
    {
        var attributes = File.GetAttributes(path);
        if ((attributes & FileAttributes.ReadOnly) != 0)
            File.SetAttributes(path, attributes & ~FileAttributes.ReadOnly);
        try { File.Delete(path); }
        catch
        {
            if (File.Exists(path)) File.SetAttributes(path, attributes);
            throw;
        }
    }

    private static string Resolve(string root, string key)
    {
        var fullRoot = Path.GetFullPath(root) + Path.DirectorySeparatorChar;
        var candidate = Path.GetFullPath(Path.Combine(root, key.Replace('/', Path.DirectorySeparatorChar)));
        if (!candidate.StartsWith(fullRoot, OperatingSystem.IsWindows() ? StringComparison.OrdinalIgnoreCase : StringComparison.Ordinal)
            || !(key is "home" or "workspace" || key.StartsWith("home/", StringComparison.Ordinal) || key.StartsWith("workspace/", StringComparison.Ordinal)))
            throw new IOException("Invalid Harness database object path.");
        return candidate;
    }

    private static IEnumerable<string> Entries(string root)
    {
        EnsureNoLinks(root);
        foreach (var area in new[] { "home", "workspace" })
        {
            var path = Path.Combine(root, area);
            if (!Directory.Exists(path)) continue;
            yield return path;
            foreach (var file in Walk(path, area == "home")) yield return file;
        }
    }

    private static IEnumerable<string> Walk(string directory, bool runtimeHome)
    {
        EnsureNoLinks(directory);
        foreach (var entry in Directory.EnumerateFileSystemEntries(directory))
        {
            var name = Path.GetFileName(entry);
            // Reinstallable executable dependencies and transient lock/temp files are not user objects.
            if (name == "node_modules" || (runtimeHome && (name.EndsWith(".tmp", StringComparison.Ordinal)
                || name.EndsWith(".lock", StringComparison.Ordinal)))) continue;
            EnsureNoLinks(entry);
            if (Directory.Exists(entry)) { yield return entry; foreach (var file in Walk(entry, runtimeHome)) yield return file; }
            else yield return entry;
        }
    }

    private static void EnsureNoLinks(string path)
    {
        for (var item = new DirectoryInfo(Path.GetFullPath(path)); item is not null; item = item.Parent)
            if (item.Exists && (item.Attributes & FileAttributes.ReparsePoint) != 0)
                throw new IOException("Harness managed storage cannot include symbolic links or junctions.");
        if (File.Exists(path) && (File.GetAttributes(path) & FileAttributes.ReparsePoint) != 0)
            throw new IOException("Harness managed storage cannot include symbolic links.");
    }
}
