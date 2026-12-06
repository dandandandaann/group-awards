namespace GroupAwards.Api.Services;

/// <summary>
/// Stores nominee images on the filesystem volume and returns them via /uploads (FR-23, FR-40, NFR-6).
/// SQLite stores only ImagePath + ImageContentType.
/// </summary>
public class ImageStorageService
{
    public const long MaxFileSizeBytes = 10 * 1024 * 1024;
    // Fits 48 MP iPhone (8064x6048) and 50 MP Android (8160x6144) photos.
    public const int MaxPixels = 52_000_000;
    private const int MaxEdge = 16384;
    private const int TargetEdge = 1600;
    private const string UnsupportedFormatMessage = "Only jpg, png, webp and heic images are allowed.";
    private const string HeifLoader = "VipsForeignLoadHeifBuffer";
    // iOS Safari's HEIC-to-JPEG conversion adds an Ultra HDR gain map; libvips picks its Uhdr loader for those.
    private const string UhdrLoader = "VipsForeignLoadUhdrBuffer";

    // Caps parallel decode/resize/encode so a few big PNG uploads cannot exhaust container memory.
    private static readonly SemaphoreSlim ProcessingGate = new(2);

    private readonly string _uploadDirectory;
    private readonly ILogger<ImageStorageService> _logger;

    public ImageStorageService(IConfiguration configuration, ILogger<ImageStorageService> logger)
    {
        _uploadDirectory = configuration["Uploads:Directory"] ?? "/data/uploads";
        _logger = logger;
        Directory.CreateDirectory(_uploadDirectory);
    }

    /// <summary>
    /// Validates and saves an upload; returns (filename, contentType). Throws ArgumentException on invalid input.
    /// The format comes from the file's bytes, never from its name or claimed content type: iPhones may send
    /// HEIC named .jpg, or a content type such as image/jpg. HEIC/HEIF is stored as JPEG.
    /// </summary>
    public (string FileName, string ContentType) Save(IFormFile file, Guid? nomineeId = null)
    {
        if (file.Length is <= 0 or > MaxFileSizeBytes)
        {
            LogRejection(file.Length <= 0 ? "Empty" : "TooLarge", file, nomineeId);
            throw new ArgumentException("Image must be between 1 byte and 10 MB.");
        }

        byte[] bytes;
        using (var ms = new MemoryStream((int)file.Length))
        {
            file.CopyTo(ms);
            bytes = ms.ToArray();
        }

        string format;
        byte[] output;
        string? loader = null;
        int? width = null;
        int? height = null;
        try
        {
            loader = NetVips.Image.FindLoadBuffer(bytes);
            format = loader switch
            {
                "VipsForeignLoadJpegBuffer" or UhdrLoader => "jpeg",
                "VipsForeignLoadPngBuffer" => "png",
                "VipsForeignLoadWebpBuffer" => "webp",
                // HEIC/HEIF (and AVIF, same loader): browsers can't show HEIC, so it is stored as JPEG.
                HeifLoader => "jpeg",
                _ => throw new UnsupportedFormatException(),
            };

            // The Uhdr loader would decode to HDR scRGB; load the SDR base image with the plain JPEG loader instead.
            using (var header = loader == UhdrLoader ? NetVips.Image.JpegloadBuffer(bytes) : NetVips.Image.NewFromBuffer(bytes))
            {
                width = header.Width;
                height = header.Height;
                if (header.Width > MaxEdge || header.Height > MaxEdge
                    || (long)header.Width * header.Height > MaxPixels)
                {
                    LogRejection("PixelCapExceeded", file, nomineeId, bytes, loader, width, height);
                    throw new ArgumentException("Image dimensions are too large.");
                }
            }

            ProcessingGate.Wait();
            try
            {
                using var heif = loader == HeifLoader ? DecodeHeif(bytes) : null;
                using var sdr = loader == UhdrLoader ? NetVips.Image.JpegloadBuffer(bytes) : null;
                using var thumb = heif is not null
                    ? heif.ThumbnailImage(TargetEdge, height: TargetEdge, size: NetVips.Enums.Size.Down)
                    : sdr is not null
                    ? sdr.ThumbnailImage(
                        TargetEdge, height: TargetEdge, size: NetVips.Enums.Size.Down, outputProfile: "srgb")
                    : NetVips.Image.ThumbnailBuffer(
                        bytes, TargetEdge, height: TargetEdge, size: NetVips.Enums.Size.Down,
                        outputProfile: "srgb");
                // JPEG has no alpha: a transparent HEIF is flattened onto white, not black.
                using var flat = format == "jpeg" && thumb.HasAlpha()
                    ? thumb.Flatten(background: [255, 255, 255])
                    : null;
                var image = flat ?? thumb;
                output = format switch
                {
                    "jpeg" => image.JpegsaveBuffer(q: 82, optimizeCoding: true, keep: NetVips.Enums.ForeignKeep.None),
                    "webp" => image.WebpsaveBuffer(q: 82, keep: NetVips.Enums.ForeignKeep.None),
                    _ => image.PngsaveBuffer(keep: NetVips.Enums.ForeignKeep.None),
                };
            }
            finally
            {
                ProcessingGate.Release();
            }
        }
        catch (UnsupportedFormatException)
        {
            LogRejection("UnsupportedFormat", file, nomineeId, bytes, loader);
            throw new ArgumentException(UnsupportedFormatMessage);
        }
        catch (Exception ex) when (ex is NetVips.VipsException or ImageMagick.MagickException)
        {
            LogRejection("Undecodable", file, nomineeId, bytes, loader, width, height, ex);
            throw new ArgumentException("The file is not a valid image.");
        }
        catch (Exception ex) when (ex is not ArgumentException)
        {
            LogRejection("Unexpected", file, nomineeId, bytes, loader, width, height, ex);
            throw;
        }

        var (storedExtension, contentType) = format switch
        {
            "jpeg" => (".jpg", "image/jpeg"),
            "webp" => (".webp", "image/webp"),
            _ => (".png", "image/png"),
        };
        var fileName = $"{Guid.NewGuid():N}{storedExtension}";
        File.WriteAllBytes(Path.Combine(_uploadDirectory, fileName), output);
        return (fileName, contentType);
    }

    /// <summary>Logs a request with no file or an empty one, which the controller rejects before Save.</summary>
    public void LogEmptyUpload(IFormFile? file, Guid nomineeId) => LogRejection("Empty", file, nomineeId);

    /// <summary>
    /// One structured line per rejected upload. Logs only the extension (never the file name), the claimed
    /// content type, the detected loader and the first 16 bytes (signature / ftyp brand), never the contents.
    /// </summary>
    private void LogRejection(
        string reason, IFormFile? file, Guid? nomineeId, byte[]? bytes = null, string? loader = null,
        int? width = null, int? height = null, Exception? ex = null)
    {
        var head = bytes ?? ReadHead(file);
        var firstBytes = Convert.ToHexString(head.AsSpan(0, Math.Min(16, head.Length)));
        var extension = file is null ? null : SafeExtension(file.FileName);
        _logger.LogWarning(
            "Rejected image upload. Reason={Reason} NomineeId={NomineeId} Loader={Loader} ContentType={ContentType} " +
            "Extension={Extension} SizeBytes={SizeBytes} FirstBytes={FirstBytes} Width={Width} Height={Height} " +
            "ExceptionType={ExceptionType} ExceptionMessage={ExceptionMessage}",
            reason, nomineeId, loader, Sanitize(file?.ContentType, 64), extension, file?.Length, firstBytes, width, height,
            ex?.GetType().Name, CleanMessage(ex?.Message));
    }

    /// <summary>Replaces every character outside [A-Za-z0-9./+_-] with '_' and truncates, so client-supplied values cannot forge log lines.</summary>
    private static string? Sanitize(string? value, int max)
    {
        if (value is null)
        {
            return null;
        }

        var text = value.Length > max ? value[..max] : value;
        var chars = text.ToCharArray();
        for (var i = 0; i < chars.Length; i++)
        {
            var c = chars[i];
            var ok = c is (>= 'A' and <= 'Z') or (>= 'a' and <= 'z') or (>= '0' and <= '9')
                or '.' or '/' or '+' or '_' or '-';
            if (!ok)
            {
                chars[i] = '_';
            }
        }

        return new string(chars);
    }

    private static string SafeExtension(string? fileName)
    {
        var extension = Path.GetExtension(fileName ?? "").ToLowerInvariant();
        return System.Text.RegularExpressions.Regex.IsMatch(extension, @"^\.[A-Za-z0-9]{1,10}$") ? extension : "invalid";
    }

    private static string? CleanMessage(string? message)
    {
        if (message is null)
        {
            return null;
        }

        var cleaned = message.Replace('\r', ' ').Replace('\n', ' ');
        return cleaned.Length > 300 ? cleaned[..300] : cleaned;
    }

    private static byte[] ReadHead(IFormFile? file)
    {
        if (file is null || file.Length == 0)
        {
            return [];
        }

        using var stream = file.OpenReadStream();
        var buffer = new byte[16];
        var read = stream.Read(buffer, 0, buffer.Length);
        return buffer[..read];
    }

    private sealed class UnsupportedFormatException : Exception;

    /// <summary>
    /// Decodes HEIC/HEIF/AVIF with Magick.NET, because the bundled libvips reads HEIF headers but has no
    /// HEVC decoder. Returns sRGB 8-bit pixels, rotated upright, as an in-memory NetVips image.
    /// The coder is forced to HEIC so ImageMagick never sniffs the bytes into another format.
    /// </summary>
    private static NetVips.Image DecodeHeif(byte[] bytes)
    {
        using var magick = new ImageMagick.MagickImage(
            bytes, new ImageMagick.MagickReadSettings { Format = ImageMagick.MagickFormat.Heic });
        magick.AutoOrient();
        // Shrink here (never enlarge) so a 48 MP photo is not copied around at full size.
        magick.Resize(new ImageMagick.MagickGeometry(TargetEdge, TargetEdge) { Greater = true });
        if (magick.GetColorProfile() is not null)
        {
            magick.TransformColorSpace(ImageMagick.ColorProfiles.SRGB);
        }

        var bands = magick.HasAlpha ? 4 : 3;
        var pixels = magick.GetPixels().ToByteArray(magick.HasAlpha ? "RGBA" : "RGB")
            ?? throw new ImageMagick.MagickCorruptImageErrorException("No pixel data.");
        using var raw = NetVips.Image.NewFromMemory(
            pixels, (int)magick.Width, (int)magick.Height, bands, NetVips.Enums.BandFormat.Uchar);
        // Copy out of the managed buffer so the image does not depend on `pixels` staying pinned.
        return raw.Copy(interpretation: NetVips.Enums.Interpretation.Srgb).CopyMemory();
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
