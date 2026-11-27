namespace GroupAwards.Api.Services;

/// <summary>
/// Stores nominee images on the filesystem volume and returns them via /uploads (FR-23, FR-40, NFR-6).
/// SQLite stores only ImagePath + ImageContentType.
/// </summary>
public class ImageStorageService
{
    public const long MaxFileSizeBytes = 2 * 1024 * 1024;
    private static readonly string[] AllowedExtensions = [".jpg", ".jpeg", ".png", ".webp"];
    private static readonly string[] AllowedContentTypes =
        ["image/jpeg", "image/png", "image/webp"];

    private readonly string _uploadDirectory;
    private readonly ILogger<ImageStorageService> _logger;

    public ImageStorageService(IConfiguration configuration, ILogger<ImageStorageService> logger)
    {
        _uploadDirectory = configuration["Uploads:Directory"] ?? "/data/uploads";
        _logger = logger;
        Directory.CreateDirectory(_uploadDirectory);
    }

    /// <summary>Validates and saves an upload; returns (filename, contentType). Throws ArgumentException on invalid input.</summary>
    public (string FileName, string ContentType) Save(IFormFile file)
    {
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!AllowedExtensions.Contains(extension)
            || file.ContentType is null
            || !AllowedContentTypes.Contains(file.ContentType.ToLowerInvariant()))
        {
            throw new ArgumentException("Only jpg, png and webp images are allowed.");
        }

        if (file.Length is <= 0 or > MaxFileSizeBytes)
        {
            throw new ArgumentException("Image must be between 1 byte and 2 MB.");
        }

        var fileName = $"{Guid.NewGuid():N}{extension}";
        using var stream = File.Create(Path.Combine(_uploadDirectory, fileName));
        file.CopyTo(stream);
        return (fileName, file.ContentType.ToLowerInvariant());
    }

    /// <summary>Best-effort file deletion (FR-19).</summary>
    public void Delete(string? fileName)
    {
        if (string.IsNullOrEmpty(fileName))
        {
            return;
        }

        try
        {
            // Prevent path traversal: only delete plain filenames inside the upload directory.
            var safeName = Path.GetFileName(fileName);
            var path = Path.Combine(_uploadDirectory, safeName);
            if (File.Exists(path))
            {
                File.Delete(path);
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to delete uploaded image {FileName}.", fileName);
        }
    }

    /// <summary>
    /// Copies a stored image to a new file name, so the copy can be replaced or deleted on its own.
    /// Returns null when the source file is missing.
    /// </summary>
    public string? Copy(string fileName)
    {
        var safeName = Path.GetFileName(fileName);
        var source = Path.Combine(_uploadDirectory, safeName);
        if (!File.Exists(source))
        {
            return null;
        }

        var copyName = $"{Guid.NewGuid():N}{Path.GetExtension(safeName).ToLowerInvariant()}";
        File.Copy(source, Path.Combine(_uploadDirectory, copyName));
        return copyName;
    }

    public bool Exists(string fileName)
    {
        var safeName = Path.GetFileName(fileName);
        return File.Exists(Path.Combine(_uploadDirectory, safeName));
    }

    public string GetFullPath(string fileName) =>
        Path.GetFullPath(Path.Combine(_uploadDirectory, Path.GetFileName(fileName)));
}
