using System.Text;
using GroupAwards.Api.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Xunit;

namespace GroupAwards.Api.Tests;

public class ImageRejectionLoggingTests : IDisposable
{
    private readonly string _dir = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
    private readonly CapturingLogger _logger = new();
    private readonly ImageStorageService _service;

    public ImageRejectionLoggingTests()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Uploads:Directory"] = _dir })
            .Build();
        _service = new ImageStorageService(config, _logger);
    }

    public void Dispose() => Directory.Delete(_dir, true);

    private static FormFile MakeFile(byte[] bytes, string contentType, string name) =>
        new(new MemoryStream(bytes), 0, bytes.Length, "file", name) { Headers = new HeaderDictionary(), ContentType = contentType };

    [Fact]
    public void UnsupportedFormat_LogsReasonAndFileDetailsWithoutFileName()
    {
        var bytes = Encoding.ASCII.GetBytes("%PDF-1.7 not an image at all");
        var nomineeId = Guid.NewGuid();

        var ex = Assert.Throws<ArgumentException>(
            () => _service.Save(MakeFile(bytes, "application/pdf", "secret-name.PDF"), nomineeId));

        Assert.Equal("Only jpg, png, webp and heic images are allowed.", ex.Message);
        var line = Assert.Single(_logger.Lines);
        Assert.Contains("Reason=UnsupportedFormat", line);
        Assert.Contains($"NomineeId={nomineeId}", line);
        Assert.Contains("ContentType=application/pdf", line);
        Assert.Contains("Extension=.pdf", line);
        Assert.Contains($"SizeBytes={bytes.Length}", line);
        Assert.Contains("FirstBytes=255044462D312E37", line);
        Assert.DoesNotContain("secret-name", line);
    }

    [Fact]
    public void TooLarge_LogsReason()
    {
        var bytes = new byte[ImageStorageService.MaxFileSizeBytes + 1];
        Assert.Throws<ArgumentException>(() => _service.Save(MakeFile(bytes, "image/png", "big.png")));

        var line = Assert.Single(_logger.Lines);
        Assert.Contains("Reason=TooLarge", line);
        Assert.Contains($"SizeBytes={bytes.Length}", line);
    }

    [Fact]
    public void Empty_LogsReason()
    {
        Assert.Throws<ArgumentException>(() => _service.Save(MakeFile([], "image/jpeg", "a.jpg")));

        Assert.Contains("Reason=Empty", Assert.Single(_logger.Lines));
    }

    [Fact]
    public void Undecodable_LogsReasonLoaderAndException()
    {
        // Valid PNG signature, truncated body: libvips picks the PNG loader but cannot decode it.
        byte[] bytes = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0];
        Assert.Throws<ArgumentException>(() => _service.Save(MakeFile(bytes, "image/png", "x.png")));

        var line = Assert.Single(_logger.Lines);
        Assert.Contains("Reason=Undecodable", line);
        Assert.Contains("Loader=VipsForeignLoadPngBuffer", line);
        Assert.Contains("FirstBytes=89504E470D0A1A0A", line);
        Assert.Contains("ExceptionType=VipsException", line);
    }

    [Fact]
    public void PixelCapExceeded_LogsDimensions()
    {
        using var big = NetVips.Image.Black(8000, 8000);
        var bytes = big.PngsaveBuffer(compression: 9);
        Assert.True(bytes.Length < ImageStorageService.MaxFileSizeBytes);
        Assert.Throws<ArgumentException>(() => _service.Save(MakeFile(bytes, "image/png", "big.png")));

        var line = Assert.Single(_logger.Lines);
        Assert.Contains("Reason=PixelCapExceeded", line);
        Assert.Contains("Width=8000 Height=8000", line);
    }

    private sealed class CapturingLogger : ILogger<ImageStorageService>
    {
        public List<string> Lines { get; } = [];

        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception,
            Func<TState, Exception?, string> formatter) => Lines.Add($"{logLevel}: {formatter(state, exception)}");
    }
}
