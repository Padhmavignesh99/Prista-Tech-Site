namespace Prista.Sso;

public sealed class PristaSsoOptions
{
    public bool Enabled { get; set; }
    public int SoftwareAppId { get; set; }
    public string Issuer { get; set; } = "PristaTech";
    public string ApiOrigin { get; set; } = "";
    public string FrontendOrigin { get; set; } = "";
    public string ConnectorSecret { get; set; } = "";
    public string DefaultReturnUrl { get; set; } = "/";
    public string CookiePath { get; set; } = "/api";
    public string[] ExcludedReturnPrefixes { get; set; } = ["/prista", "/auth"];

    public static Uri Origin(string value)
    {
        if (!Uri.TryCreate(value, UriKind.Absolute, out var uri) || uri.UserInfo.Length != 0 ||
            uri.AbsolutePath != "/" || uri.Query.Length != 0 || uri.Fragment.Length != 0 ||
            !(uri.Scheme == "https" || uri.Scheme == "http" && uri.IsLoopback))
            throw new InvalidOperationException("SSO origins must use HTTPS or HTTP loopback, without paths or credentials.");
        return uri;
    }

    public void Validate()
    {
        if (!Enabled || SoftwareAppId <= 0 || string.IsNullOrWhiteSpace(Issuer) || Issuer.Length > 200 ||
            ConnectorSecret.Length < 32 || ConnectorSecret.Length > 512 || ConnectorSecret.Any(char.IsControl))
            throw new InvalidOperationException("Prista SSO is not configured for this app.");
        _ = Origin(ApiOrigin);
        _ = Origin(FrontendOrigin);
        if (!SafeReturnUrl(DefaultReturnUrl) || !CookiePath.StartsWith('/') || CookiePath.StartsWith("//") ||
            CookiePath.Any(c => c == '\\' || c == ';' || char.IsControl(c)))
            throw new InvalidOperationException("SSO cookie and return paths must be local paths.");
    }

    public bool SafeReturnUrl(string? value)
    {
        if (value is not { Length: > 0 and <= 2048 } || !value.StartsWith('/') || value.StartsWith("//") ||
            value.Any(c => c == '\\' || char.IsControl(c))) return false;
        var path = value.Split('?', '#')[0];
        // Decode the path only. Query values may contain encoded external URLs without changing the navigation origin.
        try { path = Uri.UnescapeDataString(path); } catch (UriFormatException) { return false; }
        if (path.StartsWith("//") || path.Contains('%') || path.Any(c => c == '\\' || char.IsControl(c)) ||
            path.Split('/').Any(segment => segment is "." or "..")) return false;
        return !ExcludedReturnPrefixes.Any(prefix => path.Equals(prefix, StringComparison.OrdinalIgnoreCase) ||
            path.StartsWith(prefix.TrimEnd('/') + "/", StringComparison.OrdinalIgnoreCase));
    }
}
