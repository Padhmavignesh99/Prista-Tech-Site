namespace API.Services;

public interface ITenantDatabaseProvisioner
{
    Task ProvisionTenantDatabaseAsync(int tenantId, long tenantUserId, CancellationToken cancellationToken = default);
}
