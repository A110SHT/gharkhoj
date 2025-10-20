using GharKhoj.Api.DTOs;
using GharKhoj.Api.Utilities;

namespace GharKhoj.Api.Services
{
    public interface IPaymentService
    {
        Task<Result<PaymentListDto>> GetPaymentsAsync(
            Guid? propertyId = null,
            Guid? tenantId = null,
            string? status = null,
            string? search = null,
            DateTime? fromDate = null,
            DateTime? toDate = null,
            int pageNumber = 1,
            int pageSize = 10,
            Guid? requesterUserId = null,
            string? ipAddress = null);

        Task<Result<PaymentDto>> CreatePaymentAsync(
            CreatePaymentDto dto,
            Guid requesterUserId,
            string? ipAddress = null);
    }
}