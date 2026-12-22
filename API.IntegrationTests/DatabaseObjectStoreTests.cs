using System.Security.Claims;
using API.Controllers;
using API.Data;
using API.Models;
using API.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.DataProtection;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;
using Xunit;

namespace API.IntegrationTests;

public sealed class DatabaseObjectStoreTests
{
    [Fact]
    public async Task Browser_state_is_account_scoped_and_rejects_device_secrets_and_plaintext_private_drafts()
    {
        await using var services = Services();
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.TenantUsers.AddRange(new TenantUser { UserId = 1, TenantId = 1, IsActive = true, DisplayName = "One", FirstName = "One", UserName = "one@example.test" },
            new TenantUser { UserId = 2, TenantId = 2, IsActive = true, DisplayName = "Two", FirstName = "Two", UserName = "two@example.test" });
        await db.SaveChangesAsync();
        var protection = new EphemeralDataProtectionProvider();
        ClientStateController Controller(long? userId) => new(db, protection)
        {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext { User = userId.HasValue ?
                new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, userId.ToString()!)], "test")) : new ClaimsPrincipal() } }
        };
        Assert.IsType<NoContentResult>(await Controller(1).Write("wishlist:v1", new("user:1:1", "[1]"), default));
        var own = JsonSerializer.SerializeToElement(Assert.IsType<OkObjectResult>(await Controller(1).Read(default)).Value);
        Assert.Equal("[1]", own.GetProperty("values").GetProperty("wishlist:v1").GetString());
        var other = JsonSerializer.SerializeToElement(Assert.IsType<OkObjectResult>(await Controller(2).Read(default)).Value);
        Assert.Empty(other.GetProperty("values").EnumerateObject());
        Assert.IsType<ConflictObjectResult>(await Controller(2).Write("wishlist:v1", new("user:1:1", "[2]"), default));
        Assert.IsType<BadRequestObjectResult>(await Controller(1).Write("prista_refresh_token", new("user:1:1", "secret"), default));
        Assert.IsType<BadRequestObjectResult>(await Controller(1).Write("workspace-chat-passcode-hash", new("user:1:1", "secret"), default));
        Assert.IsType<BadRequestObjectResult>(await Controller(1).Write("workspace-chat-offline-outbox", new("user:1:1", "secret message"), default));
        var guestOne = Controller(null); var guestTwo = Controller(null);
        var one = JsonSerializer.SerializeToElement(Assert.IsType<OkObjectResult>(await guestOne.Read(default)).Value);
        var two = JsonSerializer.SerializeToElement(Assert.IsType<OkObjectResult>(await guestTwo.Read(default)).Value);
        Assert.NotEqual(one.GetProperty("scope").GetString(), two.GetProperty("scope").GetString());
        Assert.Contains("httponly", guestOne.Response.Headers.SetCookie.ToString().ToLowerInvariant());
    }

    private static ServiceProvider Services()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options;
        return new ServiceCollection()
            .AddSingleton<Microsoft.AspNetCore.DataProtection.IDataProtectionProvider>(new Microsoft.AspNetCore.DataProtection.EphemeralDataProtectionProvider())
            .AddScoped(_ => new AppDbContext(options)).AddScoped<DatabaseObjectStore>().BuildServiceProvider();
    }

    [Fact]
    public async Task Binary_objects_survive_context_recreation_and_are_isolated_by_tenant_owner_and_area()
    {
        await using var services = Services();
        var owner = DatabaseObjectStore.Brain(1, 2);
        var bytes = new byte[] { 0, 255, 128, 13, 10 };
        await using (var scope = services.CreateAsyncScope())
            await scope.ServiceProvider.GetRequiredService<DatabaseObjectStore>().PutAsync(owner, "3/file.bin", bytes);
        await using var next = services.CreateAsyncScope();
        var store = next.ServiceProvider.GetRequiredService<DatabaseObjectStore>();
        Assert.Equal(bytes, await store.ReadAsync(owner, "3/file.bin"));
        Assert.Null(await store.ReadAsync(DatabaseObjectStore.Brain(2, 2), "3/file.bin"));
        Assert.Null(await store.ReadAsync(DatabaseObjectStore.Brain(1, 3), "3/file.bin"));
        Assert.Null(await store.ReadAsync(DatabaseObjectStore.Harness(1, 2), "3/file.bin"));
        await store.PutAsync(owner, "3/file.bin", [42]);
        Assert.Equal(new byte[] { 42 }, await store.ReadAsync(owner, "3/file.bin"));
        Assert.Single(await store.ListAsync(owner));
        await store.DeleteAsync(owner, "3/file.bin");
        Assert.False(await store.ExistsAsync(owner, "3/file.bin"));
        await Assert.ThrowsAsync<ArgumentException>(() => store.PutAsync(owner, "../escape", [1]));
    }

    [Fact]
    public async Task Harness_files_are_encrypted_bound_to_owner_and_path_and_migrated_once()
    {
        await using var services = Services();
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var store = scope.ServiceProvider.GetRequiredService<DatabaseObjectStore>();
        var owner = DatabaseObjectStore.Harness(1, 2);
        var other = DatabaseObjectStore.Harness(2, 2);
        const string key = "home/.credentials.yaml";
        var bytes = "synthetic private fixture"u8.ToArray();
        await store.PutAsync(owner, key, bytes);
        var row = await store.Query(owner).SingleAsync();
        Assert.NotEqual(bytes, row.Content);
        Assert.Equal(bytes, await store.ReadAsync(owner, key));
        row.Content = bytes;
        await db.SaveChangesAsync();
        await store.ProtectLegacyHarnessAsync();
        var sealedBytes = (await store.Query(owner).AsNoTracking().SingleAsync()).Content;
        Assert.NotEqual(bytes, sealedBytes);
        await store.ProtectLegacyHarnessAsync();
        Assert.Equal(sealedBytes, (await store.Query(owner).AsNoTracking().SingleAsync()).Content);
        Assert.Equal(bytes, await store.ReadAsync(owner, key));
        foreach (var (target, path) in new[] { (other, key), (owner, "home/other.yml") })
        {
            await store.PutAsync(target, path, bytes);
            var copy = await store.Query(target).SingleAsync(x => x.ObjectKey == path);
            copy.Content = sealedBytes;
            await db.SaveChangesAsync();
            await Assert.ThrowsAsync<System.Security.Cryptography.CryptographicException>(() => store.ReadAsync(target, path));
        }
    }

    [Fact]
    public async Task Harness_settings_sessions_attachments_and_workspace_are_restored_from_the_database()
    {
        await using var services = Services();
        var state = new HarnessStateStore(services.GetRequiredService<IServiceScopeFactory>());
        var owner = new HarnessOwner(1, 2);
        var root = Path.Combine(HarnessTests.RepoRoot, ".codex-build", "object-store-" + Guid.NewGuid().ToString("N"));
        var keys = new[] { "home/.credentials.yaml", "home/sessions/session.jsonl", "home/attachments/v1/file-objects/ab/abcdef", "workspace/project/readme.txt" };
        Directory.CreateDirectory(root);
        Directory.CreateDirectory(Path.Combine(root, "workspace", "empty-directory"));
        foreach (var key in keys)
        {
            var path = Path.Combine(root, key);
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            await File.WriteAllTextAsync(path, key);
        }
        await state.RestoreAsync(owner, root, default); // One-time adoption of existing data.
        await File.WriteAllTextAsync(Path.Combine(root, keys[0]), "updated credentials");
        File.Delete(Path.Combine(root, keys[1]));
        await state.SaveAsync(owner, root, default);
        Directory.Delete(Path.Combine(root, "workspace", "empty-directory"));
        foreach (var key in keys.Where(key => File.Exists(Path.Combine(root, key)))) File.Delete(Path.Combine(root, key));
        await state.RestoreAsync(owner, root, default);
        Assert.True(Directory.Exists(Path.Combine(root, "workspace", "empty-directory")));
        Assert.Equal("updated credentials", await File.ReadAllTextAsync(Path.Combine(root, keys[0])));
        Assert.False(File.Exists(Path.Combine(root, keys[1])));
        Assert.Equal(keys[2], await File.ReadAllTextAsync(Path.Combine(root, keys[2])));
        Assert.Equal(keys[3], await File.ReadAllTextAsync(Path.Combine(root, keys[3])));
        await using var scope = services.CreateAsyncScope();
        var store = scope.ServiceProvider.GetRequiredService<DatabaseObjectStore>();
        Assert.Empty(await store.ListAsync(DatabaseObjectStore.Harness(2, 2)));
    }

    [Fact]
    public async Task Harness_restore_preserves_matching_readonly_attachments_and_repairs_changed_ones()
    {
        await using var services = Services();
        var state = new HarnessStateStore(services.GetRequiredService<IServiceScopeFactory>());
        var owner = new HarnessOwner(2, 4);
        var root = Path.Combine(HarnessTests.RepoRoot, ".codex-build", "readonly-harness-" + Guid.NewGuid().ToString("N"));
        const string key = "home/attachments/v1/objects/e1/attachment";
        var path = Path.Combine(root, key);
        var stale = Path.Combine(root, "home/attachments/v1/file-objects/ab/stale");
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        try
        {
            await File.WriteAllBytesAsync(path, [0, 255, 128, 42]);
            File.SetAttributes(path, File.GetAttributes(path) | FileAttributes.ReadOnly);
            var modified = File.GetLastWriteTimeUtc(path);

            // First adoption and subsequent launches must accept immutable objects.
            await state.RestoreAsync(owner, root, default);
            await state.SaveAsync(owner, root, default);
            await state.RestoreAsync(owner, root, default);
            Assert.Equal(modified, File.GetLastWriteTimeUtc(path));
            Assert.True((File.GetAttributes(path) & FileAttributes.ReadOnly) != 0);

            await using (var scope = services.CreateAsyncScope())
                await scope.ServiceProvider.GetRequiredService<DatabaseObjectStore>()
                    .PutAsync(DatabaseObjectStore.Harness(2, 4), key, [1, 2, 3]);
            Directory.CreateDirectory(Path.GetDirectoryName(stale)!);
            await File.WriteAllTextAsync(stale, "obsolete cache object");
            File.SetAttributes(stale, File.GetAttributes(stale) | FileAttributes.ReadOnly);

            await state.RestoreAsync(owner, root, default);
            Assert.Equal(new byte[] { 1, 2, 3 }, await File.ReadAllBytesAsync(path));
            Assert.True((File.GetAttributes(path) & FileAttributes.ReadOnly) != 0);
            Assert.False(File.Exists(stale));
            await state.VerifyAsync(owner, root, default);
            Assert.Empty(Directory.EnumerateFiles(root, "*.tmp", SearchOption.AllDirectories));
        }
        finally
        {
            foreach (var file in Directory.EnumerateFiles(root, "*", SearchOption.AllDirectories))
                File.SetAttributes(file, FileAttributes.Normal);
            Directory.Delete(root, recursive: true);
        }
    }

    [Fact]
    public async Task Chat_brain_upload_and_download_use_database_bytes_and_preserve_ownership()
    {
        await using var services = Services();
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.TenantUsers.AddRange(new TenantUser { UserId = 1, TenantId = 1, IsActive = true, DisplayName = "One", FirstName = "One", UserName = "one@example.test" },
            new TenantUser { UserId = 2, TenantId = 2, IsActive = true, DisplayName = "Two", FirstName = "Two", UserName = "two@example.test" });
        db.ChatBrainThreads.Add(new ChatBrainThread { ChatBrainThreadId = 7, TenantId = 1, UserId = 1 });
        await db.SaveChangesAsync();
        ChatBrainController Controller(long userId) => new(db, Mock.Of<IChatBrainGateway>(), Options.Create(new ChatBrainGatewayOptions()), NullLogger<ChatBrainController>.Instance)
        {
            ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext { User = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, userId.ToString())], "test")) } }
        };
        var bytes = "database attachment"u8.ToArray();
        using var input = new MemoryStream(bytes);
        var file = new FormFile(input, 0, bytes.Length, "files", "test.txt") { Headers = new HeaderDictionary(), ContentType = "text/plain" };
        Assert.IsType<OkObjectResult>((await Controller(1).UploadAttachments(7, [file], default)).Result);
        var attachment = await db.ChatBrainAttachments.SingleAsync();
        var result = Assert.IsType<FileContentResult>(await Controller(1).DownloadAttachment(attachment.ChatBrainAttachmentId, default));
        Assert.Equal(bytes, result.FileContents);
        Assert.True(result.EnableRangeProcessing);
        Assert.IsType<NotFoundResult>(await Controller(2).DownloadAttachment(attachment.ChatBrainAttachmentId, default));
        await Controller(1).DeleteThread(7, default);
        Assert.Empty(await new DatabaseObjectStore(db).ListAsync(DatabaseObjectStore.Brain(1, 1)));
    }
}
