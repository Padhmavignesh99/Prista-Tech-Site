using System.Reflection;
using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Schema;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.ApiExplorer;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.Routing.Patterns;

namespace API.Presentation.Mcp;

public sealed record ActionReview(string Module, string? ExcludedReason = null);
public sealed record ApplicationAction(string Name, string Module, string Description, string Method, string Route,
    JsonObject InputSchema, string[] Permissions, ApiDescription Endpoint);

public sealed class ApplicationActionRegistry(IApiDescriptionGroupCollectionProvider descriptions)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    { TypeInfoResolver = new System.Text.Json.Serialization.Metadata.DefaultJsonTypeInfoResolver() };
    public static readonly IReadOnlyDictionary<string, ActionReview> Reviews = LoadReviews();
    private ApplicationAction[]? _actions;

    private static IReadOnlyDictionary<string, ActionReview> LoadReviews()
    {
        using var stream = typeof(ApplicationActionRegistry).Assembly.GetManifestResourceStream("PristaMcpActions.json")!;
        return JsonSerializer.Deserialize<Dictionary<string, ActionReview>>(stream, JsonOptions)!;
    }

    public static string Key(ControllerActionDescriptor descriptor) => descriptor.ControllerName + "." + descriptor.MethodInfo.Name;

    public IEnumerable<ApplicationAction> All() => _actions ??= BuildActions().ToArray();

    private IEnumerable<ApplicationAction> BuildActions()
    {
        foreach (var endpoint in descriptions.ApiDescriptionGroups.Items.SelectMany(x => x.Items))
        {
            if (endpoint.ActionDescriptor is not ControllerActionDescriptor descriptor ||
                !Reviews.TryGetValue(Key(descriptor), out var review) || review.ExcludedReason is not null ||
                endpoint.HttpMethod is null || endpoint.RelativePath is null) continue;
            var attributes = descriptor.ControllerTypeInfo.GetCustomAttributes<AuthorizeAttribute>()
                .Concat(descriptor.MethodInfo.GetCustomAttributes<AuthorizeAttribute>()).ToArray();
            var permissions = attributes.Select(x => !string.IsNullOrEmpty(x.Roles) ? "roles:" + x.Roles :
                !string.IsNullOrEmpty(x.Policy) ? "policy:" + x.Policy : "authenticated").Distinct().ToArray();
            yield return new(Key(descriptor) + "." + endpoint.HttpMethod.ToLowerInvariant(), review.Module,
                $"{descriptor.MethodInfo.Name} in {review.Module}. {endpoint.HttpMethod} {endpoint.RelativePath}. Existing endpoint permissions, ownership and business validation apply.",
                endpoint.HttpMethod, endpoint.RelativePath.Split('?')[0], BuildSchema(endpoint), permissions, endpoint);
        }
    }

    public async Task<bool> IsAllowed(ApplicationAction action, ClaimsPrincipal user, IAuthorizationService authorization)
    {
        if (user.Identity?.IsAuthenticated != true) return false;
        foreach (var attribute in ((ControllerActionDescriptor)action.Endpoint.ActionDescriptor).ControllerTypeInfo.GetCustomAttributes<AuthorizeAttribute>()
            .Concat(((ControllerActionDescriptor)action.Endpoint.ActionDescriptor).MethodInfo.GetCustomAttributes<AuthorizeAttribute>()))
        {
            if (!string.IsNullOrWhiteSpace(attribute.Roles) && !attribute.Roles.Split(',').Any(x => user.IsInRole(x.Trim()))) return false;
            if (!string.IsNullOrEmpty(attribute.Policy) && !(await authorization.AuthorizeAsync(user, null, attribute.Policy)).Succeeded) return false;
        }
        return true;
    }

    public static JsonObject BuildSchema(ApiDescription endpoint)
    {
        var root = ObjectSchema();
        foreach (var group in endpoint.ParameterDescriptions.Where(x => x.Source != BindingSource.Services && x.Type != typeof(CancellationToken))
            .GroupBy(x => x.Source == BindingSource.Path ? "path" : x.Source == BindingSource.Body ? "body" :
                x.Source == BindingSource.Form || x.Source == BindingSource.FormFile ? "form" : x.Source == BindingSource.Header ? "headers" : "query"))
        {
            if (group.Key == "body")
            {
                root["properties"]!["body"] = TypeSchema(group.First().Type, "#/properties/body");
                if (group.First().IsRequired) ((JsonArray)root["required"]!).Add("body");
                continue;
            }
            var section = ObjectSchema();
            foreach (var parameter in group)
            {
                var isFile = IsFile(parameter.Type);
                var prefix = "#/properties/" + group.Key + "/properties/" + parameter.Name.Replace("~", "~0").Replace("/", "~1");
                JsonNode schema = isFile ? TypeSchema(typeof(ApplicationAttachmentReference), prefix) : TypeSchema(parameter.Type, prefix);
                if (isFile && !typeof(IFormFile).IsAssignableFrom(parameter.Type))
                    schema = new JsonObject { ["type"] = "array", ["items"] = TypeSchema(typeof(ApplicationAttachmentReference), prefix + "/items"), ["maxItems"] = 10 };
                section["properties"]![parameter.Name] = schema;
                if (parameter.IsRequired || group.Key == "path") ((JsonArray)section["required"]!).Add(parameter.Name);
            }
            root["properties"]![group.Key] = section;
            if (((JsonArray)section["required"]!).Count > 0) ((JsonArray)root["required"]!).Add(group.Key);
        }
        return root;
    }

    public static bool IsFile(Type type) => typeof(IFormFile).IsAssignableFrom(type) || typeof(IEnumerable<IFormFile>).IsAssignableFrom(type);
    private static JsonObject ObjectSchema() => new() { ["type"] = "object", ["properties"] = new JsonObject(), ["required"] = new JsonArray(), ["additionalProperties"] = false };
    private static JsonNode TypeSchema(Type type, string prefix)
    {
        var schema = JsonOptions.GetJsonSchemaAsNode(type);
        RewriteReferences(schema);
        return schema;
        void RewriteReferences(JsonNode? node)
        {
            if (node is JsonObject obj)
                foreach (var property in obj.ToArray())
                {
                    if (property.Key == "$ref" && property.Value is JsonValue value && value.TryGetValue<string>(out var reference) && reference.StartsWith('#'))
                        obj[property.Key] = prefix + reference[1..];
                    else RewriteReferences(property.Value);
                }
            else if (node is JsonArray array) foreach (var item in array) RewriteReferences(item);
        }
    }

    public static string BindPath(string route, JsonElement input)
    {
        var pattern = RoutePatternFactory.Parse(route);
        return string.Join('/', pattern.PathSegments.Select(segment => string.Concat(segment.Parts.Select(part => part switch
        {
            RoutePatternLiteralPart literal => literal.Content,
            RoutePatternSeparatorPart separator => separator.Content,
            RoutePatternParameterPart parameter => Bind(parameter.Name),
            _ => throw new ArgumentException("Unsupported action route.")
        }))));
        string Bind(string name)
        {
            if (!input.TryGetProperty("path", out var path) || !path.TryGetProperty(name, out var value)) throw new ArgumentException($"Missing path.{name}.");
            var text = value.ValueKind == JsonValueKind.String ? value.GetString()! : value.GetRawText();
            if (text is "." or ".." || text.Contains('/') || text.Contains('\\')) throw new ArgumentException("Path parameters must identify a single resource.");
            return Uri.EscapeDataString(text);
        }
    }
}
