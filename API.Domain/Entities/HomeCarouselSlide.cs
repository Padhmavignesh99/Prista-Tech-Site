namespace API.Models;

public class HomeCarouselSlide
{
    public int HomeCarouselSlideId { get; set; }
    public string Title { get; set; } = null!;
    public string? Subtitle { get; set; }
    public string ButtonLabel { get; set; } = "View details";
    public string MediaFileName { get; set; } = null!;
    public string MediaContentType { get; set; } = null!;
    public byte[] MediaData { get; set; } = null!;
    public int ProductId { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;
    public int DisplayDurationValue { get; set; } = 5;
    public string DisplayDurationUnit { get; set; } = "seconds";
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
    public virtual Product Product { get; set; } = null!;
}
