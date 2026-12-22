using System.Xml.Linq;
using System.Security.Cryptography;
using API.Data;
using API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace API.Services;

/// <summary>Idempotently adopts existing application attachments without overwriting database objects.</summary>
public sealed class LegacyObjectImporter(AppDbContext db, IWebHostEnvironment environment, DatabaseObjectStore store,
    HarnessStateStore harnessState, IOptions<HarnessOptions> harnessOptions)
{
    public async Task<int> VerifyAsync(CancellationToken cancellationToken = default)
    {
        var count = 0;
        var root = Path.Combine(environment.ContentRootPath, "App_Data");
        foreach (var area in new[] { "chat-brain", "workspace-chat" })
        {
            var path = Path.Combine(root, area);
            if (!Directory.Exists(path)) continue;
            foreach (var tenant in Directory.EnumerateDirectories(path))
            {
                RejectLink(tenant);
                if (!int.TryParse(Path.GetFileName(tenant), out var tenantId) || tenantId <= 0) continue;
                foreach (var owner in Directory.EnumerateDirectories(tenant))
                {
                    RejectLink(owner);
                    if (!long.TryParse(Path.GetFileName(owner), out var ownerId) || ownerId <= 0) continue;
                    foreach (var file in Files(owner))
                    {
                        var bytes = await store.ReadAsync(new(area, tenantId, ownerId), Path.GetRelativePath(owner, file).Replace('\\', '/'), cancellationToken);
                        await using var input = File.OpenRead(file);
                        var fileHash = await SHA256.HashDataAsync(input, cancellationToken);
                        if (bytes is null || !SHA256.HashData(bytes).SequenceEqual(fileHash))
                            throw new IOException("A legacy attachment differs from its database copy.");
                        count++;
                    }
                }
            }
        }
        var harnessRoot = Path.GetFullPath(harnessOptions.Value.DataDirectory, environment.ContentRootPath);
        if (Directory.Exists(harnessRoot))
        foreach (var tenant in Directory.EnumerateDirectories(harnessRoot))
        {
            RejectLink(tenant);
            if (!int.TryParse(Path.GetFileName(tenant), out var tenantId) || tenantId <= 0) continue;
            foreach (var user in Directory.EnumerateDirectories(tenant))
            {
                RejectLink(user);
                if (long.TryParse(Path.GetFileName(user), out var userId) && userId > 0)
                    count += await harnessState.VerifyAsync(new(tenantId, userId), user, cancellationToken);
            }
        }
        return count;
    }

    public async Task ImportAsync(CancellationToken cancellationToken = default)
    {
        var root = Path.Combine(environment.ContentRootPath, "App_Data");
        await ImportArea(Path.Combine(root, "chat-brain"), "chat-brain", cancellationToken);
        await ImportArea(Path.Combine(root, "workspace-chat"), "workspace-chat", cancellationToken);
        var harnessRoot = Path.GetFullPath(harnessOptions.Value.DataDirectory, environment.ContentRootPath);
        if (Directory.Exists(harnessRoot))
        {
            RejectLink(harnessRoot);
            foreach (var tenant in Directory.EnumerateDirectories(harnessRoot))
            {
                RejectLink(tenant);
                if (!int.TryParse(Path.GetFileName(tenant), out var tenantId) || tenantId <= 0) continue;
                foreach (var user in Directory.EnumerateDirectories(tenant))
                {
                    RejectLink(user);
                    if (long.TryParse(Path.GetFileName(user), out var userId) && userId > 0)
                        await harnessState.ImportAsync(new(tenantId, userId), user, cancellationToken);
                }
            }
        }
        // Preserve the old key ring so encrypted application values can still be read after this upgrade.
        if (!await db.DataProtectionKeys.AnyAsync(cancellationToken))
        {
            var paths = new[] {
                Path.Combine(System.Environment.GetFolderPath(System.Environment.SpecialFolder.LocalApplicationData), "ASP.NET", "DataProtection-Keys"),
                Path.Combine(System.Environment.GetFolderPath(System.Environment.SpecialFolder.UserProfile), ".aspnet", "DataProtection-Keys")
            };
            foreach (var path in paths.Distinct().Where(Directory.Exists))
            foreach (var file in Directory.EnumerateFiles(path, "*.xml"))
            {
                var xml = XElement.Parse(await File.ReadAllTextAsync(file, cancellationToken));
                db.DataProtectionKeys.Add(new DataProtectionKey { DataProtectionKeyId = Guid.NewGuid(),
                    FriendlyName = Path.GetFileNameWithoutExtension(file), Xml = xml.ToString(SaveOptions.DisableFormatting) });
            }
            await db.SaveChangesAsync(cancellationToken);
        }
    }

    private async Task ImportArea(string root, string area, CancellationToken cancellationToken)
    {
        if (!Directory.Exists(root)) return;
        RejectLink(root);
        foreach (var tenant in Directory.EnumerateDirectories(root))
        {
            RejectLink(tenant);
            if (!int.TryParse(Path.GetFileName(tenant), out var tenantId) || tenantId <= 0) continue;
            foreach (var owner in Directory.EnumerateDirectories(tenant))
            {
                RejectLink(owner);
                if (!long.TryParse(Path.GetFileName(owner), out var ownerId) || ownerId <= 0) continue;
                var scope = new ObjectScope(area, tenantId, ownerId);
                // A committed marker prevents deleted objects from being resurrected by retained legacy copies.
                if (await store.ExistsAsync(scope, ".prista/imported", cancellationToken)) continue;
                foreach (var file in Files(owner))
                {
                    var key = Path.GetRelativePath(owner, file).Replace('\\', '/');
                    if (!await store.ExistsAsync(scope, key, cancellationToken))
                        await store.PutAsync(scope, key, await File.ReadAllBytesAsync(file, cancellationToken), cancellationToken);
                }
                await store.PutAsync(scope, ".prista/imported", [1], cancellationToken);
            }
        }
    }

    private static IEnumerable<string> Files(string directory)
    {
        foreach (var item in Directory.EnumerateFileSystemEntries(directory))
        {
            RejectLink(item);
            if (Directory.Exists(item)) { foreach (var file in Files(item)) yield return file; }
            else yield return item;
        }
    }

    private static void RejectLink(string path)
    {
        if ((File.GetAttributes(path) & FileAttributes.ReparsePoint) != 0)
            throw new IOException("Legacy application storage cannot contain links or junctions.");
    }
}
