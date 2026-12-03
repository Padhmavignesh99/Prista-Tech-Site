using Microsoft.Extensions.Options;

namespace API.Presentation.Mcp;

public sealed class PristaMcpOptions
{
    public const string SectionName = "ApplicationMcp";
    public bool Enabled { get; set; } = true;
    public string InternalApiBaseUrl { get; set; } = "http://127.0.0.1:5200";
    public int TimeoutSeconds { get; set; } = 55;
    public int MaxResultBytes { get; set; } = 262144;

    public Uri InternalOrigin()
    {
        if (!Uri.TryCreate(InternalApiBaseUrl, UriKind.Absolute, out var uri) ||
            uri.AbsolutePath != "/" || uri.Query.Length != 0 || uri.Fragment.Length != 0 ||
            uri.UserInfo.Length != 0 || (uri.Scheme != "https" && !(uri.Scheme == "http" && uri.IsLoopback)))
            throw new InvalidOperationException("ApplicationMcp:InternalApiBaseUrl must be an HTTPS origin or HTTP loopback origin.");
        return uri;
    }
}

public sealed class PristaMcpOptionsValidator : IValidateOptions<PristaMcpOptions>
{
    public ValidateOptionsResult Validate(string? name, PristaMcpOptions options)
    {
        if (!options.Enabled) return ValidateOptionsResult.Success;
        var errors = new List<string>();
        try { _ = options.InternalOrigin(); }
        catch (InvalidOperationException e) { errors.Add(e.Message); }
        if (options.TimeoutSeconds is < 5 or > 120) errors.Add("ApplicationMcp:TimeoutSeconds must be between 5 and 120.");
        if (options.MaxResultBytes is < 1024 or > 1048576) errors.Add("ApplicationMcp:MaxResultBytes must be between 1024 and 1048576.");
        return errors.Count == 0 ? ValidateOptionsResult.Success : ValidateOptionsResult.Fail(errors);
    }
}
