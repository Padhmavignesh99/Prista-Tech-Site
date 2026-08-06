namespace API.Services;

public sealed record WorkspaceImageGenerationRequest(string Prompt, string Size);
public sealed record WorkspaceImageGenerationResult(byte[] Content, string ContentType, string FileName);

public interface IWorkspaceImageGenerationGateway
{
    bool IsEnabled { get; }
    Task<WorkspaceImageGenerationResult> GenerateAsync(WorkspaceImageGenerationRequest request, CancellationToken cancellationToken = default);
}
