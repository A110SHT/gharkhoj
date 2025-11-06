using GharKhoj.Api.DTOs;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Services
{
    public interface IInvoiceService
    {
        Task<Result<InvoiceListDto>> GetInvoicesAsync(int page, int pageSize, string? search, string? status, Guid? propertyId, Guid? tenantId, DateTime? fromDate, DateTime? toDate);
        Task<Result<InvoiceDto>> GetInvoiceAsync(Guid id);
        Task<Result<InvoiceDto>> CreateInvoiceAsync(CreateInvoiceDto dto, Guid currentUserId, string clientIp);
        Task<Result<InvoiceDto>> UpdateInvoiceAsync(Guid id, UpdateInvoiceDto dto, Guid currentUserId, string clientIp);
        Task<Result<bool>> DeleteInvoiceAsync(Guid id, Guid currentUserId, string clientIp);
        Task<Result<InvoiceListDto>> GetInvoicesByPropertyAsync(Guid propertyId, int page, int pageSize);
        Task<Result<InvoiceListDto>> GetInvoicesByTenantAsync(Guid tenantId, int page, int pageSize);
        Task<Result<InvoiceListDto>> GetInvoicesByIssuerAsync(Guid issuerUserId, int page, int pageSize);
        Task<Result<InvoiceListDto>> GetInvoicesForUserAsync(Guid userId, int page, int pageSize);
        // Bulk creation
        Task<Result<BulkCreateResultDto>> BulkCreateInvoicesAsync(BulkCreateInvoicesDto dto, Guid currentUserId, string clientIp);
    }
}