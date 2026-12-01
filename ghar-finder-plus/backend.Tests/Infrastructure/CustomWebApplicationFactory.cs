using System.Linq;
using System.Collections.Generic;
using GharKhoj.Api.Services;
using GharKhoj.Api.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace Backend.Tests.Infrastructure
{
    // Custom test factory to override authentication and inject a controllable test double for IRoleManagementService
    public class CustomWebApplicationFactory : WebApplicationFactory<Program>
    {
        public TestRoleManagementService RoleServiceStub { get; } = new TestRoleManagementService();

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Testing");

            // Inject test-friendly configuration to skip heavy startup tasks like migrations/seeding
            builder.ConfigureAppConfiguration((context, configBuilder) =>
            {
                var overrides = new Dictionary<string, string>
                {
                    { "SkipStartupTasks", "true" },
                    { "ConnectionStrings:DefaultConnection", "Host=localhost;Database=TestDb;Username=test;Password=test" }
                };
                configBuilder.AddInMemoryCollection(overrides);
            });

            builder.ConfigureServices(services =>
            {
                // Replace the real IRoleManagementService with our stub
                var existing = services.FirstOrDefault(d => d.ServiceType == typeof(IRoleManagementService));
                if (existing != null)
                {
                    services.Remove(existing);
                }
                services.AddSingleton<IRoleManagementService>(RoleServiceStub);

                // Swap out DbContext with InMemory database for tests
                var dbDescriptor = services.FirstOrDefault(d => d.ServiceType == typeof(DbContextOptions<GharKhojDbContext>));
                if (dbDescriptor != null)
                {
                    services.Remove(dbDescriptor);
                }
                services.AddDbContext<GharKhojDbContext>(options =>
                {
                    options.UseInMemoryDatabase("GharKhojTestDb");
                });

                // Override authentication with a permissive test scheme
                services.AddAuthentication(options =>
                {
                    options.DefaultAuthenticateScheme = "Test";
                    options.DefaultChallengeScheme = "Test";
                })
                .AddScheme<AuthenticationSchemeOptions, TestAuthHandler>("Test", _ => { });
            });
        }
    }
}