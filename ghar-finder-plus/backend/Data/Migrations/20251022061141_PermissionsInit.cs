using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GharKhoj.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class PermissionsInit : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ApiEndpoints",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Controller = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: true),
                    Action = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: true),
                    HttpMethod = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    RouteTemplate = table.Column<string>(type: "character varying(512)", maxLength: 512, nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ApiEndpoints", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "FrontendMenus",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Key = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: false),
                    DisplayName = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    Path = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                    Type = table.Column<string>(type: "text", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    SortOrder = table.Column<int>(type: "integer", nullable: false),
                    ParentId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FrontendMenus", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FrontendMenus_FrontendMenus_ParentId",
                        column: x => x.ParentId,
                        principalTable: "FrontendMenus",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "RoleApiPermissions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Role = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    ApiEndpointId = table.Column<Guid>(type: "uuid", nullable: false),
                    IsAllowed = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RoleApiPermissions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_RoleApiPermissions_ApiEndpoints_ApiEndpointId",
                        column: x => x.ApiEndpointId,
                        principalTable: "ApiEndpoints",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "FrontendToEndpointMappings",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    FrontendMenuId = table.Column<Guid>(type: "uuid", nullable: false),
                    ApiEndpointId = table.Column<Guid>(type: "uuid", nullable: false),
                    Requirement = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FrontendToEndpointMappings", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FrontendToEndpointMappings_ApiEndpoints_ApiEndpointId",
                        column: x => x.ApiEndpointId,
                        principalTable: "ApiEndpoints",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_FrontendToEndpointMappings_FrontendMenus_FrontendMenuId",
                        column: x => x.FrontendMenuId,
                        principalTable: "FrontendMenus",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "RoleFrontendPermissions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Role = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    FrontendMenuId = table.Column<Guid>(type: "uuid", nullable: false),
                    IsAllowed = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RoleFrontendPermissions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_RoleFrontendPermissions_FrontendMenus_FrontendMenuId",
                        column: x => x.FrontendMenuId,
                        principalTable: "FrontendMenus",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ApiEndpoints_HttpMethod_RouteTemplate",
                table: "ApiEndpoints",
                columns: new[] { "HttpMethod", "RouteTemplate" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FrontendMenus_Key",
                table: "FrontendMenus",
                column: "Key",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FrontendMenus_ParentId",
                table: "FrontendMenus",
                column: "ParentId");

            migrationBuilder.CreateIndex(
                name: "IX_FrontendToEndpointMappings_ApiEndpointId",
                table: "FrontendToEndpointMappings",
                column: "ApiEndpointId");

            migrationBuilder.CreateIndex(
                name: "IX_FrontendToEndpointMappings_FrontendMenuId_ApiEndpointId",
                table: "FrontendToEndpointMappings",
                columns: new[] { "FrontendMenuId", "ApiEndpointId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_RoleApiPermissions_ApiEndpointId",
                table: "RoleApiPermissions",
                column: "ApiEndpointId");

            migrationBuilder.CreateIndex(
                name: "IX_RoleApiPermissions_Role_ApiEndpointId",
                table: "RoleApiPermissions",
                columns: new[] { "Role", "ApiEndpointId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_RoleFrontendPermissions_FrontendMenuId",
                table: "RoleFrontendPermissions",
                column: "FrontendMenuId");

            migrationBuilder.CreateIndex(
                name: "IX_RoleFrontendPermissions_Role_FrontendMenuId",
                table: "RoleFrontendPermissions",
                columns: new[] { "Role", "FrontendMenuId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "FrontendToEndpointMappings");

            migrationBuilder.DropTable(
                name: "RoleApiPermissions");

            migrationBuilder.DropTable(
                name: "RoleFrontendPermissions");

            migrationBuilder.DropTable(
                name: "ApiEndpoints");

            migrationBuilder.DropTable(
                name: "FrontendMenus");
        }
    }
}
