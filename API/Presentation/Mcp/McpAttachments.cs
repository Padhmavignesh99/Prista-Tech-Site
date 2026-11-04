using System.Security.Claims;
using System.Security.Cryptography;
using System.Text.Json;
using API.Data;
using API.Services;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace API.Presentation.Mcp;

public sealed record ApplicationAttachmentReference(long? AttachmentId = null, string? HarnessSha256 = null,
    string Kind = "file", string? Name = null);
public sealed record ApplicationAttachmentFile(string Name, string ContentType, byte[] Bytes);

public sealed class McpAttachments(AppDbContext db, IHttpContextAccessor accessor,
    IWebHostEnvironment environment, IOptions<HarnessOptions> harnessOptions)
{
    private const int MaxBytes = 32 * 1024 * 1024;

    public async Task<object> List(CancellationToken cancellationToken)
    {
        var context = accessor.HttpContext ?? throw new UnauthorizedAccessException();
        var tenantId = (int)context.Items["PristaMcpTenant"]!;
        var userId = long.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? context.User.FindFirstValue("sub")!);
        var stored = await db.ChatBrainAttachments.AsNoTracking().Where(x => x.Thread.TenantId == tenantId && x.Thread.UserId == userId)
            .OrderByDescending(x => x.ChatBrainAttachmentId).Take(50)
            .Select(x => new { reference = new ApplicationAttachmentReference(x.ChatBrainAttachmentId, null, "file", x.OriginalName), name = x.OriginalName, x.SizeBytes }).ToListAsync(cancellationToken);
        var harness = new List<object>();
        if (context.Items["PristaMcpGrant"] is HarnessAccess grant)
        {
            foreach (var kind in new[] { "file", "image" })
            {
                var root = Root(grant, kind);
                if (!Directory.Exists(root) || HasLink(root)) continue;
                foreach (var directory in Directory.EnumerateDirectories(root).Where(x => !HasLink(x)).Take(256))
                {
                    foreach (var file in Directory.EnumerateFiles(directory).Take(1000))
                    {
                        cancellationToken.ThrowIfCancellationRequested();
                        var digest = Path.GetFileName(file);
                        if (!ValidDigest(digest) || HasLink(file)) continue;
                        var info = new FileInfo(file);
                        if (info.Length <= MaxBytes) harness.Add(new { reference = new ApplicationAttachmentReference(null, digest, kind), sizeBytes = info.Length });
                        if (harness.Count >= 100) break;
                    }
                    if (harness.Count >= 100) break;
                }
                if (harness.Count >= 100) break;
            }
        }
        return new { attachments = stored, harnessAttachments = harness,
            note = "Use an owned reference in form file fields. For Harness files, supply the original attachment name with the digest from your prompt. File bytes and host paths never need to enter chat." };
    }

    public async Task<ApplicationAttachmentFile> Read(JsonElement value, CancellationToken cancellationToken)
    {
        var context = accessor.HttpContext ?? throw new UnauthorizedAccessException();
        var reference = value.ValueKind == JsonValueKind.Number ? new ApplicationAttachmentReference(value.GetInt64()) :
            value.Deserialize<ApplicationAttachmentReference>(new JsonSerializerOptions(JsonSerializerDefaults.Web)) ?? throw new ArgumentException("Invalid attachment reference.");
        string path, name, contentType;
        if (reference.AttachmentId.HasValue && reference.HarnessSha256 is null)
        {
            var tenantId = (int)context.Items["PristaMcpTenant"]!;
            var userId = long.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? context.User.FindFirstValue("sub")!);
            var attachment = await db.ChatBrainAttachments.AsNoTracking().SingleOrDefaultAsync(x => x.ChatBrainAttachmentId == reference.AttachmentId &&
                x.Thread.TenantId == tenantId && x.Thread.UserId == userId, cancellationToken)
                ?? throw new ArgumentException("Attachment is unavailable or belongs to another account.");
            path = Path.Combine(environment.ContentRootPath, "App_Data", "chat-brain", tenantId.ToString(), userId.ToString(), attachment.ChatBrainThreadId.ToString(), Path.GetFileName(attachment.StoredName));
            name = Path.GetFileName(attachment.OriginalName);
            contentType = attachment.ContentType;
        }
        else if (reference.AttachmentId is null && ValidDigest(reference.HarnessSha256) && reference.Kind is "file" or "image" &&
            context.Items["PristaMcpGrant"] is HarnessAccess grant)
        {
            path = Path.Combine(Root(grant, reference.Kind), reference.HarnessSha256![..2], reference.HarnessSha256);
            name = Path.GetFileName(reference.Name ?? (reference.HarnessSha256 + (reference.Kind == "image" ? ".jpg" : ".bin")));
            contentType = new FileExtensionContentTypeProvider().TryGetContentType(name, out var detected) ? detected : "application/octet-stream";
        }
        else throw new ArgumentException("Provide one owned attachment ID or a Harness digest from this runtime's uploads.");
        if (!File.Exists(path) || HasLink(path) || new FileInfo(path).Length > MaxBytes) throw new ArgumentException("Attachment is unavailable or exceeds the 32 MiB limit.");
        var bytes = await File.ReadAllBytesAsync(path, cancellationToken);
        if (bytes.Length > MaxBytes || (reference.HarnessSha256 is not null &&
            !Convert.ToHexString(SHA256.HashData(bytes)).Equals(reference.HarnessSha256, StringComparison.OrdinalIgnoreCase)))
            throw new ArgumentException("Attachment failed its integrity check.");
        // Harness normalizes uploaded images. The stored format can differ from the original upload name.
        if (reference.HarnessSha256 is not null && reference.Kind == "image")
        {
            var format = bytes.AsSpan().StartsWith(new byte[] { 0xff, 0xd8, 0xff }) ? ("image/jpeg", ".jpg") :
                bytes.AsSpan().StartsWith(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }) ? ("image/png", ".png") :
                bytes.Length >= 12 && bytes.AsSpan(0, 4).SequenceEqual("RIFF"u8) && bytes.AsSpan(8, 4).SequenceEqual("WEBP"u8) ? ("image/webp", ".webp") :
                throw new ArgumentException("The stored Harness image format is unsupported.");
            contentType = format.Item1;
            name = Path.ChangeExtension(name, format.Item2);
        }
        return new(name, contentType, bytes);
    }

    private string Root(HarnessAccess grant, string kind) => Path.Combine(Path.GetFullPath(harnessOptions.Value.DataDirectory, environment.ContentRootPath),
        grant.Owner.TenantId.ToString(), grant.Owner.UserId.ToString(), "home", "attachments", "v1", kind == "image" ? "objects" : "file-objects");
    private static bool ValidDigest(string? value) => value is { Length: 64 } && value.All(x => x is >= '0' and <= '9' or >= 'a' and <= 'f');
    private static bool HasLink(string path)
    {
        for (FileSystemInfo? item = Directory.Exists(path) ? new DirectoryInfo(path) : new FileInfo(path); item is not null; item = new DirectoryInfo(item.FullName).Parent)
            if (item.Exists && (item.Attributes & FileAttributes.ReparsePoint) != 0) return true;
        return false;
    }
}
