using GharKhoj.Api.Data;
using GharKhoj.Api.Filters;
using GharKhoj.Api.Middleware;
using GharKhoj.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Serilog;
using System.Text;
using System.Reflection;
using FluentValidation;
using FluentValidation.AspNetCore;
using System.Text.Json;

// Configure Serilog
Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .WriteTo.File("logs/log-.txt", rollingInterval: RollingInterval.Day)
    .CreateLogger();

var builder = WebApplication.CreateBuilder(args);

// Use Serilog
builder.Host.UseSerilog();

// Add services to the container.
// Add controllers with filters
builder.Services.AddControllers(options =>
{
    options.Filters.Add<GlobalExceptionFilter>();
    options.Filters.Add<ValidationFilter>();
});

// Add application caching (backed by IMemoryCache for now, swappable to Redis later)
builder.Services.AddMemoryCache();
builder.Services.AddSingleton<ICacheService, MemoryCacheService>();

// Add background services
builder.Services.AddHostedService<BackgroundCleanupService>();

// Configure Entity Framework with PostgreSQL
builder.Services.AddDbContext<GharKhojDbContext>(options =>
{
    var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
    options.UseNpgsql(connectionString);
});

// Configure JWT Authentication
var jwtSettings = builder.Configuration.GetSection("JwtSettings");
var secretKey = jwtSettings["SecretKey"] ?? throw new InvalidOperationException("JWT SecretKey is not configured");

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey)),
        ClockSkew = TimeSpan.Zero
    };
});

// Configure Authorization
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminOnly", policy => policy.RequireRole("Admin", "SuperAdmin"));
    options.AddPolicy("LandlordOrAdmin", policy => policy.RequireRole("Admin", "SuperAdmin", "Landlord"));
    options.AddPolicy("TenantOrAdmin", policy => policy.RequireRole("Admin", "SuperAdmin", "Tenant"));
});

// Add AutoMapper
builder.Services.AddAutoMapper(typeof(Program));

// Add FluentValidation
builder.Services.AddFluentValidationAutoValidation();
builder.Services.AddValidatorsFromAssemblyContaining<Program>();

// Add Authentication Service
builder.Services.AddScoped<IAuthService, AuthService>();

// Add Audit Service
builder.Services.AddScoped<IAuditService, AuditService>();

// Add Email Service
builder.Services.AddScoped<IEmailService, EmailService>();

// Add SMS Service
builder.Services.AddHttpClient<ISmsService, SmsService>();
builder.Services.AddScoped<ISmsService, SmsService>();

// Add Settings Service
builder.Services.AddScoped<ISettingsService, SettingsService>();

// Add File Upload Service
builder.Services.AddScoped<IFileUploadService, FileUploadService>();

// Add User Service
builder.Services.AddScoped<IUserService, UserService>();

// Add Tenant Service
builder.Services.AddScoped<ITenantService, TenantService>();

// Add Property Service
builder.Services.AddScoped<IPropertyService, PropertyService>();

// Add Homepage Service
builder.Services.AddScoped<IHomepageService, HomepageService>();

// Add Tenant Link Service
builder.Services.AddScoped<ITenantLinkService, TenantLinkService>();

// Add Invoice Service
builder.Services.AddScoped<IInvoiceService, InvoiceService>();

// Add Payment Service
builder.Services.AddScoped<IPaymentService, PaymentService>();

// Add Usage History Service
builder.Services.AddScoped<IUsageHistoryService, UsageHistoryService>();

// Register Meter Reading Service
builder.Services.AddScoped<IMeterReadingService, MeterReadingService>();
// Register Frontend Menu Service
builder.Services.AddScoped<IFrontendMenuService, FrontendMenuService>();
// Register Role Service
builder.Services.AddSingleton<IRoleService, RoleService>();

// Register Role Management Service
builder.Services.AddScoped<IRoleManagementService, RoleManagementService>();

// Register Navigation Service
builder.Services.AddScoped<INavigationService, NavigationService>();

// Add Saved Property Service
builder.Services.AddScoped<ISavedPropertyService, SavedPropertyService>();

// Permissions: discovery and seeding services
builder.Services.AddScoped<IEndpointDiscoveryService, EndpointDiscoveryService>();
builder.Services.AddScoped<ISuperAdminSeeder, SuperAdminSeeder>();
builder.Services.AddScoped<ISyncService, SyncService>();

// Configure CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(
                "http://localhost:5173",  // Vite dev server
                "http://localhost:5174",  // Vite dev (alternate)
                "http://localhost:3000",  // React dev server
                "http://localhost:4173",  // Vite preview
                "https://localhost:5173", // HTTPS Vite
                "https://localhost:5174", // HTTPS Vite (alternate)
                "https://localhost:3000", // HTTPS React
                "https://localhost:4173"  // HTTPS Vite preview
              )
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials()
              .SetIsOriginAllowedToAllowWildcardSubdomains();
    });

    // Add a more permissive policy for development
    options.AddPolicy("Development", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo 
    { 
        Title = "GharKhoj API", 
        Version = "v1.0.0",
        Description = "A comprehensive Property Management System API for managing properties, tenants, invoices, and payments.",
        Contact = new OpenApiContact
        {
            Name = "GharKhoj Support",
            Email = "support@gharkhoj.com"
        },
        License = new OpenApiLicense
        {
            Name = "MIT License",
            Url = new Uri("https://opensource.org/licenses/MIT")
        }
    });
    
    // Include XML comments for better documentation
    var xmlFile = $"{System.Reflection.Assembly.GetExecutingAssembly().GetName().Name}.xml";
    var xmlPath = Path.Combine(AppContext.BaseDirectory, xmlFile);
    if (File.Exists(xmlPath))
    {
        c.IncludeXmlComments(xmlPath);
    }
    
    // Configure JWT authentication in Swagger
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = @"JWT Authorization header using the Bearer scheme. 
                      Enter 'Bearer' [space] and then your token in the text input below.
                      Example: 'Bearer 12345abcdef'",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer",
        BearerFormat = "JWT"
    });
    
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                },
                Scheme = "oauth2",
                Name = "Bearer",
                In = ParameterLocation.Header
            },
            new List<string>()
        }
    });
    
    // Add operation filters for better documentation
    c.EnableAnnotations();
    c.OrderActionsBy(apiDesc => $"{apiDesc.ActionDescriptor.RouteValues["controller"]}_{apiDesc.HttpMethod}");
});

var app = builder.Build();

// Read test-friendly flag to optionally skip heavy startup tasks like EF migrations and seeding
var skipStartupTasks = builder.Configuration.GetValue<bool>("SkipStartupTasks");

// Load dynamic allowed roles from settings and merge into role service
try
{
    using var scope = app.Services.CreateScope();
    var settings = scope.ServiceProvider.GetRequiredService<ISettingsService>();
    var roleService = scope.ServiceProvider.GetRequiredService<IRoleService>();
    var extrasJson = settings.GetSettingAsync("roles.allowed", "System").GetAwaiter().GetResult();
    if (!string.IsNullOrEmpty(extrasJson))
    {
        var extras = JsonSerializer.Deserialize<List<string>>(extrasJson) ?? new List<string>();
        foreach (var r in extras)
        {
            if (!string.IsNullOrWhiteSpace(r))
                roleService.AddAllowedRole(r.Trim());
        }
    }
}
catch (Exception ex)
{
    var logger = app.Services.GetRequiredService<ILoggerFactory>().CreateLogger("Startup");
    logger.LogError(ex, "Failed to load dynamic allowed roles");
}

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "GharKhoj API V1");
    });
}

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

// Enable static files for serving uploaded images
app.UseStaticFiles();

// Use CORS - choose policy based on environment
if (app.Environment.IsDevelopment())
{
    app.UseCors("Development");
}
else
{
    app.UseCors("AllowFrontend");
}

// Add security headers middleware (should be early in pipeline)
app.UseMiddleware<SecurityHeadersMiddleware>();

// Add rate limiting middleware (before authentication)
app.UseMiddleware<RateLimitingMiddleware>();

app.UseAuthentication();

// Use audit middleware for comprehensive logging
if (!skipStartupTasks)
{
    app.UseMiddleware<AuditMiddleware>();
}

// Use custom JWT middleware for additional token processing
if (!skipStartupTasks)
{
    app.UseJwtMiddleware();
}

// Enforce dynamic permissions (feature-flagged via settings)
if (!skipStartupTasks)
{
    app.UseMiddleware<PermissionAuthorizationMiddleware>();
}

app.UseAuthorization();

app.MapControllers();

// Health check endpoint
app.MapGet("/health", () => Results.Ok(new { status = "healthy", timestamp = DateTime.UtcNow }))
    .WithName("HealthCheck")
    .WithOpenApi();

// Apply pending EF Core migrations at startup unless explicitly skipped (e.g., in tests)
if (!skipStartupTasks)
{
    using (var scope = app.Services.CreateScope())
    {
        var context = scope.ServiceProvider.GetRequiredService<GharKhojDbContext>();
        context.Database.Migrate();
        Log.Information("Applied pending database migrations");

        // After migrations, sync endpoints and ensure SuperAdmin has full access
        var discovery = scope.ServiceProvider.GetRequiredService<IEndpointDiscoveryService>();
        await discovery.SyncEndpointsAsync();

        var superSeeder = scope.ServiceProvider.GetRequiredService<ISuperAdminSeeder>();
        await superSeeder.SeedAsync();
    }
}

// Seed database in development environment
if (app.Environment.IsDevelopment() && !skipStartupTasks)
{
    using (var scope = app.Services.CreateScope())
    {
        var context = scope.ServiceProvider.GetRequiredService<GharKhojDbContext>();
        var seeder = new DbSeeder(context);
        await seeder.SeedAsync();
        Log.Information("Database seeding completed");
    }
}

try
{
    Log.Information("Starting GharKhoj API");
    app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "Application terminated unexpectedly");
}
finally
{
    Log.CloseAndFlush();
}

// Make Program accessible to test host for WebApplicationFactory
public partial class Program { }
