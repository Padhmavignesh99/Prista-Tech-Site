namespace API.Models;

/// <summary>
/// Default catalog assets installed with migrations. These are only used for a
/// product that has no administrator-provided logo or preview image.
/// </summary>
public class CatalogDefaultMedia
{
    public string MediaKey { get; set; } = null!;
    public byte[] ImageData { get; set; } = [];
}
