namespace API.Models;

public partial class Variable
{
    public int VariableId { get; set; }
    public int DeviceId { get; set; }
    public string Name { get; set; } = null!;
    public string? Description { get; set; }
    public bool? IsActive { get; set; }
    public DateTime CreatedOn { get; set; }
    public long CreatedBy { get; set; }

    public virtual User CreatedByNavigation { get; set; } = null!;
    public virtual Device Device { get; set; } = null!;
}

