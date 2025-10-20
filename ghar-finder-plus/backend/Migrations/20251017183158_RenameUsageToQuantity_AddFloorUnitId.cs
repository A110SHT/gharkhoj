using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GharKhoj.Api.Migrations
{
    /// <inheritdoc />
    public partial class RenameUsageToQuantity_AddFloorUnitId : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "Usage",
                table: "UsageHistories",
                newName: "Quantity");

            migrationBuilder.AddColumn<Guid>(
                name: "FloorUnitId",
                table: "UsageHistories",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_UsageHistories_FloorUnitId",
                table: "UsageHistories",
                column: "FloorUnitId");

            migrationBuilder.AddForeignKey(
                name: "FK_UsageHistories_Units_FloorUnitId",
                table: "UsageHistories",
                column: "FloorUnitId",
                principalTable: "Units",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_UsageHistories_Units_FloorUnitId",
                table: "UsageHistories");

            migrationBuilder.DropIndex(
                name: "IX_UsageHistories_FloorUnitId",
                table: "UsageHistories");

            migrationBuilder.DropColumn(
                name: "FloorUnitId",
                table: "UsageHistories");

            migrationBuilder.RenameColumn(
                name: "Quantity",
                table: "UsageHistories",
                newName: "Usage");
        }
    }
}
