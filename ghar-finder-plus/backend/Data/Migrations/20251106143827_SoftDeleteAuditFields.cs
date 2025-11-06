using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GharKhoj.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class SoftDeleteAuditFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Users_Email",
                table: "Users");

            migrationBuilder.DropIndex(
                name: "IX_UserRoles_UserId_Role",
                table: "UserRoles");

            migrationBuilder.DropIndex(
                name: "IX_UsageHistories_PropertyId_ChargeType",
                table: "UsageHistories");

            migrationBuilder.DropIndex(
                name: "IX_UsageHistories_PropertyId_FloorUnitId_ChargeType",
                table: "UsageHistories");

            migrationBuilder.DropIndex(
                name: "IX_UsageHistories_PropertyId_TenantId_ChargeType",
                table: "UsageHistories");

            migrationBuilder.DropIndex(
                name: "IX_TenantLinkRequests_Token",
                table: "TenantLinkRequests");

            migrationBuilder.DropIndex(
                name: "IX_Settings_UserId_Key",
                table: "Settings");

            migrationBuilder.DropIndex(
                name: "IX_SavedProperties_UserId_PropertyId",
                table: "SavedProperties");

            migrationBuilder.DropIndex(
                name: "IX_Roles_Name",
                table: "Roles");

            migrationBuilder.DropIndex(
                name: "IX_RoleFrontendPermissions_RoleId_FrontendMenuId",
                table: "RoleFrontendPermissions");

            migrationBuilder.DropIndex(
                name: "IX_RoleApiPermissions_RoleId_ApiEndpointId",
                table: "RoleApiPermissions");

            migrationBuilder.DropIndex(
                name: "IX_Invoices_InvoiceNumber",
                table: "Invoices");

            migrationBuilder.DropIndex(
                name: "IX_FrontendToEndpointMappings_FrontendMenuId_ApiEndpointId",
                table: "FrontendToEndpointMappings");

            migrationBuilder.DropIndex(
                name: "IX_FrontendMenus_Key",
                table: "FrontendMenus");

            migrationBuilder.DropIndex(
                name: "IX_ApiEndpoints_HttpMethod_RouteTemplate",
                table: "ApiEndpoints");

            migrationBuilder.RenameColumn(
                name: "SavedAt",
                table: "SavedProperties",
                newName: "UpdatedAt");

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "Users",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "Users",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "Users",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "Users",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "Users",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "Users",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "UserRoles",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "UserRoles",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "UserRoles",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "UserRoles",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "UserRoles",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "UserRoles",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "UserRoles",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "UsageHistories",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "UsageHistories",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "UsageHistories",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "UsageHistories",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "UsageHistories",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "UsageHistories",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "CreatedAt",
                table: "Units",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "Units",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "Units",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "Units",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "Units",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "Units",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "Units",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "Units",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "Tenants",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "Tenants",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "Tenants",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "Tenants",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "Tenants",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "Tenants",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "TenantLinkRequests",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "TenantLinkRequests",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "TenantLinkRequests",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "TenantLinkRequests",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "TenantLinkRequests",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "TenantLinkRequests",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "Settings",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "Settings",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "Settings",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "Settings",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "Settings",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "Settings",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "CreatedAt",
                table: "SavedProperties",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "SavedProperties",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "SavedProperties",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "SavedProperties",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "SavedProperties",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "SavedProperties",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "SavedProperties",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "CreatedAt",
                table: "Roles",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "Roles",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "Roles",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "Roles",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "Roles",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "Roles",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "Roles",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "Roles",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "RoleFrontendPermissions",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "RoleFrontendPermissions",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "RoleFrontendPermissions",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "RoleFrontendPermissions",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "RoleFrontendPermissions",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "RoleFrontendPermissions",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "RoleApiPermissions",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "RoleApiPermissions",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "RoleApiPermissions",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "RoleApiPermissions",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "RoleApiPermissions",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "RoleApiPermissions",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "Properties",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "Properties",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "Properties",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "Properties",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "Properties",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "Properties",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "Payments",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "Payments",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "Payments",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "Payments",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "Payments",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "Payments",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "Payments",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "MeterReadings",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "MeterReadings",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "MeterReadings",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "MeterReadings",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "MeterReadings",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "MeterReadings",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "MeterReadings",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "Invoices",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "Invoices",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "Invoices",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "Invoices",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "Invoices",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "Invoices",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "InvoiceItems",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "InvoiceItems",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "InvoiceItems",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "InvoiceItems",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "InvoiceItems",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "InvoiceItems",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "InvoiceItems",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "FrontendToEndpointMappings",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "FrontendToEndpointMappings",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "FrontendToEndpointMappings",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "FrontendToEndpointMappings",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "FrontendToEndpointMappings",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "FrontendToEndpointMappings",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "FrontendToEndpointMappings",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "FrontendMenus",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "FrontendMenus",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "FrontendMenus",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "FrontendMenus",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "FrontendMenus",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "CreatedAt",
                table: "Floors",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "Floors",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "Floors",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "Floors",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "Floors",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "Floors",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "Floors",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "Floors",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "AuditLogs",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "AuditLogs",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "AuditLogs",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "AuditLogs",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "AuditLogs",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "AuditLogs",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "AuditLogs",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CreatedBy",
                table: "ApiEndpoints",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "DeletedBy",
                table: "ApiEndpoints",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "DeletedOn",
                table: "ApiEndpoints",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "ApiEndpoints",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "UpdatedBy",
                table: "ApiEndpoints",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Users_Email",
                table: "Users",
                column: "Email",
                unique: true,
                filter: "\"IsDeleted\" = false");

            migrationBuilder.CreateIndex(
                name: "IX_UserRoles_UserId_Role",
                table: "UserRoles",
                columns: new[] { "UserId", "Role" },
                unique: true,
                filter: "\"IsDeleted\" = false");

            migrationBuilder.CreateIndex(
                name: "IX_UsageHistories_PropertyId_ChargeType",
                table: "UsageHistories",
                columns: new[] { "PropertyId", "ChargeType" },
                unique: true,
                filter: "\"IsActive\" = true AND \"IsDeleted\" = false AND \"TenantId\" IS NULL AND \"FloorUnitId\" IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_UsageHistories_PropertyId_FloorUnitId_ChargeType",
                table: "UsageHistories",
                columns: new[] { "PropertyId", "FloorUnitId", "ChargeType" },
                unique: true,
                filter: "\"IsActive\" = true AND \"IsDeleted\" = false AND \"TenantId\" IS NULL AND \"FloorUnitId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_UsageHistories_PropertyId_TenantId_ChargeType",
                table: "UsageHistories",
                columns: new[] { "PropertyId", "TenantId", "ChargeType" },
                unique: true,
                filter: "\"IsActive\" = true AND \"IsDeleted\" = false AND \"TenantId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_TenantLinkRequests_Token",
                table: "TenantLinkRequests",
                column: "Token",
                unique: true,
                filter: "\"IsDeleted\" = false");

            migrationBuilder.CreateIndex(
                name: "IX_Settings_UserId_Key",
                table: "Settings",
                columns: new[] { "UserId", "Key" },
                unique: true,
                filter: "\"IsDeleted\" = false");

            migrationBuilder.CreateIndex(
                name: "IX_SavedProperties_UserId_PropertyId",
                table: "SavedProperties",
                columns: new[] { "UserId", "PropertyId" },
                unique: true,
                filter: "\"IsDeleted\" = false");

            migrationBuilder.CreateIndex(
                name: "IX_Roles_Name",
                table: "Roles",
                column: "Name",
                unique: true,
                filter: "\"IsDeleted\" = false");

            migrationBuilder.CreateIndex(
                name: "IX_RoleFrontendPermissions_RoleId_FrontendMenuId",
                table: "RoleFrontendPermissions",
                columns: new[] { "RoleId", "FrontendMenuId" },
                unique: true,
                filter: "\"IsDeleted\" = false");

            migrationBuilder.CreateIndex(
                name: "IX_RoleApiPermissions_RoleId_ApiEndpointId",
                table: "RoleApiPermissions",
                columns: new[] { "RoleId", "ApiEndpointId" },
                unique: true,
                filter: "\"IsDeleted\" = false");

            migrationBuilder.CreateIndex(
                name: "IX_Invoices_InvoiceNumber",
                table: "Invoices",
                column: "InvoiceNumber",
                unique: true,
                filter: "\"IsDeleted\" = false");

            migrationBuilder.CreateIndex(
                name: "IX_FrontendToEndpointMappings_FrontendMenuId_ApiEndpointId",
                table: "FrontendToEndpointMappings",
                columns: new[] { "FrontendMenuId", "ApiEndpointId" },
                unique: true,
                filter: "\"IsDeleted\" = false");

            migrationBuilder.CreateIndex(
                name: "IX_FrontendMenus_Key",
                table: "FrontendMenus",
                column: "Key",
                unique: true,
                filter: "\"IsDeleted\" = false");

            migrationBuilder.CreateIndex(
                name: "IX_ApiEndpoints_HttpMethod_RouteTemplate",
                table: "ApiEndpoints",
                columns: new[] { "HttpMethod", "RouteTemplate" },
                unique: true,
                filter: "\"IsDeleted\" = false");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Users_Email",
                table: "Users");

            migrationBuilder.DropIndex(
                name: "IX_UserRoles_UserId_Role",
                table: "UserRoles");

            migrationBuilder.DropIndex(
                name: "IX_UsageHistories_PropertyId_ChargeType",
                table: "UsageHistories");

            migrationBuilder.DropIndex(
                name: "IX_UsageHistories_PropertyId_FloorUnitId_ChargeType",
                table: "UsageHistories");

            migrationBuilder.DropIndex(
                name: "IX_UsageHistories_PropertyId_TenantId_ChargeType",
                table: "UsageHistories");

            migrationBuilder.DropIndex(
                name: "IX_TenantLinkRequests_Token",
                table: "TenantLinkRequests");

            migrationBuilder.DropIndex(
                name: "IX_Settings_UserId_Key",
                table: "Settings");

            migrationBuilder.DropIndex(
                name: "IX_SavedProperties_UserId_PropertyId",
                table: "SavedProperties");

            migrationBuilder.DropIndex(
                name: "IX_Roles_Name",
                table: "Roles");

            migrationBuilder.DropIndex(
                name: "IX_RoleFrontendPermissions_RoleId_FrontendMenuId",
                table: "RoleFrontendPermissions");

            migrationBuilder.DropIndex(
                name: "IX_RoleApiPermissions_RoleId_ApiEndpointId",
                table: "RoleApiPermissions");

            migrationBuilder.DropIndex(
                name: "IX_Invoices_InvoiceNumber",
                table: "Invoices");

            migrationBuilder.DropIndex(
                name: "IX_FrontendToEndpointMappings_FrontendMenuId_ApiEndpointId",
                table: "FrontendToEndpointMappings");

            migrationBuilder.DropIndex(
                name: "IX_FrontendMenus_Key",
                table: "FrontendMenus");

            migrationBuilder.DropIndex(
                name: "IX_ApiEndpoints_HttpMethod_RouteTemplate",
                table: "ApiEndpoints");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "UserRoles");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "UserRoles");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "UserRoles");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "UserRoles");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "UserRoles");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "UserRoles");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "UserRoles");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "UsageHistories");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "UsageHistories");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "UsageHistories");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "UsageHistories");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "UsageHistories");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "UsageHistories");

            migrationBuilder.DropColumn(
                name: "CreatedAt",
                table: "Units");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "Units");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "Units");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "Units");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "Units");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "Units");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "Units");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "Units");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "Tenants");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "Tenants");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "Tenants");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "Tenants");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "Tenants");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "Tenants");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "TenantLinkRequests");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "TenantLinkRequests");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "TenantLinkRequests");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "TenantLinkRequests");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "TenantLinkRequests");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "TenantLinkRequests");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "Settings");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "Settings");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "Settings");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "Settings");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "Settings");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "Settings");

            migrationBuilder.DropColumn(
                name: "CreatedAt",
                table: "SavedProperties");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "SavedProperties");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "SavedProperties");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "SavedProperties");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "SavedProperties");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "SavedProperties");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "SavedProperties");

            migrationBuilder.DropColumn(
                name: "CreatedAt",
                table: "Roles");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "Roles");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "Roles");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "Roles");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "Roles");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "Roles");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "Roles");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "Roles");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "RoleFrontendPermissions");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "RoleFrontendPermissions");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "RoleFrontendPermissions");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "RoleFrontendPermissions");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "RoleFrontendPermissions");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "RoleFrontendPermissions");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "RoleApiPermissions");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "RoleApiPermissions");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "RoleApiPermissions");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "RoleApiPermissions");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "RoleApiPermissions");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "RoleApiPermissions");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "Properties");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "MeterReadings");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "MeterReadings");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "MeterReadings");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "MeterReadings");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "MeterReadings");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "MeterReadings");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "MeterReadings");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "Invoices");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "Invoices");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "Invoices");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "Invoices");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "Invoices");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "Invoices");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "InvoiceItems");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "InvoiceItems");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "InvoiceItems");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "InvoiceItems");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "InvoiceItems");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "InvoiceItems");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "InvoiceItems");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "FrontendToEndpointMappings");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "FrontendToEndpointMappings");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "FrontendToEndpointMappings");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "FrontendToEndpointMappings");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "FrontendToEndpointMappings");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "FrontendToEndpointMappings");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "FrontendToEndpointMappings");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "FrontendMenus");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "FrontendMenus");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "FrontendMenus");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "FrontendMenus");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "FrontendMenus");

            migrationBuilder.DropColumn(
                name: "CreatedAt",
                table: "Floors");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "Floors");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "Floors");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "Floors");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "Floors");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "Floors");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "Floors");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "Floors");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "AuditLogs");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "AuditLogs");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "AuditLogs");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "AuditLogs");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "AuditLogs");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "AuditLogs");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "AuditLogs");

            migrationBuilder.DropColumn(
                name: "CreatedBy",
                table: "ApiEndpoints");

            migrationBuilder.DropColumn(
                name: "DeletedBy",
                table: "ApiEndpoints");

            migrationBuilder.DropColumn(
                name: "DeletedOn",
                table: "ApiEndpoints");

            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "ApiEndpoints");

            migrationBuilder.DropColumn(
                name: "UpdatedBy",
                table: "ApiEndpoints");

            migrationBuilder.RenameColumn(
                name: "UpdatedAt",
                table: "SavedProperties",
                newName: "SavedAt");

            migrationBuilder.CreateIndex(
                name: "IX_Users_Email",
                table: "Users",
                column: "Email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_UserRoles_UserId_Role",
                table: "UserRoles",
                columns: new[] { "UserId", "Role" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_UsageHistories_PropertyId_ChargeType",
                table: "UsageHistories",
                columns: new[] { "PropertyId", "ChargeType" },
                unique: true,
                filter: "\"IsActive\" = true AND \"TenantId\" IS NULL AND \"FloorUnitId\" IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_UsageHistories_PropertyId_FloorUnitId_ChargeType",
                table: "UsageHistories",
                columns: new[] { "PropertyId", "FloorUnitId", "ChargeType" },
                unique: true,
                filter: "\"IsActive\" = true AND \"TenantId\" IS NULL AND \"FloorUnitId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_UsageHistories_PropertyId_TenantId_ChargeType",
                table: "UsageHistories",
                columns: new[] { "PropertyId", "TenantId", "ChargeType" },
                unique: true,
                filter: "\"IsActive\" = true AND \"TenantId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_TenantLinkRequests_Token",
                table: "TenantLinkRequests",
                column: "Token",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Settings_UserId_Key",
                table: "Settings",
                columns: new[] { "UserId", "Key" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SavedProperties_UserId_PropertyId",
                table: "SavedProperties",
                columns: new[] { "UserId", "PropertyId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Roles_Name",
                table: "Roles",
                column: "Name",
                unique: true);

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
                name: "IX_Invoices_InvoiceNumber",
                table: "Invoices",
                column: "InvoiceNumber",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FrontendToEndpointMappings_FrontendMenuId_ApiEndpointId",
                table: "FrontendToEndpointMappings",
                columns: new[] { "FrontendMenuId", "ApiEndpointId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FrontendMenus_Key",
                table: "FrontendMenus",
                column: "Key",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ApiEndpoints_HttpMethod_RouteTemplate",
                table: "ApiEndpoints",
                columns: new[] { "HttpMethod", "RouteTemplate" },
                unique: true);
        }
    }
}
