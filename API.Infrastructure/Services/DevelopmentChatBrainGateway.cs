using System.Runtime.CompilerServices;

namespace API.Services;

/// <summary>
/// Keeps the Chat Brain interaction testable in local development when no
/// provider secret has been configured. Production always uses the configured
/// OpenAI gateway and never falls back to generated demo content.
/// </summary>
public sealed class DevelopmentChatBrainGateway : IChatBrainGateway
{
    public bool IsEnabled => true;

    public async IAsyncEnumerable<ChatBrainGatewayEvent> StreamAsync(
        ChatBrainGatewayRequest request,
        [EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        var prompt = request.Messages.LastOrDefault(x => x.Role == "user")?.Content.Trim() ?? string.Empty;
        var response = CreateResponse(prompt, request.EnableWebSearch);

        yield return new ChatBrainGatewayEvent("tool", "Preparing a local development response…");
        foreach (var chunk in Chunk(response, 48))
        {
            cancellationToken.ThrowIfCancellationRequested();
            await Task.Yield();
            yield return new ChatBrainGatewayEvent("delta", chunk);
        }

        yield return new ChatBrainGatewayEvent(
            "completed",
            RequestId: $"local_{Guid.NewGuid():N}",
            InputTokens: Math.Max(1, prompt.Length / 4),
            OutputTokens: Math.Max(1, response.Length / 4));
    }

    private static string CreateResponse(string prompt, bool webSearch)
    {
        if (string.IsNullOrWhiteSpace(prompt))
            return "Please enter a question or attach a document, and I’ll help you work through it.";

        var normalized = prompt.ToLowerInvariant();
        if (normalized.Contains("professional email") || normalized.StartsWith("write an email"))
        {
            return "## Professional email draft\n\n**Subject:** Follow-up and next steps\n\nHello [Name],\n\nI’m writing to follow up and confirm the next steps. Please let me know if you need any additional information from me.\n\nBest regards,\n[Your name]\n\nShare the recipient, purpose, and tone for a more specific draft.";
        }

        if (normalized.Contains("step-by-step plan") || normalized.Contains("make a plan"))
        {
            return "## A practical starting plan\n\n1. Define the outcome and success criteria.\n2. Break the work into small deliverables.\n3. Assign an owner and deadline to each step.\n4. Identify risks and dependencies early.\n5. Review progress weekly and adjust the plan.\n\nTell me the project, deadline, and constraints and I’ll turn this into a detailed plan.";
        }

        if (normalized.Contains("latest") || normalized.Contains("news") || webSearch)
        {
            return "## Live information requested\n\nThis local development assistant cannot verify current web results. Configure the OpenAI gateway to enable live, source-backed web answers.\n\nI can still help you define the topic, compare information you provide, or prepare a research checklist while the provider is being configured.";
        }

        return $"## Let’s work through it\n\nYou asked: **{EscapeMarkdown(prompt)}**\n\nA useful way to approach this is to:\n\n1. Clarify the exact outcome you need.\n2. Gather the most relevant facts and constraints.\n3. Compare the available options.\n4. Choose the next concrete action.\n\nThis is the local development response. Configure the OpenAI gateway for full model reasoning, file understanding, and current web results.";
    }

    private static IEnumerable<string> Chunk(string value, int size)
    {
        for (var index = 0; index < value.Length; index += size)
            yield return value.Substring(index, Math.Min(size, value.Length - index));
    }

    private static string EscapeMarkdown(string value) => value
        .Replace("\\", "\\\\", StringComparison.Ordinal)
        .Replace("*", "\\*", StringComparison.Ordinal)
        .Replace("_", "\\_", StringComparison.Ordinal)
        .Replace("`", "\\`", StringComparison.Ordinal)
        .Replace("[", "\\[", StringComparison.Ordinal);
}
