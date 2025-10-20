using Microsoft.AspNetCore.Http;

namespace GharKhoj.Api.Services
{
    public interface IFileUploadService
    {
        Task<string> UploadImageAsync(IFormFile file, string folder = "properties");
        Task<List<string>> UploadMultipleImagesAsync(IFormFileCollection files, string folder = "properties");
        Task<bool> DeleteImageAsync(string fileName, string folder = "properties");
        bool IsValidImageFile(IFormFile file);
        string GetImageUrl(string fileName, string folder = "properties");
    }
}