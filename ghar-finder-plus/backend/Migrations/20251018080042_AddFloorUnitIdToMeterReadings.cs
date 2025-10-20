using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GharKhoj.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddFloorUnitIdToMeterReadings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "FloorUnitId",
                table: "MeterReadings",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_MeterReadings_FloorUnitId",
                table: "MeterReadings",
                column: "FloorUnitId");

            migrationBuilder.AddForeignKey(
                name: "FK_MeterReadings_Units_FloorUnitId",
                table: "MeterReadings",
                column: "FloorUnitId",
                principalTable: "Units",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_MeterReadings_Units_FloorUnitId",
                table: "MeterReadings");

            migrationBuilder.DropIndex(
                name: "IX_MeterReadings_FloorUnitId",
                table: "MeterReadings");

            migrationBuilder.DropColumn(
                name: "FloorUnitId",
                table: "MeterReadings");
        }
    }
}
