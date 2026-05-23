using API.Data;
using API.DTOs;
using API.Models;
using API.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TenantManagementController(AppDbContext db) : ControllerBase
{
    private const string ForcedStandardUserEmail = "padhmavignesh99@gmail.com";

    [HttpGet("tenant-types")]
    [AllowAnonymous]
    public async Task<ActionResult<List<TenantTypeDto>>> GetTenantTypes()
    {
        var items = await db.TenantTypes
            .AsNoTracking()
            .Where(x => x.IsActive != false)
            .OrderBy(x => x.Code == "ADMIN" ? 0 : 1)
            .ThenBy(x => x.Name)
            .Select(x => new TenantTypeDto(x.TenantTypeId, x.Code, x.Name, x.IsActive))
            .ToListAsync();

        return Ok(items);
    }

    [HttpGet("countries")]
    [AllowAnonymous]
    public async Task<ActionResult<List<CountryDto>>> GetCountries()
    {
        var items = await db.AddressCountries
            .AsNoTracking()
            .Where(x => x.IsActive)
            .OrderBy(x => x.Name)
            .Select(x => new CountryDto(x.Id, x.Name, x.Name, x.IsActive))
            .ToListAsync();

        return Ok(items);
    }

    [HttpGet("states")]
    [AllowAnonymous]
    public async Task<ActionResult<List<StateDto>>> GetStates([FromQuery] int? countryId)
    {
        var query = db.AddressStates.AsNoTracking().Where(x => x.IsActive);
        if (countryId.HasValue)
        {
            query = query.Where(x => x.CountryId == countryId.Value);
        }

        var items = await query
            .OrderBy(x => x.Name)
            .Select(x => new StateDto(x.Id, x.CountryId, x.Name, x.IsActive))
            .ToListAsync();

        return Ok(items);
    }

    [HttpGet("time-zones")]
    [AllowAnonymous]
    public async Task<ActionResult<List<TimeZoneDto>>> GetTimeZones()
    {
        var items = await db.TimeZones
            .AsNoTracking()
            .Where(x => x.IsActive != false)
            .OrderBy(x => x.Name)
            .Select(x => new TimeZoneDto(x.TimeZoneId, x.Name, x.UtcOffset, x.IsActive))
            .ToListAsync();

        return Ok(items);
    }

    [HttpGet("tenants")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<List<TenantLookupDto>>> GetTenants()
    {
        var items = await db.Tenants
            .AsNoTracking()
            .Where(x => x.IsActive != false)
            .OrderBy(x => x.Organization)
            .ThenBy(x => x.TenantId)
            .Select(x => new TenantLookupDto(x.TenantId, x.Organization ?? x.Name))
            .ToListAsync();

        return Ok(items);
    }

    [HttpGet("tenants/{tenantId:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<TenantDetailDto>> GetTenant(int tenantId)
    {
        var tenant = await db.Tenants
            .AsNoTracking()
            .Include(t => t.TenantAddresses)
            .Include(t => t.TenantUsers)
            .FirstOrDefaultAsync(t => t.TenantId == tenantId);

        if (tenant is null)
        {
            return NotFound();
        }

        return Ok(ToDetailDto(tenant));
    }

    [HttpPost("tenants")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<TenantDetailDto>> CreateTenant([FromBody] CreateTenantRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var tenantTypeExists = await db.TenantTypes.AnyAsync(x => x.TenantTypeId == request.TenantTypeId && x.IsActive != false);
        if (!tenantTypeExists)
        {
            return BadRequest("Invalid tenant type.");
        }

        var countryExists = await db.AddressCountries.AnyAsync(x => x.Id == request.CountryId && x.IsActive);
        if (!countryExists)
        {
            return BadRequest("Invalid country.");
        }

        var email = request.Email!.Trim().ToLowerInvariant();
        var exists = await db.Tenants.AnyAsync(x => x.Email == email);
        if (exists)
        {
            return BadRequest("Tenant email already exists.");
        }

        var tenant = new Tenant
        {
            TenantTypeId = request.TenantTypeId,
            TenantGuid = Guid.NewGuid(),
            Organization = request.Organization?.Trim(),
            ContactName = request.ContactName!.Trim(),
            Phone = request.Phone?.Trim(),
            Email = email,
            CountryId = request.CountryId,
            Dbserver = request.Dbserver!.Trim(),
            Dbname = request.Dbname!.Trim(),
            Dbusername = request.Dbusername!.Trim(),
            Dbpassword = PasswordSecurity.Hash(request.Dbpassword!.Trim()),
            IsActive = request.IsActive ?? true,
            Name = request.Organization?.Trim() ?? request.ContactName!.Trim(),
            Slug = GenerateSlug(request.Organization ?? request.ContactName!),
            CreatedAtUtc = DateTime.UtcNow
        };

        db.Tenants.Add(tenant);
        await db.SaveChangesAsync();

        var created = await db.Tenants
            .AsNoTracking()
            .Include(t => t.TenantAddresses)
            .Include(t => t.TenantUsers)
            .FirstAsync(t => t.TenantId == tenant.TenantId);

        return CreatedAtAction(nameof(GetTenant), new { tenantId = created.TenantId }, ToDetailDto(created));
    }

    [HttpPost("tenants/{tenantId:int}/addresses")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<TenantAddressDto>> CreateTenantAddress(int tenantId, [FromBody] CreateTenantAddressRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var tenantExists = await db.Tenants.AnyAsync(x => x.TenantId == tenantId);
        if (!tenantExists)
        {
            return NotFound("Tenant not found.");
        }

        var state = await db.AddressStates
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == request.StateId && x.CountryId == request.CountryId && x.IsActive);
        if (state is null)
        {
            return BadRequest("Invalid country/state combination.");
        }

        var entity = new TenantAddress
        {
            TenantId = tenantId,
            FullName = request.FullName!.Trim(),
            Line1 = request.Line1!.Trim(),
            Line2 = string.IsNullOrWhiteSpace(request.Line2) ? null : request.Line2.Trim(),
            Landmark = string.IsNullOrWhiteSpace(request.Landmark) ? null : request.Landmark.Trim(),
            Email = request.Email!.Trim().ToLowerInvariant(),
            Phone = request.Phone!.Trim(),
            CountryId = request.CountryId,
            StateId = request.StateId,
            Town = request.Town!.Trim(),
            Pincode = request.Pincode!.Trim()
        };

        db.TenantAddresses.Add(entity);
        await db.SaveChangesAsync();

        return Ok(ToDto(entity));
    }

    [HttpPost("tenants/{tenantId:int}/users")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<TenantUserDto>> CreateTenantUser(int tenantId, [FromBody] CreateTenantUserRequest request)
    {
        if (!ModelState.IsValid)
        {
            return ValidationProblem(ModelState);
        }

        var tenantExists = await db.Tenants.AnyAsync(x => x.TenantId == tenantId);
        if (!tenantExists)
        {
            return NotFound("Tenant not found.");
        }

        if (request.CountryId.HasValue)
        {
            var countryExists = await db.AddressCountries.AnyAsync(x => x.Id == request.CountryId && x.IsActive);
            if (!countryExists)
            {
                return BadRequest("Invalid country.");
            }
        }

        if (request.TimeZoneId.HasValue)
        {
            var timezoneExists = await db.TimeZones.AnyAsync(x => x.TimeZoneId == request.TimeZoneId && x.IsActive != false);
            if (!timezoneExists)
            {
                return BadRequest("Invalid time zone.");
            }
        }
        if (request.EmployeeId.HasValue)
        {
            var employeeExists = await db.Employees.AnyAsync(x => x.EmpId == request.EmployeeId.Value);
            if (!employeeExists)
            {
                return BadRequest("Invalid employee.");
            }
        }

        var normalizedUsername = request.UserName!.Trim().ToLowerInvariant();
        var duplicate = await db.TenantUsers.AnyAsync(x => x.TenantId == tenantId && x.UserName == normalizedUsername);
        if (duplicate)
        {
            return BadRequest("Username already exists for this tenant.");
        }

        var user = new TenantUser
        {
            TenantId = tenantId,
            FirstName = request.FirstName!.Trim(),
            LastName = string.IsNullOrWhiteSpace(request.LastName) ? null : request.LastName.Trim(),
            DisplayName = request.DisplayName!.Trim(),
            UserName = normalizedUsername,
            Password = string.IsNullOrWhiteSpace(request.Password) ? null : PasswordSecurity.Hash(request.Password.Trim()),
            Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim(),
            CountryId = request.CountryId,
            TimeZoneId = request.TimeZoneId,
            EmployeeId = request.EmployeeId,
            IsAdmin = request.IsAdmin && !ShouldForceStandardUser(normalizedUsername),
            IsActive = request.IsActive ?? true,
            IsEmailVerified = request.IsEmailVerified,
            CreatedOn = DateTime.UtcNow
        };

        db.TenantUsers.Add(user);
        await db.SaveChangesAsync();

        return Ok(ToDto(user));
    }

    private static TenantDetailDto ToDetailDto(Tenant tenant)
    {
        var addresses = tenant.TenantAddresses.Select(ToDto).OrderBy(x => x.AddressId).ToList();
        var users = tenant.TenantUsers.Select(ToDto).OrderBy(x => x.UserId).ToList();
        return new TenantDetailDto(
            tenant.TenantId,
            tenant.TenantTypeId,
            tenant.TenantGuid,
            tenant.Organization,
            tenant.ContactName,
            tenant.Phone,
            tenant.Email,
            tenant.CountryId,
            tenant.Dbserver,
            tenant.Dbname,
            tenant.Dbusername,
            tenant.IsActive,
            addresses,
            users);
    }

    private static TenantAddressDto ToDto(TenantAddress entity) =>
        new(
            entity.AddressId,
            entity.TenantId,
            entity.FullName,
            entity.Line1,
            entity.Line2,
            entity.Landmark,
            entity.Email,
            entity.Phone,
            entity.CountryId,
            entity.StateId,
            entity.Town,
            entity.Pincode);

    private static TenantUserDto ToDto(TenantUser user) =>
        new(
            user.UserId,
            user.TenantId,
            user.EmployeeId,
            user.FirstName,
            user.LastName,
            user.DisplayName,
            user.UserName,
            user.Phone,
            user.CountryId,
            user.TimeZoneId,
            user.IsAdmin,
            user.IsActive,
            user.IsEmailVerified,
            user.CreatedOn);

    private static string GenerateSlug(string value)
    {
        var clean = value.Trim().ToLowerInvariant();
        var chars = clean.Select(c => char.IsLetterOrDigit(c) ? c : '-').ToArray();
        var slug = new string(chars);
        while (slug.Contains("--", StringComparison.Ordinal))
        {
            slug = slug.Replace("--", "-", StringComparison.Ordinal);
        }
        return slug.Trim('-');
    }

    private static bool ShouldForceStandardUser(string? email) =>
        string.Equals((email ?? string.Empty).Trim(), ForcedStandardUserEmail, StringComparison.OrdinalIgnoreCase);
}
