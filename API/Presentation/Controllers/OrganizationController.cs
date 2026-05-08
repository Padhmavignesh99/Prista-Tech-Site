using API.Data;
using API.DTOs;
using API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrganizationController(AppDbContext db) : ControllerBase
{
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
        var name = request.Name.Trim();
        var addressLine1 = request.AddressLine1.Trim();
        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(addressLine1))
        {
            return BadRequest("Site name and address are required.");
        }

        var entity = new Location
        {
            Name = name,
            AddressLine1 = addressLine1,
            City = string.IsNullOrWhiteSpace(request.City) ? null : request.City.Trim(),
            IsActive = request.IsActive ?? true
        };
        db.Locations.Add(entity);
        await db.SaveChangesAsync();
        return Ok(new SiteDto(entity.LocationId, entity.Name, entity.AddressLine1, entity.City, entity.IsActive));
    }

    [HttpPut("sites/{siteId:int}")]
    public async Task<ActionResult<SiteDto>> UpdateSite(int siteId, UpsertSiteRequest request)
    {
        var entity = await db.Locations.FirstOrDefaultAsync(x => x.LocationId == siteId);
        if (entity is null) return NotFound();

        var name = request.Name.Trim();
        var addressLine1 = request.AddressLine1.Trim();
        if (string.IsNullOrWhiteSpace(name) || string.IsNullOrWhiteSpace(addressLine1))
        {
            return BadRequest("Site name and address are required.");
        }

        entity.Name = name;
        entity.AddressLine1 = addressLine1;
        entity.City = string.IsNullOrWhiteSpace(request.City) ? null : request.City.Trim();
        entity.IsActive = request.IsActive ?? entity.IsActive;
        await db.SaveChangesAsync();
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
        var items = await db.Employees.AsNoTracking()
            .OrderBy(x => x.EmpId)
            .Select(x => new EmployeeDto(x.EmpId, x.EmpCode, x.FirstName, x.LastName, x.PrimaryEmail, x.DepartmentId, x.DesignationId, x.LocationId, x.IsActive))
            .ToListAsync();
        return Ok(items);
    }

    [HttpGet("employees/{empId:long}")]
    public async Task<ActionResult<EmployeeDto>> GetEmployeeById(long empId)
    {
        var item = await db.Employees.AsNoTracking()
            .Where(x => x.EmpId == empId)
            .Select(x => new EmployeeDto(x.EmpId, x.EmpCode, x.FirstName, x.LastName, x.PrimaryEmail, x.DepartmentId, x.DesignationId, x.LocationId, x.IsActive))
            .FirstOrDefaultAsync();
        if (item is null) return NotFound();
        return Ok(item);
    }

    [HttpPost("employees")]
    public async Task<ActionResult<EmployeeDto>> CreateEmployee(UpsertEmployeeRequest request)
    {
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
        await db.SaveChangesAsync();
        return Ok(new EmployeeDto(entity.EmpId, entity.EmpCode, entity.FirstName, entity.LastName, entity.PrimaryEmail, entity.DepartmentId, entity.DesignationId, entity.LocationId, entity.IsActive));
    }

    [HttpPut("employees/{empId:long}")]
    public async Task<ActionResult<EmployeeDto>> UpdateEmployee(long empId, UpsertEmployeeRequest request)
    {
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
        entity.AddressLine1 = string.IsNullOrWhiteSpace(request.AddressLine1) ? entity.AddressLine1 : request.AddressLine1.Trim();
        entity.IsActive = request.IsActive ?? entity.IsActive;
        entity.ModifiedOn = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok(new EmployeeDto(entity.EmpId, entity.EmpCode, entity.FirstName, entity.LastName, entity.PrimaryEmail, entity.DepartmentId, entity.DesignationId, entity.LocationId, entity.IsActive));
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
        var employeeExists = await db.Employees.AnyAsync(x => x.EmpId == request.EmpId);
        if (!employeeExists) return BadRequest("Employee not found.");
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
        var entity = await db.AssignLicenses.FirstOrDefaultAsync(x => x.AssignLicenseId == assignLicenseId);
        if (entity is null) return NotFound();

        var employeeExists = await db.Employees.AnyAsync(x => x.EmpId == request.EmpId);
        if (!employeeExists) return BadRequest("Employee not found.");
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
