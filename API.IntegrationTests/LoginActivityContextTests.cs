using API.Data;
using API.DTOs;
using API.Models;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace API.IntegrationTests;

public sealed class LoginActivityContextTests
{
    [Fact]
    public void Login_activity_model_persists_structured_device_and_location_context()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer("Server=(localdb)\\mssqllocaldb;Database=LoginActivityContextMetadata;Trusted_Connection=True")
            .Options;
        using var db = new AppDbContext(options);
        var entity = db.Model.FindEntityType(typeof(LoginActivity));

        Assert.NotNull(entity);
        Assert.Equal(160, entity.FindProperty(nameof(LoginActivity.DeviceName))?.GetMaxLength());
        Assert.Equal(9, entity.FindProperty(nameof(LoginActivity.Latitude))?.GetPrecision());
        Assert.Equal(6, entity.FindProperty(nameof(LoginActivity.Latitude))?.GetScale());
        Assert.Equal(9, entity.FindProperty(nameof(LoginActivity.Longitude))?.GetPrecision());
        Assert.Equal(6, entity.FindProperty(nameof(LoginActivity.Longitude))?.GetScale());
        Assert.Equal(9, entity.FindProperty(nameof(LoginActivity.LocationAccuracyMeters))?.GetPrecision());
        Assert.Equal(2, entity.FindProperty(nameof(LoginActivity.LocationAccuracyMeters))?.GetScale());
        Assert.Equal(100, entity.FindProperty(nameof(LoginActivity.TimeZone))?.GetMaxLength());
    }

    [Fact]
    public void Login_request_accepts_optional_client_context()
    {
        var request = new LoginRequest("user@example.com", "password123", "Windows Desktop", 12.9716, 77.5946, 25, "Asia/Calcutta");

        Assert.Equal("Windows Desktop", request.DeviceName);
        Assert.Equal(12.9716, request.Latitude);
        Assert.Equal(77.5946, request.Longitude);
        Assert.Equal(25, request.LocationAccuracyMeters);
        Assert.Equal("Asia/Calcutta", request.TimeZone);
    }
}
