using System.Net.Http.Headers;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using API.Data;
using API.Models;
using Json.Schema;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace API.Presentation.Mcp;

public sealed record ApplicationActionResult(Guid ExecutionId, string Action, string Status, int? HttpStatus,
    JsonNode? Result, string Message);

public sealed class ApplicationActionExecutor(ApplicationActionRegistry registry, AppDbContext db,
    IHttpContextAccessor accessor, IAuthorizationService authorization, IHttpClientFactory clients,
    IOptions<PristaMcpOptions> options, McpAttachments attachments, ExecutionReceiptProtection receipts)
{
    public async Task<ApplicationActionResult> Execute(string actionName, Guid executionId, JsonElement input, CancellationToken cancellationToken)
    {
        if (executionId == Guid.Empty) throw new ArgumentException("Provide a new non-empty executionId for each requested action, and reuse it only to recover the same execution.");
        if (input.GetRawText().Length > 131072) throw new ArgumentException("Action inputs exceed the 128 KiB limit. Use owned attachment references for files.");
        var context = accessor.HttpContext ?? throw new UnauthorizedAccessException();
        var action = registry.All().SingleOrDefault(x => x.Name == actionName) ?? throw new ArgumentException("Unknown application action. Discover and inspect actions first.");
        if (!await registry.IsAllowed(action, context.User, authorization)) throw new UnauthorizedAccessException("This action is not permitted for your account.");
        var schema = JsonSchema.FromText(action.InputSchema.ToJsonString());
        if (!schema.Evaluate(input).IsValid) throw new ArgumentException("Action inputs do not match the inspected input schema. Supply the required path/query/body/form fields with their declared types.");
        var tenantId = (int)context.Items["PristaMcpTenant"]!;
        var userId = long.Parse(context.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? context.User.FindFirstValue("sub")!);
        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(actionName + "\n" + Canonical(input))));
        var existing = await db.ApplicationActionExecutions.AsNoTracking().SingleOrDefaultAsync(x => x.TenantId == tenantId && x.UserId == userId && x.ExecutionId == executionId, cancellationToken);
        if (existing is not null) return Replay(existing, hash);

        // Build/validate files and routes before reserving an execution; no external effects yet.
        using var request = await BuildRequest(action, input, tenantId, userId, context, cancellationToken);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", (string)context.Items[McpIdentityMiddleware.TokenItem]!);
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        request.Headers.Add("X-Correlation-ID", executionId.ToString());
        var row = new ApplicationActionExecution { TenantId = tenantId, UserId = userId, ExecutionId = executionId,
            ActionName = actionName, InputHash = hash, StartedAtUtc = DateTime.UtcNow };
        db.ApplicationActionExecutions.Add(row);
        try { await db.SaveChangesAsync(cancellationToken); }
        catch (DbUpdateException)
        {
            db.Entry(row).State = EntityState.Detached;
            existing = await db.ApplicationActionExecutions.AsNoTracking().SingleOrDefaultAsync(x => x.TenantId == tenantId && x.UserId == userId && x.ExecutionId == executionId, cancellationToken);
            if (existing is null) throw;
            return Replay(existing, hash);
        }

        var dispatched = false;
        ApplicationActionResult result;
        try
        {
            cancellationToken.ThrowIfCancellationRequested();
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            timeout.CancelAfter(TimeSpan.FromSeconds(Math.Clamp(options.Value.TimeoutSeconds, 5, 120)));
            var client = clients.CreateClient("ApplicationMcp");
            dispatched = true;
            using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, timeout.Token);
            row.HttpStatus = (int)response.StatusCode;
            // A 5xx response can follow a committed write. Do not label that as a safely retryable failure.
            row.Status = response.IsSuccessStatusCode ? "completed" : row.HttpStatus >= 500 && action.Method != "GET" ? "indeterminate" : "failed";
            JsonNode? body = null;
            if (response.Content.Headers.ContentType?.MediaType?.Contains("json", StringComparison.OrdinalIgnoreCase) == true)
            {
                await using var stream = await response.Content.ReadAsStreamAsync(timeout.Token);
                using var buffer = new MemoryStream();
                var bytes = new byte[8192]; int read;
                while ((read = await stream.ReadAsync(bytes, timeout.Token)) > 0)
                {
                    if (buffer.Length + read > options.Value.MaxResultBytes)
                    { body = new JsonObject { ["notice"] = "Result exceeds the chat size limit. Use the application page or a narrower query to inspect records." }; break; }
                    buffer.Write(bytes, 0, read);
                }
                if (body is null && buffer.Length > 0) body = Sanitize(JsonNode.Parse(buffer.ToArray()));
            }
            else if (response.Content.Headers.ContentLength > 0)
                body = new JsonObject { ["notice"] = "Non-JSON response omitted from chat.", ["contentType"] = response.Content.Headers.ContentType?.MediaType };
            result = new(executionId, actionName, row.Status, row.HttpStatus, body,
                row.Status == "completed" ? "Application confirmed success." : row.Status == "indeterminate" ?
                "The application returned an error after dispatch. Changes may have occurred. Inspect current state before requesting any further write." :
                "Application rejected the action. Stop dependent steps and report any previously completed changes.");
        }
        catch (Exception exception) when (exception is HttpRequestException or OperationCanceledException or JsonException or IOException)
        {
            row.Status = dispatched ? "indeterminate" : "cancelled";
            result = new(executionId, actionName, row.Status, row.HttpStatus, null,
                dispatched ? "No confirmed result was received. Changes may have occurred. Do not repeat this write; inspect current state first." : "Cancelled before dispatch.");
        }
        row.ResultJson = receipts.Seal(row, JsonSerializer.Serialize(result));
        row.CompletedAtUtc = DateTime.UtcNow;
        // Persist even after the caller cancels; a missing completion must never cause a replayed write.
        using var persistenceTimeout = new CancellationTokenSource(TimeSpan.FromSeconds(10));
        await db.SaveChangesAsync(persistenceTimeout.Token);
        return result;
    }

    private ApplicationActionResult Replay(ApplicationActionExecution row, string hash)
    {
        if (row.InputHash != hash) throw new ArgumentException("This executionId was already used with different inputs. It cannot be reused for another action.");
        return row.Status == "running" ? new(row.ExecutionId, row.ActionName, "indeterminate", row.HttpStatus, null,
            "This execution was already reserved and may still be running, or was interrupted. It will not be dispatched again. Inspect current state before requesting another write.") :
            JsonSerializer.Deserialize<ApplicationActionResult>(receipts.Read(row))!;
    }

    private async Task<HttpRequestMessage> BuildRequest(ApplicationAction action, JsonElement input, int tenantId, long userId, HttpContext context, CancellationToken cancellationToken)
    {
        var path = ApplicationActionRegistry.BindPath(action.Route, input);
        var query = new List<KeyValuePair<string, string?>>();
        if (input.TryGetProperty("query", out var values)) foreach (var value in values.EnumerateObject())
        {
            foreach (var item in value.Value.ValueKind == JsonValueKind.Array ? value.Value.EnumerateArray().ToArray() : new[] { value.Value })
                query.Add(new(value.Name, Scalar(item)));
        }
        var uri = new Uri(options.Value.InternalOrigin(), path + QueryString.Create(query));
        if (uri.Scheme != options.Value.InternalOrigin().Scheme || uri.UserInfo.Length != 0 || uri.Authority != options.Value.InternalOrigin().Authority || !uri.AbsolutePath.StartsWith("/api/", StringComparison.Ordinal)) throw new ArgumentException("Invalid application action route.");
        var request = new HttpRequestMessage(new HttpMethod(action.Method), uri);
        if (input.TryGetProperty("headers", out var headers))
            foreach (var header in headers.EnumerateObject())
            {
                if (header.Name.Equals("Authorization", StringComparison.OrdinalIgnoreCase) || header.Name.Equals("Cookie", StringComparison.OrdinalIgnoreCase) ||
                    header.Name.Equals("Host", StringComparison.OrdinalIgnoreCase)) throw new ArgumentException("Application identity headers cannot be overridden.");
                request.Headers.Add(header.Name, Scalar(header.Value));
            }
        if (input.TryGetProperty("body", out var body)) request.Content = new StringContent(body.GetRawText(), Encoding.UTF8, "application/json");
        if (input.TryGetProperty("form", out var form))
        {
            var multipart = new MultipartFormDataContent();
            request.Content = multipart;
            try
            {
                foreach (var field in form.EnumerateObject())
                {
                    var parameter = action.Endpoint.ParameterDescriptions.Single(x => x.Name == field.Name && (x.Source == BindingSource.Form || x.Source == BindingSource.FormFile));
                    if (!ApplicationActionRegistry.IsFile(parameter.Type)) { multipart.Add(new StringContent(Scalar(field.Value)), field.Name); continue; }
                    foreach (var reference in field.Value.ValueKind == JsonValueKind.Array ? field.Value.EnumerateArray().ToArray() : new[] { field.Value })
                    {
                        var file = await attachments.Read(reference, cancellationToken);
                        var content = new ByteArrayContent(file.Bytes);
                        content.Headers.ContentType = new MediaTypeHeaderValue(file.ContentType);
                        multipart.Add(content, field.Name, file.Name);
                    }
                }
            }
            catch { request.Dispose(); throw; }
        }
        return request;
    }

    private static string Scalar(JsonElement item) => item.ValueKind == JsonValueKind.String ? item.GetString()! : item.GetRawText();
    private static string Canonical(JsonElement value) => value.ValueKind switch
    {
        JsonValueKind.Object => "{" + string.Join(',', value.EnumerateObject().OrderBy(x => x.Name, StringComparer.Ordinal).Select(x => JsonSerializer.Serialize(x.Name) + ":" + Canonical(x.Value))) + "}",
        JsonValueKind.Array => "[" + string.Join(',', value.EnumerateArray().Select(Canonical)) + "]",
        _ => value.GetRawText()
    };

    public static JsonNode? Sanitize(JsonNode? node)
    {
        if (node is JsonObject obj)
            foreach (var key in obj.Select(x => x.Key).ToArray())
            {
                if (Sensitive(key)) obj[key] = "[redacted]";
                else obj[key] = Sanitize(obj[key]?.DeepClone());
            }
        else if (node is JsonArray array)
            for (var i = 0; i < array.Count; i++) array[i] = Sanitize(array[i]?.DeepClone());
        else if (node is JsonValue scalar && scalar.TryGetValue<string>(out var text))
        {
            if (text.StartsWith("data:", StringComparison.OrdinalIgnoreCase) || text.Length > 16000) return JsonValue.Create("[content omitted]");
            if (Uri.TryCreate(text, UriKind.Absolute, out var uri) && (uri.Query.Length > 0 || uri.Fragment.Length > 0 || uri.UserInfo.Length > 0))
                return JsonValue.Create(uri.UserInfo.Length > 0 ? "[redacted]" : uri.GetLeftPart(UriPartial.Path));
        }
        return node;
    }
    private static bool Sensitive(string key)
    {
        key = new string(key.Where(char.IsLetterOrDigit).ToArray());
        return new[] { "password", "secret", "token", "credential", "privatekey", "publickey", "cipher", "base64", "imagedata", "photo", "filedata", "filecontent", "dataurl", "authorization", "cookie", "apikey", "licensekey", "keysecret", "connectionstring", "sessiongrant", "ticket" }.Any(x => key.Contains(x, StringComparison.OrdinalIgnoreCase));
    }
}
