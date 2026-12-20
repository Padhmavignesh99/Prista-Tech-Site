using Microsoft.EntityFrameworkCore;

namespace Prista.Sso.SampleApp;

public sealed class DestinationUser
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Issuer { get; set; } = "";
    public long Subject { get; set; }
    public int CentralTenantId { get; set; }
    public string Email { get; set; } = "";
    public string Name { get; set; } = "";
    public string? PasswordHash { get; set; }
}
public sealed class DestinationMembership
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public int SoftwareAppId { get; set; }
    public int? GroupId { get; set; }
    public string ContextKey { get; set; } = "";
    public bool IsActive { get; set; } = true;
}
public sealed class DestinationNote
{
    public int Id { get; set; }
    public Guid MembershipId { get; set; }
    public string Text { get; set; } = "";
}
public sealed class DestinationDatabase(DbContextOptions<DestinationDatabase> options) : DbContext(options)
{
    public DbSet<DestinationUser> Users => Set<DestinationUser>();
    public DbSet<DestinationMembership> Memberships => Set<DestinationMembership>();
    public DbSet<DestinationNote> Notes => Set<DestinationNote>();
    protected override void OnModelCreating(ModelBuilder model)
    {
        model.AddPristaLoginTransactions();
        Prista.Tasks.PristaTaskPersistence.AddPristaTaskExecutions(model);
        model.Entity<DestinationUser>().HasIndex(x => new { x.Issuer, x.Subject }).IsUnique();
        model.Entity<DestinationMembership>().HasIndex(x => new { x.UserId, x.SoftwareAppId, x.ContextKey }).IsUnique();
        model.Entity<DestinationMembership>().HasOne<DestinationUser>().WithMany().HasForeignKey(x => x.UserId);
        model.Entity<DestinationNote>().HasOne<DestinationMembership>().WithMany().HasForeignKey(x => x.MembershipId);
    }
}
