namespace API.Models;

public class CmsPage
{
    public int CmsPageId { get; set; }
    public string RouteKey { get; set; } = null!;
    public string Path { get; set; } = null!;
    public string Title { get; set; } = null!;
    public string? Slug { get; set; }
    public string Audience { get; set; } = "public";
    public string RenderMode { get; set; } = "hybrid";
    public bool IsProtected { get; set; }
    public bool IsPublished { get; set; } = true;
    public DateTime? DeletedAtUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
    public virtual ICollection<CmsPageRevision> Revisions { get; } = new List<CmsPageRevision>();
    public virtual ICollection<CmsNavigationItem> NavigationItems { get; } = new List<CmsNavigationItem>();
}

public class CmsPageRevision
{
    public int CmsPageRevisionId { get; set; }
    public int CmsPageId { get; set; }
    public string Status { get; set; } = "draft";
    public int Version { get; set; } = 1;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? PublishedAtUtc { get; set; }
    public virtual CmsPage Page { get; set; } = null!;
    public virtual ICollection<CmsBlock> Blocks { get; } = new List<CmsBlock>();
}

public class CmsBlock
{
    public int CmsBlockId { get; set; }
    public int CmsPageRevisionId { get; set; }
    public string BlockType { get; set; } = null!;
    public string Region { get; set; } = "main";
    public int SortOrder { get; set; }
    public string ContentJson { get; set; } = "{}";
    public virtual CmsPageRevision Revision { get; set; } = null!;
}

public class CmsNavigationItem
{
    public int CmsNavigationItemId { get; set; }
    public int CmsPageId { get; set; }
    public string Location { get; set; } = "header";
    public string GroupKey { get; set; } = "more";
    public string Label { get; set; } = null!;
    public string Audience { get; set; } = "public";
    public int SortOrder { get; set; }
    public bool IsVisible { get; set; } = true;
    public virtual CmsPage Page { get; set; } = null!;
}

public class CmsMediaAsset
{
    public int CmsMediaAssetId { get; set; }
    public string FileName { get; set; } = null!;
    public string ContentType { get; set; } = null!;
    public byte[] Data { get; set; } = null!;
    public string AltText { get; set; } = null!;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}
