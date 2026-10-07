using API.Data;
using API.Models;
using API.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using System.Net;
using System.Text;
using Xunit;

namespace API.IntegrationTests;

public class ChatBrainPersistenceTests
{
    private static AppDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer("Server=(localdb)\\MSSQLLocalDB;Database=PristaChatBrainModelTests;Trusted_Connection=True")
            .Options;
        return new AppDbContext(options);
    }

    [Fact]
    public void Threads_are_private_to_a_tenant_user_and_cascade_their_content()
    {
        using var db = CreateContext();
        var thread = db.Model.FindEntityType(typeof(ChatBrainThread))!;
        var message = db.Model.FindEntityType(typeof(ChatBrainMessage))!;
        var attachment = db.Model.FindEntityType(typeof(ChatBrainAttachment))!;

        Assert.Contains(thread.GetIndexes(), index => index.Properties.Select(x => x.Name).SequenceEqual([
            nameof(ChatBrainThread.TenantId), nameof(ChatBrainThread.UserId), nameof(ChatBrainThread.UpdatedAtUtc)]));
        Assert.Equal(DeleteBehavior.Cascade, Assert.Single(message.GetForeignKeys(), key => key.PrincipalEntityType.ClrType == typeof(ChatBrainThread)).DeleteBehavior);
        Assert.Equal(DeleteBehavior.Cascade, Assert.Single(attachment.GetForeignKeys(), key => key.PrincipalEntityType.ClrType == typeof(ChatBrainThread)).DeleteBehavior);
    }

    [Fact]
    public void Feedback_is_unique_per_user_and_assistant_message()
    {
        using var db = CreateContext();
        var feedback = db.Model.FindEntityType(typeof(ChatBrainFeedback))!;
        var unique = Assert.Single(feedback.GetIndexes(), index => index.Properties.Select(x => x.Name).SequenceEqual([
            nameof(ChatBrainFeedback.ChatBrainMessageId), nameof(ChatBrainFeedback.UserId)]));

        Assert.True(unique.IsUnique);
    }

    [Fact]
    public void Chat_brain_entities_have_no_workspace_chat_relationship()
    {
        using var db = CreateContext();
        var brainTypes = new[] { typeof(ChatBrainThread), typeof(ChatBrainMessage), typeof(ChatBrainAttachment), typeof(ChatBrainFeedback) };

        Assert.All(brainTypes, type => Assert.DoesNotContain(db.Model.FindEntityType(type)!.GetForeignKeys(), key =>
            key.PrincipalEntityType.ClrType == typeof(WorkspaceChatMessage) || key.PrincipalEntityType.ClrType == typeof(OrganizationGroup)));
    }

    [Fact]
    public void Gateway_is_disabled_without_an_api_key()
    {
        var gateway = new OpenAiChatBrainGateway(new StubClientFactory(), Options.Create(new ChatBrainGatewayOptions
        {
            Enabled = true,
            BaseUrl = "https://api.openai.com/v1",
            ApiKey = string.Empty
        }));

        Assert.False(gateway.IsEnabled);
    }

    [Fact]
    public async Task Development_gateway_streams_a_complete_local_response()
    {
        var gateway = new DevelopmentChatBrainGateway();
        var items = new List<ChatBrainGatewayEvent>();

        await foreach (var item in gateway.StreamAsync(new ChatBrainGatewayRequest(
            "gpt-5-mini", [new("user", "Create a step-by-step plan for my project")], false, false, 4000)))
            items.Add(item);

        Assert.True(gateway.IsEnabled);
        Assert.Contains(items, item => item.Type == "delta" && !string.IsNullOrWhiteSpace(item.Text));
        Assert.Contains(items, item => item.Type == "completed" && item.RequestId!.StartsWith("local_"));
    }

    [Fact]
    public async Task Gateway_uses_stateless_responses_and_maps_stream_events()
    {
        const string events = "data: {\"type\":\"response.output_text.delta\",\"delta\":\"Hello\"}\n\n" +
            "data: {\"type\":\"response.completed\",\"response\":{\"id\":\"resp_123\",\"output\":[{\"type\":\"message\",\"content\":[{\"type\":\"output_text\",\"annotations\":[{\"type\":\"url_citation\",\"url\":\"https://example.com/source\",\"title\":\"Example source\"}]}]}],\"usage\":{\"input_tokens\":7,\"output_tokens\":2}}}\n\n" +
            "data: [DONE]\n\n";
        var handler = new StubHandler(events);
        var gateway = new OpenAiChatBrainGateway(new StubClientFactory(handler), Options.Create(new ChatBrainGatewayOptions
        {
            Enabled = true,
            BaseUrl = "https://api.openai.com/v1",
            ApiKey = "test-key"
        }));
        var items = new List<ChatBrainGatewayEvent>();

        await foreach (var item in gateway.StreamAsync(new ChatBrainGatewayRequest("gpt-5-mini", [new("user", "Hello")], true, false, 4000))) items.Add(item);

        Assert.Equal("Hello", items[0].Text);
        Assert.Equal("https://example.com/source", items[1].Url);
        Assert.Equal("Example source", items[1].Title);
        Assert.Equal("resp_123", items[2].RequestId);
        Assert.Equal(7, items[2].InputTokens);
        Assert.Contains("\"store\":false", handler.RequestBody);
        Assert.Contains("\"type\":\"web_search\"", handler.RequestBody);
        Assert.DoesNotContain("WorkspaceChat", handler.RequestBody);
    }

    private sealed class StubClientFactory : IHttpClientFactory
    {
        private readonly HttpMessageHandler? _handler;
        public StubClientFactory(HttpMessageHandler? handler = null) => _handler = handler;
        public HttpClient CreateClient(string name) => _handler is null ? new() : new HttpClient(_handler, disposeHandler: false);
    }

    private sealed class StubHandler(string responseBody) : HttpMessageHandler
    {
        public string RequestBody { get; private set; } = string.Empty;
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            RequestBody = await request.Content!.ReadAsStringAsync(cancellationToken);
            return new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(responseBody, Encoding.UTF8, "text/event-stream") };
        }
    }
}
