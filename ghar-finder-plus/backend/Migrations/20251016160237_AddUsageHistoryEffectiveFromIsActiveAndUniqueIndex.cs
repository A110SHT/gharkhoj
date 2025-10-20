using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GharKhoj.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddUsageHistoryEffectiveFromIsActiveAndUniqueIndex : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_UsageHistories_PropertyId",
                table: "UsageHistories");

            migrationBuilder.AddColumn<DateTime>(
                name: "EffectiveFrom",
                table: "UsageHistories",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "UsageHistories",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateIndex(
                name: "IX_UsageHistories_PropertyId_TenantId_ChargeType",
                table: "UsageHistories",
                columns: new[] { "PropertyId", "TenantId", "ChargeType" },
                unique: true,
                filter: "\"IsActive\" = true");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_UsageHistories_PropertyId_TenantId_ChargeType",
                table: "UsageHistories");

            migrationBuilder.DropColumn(
                name: "EffectiveFrom",
                table: "UsageHistories");

            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "UsageHistories");

            migrationBuilder.CreateIndex(
                name: "IX_UsageHistories_PropertyId",
                table: "UsageHistories",
                column: "PropertyId");
        }
    }
}
