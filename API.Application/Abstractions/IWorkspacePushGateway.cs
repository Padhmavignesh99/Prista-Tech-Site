namespace API.Services;

public sealed record WorkspacePushMessage(string Token, string Platform, string Title, string Body, string ActionUrl, int GroupId, long MessageId);

public interface IWorkspacePushGateway
{
    bool IsEnabled { get; }
    Task SendAsync(IReadOnlyCollection<WorkspacePushMessage> messages, CancellationToken cancellationToken = default);
}
