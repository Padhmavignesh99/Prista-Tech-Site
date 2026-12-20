using System.Reflection;
using System.Text.RegularExpressions;

namespace API.Services;

/// <summary>Application presentation for the pinned Harness client; never rewrites user data or RPC responses.</summary>
internal static partial class HarnessBranding
{
    private static readonly string Client = Resource("PristaHarnessBrand.js");
    private static readonly string Logo = Resource("PristaHarnessLogo.svg");

    public static bool Applies(Uri destination) => destination.AbsolutePath is "/" or "/index.html"
        or "/favicon.svg" or "/favicon-dark.svg" or "/manifest.webmanifest"
        || (destination.AbsolutePath == "/plugins/" && !destination.Query.Contains(".map", StringComparison.Ordinal)
            && (destination.Query.Contains("@deepseek-ai/dsh-client-ui-brand-official/client.js", StringComparison.Ordinal)
                || destination.Query.Contains("@deepseek-ai/dsh-client-ui-layout/client.js", StringComparison.Ordinal)
                || destination.Query.Contains("@deepseek-ai/dsh-client-ui-chat/client.js", StringComparison.Ordinal)));

    public static string Transform(Uri destination, string content) => destination.AbsolutePath switch
    {
        "/favicon.svg" or "/favicon-dark.svg" => Logo,
        "/" or "/index.html" => content.Replace("<title>DeepSeek Harness</title>", "<title>PristaTech Harness</title>", StringComparison.Ordinal)
            // Manifests omit cookies by default, even on the same origin. This
            // workspace's assets require its existing scoped gateway session.
            .Replace("<link rel=\"manifest\"", "<link rel=\"manifest\" crossorigin=\"use-credentials\"", StringComparison.Ordinal),
        "/manifest.webmanifest" => content.Replace("\"DeepSeek Harness\"", "\"PristaTech Harness\"", StringComparison.Ordinal)
            .Replace("\"DSH\"", "\"PristaTech\"", StringComparison.Ordinal),
        "/plugins/" => OfficialBrandModule().Replace(content, _ => Client)
            .Replace("const productTitle = \"DeepSeek Harness\";", "const productTitle = \"PristaTech Harness\";", StringComparison.Ordinal)
            .Replace("\"message.turnProcess.worked\": \"Completed\"", "\"message.turnProcess.worked\": \"Response finished\"", StringComparison.Ordinal)
            .Replace("\"message.turnProcess.took\": \"Completed in \"", "\"message.turnProcess.took\": \"Response finished in \"", StringComparison.Ordinal),
        _ => content
    };

    private static string Resource(string name)
    {
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(name)
            ?? throw new InvalidOperationException($"Missing Harness branding resource: {name}");
        using var reader = new StreamReader(stream);
        return reader.ReadToEnd();
    }

    [GeneratedRegex("window\\.__ModuleLoader__\\.load\\(\\{\\s*id: \"@deepseek-ai/dsh-client-ui-brand-official\",[\\s\\S]*?\\r?\\n\\}\\);")]
    private static partial Regex OfficialBrandModule();
}
