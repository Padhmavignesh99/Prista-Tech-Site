using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using Prista.Tasks;

namespace API.Presentation.Mcp;

internal sealed record McpTaskFile(PristaTaskAttachment Metadata, byte[] Bytes);

/// <summary>Optional shared-contract file transport, selected only by an inspected schema marker.</summary>
internal static class McpTaskFiles
{
    private const int MaxBytes = 32 * 1024 * 1024;

    public static async Task<IReadOnlyList<McpTaskFile>> Read(PristaTaskAction action, JsonElement input, McpAttachments attachments, CancellationToken ct)
    {
        var files = new List<McpTaskFile>();
        if (!action.InputSchema.TryGetProperty("properties", out var properties) || properties.ValueKind != JsonValueKind.Object) return files;
        foreach (var property in properties.EnumerateObject())
        {
            if (property.Value.ValueKind != JsonValueKind.Object || !property.Value.TryGetProperty("x-prista-attachment", out var marker) || marker.ValueKind != JsonValueKind.True) continue;
            if (!System.Text.RegularExpressions.Regex.IsMatch(property.Name, "^[A-Za-z][A-Za-z0-9_]{0,63}$") || property.Name is "request" or "attachments")
                throw new InvalidOperationException("The app advertised an invalid attachment field name.");
            if (!input.TryGetProperty(property.Name, out var reference)) continue;
            if (files.Count >= 4) throw new ArgumentException("An operation accepts at most four file references.");
            var limit = MaxBytes;
            if (property.Value.TryGetProperty("x-prista-max-bytes", out var maximum) &&
                (maximum.ValueKind != JsonValueKind.Number || !maximum.TryGetInt32(out limit) || limit is < 1 or > MaxBytes))
                throw new InvalidOperationException("The app advertised an invalid attachment size limit.");
            var file = await attachments.Read(reference, ct);
            if (file.Bytes.Length > limit || files.Sum(item => item.Bytes.Length) + file.Bytes.Length > MaxBytes)
                throw new ArgumentException("The attachment exceeds the inspected action's file-size limit.");
            if (file.Name.Length is < 1 or > 255 || file.Name.Any(char.IsControl) ||
                !MediaTypeHeaderValue.TryParse(file.ContentType, out var media) || string.IsNullOrEmpty(media.MediaType))
                throw new ArgumentException("The attachment has an invalid file name or content type.");
            var contentType = media.MediaType.ToLowerInvariant();
            if (property.Value.TryGetProperty("x-prista-media-types", out var allowed))
            {
                if (allowed.ValueKind != JsonValueKind.Array || allowed.GetArrayLength() is < 1 or > 16 ||
                    allowed.EnumerateArray().Any(value => value.ValueKind != JsonValueKind.String))
                    throw new InvalidOperationException("The app advertised invalid attachment media types.");
                if (!allowed.EnumerateArray().Any(value => string.Equals(value.GetString(), contentType, StringComparison.OrdinalIgnoreCase)))
                    throw new ArgumentException("The attachment's content type is not accepted by the inspected action.");
            }
            files.Add(new(new(property.Name, file.Name, contentType, file.Bytes.Length,
                Convert.ToHexString(SHA256.HashData(file.Bytes)).ToLowerInvariant()), file.Bytes));
        }
        return files;
    }

    public static JsonElement HashInput(JsonElement input, IReadOnlyList<McpTaskFile> files) => files.Count == 0 ? input :
        JsonSerializer.SerializeToElement(new { input, attachments = files.Select(file => file.Metadata) }, PristaTaskProtocol.Json);

    public static HttpContent Content(object request, IReadOnlyList<McpTaskFile> files)
    {
        if (files.Count == 0) return JsonContent.Create(request);
        var form = new MultipartFormDataContent();
        form.Add(JsonContent.Create(request), "request");
        form.Add(JsonContent.Create(files.Select(file => file.Metadata)), "attachments");
        foreach (var file in files)
        {
            var content = new ByteArrayContent(file.Bytes);
            content.Headers.ContentType = new MediaTypeHeaderValue(file.Metadata.ContentType);
            form.Add(content, file.Metadata.Field, file.Metadata.Name);
        }
        return form;
    }
}
