using System.Collections.Concurrent;
using System.Security.Claims;
using System.Text.Json;
using API.Data;
using API.DTOs;
using API.Models;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace API.Controllers;

[ApiController, Authorize, Route("api/chat-brain")]
public sealed class ChatBrainController(
    AppDbContext db,
    IChatBrainGateway gateway,
    IOptions<ChatBrainGatewayOptions> gatewayOptions,
    ILogger<ChatBrainController> logger) : ControllerBase
{
    private readonly DatabaseObjectStore _objects = new(db);
    private static readonly ConcurrentDictionary<long, ConcurrentQueue<DateTime>> RequestWindows = new();
    private static readonly ConcurrentDictionary<long, byte> ActiveGenerations = new();
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);
    private readonly ChatBrainGatewayOptions _options = gatewayOptions.Value;
    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".png", ".jpg", ".jpeg", ".webp", ".gif", ".pdf", ".txt", ".md", ".json", ".csv", ".tsv", ".html", ".xml",
        ".doc", ".docx", ".rtf", ".odt", ".ppt", ".pptx", ".xls", ".xlsx", ".cs", ".ts", ".js", ".css", ".py", ".java"
    };

    [HttpGet("status")]
    public ActionResult<ChatBrainStatusDto> Status()
    {
        var models = AllowedModels().Select(id => new ChatBrainModelDto(
            id,
            Contains(_options.ImageCapableModels, id),
            Contains(_options.FileCapableModels, id),
            _options.WebSearchEnabled && Contains(_options.WebSearchModels, id),
            _options.ImageGenerationEnabled && Contains(_options.ImageGenerationModels, id))).ToArray();
        return Ok(new ChatBrainStatusDto(gateway.IsEnabled, DefaultModel(models), models, _options.WebSearchEnabled, _options.ImageGenerationEnabled,
            Math.Clamp(_options.MaxPromptCharacters, 1_000, 100_000), Math.Clamp(_options.MaxAttachments, 1, 10), Math.Clamp(_options.MaxAttachmentBytes, 1_048_576, 50L * 1024 * 1024)));
    }

    [HttpGet("threads")]
    public async Task<ActionResult<IEnumerable<ChatBrainThreadDto>>> GetThreads([FromQuery] string? search = null, CancellationToken cancellationToken = default)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var query = db.ChatBrainThreads.AsNoTracking().Where(x => x.TenantId == user.TenantId && x.UserId == user.UserId);
        var term = search?.Trim();
        if (!string.IsNullOrWhiteSpace(term)) query = query.Where(x => x.Title.Contains(term));
        var threads = await query.OrderByDescending(x => x.UpdatedAtUtc).Take(200)
            .Select(x => new { Thread = x, Preview = x.Messages.OrderByDescending(m => m.ChatBrainMessageId).Select(m => m.Content).FirstOrDefault() })
            .ToListAsync(cancellationToken);
        return Ok(threads.Select(x => ToThreadDto(x.Thread, x.Preview)));
    }

    [HttpPost("threads")]
    public async Task<ActionResult<ChatBrainThreadDto>> CreateThread(CreateChatBrainThreadRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var model = NormalizeModel(request.ModelId);
        if (model is null) return BadRequest("Choose an allowed Chat Brain model.");
        var now = DateTime.UtcNow;
        var thread = new ChatBrainThread { TenantId = user.TenantId, UserId = user.UserId, Title = "New chat", ModelId = model, CreatedAtUtc = now, UpdatedAtUtc = now };
        db.ChatBrainThreads.Add(thread); await db.SaveChangesAsync(cancellationToken);
        return CreatedAtAction(nameof(GetMessages), new { threadId = thread.ChatBrainThreadId }, ToThreadDto(thread));
    }

    [HttpPatch("threads/{threadId:long}")]
    public async Task<ActionResult<ChatBrainThreadDto>> UpdateThread(long threadId, UpdateChatBrainThreadRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var thread = await OwnedThread(user, threadId, cancellationToken); if (thread is null) return NotFound();
        if (request.Title is not null)
        {
            var title = request.Title.Trim(); if (title.Length is < 1 or > 160) return BadRequest("Thread titles must be between 1 and 160 characters.");
            thread.Title = title;
        }
        if (request.ModelId is not null)
        {
            var model = NormalizeModel(request.ModelId); if (model is null) return BadRequest("Choose an allowed Chat Brain model.");
            thread.ModelId = model;
        }
        thread.UpdatedAtUtc = DateTime.UtcNow; await db.SaveChangesAsync(cancellationToken);
        return Ok(ToThreadDto(thread));
    }

    [HttpDelete("threads/{threadId:long}")]
    public async Task<IActionResult> DeleteThread(long threadId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var thread = await db.ChatBrainThreads.Include(x => x.Attachments).FirstOrDefaultAsync(x => x.ChatBrainThreadId == threadId && x.TenantId == user.TenantId && x.UserId == user.UserId, cancellationToken);
        if (thread is null) return NotFound();
        var files = thread.Attachments.Select(x => $"{threadId}/{x.StoredName}").ToArray();
        db.ChatBrainThreads.Remove(thread); await db.SaveChangesAsync(cancellationToken);
        foreach (var key in files) await _objects.DeleteAsync(DatabaseObjectStore.Brain(user.TenantId, user.UserId), key, cancellationToken);
        return NoContent();
    }

    [HttpGet("threads/{threadId:long}/messages")]
    public async Task<ActionResult<ChatBrainMessagePageDto>> GetMessages(long threadId, [FromQuery] long? beforeId = null, [FromQuery] int pageSize = 50, CancellationToken cancellationToken = default)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (await OwnedThread(user, threadId, cancellationToken) is null) return NotFound();
        var query = db.ChatBrainMessages.AsNoTracking().Include(x => x.Attachments).Include(x => x.Feedback)
            .Where(x => x.ChatBrainThreadId == threadId);
        if (beforeId.HasValue) query = query.Where(x => x.ChatBrainMessageId < beforeId.Value);
        var items = await query.OrderByDescending(x => x.ChatBrainMessageId).Take(Math.Clamp(pageSize, 1, 100)).ToListAsync(cancellationToken);
        items.Reverse();
        return Ok(new ChatBrainMessagePageDto(items.Select(x => ToMessageDto(x, user.UserId)).ToArray(), items.Count == Math.Clamp(pageSize, 1, 100) ? items[0].ChatBrainMessageId : null));
    }

    [HttpPost("threads/{threadId:long}/attachments")]
    [RequestSizeLimit(52L * 1024 * 1024)]
    public async Task<ActionResult<IEnumerable<ChatBrainAttachmentDto>>> UploadAttachments(long threadId, [FromForm] List<IFormFile> files, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var thread = await OwnedThread(user, threadId, cancellationToken); if (thread is null) return NotFound();
        if (files.Count is < 1 || files.Count > Math.Clamp(_options.MaxAttachments, 1, 10)) return BadRequest("Choose between one and five files.");
        var maxBytes = Math.Clamp(_options.MaxAttachmentBytes, 1_048_576, 50L * 1024 * 1024);
        if (files.Any(x => x.Length <= 0 || x.Length > maxBytes) || files.Sum(x => x.Length) > maxBytes) return BadRequest($"Attachments must be no more than {maxBytes / 1024 / 1024} MB combined.");
        foreach (var file in files)
        {
            var name = Path.GetFileName(file.FileName); var extension = Path.GetExtension(name);
            if (string.IsNullOrWhiteSpace(name) || !AllowedExtensions.Contains(extension)) return BadRequest($"{name} is not a supported Chat Brain attachment.");
            await using var source = file.OpenReadStream();
            if (!await HasValidSignature(source, extension, cancellationToken)) return BadRequest($"{name} does not match its file type.");
        }
        await using var transaction = db.Database.IsRelational() ? await db.Database.BeginTransactionAsync(cancellationToken) : null;
        var saved = new List<ChatBrainAttachment>(); var writtenKeys = new List<string>();
        try
        {
            foreach (var file in files)
            {
                var originalName = Path.GetFileName(file.FileName); var extension = Path.GetExtension(originalName);
                await using var source = file.OpenReadStream();
                var storedName = $"{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
                var key = $"{threadId}/{storedName}";
                await using var output = new MemoryStream();
                await source.CopyToAsync(output, cancellationToken);
                await _objects.PutAsync(DatabaseObjectStore.Brain(user.TenantId, user.UserId), key, output.ToArray(), cancellationToken);
                writtenKeys.Add(key);
                saved.Add(new ChatBrainAttachment { ChatBrainThreadId = threadId, OriginalName = originalName[..Math.Min(260, originalName.Length)], StoredName = storedName, ContentType = NormalizeContentType(file.ContentType, extension), SizeBytes = file.Length, CreatedAtUtc = DateTime.UtcNow });
            }
            db.ChatBrainAttachments.AddRange(saved); thread.UpdatedAtUtc = DateTime.UtcNow; await db.SaveChangesAsync(cancellationToken);
            if (transaction is not null) await transaction.CommitAsync(cancellationToken);
            return Ok(saved.Select(ToAttachmentDto));
        }
        catch
        {
            if (transaction is null)
            {
                foreach (var attachment in saved) db.Entry(attachment).State = EntityState.Detached;
                foreach (var key in writtenKeys) await _objects.DeleteAsync(DatabaseObjectStore.Brain(user.TenantId, user.UserId), key, CancellationToken.None);
            }
            throw;
        }
    }

    [HttpGet("attachments/{attachmentId:long}")]
    public async Task<IActionResult> DownloadAttachment(long attachmentId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var attachment = await db.ChatBrainAttachments.AsNoTracking().Include(x => x.Thread)
            .FirstOrDefaultAsync(x => x.ChatBrainAttachmentId == attachmentId && x.Thread.TenantId == user.TenantId && x.Thread.UserId == user.UserId, cancellationToken);
        if (attachment is null) return NotFound();
        var bytes = await _objects.ReadAsync(DatabaseObjectStore.Brain(user.TenantId, user.UserId), $"{attachment.ChatBrainThreadId}/{attachment.StoredName}", cancellationToken);
        if (bytes is null) return NotFound();
        Response.Headers.Append("X-Content-Type-Options", "nosniff");
        Response.Headers.Append("Content-Security-Policy", "sandbox; default-src 'none'");
        Response.Headers.ContentDisposition = $"inline; filename*=UTF-8''{Uri.EscapeDataString(attachment.OriginalName)}";
        return File(bytes, attachment.ContentType, enableRangeProcessing: true);
    }

    [HttpPost("threads/{threadId:long}/responses")]
    public async Task<IActionResult> CreateResponse(long threadId, CreateChatBrainResponseRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var thread = await OwnedThread(user, threadId, cancellationToken); if (thread is null) return NotFound();
        if (!gateway.IsEnabled) return StatusCode(StatusCodes.Status503ServiceUnavailable, "Chat Brain has not been configured by an administrator.");
        var prompt = request.Prompt?.Trim() ?? string.Empty;
        if (prompt.Length is < 1 || prompt.Length > Math.Clamp(_options.MaxPromptCharacters, 1_000, 100_000)) return BadRequest("Enter a prompt within the configured Chat Brain limit.");
        var model = NormalizeModel(request.ModelId ?? thread.ModelId); if (model is null) return BadRequest("Choose an allowed Chat Brain model.");
        if (request.WebSearch && (!_options.WebSearchEnabled || !Contains(_options.WebSearchModels, model))) return BadRequest("Web search is unavailable for this model.");
        var attachmentIds = (request.AttachmentIds ?? []).Distinct().ToArray();
        if (attachmentIds.Length > Math.Clamp(_options.MaxAttachments, 1, 10)) return BadRequest("Too many attachments were selected.");
        var attachments = attachmentIds.Length == 0 ? [] : await db.ChatBrainAttachments.Where(x => attachmentIds.Contains(x.ChatBrainAttachmentId) && x.ChatBrainThreadId == threadId && x.ChatBrainMessageId == null).ToListAsync(cancellationToken);
        if (attachments.Count != attachmentIds.Length) return BadRequest("One or more attachments are unavailable.");
        var hasImages = attachments.Any(x => x.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase));
        var hasDocuments = attachments.Any(x => !x.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase));
        if (hasImages && !Contains(_options.ImageCapableModels, model)) return BadRequest("The selected model does not support image inputs.");
        if (hasDocuments && !Contains(_options.FileCapableModels, model)) return BadRequest("The selected model does not support document inputs.");
        if (!TryBeginGeneration(user.UserId, out var limitError)) return StatusCode(StatusCodes.Status429TooManyRequests, limitError);

        try
        {
            var now = DateTime.UtcNow;
            var userMessage = new ChatBrainMessage { ChatBrainThreadId = threadId, Role = "user", Content = prompt, Status = "completed", ModelId = model, UsedWebSearch = request.WebSearch, CreatedAtUtc = now, CompletedAtUtc = now };
            db.ChatBrainMessages.Add(userMessage); await db.SaveChangesAsync(cancellationToken);
            foreach (var attachment in attachments) attachment.ChatBrainMessageId = userMessage.ChatBrainMessageId;
            if (thread.Title == "New chat") thread.Title = CreateTitle(prompt);
            thread.ModelId = model; thread.UpdatedAtUtc = now; await db.SaveChangesAsync(cancellationToken);
            return await StreamAssistant(user, thread, userMessage, request.WebSearch, model, 1, cancellationToken);
        }
        catch { ActiveGenerations.TryRemove(user.UserId, out _); throw; }
    }

    [HttpPost("messages/{messageId:long}/regenerate")]
    public async Task<IActionResult> Regenerate(long messageId, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        var assistant = await db.ChatBrainMessages.Include(x => x.Thread).FirstOrDefaultAsync(x => x.ChatBrainMessageId == messageId && x.Role == "assistant" && x.Thread.TenantId == user.TenantId && x.Thread.UserId == user.UserId, cancellationToken);
        if (assistant?.ParentUserMessageId is null) return NotFound();
        var parent = await db.ChatBrainMessages.FirstAsync(x => x.ChatBrainMessageId == assistant.ParentUserMessageId.Value, cancellationToken);
        var model = NormalizeModel(assistant.ModelId ?? assistant.Thread.ModelId); if (model is null) return BadRequest("Choose an available model before regenerating.");
        if (!gateway.IsEnabled) return StatusCode(StatusCodes.Status503ServiceUnavailable, "Chat Brain has not been configured by an administrator.");
        var variant = await db.ChatBrainMessages.Where(x => x.ParentUserMessageId == parent.ChatBrainMessageId && x.Role == "assistant").MaxAsync(x => (int?)x.VariantIndex, cancellationToken) ?? 0;
        if (!TryBeginGeneration(user.UserId, out var limitError)) return StatusCode(StatusCodes.Status429TooManyRequests, limitError);
        try { return await StreamAssistant(user, assistant.Thread, parent, assistant.UsedWebSearch, model, variant + 1, cancellationToken); }
        catch { ActiveGenerations.TryRemove(user.UserId, out _); throw; }
    }

    [HttpPut("messages/{messageId:long}/feedback")]
    public async Task<IActionResult> SaveFeedback(long messageId, ChatBrainFeedbackRequest request, CancellationToken cancellationToken)
    {
        var user = await CurrentUser(cancellationToken); if (user is null) return Unauthorized();
        if (request.Rating is not (-1 or 1) || (request.Comment?.Length ?? 0) > 1000) return BadRequest("Choose helpful or not helpful feedback.");
        var accessible = await db.ChatBrainMessages.AnyAsync(x => x.ChatBrainMessageId == messageId && x.Role == "assistant" && x.Thread.TenantId == user.TenantId && x.Thread.UserId == user.UserId, cancellationToken);
        if (!accessible) return NotFound();
        var feedback = await db.ChatBrainFeedback.FirstOrDefaultAsync(x => x.ChatBrainMessageId == messageId && x.UserId == user.UserId, cancellationToken);
        if (feedback is null) { feedback = new ChatBrainFeedback { ChatBrainMessageId = messageId, UserId = user.UserId, CreatedAtUtc = DateTime.UtcNow }; db.ChatBrainFeedback.Add(feedback); }
        feedback.Rating = request.Rating; feedback.Comment = request.Comment?.Trim(); feedback.CreatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken); return NoContent();
    }

    private async Task<IActionResult> StreamAssistant(TenantUser user, ChatBrainThread thread, ChatBrainMessage parent, bool webSearch, string model, int variant, CancellationToken cancellationToken)
    {
        var assistant = new ChatBrainMessage { ChatBrainThreadId = thread.ChatBrainThreadId, ParentUserMessageId = parent.ChatBrainMessageId, Role = "assistant", Status = "streaming", ModelId = model, UsedWebSearch = webSearch, VariantIndex = variant, CreatedAtUtc = DateTime.UtcNow };
        db.ChatBrainMessages.Add(assistant); await db.SaveChangesAsync(cancellationToken);
        Response.StatusCode = StatusCodes.Status200OK; Response.ContentType = "text/event-stream"; Response.Headers.CacheControl = "no-cache, no-store"; Response.Headers.Append("X-Accel-Buffering", "no");
        await WriteEvent("started", new { userMessageId = parent.ChatBrainMessageId, assistantMessageId = assistant.ChatBrainMessageId, variant }, cancellationToken);
        var content = new System.Text.StringBuilder(); var citations = new List<ChatBrainCitationDto>(); var imageIndex = 0;
        try
        {
            var context = await BuildContext(user, thread.ChatBrainThreadId, parent.ChatBrainMessageId, cancellationToken);
            var request = new ChatBrainGatewayRequest(model, context, webSearch, _options.ImageGenerationEnabled && Contains(_options.ImageGenerationModels, model), Math.Clamp(_options.MaxOutputTokens, 256, 32_000));
            await foreach (var item in gateway.StreamAsync(request, cancellationToken))
            {
                switch (item.Type)
                {
                    case "delta": content.Append(item.Text); await WriteEvent("delta", new { text = item.Text }, cancellationToken); break;
                    case "tool": await WriteEvent("tool", new { message = item.Text }, cancellationToken); break;
                    case "citation" when Uri.TryCreate(item.Url, UriKind.Absolute, out var uri) && uri.Scheme is "http" or "https":
                        if (!citations.Any(x => string.Equals(x.Url, item.Url, StringComparison.OrdinalIgnoreCase)))
                        {
                            var citation = new ChatBrainCitationDto(item.Url!, item.Title ?? item.Url!);
                            citations.Add(citation);
                            await WriteEvent("citation", citation, cancellationToken);
                        }
                        break;
                    case "image" when item.Image is { Length: > 0 } image:
                        var generated = await SaveGeneratedImage(user, thread.ChatBrainThreadId, assistant.ChatBrainMessageId, image, item.ImageContentType ?? "image/png", ++imageIndex, CancellationToken.None);
                        await WriteEvent("image", ToAttachmentDto(generated), cancellationToken); break;
                    case "completed": assistant.ProviderRequestId = item.RequestId; assistant.InputTokens = item.InputTokens; assistant.OutputTokens = item.OutputTokens; break;
                    case "error": throw new InvalidOperationException(item.Text ?? "The model could not complete this response.");
                }
            }
            assistant.Content = content.ToString(); assistant.CitationsJson = JsonSerializer.Serialize(citations, JsonOptions); assistant.Status = "completed"; assistant.CompletedAtUtc = DateTime.UtcNow; thread.UpdatedAtUtc = assistant.CompletedAtUtc.Value;
            await db.SaveChangesAsync(CancellationToken.None);
            await WriteEvent("completed", new { message = ToMessageDto(assistant, user.UserId) }, cancellationToken);
        }
        catch (OperationCanceledException)
        {
            assistant.Content = content.ToString(); assistant.CitationsJson = JsonSerializer.Serialize(citations, JsonOptions); assistant.Status = "cancelled"; assistant.CompletedAtUtc = DateTime.UtcNow;
            await SafeSave();
        }
        catch (Exception exception)
        {
            logger.LogWarning("Chat Brain response failed for thread {ThreadId}; provider request {ProviderRequestId}. Failure type {ErrorType}", thread.ChatBrainThreadId, assistant.ProviderRequestId, exception.GetType().Name);
            assistant.Content = content.ToString(); assistant.CitationsJson = JsonSerializer.Serialize(citations, JsonOptions); assistant.Status = "failed"; assistant.CompletedAtUtc = DateTime.UtcNow;
            await SafeSave();
            if (!HttpContext.RequestAborted.IsCancellationRequested) await WriteEvent("error", new { message = ProviderError(exception), assistantMessageId = assistant.ChatBrainMessageId }, CancellationToken.None);
        }
        finally { ActiveGenerations.TryRemove(user.UserId, out _); }
        return new EmptyResult();
    }

    private async Task<List<ChatBrainGatewayMessage>> BuildContext(TenantUser user, long threadId, long throughMessageId, CancellationToken cancellationToken)
    {
        var messages = await db.ChatBrainMessages.AsNoTracking().Include(x => x.Attachments)
            .Where(x => x.ChatBrainThreadId == threadId && x.ChatBrainMessageId <= throughMessageId && x.Status == "completed" && (x.Role == "user" || x.Role == "assistant"))
            .OrderByDescending(x => x.ChatBrainMessageId).Take(24).OrderBy(x => x.ChatBrainMessageId).ToListAsync(cancellationToken);
        var result = new List<ChatBrainGatewayMessage>(); long totalBytes = 0; var maxBytes = Math.Clamp(_options.MaxAttachmentBytes, 1_048_576, 50L * 1024 * 1024);
        foreach (var message in messages)
        {
            var files = new List<ChatBrainGatewayAttachment>();
            foreach (var attachment in message.Attachments.Take(Math.Clamp(_options.MaxAttachments, 1, 10)))
            {
                if (totalBytes + attachment.SizeBytes > maxBytes) continue;
                var bytes = await _objects.ReadAsync(DatabaseObjectStore.Brain(user.TenantId, user.UserId), $"{threadId}/{attachment.StoredName}", cancellationToken);
                if (bytes is null) continue;
                totalBytes += bytes.Length;
                files.Add(new ChatBrainGatewayAttachment(attachment.OriginalName, attachment.ContentType, bytes));
            }
            result.Add(new ChatBrainGatewayMessage(message.Role, message.Content, files));
        }
        return result;
    }

    private async Task<ChatBrainAttachment> SaveGeneratedImage(TenantUser user, long threadId, long messageId, byte[] content, string contentType, int index, CancellationToken cancellationToken)
    {
        if (content.Length > Math.Clamp(_options.MaxAttachmentBytes, 1_048_576, 50L * 1024 * 1024)) throw new InvalidOperationException("The generated image exceeded the configured file limit.");
        var extension = contentType == "image/webp" ? ".webp" : contentType == "image/jpeg" ? ".jpg" : ".png";
        var storedName = $"{Guid.NewGuid():N}{extension}";
        await _objects.PutAsync(DatabaseObjectStore.Brain(user.TenantId, user.UserId), $"{threadId}/{storedName}", content, cancellationToken);
        var attachment = new ChatBrainAttachment { ChatBrainThreadId = threadId, ChatBrainMessageId = messageId, OriginalName = $"chat-brain-image-{index}{extension}", StoredName = storedName, ContentType = contentType, SizeBytes = content.LongLength, IsGenerated = true, CreatedAtUtc = DateTime.UtcNow };
        db.ChatBrainAttachments.Add(attachment); await db.SaveChangesAsync(cancellationToken); return attachment;
    }

    private async Task WriteEvent(string eventName, object value, CancellationToken cancellationToken)
    {
        await Response.WriteAsync($"event: {eventName}\ndata: {JsonSerializer.Serialize(value, JsonOptions)}\n\n", cancellationToken);
        await Response.Body.FlushAsync(cancellationToken);
    }

    private bool TryBeginGeneration(long userId, out string error)
    {
        error = string.Empty;
        var queue = RequestWindows.GetOrAdd(userId, _ => new ConcurrentQueue<DateTime>()); var cutoff = DateTime.UtcNow.AddHours(-1);
        while (queue.TryPeek(out var timestamp) && timestamp < cutoff) queue.TryDequeue(out _);
        if (queue.Count >= Math.Clamp(_options.RequestsPerHour, 1, 1000)) { error = "Your Chat Brain hourly request limit has been reached."; return false; }
        if (!ActiveGenerations.TryAdd(userId, 0)) { error = "Finish or stop the current Chat Brain response before starting another."; return false; }
        queue.Enqueue(DateTime.UtcNow); return true;
    }

    private string[] AllowedModels() => (_options.AllowedModels ?? []).Select(x => x.Trim()).Where(x => x.Length > 0).Distinct(StringComparer.Ordinal).ToArray();
    private string? NormalizeModel(string? value) => AllowedModels().FirstOrDefault(x => string.Equals(x, value?.Trim(), StringComparison.Ordinal)) ?? (string.IsNullOrWhiteSpace(value) ? DefaultModel() : null);
    private string? DefaultModel(IEnumerable<ChatBrainModelDto>? models = null) => (models?.Select(x => x.Id) ?? AllowedModels()).FirstOrDefault(x => x == _options.DefaultModel) ?? (models?.Select(x => x.Id) ?? AllowedModels()).FirstOrDefault();
    private static bool Contains(IEnumerable<string>? values, string value) => values?.Contains(value, StringComparer.Ordinal) == true;
    private static string CreateTitle(string prompt) { var clean = string.Join(' ', prompt.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries)); return clean[..Math.Min(60, clean.Length)]; }
    private static string ProviderError(Exception exception) => exception is HttpRequestException ? "The DeepSeek service is unavailable. Try again shortly." : exception.Message.StartsWith("DeepSeek", StringComparison.Ordinal) || exception.Message.StartsWith("Chat Brain", StringComparison.Ordinal) ? exception.Message : "Chat Brain could not complete this response.";
    private async Task SafeSave() { try { await db.SaveChangesAsync(CancellationToken.None); } catch (Exception exception) { logger.LogError("Unable to persist the final Chat Brain response state. Failure type {ErrorType}", exception.GetType().Name); } }

    private static ChatBrainThreadDto ToThreadDto(ChatBrainThread thread, string? preview = null) => new(thread.ChatBrainThreadId, thread.Title, thread.ModelId, thread.CreatedAtUtc, thread.UpdatedAtUtc, preview);
    private static ChatBrainAttachmentDto ToAttachmentDto(ChatBrainAttachment attachment) => new(attachment.ChatBrainAttachmentId, attachment.ChatBrainThreadId, attachment.ChatBrainMessageId, attachment.OriginalName, attachment.ContentType, attachment.SizeBytes, attachment.IsGenerated, $"/api/chat-brain/attachments/{attachment.ChatBrainAttachmentId}", attachment.CreatedAtUtc);
    private static ChatBrainMessageDto ToMessageDto(ChatBrainMessage message, long userId)
    {
        var citations = Array.Empty<ChatBrainCitationDto>();
        if (!string.IsNullOrWhiteSpace(message.CitationsJson)) try { citations = JsonSerializer.Deserialize<ChatBrainCitationDto[]>(message.CitationsJson, JsonOptions) ?? []; } catch (JsonException) { }
        return new(message.ChatBrainMessageId, message.ChatBrainThreadId, message.ParentUserMessageId, message.Role, message.Content, message.Status, message.ModelId, message.UsedWebSearch, citations, message.Attachments.Select(ToAttachmentDto).ToArray(), message.InputTokens, message.OutputTokens, message.VariantIndex, message.Feedback.FirstOrDefault(x => x.UserId == userId)?.Rating, message.CreatedAtUtc, message.CompletedAtUtc);
    }

    private async Task<TenantUser?> CurrentUser(CancellationToken cancellationToken)
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return long.TryParse(id, out var userId) ? await db.TenantUsers.FirstOrDefaultAsync(x => x.UserId == userId && x.IsActive != false, cancellationToken) : null;
    }
    private Task<ChatBrainThread?> OwnedThread(TenantUser user, long threadId, CancellationToken cancellationToken) => db.ChatBrainThreads.FirstOrDefaultAsync(x => x.ChatBrainThreadId == threadId && x.TenantId == user.TenantId && x.UserId == user.UserId, cancellationToken);

    private static string NormalizeContentType(string contentType, string extension) => extension.ToLowerInvariant() switch
    {
        ".png" => "image/png", ".jpg" or ".jpeg" => "image/jpeg", ".webp" => "image/webp", ".gif" => "image/gif", ".pdf" => "application/pdf",
        ".txt" or ".md" or ".cs" or ".ts" or ".js" or ".css" or ".py" or ".java" => "text/plain", ".json" => "application/json", ".csv" => "text/csv",
        ".docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".pptx" => "application/vnd.openxmlformats-officedocument.presentationml.presentation", ".xlsx" => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        _ => string.IsNullOrWhiteSpace(contentType) ? "application/octet-stream" : contentType[..Math.Min(160, contentType.Length)]
    };

    private static async Task<bool> HasValidSignature(Stream stream, string extension, CancellationToken cancellationToken)
    {
        var header = new byte[12]; var read = await stream.ReadAsync(header, cancellationToken); extension = extension.ToLowerInvariant();
        if (extension == ".png") return read >= 8 && header[..8].SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 });
        if (extension is ".jpg" or ".jpeg") return read >= 3 && header[0] == 0xff && header[1] == 0xd8 && header[2] == 0xff;
        if (extension == ".gif") return read >= 6 && System.Text.Encoding.ASCII.GetString(header, 0, 6) is "GIF87a" or "GIF89a";
        if (extension == ".webp") return read >= 12 && System.Text.Encoding.ASCII.GetString(header, 0, 4) == "RIFF" && System.Text.Encoding.ASCII.GetString(header, 8, 4) == "WEBP";
        if (extension == ".pdf") return read >= 5 && System.Text.Encoding.ASCII.GetString(header, 0, 5) == "%PDF-";
        if (extension is ".docx" or ".pptx" or ".xlsx" or ".odt") return read >= 4 && header[0] == 0x50 && header[1] == 0x4b && header[2] is 0x03 or 0x05 or 0x07;
        if (extension is ".doc" or ".ppt" or ".xls") return read >= 8 && header[..8].SequenceEqual(new byte[] { 0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1 });
        if (extension == ".rtf") return read >= 5 && System.Text.Encoding.ASCII.GetString(header, 0, 5) == "{\\rtf";
        if (extension is ".txt" or ".md" or ".json" or ".csv" or ".tsv" or ".html" or ".xml" or ".cs" or ".ts" or ".js" or ".css" or ".py" or ".java") return !header[..read].Contains((byte)0);
        return read > 0;
    }
}
