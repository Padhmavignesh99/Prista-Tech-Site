namespace API.Models;

public partial class TenantUser
{
    public long UserId { get; set; }

    public int TenantId { get; set; }

    public string FirstName { get; set; } = null!;

    public string? LastName { get; set; }

    public string DisplayName { get; set; } = null!;

    public string UserName { get; set; } = null!;
    public string? AlternateEmailId { get; set; }

    public string? Password { get; set; }

    public byte[]? Photo { get; set; }

    public string? Phone { get; set; }

    public int? CountryId { get; set; }

    public int? TimeZoneId { get; set; }
    public long? EmployeeId { get; set; }

    public bool IsAdmin { get; set; }

    public bool? IsActive { get; set; }
    public bool IsBlocked { get; set; }
    public DateTime? LastLoginAtUtc { get; set; }
    public DateTime? BlockedAtUtc { get; set; }
    public string? BlockReason { get; set; }
    public DateTime? DeleteRequestedAtUtc { get; set; }
    public DateTime? DeleteScheduledAtUtc { get; set; }
    public DateTime? DeletedAtUtc { get; set; }
    public string? DeleteReason { get; set; }
    public bool DeleteConfirm { get; set; }
    public DateTime? DeactivatedAtUtc { get; set; }
    public string? DeactivationReason { get; set; }

    public bool IsEmailVerified { get; set; }
    public bool TwoFactorEnabled { get; set; }
    public string? TwoFactorMethod { get; set; }
    public string? TwoFactorSecret { get; set; }

    public DateTime CreatedOn { get; set; }

    public virtual AddressCountry? Country { get; set; }

    public virtual ICollection<LoginActivity> LoginActivities { get; } = new List<LoginActivity>();

    public virtual ICollection<PasswordReset> PasswordResets { get; } = new List<PasswordReset>();

    public virtual ICollection<Subscription> Subscriptions { get; } = new List<Subscription>();
    public virtual ICollection<AssignLicense> AssignLicenses { get; } = new List<AssignLicense>();

    public virtual Tenant Tenant { get; set; } = null!;
    public virtual Employee? Employee { get; set; }

    public virtual TimeZone? TimeZone { get; set; }

    public virtual ICollection<UserInvite> UserInvites { get; } = new List<UserInvite>();
    public virtual ICollection<UserTwoFactorCode> TwoFactorCodes { get; } = new List<UserTwoFactorCode>();
    public virtual ICollection<UserNotification> Notifications { get; } = new List<UserNotification>();
    public virtual ICollection<OrganizationGroup> CreatedOrganizationGroups { get; } = new List<OrganizationGroup>();
    public virtual ICollection<OrganizationGroupMember> AddedOrganizationGroupMembers { get; } = new List<OrganizationGroupMember>();
    public virtual ICollection<OrganizationGroupMember> OrganizationGroupMembers { get; } = new List<OrganizationGroupMember>();
    public virtual ICollection<OrganizationGroupChatMessage> OrganizationGroupChatMessages { get; } = new List<OrganizationGroupChatMessage>();
}
