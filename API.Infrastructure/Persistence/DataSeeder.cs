using API.Models;
using API.Security;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace API.Data;

public static class DataSeeder
{
    private static readonly (int Id, string Code, string Name)[] RequiredTenantTypes =
    [
        (1, "ADMIN", "Admin"),
        (2, "USER", "User"),
        (3, "BUSINESS", "Business")
    ];

    private static readonly string[] AdminEmails =
    [
        "admin@pristatech.com",
        "admin2@pristatech.com",
        "admin3@pristatech.com"
    ];
    private const string AdminPassword = "Admin@12345";
    private static readonly string[] SoftwareProductCategoryTitles = ["Manufacturing", "Healthcare"];

    public static async Task SeedRolesAndAdminAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        foreach (var required in RequiredTenantTypes)
        {
            var tenantType = await db.TenantTypes.FirstOrDefaultAsync(t =>
                t.TenantTypeId == required.Id ||
                t.Code.ToUpper() == required.Code);

            if (tenantType is null)
            {
                db.TenantTypes.Add(new TenantType
                {
                    TenantTypeId = required.Id,
                    Code = required.Code,
                    Name = required.Name,
                    IsActive = true
                });
                continue;
            }

            tenantType.Code = required.Code;
            tenantType.Name = required.Name;
            tenantType.IsActive = true;
        }

        var legacyEnterpriseTypes = await db.TenantTypes
            .Where(t => t.Code.ToUpper() == "ENTERPRISE")
            .ToListAsync();
        if (legacyEnterpriseTypes.Count > 0)
        {
            var userType = await db.TenantTypes.FirstOrDefaultAsync(t => t.Code.ToUpper() == "USER");
            if (userType is not null)
            {
                foreach (var legacy in legacyEnterpriseTypes)
                {
                    var affectedTenants = await db.Tenants.Where(x => x.TenantTypeId == legacy.TenantTypeId).ToListAsync();
                    foreach (var tenant in affectedTenants)
                    {
                        tenant.TenantTypeId = userType.TenantTypeId;
                    }

                    if (legacy.TenantTypeId != userType.TenantTypeId)
                    {
                        db.TenantTypes.Remove(legacy);
                    }
                }
            }
        }

        await db.SaveChangesAsync();

        var adminTenantType = await db.TenantTypes.FirstOrDefaultAsync(t => t.Code.ToUpper() == "ADMIN");
        if (adminTenantType is null)
        {
            throw new InvalidOperationException("ADMIN tenant type was not created.");
        }

        var normalizedPrimaryAdminEmail = AdminEmails[0].ToLowerInvariant();
        var primaryTenant = await db.Tenants.FirstOrDefaultAsync(t =>
            t.Email.ToLower() == normalizedPrimaryAdminEmail);
        if (primaryTenant is null)
        {
            primaryTenant = new Tenant
            {
                TenantTypeId = adminTenantType.TenantTypeId,
                TenantGuid = Guid.NewGuid(),
                Organization = "PristaTech",
                ContactName = "Prista Tech Admin",
                Email = normalizedPrimaryAdminEmail,
                CountryId = 1,
                Dbserver = "localhost",
                Dbname = "ECOM",
                Dbusername = "sa",
                Dbpassword = PasswordSecurity.Hash("change-me"),
                IsActive = true,
                Name = "PristaTech",
                Slug = "pristatech",
                CreatedAtUtc = DateTime.UtcNow
            };
            db.Tenants.Add(primaryTenant);
            await db.SaveChangesAsync();
        }
        else if (primaryTenant.TenantTypeId != adminTenantType.TenantTypeId)
        {
            primaryTenant.TenantTypeId = adminTenantType.TenantTypeId;
        }

        for (var index = 0; index < AdminEmails.Length; index++)
        {
            var email = AdminEmails[index];
            var adminUser = await db.TenantUsers.FirstOrDefaultAsync(u => u.TenantId == primaryTenant.TenantId && u.UserName == email);
            var displayName = index switch
            {
                0 => "Prista Admin",
                1 => "Prista Admin Two",
                _ => "Prista Admin Three"
            };
            var lastName = index switch
            {
                0 => "Admin",
                1 => "Admin Two",
                _ => "Admin Three"
            };

            if (adminUser is null)
            {
                db.TenantUsers.Add(new TenantUser
                {
                    TenantId = primaryTenant.TenantId,
                    FirstName = "Prista",
                    LastName = lastName,
                    DisplayName = displayName,
                    UserName = email,
                    AlternateEmailId = null,
                    Password = PasswordSecurity.Hash(AdminPassword),
                    IsAdmin = true,
                    IsActive = true,
                    IsEmailVerified = true,
                    CreatedOn = DateTime.UtcNow
                });
            }
            else
            {
                adminUser.IsAdmin = true;
                adminUser.IsActive = true;
                adminUser.IsEmailVerified = true;
                adminUser.AlternateEmailId = null;
                adminUser.Password = PasswordSecurity.Hash(AdminPassword);
            }
        }

        await db.SaveChangesAsync();
    }

    public static async Task SeedProductsAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var vibrationWhat = "A compact long-range wireless sensor designed to monitor vibration and temperature for predictive maintenance in industrial environments.";
        var vibrationKey = "3-axis MEMS vibration sensing with FFT, temperature range -40C to 85C, wireless range up to 2 miles with AES encryption, cloud-ready for AWS/Azure/Google IoT/Losant.";
        var vibrationWhere = "Machine health monitoring for motors, pumps, compressors, conveyors, and robots; predictive maintenance to cut downtime; remote access via AWS, Azure, or MQTT.";

        var soilMoistureWhat = "Wireless SDI transmitter for soil moisture, temperature and EC that works with SDI-12 probes and long-range DigiMesh.";
        var soilMoistureKey = "Supports SDI-12 probes, 2 mile wireless DigiMesh, external or battery power, 128-bit AES, easy cloud/MQTT integration.";
        var soilMoistureWhere = "Smart irrigation, precision agriculture, greenhouse automation, and environmental monitoring.";

        var predictiveWhat = "Wireless vibration and temperature sensor for predictive maintenance with long-range LoRa connectivity.";
        var predictiveKey = "Vibration acceleration up to 16g, 0-8000 Hz, temperature -40C to 125C, 2+ mile LoRa link, real-time or scheduled transmission.";
        var predictiveWhere = "Motors, compressors, pumps, HVAC, turbines and generators across manufacturing and energy.";

        var soilSensorWhat = "Wireless sensor for real-time soil moisture, temperature and EC with multi-year battery life.";
        var soilSensorKey = "Capacitance moisture 0-100%, temperature -40C to 85C, EC up to 10,000 uS/cm, 2 mile LoRa, IP65 enclosure.";
        var soilSensorWhere = "Precision agriculture, greenhouses, golf courses, environmental monitoring, research.";

        var envWhat = "Multi-parameter wireless sensor for temperature, humidity, pressure and air quality.";
        var envKey = "Measures temp/humidity/pressure and PM/VOC, 2+ mile LoRa, industrial IP65 build, cloud ready.";
        var envWhere = "Smart buildings, industrial facilities, agriculture climate tracking, remote weather nodes.";

        var wifiTempWhat = "WiFi-enabled temperature and humidity sensor that publishes directly to MQTT/cloud.";
        var wifiTempKey = "High accuracy temp/humidity, direct WiFi MQTT, USB or battery power, configurable interval.";
        var wifiTempWhere = "Homes, industrial spaces, greenhouses, cold chain, data centers.";

        var airQualityWhat = "Wireless CO2, temperature, humidity and particulate matter sensor for industrial air quality.";
        var airQualityKey = "CO2 0-5000 ppm, PM1/PM2.5/PM10, temp/humidity, 2+ mile LoRa, 3+ year battery, IP65.";
        var airQualityWhere = "Factories, warehouses, smart buildings, greenhouses, urban/remote air monitoring.";

        var phOrpWhat = "Long-range wireless sensor that measures pH, ORP and temperature in liquids.";
        var phOrpKey = "pH 0-14, ORP -1000 to +1000 mV, temp -40C to 85C, 2+ mile LoRa, IP65 enclosure.";
        var phOrpWhere = "Water treatment, process industry, environmental monitoring, aquaculture, irrigation water quality.";

        var phTempWhat = "Wireless pH and temperature sensor for liquid monitoring with rugged design.";
        var phTempKey = "pH 0-14, temp -40C to 85C, 2+ mile LoRa, IP65 waterproof, 3+ year replaceable battery.";
        var phTempWhere = "Water treatment, industrial processes, agriculture irrigation, aquaculture, environmental studies.";

        var prices = new decimal[] { 650m, 800m, 950m, 1100m, 1250m, 1400m, 1550m, 1700m, 1850m, 2000m, 2150m, 2300m, 2400m, 2500m, 1600m };

        var categoryIds = new[] { 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15 };
        var products = new[]
        {
            new Product { Title = "Smart Wireless Vibration Temperature Sensor (RS485/BLE/WiFi)", Whatisit = vibrationWhat, KeyFeatures = vibrationKey, Whereisused = vibrationWhere, ProductCategoryId = categoryIds[0], SensorTypes = new[] { "Temperature", "Vibration" }, InterfaceTypes = new[] { "RS485", "Bluetooth", "WiFi" }, IsUpcoming = false, IsActive = true, IsApp = false, ShowUserReviews = false, ShowUserReviewForm = false },
            new Product { Title = "Smart Wireless Vibration Temperature Sensor (LoRa/BLE/WiFi)", Whatisit = vibrationWhat, KeyFeatures = vibrationKey, Whereisused = vibrationWhere, ProductCategoryId = categoryIds[1], SensorTypes = new[] { "Temperature", "Vibration" }, InterfaceTypes = new[] { "LoRa", "Bluetooth", "WiFi" }, IsUpcoming = false, IsActive = true, IsApp = false, ShowUserReviews = false, ShowUserReviewForm = false },
            new Product { Title = "Smart Wireless Vibration Temperature Sensor (Cellular/BLE/WiFi) v1", Whatisit = vibrationWhat, KeyFeatures = vibrationKey, Whereisused = vibrationWhere, ProductCategoryId = categoryIds[2], SensorTypes = new[] { "Temperature", "Vibration" }, InterfaceTypes = new[] { "Cellular IoT (GSM)", "Bluetooth", "WiFi" }, IsUpcoming = false, IsActive = true, IsApp = false, ShowUserReviews = false, ShowUserReviewForm = false },
            new Product { Title = "Smart Wireless Vibration Temperature Sensor (Cellular/BLE/WiFi) v2", Whatisit = vibrationWhat, KeyFeatures = vibrationKey, Whereisused = vibrationWhere, ProductCategoryId = categoryIds[3], SensorTypes = new[] { "Temperature", "Vibration" }, InterfaceTypes = new[] { "Cellular IoT (GSM)", "Bluetooth", "WiFi" }, IsUpcoming = false, IsActive = true, IsApp = false, ShowUserReviews = false, ShowUserReviewForm = false },
            new Product { Title = "Smart Wireless Vibration Temperature Sensor (Cellular/BLE/WiFi) v3", Whatisit = vibrationWhat, KeyFeatures = vibrationKey, Whereisused = vibrationWhere, ProductCategoryId = categoryIds[4], SensorTypes = new[] { "Temperature", "Vibration" }, InterfaceTypes = new[] { "Cellular IoT (GSM)", "Bluetooth", "WiFi" }, IsUpcoming = false, IsActive = true, IsApp = false, ShowUserReviews = false, ShowUserReviewForm = false },
            new Product { Title = "Wireless IoT SDI Soil Moisture Temperature EC Transmitter", Whatisit = soilMoistureWhat, KeyFeatures = soilMoistureKey, Whereisused = soilMoistureWhere, ProductCategoryId = categoryIds[5], SensorTypes = new[] { "Temperature", "Soil Moisture", "Electrical Conductivity" }, InterfaceTypes = new[] { "LoRa", "Bluetooth", "WiFi" }, IsUpcoming = false, IsActive = true, IsApp = false, ShowUserReviews = false, ShowUserReviewForm = false },
            new Product { Title = "Industrial IoT Wireless Predictive Maintenance Sensor V3", Whatisit = predictiveWhat, KeyFeatures = predictiveKey, Whereisused = predictiveWhere, ProductCategoryId = categoryIds[6], SensorTypes = new[] { "Vibration", "Temperature" }, InterfaceTypes = new[] { "LoRa" }, IsUpcoming = false, IsActive = true, IsApp = false, ShowUserReviews = false, ShowUserReviewForm = false },
            new Product { Title = "Industrial IoT Wireless Vibration Temperature Sensor V3", Whatisit = predictiveWhat, KeyFeatures = predictiveKey, Whereisused = predictiveWhere, ProductCategoryId = categoryIds[7], SensorTypes = new[] { "Vibration", "Temperature" }, InterfaceTypes = new[] { "LoRa" }, IsUpcoming = false, IsActive = true, IsApp = false, ShowUserReviews = false, ShowUserReviewForm = false },
            new Product { Title = "Wireless IoT Soil Moisture Temperature EC Sensor", Whatisit = soilSensorWhat, KeyFeatures = soilSensorKey, Whereisused = soilSensorWhere, ProductCategoryId = categoryIds[8], SensorTypes = new[] { "Soil Moisture", "Temperature", "Electrical Conductivity" }, InterfaceTypes = new[] { "LoRa" }, IsUpcoming = false, IsActive = true, IsApp = false, ShowUserReviews = false, ShowUserReviewForm = false },
            new Product { Title = "Industrial IoT Long Range Wireless Environmental Sensor", Whatisit = envWhat, KeyFeatures = envKey, Whereisused = envWhere, ProductCategoryId = categoryIds[9], SensorTypes = new[] { "Temperature", "Humidity", "Pressure", "Air Quality" }, InterfaceTypes = new[] { "LoRa" }, IsUpcoming = false, IsActive = true, IsApp = false, ShowUserReviews = false, ShowUserReviewForm = false },
            new Product { Title = "Direct to Cloud WiFi Temperature Humidity Sensor for MQTT", Whatisit = wifiTempWhat, KeyFeatures = wifiTempKey, Whereisused = wifiTempWhere, ProductCategoryId = categoryIds[10], SensorTypes = new[] { "Temperature", "Humidity" }, InterfaceTypes = new[] { "WiFi", "MQTT" }, IsUpcoming = false, IsActive = true, IsApp = false, ShowUserReviews = false, ShowUserReviewForm = false },
            new Product { Title = "Industrial IoT Wireless Air Quality CO2 Temperature Humidity PM Sensor", Whatisit = airQualityWhat, KeyFeatures = airQualityKey, Whereisused = airQualityWhere, ProductCategoryId = categoryIds[11], SensorTypes = new[] { "CO2", "Temperature", "Humidity", "Particulate Matter" }, InterfaceTypes = new[] { "LoRa" }, IsUpcoming = false, IsActive = true, IsApp = false, ShowUserReviews = false, ShowUserReviewForm = false },
            new Product { Title = "Industrial IoT Long Range Wireless pH ORP Temperature Sensor", Whatisit = phOrpWhat, KeyFeatures = phOrpKey, Whereisused = phOrpWhere, ProductCategoryId = categoryIds[12], SensorTypes = new[] { "pH", "ORP", "Temperature" }, InterfaceTypes = new[] { "LoRa" }, IsUpcoming = false, IsActive = true, IsApp = false, ShowUserReviews = false, ShowUserReviewForm = false },
            new Product { Title = "Industrial IoT Long Range Wireless pH and Temperature Sensor", Whatisit = phTempWhat, KeyFeatures = phTempKey, Whereisused = phTempWhere, ProductCategoryId = categoryIds[13], SensorTypes = new[] { "pH", "Temperature" }, InterfaceTypes = new[] { "LoRa" }, IsUpcoming = false, IsActive = true, IsApp = false, ShowUserReviews = false, ShowUserReviewForm = false },
            new Product { Title = "Industrial IoT Long Range Wireless pH and Temperature Sensor v2", Whatisit = phTempWhat, KeyFeatures = phTempKey, Whereisused = phTempWhere, ProductCategoryId = categoryIds[14], SensorTypes = new[] { "pH", "Temperature" }, InterfaceTypes = new[] { "LoRa" }, IsUpcoming = false, IsActive = true, IsApp = false, ShowUserReviews = false, ShowUserReviewForm = false }
        };

        // Match by title so --seed is safe to run repeatedly and also refreshes an
        // existing database with changes to the bundled hardware catalog.
        var existingProducts = await dbContext.Products
            .Where(product => product.IsApp != true)
            .ToListAsync();
        var seededProducts = new List<Product>(products.Length);

        foreach (var product in products)
        {
            var existing = existingProducts.FirstOrDefault(candidate =>
                string.Equals(candidate.Title.Trim(), product.Title.Trim(), StringComparison.OrdinalIgnoreCase));
            if (existing is null)
            {
                dbContext.Products.Add(product);
                seededProducts.Add(product);
                continue;
            }

            existing.ProductCategoryId = product.ProductCategoryId;
            existing.Whatisit = product.Whatisit;
            existing.KeyFeatures = product.KeyFeatures;
            existing.Whereisused = product.Whereisused;
            existing.SensorTypes = product.SensorTypes;
            existing.InterfaceTypes = product.InterfaceTypes;
            existing.IsUpcoming = product.IsUpcoming;
            existing.IsActive = true;
            existing.IsApp = false;
            existing.ShowUserReviews = product.ShowUserReviews;
            existing.ShowUserReviewForm = product.ShowUserReviewForm;
            seededProducts.Add(existing);
        }

        // Pricing now lives in ProductIndividualPlans (duration=0 for products).
        for (var i = 0; i < seededProducts.Count; i++)
        {
            if (seededProducts[i].ProductId != 0) continue;
            dbContext.ProductIndividualPlans.Add(new ProductIndividualPlan
            {
                Product = seededProducts[i],
                DurationInMonths = 0,
                Price = prices[i],
                Discount = 0,
                IsActive = true
            });
        }
        await dbContext.SaveChangesAsync();
    }

    public static async Task SeedSoftwareProductCategoriesAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var categories = await db.ProductCategories.ToListAsync();
        foreach (var category in categories)
        {
            if (string.Equals(category.Title?.Trim(), "Manufacture", StringComparison.OrdinalIgnoreCase))
            {
                category.Title = "Manufacturing";
            }
            if (string.Equals(category.Title?.Trim(), "HealthCare", StringComparison.OrdinalIgnoreCase) || string.Equals(category.Title?.Trim(), "Health Care", StringComparison.OrdinalIgnoreCase))
            {
                category.Title = "Healthcare";
            }
            if (string.Equals(category.Title?.Trim(), "Healthcare", StringComparison.OrdinalIgnoreCase) || string.Equals(category.Title?.Trim(), "Manufacturing", StringComparison.OrdinalIgnoreCase))
            {
                category.Type = "Software";
            }
            else
            {
                category.Type = "Product";
            }
        }

        foreach (var requiredTitle in SoftwareProductCategoryTitles)
        {
            var exists = categories.Any(c => string.Equals(c.Title?.Trim(), requiredTitle, StringComparison.OrdinalIgnoreCase));
            if (exists) continue;

            db.ProductCategories.Add(new ProductCategory
            {
                Title = requiredTitle,
                Type = "Software",
                IsActive = true
            });
        }

        await db.SaveChangesAsync();
    }

    public static async Task SeedSoftwareAppsAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var categoryIds = await db.ProductCategories
            .Where(c => c.Title == "Manufacturing" || c.Title == "Networking")
            .ToDictionaryAsync(c => c.Title, c => c.ProductCategoryId);
        var manufacturingCategoryId = categoryIds.GetValueOrDefault("Manufacturing");
        var networkingCategoryId = categoryIds.GetValueOrDefault("Networking");
        if (manufacturingCategoryId <= 0 || networkingCategoryId <= 0)
        {
            return;
        }

        var apps = new List<Product>
        {
            new()
            {
                Title = "SPC",
                ProductCategoryId = manufacturingCategoryId,
                SiteUrl = "https://spc.com",
                ShortDescription = "Welcome to the World of Statistical Process Control.",
                ProductDescription = "Track, analyze, and improve quality with real-time control charts and alerts.",
                Whatisit = "Statistical Process Control software to monitor quality and reduce variation.",
                KeyFeatures = "Control charts, rule-based alerts, trend detection, reports, role-based access.",
                Whereisused = "Manufacturing quality control, process monitoring, and compliance reporting.",
                ShippingPrice = 0,
                GstTax = 0,
                SensorTypes = Array.Empty<string>(),
                InterfaceTypes = Array.Empty<string>(),
                IsHomeBanner = false,
                IsSmallBanner = false,
                IsUpcoming = true,
                IsActive = true,
                IsApp = true,
                ShowUserReviews = false,
                ShowUserReviewForm = false
            },
            new()
            {
                Title = "Iot Nexus",
                ProductCategoryId = networkingCategoryId,
                SiteUrl = "https://iotnexus.com",
                ShortDescription = "Convert your everyday products into smart connected assets.",
                ProductDescription = "Device onboarding, telemetry pipelines, and dashboards for connected products.",
                Whatisit = "IoT platform software for device connectivity and dashboards.",
                KeyFeatures = "Device provisioning, MQTT ingestion, rules engine, dashboards, API access.",
                Whereisused = "Connected products, industrial telemetry, and operations monitoring.",
                ShippingPrice = 0,
                GstTax = 0,
                SensorTypes = Array.Empty<string>(),
                InterfaceTypes = Array.Empty<string>(),
                IsHomeBanner = false,
                IsSmallBanner = false,
                IsUpcoming = true,
                IsActive = true,
                IsApp = true,
                ShowUserReviews = false,
                ShowUserReviewForm = false
            },
            new()
            {
                Title = "Edge Manager",
                ProductCategoryId = manufacturingCategoryId,
                SiteUrl = "https://iotnexus.com",
                ShortDescription = "Manage edge devices from anywhere.",
                ProductDescription = "Remote updates, configuration templates, and device health scoring.",
                Whatisit = "Edge management software for fleets and gateways.",
                KeyFeatures = "OTA updates, templates, remote config, fleet health, audit logs.",
                Whereisused = "Factories, warehouses, utilities, and distributed IoT deployments.",
                ShippingPrice = 0,
                GstTax = 0,
                SensorTypes = Array.Empty<string>(),
                InterfaceTypes = Array.Empty<string>(),
                IsHomeBanner = false,
                IsSmallBanner = false,
                IsUpcoming = false,
                IsActive = true,
                IsApp = true,
                ShowUserReviews = false,
                ShowUserReviewForm = false
            }
        };

        var existingApps = await db.Products
            .Where(p => p.IsApp == true)
            .ToListAsync();

        foreach (var app in apps)
        {
            var existing = existingApps.FirstOrDefault(p =>
                string.Equals(p.Title?.Trim(), app.Title?.Trim(), StringComparison.OrdinalIgnoreCase));

            if (existing is null)
            {
                db.Products.Add(app);
                continue;
            }

            existing.Title = app.Title;
            existing.ProductCategoryId = app.ProductCategoryId;
            existing.SiteUrl = app.SiteUrl;
            existing.ShortDescription = app.ShortDescription;
            existing.ProductDescription = app.ProductDescription;
            existing.Whatisit = app.Whatisit;
            existing.KeyFeatures = app.KeyFeatures;
            existing.Whereisused = app.Whereisused;
            existing.ShippingPrice = app.ShippingPrice;
            existing.GstTax = app.GstTax;
            existing.SensorTypes = app.SensorTypes;
            existing.InterfaceTypes = app.InterfaceTypes;
            existing.IsApp = true;
            existing.IsActive = true;
            existing.ShowUserReviews = app.ShowUserReviews;
            existing.ShowUserReviewForm = app.ShowUserReviewForm;
        }

        await db.SaveChangesAsync();
    }

    public static async Task SeedCatalogMediaAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var environment = scope.ServiceProvider.GetRequiredService<IHostEnvironment>();
        // Do not materialize every catalog image at startup. Preview images are
        // large blobs and the detail endpoint must remain available immediately.
        var products = await db.Products
            .Where(product =>
                product.LogoFileName == null || product.LogoFileName.Length == 0 ||
                !product.ProductImages.Any(image => image.IsActive != false && image.ImageData.Length > 0))
            .Include(product => product.ProductImages)
            .ToListAsync();

        if (products.Count == 0)
        {
            return;
        }

        var defaultMedia = await db.CatalogDefaultMedia.AsNoTracking()
            .ToDictionaryAsync(media => media.MediaKey, media => media.ImageData);
        var catalogDirectory = Path.Combine(environment.ContentRootPath, "SeedData", "catalog");
        var sensorPreview = ResolveSeedMedia(defaultMedia, catalogDirectory, "hardware-preview", "industrial-iot-sensor-preview.png");
        var softwarePreview = ResolveSeedMedia(defaultMedia, catalogDirectory, "software-preview", "prista-nexus-dashboard-preview.png");
        var appLogo = ResolveSeedMedia(defaultMedia, catalogDirectory, "catalog-logo", "prista-nexus-logo.png");

        if (sensorPreview.Length == 0 || softwarePreview.Length == 0 || appLogo.Length == 0)
        {
            return;
        }

        // PostgreSQL databases are created from the current model rather than the
        // SQL Server migration that originally inserted these defaults. Persist the
        // fallback files as well, so every provider keeps the reusable media in DB.
        AddDefaultMediaIfMissing(db, defaultMedia, "hardware-preview", sensorPreview);
        AddDefaultMediaIfMissing(db, defaultMedia, "software-preview", softwarePreview);
        AddDefaultMediaIfMissing(db, defaultMedia, "catalog-logo", appLogo);

        foreach (var product in products)
        {
            // Every seeded catalog record has a card logo and a preview image. The
            // images live in the database so API responses remain self-contained.
            if (product.LogoFileName is not { Length: > 0 })
            {
                product.LogoFileName = appLogo;
            }

            if (!product.ProductImages.Any(image => image.IsActive != false && image.ImageData.Length > 0))
            {
                product.ProductImages.Add(new ProductImage
                {
                    ImageData = product.IsApp == true ? softwarePreview : sensorPreview,
                    SortOrder = 0,
                    IsActive = true
                });
            }
        }

        await db.SaveChangesAsync();
    }

    private static byte[] ResolveSeedMedia(
        IReadOnlyDictionary<string, byte[]> storedMedia,
        string directory,
        string mediaKey,
        string fileName) =>
        storedMedia.TryGetValue(mediaKey, out var data) && data.Length > 0
            ? data
            : ReadSeedAsset(directory, fileName);

    private static void AddDefaultMediaIfMissing(
        AppDbContext db,
        IReadOnlyDictionary<string, byte[]> storedMedia,
        string mediaKey,
        byte[] imageData)
    {
        if (!storedMedia.ContainsKey(mediaKey))
        {
            db.CatalogDefaultMedia.Add(new CatalogDefaultMedia
            {
                MediaKey = mediaKey,
                ImageData = imageData
            });
        }
    }

    private static byte[] ReadSeedAsset(string directory, string fileName)
    {
        var filePath = Path.Combine(directory, fileName);
        return File.Exists(filePath) ? File.ReadAllBytes(filePath) : [];
    }

    public static async Task SeedProductPlansAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        // Seed plans idempotently per product/duration for BOTH products and software/apps.
        var existing = await db.ProductIndividualPlans
            .AsNoTracking()
            .Select(p => new { p.ProductId, PlanType = "Individual", p.DurationInMonths })
            .ToListAsync();
        existing.AddRange((await db.ProductGroupPlans.AsNoTracking().Select(p => new { p.ProductId, PlanType = "Group", p.DurationInMonths }).ToListAsync()));

        var existingSet = existing
            .Select(x => (x.ProductId, x.PlanType, x.DurationInMonths))
            .ToHashSet();

        // 1) Products (hardware): duration=0 plan is the selling price.
        var productIds = await db.Products
            .AsNoTracking()
            .Where(p => p.IsApp != true && p.IsActive != false)
            .Select(p => p.ProductId)
            .ToListAsync();

        var productDurationZeroPlans = await db.ProductIndividualPlans
            .Where(p => productIds.Contains(p.ProductId) && p.DurationInMonths == 0)
            .ToListAsync();

        var productPlanByProductId = productDurationZeroPlans
            .GroupBy(p => p.ProductId)
            .ToDictionary(g => g.Key, g => g.OrderBy(x => x.ProductIndividualPlanId).First());

        foreach (var productId in productIds)
        {
            // Demo pricing for products. Example:
            // Product A -> Price=1500, Duration=0, Discount=25%
            var price = productId % 2 == 0 ? 1500m : 800m;
            var discount = productId % 3 == 0 ? 25m : 0m;

            if (productPlanByProductId.TryGetValue(productId, out var existingPlan))
            {
                // Only auto-fill if it's still default/blank-ish. Avoid overwriting admin-entered values.
                if (existingPlan.Price == 0 && (existingPlan.Discount ?? 0) == 0)
                {
                    existingPlan.Price = price;
                    existingPlan.Discount = discount;
                    existingPlan.IsActive = true;
                }

                continue;
            }

            var key = (ProductId: productId, PlanType: "Individual", DurationInMonths: 0);
            if (!existingSet.Contains(key))
            {
                db.ProductIndividualPlans.Add(new ProductIndividualPlan
                {
                    ProductId = productId,
                    DurationInMonths = 0,
                    Price = price,
                    Discount = discount,
                    IsActive = true
                });
            }
        }

        // 2) Software/apps: seed multiple duration>0 plans.
        // Example:
        // Plan1: 1200 / 3 months / 0%
        // Plan2: 2400 / 6 months / 0%
        // Plan3: 3600 / 9 months / 25%
        var appIds = await db.Products
            .AsNoTracking()
            .Where(p => p.IsApp == true && p.IsActive != false)
            .Select(p => p.ProductId)
            .ToListAsync();

        var requiredGroupPlanAppIds = await db.Products
            .AsNoTracking()
            .Where(p => p.IsApp == true && p.IsActive != false &&
                (p.Title == "SPC" || p.Title == "Edge Manager" || p.Title == "Iot Nexus" || p.Title == "IoT Nexus"))
            .Select(p => p.ProductId)
            .ToListAsync();

        foreach (var appId in appIds)
        {
            await UpsertSoftwarePlanAsync(db, appId, "Individual", 3, 1200m, 0m, 1);
            await UpsertSoftwarePlanAsync(db, appId, "Individual", 6, 2400m, 0m, 1);
            await UpsertSoftwarePlanAsync(db, appId, "Individual", 9, 3600m, 25m, 1);
            if (requiredGroupPlanAppIds.Contains(appId))
            {
                await UpsertSoftwarePlanAsync(db, appId, "Group", 3, 3000m, 0m, 10);
                await UpsertSoftwarePlanAsync(db, appId, "Group", 6, 6000m, 0m, 20);
                await UpsertSoftwarePlanAsync(db, appId, "Group", 9, 9000m, 0m, 30);
            }
        }

        await db.SaveChangesAsync();
    }

    private static async Task UpsertSoftwarePlanAsync(
        AppDbContext db,
        int productId,
        string planType,
        int durationInMonths,
        decimal price,
        decimal discount,
        int licenses)
    {
        if (planType == "Group")
        {
            var group = await db.ProductGroupPlans.FirstOrDefaultAsync(p => p.ProductId == productId && p.DurationInMonths == durationInMonths);
            if (group is null)
            {
                db.ProductGroupPlans.Add(new ProductGroupPlan { ProductId = productId, DurationInMonths = durationInMonths, NoOfLicenses = licenses, Price = price, Discount = discount, IsActive = true });
                return;
            }
            if (group.Price == 0) { group.NoOfLicenses = licenses; group.Price = price; group.Discount = discount; }
            group.IsActive = true;
            return;
        }

        var plan = await db.ProductIndividualPlans
            .FirstOrDefaultAsync(p => p.ProductId == productId && p.DurationInMonths == durationInMonths);

        if (plan is null)
        {
            db.ProductIndividualPlans.Add(new ProductIndividualPlan
            {
                ProductId = productId,
                DurationInMonths = durationInMonths,
                NoOfLicensesAssigned = 1,
                Price = price,
                Discount = discount,
                IsActive = true
            });
            return;
        }

        if (plan.Price == 0)
        {
            plan.NoOfLicensesAssigned = licenses;
            plan.Price = price;
            plan.Discount = discount;
        }
        plan.IsActive = true;
    }

    public static async Task SeedAddressCountriesAndStatesAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var hostEnv = scope.ServiceProvider.GetRequiredService<IHostEnvironment>();

        var seedFilePath = Path.Combine(hostEnv.ContentRootPath, "SeedData", "countries+states.json");
        if (!File.Exists(seedFilePath))
        {
            return;
        }

        var json = await File.ReadAllTextAsync(seedFilePath);
        var payload = JsonSerializer.Deserialize<List<CountryStateSeed>>(
            json,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true }) ?? [];
        if (payload.Count == 0)
        {
            return;
        }

        var countries = await db.AddressCountries.ToListAsync();
        var countryMap = countries
            .Where(c => !string.IsNullOrWhiteSpace(c.Name))
            .ToDictionary(c => c.Name.Trim(), c => c, StringComparer.OrdinalIgnoreCase);
        var changes = false;

        foreach (var countrySeed in payload)
        {
            if (string.IsNullOrWhiteSpace(countrySeed.Name))
            {
                continue;
            }

            var countryName = countrySeed.Name.Trim();
            if (!countryMap.TryGetValue(countryName, out var country))
            {
                country = new AddressCountry
                {
                    Name = countryName,
                    IsActive = true
                };
                db.AddressCountries.Add(country);
                countryMap[countryName] = country;
                changes = true;
            }
            else if (!country.IsActive || !string.Equals(country.Name, countryName, StringComparison.Ordinal))
            {
                country.Name = countryName;
                country.IsActive = true;
                changes = true;
            }
        }

        if (changes)
        {
            await db.SaveChangesAsync();
        }

        var states = await db.AddressStates.ToListAsync();
        var stateMap = states.ToDictionary(
            s => (s.CountryId, Name: s.Name.Trim()),
            s => s,
            new CountryStateKeyComparer());

        foreach (var countrySeed in payload)
        {
            if (string.IsNullOrWhiteSpace(countrySeed.Name))
            {
                continue;
            }

            if (!countryMap.TryGetValue(countrySeed.Name.Trim(), out var country))
            {
                continue;
            }

            foreach (var rawStateName in countrySeed.States ?? [])
            {
                if (string.IsNullOrWhiteSpace(rawStateName))
                {
                    continue;
                }

                var stateName = rawStateName.Trim();
                var key = (country.Id, stateName);
                if (!stateMap.TryGetValue(key, out var state))
                {
                    state = new AddressState
                    {
                        CountryId = country.Id,
                        Name = stateName,
                        IsActive = true
                    };
                    db.AddressStates.Add(state);
                    stateMap[key] = state;
                    changes = true;
                }
                else if (!state.IsActive || !string.Equals(state.Name, stateName, StringComparison.Ordinal))
                {
                    state.Name = stateName;
                    state.IsActive = true;
                    changes = true;
                }
            }
        }

        if (changes)
        {
            await db.SaveChangesAsync();
        }

        var userAddresses = await db.UserAddresses
            .Include(address => address.Country)
            .Include(address => address.State)
            .ToListAsync();
        var addressNamesChanged = false;
        foreach (var address in userAddresses)
        {
            var countryName = address.Country?.Name ?? string.Empty;
            var stateName = address.State?.Name ?? string.Empty;
            if (!string.Equals(address.CountryName, countryName, StringComparison.Ordinal) ||
                !string.Equals(address.StateName, stateName, StringComparison.Ordinal))
            {
                address.CountryName = countryName;
                address.StateName = stateName;
                addressNamesChanged = true;
            }
        }

        if (addressNamesChanged)
        {
            await db.SaveChangesAsync();
        }
    }

    public static async Task SeedCommerceVariantsAsync(IServiceProvider services)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var products = await db.Products.Include(x => x.Variants).Include(x => x.ProductIndividualPlans).ToListAsync();
        foreach (var product in products.Where(x => x.Variants.Count == 0))
        {
            var isSoftware = product.IsApp == true;
            var variant = new ProductVariant
            {
                ProductId = product.ProductId,
                Sku = $"PRISTA-{product.ProductId}",
                Slug = $"{Slug(product.Title)}-{product.ProductId}",
                Kind = isSoftware ? ProductKind.Software : ProductKind.Physical,
                Price = isSoftware ? 0 : product.ProductIndividualPlans.Where(x => x.IsActive != false)
                    .OrderBy(x => x.DurationInMonths == 0 ? 0 : 1).ThenBy(x => x.DurationInMonths).Select(x => x.Price).FirstOrDefault(),
                GstRate = product.GstTax,
                TrackInventory = !isSoftware,
                IsActive = product.IsActive == true
            };
            db.ProductVariants.Add(variant);
            if (!isSoftware) db.InventoryItems.Add(new InventoryItem { ProductVariant = variant, OnHand = 0, ReorderThreshold = 0 });
        }
        await db.SaveChangesAsync();
    }

    public static async Task SeedSiteContentAsync(IServiceProvider services)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var sectionSeeds = new[]
        {
            new { Key = "solutions", Name = "Solutions", Eyebrow = "Featured Solution", Title = "Smart Campus Security", Summary = "Unified monitoring, access control, and alerts for safer learning environments.", Order = 1 },
            new { Key = "support", Name = "Support", Eyebrow = "Support Hub", Title = "How To Video", Summary = "Watch tutorials to master setup, maintenance, and best practices.", Order = 2 },
            new { Key = "technologies", Name = "Technologies", Eyebrow = "Technology Spotlight", Title = "AI at the Edge", Summary = "Faster decisions, lower latency, and smarter devices.", Order = 3 }
        };
        foreach (var seed in sectionSeeds)
        {
            if (!await db.SiteMenuSections.AnyAsync(x => x.SectionKey == seed.Key))
                db.SiteMenuSections.Add(new SiteMenuSection { SectionKey = seed.Key, DisplayName = seed.Name, SpotlightEyebrow = seed.Eyebrow, SpotlightTitle = seed.Title, SpotlightSummary = seed.Summary, SpotlightCtaLabel = "View All", IsActive = true, SortOrder = seed.Order });
        }
        await db.SaveChangesAsync();

        var groups = new (string Section, string Title, bool ShowTitle, int Order, (string Title, string? Summary)[] Topics)[]
        {
            ("solutions", "Solutions by Industry", true, 1, [("Education", null), ("Healthcare", null), ("Retail", null), ("Manufacturing", null)]),
            ("solutions", "Solutions by Scenario", true, 2, [("Campus Safety", null), ("Warehouse Automation", null), ("Smart City", null), ("Traffic Management", null)]),
            ("solutions", "Solutions by Function", true, 3, [("Access Control", null), ("Attendance", null), ("Information Display", null), ("Remote Monitoring", null)]),
            ("support", "Download", true, 1, [("Software", null), ("SDK", null), ("Firmware", null), ("Marketing Materials", null), ("Regional Support", null), ("Add-on Download", null)]),
            ("support", "How To", true, 2, [("How To Video", null), ("How To Guide", null), ("FAQ", null), ("Tips for NVRs & DVRs", null)]),
            ("support", "Cybersecurity", true, 3, [("Security Advisory", null), ("White Paper", null), ("Standards & Certifications", null), ("Best Practices", null), ("Report an Issue", null)]),
            ("support", "Tools", true, 4, [("Product Selectors", null), ("Installation Tools", null), ("Management Software", null), ("Integration SDKs", null)]),
            ("support", "Training", true, 5, [("eLearning", null), ("Certification Query", null)]),
            ("technologies", "Imaging", false, 1, [("See Clearer Technology", "Enhanced imaging for sharper detail in any light."), ("Thermal Imaging", "Unrivaled detection in low-visibility environments.")]),
            ("technologies", "Intelligence and Audio", false, 2, [("See Smarter Technology", "AI-powered analytics for real-time insights."), ("Audio Technology", "Crystal-clear audio capture and playback.")]),
            ("technologies", "Coverage and Sensing", false, 3, [("See Vaster Technology", "Multi-lens coverage for wider perspective."), ("Radar Technology", "Millimeter-wave sensing for precision tracking.")]),
            ("technologies", "Infrastructure", false, 4, [("Storage & Bandwidth", "Optimized storage for continuous recording."), ("Security Inspection", "Advanced screening for safer environments.")])
        };
        foreach (var groupSeed in groups)
        {
            var group = await db.SiteMenuGroups.Include(x => x.Topics).FirstOrDefaultAsync(x => x.SectionKey == groupSeed.Section && x.Title == groupSeed.Title);
            if (group is null)
            {
                group = new SiteMenuGroup { SectionKey = groupSeed.Section, Title = groupSeed.Title, ShowTitle = groupSeed.ShowTitle, IsActive = true, SortOrder = groupSeed.Order };
                db.SiteMenuGroups.Add(group);
                await db.SaveChangesAsync();
            }
            for (var index = 0; index < groupSeed.Topics.Length; index++)
            {
                var topicSeed = groupSeed.Topics[index];
                var slug = Slug(topicSeed.Title);
                if (!await db.SiteMenuTopics.AnyAsync(x => x.Group.SectionKey == groupSeed.Section && x.Slug == slug))
                    db.SiteMenuTopics.Add(new SiteMenuTopic { SiteMenuGroupId = group.SiteMenuGroupId, Slug = slug, Title = topicSeed.Title, MenuSummary = topicSeed.Summary, IsActive = true, SortOrder = index + 1 });
            }
            await db.SaveChangesAsync();
        }

        var sections = await db.SiteMenuSections.ToListAsync();
        var topics = await db.SiteMenuTopics.Include(x => x.Group).ToListAsync();
        foreach (var section in sections.Where(x => sectionSeeds.Any(s => s.Key == x.SectionKey)))
        {
            await EnsureContentEntry(db, section, null, "hardware", section.DisplayName);
            await EnsureContentEntry(db, section, null, "software", section.DisplayName);
            foreach (var topic in topics.Where(x => x.Group.SectionKey == section.SectionKey))
            {
                await EnsureContentEntry(db, section, topic, "hardware", topic.Title);
                await EnsureContentEntry(db, section, topic, "software", topic.Title);
            }
        }
        await db.SaveChangesAsync();
    }

    public static async Task SeedCmsContentAsync(IServiceProvider services)
    {
        // The legacy taxonomy is only initialized when it is absent. Existing
        // installations are never rewritten during normal development startup.
        await using (var checkScope = services.CreateAsyncScope())
        {
            var checkDb = checkScope.ServiceProvider.GetRequiredService<AppDbContext>();
            var cmsInitialized = await checkDb.CmsPages.AnyAsync(x => x.RouteKey.StartsWith("content:"));
            if (!cmsInitialized && (await checkDb.SiteMenuSections.CountAsync() < 3 || await checkDb.SiteMenuTopics.CountAsync() < 41))
                await SeedSiteContentAsync(services);
        }
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var routes = new (string Key, string Path, string Title, string Audience, string Mode)[]
        {
            ("home", "/", "Home", "public", "hybrid"), ("categories", "/categories", "Categories", "public", "hybrid"),
            ("products", "/products", "Products", "public", "hybrid"), ("product-compare", "/products/compare", "Product Compare", "public", "hybrid"),
            ("product-detail", "/products/:id", "Product Details", "public", "hybrid"), ("software", "/software", "Software", "public", "hybrid"),
            ("my-apps", "/my-apps", "My Apps", "authenticated", "hybrid"), ("cart", "/cart", "Cart", "public", "hybrid"),
            ("wishlist", "/wishlist", "Wishlist", "authenticated", "hybrid"), ("checkout", "/checkout", "Checkout", "authenticated", "hybrid"),
            ("shipping-address", "/shipping-address", "Shipping Address", "authenticated", "hybrid"), ("shipping-address-edit", "/shipping-address/:id", "Edit Shipping Address", "authenticated", "hybrid"),
            ("login", "/login", "Login", "public", "hybrid"), ("qr-login", "/qr-login", "QR Login", "public", "hybrid"),
            ("reset-password", "/reset-password", "Reset Password", "public", "hybrid"), ("register", "/register", "Register", "public", "hybrid"),
            ("profile", "/profile", "Profile", "authenticated", "hybrid"), ("notifications", "/notifications", "Notifications", "authenticated", "hybrid"),
            ("chat", "/chat", "Chat", "authenticated", "hybrid"), ("chat-conversation", "/chat/conversation/:groupId", "Chat Conversation", "authenticated", "hybrid"),
            ("chat-settings", "/chat/settings/:section", "Chat Settings", "authenticated", "hybrid"), ("account", "/account", "Account", "authenticated", "hybrid"),
            ("account-security", "/account/security", "Account Security", "authenticated", "hybrid"), ("account-license", "/account/license", "Account Licenses", "authenticated", "hybrid"),
            ("account-location", "/account/location", "Locations", "authenticated", "hybrid"), ("account-location-add", "/account/location/add", "Add Location", "authenticated", "hybrid"),
            ("account-location-edit", "/account/location/:siteId/edit", "Edit Location", "authenticated", "hybrid"), ("account-department", "/account/department", "Departments", "authenticated", "hybrid"),
            ("account-department-add", "/account/department/add", "Add Department", "authenticated", "hybrid"), ("account-department-edit", "/account/department/:departmentId/edit", "Edit Department", "authenticated", "hybrid"),
            ("account-designation", "/account/designation", "Designations", "authenticated", "hybrid"), ("account-designation-add", "/account/designation/add", "Add Designation", "authenticated", "hybrid"),
            ("account-designation-edit", "/account/designation/:designationId/edit", "Edit Designation", "authenticated", "hybrid"), ("account-employee", "/account/employee", "Employees", "authenticated", "hybrid"),
            ("account-employee-add", "/account/employee/add", "Add Employee", "authenticated", "hybrid"), ("account-employee-edit", "/account/employee/:employeeId/edit", "Edit Employee", "authenticated", "hybrid"),
            ("account-groups", "/account/groups", "Groups", "authenticated", "hybrid"), ("account-groups-create", "/account/groups/create", "Create Group", "authenticated", "hybrid"),
            ("account-groups-add-member", "/account/groups/add-member", "Add Group Member", "authenticated", "hybrid"), ("account-groups-assign-license", "/account/groups/assign-license", "Assign Group License", "authenticated", "hybrid"),
            ("account-group-add-member", "/account/groups/:groupId/add-member", "Add Member to Group", "authenticated", "hybrid"), ("account-user", "/account/user", "Assigned Licenses", "authenticated", "hybrid"),
            ("account-user-add", "/account/user/add", "Assign License", "authenticated", "hybrid"), ("account-user-edit", "/account/user/:assignLicenseId/edit", "Edit Assigned License", "authenticated", "hybrid"),
            ("account-address", "/account/address", "Addresses", "authenticated", "hybrid"), ("my-orders", "/my-orders", "My Orders", "authenticated", "hybrid"),
            ("terms", "/terms", "Terms", "public", "hybrid"), ("contact", "/contact", "Contact", "public", "hybrid"),
            ("career", "/career", "Careers", "public", "hybrid"), ("blog", "/blog", "Blog", "public", "hybrid"),
            ("order-details", "/orders/:id", "Order Details", "authenticated", "hybrid"), ("order-success", "/order-success", "Order Success", "authenticated", "hybrid"),
            ("admin", "/admin", "Admin Dashboard", "admin", "hybrid"), ("admin-user-new", "/admin/users/new", "Create User", "admin", "hybrid"), ("admin-user-new-addresses", "/admin/users/new/addresses", "New User Addresses", "admin", "hybrid"),
            ("admin-user-view", "/admin/users/:id/view", "View User", "admin", "hybrid"), ("admin-user-edit", "/admin/users/:id", "Edit User", "admin", "hybrid"),
            ("admin-user-addresses", "/admin/users/:id/addresses", "User Addresses", "admin", "hybrid"), ("admin-user-address-add", "/admin/users/:id/addresses/add", "Add User Address", "admin", "hybrid"),
            ("admin-user-address-edit", "/admin/users/:id/addresses/:addressId/edit", "Edit User Address", "admin", "hybrid"), ("admin-product-new", "/admin/products/new", "Create Product", "admin", "hybrid"),
            ("admin-product-edit", "/admin/products/:id", "Edit Product", "admin", "hybrid"), ("admin-category-new", "/admin/product-categories/new", "Create Product Category", "admin", "hybrid"),
            ("admin-category-edit", "/admin/product-categories/:id", "Edit Product Category", "admin", "hybrid"), ("admin-subcategory-new", "/admin/product-subcategories/new", "Create Product Subcategory", "admin", "hybrid"),
            ("admin-subcategory-edit", "/admin/product-subcategories/:id", "Edit Product Subcategory", "admin", "hybrid"), ("admin-small-banner", "/admin/home-ads/small-banner/:id", "Edit Home Banner", "admin", "hybrid")
        };
        foreach (var route in routes)
        {
            if (!await db.CmsPages.AnyAsync(x => x.RouteKey == route.Key))
            {
                var page = new CmsPage { RouteKey = route.Key, Path = route.Path.ToLowerInvariant(), Title = route.Title, Audience = route.Audience, RenderMode = route.Mode, IsProtected = true, IsPublished = true };
                page.Revisions.Add(new CmsPageRevision { Status = "published", Version = 1, PublishedAtUtc = DateTime.UtcNow });
                page.Revisions.Add(new CmsPageRevision { Status = "draft", Version = 2 });
                db.CmsPages.Add(page);
            }
        }
        await db.SaveChangesAsync();

        var sections = await db.SiteMenuSections.Include(x => x.Groups).ThenInclude(x => x.Topics).OrderBy(x => x.SortOrder).ToListAsync();
        var legacyEntries = await db.SiteContentEntries.AsNoTracking().ToListAsync();
        foreach (var section in sections)
        {
            await EnsureBuilderPage(db, section, null, legacyEntries);
            foreach (var topic in section.Groups.SelectMany(x => x.Topics)) await EnsureBuilderPage(db, section, topic, legacyEntries);
        }
        await db.SaveChangesAsync();
    }

    private static async Task EnsureBuilderPage(AppDbContext db, SiteMenuSection section, SiteMenuTopic? topic, IReadOnlyList<SiteContentEntry> legacyEntries)
    {
        var routeKey = topic is null ? $"content:{section.SectionKey}" : $"content:{section.SectionKey}:{topic.Slug}";
        if (await db.CmsPages.AnyAsync(x => x.RouteKey == routeKey)) return;
        var path = topic is null ? $"/{section.SectionKey}" : $"/{section.SectionKey}/{topic.Slug}";
        var title = topic?.Title ?? section.DisplayName;
        var page = new CmsPage { RouteKey = routeKey, Path = path, Title = title, Slug = topic?.Slug, Audience = "public", RenderMode = "builder", IsProtected = topic is null, IsPublished = true };
        var published = new CmsPageRevision { Status = "published", Version = 1, PublishedAtUtc = DateTime.UtcNow };
        AddStarterBlocks(published, section, topic, legacyEntries.Where(x => x.SectionKey == section.SectionKey && x.SiteMenuTopicId == topic?.SiteMenuTopicId).ToList());
        var draft = new CmsPageRevision { Status = "draft", Version = 2 };
        foreach (var block in published.Blocks) draft.Blocks.Add(new CmsBlock { BlockType = block.BlockType, Region = block.Region, SortOrder = block.SortOrder, ContentJson = block.ContentJson });
        page.Revisions.Add(published); page.Revisions.Add(draft); db.CmsPages.Add(page); await db.SaveChangesAsync();
        if (topic is not null)
        {
            var group = section.Groups.Single(x => x.SiteMenuGroupId == topic.SiteMenuGroupId);
            page.NavigationItems.Add(new CmsNavigationItem { Location = "header", GroupKey = section.SectionKey + "-" + Slug(group.Title), Label = topic.Title, Audience = "public", SortOrder = topic.SortOrder, IsVisible = topic.IsActive });
        }
    }

    private static void AddStarterBlocks(CmsPageRevision revision, SiteMenuSection section, SiteMenuTopic? topic, IReadOnlyList<SiteContentEntry> legacy)
    {
        var subject = topic?.Title ?? section.DisplayName;
        var first = legacy.OrderByDescending(x => x.IsPublished).ThenBy(x => x.Track == "hardware" ? 0 : 1).FirstOrDefault();
        var summary = first?.Summary ?? section.SpotlightSummary;
        AddCmsBlock(revision, "hero", 1, new { eyebrow = first?.Eyebrow ?? section.SpotlightEyebrow, title = first?.HeroTitle ?? section.SpotlightTitle, summary, primaryLabel = first?.CtaLabel ?? "Talk to our team", primaryUrl = first?.CtaUrl ?? "/contact", visualLabel = topic is null ? section.DisplayName : topic.Title });
        if (topic is null)
        {
            AddCmsBlock(revision, "featureCards", 2, new { heading = $"Explore {section.DisplayName}", intro = "Choose a topic to discover practical guidance, capabilities, and outcomes.", cards = section.Groups.Select(x => new { title = x.Title, text = string.Join(" · ", x.Topics.Take(4).Select(t => t.Title)), url = x.Topics.FirstOrDefault() is { } t ? $"/{section.SectionKey}/{t.Slug}" : $"/{section.SectionKey}" }).ToArray() });
            AddCmsBlock(revision, "stats", 3, new { heading = "Built for measurable progress", items = new[] { new { value = $"{section.Groups.SelectMany(x => x.Topics).Count()}", label = "Topics" }, new { value = "24/7", label = "Connected operations" }, new { value = "1", label = "Unified experience" } } });
        }
        else
        {
            AddCmsBlock(revision, "richText", 2, new { heading = $"A practical approach to {subject}", body = $"PristaTech brings devices, software, data, and support together to help teams improve {subject.ToLowerInvariant()} with a secure and scalable foundation." });
            AddCmsBlock(revision, "imageText", 3, new { eyebrow = "Designed around your goals", heading = $"Make {subject.ToLowerInvariant()} simpler to operate", body = "Start with the outcomes that matter now, connect the right technology and workflows, and expand confidently as requirements evolve.", imageUrl = "", imageAlt = $"PristaTech {subject} capability", imagePosition = "left" });
            foreach (var entry in legacy.OrderBy(x => x.Track))
                AddCmsBlock(revision, "featureCards", revision.Blocks.Count + 1, new { heading = entry.Track == "hardware" ? "Connected hardware and IoT" : "Software applications and cloud", intro = entry.Summary, cards = entry.Highlights.Select((x, i) => new { title = x, text = entry.UseCases.ElementAtOrDefault(i) ?? "Designed for dependable everyday operations.", url = "" }).ToArray() });
            if (legacy.Count == 0) AddCmsBlock(revision, "featureCards", 3, new { heading = "What you can achieve", intro = "Start with focused outcomes and scale as your needs grow.", cards = new[] { new { title = "Connect", text = "Bring devices, applications, and teams into one secure experience.", url = "" }, new { title = "Understand", text = "Turn live information into clear, actionable insight.", url = "" }, new { title = "Improve", text = "Automate routine work and continuously improve performance.", url = "" } } });
            AddCmsBlock(revision, "faq", revision.Blocks.Count + 1, new { heading = $"{subject} questions", items = new[] { new { question = "Can this work with our existing systems?", answer = "Yes. The solution can be introduced in phases and integrated with supported devices, applications, and business workflows." }, new { question = "Can we start with a pilot?", answer = "Yes. PristaTech can define a focused pilot with clear success measures before a wider rollout." } } });
            AddCmsBlock(revision, "resources", revision.Blocks.Count + 1, new { heading = "Resources", items = (legacy.SelectMany(x => x.Resources).Distinct().Take(4).DefaultIfEmpty($"{subject} planning guide")).Select(x => new { title = x, description = "Practical guidance from PristaTech.", url = "/contact" }).ToArray() });
        }
        AddCmsBlock(revision, "cta", revision.Blocks.Count + 1, new { title = $"Ready to explore {subject}?", text = "Tell us what you want to achieve and our team will help plan the next step.", primaryLabel = "Contact PristaTech", primaryUrl = "/contact" });
    }

    private static void AddCmsBlock(CmsPageRevision revision, string type, int order, object content) => revision.Blocks.Add(new CmsBlock { BlockType = type, Region = "main", SortOrder = order, ContentJson = JsonSerializer.Serialize(content) });

    private static async Task EnsureContentEntry(AppDbContext db, SiteMenuSection section, SiteMenuTopic? topic, string track, string subject)
    {
        if (await db.SiteContentEntries.AnyAsync(x => x.SectionKey == section.SectionKey && x.SiteMenuTopicId == (topic == null ? null : topic.SiteMenuTopicId) && x.Track == track)) return;
        var hardware = track == "hardware";
        var category = hardware ? "Hardware (IoT)" : "Software App";
        var sectionPurpose = section.SectionKey switch
        {
            "solutions" => hardware ? "connected devices, sensors, gateways, and edge intelligence" : "web, mobile, cloud, automation, and analytics applications",
            "support" => hardware ? "device installation, maintenance, diagnostics, and lifecycle operations" : "application setup, integration, updates, security, and user enablement",
            _ => hardware ? "reliable sensing, edge processing, connectivity, and secure device operations" : "AI-enabled platforms, cloud services, dashboards, and workflow automation"
        };
        db.SiteContentEntries.Add(new SiteContentEntry
        {
            SectionKey = section.SectionKey, SiteMenuTopicId = topic?.SiteMenuTopicId, Track = track,
            Eyebrow = $"{category} · {section.DisplayName}", HeroTitle = $"{subject} for {category}",
            Summary = $"Explore how PristaTech applies {sectionPurpose} to deliver practical, scalable outcomes for {subject.ToLowerInvariant()}.",
            Highlights = hardware
                ? ["Secure device-to-cloud connectivity", "Edge-ready monitoring and control", "Designed for dependable field operation"]
                : ["Responsive web and mobile experiences", "Cloud-connected workflows and analytics", "Secure integration with business systems"],
            UseCases = hardware
                ? [$"Live {subject.ToLowerInvariant()} telemetry", "Automated alerts and local response", "Fleet health and lifecycle visibility"]
                : [$"Digital {subject.ToLowerInvariant()} workflows", "Role-based dashboards and reporting", "Remote collaboration and automation"],
            Resources = hardware ? ["IoT deployment checklist", "Device security guide", "Edge architecture briefing"] : ["Application readiness checklist", "Integration planning guide", "Cloud operations briefing"],
            CtaLabel = "Talk to our team", CtaUrl = "/contact", IsPublished = true
        });
    }

    private static string Slug(string value)
    {
        var chars = value.Trim().ToLowerInvariant().Select(x => char.IsLetterOrDigit(x) ? x : '-').ToArray();
        var slug = string.Join('-', new string(chars).Split('-', StringSplitOptions.RemoveEmptyEntries));
        return slug.Length <= 140 ? slug : slug[..140];
    }

    private sealed class CountryStateSeed
    {
        [JsonPropertyName("name")]
        public string Name { get; set; } = string.Empty;
        [JsonPropertyName("states")]
        public JsonElement StatesRaw { get; set; }

        [JsonIgnore]
        public List<string> States
        {
            get
            {
                if (StatesRaw.ValueKind != JsonValueKind.Array)
                {
                    return [];
                }

                var states = new List<string>();
                foreach (var item in StatesRaw.EnumerateArray())
                {
                    switch (item.ValueKind)
                    {
                        case JsonValueKind.String:
                            states.Add(item.GetString() ?? string.Empty);
                            break;
                        case JsonValueKind.Object:
                            if (item.TryGetProperty("name", out var nameProp) && nameProp.ValueKind == JsonValueKind.String)
                            {
                                states.Add(nameProp.GetString() ?? string.Empty);
                            }
                            break;
                    }
                }

                return states;
            }
        }
    }

    private sealed class CountryStateKeyComparer : IEqualityComparer<(int CountryId, string Name)>
    {
        public bool Equals((int CountryId, string Name) x, (int CountryId, string Name) y) =>
            x.CountryId == y.CountryId && string.Equals(x.Name, y.Name, StringComparison.OrdinalIgnoreCase);

        public int GetHashCode((int CountryId, string Name) obj) =>
            HashCode.Combine(obj.CountryId, obj.Name.ToUpperInvariant());
    }
}
