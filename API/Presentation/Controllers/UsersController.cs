using API.DTOs;
using API.Data;
using API.Mappers;
using API.Models;
using API.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsersController(AppDbContext dbContext) : ControllerBase
{
    private long? CurrentUserId()
    {
        var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return long.TryParse(id, out var parsed) ? parsed : null;
    }

    private async Task<bool> IsCurrentUserAdminAsync()
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return false;
        var currentUser = await dbContext.TenantUsers.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == userId.Value);
        return currentUser?.IsAdmin == true;
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();

        var user = await dbContext.TenantUsers.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null) return NotFound();
        return Ok(user.ToDto(new[] { user.IsAdmin ? "Admin" : "User" }));
    }

    [Authorize]
    [HttpPut("me")]
    public async Task<IActionResult> UpdateMe(UserProfileUpdateRequest request)
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();

        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null) return NotFound();
        if (!TryDecodeBase64(request.ProfileImageDataUrl, out var profilePhotoBytes))
        {
            return BadRequest("Invalid profile image format.");
        }

        user.DisplayName = request.FullName.Trim();
        user.FirstName = request.FullName.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries).FirstOrDefault() ?? user.FirstName;
        user.Photo = profilePhotoBytes;
        await dbContext.SaveChangesAsync();
        return Ok(new { message = "Profile updated." });
    }

    [Authorize(Roles = "Admin")]
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var users = await dbContext.TenantUsers.AsNoTracking().OrderByDescending(u => u.CreatedOn).ToListAsync();
        return Ok(users.Select(u => u.ToDto(new[] { u.IsAdmin ? "Admin" : "User" })).ToList());
    }

    [Authorize]
    [HttpGet("{id:long}")]
    public async Task<IActionResult> GetById(long id)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();
        var user = await dbContext.TenantUsers.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == id);
        if (user is null) return NotFound();
        return Ok(user.ToDto(new[] { user.IsAdmin ? "Admin" : "User" }));
    }

    [Authorize]
    [HttpPost]
    public async Task<IActionResult> Create(UserCreateRequest request)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        if (await dbContext.TenantUsers.AnyAsync(u => u.UserName == normalizedEmail)) return BadRequest("Email already exists.");

        var user = new TenantUser
        {
            TenantId = 1,
            FirstName = request.FullName.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries).FirstOrDefault() ?? request.FullName.Trim(),
            LastName = null,
            DisplayName = request.FullName.Trim(),
            UserName = normalizedEmail,
            Password = PasswordSecurity.Hash(request.Password),
            IsActive = true,
            IsEmailVerified = true,
            IsAdmin = request.Role.Equals("Admin", StringComparison.OrdinalIgnoreCase),
            CreatedOn = DateTime.UtcNow
        };

        dbContext.TenantUsers.Add(user);
        await dbContext.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = user.UserId }, new { id = user.UserId, email = user.UserName, role = user.IsAdmin ? "Admin" : "User" });
    }

    [Authorize]
    [HttpPut("{id:long}")]
    public async Task<IActionResult> Update(long id, UserUpdateRequest request)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();

        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == id);
        if (user is null) return NotFound();

        user.DisplayName = request.FullName.Trim();
        user.IsActive = request.IsActive;
        user.IsAdmin = request.Role.Equals("Admin", StringComparison.OrdinalIgnoreCase);
        await dbContext.SaveChangesAsync();
        return Ok(new { message = "User updated." });
    }

    [Authorize]
    [HttpDelete("{id:long}")]
    public async Task<IActionResult> Delete(long id)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();
        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == id);
        if (user is null) return NotFound();
        user.IsActive = false;
        await dbContext.SaveChangesAsync();
        return NoContent();
    }

    [Authorize]
    [HttpPut("{id:long}/reset-password")]
    public async Task<IActionResult> ResetPassword(long id, UserPasswordResetRequest request)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();
        var user = await dbContext.TenantUsers.FirstOrDefaultAsync(u => u.UserId == id);
        if (user is null) return NotFound("User not found.");
        user.Password = PasswordSecurity.Hash(request.NewPassword);
        user.IsActive = true;
        await dbContext.SaveChangesAsync();
        return Ok(new { message = "Password reset successful." });
    }

    [Authorize]
    [HttpGet("addresses")]
    public async Task<IActionResult> GetMyAddresses()
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();
        var addresses = await dbContext.UserAddresses.AsNoTracking().Include(a => a.Country).Include(a => a.State)
            .Where(a => a.UserId == userId.Value).OrderByDescending(a => a.IsDefault).ThenByDescending(a => a.UpdatedAtUtc).ToListAsync();
        return Ok(addresses.Select(a => a.ToDto()));
    }

    [Authorize]
    [HttpGet("{id:long}/addresses")]
    public async Task<IActionResult> GetUserAddresses(long id)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();
        if (!await dbContext.TenantUsers.AsNoTracking().AnyAsync(u => u.UserId == id)) return NotFound("User not found.");
        var addresses = await dbContext.UserAddresses.AsNoTracking().Include(a => a.Country).Include(a => a.State)
            .Where(a => a.UserId == id).OrderByDescending(a => a.IsDefault).ThenByDescending(a => a.UpdatedAtUtc).ToListAsync();
        return Ok(addresses.Select(a => a.ToDto()));
    }

    [Authorize]
    [HttpPost("addresses")]
    public Task<IActionResult> CreateAddress(UserAddressRequest request) => CreateAddressInternal(CurrentUserId(), request, false);

    [Authorize]
    [HttpPost("{id:long}/addresses")]
    public Task<IActionResult> CreateUserAddress(long id, UserAddressRequest request) => CreateAddressInternal(id, request, true);

    private async Task<IActionResult> CreateAddressInternal(long? userId, UserAddressRequest request, bool adminRoute)
    {
        if (!userId.HasValue) return Unauthorized();
        if (adminRoute && !await IsCurrentUserAdminAsync()) return Forbid();
        if (!await dbContext.TenantUsers.AsNoTracking().AnyAsync(u => u.UserId == userId.Value)) return NotFound("User not found.");

        const int maxAddressesPerUser = 3;
        if (await dbContext.UserAddresses.CountAsync(a => a.UserId == userId.Value) >= maxAddressesPerUser) return BadRequest("3 address want to add delete the one address");

        var state = await dbContext.AddressStates.AsNoTracking().FirstOrDefaultAsync(s => s.Id == request.StateId && s.CountryId == request.CountryId && s.IsActive);
        if (state is null) return BadRequest("Selected state is invalid for selected country.");

        if (request.IsDefault)
        {
            var existingDefaults = await dbContext.UserAddresses.Where(a => a.UserId == userId.Value && a.IsDefault).ToListAsync();
            foreach (var item in existingDefaults) { item.IsDefault = false; item.UpdatedAtUtc = DateTime.UtcNow; }
        }

        var address = new UserAddress
        {
            UserId = userId.Value,
            AddressLine = request.AddressLine.Trim(),
            Area = request.Area.Trim(),
            Landmark = request.Landmark.Trim(),
            CountryId = request.CountryId,
            StateId = request.StateId,
            Pincode = request.Pincode.Trim(),
            IsDefault = request.IsDefault
        };

        dbContext.UserAddresses.Add(address);
        await dbContext.SaveChangesAsync();
        var saved = await dbContext.UserAddresses.AsNoTracking().Include(a => a.Country).Include(a => a.State).FirstAsync(a => a.Id == address.Id);
        return Ok(saved.ToDto());
    }

    [Authorize]
    [HttpPut("addresses/{id:int}")]
    public async Task<IActionResult> UpdateAddress(int id, UserAddressRequest request)
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();
        return await UpdateAddressInternal(userId.Value, id, request, false);
    }

    [Authorize]
    [HttpPut("{id:long}/addresses/{addressId:int}")]
    public async Task<IActionResult> UpdateUserAddress(long id, int addressId, UserAddressRequest request)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();
        return await UpdateAddressInternal(id, addressId, request, true);
    }

    private async Task<IActionResult> UpdateAddressInternal(long userId, int addressId, UserAddressRequest request, bool _)
    {
        if (!await dbContext.TenantUsers.AsNoTracking().AnyAsync(u => u.UserId == userId)) return NotFound("User not found.");
        var address = await dbContext.UserAddresses.FirstOrDefaultAsync(a => a.Id == addressId && a.UserId == userId);
        if (address is null) return NotFound();

        var state = await dbContext.AddressStates.AsNoTracking().FirstOrDefaultAsync(s => s.Id == request.StateId && s.CountryId == request.CountryId && s.IsActive);
        if (state is null) return BadRequest("Selected state is invalid for selected country.");

        if (request.IsDefault)
        {
            var existingDefaults = await dbContext.UserAddresses.Where(a => a.UserId == userId && a.IsDefault && a.Id != addressId).ToListAsync();
            foreach (var item in existingDefaults) { item.IsDefault = false; item.UpdatedAtUtc = DateTime.UtcNow; }
        }

        address.AddressLine = request.AddressLine.Trim();
        address.Area = request.Area.Trim();
        address.Landmark = request.Landmark.Trim();
        address.CountryId = request.CountryId;
        address.StateId = request.StateId;
        address.Pincode = request.Pincode.Trim();
        address.IsDefault = request.IsDefault;
        address.UpdatedAtUtc = DateTime.UtcNow;

        await dbContext.SaveChangesAsync();
        var saved = await dbContext.UserAddresses.AsNoTracking().Include(a => a.Country).Include(a => a.State).FirstAsync(a => a.Id == address.Id);
        return Ok(saved.ToDto());
    }

    [Authorize]
    [HttpDelete("addresses/{id:int}")]
    public async Task<IActionResult> DeleteAddress(int id)
    {
        var userId = CurrentUserId();
        if (!userId.HasValue) return Unauthorized();
        var address = await dbContext.UserAddresses.FirstOrDefaultAsync(a => a.Id == id && a.UserId == userId.Value);
        if (address is null) return NotFound();
        dbContext.UserAddresses.Remove(address);
        await dbContext.SaveChangesAsync();
        return NoContent();
    }

    [Authorize]
    [HttpDelete("{id:long}/addresses/{addressId:int}")]
    public async Task<IActionResult> DeleteUserAddress(long id, int addressId)
    {
        if (!await IsCurrentUserAdminAsync()) return Forbid();
        var address = await dbContext.UserAddresses.FirstOrDefaultAsync(a => a.Id == addressId && a.UserId == id);
        if (address is null) return NotFound();
        dbContext.UserAddresses.Remove(address);
        await dbContext.SaveChangesAsync();
        return NoContent();
    }

    [Authorize]
    [HttpGet("address-countries")]
    public async Task<IActionResult> GetAddressCountries()
    {
        var countries = await dbContext.AddressCountries.AsNoTracking().Where(c => c.IsActive).OrderBy(c => c.Name).ToListAsync();
        return Ok(countries.Select(c => c.ToDto()));
    }

    [Authorize]
    [HttpGet("address-states")]
    public async Task<IActionResult> GetAddressStates([FromQuery] int countryId)
    {
        var states = await dbContext.AddressStates.AsNoTracking().Where(s => s.IsActive && s.CountryId == countryId).OrderBy(s => s.Name).ToListAsync();
        return Ok(states.Select(s => s.ToDto()));
    }

    private static bool TryDecodeBase64(string? base64, out byte[]? bytes)
    {
        bytes = null;
        if (string.IsNullOrWhiteSpace(base64))
        {
            return true;
        }

        var value = base64.Trim();
        var commaIndex = value.IndexOf(',');
        if (commaIndex >= 0)
        {
            value = value[(commaIndex + 1)..];
        }

        try
        {
            bytes = Convert.FromBase64String(value);
            return true;
        }
        catch (FormatException)
        {
            return false;
        }
    }
}
