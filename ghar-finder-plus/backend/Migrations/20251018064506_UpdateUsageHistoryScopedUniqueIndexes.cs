using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GharKhoj.Api.Migrations
{
    /// <inheritdoc />
    public partial class UpdateUsageHistoryScopedUniqueIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_UsageHistories_PropertyId_TenantId_ChargeType",
                table: "UsageHistories");

            migrationBuilder.AlterColumn<Guid>(
                name: "TenantId",
                table: "UsageHistories",
                type: "uuid",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uuid");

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
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_UsageHistories_PropertyId_ChargeType",
                table: "UsageHistories");

            migrationBuilder.DropIndex(
                name: "IX_UsageHistories_PropertyId_FloorUnitId_ChargeType",
                table: "UsageHistories");

            migrationBuilder.DropIndex(
                name: "IX_UsageHistories_PropertyId_TenantId_ChargeType",
                table: "UsageHistories");

            migrationBuilder.AlterColumn<Guid>(
                name: "TenantId",
                table: "UsageHistories",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_UsageHistories_PropertyId_TenantId_ChargeType",
                table: "UsageHistories",
                columns: new[] { "PropertyId", "TenantId", "ChargeType" },
                unique: true,
                filter: "\"IsActive\" = true");
        }
    }
}
