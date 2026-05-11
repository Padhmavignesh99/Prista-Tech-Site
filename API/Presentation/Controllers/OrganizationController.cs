using API.Data;
using API.DTOs;
using API.Models;
using API.Security;
using Microsoft.Data.SqlClient;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrganizationController(AppDbContext db) : ControllerBase
{
    private static bool IsUniqueConstraintViolation(DbUpdateException ex, string indexName)
    {
        return ex.InnerException is SqlException sqlEx
            && (sqlEx.Number == 2601 || sqlEx.Number == 2627)
            && sqlEx.Message.Contains(indexName, StringComparison.OrdinalIgnoreCase);
    }

    private long? CurrentUserId()
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return long.TryParse(id, out var parsed) ? parsed : null;
    }

    private async Task<TenantUser?> GetCurrentTenantUserAsync()
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return null;
        return await db.TenantUsers.FirstOrDefaultAsync(x => x.UserId == userId.Value);
    }

    private async Task SyncEmployeeUserRecordsAsync(Employee employee, int tenantId, bool? isActiveOverride = null)
    {
        var normalizedEmail = employee.PrimaryEmail.Trim().ToLowerInvariant();
        var effectiveIsActive = isActiveOverride ?? employee.IsActive ?? true;

        var tenantUser = await db.TenantUsers.FirstOrDefaultAsync(x =>
            x.TenantId == tenantId &&
            x.UserName == normalizedEmail);

        if (tenantUser is null)
        {
            tenantUser = new TenantUser
            {
                TenantId = tenantId,
                FirstName = employee.FirstName.Trim(),
                LastName = string.IsNullOrWhiteSpace(employee.LastName) ? null : employee.LastName!.Trim(),
                DisplayName = string.Join(" ", new[] { employee.FirstName?.Trim(), employee.LastName?.Trim() }.Where(x => !string.IsNullOrWhiteSpace(x))),
                UserName = normalizedEmail,
                Password = PasswordSecurity.Hash(employee.Password),
                IsAdmin = false,
                IsActive = effectiveIsActive,
                IsEmailVerified = true,
                CreatedOn = DateTime.UtcNow
            };
            db.TenantUsers.Add(tenantUser);
        }
        else
        {
            tenantUser.FirstName = employee.FirstName.Trim();
            tenantUser.LastName = string.IsNullOrWhiteSpace(employee.LastName) ? null : employee.LastName!.Trim();
            tenantUser.DisplayName = string.Join(" ", new[] { employee.FirstName?.Trim(), employee.LastName?.Trim() }.Where(x => !string.IsNullOrWhiteSpace(x)));
            if (!tenantUser.IsAdmin)
            {
                tenantUser.Password = PasswordSecurity.Hash(employee.Password);
            }
            tenantUser.IsActive = effectiveIsActive;
        }

        var orgUser = await db.Users.FirstOrDefaultAsync(x => x.TenantUserId == tenantUser.UserId);
        if (orgUser is null)
        {
            orgUser = new User
            {
                TenantUserId = tenantUser.UserId,
                FirstName = tenantUser.FirstName,
                LastName = tenantUser.LastName,
                IsActive = effectiveIsActive,
                CreatedBy = CurrentUserId(),
                CreatedOn = DateTime.UtcNow
            };
            db.Users.Add(orgUser);
        }
        else
        {
            orgUser.FirstName = tenantUser.FirstName;
            orgUser.LastName = tenantUser.LastName;
            orgUser.IsActive = effectiveIsActive;
        }
    }

    private async Task<Employee> EnsureCurrentTenantUserEmployeeAsync(TenantUser currentTenantUser)
    {
        var normalizedEmail = currentTenantUser.UserName.Trim().ToLowerInvariant();
        var existing = await db.Employees.FirstOrDefaultAsync(x => x.PrimaryEmail.ToLower() == normalizedEmail);
        if (existing is not null) return existing;

        var departmentId = await db.Departments.AsNoTracking()
            .OrderBy(x => x.DepartmentId)
            .Select(x => x.DepartmentId)
            .FirstOrDefaultAsync();
        if (departmentId <= 0)
        {
            var department = new Department { Name = "General", IsActive = true };
            db.Departments.Add(department);
            await db.SaveChangesAsync();
            departmentId = department.DepartmentId;
        }

        var designationId = await db.Designations.AsNoTracking()
            .OrderBy(x => x.DesignationId)
            .Select(x => x.DesignationId)
            .FirstOrDefaultAsync();
        if (designationId <= 0)
        {
            var designation = new Designation { Name = "Administrator", IsActive = true };
            db.Designations.Add(designation);
            await db.SaveChangesAsync();
            designationId = designation.DesignationId;
        }

        var locationId = await db.Locations.AsNoTracking()
            .OrderBy(x => x.LocationId)
            .Select(x => x.LocationId)
            .FirstOrDefaultAsync();
        if (locationId <= 0)
        {
            var location = new Location
            {
                Name = "Head Office",
                AddressLine1 = "Main Office",
                City = "N/A",
                IsActive = true
            };
            db.Locations.Add(location);
            await db.SaveChangesAsync();
            locationId = location.LocationId;
        }

        var firstName = string.IsNullOrWhiteSpace(currentTenantUser.FirstName) ? "Admin" : currentTenantUser.FirstName.Trim();
        var lastName = string.IsNullOrWhiteSpace(currentTenantUser.LastName) ? null : currentTenantUser.LastName.Trim();
        var baseCode = $"ADM-{currentTenantUser.UserId}";
        var empCode = baseCode;
        var suffix = 1;
        while (await db.Employees.AnyAsync(x => x.EmpCode == empCode))
        {
            empCode = $"{baseCode}-{suffix++}";
        }

        var employee = new Employee
        {
            EmpCode = empCode,
            FirstName = firstName,
            LastName = lastName,
            PrimaryEmail = normalizedEmail,
            Gender = "Unknown",
            Dob = DateTime.UtcNow.Date,
            DesignationId = designationId,
            DepartmentId = departmentId,
            LocationId = locationId,
            Password = "AdminUser-ManagedExternally",
            ConfirmPassword = "AdminUser-ManagedExternally",
            AddressLine1 = "Main Office",
            IsActive = currentTenantUser.IsActive ?? true,
            IsAppUser = false,
            CreatedOn = DateTime.UtcNow
        };
        db.Employees.Add(employee);
        await db.SaveChangesAsync();
        return employee;
    }

    [HttpGet("departments")]
    public async Task<ActionResult<List<DepartmentDto>>> GetDepartments()
    {
        var items = await db.Departments.AsNoTracking()
            .OrderBy(x => x.Name)
            .Select(x => new DepartmentDto(x.DepartmentId, x.Name, x.IsActive))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("departments/{departmentId:int}")]
    public async Task<ActionResult<DepartmentDto>> GetDepartmentById(int departmentId)
    {
        var item = await db.Departments.AsNoTracking()
            .Where(x => x.DepartmentId == departmentId)
            .Select(x => new DepartmentDto(x.DepartmentId, x.Name, x.IsActive))
            .FirstOrDefaultAsync();
        if (item is null) return NotFound();
        return Ok(item);
    }

    [HttpPost("departments")]
    public async Task<ActionResult<DepartmentDto>> CreateDepartment(UpsertDepartmentRequest request)
    {
        var name = request.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
        {
            return BadRequest("Department name is required.");
        }

        var entity = new Department { Name = name, IsActive = request.IsActive ?? true };
        db.Departments.Add(entity);
        await db.SaveChangesAsync();
        return Ok(new DepartmentDto(entity.DepartmentId, entity.Name, entity.IsActive));
    }

    [HttpPut("departments/{departmentId:int}")]
    public async Task<ActionResult<DepartmentDto>> UpdateDepartment(int departmentId, UpsertDepartmentRequest request)
    {
        var entity = await db.Departments.FirstOrDefaultAsync(x => x.DepartmentId == departmentId);
        if (entity is null) return NotFound();

        var name = request.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
        {
            return BadRequest("Department name is required.");
        }

        entity.Name = name;
        entity.IsActive = request.IsActive ?? entity.IsActive;
        await db.SaveChangesAsync();
        return Ok(new DepartmentDto(entity.DepartmentId, entity.Name, entity.IsActive));
    }

    [HttpDelete("departments/{departmentId:int}")]
    public async Task<IActionResult> DeleteDepartment(int departmentId)
    {
        var entity = await db.Departments.FirstOrDefaultAsync(x => x.DepartmentId == departmentId);
        if (entity is null) return NotFound();
        db.Departments.Remove(entity);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("designations")]
    public async Task<ActionResult<List<DesignationDto>>> GetDesignations()
    {
        var items = await db.Designations.AsNoTracking()
            .OrderBy(x => x.Name)
            .Select(x => new DesignationDto(x.DesignationId, x.Name, x.IsActive))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("designations/{designationId:int}")]
    public async Task<ActionResult<DesignationDto>> GetDesignationById(int designationId)
    {
        var item = await db.Designations.AsNoTracking()
            .Where(x => x.DesignationId == designationId)
            .Select(x => new DesignationDto(x.DesignationId, x.Name, x.IsActive))
            .FirstOrDefaultAsync();
        if (item is null) return NotFound();
        return Ok(item);
    }

    [HttpPost("designations")]
    public async Task<ActionResult<DesignationDto>> CreateDesignation(UpsertDesignationRequest request)
    {
        var name = request.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
        {
            return BadRequest("Designation name is required.");
        }

        var entity = new Designation { Name = name, IsActive = request.IsActive ?? true };
        db.Designations.Add(entity);
        await db.SaveChangesAsync();
        return Ok(new DesignationDto(entity.DesignationId, entity.Name, entity.IsActive));
    }

    [HttpPut("designations/{designationId:int}")]
    public async Task<ActionResult<DesignationDto>> UpdateDesignation(int designationId, UpsertDesignationRequest request)
    {
        var entity = await db.Designations.FirstOrDefaultAsync(x => x.DesignationId == designationId);
        if (entity is null) return NotFound();

        var name = request.Name.Trim();
        if (string.IsNullOrWhiteSpace(name))
        {
            return BadRequest("Designation name is required.");
        }

        entity.Name = name;
        entity.IsActive = request.IsActive ?? entity.IsActive;
        await db.SaveChangesAsync();
        return Ok(new DesignationDto(entity.DesignationId, entity.Name, entity.IsActive));
    }

    [HttpDelete("designations/{designationId:int}")]
    public async Task<IActionResult> DeleteDesignation(int designationId)
    {
        var entity = await db.Designations.FirstOrDefaultAsync(x => x.DesignationId == designationId);
        if (entity is null) return NotFound();
        db.Designations.Remove(entity);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("sites")]
    public async Task<ActionResult<List<SiteDto>>> GetSites()
    {
        var items = await db.Locations.AsNoTracking()
            .OrderBy(x => x.Name)
            .Select(x => new SiteDto(x.LocationId, x.Name, x.AddressLine1, x.City, x.IsActive))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("sites/{siteId:int}")]
    public async Task<ActionResult<SiteDto>> GetSiteById(int siteId)
    {
        var item = await db.Locations.AsNoTracking()
            .Where(x => x.LocationId == siteId)
            .Select(x => new SiteDto(x.LocationId, x.Name, x.AddressLine1, x.City, x.IsActive))
            .FirstOrDefaultAsync();
        if (item is null) return NotFound();
        return Ok(item);
    }

    [HttpPost("sites")]
    public async Task<ActionResult<SiteDto>> CreateSite(UpsertSiteRequest request)
    {
        var name = request.Name?.Trim() ?? string.Empty;
        var addressLine1 = request.AddressLine1?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(addressLine1))
        {
            return BadRequest("Site name and address are required.");
        }
        var duplicateExists = await db.Locations.AnyAsync(x => x.Name == name);
        if (duplicateExists)
        {
            return BadRequest("Site name already exists.");
        }

        var entity = new Location
        {
            Name = name,
            AddressLine1 = addressLine1,
            City = string.IsNullOrWhiteSpace(request.City) ? null : request.City.Trim(),
            IsActive = request.IsActive ?? true
        };
        db.Locations.Add(entity);
        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (IsUniqueConstraintViolation(ex, "IX_Locations_Name"))
        {
            return BadRequest("Site name already exists.");
        }
        return Ok(new SiteDto(entity.LocationId, entity.Name, entity.AddressLine1, entity.City, entity.IsActive));
    }

    [HttpPut("sites/{siteId:int}")]
    public async Task<ActionResult<SiteDto>> UpdateSite(int siteId, UpsertSiteRequest request)
    {
        var entity = await db.Locations.FirstOrDefaultAsync(x => x.LocationId == siteId);
        if (entity is null) return NotFound();

        var name = request.Name?.Trim() ?? string.Empty;
        var addressLine1 = request.AddressLine1?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(addressLine1))
        {
            return BadRequest("Site name and address are required.");
        }
        var duplicateExists = await db.Locations.AnyAsync(x => x.LocationId != siteId && x.Name == name);
        if (duplicateExists)
        {
            return BadRequest("Site name already exists.");
        }

        entity.Name = name;
        entity.AddressLine1 = addressLine1;
        entity.City = string.IsNullOrWhiteSpace(request.City) ? null : request.City.Trim();
        entity.IsActive = request.IsActive ?? entity.IsActive;
        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (IsUniqueConstraintViolation(ex, "IX_Locations_Name"))
        {
            return BadRequest("Site name already exists.");
        }
        return Ok(new SiteDto(entity.LocationId, entity.Name, entity.AddressLine1, entity.City, entity.IsActive));
    }

    [HttpDelete("sites/{siteId:int}")]
    public async Task<IActionResult> DeleteSite(int siteId)
    {
        var entity = await db.Locations.FirstOrDefaultAsync(x => x.LocationId == siteId);
        if (entity is null) return NotFound();
        db.Locations.Remove(entity);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("locations")]
    public async Task<ActionResult<List<LocationDto>>> GetLocations()
    {
        var items = await db.Locations.AsNoTracking()
            .OrderBy(x => x.Name)
            .Select(x => new LocationDto(x.LocationId, x.Name, x.AddressLine1, x.City, x.IsActive))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("users")]
    public async Task<ActionResult<List<OrgUserDto>>> GetUsers()
    {
        var items = await db.Users.AsNoTracking()
            .OrderBy(x => x.UserId)
            .Select(x => new OrgUserDto(x.UserId, x.TenantUserId, x.FirstName, x.LastName, x.IsActive))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("devices")]
    public async Task<ActionResult<List<DeviceDto>>> GetDevices()
    {
        var items = await db.Devices.AsNoTracking()
            .OrderBy(x => x.DeviceId)
            .Select(x => new DeviceDto(x.DeviceId, x.Name, x.Uid, x.IsActive, x.CreatedBy))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("variables")]
    public async Task<ActionResult<List<VariableDto>>> GetVariables()
    {
        var items = await db.Variables.AsNoTracking()
            .OrderBy(x => x.VariableId)
            .Select(x => new VariableDto(x.VariableId, x.DeviceId, x.Name, x.IsActive, x.CreatedBy))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("employees")]
    public async Task<ActionResult<List<EmployeeDto>>> GetEmployees()
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is not null)
        {
            await EnsureCurrentTenantUserEmployeeAsync(currentTenantUser);
        }

        var items = await db.Employees.AsNoTracking()
            .OrderBy(x => x.EmpId)
            .Select(x => new EmployeeDto(x.EmpId, x.EmpCode, x.FirstName, x.LastName, x.PrimaryEmail, x.DepartmentId, x.DesignationId, x.LocationId, x.Password, x.ConfirmPassword, x.IsActive))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("employees/{empId:long}")]
    public async Task<ActionResult<EmployeeDto>> GetEmployeeById(long empId)
    {
        var item = await db.Employees.AsNoTracking()
            .Where(x => x.EmpId == empId)
            .Select(x => new EmployeeDto(x.EmpId, x.EmpCode, x.FirstName, x.LastName, x.PrimaryEmail, x.DepartmentId, x.DesignationId, x.LocationId, x.Password, x.ConfirmPassword, x.IsActive))
            .FirstOrDefaultAsync();
        if (item is null) return NotFound();
        return Ok(item);
    }

    [HttpPost("employees")]
    public async Task<ActionResult<EmployeeDto>> CreateEmployee(UpsertEmployeeRequest request)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var password = request.Password?.Trim() ?? string.Empty;
        var confirmPassword = request.ConfirmPassword?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(password) || string.IsNullOrWhiteSpace(confirmPassword))
        {
            return BadRequest("Password and confirm password are required.");
        }
        if (!string.Equals(password, confirmPassword, StringComparison.Ordinal))
        {
            return BadRequest("Password and confirm password must match.");
        }

        var entity = new Employee
        {
            EmpCode = request.EmpCode.Trim(),
            FirstName = request.FirstName.Trim(),
            LastName = string.IsNullOrWhiteSpace(request.LastName) ? null : request.LastName.Trim(),
            PrimaryEmail = request.PrimaryEmail.Trim(),
            Gender = string.IsNullOrWhiteSpace(request.Gender) ? "Unknown" : request.Gender.Trim(),
            Dob = request.Dob == default ? DateTime.UtcNow.Date : request.Dob,
            DesignationId = request.DesignationId,
            DepartmentId = request.DepartmentId,
            LocationId = request.SiteId,
            Password = password,
            ConfirmPassword = confirmPassword,
            AddressLine1 = string.IsNullOrWhiteSpace(request.AddressLine1) ? "NA" : request.AddressLine1.Trim(),
            IsActive = request.IsActive ?? true,
            IsAppUser = false,
            CreatedOn = DateTime.UtcNow
        };

        if (string.IsNullOrWhiteSpace(entity.EmpCode) || string.IsNullOrWhiteSpace(entity.FirstName) || string.IsNullOrWhiteSpace(entity.PrimaryEmail))
        {
            return BadRequest("EmpCode, FirstName and PrimaryEmail are required.");
        }

        db.Employees.Add(entity);
        await SyncEmployeeUserRecordsAsync(entity, currentTenantUser.TenantId, entity.IsActive ?? true);
        await db.SaveChangesAsync();
        return Ok(new EmployeeDto(entity.EmpId, entity.EmpCode, entity.FirstName, entity.LastName, entity.PrimaryEmail, entity.DepartmentId, entity.DesignationId, entity.LocationId, entity.Password, entity.ConfirmPassword, entity.IsActive));
    }

    [HttpPut("employees/{empId:long}")]
    public async Task<ActionResult<EmployeeDto>> UpdateEmployee(long empId, UpsertEmployeeRequest request)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var password = request.Password?.Trim() ?? string.Empty;
        var confirmPassword = request.ConfirmPassword?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(password) || string.IsNullOrWhiteSpace(confirmPassword))
        {
            return BadRequest("Password and confirm password are required.");
        }
        if (!string.Equals(password, confirmPassword, StringComparison.Ordinal))
        {
            return BadRequest("Password and confirm password must match.");
        }

        var entity = await db.Employees.FirstOrDefaultAsync(x => x.EmpId == empId);
        if (entity is null) return NotFound();

        var empCode = request.EmpCode.Trim();
        var firstName = request.FirstName.Trim();
        var primaryEmail = request.PrimaryEmail.Trim();
        if (string.IsNullOrWhiteSpace(empCode) || string.IsNullOrWhiteSpace(firstName) || string.IsNullOrWhiteSpace(primaryEmail))
        {
            return BadRequest("EmpCode, FirstName and PrimaryEmail are required.");
        }

        entity.EmpCode = empCode;
        entity.FirstName = firstName;
        entity.LastName = string.IsNullOrWhiteSpace(request.LastName) ? null : request.LastName.Trim();
        entity.PrimaryEmail = primaryEmail;
        entity.Gender = string.IsNullOrWhiteSpace(request.Gender) ? entity.Gender : request.Gender.Trim();
        entity.Dob = request.Dob == default ? entity.Dob : request.Dob;
        entity.DesignationId = request.DesignationId;
        entity.DepartmentId = request.DepartmentId;
        entity.LocationId = request.SiteId;
        entity.Password = password;
        entity.ConfirmPassword = confirmPassword;
        entity.AddressLine1 = string.IsNullOrWhiteSpace(request.AddressLine1) ? entity.AddressLine1 : request.AddressLine1.Trim();
        entity.IsActive = request.IsActive ?? entity.IsActive;
        entity.ModifiedOn = DateTime.UtcNow;
        await SyncEmployeeUserRecordsAsync(entity, currentTenantUser.TenantId, entity.IsActive ?? true);
        await db.SaveChangesAsync();
        return Ok(new EmployeeDto(entity.EmpId, entity.EmpCode, entity.FirstName, entity.LastName, entity.PrimaryEmail, entity.DepartmentId, entity.DesignationId, entity.LocationId, entity.Password, entity.ConfirmPassword, entity.IsActive));
    }

    [HttpDelete("employees/{empId:long}")]
    public async Task<IActionResult> DeleteEmployee(long empId)
    {
        var entity = await db.Employees.FirstOrDefaultAsync(x => x.EmpId == empId);
        if (entity is null) return NotFound();
        db.Employees.Remove(entity);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("assignLicenses")]
    public async Task<ActionResult<List<AssignLicenseDto>>> GetAssignLicenses()
    {
        var assignmentStats = await db.AssignLicenses.AsNoTracking()
            .GroupBy(x => x.SubscriptionId)
            .Select(g => new { SubscriptionId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.SubscriptionId, x => x.Count);

        var subscriptionLimits = await db.Subscriptions.AsNoTracking()
            .Include(x => x.ProductPlan)
            .Select(x => new
            {
                x.SubscriptionId,
                Allowed = Math.Max(1, x.ProductPlan.NoOfLicensesAssigned)
            })
            .ToDictionaryAsync(x => x.SubscriptionId, x => x.Allowed);

        var entities = await db.AssignLicenses.AsNoTracking()
            .OrderByDescending(x => x.AssignedOn)
            .ToListAsync();

        var items = entities
            .Select(x =>
            {
                var allowed = subscriptionLimits.TryGetValue(x.SubscriptionId, out var allowedValue) ? allowedValue : 0;
                var assigned = assignmentStats.TryGetValue(x.SubscriptionId, out var assignedValue) ? assignedValue : 0;
                return new AssignLicenseDto(
                    x.AssignLicenseId,
                    x.EmpId,
                    x.SubscriptionId,
                    x.IsActive,
                    x.AssignedOn,
                    allowed,
                    assigned,
                    Math.Max(0, allowed - assigned));
            })
            .ToList();
        return Ok(items);
    }

    [HttpGet("assignLicenses/{assignLicenseId:long}")]
    public async Task<ActionResult<AssignLicenseDto>> GetAssignLicenseById(long assignLicenseId)
    {
        var entity = await db.AssignLicenses.AsNoTracking()
            .FirstOrDefaultAsync(x => x.AssignLicenseId == assignLicenseId);
        if (entity is null) return NotFound();

        var assigned = await db.AssignLicenses.AsNoTracking()
            .CountAsync(x => x.SubscriptionId == entity.SubscriptionId);
        var allowed = await db.Subscriptions.AsNoTracking()
            .Where(x => x.SubscriptionId == entity.SubscriptionId)
            .Select(x => Math.Max(1, x.ProductPlan.NoOfLicensesAssigned))
            .FirstOrDefaultAsync();

        return Ok(new AssignLicenseDto(
            entity.AssignLicenseId,
            entity.EmpId,
            entity.SubscriptionId,
            entity.IsActive,
            entity.AssignedOn,
            allowed,
            assigned,
            Math.Max(0, allowed - assigned)));
    }

    [HttpPost("assignLicenses")]
    public async Task<ActionResult<AssignLicenseDto>> CreateAssignLicense(UpsertAssignLicenseRequest request)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var employee = await db.Employees.FirstOrDefaultAsync(x => x.EmpId == request.EmpId);
        if (employee is null) return BadRequest("Employee not found.");
        var subscription = await db.Subscriptions
            .Include(x => x.ProductPlan)
            .FirstOrDefaultAsync(x => x.SubscriptionId == request.SubscriptionId);
        if (subscription is null) return BadRequest("Subscription not found.");

        var alreadyAssignedToEmployee = await db.AssignLicenses
            .AnyAsync(x => x.EmpId == request.EmpId && x.SubscriptionId == request.SubscriptionId);
        if (alreadyAssignedToEmployee)
        {
            return BadRequest("This employee already has a license for the selected subscription.");
        }

        var allowed = Math.Max(1, subscription.ProductPlan.NoOfLicensesAssigned);
        var assigned = await db.AssignLicenses.CountAsync(x => x.SubscriptionId == request.SubscriptionId);
        if (assigned >= allowed)
        {
            return BadRequest($"License limit reached for this subscription. Allowed: {allowed}.");
        }

        var entity = new AssignLicense
        {
            EmpId = request.EmpId,
            SubscriptionId = request.SubscriptionId,
            IsActive = request.IsActive ?? true,
            AssignedOn = DateTime.UtcNow
        };
        db.AssignLicenses.Add(entity);
        employee.IsAppUser = true;
        await SyncEmployeeUserRecordsAsync(employee, currentTenantUser.TenantId, entity.IsActive ?? true);
        await db.SaveChangesAsync();
        var updatedAssigned = assigned + 1;
        return Ok(new AssignLicenseDto(
            entity.AssignLicenseId,
            entity.EmpId,
            entity.SubscriptionId,
            entity.IsActive,
            entity.AssignedOn,
            allowed,
            updatedAssigned,
            Math.Max(0, allowed - updatedAssigned)));
    }

    [HttpPut("assignLicenses/{assignLicenseId:long}")]
    public async Task<ActionResult<AssignLicenseDto>> UpdateAssignLicense(long assignLicenseId, UpsertAssignLicenseRequest request)
    {
        var currentTenantUser = await GetCurrentTenantUserAsync();
        if (currentTenantUser is null) return Unauthorized();

        var entity = await db.AssignLicenses.FirstOrDefaultAsync(x => x.AssignLicenseId == assignLicenseId);
        if (entity is null) return NotFound();

        var employee = await db.Employees.FirstOrDefaultAsync(x => x.EmpId == request.EmpId);
        if (employee is null) return BadRequest("Employee not found.");
        var subscription = await db.Subscriptions
            .Include(x => x.ProductPlan)
            .FirstOrDefaultAsync(x => x.SubscriptionId == request.SubscriptionId);
        if (subscription is null) return BadRequest("Subscription not found.");

        var duplicateForEmployee = await db.AssignLicenses
            .AnyAsync(x =>
                x.AssignLicenseId != assignLicenseId &&
                x.EmpId == request.EmpId &&
                x.SubscriptionId == request.SubscriptionId);
        if (duplicateForEmployee)
        {
            return BadRequest("This employee already has a license for the selected subscription.");
        }

        var allowed = Math.Max(1, subscription.ProductPlan.NoOfLicensesAssigned);
        var assigned = await db.AssignLicenses.CountAsync(x => x.SubscriptionId == request.SubscriptionId);
        var movingToDifferentSubscription = entity.SubscriptionId != request.SubscriptionId;
        if (movingToDifferentSubscription && assigned >= allowed)
        {
            return BadRequest($"License limit reached for this subscription. Allowed: {allowed}.");
        }

        entity.EmpId = request.EmpId;
        entity.SubscriptionId = request.SubscriptionId;
        entity.IsActive = request.IsActive ?? entity.IsActive;
        employee.IsAppUser = entity.IsActive ?? true;
        await SyncEmployeeUserRecordsAsync(employee, currentTenantUser.TenantId, entity.IsActive ?? true);
        await db.SaveChangesAsync();

        var updatedAssigned = await db.AssignLicenses.CountAsync(x => x.SubscriptionId == request.SubscriptionId);
        return Ok(new AssignLicenseDto(
            entity.AssignLicenseId,
            entity.EmpId,
            entity.SubscriptionId,
            entity.IsActive,
            entity.AssignedOn,
            allowed,
            updatedAssigned,
            Math.Max(0, allowed - updatedAssigned)));
    }

    [HttpDelete("assignLicenses/{assignLicenseId:long}")]
    public async Task<IActionResult> DeleteAssignLicense(long assignLicenseId)
    {
        var entity = await db.AssignLicenses.FirstOrDefaultAsync(x => x.AssignLicenseId == assignLicenseId);
        if (entity is null) return NotFound();
        db.AssignLicenses.Remove(entity);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
