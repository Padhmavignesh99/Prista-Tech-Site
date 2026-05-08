namespace API.Models;

public partial class Device
{
    public int DeviceId { get; set; }
    public string Name { get; set; } = null!;
    public Guid Uid { get; set; }
    public string? Description { get; set; }
    public bool? IsActive { get; set; }
    public DateTime CreatedOn { get; set; }
    public long CreatedBy { get; set; }

    public virtual User CreatedByNavigation { get; set; } = null!;
    public virtual ICollection<Variable> Variables { get; } = new List<Variable>();
}

