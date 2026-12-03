using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using GroupAwards.Api.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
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

    [Fact]
    public void ContentTypeWithNewlines_IsSanitized()
    {
        var bytes = Encoding.ASCII.GetBytes("%PDF-1.7 not an image at all");
        Assert.Throws<ArgumentException>(() => _service.Save(MakeFile(bytes, "image/png\r\nFAKE", "a.pdf")));

        var line = Assert.Single(_logger.Lines);
        Assert.DoesNotContain('\r', line);
        Assert.DoesNotContain('\n', line);
        Assert.Contains("ContentType=image/png__FAKE", line);
    }

    [Theory]
    [InlineData("x.png\r\nFAKE")]
    [InlineData("x.abcdefghijklmnopqrstuvwxyz0123456789abcdefghijklmn")]
    public void BadExtension_LogsInvalid(string name)
    {
        var bytes = Encoding.ASCII.GetBytes("%PDF-1.7 not an image at all");
        Assert.Throws<ArgumentException>(() => _service.Save(MakeFile(bytes, "application/pdf", name)));

        var line = Assert.Single(_logger.Lines);
        Assert.Contains("Extension=invalid", line);
        Assert.DoesNotContain('\n', line);
    }

    [Fact]
    public void CorruptHeic_LogsOneUndecodableLine()
    {
        var bytes = new byte[64];
        Encoding.ASCII.GetBytes("ftypheic").CopyTo(bytes, 4);
        Random.Shared.NextBytes(bytes.AsSpan(12));
        Assert.Throws<ArgumentException>(() => _service.Save(MakeFile(bytes, "image/heic", "x.heic")));

        var line = Assert.Single(_logger.Lines);
        Assert.Contains("Reason=Undecodable", line);
    }

    [Fact]
    public async Task MissingFile_ThroughController_LogsEmpty()
    {
        var logger = new CapturingLogger();
        using var factory = new LoggingFactory(logger);
        using var client = factory.CreateClient();
        var reg = await client.PostAsJsonAsync("/api/auth/register",
            new { email = "o@example.com", password = "password123", displayName = "O" });
        var token = (await reg.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("token").GetString()!;
        client.DefaultRequestHeaders.Authorization = new("Bearer", token);
        var award = await (await client.PostAsJsonAsync("/api/awards", new { title = "A" })).Content.ReadFromJsonAsync<JsonElement>();
        var cat = await (await client.PostAsJsonAsync($"/api/awards/{award.GetProperty("id").GetString()}/categories",
            new { name = "C" })).Content.ReadFromJsonAsync<JsonElement>();
        var nominee = await (await client.PostAsJsonAsync($"/api/categories/{cat.GetProperty("id").GetString()}/nominees",
            new { name = "N" })).Content.ReadFromJsonAsync<JsonElement>();

        // A missing file part is rejected by model validation before the action; a zero-byte part reaches it.
        using var content = new MultipartFormDataContent { { new ByteArrayContent([]), "file", "empty.png" } };
        var response = await client.PostAsync($"/api/nominees/{nominee.GetProperty("id").GetString()}/image", content);

        Assert.Equal(System.Net.HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("Reason=Empty", Assert.Single(logger.Lines));
    }

    private sealed class LoggingFactory(CapturingLogger logger) : GroupAwardsApiFactory
    {
        protected override void ConfigureWebHost(Microsoft.AspNetCore.Hosting.IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.ConfigureServices(services => services.AddSingleton<ILogger<ImageStorageService>>(logger));
        }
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
