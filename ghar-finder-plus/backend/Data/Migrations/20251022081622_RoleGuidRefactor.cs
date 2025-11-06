using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GharKhoj.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class RoleGuidRefactor : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_RoleFrontendPermissions_Role_FrontendMenuId",
                table: "RoleFrontendPermissions");

            migrationBuilder.DropIndex(
                name: "IX_RoleApiPermissions_Role_ApiEndpointId",
                table: "RoleApiPermissions");

            migrationBuilder.DropColumn(
                name: "Role",
                table: "RoleFrontendPermissions");

            migrationBuilder.DropColumn(
                name: "Role",
                table: "RoleApiPermissions");

            migrationBuilder.AddColumn<Guid>(
                name: "RoleId",
                table: "RoleFrontendPermissions",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<Guid>(
                name: "RoleId",
                table: "RoleApiPermissions",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.CreateTable(
                name: "Roles",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Description = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Roles", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_RoleFrontendPermissions_RoleId_FrontendMenuId",
                table: "RoleFrontendPermissions",
                columns: new[] { "RoleId", "FrontendMenuId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_RoleApiPermissions_RoleId_ApiEndpointId",
                table: "RoleApiPermissions",
                columns: new[] { "RoleId", "ApiEndpointId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Roles_Name",
                table: "Roles",
                column: "Name",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_RoleApiPermissions_Roles_RoleId",
                table: "RoleApiPermissions",
                column: "RoleId",
                principalTable: "Roles",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_RoleFrontendPermissions_Roles_RoleId",
                table: "RoleFrontendPermissions",
                column: "RoleId",
                principalTable: "Roles",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_RoleApiPermissions_Roles_RoleId",
                table: "RoleApiPermissions");

            migrationBuilder.DropForeignKey(
                name: "FK_RoleFrontendPermissions_Roles_RoleId",
                table: "RoleFrontendPermissions");

            migrationBuilder.DropTable(
                name: "Roles");

            migrationBuilder.DropIndex(
                name: "IX_RoleFrontendPermissions_RoleId_FrontendMenuId",
                table: "RoleFrontendPermissions");

            migrationBuilder.DropIndex(
                name: "IX_RoleApiPermissions_RoleId_ApiEndpointId",
                table: "RoleApiPermissions");

            migrationBuilder.DropColumn(
                name: "RoleId",
                table: "RoleFrontendPermissions");

            migrationBuilder.DropColumn(
                name: "RoleId",
                table: "RoleApiPermissions");

            migrationBuilder.AddColumn<string>(
                name: "Role",
                table: "RoleFrontendPermissions",
                type: "character varying(64)",
                maxLength: 64,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Role",
                table: "RoleApiPermissions",
                type: "character varying(64)",
                maxLength: 64,
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateIndex(
                name: "IX_RoleFrontendPermissions_Role_FrontendMenuId",
                table: "RoleFrontendPermissions",
                columns: new[] { "Role", "FrontendMenuId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_RoleApiPermissions_Role_ApiEndpointId",
                table: "RoleApiPermissions",
                columns: new[] { "Role", "ApiEndpointId" },
                unique: true);
        }
    }
}
