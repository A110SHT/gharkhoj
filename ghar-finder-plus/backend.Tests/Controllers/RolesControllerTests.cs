using System;
using System.Collections.Generic;
using System.Net;
using System.Threading.Tasks;
using System.Net.Http.Json;
using Backend.Tests.Infrastructure;
using FluentAssertions;
using GharKhoj.Api.DTOs;
using GharKhoj.Api.Utilities;
using Xunit;

namespace Backend.Tests.Controllers
{
    public class RolesControllerTests : IClassFixture<CustomWebApplicationFactory>
    {
        private readonly CustomWebApplicationFactory _factory;

        public RolesControllerTests(CustomWebApplicationFactory factory)
        {
            _factory = factory;
        }

        [Fact]
        public async Task SetPublicFlag_Returns200_AndPassesParams()
        {
            // Arrange
            _factory.RoleServiceStub.SetPublicFlagHandler = (role, isPublic) =>
                Task.FromResult(Result<object>.Ok(new { role, isPublic }));

            var client = _factory.CreateClient();

            // Act
            var resp = await client.PutAsJsonAsync("/api/Roles/public/Admin", new RolePublicUpdateDto { IsPublic = true });

            // Assert
            resp.StatusCode.Should().Be(HttpStatusCode.OK);
            _factory.RoleServiceStub.LastRole.Should().Be("Admin");
            _factory.RoleServiceStub.LastIsAllowed.Should().BeTrue();
        }

        [Fact]
        public async Task RenameRole_Returns200_AndPassesDto()
        {
            // Arrange
            var dto = new RoleRenameDto { OldName = "Old", NewName = "New" };
            _factory.RoleServiceStub.RenameRoleHandler = d =>
                Task.FromResult(Result<object>.Ok(new { d.OldName, d.NewName }));
            var client = _factory.CreateClient();

            // Act
            var resp = await client.PutAsJsonAsync("/api/Roles/rename", dto);

            // Assert
            resp.StatusCode.Should().Be(HttpStatusCode.OK);
            _factory.RoleServiceStub.LastRenameDto!.OldName.Should().Be("Old");
            _factory.RoleServiceStub.LastRenameDto!.NewName.Should().Be("New");
        }

        [Fact]
        public async Task SetFrontendPermissionForRole_Returns200_AndPassesParams()
        {
            // Arrange
            var menuId = Guid.NewGuid();
            _factory.RoleServiceStub.SetFrontendPermissionHandler = (role, id, allowed) =>
                Task.FromResult(Result<object>.Ok(new { role, id, allowed }));
            var client = _factory.CreateClient();

            // Act
            var resp = await client.PostAsJsonAsync($"/api/Roles/Admin/frontend-permissions/{menuId}", new { IsAllowed = true });

            // Assert
            resp.StatusCode.Should().Be(HttpStatusCode.OK);
            _factory.RoleServiceStub.LastRole.Should().Be("Admin");
            _factory.RoleServiceStub.LastMenuId.Should().Be(menuId);
            _factory.RoleServiceStub.LastIsAllowed.Should().BeTrue();
        }

        [Fact]
        public async Task GetRoleApiPermissions_Returns200_AndCapturesQuery()
        {
            // Arrange
            _factory.RoleServiceStub.GetRoleApiPermissionsHandler = (role, search) =>
                Task.FromResult(Result<object>.Ok(new { role, search, items = Array.Empty<object>() }));
            var client = _factory.CreateClient();

            // Act
            var resp = await client.GetAsync("/api/Roles/api-permissions?role=Admin&search=users");

            // Assert
            resp.StatusCode.Should().Be(HttpStatusCode.OK);
            _factory.RoleServiceStub.LastApiPermissionQuery.role.Should().Be("Admin");
            _factory.RoleServiceStub.LastApiPermissionQuery.search.Should().Be("users");
        }

        [Fact]
        public async Task GetFrontendMenuIdsByRole_Returns200()
        {
            // Arrange
            var ids = new[] { Guid.NewGuid(), Guid.NewGuid() };
            _factory.RoleServiceStub.GetFrontendMenuIdsHandler = role =>
                Task.FromResult(Result<object>.Ok(ids));
            var client = _factory.CreateClient();

            // Act
            var resp = await client.GetAsync("/api/Roles/Admin/frontend-permissions/ids");

            // Assert
            resp.StatusCode.Should().Be(HttpStatusCode.OK);
            var body = await resp.Content.ReadFromJsonAsync<Guid[]>();
            body.Should().Equal(ids);
            _factory.RoleServiceStub.LastRole.Should().Be("Admin");
        }

        [Fact]
        public async Task GetFrontendMenuIdsByRole_EmptyRole_Returns400()
        {
            // Arrange
            var client = _factory.CreateClient();

            // Act
            var resp = await client.GetAsync("/api/Roles/%20/frontend-permissions/ids");

            // Assert
            resp.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        }
        [Fact]
        public async Task GetAllowedRoles_Returns200AndPayload()
        {
            // Arrange
            var expected = new[] { "Admin", "Tenant" };
            _factory.RoleServiceStub.GetAllowedRolesHandler = publicOnly =>
                Task.FromResult(Result<object>.Ok(expected));

            var client = _factory.CreateClient();

            // Act
            var resp = await client.GetAsync("/api/Roles");

            // Assert
            resp.StatusCode.Should().Be(HttpStatusCode.OK);
            var body = await resp.Content.ReadFromJsonAsync<string[]>();
            body.Should().Equal(expected);
            _factory.RoleServiceStub.LastPublicOnly.Should().BeFalse();
        }

        [Fact]
        public async Task GetAllowedRoles_PublicOnlyTrue_PassesFlagToService()
        {
            // Arrange
            _factory.RoleServiceStub.GetAllowedRolesHandler = publicOnly =>
                Task.FromResult(Result<object>.Ok(Array.Empty<string>()));
            var client = _factory.CreateClient();

            // Act
            var resp = await client.GetAsync("/api/Roles?publicOnly=true");

            // Assert
            resp.StatusCode.Should().Be(HttpStatusCode.OK);
            _factory.RoleServiceStub.LastPublicOnly.Should().BeTrue();
        }

        [Fact]
        public async Task GetPublicRoles_Returns200()
        {
            // Arrange
            var expected = new[] { "Tenant" };
            _factory.RoleServiceStub.GetPublicRolesHandler = () =>
                Task.FromResult(Result<object>.Ok(expected));
            var client = _factory.CreateClient();

            // Act
            var resp = await client.GetAsync("/api/Roles/public");

            // Assert
            resp.StatusCode.Should().Be(HttpStatusCode.OK);
            var body = await resp.Content.ReadFromJsonAsync<string[]>();
            body.Should().Equal(expected);
        }

        [Fact]
        public async Task AddRole_Authorized_Returns200()
        {
            // Arrange
            var dto = new RoleCreateDto { Role = "CustomRole", IsPubliclyRegisterable = true };
            _factory.RoleServiceStub.AddAllowedRoleHandler = d =>
                Task.FromResult(Result<object>.Ok(new { added = d.Role }));
            var client = _factory.CreateClient();

            // Act
            var resp = await client.PostAsJsonAsync("/api/Roles", dto);

            // Assert
            resp.StatusCode.Should().Be(HttpStatusCode.OK);
            _factory.RoleServiceStub.LastCreateDto!.Role.Should().Be("CustomRole");
        }

        [Fact]
        public async Task RemoveRole_NotFound_Returns404WithError()
        {
            // Arrange
            _factory.RoleServiceStub.RemoveRoleHandler = role =>
                Task.FromResult(Result<object>.Fail("Role not found", 404));
            var client = _factory.CreateClient();

            // Act
            var resp = await client.DeleteAsync("/api/Roles/UnknownRole");

            // Assert
            resp.StatusCode.Should().Be(HttpStatusCode.NotFound);
            var json = await resp.Content.ReadFromJsonAsync<Dictionary<string, string>>();
            json.Should().NotBeNull();
            json!["error"].Should().Be("Role not found");
        }

        [Fact]
        public async Task GetFrontendMenuPathsByRole_EmptyRole_Returns400()
        {
            // Arrange
            var client = _factory.CreateClient();

            // Act
            var resp = await client.GetAsync("/api/Roles/%20/frontend-permissions");

            // Assert
            resp.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        }

        [Fact]
        public async Task GetFrontendMenuPathsByRole_ValidRole_Returns200()
        {
            // Arrange
            _factory.RoleServiceStub.GetFrontendMenuPathsHandler = role =>
                Task.FromResult(Result<object>.Ok(new[] { "/dashboard", "/reports" }));
            var client = _factory.CreateClient();

            // Act
            var resp = await client.GetAsync("/api/Roles/Admin/frontend-permissions");

            // Assert
            resp.StatusCode.Should().Be(HttpStatusCode.OK);
            var paths = await resp.Content.ReadFromJsonAsync<string[]>();
            paths.Should().Equal(new[] { "/dashboard", "/reports" });
            _factory.RoleServiceStub.LastRole.Should().Be("Admin");
        }
    }
}