using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace API.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AddressCountries",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AddressCountries", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "CareerSubmissions",
                columns: table => new
                {
                    CareerSubmissionId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    FullName = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    Email = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Phone = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    Position = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    ExperienceYears = table.Column<decimal>(type: "decimal(6,2)", precision: 6, scale: 2, nullable: false),
                    Message = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    ResumeFileName = table.Column<string>(type: "nvarchar(260)", maxLength: 260, nullable: true),
                    ResumePdf = table.Column<byte[]>(type: "varbinary(max)", nullable: false),
                    IsRead = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    ReadAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CareerSubmissions", x => x.CareerSubmissionId);
                });

            migrationBuilder.CreateTable(
                name: "Departments",
                columns: table => new
                {
                    DepartmentId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Departments", x => x.DepartmentId);
                });

            migrationBuilder.CreateTable(
                name: "Designations",
                columns: table => new
                {
                    DesignationId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Designations", x => x.DesignationId);
                });

            migrationBuilder.CreateTable(
                name: "OrganizationGroupCalls",
                columns: table => new
                {
                    OrganizationGroupCallId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    CallerUserId = table.Column<long>(type: "bigint", nullable: false),
                    ReceiverUserId = table.Column<long>(type: "bigint", nullable: false),
                    CallType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: false),
                    StartedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    AnsweredAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    EndedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DurationSeconds = table.Column<int>(type: "int", nullable: false),
                    EndReason = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrganizationGroupCalls", x => x.OrganizationGroupCallId);
                });

            migrationBuilder.CreateTable(
                name: "ProductCategories",
                columns: table => new
                {
                    ProductCategoryId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Title = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    Type = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false, defaultValue: "Product"),
                    SubcategoryId = table.Column<int>(type: "int", nullable: true),
                    Image = table.Column<byte[]>(type: "varbinary(max)", nullable: true),
                    WhatWeOffer = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: true),
                    WatchVideoLinks = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    DownloadFiles = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    SoftwareFiles = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Tools = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProductCategories", x => x.ProductCategoryId);
                });

            migrationBuilder.CreateTable(
                name: "TenantTypes",
                columns: table => new
                {
                    TenantTypeId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Code = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TenantTypes", x => x.TenantTypeId);
                });

            migrationBuilder.CreateTable(
                name: "TimeZones",
                columns: table => new
                {
                    TimeZoneId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    UtcOffset = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TimeZones", x => x.TimeZoneId);
                });

            migrationBuilder.CreateTable(
                name: "Users",
                columns: table => new
                {
                    UserId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantUserId = table.Column<long>(type: "bigint", nullable: false),
                    FirstName = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    LastName = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    CreatedOn = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Users", x => x.UserId);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatAuditEvents",
                columns: table => new
                {
                    WorkspaceChatAuditEventId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: true),
                    ActorUserId = table.Column<long>(type: "bigint", nullable: false),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: true),
                    Action = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    Details = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatAuditEvents", x => x.WorkspaceChatAuditEventId);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatBlocks",
                columns: table => new
                {
                    WorkspaceChatBlockId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    BlockedUserId = table.Column<long>(type: "bigint", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatBlocks", x => x.WorkspaceChatBlockId);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatCallSessions",
                columns: table => new
                {
                    WorkspaceChatCallSessionId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    HostUserId = table.Column<long>(type: "bigint", nullable: false),
                    CallType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    MeetingMode = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false, defaultValue: "meeting"),
                    Status = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: false),
                    WaitingRoomEnabled = table.Column<bool>(type: "bit", nullable: false),
                    PasswordHash = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    BreakoutRoomsJson = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    DialInPhoneNumber = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: true),
                    DialInAccessCode = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: true),
                    TelephonyConferenceId = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: true),
                    LiveStreamPlatform = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: true),
                    LiveStreamStatus = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: true),
                    LiveStreamPlaybackUrl = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    LiveStreamProviderId = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: true),
                    StartedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    EndedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatCallSessions", x => x.WorkspaceChatCallSessionId);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatReports",
                columns: table => new
                {
                    WorkspaceChatReportId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    ReporterUserId = table.Column<long>(type: "bigint", nullable: false),
                    ReportedUserId = table.Column<long>(type: "bigint", nullable: false),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: true),
                    Reason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatReports", x => x.WorkspaceChatReportId);
                });

            migrationBuilder.CreateTable(
                name: "AddressStates",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CountryId = table.Column<int>(type: "int", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AddressStates", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AddressStates_AddressCountries_CountryId",
                        column: x => x.CountryId,
                        principalTable: "AddressCountries",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ProductSubcategories",
                columns: table => new
                {
                    ProductSubcategoryId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Title = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    ProductCategoryId = table.Column<int>(type: "int", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProductSubcategories", x => x.ProductSubcategoryId);
                    table.ForeignKey(
                        name: "FK_ProductSubcategories_ProductCategories_ProductCategoryId",
                        column: x => x.ProductCategoryId,
                        principalTable: "ProductCategories",
                        principalColumn: "ProductCategoryId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Tenants",
                columns: table => new
                {
                    TenantId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantTypeId = table.Column<int>(type: "int", nullable: false, defaultValue: 1),
                    TenantGuid = table.Column<Guid>(type: "uniqueidentifier", nullable: false, defaultValueSql: "NEWID()"),
                    Organization = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    ContactName = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    Phone = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    Email = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    CountryId = table.Column<int>(type: "int", nullable: false, defaultValue: 1),
                    Dbserver = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false, defaultValue: "localhost"),
                    Dbname = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false, defaultValue: "ECOM"),
                    Dbusername = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false, defaultValue: "sa"),
                    Dbpassword = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false, defaultValue: "change-me"),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true),
                    Name = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    Slug = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Tenants", x => x.TenantId);
                    table.ForeignKey(
                        name: "FK_Tenants_AddressCountries_CountryId",
                        column: x => x.CountryId,
                        principalTable: "AddressCountries",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Tenants_TenantTypes_TenantTypeId",
                        column: x => x.TenantTypeId,
                        principalTable: "TenantTypes",
                        principalColumn: "TenantTypeId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Devices",
                columns: table => new
                {
                    DeviceId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Uid = table.Column<Guid>(type: "uniqueidentifier", nullable: false, defaultValueSql: "NEWID()"),
                    Description = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true),
                    CreatedOn = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Devices", x => x.DeviceId);
                    table.ForeignKey(
                        name: "FK_Devices_Users_CreatedBy",
                        column: x => x.CreatedBy,
                        principalTable: "Users",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Locations",
                columns: table => new
                {
                    LocationId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Phone = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    Email = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    AddressLine1 = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    AddressLine2 = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    City = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: true),
                    StateId = table.Column<int>(type: "int", nullable: true),
                    CountryId = table.Column<int>(type: "int", nullable: true),
                    ZipCode = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    Fax = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Locations", x => x.LocationId);
                    table.ForeignKey(
                        name: "FK_Locations_AddressCountries_CountryId",
                        column: x => x.CountryId,
                        principalTable: "AddressCountries",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Locations_AddressStates_StateId",
                        column: x => x.StateId,
                        principalTable: "AddressStates",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Products",
                columns: table => new
                {
                    ProductId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Title = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    ProductCategoryId = table.Column<int>(type: "int", nullable: false),
                    SubcategoryId = table.Column<int>(type: "int", nullable: true),
                    LogoFileName = table.Column<byte[]>(type: "varbinary(max)", nullable: true),
                    SiteUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    SoftwareDriveUrl = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    ShortDescription = table.Column<string>(type: "nvarchar(600)", maxLength: 600, nullable: true),
                    ProductDescription = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: true),
                    Features = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: true),
                    Uniformity = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    EnhancedPerformance = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    QualityImprovement = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    Efficiency = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    Scope = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    ProductPdf = table.Column<byte[]>(type: "varbinary(max)", nullable: true),
                    Whatisit = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    KeyFeatures = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                    Whereisused = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    YoutubeVideoLink = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    ShippingPrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false, defaultValue: 0m),
                    GstTax = table.Column<decimal>(type: "decimal(5,2)", precision: 5, scale: 2, nullable: false, defaultValue: 0m),
                    SensorTypes = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    InterfaceTypes = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    IsHomeBanner = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    IsSmallBanner = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    IsUpcoming = table.Column<bool>(type: "bit", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true),
                    IsApp = table.Column<bool>(type: "bit", nullable: true, defaultValue: false),
                    ShowUserReviews = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    ShowUserReviewForm = table.Column<bool>(type: "bit", nullable: false, defaultValue: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Products", x => x.ProductId);
                    table.ForeignKey(
                        name: "FK_Products_ProductCategories_ProductCategoryId",
                        column: x => x.ProductCategoryId,
                        principalTable: "ProductCategories",
                        principalColumn: "ProductCategoryId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Products_ProductSubcategories_SubcategoryId",
                        column: x => x.SubcategoryId,
                        principalTable: "ProductSubcategories",
                        principalColumn: "ProductSubcategoryId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "TenantAddresses",
                columns: table => new
                {
                    AddressId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    FullName = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    Line1 = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    Line2 = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    Landmark = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: true),
                    Email = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Phone = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    CountryId = table.Column<int>(type: "int", nullable: false),
                    StateId = table.Column<int>(type: "int", nullable: false),
                    Town = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    Pincode = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TenantAddresses", x => x.AddressId);
                    table.ForeignKey(
                        name: "FK_TenantAddresses_AddressCountries_CountryId",
                        column: x => x.CountryId,
                        principalTable: "AddressCountries",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_TenantAddresses_AddressStates_StateId",
                        column: x => x.StateId,
                        principalTable: "AddressStates",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_TenantAddresses_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "TenantId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Variables",
                columns: table => new
                {
                    VariableId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    DeviceId = table.Column<int>(type: "int", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true),
                    CreatedOn = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Variables", x => x.VariableId);
                    table.ForeignKey(
                        name: "FK_Variables_Devices_DeviceId",
                        column: x => x.DeviceId,
                        principalTable: "Devices",
                        principalColumn: "DeviceId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_Variables_Users_CreatedBy",
                        column: x => x.CreatedBy,
                        principalTable: "Users",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Employees",
                columns: table => new
                {
                    EmpId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    EmpCode = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    FirstName = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    LastName = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: true),
                    Photo = table.Column<byte[]>(type: "varbinary(max)", nullable: true),
                    Gender = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Dob = table.Column<DateTime>(type: "datetime2", nullable: false),
                    PrimaryEmail = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    AlterEmail = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    PrimaryPhone = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    AlterPhone = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    DesignationId = table.Column<int>(type: "int", nullable: false),
                    DepartmentId = table.Column<int>(type: "int", nullable: false),
                    LocationId = table.Column<int>(type: "int", nullable: false),
                    Password = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    ConfirmPassword = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    AddressLine1 = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    AddressLine2 = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    CountryId = table.Column<int>(type: "int", nullable: true),
                    StateId = table.Column<int>(type: "int", nullable: true),
                    District = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: true),
                    ZipCode = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    TimeZoneId = table.Column<int>(type: "int", nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true),
                    IsAppUser = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    CreatedOn = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    ModifiedBy = table.Column<long>(type: "bigint", nullable: true),
                    ModifiedOn = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Employees", x => x.EmpId);
                    table.ForeignKey(
                        name: "FK_Employees_AddressCountries_CountryId",
                        column: x => x.CountryId,
                        principalTable: "AddressCountries",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Employees_AddressStates_StateId",
                        column: x => x.StateId,
                        principalTable: "AddressStates",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Employees_Departments_DepartmentId",
                        column: x => x.DepartmentId,
                        principalTable: "Departments",
                        principalColumn: "DepartmentId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Employees_Designations_DesignationId",
                        column: x => x.DesignationId,
                        principalTable: "Designations",
                        principalColumn: "DesignationId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Employees_Locations_LocationId",
                        column: x => x.LocationId,
                        principalTable: "Locations",
                        principalColumn: "LocationId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Employees_TimeZones_TimeZoneId",
                        column: x => x.TimeZoneId,
                        principalTable: "TimeZones",
                        principalColumn: "TimeZoneId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Employees_Users_CreatedBy",
                        column: x => x.CreatedBy,
                        principalTable: "Users",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Employees_Users_ModifiedBy",
                        column: x => x.ModifiedBy,
                        principalTable: "Users",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ProductGroupPlans",
                columns: table => new
                {
                    ProductGroupPlanId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ProductId = table.Column<int>(type: "int", nullable: false),
                    DurationInMonths = table.Column<int>(type: "int", nullable: false),
                    NoOfLicenses = table.Column<int>(type: "int", nullable: false),
                    Price = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    Discount = table.Column<decimal>(type: "decimal(18,2)", nullable: true),
                    FreePlan = table.Column<bool>(type: "bit", nullable: false),
                    FreeMonth = table.Column<int>(type: "int", nullable: true),
                    PlanPoints = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProductGroupPlans", x => x.ProductGroupPlanId);
                    table.ForeignKey(
                        name: "FK_ProductGroupPlans_Products_ProductId",
                        column: x => x.ProductId,
                        principalTable: "Products",
                        principalColumn: "ProductId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ProductImages",
                columns: table => new
                {
                    ProductImageId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ProductId = table.Column<int>(type: "int", nullable: false),
                    ImageData = table.Column<byte[]>(type: "varbinary(max)", nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false, defaultValue: 0),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProductImages", x => x.ProductImageId);
                    table.ForeignKey(
                        name: "FK_ProductImages_Products_ProductId",
                        column: x => x.ProductId,
                        principalTable: "Products",
                        principalColumn: "ProductId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ProductIndividualPlans",
                columns: table => new
                {
                    ProductIndividualPlanId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ProductId = table.Column<int>(type: "int", nullable: false),
                    DurationInMonths = table.Column<int>(type: "int", nullable: false),
                    NoOfLicensesAssigned = table.Column<int>(type: "int", nullable: false, defaultValue: 1),
                    Price = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    Discount = table.Column<decimal>(type: "decimal(18,2)", nullable: true),
                    FreePlan = table.Column<bool>(type: "bit", nullable: false),
                    FreeMonth = table.Column<int>(type: "int", nullable: true),
                    PlanPoints = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProductIndividualPlans", x => x.ProductIndividualPlanId);
                    table.ForeignKey(
                        name: "FK_ProductIndividualPlans_Products_ProductId",
                        column: x => x.ProductId,
                        principalTable: "Products",
                        principalColumn: "ProductId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ProductReviews",
                columns: table => new
                {
                    ProductReviewId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ProductId = table.Column<int>(type: "int", nullable: false),
                    Reviewer = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    Rating = table.Column<int>(type: "int", nullable: false),
                    Reason = table.Column<string>(type: "nvarchar(800)", maxLength: 800, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProductReviews", x => x.ProductReviewId);
                    table.ForeignKey(
                        name: "FK_ProductReviews_Products_ProductId",
                        column: x => x.ProductId,
                        principalTable: "Products",
                        principalColumn: "ProductId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "TenantUsers",
                columns: table => new
                {
                    UserId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    FirstName = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    LastName = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: true),
                    DisplayName = table.Column<string>(type: "nvarchar(180)", maxLength: 180, nullable: false),
                    UserName = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    AlternateEmailId = table.Column<string>(type: "nvarchar(256)", maxLength: 256, nullable: true),
                    Password = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Photo = table.Column<byte[]>(type: "varbinary(max)", nullable: true),
                    Phone = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    CountryId = table.Column<int>(type: "int", nullable: true),
                    TimeZoneId = table.Column<int>(type: "int", nullable: true),
                    EmployeeId = table.Column<long>(type: "bigint", nullable: true),
                    IsAdmin = table.Column<bool>(type: "bit", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true),
                    IsBlocked = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    LastLoginAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    BlockedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    BlockReason = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    DeleteRequestedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DeleteScheduledAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DeletedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DeleteReason = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: true),
                    DeleteConfirm = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    DeactivatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DeactivationReason = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: true),
                    IsEmailVerified = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    TwoFactorEnabled = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    TwoFactorMethod = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: true),
                    TwoFactorSecret = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    CreatedOn = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TenantUsers", x => x.UserId);
                    table.CheckConstraint("CK_TenantUsers_UserName_AlternateEmailId_Different", "[AlternateEmailId] IS NULL OR LOWER([UserName]) <> LOWER([AlternateEmailId])");
                    table.ForeignKey(
                        name: "FK_TenantUsers_AddressCountries_CountryId",
                        column: x => x.CountryId,
                        principalTable: "AddressCountries",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_TenantUsers_Employees_EmployeeId",
                        column: x => x.EmployeeId,
                        principalTable: "Employees",
                        principalColumn: "EmpId",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_TenantUsers_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "TenantId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_TenantUsers_TimeZones_TimeZoneId",
                        column: x => x.TimeZoneId,
                        principalTable: "TimeZones",
                        principalColumn: "TimeZoneId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "AuthQrLoginChallenges",
                columns: table => new
                {
                    AuthQrLoginChallengeId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SecretHash = table.Column<byte[]>(type: "varbinary(32)", maxLength: 32, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ExpiresAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    RequesterIpAddress = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: true),
                    RequesterUserAgent = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    ApprovedByUserId = table.Column<long>(type: "bigint", nullable: true),
                    ApprovedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ClaimedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AuthQrLoginChallenges", x => x.AuthQrLoginChallengeId);
                    table.ForeignKey(
                        name: "FK_AuthQrLoginChallenges_TenantUsers_ApprovedByUserId",
                        column: x => x.ApprovedByUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                });

            migrationBuilder.CreateTable(
                name: "Carts",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    ShippingPrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    DiscountPrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Carts", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Carts_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "LoginActivities",
                columns: table => new
                {
                    LoginActivityId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    LoginAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    LoginMethod = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false, defaultValue: "Password"),
                    IpAddress = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: true),
                    UserAgent = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    IsRevoked = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    RevokedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    LastSeenAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LoginActivities", x => x.LoginActivityId);
                    table.ForeignKey(
                        name: "FK_LoginActivities_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Orders",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    ShippingAddress = table.Column<string>(type: "nvarchar(600)", maxLength: 600, nullable: false),
                    SubtotalAmount = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    ShippingPrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    DiscountPrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    TotalAmount = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    Status = table.Column<int>(type: "int", nullable: false),
                    PaymentStatus = table.Column<int>(type: "int", nullable: false),
                    RazorpayOrderId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    RazorpayPaymentId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    OrderConfirmationEmailSentAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Orders", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Orders_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "OrganizationGroups",
                columns: table => new
                {
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    ParentOrganizationGroupId = table.Column<int>(type: "int", nullable: true),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    About = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    Privacy = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false, defaultValue: "closed"),
                    Color = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    Photo = table.Column<byte[]>(type: "varbinary(max)", nullable: true),
                    RequireAdminApproval = table.Column<bool>(type: "bit", nullable: false, defaultValue: true),
                    MuteByDefault = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true),
                    CreatedByUserId = table.Column<long>(type: "bigint", nullable: false),
                    CreatedOn = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    ModifiedByUserId = table.Column<long>(type: "bigint", nullable: true),
                    ModifiedOn = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrganizationGroups", x => x.OrganizationGroupId);
                    table.ForeignKey(
                        name: "FK_OrganizationGroups_OrganizationGroups_ParentOrganizationGroupId",
                        column: x => x.ParentOrganizationGroupId,
                        principalTable: "OrganizationGroups",
                        principalColumn: "OrganizationGroupId");
                    table.ForeignKey(
                        name: "FK_OrganizationGroups_TenantUsers_CreatedByUserId",
                        column: x => x.CreatedByUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_OrganizationGroups_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "TenantId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "PasswordResets",
                columns: table => new
                {
                    PasswordResetId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    Token = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    ExpiresAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    IsUsed = table.Column<bool>(type: "bit", nullable: false, defaultValue: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PasswordResets", x => x.PasswordResetId);
                    table.ForeignKey(
                        name: "FK_PasswordResets_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Subscriptions",
                columns: table => new
                {
                    SubscriptionId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    ProductId = table.Column<int>(type: "int", nullable: false),
                    ProductPlanId = table.Column<int>(type: "int", nullable: false),
                    PlanType = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    LicenseBundleName = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: true),
                    PaymentId = table.Column<long>(type: "bigint", nullable: false),
                    RazorPayPaymentId = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    NoOfLicenses = table.Column<int>(type: "int", nullable: false),
                    DurationInMonths = table.Column<int>(type: "int", nullable: false),
                    StartOn = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ExpiredOn = table.Column<DateTime>(type: "datetime2", nullable: false),
                    IsExpired = table.Column<bool>(type: "bit", nullable: false),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Subscriptions", x => x.SubscriptionId);
                    table.ForeignKey(
                        name: "FK_Subscriptions_Products_ProductId",
                        column: x => x.ProductId,
                        principalTable: "Products",
                        principalColumn: "ProductId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_Subscriptions_TenantUsers_CreatedBy",
                        column: x => x.CreatedBy,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Subscriptions_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "TenantId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "UserAddresses",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    AddressLine = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    Area = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    Landmark = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    CountryId = table.Column<int>(type: "int", nullable: false),
                    StateId = table.Column<int>(type: "int", nullable: false),
                    Pincode = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    IsDefault = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserAddresses", x => x.Id);
                    table.ForeignKey(
                        name: "FK_UserAddresses_AddressCountries_CountryId",
                        column: x => x.CountryId,
                        principalTable: "AddressCountries",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_UserAddresses_AddressStates_StateId",
                        column: x => x.StateId,
                        principalTable: "AddressStates",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_UserAddresses_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "UserInvites",
                columns: table => new
                {
                    UserInviteId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    Email = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    InviteCode = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: true),
                    CreatedOn = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    IsAccepted = table.Column<bool>(type: "bit", nullable: true, defaultValue: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserInvites", x => x.UserInviteId);
                    table.ForeignKey(
                        name: "FK_UserInvites_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "UserNotifications",
                columns: table => new
                {
                    UserNotificationId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    Title = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    Message = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Category = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false, defaultValue: "License"),
                    ActionLabel = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: true),
                    ActionUrl = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    IsRead = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserNotifications", x => x.UserNotificationId);
                    table.ForeignKey(
                        name: "FK_UserNotifications_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "UserTwoFactorCodes",
                columns: table => new
                {
                    UserTwoFactorCodeId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    ChallengeToken = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    Method = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    Code = table.Column<string>(type: "nvarchar(12)", maxLength: 12, nullable: true),
                    ExpiresAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    IsUsed = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserTwoFactorCodes", x => x.UserTwoFactorCodeId);
                    table.ForeignKey(
                        name: "FK_UserTwoFactorCodes_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatCallParticipants",
                columns: table => new
                {
                    WorkspaceChatCallParticipantId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatCallSessionId = table.Column<long>(type: "bigint", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    ConnectionId = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    IsCoHost = table.Column<bool>(type: "bit", nullable: false),
                    AdmissionStatus = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: false),
                    RoomName = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false, defaultValue: "main"),
                    JoinedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    LeftAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatCallParticipants", x => x.WorkspaceChatCallParticipantId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatCallParticipants_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatCallParticipants_WorkspaceChatCallSessions_WorkspaceChatCallSessionId",
                        column: x => x.WorkspaceChatCallSessionId,
                        principalTable: "WorkspaceChatCallSessions",
                        principalColumn: "WorkspaceChatCallSessionId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatDeviceEncryptionKeys",
                columns: table => new
                {
                    WorkspaceChatDeviceEncryptionKeyId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    DeviceKeyId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    PublicKeyJwk = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    DeviceName = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    LastUsedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    RevokedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatDeviceEncryptionKeys", x => x.WorkspaceChatDeviceEncryptionKeyId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatDeviceEncryptionKeys_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatDeviceEncryptionKeys_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "TenantId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "CartItems",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CartId = table.Column<int>(type: "int", nullable: false),
                    ProductId = table.Column<int>(type: "int", nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false),
                    UnitPrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CartItems", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CartItems_Carts_CartId",
                        column: x => x.CartId,
                        principalTable: "Carts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_CartItems_Products_ProductId",
                        column: x => x.ProductId,
                        principalTable: "Products",
                        principalColumn: "ProductId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "WorkspacePushDevices",
                columns: table => new
                {
                    WorkspacePushDeviceId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    SessionId = table.Column<long>(type: "bigint", nullable: true),
                    Platform = table.Column<string>(type: "nvarchar(12)", maxLength: 12, nullable: false),
                    TokenHash = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    ProtectedToken = table.Column<string>(type: "nvarchar(max)", maxLength: 6000, nullable: false),
                    DeviceName = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    RegisteredAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    LastSeenAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspacePushDevices", x => x.WorkspacePushDeviceId);
                    table.ForeignKey(
                        name: "FK_WorkspacePushDevices_LoginActivities_SessionId",
                        column: x => x.SessionId,
                        principalTable: "LoginActivities",
                        principalColumn: "LoginActivityId");
                    table.ForeignKey(
                        name: "FK_WorkspacePushDevices_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "OrderCancellationRequests",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OrderId = table.Column<int>(type: "int", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    Reason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Status = table.Column<int>(type: "int", nullable: false),
                    ReviewedByUserId = table.Column<long>(type: "bigint", nullable: true),
                    ReviewComment = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ReviewedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrderCancellationRequests", x => x.Id);
                    table.ForeignKey(
                        name: "FK_OrderCancellationRequests_Orders_OrderId",
                        column: x => x.OrderId,
                        principalTable: "Orders",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_OrderCancellationRequests_TenantUsers_ReviewedByUserId",
                        column: x => x.ReviewedByUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_OrderCancellationRequests_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "OrderItems",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OrderId = table.Column<int>(type: "int", nullable: false),
                    ProductId = table.Column<int>(type: "int", nullable: false),
                    PlanType = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    Quantity = table.Column<int>(type: "int", nullable: false),
                    UnitPrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrderItems", x => x.Id);
                    table.ForeignKey(
                        name: "FK_OrderItems_Orders_OrderId",
                        column: x => x.OrderId,
                        principalTable: "Orders",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_OrderItems_Products_ProductId",
                        column: x => x.ProductId,
                        principalTable: "Products",
                        principalColumn: "ProductId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "PaymentTransactions",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OrderId = table.Column<int>(type: "int", nullable: false),
                    Provider = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    ProviderOrderId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    ProviderPaymentId = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Amount = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    Currency = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Status = table.Column<int>(type: "int", nullable: false),
                    Signature = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PaymentTransactions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PaymentTransactions_Orders_OrderId",
                        column: x => x.OrderId,
                        principalTable: "Orders",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "OrganizationGroupMembers",
                columns: table => new
                {
                    OrganizationGroupMemberId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    TenantUserId = table.Column<long>(type: "bigint", nullable: false),
                    IsAdmin = table.Column<bool>(type: "bit", nullable: false),
                    IsMuted = table.Column<bool>(type: "bit", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true),
                    AddedByUserId = table.Column<long>(type: "bigint", nullable: false),
                    AddedOn = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrganizationGroupMembers", x => x.OrganizationGroupMemberId);
                    table.ForeignKey(
                        name: "FK_OrganizationGroupMembers_OrganizationGroups_OrganizationGroupId",
                        column: x => x.OrganizationGroupId,
                        principalTable: "OrganizationGroups",
                        principalColumn: "OrganizationGroupId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_OrganizationGroupMembers_TenantUsers_AddedByUserId",
                        column: x => x.AddedByUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_OrganizationGroupMembers_TenantUsers_TenantUserId",
                        column: x => x.TenantUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatAutomations",
                columns: table => new
                {
                    WorkspaceChatAutomationId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    CreatedByUserId = table.Column<long>(type: "bigint", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    SecretHash = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatAutomations", x => x.WorkspaceChatAutomationId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatAutomations_OrganizationGroups_OrganizationGroupId",
                        column: x => x.OrganizationGroupId,
                        principalTable: "OrganizationGroups",
                        principalColumn: "OrganizationGroupId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatAutomations_TenantUsers_CreatedByUserId",
                        column: x => x.CreatedByUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatBusinessProfiles",
                columns: table => new
                {
                    WorkspaceChatBusinessProfileId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    UpdatedByUserId = table.Column<long>(type: "bigint", nullable: false),
                    BusinessName = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    Category = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: true),
                    Description = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    Email = table.Column<string>(type: "nvarchar(254)", maxLength: 254, nullable: true),
                    Website = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    Address = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    GreetingEnabled = table.Column<bool>(type: "bit", nullable: false),
                    GreetingMessage = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    AwayEnabled = table.Column<bool>(type: "bit", nullable: false),
                    AwayMessage = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatBusinessProfiles", x => x.WorkspaceChatBusinessProfileId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatBusinessProfiles_OrganizationGroups_OrganizationGroupId",
                        column: x => x.OrganizationGroupId,
                        principalTable: "OrganizationGroups",
                        principalColumn: "OrganizationGroupId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatBusinessProfiles_TenantUsers_UpdatedByUserId",
                        column: x => x.UpdatedByUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatCloudBackups",
                columns: table => new
                {
                    WorkspaceChatCloudBackupId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    EncryptedPayload = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Salt = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    Iv = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatCloudBackups", x => x.WorkspaceChatCloudBackupId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatCloudBackups_OrganizationGroups_OrganizationGroupId",
                        column: x => x.OrganizationGroupId,
                        principalTable: "OrganizationGroups",
                        principalColumn: "OrganizationGroupId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatCloudBackups_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatMessages",
                columns: table => new
                {
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    SenderUserId = table.Column<long>(type: "bigint", nullable: false),
                    ClientMessageId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    IsEndToEndEncrypted = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    Body = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                    MessageType = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: false),
                    AttachmentUrl = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    AttachmentName = table.Column<string>(type: "nvarchar(260)", maxLength: 260, nullable: true),
                    AlbumId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    FileThreadId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    FileVersion = table.Column<int>(type: "int", nullable: false, defaultValue: 1),
                    PreviousVersionMessageId = table.Column<long>(type: "bigint", nullable: true),
                    CallType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    CallStatus = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: true),
                    ReplyToMessageId = table.Column<long>(type: "bigint", nullable: true),
                    ReplyPreview = table.Column<string>(type: "nvarchar(240)", maxLength: 240, nullable: true),
                    ReplySenderName = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: true),
                    IsPinned = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    ScheduledForUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DeliveredAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    IsSilent = table.Column<bool>(type: "bit", nullable: false, defaultValue: false),
                    SentAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    EditedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    IsRead = table.Column<bool>(type: "bit", nullable: false, defaultValue: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatMessages", x => x.WorkspaceChatMessageId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatMessages_OrganizationGroups_OrganizationGroupId",
                        column: x => x.OrganizationGroupId,
                        principalTable: "OrganizationGroups",
                        principalColumn: "OrganizationGroupId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatMessages_TenantUsers_SenderUserId",
                        column: x => x.SenderUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatMessages_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "TenantId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatPreferences",
                columns: table => new
                {
                    WorkspaceChatPreferenceId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    IsMuted = table.Column<bool>(type: "bit", nullable: false),
                    IsArchived = table.Column<bool>(type: "bit", nullable: false),
                    IsPinned = table.Column<bool>(type: "bit", nullable: false),
                    ClearBeforeUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    DisappearingMessagesHours = table.Column<int>(type: "int", nullable: true),
                    NotificationLevel = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false, defaultValue: "all"),
                    NotificationSound = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false, defaultValue: "default"),
                    ShowNotificationPreview = table.Column<bool>(type: "bit", nullable: false, defaultValue: true),
                    BusinessLabel = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatPreferences", x => x.WorkspaceChatPreferenceId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatPreferences_OrganizationGroups_OrganizationGroupId",
                        column: x => x.OrganizationGroupId,
                        principalTable: "OrganizationGroups",
                        principalColumn: "OrganizationGroupId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatPreferences_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatPreferences_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "TenantId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatWikiPages",
                columns: table => new
                {
                    WorkspaceChatWikiPageId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    OrganizationGroupId = table.Column<int>(type: "int", nullable: false),
                    Title = table.Column<string>(type: "nvarchar(160)", maxLength: 160, nullable: false),
                    Body = table.Column<string>(type: "nvarchar(max)", maxLength: 50000, nullable: false),
                    Version = table.Column<int>(type: "int", nullable: false, defaultValue: 1),
                    UpdatedByUserId = table.Column<long>(type: "bigint", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatWikiPages", x => x.WorkspaceChatWikiPageId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatWikiPages_OrganizationGroups_OrganizationGroupId",
                        column: x => x.OrganizationGroupId,
                        principalTable: "OrganizationGroups",
                        principalColumn: "OrganizationGroupId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatWikiPages_TenantUsers_UpdatedByUserId",
                        column: x => x.UpdatedByUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                });

            migrationBuilder.CreateTable(
                name: "AssignLicenses",
                columns: table => new
                {
                    AssignLicenseId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TenantUserId = table.Column<long>(type: "bigint", nullable: false),
                    SubscriptionId = table.Column<long>(type: "bigint", nullable: false),
                    GroupId = table.Column<int>(type: "int", nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: true, defaultValue: true),
                    AssignedOn = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AssignLicenses", x => x.AssignLicenseId);
                    table.ForeignKey(
                        name: "FK_AssignLicenses_Subscriptions_SubscriptionId",
                        column: x => x.SubscriptionId,
                        principalTable: "Subscriptions",
                        principalColumn: "SubscriptionId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_AssignLicenses_TenantUsers_TenantUserId",
                        column: x => x.TenantUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "UserApplications",
                columns: table => new
                {
                    UserApplicationId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    TenantId = table.Column<int>(type: "int", nullable: false),
                    ProductId = table.Column<int>(type: "int", nullable: false),
                    SubscriptionId = table.Column<long>(type: "bigint", nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false, defaultValue: true),
                    InstalledAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserApplications", x => x.UserApplicationId);
                    table.ForeignKey(
                        name: "FK_UserApplications_Products_ProductId",
                        column: x => x.ProductId,
                        principalTable: "Products",
                        principalColumn: "ProductId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_UserApplications_Subscriptions_SubscriptionId",
                        column: x => x.SubscriptionId,
                        principalTable: "Subscriptions",
                        principalColumn: "SubscriptionId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_UserApplications_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_UserApplications_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalTable: "Tenants",
                        principalColumn: "TenantId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatEncryptedEnvelopes",
                columns: table => new
                {
                    WorkspaceChatEncryptedEnvelopeId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false),
                    RecipientUserId = table.Column<long>(type: "bigint", nullable: false),
                    RecipientDeviceKeyId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Ciphertext = table.Column<string>(type: "nvarchar(max)", maxLength: 12000, nullable: false),
                    Iv = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    WrappedKey = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    EphemeralPublicKeyJwk = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatEncryptedEnvelopes", x => x.WorkspaceChatEncryptedEnvelopeId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatEncryptedEnvelopes_TenantUsers_RecipientUserId",
                        column: x => x.RecipientUserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatEncryptedEnvelopes_WorkspaceChatMessages_WorkspaceChatMessageId",
                        column: x => x.WorkspaceChatMessageId,
                        principalTable: "WorkspaceChatMessages",
                        principalColumn: "WorkspaceChatMessageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatPolls",
                columns: table => new
                {
                    WorkspaceChatPollId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false),
                    Question = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    AllowsMultiple = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatPolls", x => x.WorkspaceChatPollId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatPolls_WorkspaceChatMessages_WorkspaceChatMessageId",
                        column: x => x.WorkspaceChatMessageId,
                        principalTable: "WorkspaceChatMessages",
                        principalColumn: "WorkspaceChatMessageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatReactions",
                columns: table => new
                {
                    WorkspaceChatReactionId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    Emoji = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatReactions", x => x.WorkspaceChatReactionId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatReactions_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatReactions_WorkspaceChatMessages_WorkspaceChatMessageId",
                        column: x => x.WorkspaceChatMessageId,
                        principalTable: "WorkspaceChatMessages",
                        principalColumn: "WorkspaceChatMessageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatReadReceipts",
                columns: table => new
                {
                    WorkspaceChatReadReceiptId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    ReadAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatReadReceipts", x => x.WorkspaceChatReadReceiptId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatReadReceipts_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatReadReceipts_WorkspaceChatMessages_WorkspaceChatMessageId",
                        column: x => x.WorkspaceChatMessageId,
                        principalTable: "WorkspaceChatMessages",
                        principalColumn: "WorkspaceChatMessageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatStars",
                columns: table => new
                {
                    WorkspaceChatStarId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatStars", x => x.WorkspaceChatStarId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatStars_TenantUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "TenantUsers",
                        principalColumn: "UserId");
                    table.ForeignKey(
                        name: "FK_WorkspaceChatStars_WorkspaceChatMessages_WorkspaceChatMessageId",
                        column: x => x.WorkspaceChatMessageId,
                        principalTable: "WorkspaceChatMessages",
                        principalColumn: "WorkspaceChatMessageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatTasks",
                columns: table => new
                {
                    WorkspaceChatTaskId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatMessageId = table.Column<long>(type: "bigint", nullable: false),
                    Title = table.Column<string>(type: "nvarchar(240)", maxLength: 240, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    DueAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    AssignedUserId = table.Column<long>(type: "bigint", nullable: true),
                    Status = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: false),
                    CompletedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatTasks", x => x.WorkspaceChatTaskId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatTasks_WorkspaceChatMessages_WorkspaceChatMessageId",
                        column: x => x.WorkspaceChatMessageId,
                        principalTable: "WorkspaceChatMessages",
                        principalColumn: "WorkspaceChatMessageId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatPollOptions",
                columns: table => new
                {
                    WorkspaceChatPollOptionId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatPollId = table.Column<long>(type: "bigint", nullable: false),
                    Text = table.Column<string>(type: "nvarchar(240)", maxLength: 240, nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatPollOptions", x => x.WorkspaceChatPollOptionId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatPollOptions_WorkspaceChatPolls_WorkspaceChatPollId",
                        column: x => x.WorkspaceChatPollId,
                        principalTable: "WorkspaceChatPolls",
                        principalColumn: "WorkspaceChatPollId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WorkspaceChatPollVotes",
                columns: table => new
                {
                    WorkspaceChatPollVoteId = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WorkspaceChatPollOptionId = table.Column<long>(type: "bigint", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WorkspaceChatPollVotes", x => x.WorkspaceChatPollVoteId);
                    table.ForeignKey(
                        name: "FK_WorkspaceChatPollVotes_WorkspaceChatPollOptions_WorkspaceChatPollOptionId",
                        column: x => x.WorkspaceChatPollOptionId,
                        principalTable: "WorkspaceChatPollOptions",
                        principalColumn: "WorkspaceChatPollOptionId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "AddressCountries",
                columns: new[] { "Id", "IsActive", "Name" },
                values: new object[] { 1, true, "India" });

            migrationBuilder.InsertData(
                table: "ProductCategories",
                columns: new[] { "ProductCategoryId", "DownloadFiles", "Image", "IsActive", "SoftwareFiles", "SubcategoryId", "Title", "Tools", "Type", "WatchVideoLinks", "WhatWeOffer" },
                values: new object[,]
                {
                    { 1, null, null, true, null, null, "Video Intercom", null, "Product", null, null },
                    { 2, null, null, true, null, null, "LED Displays", null, "Product", null, null },
                    { 3, null, null, true, null, null, "Networking", null, "Product", null, null },
                    { 4, null, null, true, null, null, "Intelligent Traffic", null, "Product", null, null },
                    { 5, null, null, true, null, null, "Security Inspection", null, "Product", null, null },
                    { 6, null, null, true, null, null, "Radar", null, "Product", null, null },
                    { 7, null, null, true, null, null, "HiLook", null, "Product", null, null },
                    { 8, null, null, true, null, null, "Turbo HD Products", null, "Product", null, null },
                    { 9, null, null, true, null, null, "Speed Gates and Turnstiles", null, "Product", null, null },
                    { 10, null, null, true, null, null, "Interactive Flat Panel Displays", null, "Product", null, null },
                    { 11, null, null, true, null, null, "Thermal", null, "Product", null, null },
                    { 12, null, null, true, null, null, "Portable Products", null, "Product", null, null },
                    { 13, null, null, true, null, null, "Audio Products", null, "Product", null, null },
                    { 14, null, null, true, null, null, "Premises Distribution System", null, "Product", null, null },
                    { 15, null, null, true, null, null, "Accessories", null, "Product", null, null },
                    { 16, null, null, true, null, null, "Access Control", null, "Product", null, null },
                    { 17, null, null, true, null, null, "Alarm", null, "Product", null, null },
                    { 18, null, null, true, null, null, "Display and Control", null, "Product", null, null },
                    { 19, null, null, true, null, null, "Parking Management", null, "Product", null, null },
                    { 20, null, null, true, null, null, "Onboard Security", null, "Product", null, null },
                    { 21, null, null, true, null, null, "Sensing Products", null, "Product", null, null },
                    { 22, null, null, true, null, null, "Software", null, "Product", null, null },
                    { 23, null, null, true, null, null, "Fire Products", null, "Product", null, null },
                    { 24, null, null, true, null, null, "Education", null, "Product", null, null },
                    { 25, null, null, true, null, null, "Energy", null, "Product", null, null },
                    { 26, null, null, true, null, null, "Logistics", null, "Product", null, null },
                    { 27, null, null, true, null, null, "Manufacturing", null, "Software", null, null },
                    { 28, null, null, true, null, null, "Public Transport", null, "Product", null, null },
                    { 29, null, null, true, null, null, "Safe City", null, "Product", null, null },
                    { 30, null, null, true, null, null, "Retail", null, "Product", null, null },
                    { 31, null, null, true, null, null, "Traffic", null, "Product", null, null },
                    { 32, null, null, true, null, null, "Healthcare", null, "Software", null, null }
                });

            migrationBuilder.InsertData(
                table: "TenantTypes",
                columns: new[] { "TenantTypeId", "Code", "IsActive", "Name" },
                values: new object[,]
                {
                    { 1, "ADMIN", true, "Admin" },
                    { 2, "USER", true, "User" },
                    { 3, "BUSINESS", true, "Business" }
                });

            migrationBuilder.InsertData(
                table: "TimeZones",
                columns: new[] { "TimeZoneId", "IsActive", "Name", "UtcOffset" },
                values: new object[,]
                {
                    { 1, true, "IST", "+05:30" },
                    { 2, true, "UTC", "+00:00" },
                    { 3, true, "PST", "-08:00" }
                });

            migrationBuilder.InsertData(
                table: "Users",
                columns: new[] { "UserId", "CreatedBy", "CreatedOn", "FirstName", "IsActive", "LastName", "TenantUserId" },
                values: new object[,]
                {
                    { 1L, 1L, new DateTime(1970, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Prista", true, "Admin", 1L },
                    { 2L, 1L, new DateTime(1970, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Prista", true, "Admin Two", 2L },
                    { 3L, 1L, new DateTime(1970, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Prista", true, "Admin Three", 3L }
                });

            migrationBuilder.InsertData(
                table: "Tenants",
                columns: new[] { "TenantId", "ContactName", "CountryId", "CreatedAtUtc", "Dbname", "Dbpassword", "Dbserver", "Dbusername", "Email", "IsActive", "Name", "Organization", "Phone", "Slug", "TenantGuid", "TenantTypeId" },
                values: new object[] { 1, "Prista Tech Admin", 1, new DateTime(1970, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "ECOM", "sha256:e2186dbdb1bb4193608605e84f33208765b5693b55edd4f730a719a100eeea6f", "localhost", "sa", "admin@pristatech.com", true, "PristaTech", "PristaTech", null, "pristatech", new Guid("11111111-1111-1111-1111-111111111111"), 1 });

            migrationBuilder.InsertData(
                table: "TenantUsers",
                columns: new[] { "UserId", "AlternateEmailId", "BlockReason", "BlockedAtUtc", "CountryId", "CreatedOn", "DeactivatedAtUtc", "DeactivationReason", "DeleteReason", "DeleteRequestedAtUtc", "DeleteScheduledAtUtc", "DeletedAtUtc", "DisplayName", "EmployeeId", "FirstName", "IsActive", "IsAdmin", "IsEmailVerified", "LastLoginAtUtc", "LastName", "Password", "Phone", "Photo", "TenantId", "TimeZoneId", "TwoFactorMethod", "TwoFactorSecret", "UserName" },
                values: new object[,]
                {
                    { 1L, null, null, null, null, new DateTime(1970, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, null, null, null, null, "Prista Admin", null, "Prista", true, true, true, null, "Admin", "sha256:6f2cb9dd8f4b65e24e1c3f3fa5bc57982349237f11abceacd45bbcb74d621c25", null, null, 1, null, null, null, "admin@pristatech.com" },
                    { 2L, null, null, null, null, new DateTime(1970, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, null, null, null, null, "Prista Admin Two", null, "Prista", true, true, true, null, "Admin Two", "sha256:6f2cb9dd8f4b65e24e1c3f3fa5bc57982349237f11abceacd45bbcb74d621c25", null, null, 1, null, null, null, "admin2@pristatech.com" },
                    { 3L, null, null, null, null, new DateTime(1970, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), null, null, null, null, null, null, "Prista Admin Three", null, "Prista", true, true, true, null, "Admin Three", "sha256:6f2cb9dd8f4b65e24e1c3f3fa5bc57982349237f11abceacd45bbcb74d621c25", null, null, 1, null, null, null, "admin3@pristatech.com" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_AddressCountries_Name",
                table: "AddressCountries",
                column: "Name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AddressStates_CountryId_Name",
                table: "AddressStates",
                columns: new[] { "CountryId", "Name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AssignLicenses_GroupId",
                table: "AssignLicenses",
                column: "GroupId");

            migrationBuilder.CreateIndex(
                name: "IX_AssignLicenses_SubscriptionId",
                table: "AssignLicenses",
                column: "SubscriptionId");

            migrationBuilder.CreateIndex(
                name: "IX_AssignLicenses_TenantUserId_SubscriptionId",
                table: "AssignLicenses",
                columns: new[] { "TenantUserId", "SubscriptionId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AuthQrLoginChallenges_ApprovedByUserId",
                table: "AuthQrLoginChallenges",
                column: "ApprovedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_AuthQrLoginChallenges_ExpiresAtUtc",
                table: "AuthQrLoginChallenges",
                column: "ExpiresAtUtc");

            migrationBuilder.CreateIndex(
                name: "IX_CareerSubmissions_CreatedAtUtc",
                table: "CareerSubmissions",
                column: "CreatedAtUtc");

            migrationBuilder.CreateIndex(
                name: "IX_CareerSubmissions_IsRead",
                table: "CareerSubmissions",
                column: "IsRead");

            migrationBuilder.CreateIndex(
                name: "IX_CartItems_CartId_ProductId",
                table: "CartItems",
                columns: new[] { "CartId", "ProductId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CartItems_ProductId",
                table: "CartItems",
                column: "ProductId");

            migrationBuilder.CreateIndex(
                name: "IX_Carts_UserId",
                table: "Carts",
                column: "UserId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Departments_Name",
                table: "Departments",
                column: "Name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Designations_Name",
                table: "Designations",
                column: "Name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Devices_CreatedBy",
                table: "Devices",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_Devices_Uid",
                table: "Devices",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Employees_CountryId",
                table: "Employees",
                column: "CountryId");

            migrationBuilder.CreateIndex(
                name: "IX_Employees_CreatedBy",
                table: "Employees",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_Employees_DepartmentId",
                table: "Employees",
                column: "DepartmentId");

            migrationBuilder.CreateIndex(
                name: "IX_Employees_DesignationId",
                table: "Employees",
                column: "DesignationId");

            migrationBuilder.CreateIndex(
                name: "IX_Employees_EmpCode",
                table: "Employees",
                column: "EmpCode",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Employees_LocationId",
                table: "Employees",
                column: "LocationId");

            migrationBuilder.CreateIndex(
                name: "IX_Employees_ModifiedBy",
                table: "Employees",
                column: "ModifiedBy");

            migrationBuilder.CreateIndex(
                name: "IX_Employees_PrimaryEmail",
                table: "Employees",
                column: "PrimaryEmail",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Employees_StateId",
                table: "Employees",
                column: "StateId");

            migrationBuilder.CreateIndex(
                name: "IX_Employees_TimeZoneId",
                table: "Employees",
                column: "TimeZoneId");

            migrationBuilder.CreateIndex(
                name: "IX_Locations_CountryId",
                table: "Locations",
                column: "CountryId");

            migrationBuilder.CreateIndex(
                name: "IX_Locations_Name",
                table: "Locations",
                column: "Name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Locations_StateId",
                table: "Locations",
                column: "StateId");

            migrationBuilder.CreateIndex(
                name: "IX_LoginActivities_UserId",
                table: "LoginActivities",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_LoginActivities_UserId_IsRevoked_LoginAtUtc",
                table: "LoginActivities",
                columns: new[] { "UserId", "IsRevoked", "LoginAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_OrderCancellationRequests_OrderId",
                table: "OrderCancellationRequests",
                column: "OrderId");

            migrationBuilder.CreateIndex(
                name: "IX_OrderCancellationRequests_ReviewedByUserId",
                table: "OrderCancellationRequests",
                column: "ReviewedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_OrderCancellationRequests_UserId",
                table: "OrderCancellationRequests",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_OrderItems_OrderId_ProductId",
                table: "OrderItems",
                columns: new[] { "OrderId", "ProductId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_OrderItems_ProductId",
                table: "OrderItems",
                column: "ProductId");

            migrationBuilder.CreateIndex(
                name: "IX_Orders_CreatedAtUtc",
                table: "Orders",
                column: "CreatedAtUtc");

            migrationBuilder.CreateIndex(
                name: "IX_Orders_Status",
                table: "Orders",
                column: "Status");

            migrationBuilder.CreateIndex(
                name: "IX_Orders_UserId",
                table: "Orders",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_OrganizationGroupCalls_CallerUserId_ReceiverUserId_Status",
                table: "OrganizationGroupCalls",
                columns: new[] { "CallerUserId", "ReceiverUserId", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_OrganizationGroupCalls_OrganizationGroupId_StartedAtUtc",
                table: "OrganizationGroupCalls",
                columns: new[] { "OrganizationGroupId", "StartedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_OrganizationGroupMembers_AddedByUserId",
                table: "OrganizationGroupMembers",
                column: "AddedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_OrganizationGroupMembers_OrganizationGroupId_TenantUserId",
                table: "OrganizationGroupMembers",
                columns: new[] { "OrganizationGroupId", "TenantUserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_OrganizationGroupMembers_TenantUserId",
                table: "OrganizationGroupMembers",
                column: "TenantUserId");

            migrationBuilder.CreateIndex(
                name: "IX_OrganizationGroups_CreatedByUserId",
                table: "OrganizationGroups",
                column: "CreatedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_OrganizationGroups_ParentOrganizationGroupId",
                table: "OrganizationGroups",
                column: "ParentOrganizationGroupId");

            migrationBuilder.CreateIndex(
                name: "IX_OrganizationGroups_TenantId_Name",
                table: "OrganizationGroups",
                columns: new[] { "TenantId", "Name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_PasswordResets_UserId",
                table: "PasswordResets",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_PaymentTransactions_OrderId",
                table: "PaymentTransactions",
                column: "OrderId");

            migrationBuilder.CreateIndex(
                name: "IX_PaymentTransactions_ProviderOrderId",
                table: "PaymentTransactions",
                column: "ProviderOrderId");

            migrationBuilder.CreateIndex(
                name: "IX_ProductCategories_Title",
                table: "ProductCategories",
                column: "Title",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ProductGroupPlans_ProductId_DurationInMonths",
                table: "ProductGroupPlans",
                columns: new[] { "ProductId", "DurationInMonths" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ProductImages_ProductId_SortOrder",
                table: "ProductImages",
                columns: new[] { "ProductId", "SortOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_ProductIndividualPlans_ProductId_DurationInMonths",
                table: "ProductIndividualPlans",
                columns: new[] { "ProductId", "DurationInMonths" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ProductReviews_ProductId_CreatedAtUtc",
                table: "ProductReviews",
                columns: new[] { "ProductId", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_Products_ProductCategoryId",
                table: "Products",
                column: "ProductCategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_Products_SubcategoryId",
                table: "Products",
                column: "SubcategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_Products_Title",
                table: "Products",
                column: "Title");

            migrationBuilder.CreateIndex(
                name: "IX_ProductSubcategories_ProductCategoryId_Title",
                table: "ProductSubcategories",
                columns: new[] { "ProductCategoryId", "Title" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Subscriptions_CreatedBy",
                table: "Subscriptions",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_Subscriptions_PaymentId",
                table: "Subscriptions",
                column: "PaymentId");

            migrationBuilder.CreateIndex(
                name: "IX_Subscriptions_ProductId",
                table: "Subscriptions",
                column: "ProductId");

            migrationBuilder.CreateIndex(
                name: "IX_Subscriptions_ProductPlanId",
                table: "Subscriptions",
                column: "ProductPlanId");

            migrationBuilder.CreateIndex(
                name: "IX_Subscriptions_TenantId",
                table: "Subscriptions",
                column: "TenantId");

            migrationBuilder.CreateIndex(
                name: "IX_TenantAddresses_CountryId",
                table: "TenantAddresses",
                column: "CountryId");

            migrationBuilder.CreateIndex(
                name: "IX_TenantAddresses_StateId",
                table: "TenantAddresses",
                column: "StateId");

            migrationBuilder.CreateIndex(
                name: "IX_TenantAddresses_TenantId",
                table: "TenantAddresses",
                column: "TenantId");

            migrationBuilder.CreateIndex(
                name: "IX_Tenants_CountryId",
                table: "Tenants",
                column: "CountryId");

            migrationBuilder.CreateIndex(
                name: "IX_Tenants_Slug",
                table: "Tenants",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Tenants_TenantTypeId",
                table: "Tenants",
                column: "TenantTypeId");

            migrationBuilder.CreateIndex(
                name: "IX_TenantTypes_Code",
                table: "TenantTypes",
                column: "Code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_TenantUsers_CountryId",
                table: "TenantUsers",
                column: "CountryId");

            migrationBuilder.CreateIndex(
                name: "IX_TenantUsers_EmployeeId",
                table: "TenantUsers",
                column: "EmployeeId");

            migrationBuilder.CreateIndex(
                name: "IX_TenantUsers_TenantId_UserName",
                table: "TenantUsers",
                columns: new[] { "TenantId", "UserName" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_TenantUsers_TimeZoneId",
                table: "TenantUsers",
                column: "TimeZoneId");

            migrationBuilder.CreateIndex(
                name: "IX_UserAddresses_CountryId",
                table: "UserAddresses",
                column: "CountryId");

            migrationBuilder.CreateIndex(
                name: "IX_UserAddresses_StateId",
                table: "UserAddresses",
                column: "StateId");

            migrationBuilder.CreateIndex(
                name: "IX_UserAddresses_UserId",
                table: "UserAddresses",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_UserAddresses_UserId_IsDefault",
                table: "UserAddresses",
                columns: new[] { "UserId", "IsDefault" });

            migrationBuilder.CreateIndex(
                name: "IX_UserApplications_ProductId",
                table: "UserApplications",
                column: "ProductId");

            migrationBuilder.CreateIndex(
                name: "IX_UserApplications_SubscriptionId",
                table: "UserApplications",
                column: "SubscriptionId");

            migrationBuilder.CreateIndex(
                name: "IX_UserApplications_TenantId_UserId_ProductId",
                table: "UserApplications",
                columns: new[] { "TenantId", "UserId", "ProductId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_UserApplications_UserId",
                table: "UserApplications",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_UserInvites_UserId",
                table: "UserInvites",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_UserNotifications_UserId_IsRead_CreatedAtUtc",
                table: "UserNotifications",
                columns: new[] { "UserId", "IsRead", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_Users_TenantUserId",
                table: "Users",
                column: "TenantUserId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_UserTwoFactorCodes_ChallengeToken",
                table: "UserTwoFactorCodes",
                column: "ChallengeToken",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_UserTwoFactorCodes_UserId_Method_IsUsed",
                table: "UserTwoFactorCodes",
                columns: new[] { "UserId", "Method", "IsUsed" });

            migrationBuilder.CreateIndex(
                name: "IX_Variables_CreatedBy",
                table: "Variables",
                column: "CreatedBy");

            migrationBuilder.CreateIndex(
                name: "IX_Variables_DeviceId_Name",
                table: "Variables",
                columns: new[] { "DeviceId", "Name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatAuditEvents_TenantId_OrganizationGroupId_CreatedAtUtc",
                table: "WorkspaceChatAuditEvents",
                columns: new[] { "TenantId", "OrganizationGroupId", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatAutomations_CreatedByUserId",
                table: "WorkspaceChatAutomations",
                column: "CreatedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatAutomations_OrganizationGroupId_Name",
                table: "WorkspaceChatAutomations",
                columns: new[] { "OrganizationGroupId", "Name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatBlocks_UserId_BlockedUserId",
                table: "WorkspaceChatBlocks",
                columns: new[] { "UserId", "BlockedUserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatBusinessProfiles_OrganizationGroupId",
                table: "WorkspaceChatBusinessProfiles",
                column: "OrganizationGroupId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatBusinessProfiles_UpdatedByUserId",
                table: "WorkspaceChatBusinessProfiles",
                column: "UpdatedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatCallParticipants_UserId",
                table: "WorkspaceChatCallParticipants",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatCallParticipants_WorkspaceChatCallSessionId_ConnectionId",
                table: "WorkspaceChatCallParticipants",
                columns: new[] { "WorkspaceChatCallSessionId", "ConnectionId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatCallSessions_OrganizationGroupId_StartedAtUtc",
                table: "WorkspaceChatCallSessions",
                columns: new[] { "OrganizationGroupId", "StartedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatCloudBackups_OrganizationGroupId_UserId",
                table: "WorkspaceChatCloudBackups",
                columns: new[] { "OrganizationGroupId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatCloudBackups_UserId",
                table: "WorkspaceChatCloudBackups",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatDeviceEncryptionKeys_TenantId_UserId_DeviceKeyId",
                table: "WorkspaceChatDeviceEncryptionKeys",
                columns: new[] { "TenantId", "UserId", "DeviceKeyId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatDeviceEncryptionKeys_UserId",
                table: "WorkspaceChatDeviceEncryptionKeys",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatEncryptedEnvelopes_RecipientUserId",
                table: "WorkspaceChatEncryptedEnvelopes",
                column: "RecipientUserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatEncryptedEnvelopes_WorkspaceChatMessageId_RecipientDeviceKeyId",
                table: "WorkspaceChatEncryptedEnvelopes",
                columns: new[] { "WorkspaceChatMessageId", "RecipientDeviceKeyId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatMessages_DeliveredAtUtc_ScheduledForUtc",
                table: "WorkspaceChatMessages",
                columns: new[] { "DeliveredAtUtc", "ScheduledForUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatMessages_OrganizationGroupId_FileThreadId_FileVersion",
                table: "WorkspaceChatMessages",
                columns: new[] { "OrganizationGroupId", "FileThreadId", "FileVersion" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatMessages_SenderUserId",
                table: "WorkspaceChatMessages",
                column: "SenderUserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatMessages_TenantId_OrganizationGroupId_SentAtUtc",
                table: "WorkspaceChatMessages",
                columns: new[] { "TenantId", "OrganizationGroupId", "SentAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatMessages_TenantId_SenderUserId_ClientMessageId",
                table: "WorkspaceChatMessages",
                columns: new[] { "TenantId", "SenderUserId", "ClientMessageId" },
                unique: true,
                filter: "[ClientMessageId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatPollOptions_WorkspaceChatPollId_SortOrder",
                table: "WorkspaceChatPollOptions",
                columns: new[] { "WorkspaceChatPollId", "SortOrder" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatPolls_WorkspaceChatMessageId",
                table: "WorkspaceChatPolls",
                column: "WorkspaceChatMessageId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatPollVotes_WorkspaceChatPollOptionId_UserId",
                table: "WorkspaceChatPollVotes",
                columns: new[] { "WorkspaceChatPollOptionId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatPreferences_OrganizationGroupId_UserId",
                table: "WorkspaceChatPreferences",
                columns: new[] { "OrganizationGroupId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatPreferences_TenantId",
                table: "WorkspaceChatPreferences",
                column: "TenantId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatPreferences_UserId",
                table: "WorkspaceChatPreferences",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatReactions_UserId",
                table: "WorkspaceChatReactions",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatReactions_WorkspaceChatMessageId_UserId_Emoji",
                table: "WorkspaceChatReactions",
                columns: new[] { "WorkspaceChatMessageId", "UserId", "Emoji" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatReadReceipts_UserId",
                table: "WorkspaceChatReadReceipts",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatReadReceipts_WorkspaceChatMessageId_UserId",
                table: "WorkspaceChatReadReceipts",
                columns: new[] { "WorkspaceChatMessageId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatReports_TenantId_Status_CreatedAtUtc",
                table: "WorkspaceChatReports",
                columns: new[] { "TenantId", "Status", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatStars_UserId",
                table: "WorkspaceChatStars",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatStars_WorkspaceChatMessageId_UserId",
                table: "WorkspaceChatStars",
                columns: new[] { "WorkspaceChatMessageId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatTasks_WorkspaceChatMessageId",
                table: "WorkspaceChatTasks",
                column: "WorkspaceChatMessageId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatWikiPages_OrganizationGroupId_Title",
                table: "WorkspaceChatWikiPages",
                columns: new[] { "OrganizationGroupId", "Title" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WorkspaceChatWikiPages_UpdatedByUserId",
                table: "WorkspaceChatWikiPages",
                column: "UpdatedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspacePushDevices_SessionId",
                table: "WorkspacePushDevices",
                column: "SessionId");

            migrationBuilder.CreateIndex(
                name: "IX_WorkspacePushDevices_UserId_IsActive",
                table: "WorkspacePushDevices",
                columns: new[] { "UserId", "IsActive" });

            migrationBuilder.CreateIndex(
                name: "IX_WorkspacePushDevices_UserId_TokenHash",
                table: "WorkspacePushDevices",
                columns: new[] { "UserId", "TokenHash" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AssignLicenses");

            migrationBuilder.DropTable(
                name: "AuthQrLoginChallenges");

            migrationBuilder.DropTable(
                name: "CareerSubmissions");

            migrationBuilder.DropTable(
                name: "CartItems");

            migrationBuilder.DropTable(
                name: "OrderCancellationRequests");

            migrationBuilder.DropTable(
                name: "OrderItems");

            migrationBuilder.DropTable(
                name: "OrganizationGroupCalls");

            migrationBuilder.DropTable(
                name: "OrganizationGroupMembers");

            migrationBuilder.DropTable(
                name: "PasswordResets");

            migrationBuilder.DropTable(
                name: "PaymentTransactions");

            migrationBuilder.DropTable(
                name: "ProductGroupPlans");

            migrationBuilder.DropTable(
                name: "ProductImages");

            migrationBuilder.DropTable(
                name: "ProductIndividualPlans");

            migrationBuilder.DropTable(
                name: "ProductReviews");

            migrationBuilder.DropTable(
                name: "TenantAddresses");

            migrationBuilder.DropTable(
                name: "UserAddresses");

            migrationBuilder.DropTable(
                name: "UserApplications");

            migrationBuilder.DropTable(
                name: "UserInvites");

            migrationBuilder.DropTable(
                name: "UserNotifications");

            migrationBuilder.DropTable(
                name: "UserTwoFactorCodes");

            migrationBuilder.DropTable(
                name: "Variables");

            migrationBuilder.DropTable(
                name: "WorkspaceChatAuditEvents");

            migrationBuilder.DropTable(
                name: "WorkspaceChatAutomations");

            migrationBuilder.DropTable(
                name: "WorkspaceChatBlocks");

            migrationBuilder.DropTable(
                name: "WorkspaceChatBusinessProfiles");

            migrationBuilder.DropTable(
                name: "WorkspaceChatCallParticipants");

            migrationBuilder.DropTable(
                name: "WorkspaceChatCloudBackups");

            migrationBuilder.DropTable(
                name: "WorkspaceChatDeviceEncryptionKeys");

            migrationBuilder.DropTable(
                name: "WorkspaceChatEncryptedEnvelopes");

            migrationBuilder.DropTable(
                name: "WorkspaceChatPollVotes");

            migrationBuilder.DropTable(
                name: "WorkspaceChatPreferences");

            migrationBuilder.DropTable(
                name: "WorkspaceChatReactions");

            migrationBuilder.DropTable(
                name: "WorkspaceChatReadReceipts");

            migrationBuilder.DropTable(
                name: "WorkspaceChatReports");

            migrationBuilder.DropTable(
                name: "WorkspaceChatStars");

            migrationBuilder.DropTable(
                name: "WorkspaceChatTasks");

            migrationBuilder.DropTable(
                name: "WorkspaceChatWikiPages");

            migrationBuilder.DropTable(
                name: "WorkspacePushDevices");

            migrationBuilder.DropTable(
                name: "Carts");

            migrationBuilder.DropTable(
                name: "Orders");

            migrationBuilder.DropTable(
                name: "Subscriptions");

            migrationBuilder.DropTable(
                name: "Devices");

            migrationBuilder.DropTable(
                name: "WorkspaceChatCallSessions");

            migrationBuilder.DropTable(
                name: "WorkspaceChatPollOptions");

            migrationBuilder.DropTable(
                name: "LoginActivities");

            migrationBuilder.DropTable(
                name: "Products");

            migrationBuilder.DropTable(
                name: "WorkspaceChatPolls");

            migrationBuilder.DropTable(
                name: "ProductSubcategories");

            migrationBuilder.DropTable(
                name: "WorkspaceChatMessages");

            migrationBuilder.DropTable(
                name: "ProductCategories");

            migrationBuilder.DropTable(
                name: "OrganizationGroups");

            migrationBuilder.DropTable(
                name: "TenantUsers");

            migrationBuilder.DropTable(
                name: "Employees");

            migrationBuilder.DropTable(
                name: "Tenants");

            migrationBuilder.DropTable(
                name: "Departments");

            migrationBuilder.DropTable(
                name: "Designations");

            migrationBuilder.DropTable(
                name: "Locations");

            migrationBuilder.DropTable(
                name: "TimeZones");

            migrationBuilder.DropTable(
                name: "Users");

            migrationBuilder.DropTable(
                name: "TenantTypes");

            migrationBuilder.DropTable(
                name: "AddressStates");

            migrationBuilder.DropTable(
                name: "AddressCountries");
        }
    }
}
