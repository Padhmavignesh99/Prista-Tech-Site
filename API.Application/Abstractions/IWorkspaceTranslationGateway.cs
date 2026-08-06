namespace API.Services;

public sealed record WorkspaceTranslationRequest(string Text, string SourceLanguage, string TargetLanguage);
public sealed record WorkspaceTranslationResult(string TranslatedText, string DetectedLanguage);

public interface IWorkspaceTranslationGateway
{
    bool IsEnabled { get; }
    Task<WorkspaceTranslationResult> TranslateAsync(WorkspaceTranslationRequest request, CancellationToken cancellationToken = default);
}
