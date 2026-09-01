namespace API.Models;

public class SiteMenuSection
{
    public string SectionKey { get; set; } = null!;
    public string DisplayName { get; set; } = null!;
    public string SpotlightEyebrow { get; set; } = null!;
    public string SpotlightTitle { get; set; } = null!;
    public string SpotlightSummary { get; set; } = null!;
    public string SpotlightCtaLabel { get; set; } = "View All";
    public string? SpotlightTopicSlug { get; set; }
    public bool IsActive { get; set; } = true;
    public int SortOrder { get; set; }
    public virtual ICollection<SiteMenuGroup> Groups { get; } = new List<SiteMenuGroup>();
    public virtual ICollection<SiteContentEntry> ContentEntries { get; } = new List<SiteContentEntry>();
}

public class SiteMenuGroup
{
    public int SiteMenuGroupId { get; set; }
    public string SectionKey { get; set; } = null!;
    public string Title { get; set; } = null!;
    public bool ShowTitle { get; set; } = true;
    public bool IsActive { get; set; } = true;
    public int SortOrder { get; set; }
    public virtual SiteMenuSection Section { get; set; } = null!;
    public virtual ICollection<SiteMenuTopic> Topics { get; } = new List<SiteMenuTopic>();
}

public class SiteMenuTopic
{
    public int SiteMenuTopicId { get; set; }
    public int SiteMenuGroupId { get; set; }
    public string Slug { get; set; } = null!;
    public string Title { get; set; } = null!;
    public string? MenuSummary { get; set; }
    public bool IsActive { get; set; } = true;
    public int SortOrder { get; set; }
    public virtual SiteMenuGroup Group { get; set; } = null!;
    public virtual ICollection<SiteContentEntry> ContentEntries { get; } = new List<SiteContentEntry>();
}

public class SiteContentEntry
{
    public int SiteContentEntryId { get; set; }
    public string SectionKey { get; set; } = null!;
    public int? SiteMenuTopicId { get; set; }
    public string Track { get; set; } = null!;
    public string Eyebrow { get; set; } = null!;
    public string HeroTitle { get; set; } = null!;
    public string Summary { get; set; } = null!;
    public byte[]? HeroImage { get; set; }
    public string? HeroImageContentType { get; set; }
    public string[] Highlights { get; set; } = [];
    public string[] UseCases { get; set; } = [];
    public string[] Resources { get; set; } = [];
    public string? CtaLabel { get; set; }
    public string? CtaUrl { get; set; }
    public bool IsPublished { get; set; } = true;
    public virtual SiteMenuSection Section { get; set; } = null!;
    public virtual SiteMenuTopic? Topic { get; set; }
}
