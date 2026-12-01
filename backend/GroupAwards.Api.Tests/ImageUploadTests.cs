using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using NetVips;
using Xunit;

namespace GroupAwards.Api.Tests;

public class ImageUploadTests : ApiTestBase
{
    private async Task<string> CreateNomineeAsync()
    {
        var (_, admin) = await RegisterAsync("owner@example.com");
        Client.DefaultRequestHeaders.Authorization = new("Bearer", admin.GetProperty("token").GetString()!);
        var created = await ReadJsonAsync(await Client.PostAsJsonAsync("/api/awards", new { title = "A" }));
        var cat = await ReadJsonAsync(await Client.PostAsJsonAsync(
            $"/api/awards/{created.GetProperty("id").GetString()}/categories", new { name = "Cat" }));
        var nominee = await ReadJsonAsync(await Client.PostAsJsonAsync(
            $"/api/categories/{cat.GetProperty("id").GetString()}/nominees", new { name = "N1" }));
        return nominee.GetProperty("id").GetString()!;
    }

    private async Task<HttpResponseMessage> UploadAsync(string nomineeId, byte[] bytes, string contentType, string name)
    {
        using var content = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent(bytes);
        fileContent.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        content.Add(fileContent, "file", name);
        return await Client.PostAsync($"/api/nominees/{nomineeId}/image", content);
    }

    /// <summary>Uploads, asserts 200 and returns the served bytes and content type.</summary>
    private async Task<(byte[] Bytes, string? ContentType, string Url)> UploadOkAsync(
        byte[] bytes, string contentType, string name)
    {
        var nomineeId = await CreateNomineeAsync();
        var response = await UploadAsync(nomineeId, bytes, contentType, name);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var url = (await ReadJsonAsync(response)).GetProperty("imageUrl").GetString()!;
        var served = await Client.GetAsync(url);
        Assert.Equal(HttpStatusCode.OK, served.StatusCode);
        return (await served.Content.ReadAsByteArrayAsync(), served.Content.Headers.ContentType?.MediaType, url);
    }

    [Fact]
    public async Task Upload_ConvertsIccProfileToSrgbAndDropsIt()
    {
        byte[] source;
        using (var plain = Image.Black(40, 20).NewFromImage(new double[] { 200, 80, 40 })
            .Copy(interpretation: Enums.Interpretation.Srgb).Cast(Enums.BandFormat.Uchar))
        using (var tagged = plain.IccTransform("p3"))
        {
            source = tagged.JpegsaveBuffer(q: 90);
        }

        using (var check = Image.NewFromBuffer(source))
        {
            Assert.Contains("icc-profile-data", check.GetFields());
        }

        var (bytes, _, _) = await UploadOkAsync(source, "image/jpeg", "p3.jpg");

        using var stored = Image.NewFromBuffer(bytes);
        var fields = stored.GetFields();
        Assert.DoesNotContain("icc-profile-data", fields);
        Assert.DoesNotContain("exif-data", fields);
        Assert.Equal(40, stored.Width);
        Assert.InRange(stored.Getpoint(5, 5)[0], 190, 210); // converted back to sRGB, not left as raw P3 values
    }

    [Fact]
    public async Task Upload_StripsExifGpsAndXmp()
    {
        var source = TestImages.JpegWithGps();
        using (var check = Image.NewFromBuffer(source))
        {
            Assert.Contains("exif-ifd3-GPSLatitude", check.GetFields());
        }

        var (bytes, type, _) = await UploadOkAsync(source, "image/jpeg", "gps.jpg");

        Assert.Equal("image/jpeg", type);
        using var stored = Image.NewFromBuffer(bytes);
        var fields = stored.GetFields();
        Assert.DoesNotContain("exif-data", fields);
        Assert.DoesNotContain("xmp-data", fields);
        Assert.DoesNotContain(fields, f => f.StartsWith("exif-ifd3-GPS"));
        Assert.DoesNotContain("Exif", Encoding.Latin1.GetString(bytes));
        Assert.DoesNotContain("gps-in-xmp", Encoding.Latin1.GetString(bytes));
    }

    [Fact]
    public async Task Upload_AppliesOrientationAndRemovesTag()
    {
        var (bytes, _, _) = await UploadOkAsync(TestImages.JpegWithGps(40, 20, orientation: 6), "image/jpeg", "r.jpg");

        using var stored = Image.NewFromBuffer(bytes);
        Assert.Equal(20, stored.Width);
        Assert.Equal(40, stored.Height);
        Assert.DoesNotContain("exif-ifd0-Orientation", stored.GetFields());
        Assert.True(!stored.GetFields().Contains("orientation") || stored.Get("orientation") is 1 or null);
    }

    [Fact]
    public async Task Upload_LargeImageIsDownsizedTo1600()
    {
        var (bytes, _, _) = await UploadOkAsync(TestImages.Jpeg(3000, 2000), "image/jpeg", "big.jpg");

        using var stored = Image.NewFromBuffer(bytes);
        Assert.Equal(1600, stored.Width);
        Assert.InRange(stored.Height, 1066, 1067);
    }

    [Fact]
    public async Task Upload_SmallImageIsNotUpscaled()
    {
        var (bytes, _, _) = await UploadOkAsync(TestImages.Jpeg(100, 80), "image/jpeg", "s.jpg");

        using var stored = Image.NewFromBuffer(bytes);
        Assert.Equal(100, stored.Width);
        Assert.Equal(80, stored.Height);
    }

    [Fact]
    public async Task Upload_PngKeepsAlphaAndFormat()
    {
        var (bytes, type, url) = await UploadOkAsync(TestImages.Png(50, 30, alpha: true), "image/png", "a.png");

        Assert.Equal("image/png", type);
        Assert.EndsWith(".png", url);
        using var stored = Image.NewFromBuffer(bytes);
        Assert.Equal("VipsForeignLoadPngBuffer", Image.FindLoadBuffer(bytes));
        Assert.True(stored.HasAlpha());
    }

    [Fact]
    public async Task Upload_CorruptBytes_ReturnsBadRequest()
    {
        var nomineeId = await CreateNomineeAsync();
        var truncated = TestImages.Jpeg(200, 200)[..30];

        Assert.Equal(HttpStatusCode.BadRequest,
            (await UploadAsync(nomineeId, truncated, "image/jpeg", "bad.jpg")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,
            (await UploadAsync(nomineeId, new byte[2000], "image/jpeg", "zeros.jpg")).StatusCode);
    }

    [Fact]
    public async Task Upload_HeaderOverPixelCap_ReturnsBadRequest()
    {
        var nomineeId = await CreateNomineeAsync();
        using var huge = Image.Black(20000, 20000).Cast(Enums.BandFormat.Uchar);
        var png = huge.PngsaveBuffer(compression: 9);

        Assert.True(png.Length < ImageStorageServiceLimit);
        Assert.Equal(HttpStatusCode.BadRequest,
            (await UploadAsync(nomineeId, png, "image/png", "huge.png")).StatusCode);
    }

    private const long ImageStorageServiceLimit = GroupAwards.Api.Services.ImageStorageService.MaxFileSizeBytes;

    [Fact]
    public async Task Upload_PngNamedJpg_IsStoredAsPng()
    {
        var (bytes, type, url) = await UploadOkAsync(TestImages.Png(20, 20, alpha: false), "image/jpeg", "fake.jpg");

        Assert.Equal("image/png", type);
        Assert.EndsWith(".png", url);
        Assert.Equal("VipsForeignLoadPngBuffer", Image.FindLoadBuffer(bytes));
    }
}
