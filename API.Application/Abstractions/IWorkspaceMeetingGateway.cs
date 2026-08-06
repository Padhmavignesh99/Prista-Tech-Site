namespace API.Services;

public sealed record WorkspaceMeetingDialInRequest(long SessionId, int GroupId, string MeetingName, string AccessCode, string MeetingJoinUrl);
public sealed record WorkspaceMeetingDialInResult(string PhoneNumber, string AccessCode, string ProviderConferenceId);
public sealed record WorkspaceMeetingLiveStreamRequest(long SessionId, int GroupId, string MeetingName, string Platform, string? DestinationId, string MeetingJoinUrl);
public sealed record WorkspaceMeetingLiveStreamResult(string ProviderBroadcastId, string PlaybackUrl, string Status);

public interface IWorkspaceMeetingGateway
{
    bool DialInEnabled { get; }
    bool LiveStreamingEnabled { get; }
    string PublicAppBaseUrl { get; }
    Task<WorkspaceMeetingDialInResult> CreateDialInAsync(WorkspaceMeetingDialInRequest request, CancellationToken cancellationToken = default);
    Task<WorkspaceMeetingLiveStreamResult> StartLiveStreamAsync(WorkspaceMeetingLiveStreamRequest request, CancellationToken cancellationToken = default);
    Task StopLiveStreamAsync(string providerBroadcastId, CancellationToken cancellationToken = default);
}
