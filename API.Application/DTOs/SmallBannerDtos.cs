using System.ComponentModel.DataAnnotations;

namespace API.DTOs;

public class UpdateSmallBannerImageRequest
{
    [Required]
    public string SmallBannerImageBase64 { get; set; } = string.Empty;
}

