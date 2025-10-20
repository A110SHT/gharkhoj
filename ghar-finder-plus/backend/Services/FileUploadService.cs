using Microsoft.AspNetCore.Http;
using System.IO;

namespace GharKhoj.Api.Services
{
    public class FileUploadService : IFileUploadService
    {
        private readonly IWebHostEnvironment _environment;
        private readonly ILogger<FileUploadService> _logger;
        private readonly string[] _allowedExtensions = { ".jpg", ".jpeg", ".png", ".gif", ".webp" };
        private readonly long _maxFileSize = 5 * 1024 * 1024; // 5MB

        public FileUploadService(IWebHostEnvironment environment, ILogger<FileUploadService> logger)
        {
            _environment = environment;
            _logger = logger;
        }

        public async Task<string> UploadImageAsync(IFormFile file, string folder = "properties")
        {
            try
            {
                if (!IsValidImageFile(file))
                {
                    throw new ArgumentException("Invalid image file");
                }

                var uploadsFolder = GetUploadsFolder(folder);
                
                var fileName = $"{Guid.NewGuid()}_{Path.GetFileName(file.FileName)}";
                var filePath = Path.Combine(uploadsFolder, fileName);

                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await file.CopyToAsync(stream);
                }

                _logger.LogInformation($"Image uploaded successfully: {fileName}");
                return fileName;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error uploading image");
                throw;
            }
        }

        public async Task<List<string>> UploadMultipleImagesAsync(IFormFileCollection files, string folder = "properties")
        {
            var uploadedFiles = new List<string>();

            foreach (var file in files)
            {
                try
                {
                    var fileName = await UploadImageAsync(file, folder);
                    uploadedFiles.Add(fileName);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, $"Error uploading file: {file.FileName}");
                    // Continue with other files
                }
            }

            return uploadedFiles;
        }

        public async Task<bool> DeleteImageAsync(string fileName, string folder = "properties")
        {
            try
            {
                var uploadsFolder = GetUploadsFolder(folder);
                var filePath = Path.Combine(uploadsFolder, fileName);
                
                if (File.Exists(filePath))
                {
                    File.Delete(filePath);
                    _logger.LogInformation($"Image deleted successfully: {fileName}");
                    return true;
                }

                return false;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting image: {fileName}");
                return false;
            }
        }

        public bool IsValidImageFile(IFormFile file)
        {
            if (file == null || file.Length == 0)
                return false;

            if (file.Length > _maxFileSize)
                return false;

            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            return _allowedExtensions.Contains(extension);
        }

        public string GetImageUrl(string fileName, string folder = "properties")
        {
            return $"/uploads/{folder}/{fileName}";
        }

        private string GetUploadsFolder(string folder)
        {
            // Use WebRootPath when available; otherwise fall back to ContentRootPath/wwwroot
            var webRoot = _environment.WebRootPath;
            if (string.IsNullOrWhiteSpace(webRoot))
            {
                webRoot = Path.Combine(_environment.ContentRootPath, "wwwroot");
                _logger.LogWarning("WebRootPath is null. Falling back to {WebRoot}", webRoot);
            }

            var uploadsFolder = Path.Combine(webRoot, "uploads", folder);
            Directory.CreateDirectory(uploadsFolder);
            return uploadsFolder;
        }
    }
}