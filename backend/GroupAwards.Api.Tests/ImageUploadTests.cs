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

    [Theory]
    [InlineData("image/heic", "IMG_0001.HEIC")]
    [InlineData("image/heif", "IMG_0001.heif")]
    [InlineData("image/jpeg", "IMG_0001.jpg")] // iPhones can send HEIC bytes under a JPEG name and type
    [InlineData("application/octet-stream", "IMG_0001")]
    public async Task Upload_Heic_IsStoredAsJpeg(string contentType, string name)
    {
        var (bytes, type, url) = await UploadOkAsync(TestImages.Heic(), contentType, name);

        Assert.Equal("image/jpeg", type);
        Assert.EndsWith(".jpg", url);
        Assert.Equal("VipsForeignLoadJpegBuffer", Image.FindLoadBuffer(bytes));
        using var stored = Image.NewFromBuffer(bytes);
        Assert.Equal(96, stored.Width);
        Assert.Equal(64, stored.Height);
        Assert.InRange(stored.Getpoint(10, 10)[0], 185, 215);
    }

    [Fact]
    public async Task Upload_UltraHdrJpeg_IsStoredAsPlainSdrJpeg()
    {
        var source = TestImages.UhdrJpeg();
        Assert.Equal("VipsForeignLoadUhdrBuffer", Image.FindLoadBuffer(source));

        var (bytes, type, url) = await UploadOkAsync(source, "image/jpeg", "IMG_0003.jpeg");

        Assert.Equal("image/jpeg", type);
        Assert.EndsWith(".jpg", url);
        Assert.Equal("VipsForeignLoadJpegBuffer", Image.FindLoadBuffer(bytes));
        using var stored = Image.NewFromBuffer(bytes);
        Assert.Equal(64, stored.Width);
        Assert.Equal(48, stored.Height);
        Assert.Equal(Enums.BandFormat.Uchar, stored.Format);
        Assert.True(bytes.Length < source.Length * 2);
    }

    [Fact]
    public async Task Upload_RotatedHeic_IsUprightAndRotatedOnce()
    {
        var (bytes, _, _) = await UploadOkAsync(TestImages.HeicRotated(), "image/heic", "IMG_0002.HEIC");

        using var stored = Image.NewFromBuffer(bytes);
        Assert.Equal(60, stored.Width);
        Assert.Equal(120, stored.Height);
        Assert.InRange(stored.Getpoint(30, 5)[0], 190, 255);  // red on top
        Assert.InRange(stored.Getpoint(30, 115)[2], 190, 255); // blue at the bottom
        Assert.DoesNotContain("exif-data", stored.GetFields());
    }

    [Fact]
    public async Task Upload_TransparentHeif_IsFlattenedOntoWhite()
    {
        var (bytes, type, _) = await UploadOkAsync(TestImages.TransparentAvif(), "image/avif", "a.avif");

        Assert.Equal("image/jpeg", type);
        using var stored = Image.NewFromBuffer(bytes);
        Assert.False(stored.HasAlpha());
        Assert.All(stored.Getpoint(5, 5), v => Assert.InRange(v, 245, 255));
    }

    [Theory]
    [InlineData("image/jpg", "IMG_0002.JPG")]
    [InlineData("application/octet-stream", "photo")]
    [InlineData("", "photo.jpeg")]
    public async Task Upload_JpegWithUnusualTypeOrName_IsAccepted(string contentType, string name)
    {
        var nomineeId = await CreateNomineeAsync();
        using var content = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent(TestImages.Jpeg(60, 40));
        if (contentType != "")
        {
            fileContent.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        }
        content.Add(fileContent, "file", name);

        var response = await Client.PostAsync($"/api/nominees/{nomineeId}/image", content);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.EndsWith(".jpg", (await ReadJsonAsync(response)).GetProperty("imageUrl").GetString());
    }

    [Fact]
    public async Task Upload_48MegapixelPhoto_IsAccepted()
    {
        // iPhone 48 MP sensor size; was rejected by the old 40 MP cap.
        var (bytes, _, _) = await UploadOkAsync(TestImages.Jpeg(8064, 6048), "image/jpeg", "48mp.jpg");

        using var stored = Image.NewFromBuffer(bytes);
        Assert.Equal(1600, stored.Width);
    }

    [Fact]
    public async Task Upload_UnsupportedFormat_ReturnsBadRequestWithMessage()
    {
        var nomineeId = await CreateNomineeAsync();
        using var gif = Image.Black(10, 10).Cast(Enums.BandFormat.Uchar);

        var response = await UploadAsync(nomineeId, gif.GifsaveBuffer(), "image/gif", "a.gif");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("Only jpg, png, webp and heic images are allowed.",
            (await ReadJsonAsync(response)).GetProperty("error").GetString());
    }

    [Fact]
    public async Task Upload_PngNamedJpg_IsStoredAsPng()
    {
        var (bytes, type, url) = await UploadOkAsync(TestImages.Png(20, 20, alpha: false), "image/jpeg", "fake.jpg");

        Assert.Equal("image/png", type);
        Assert.EndsWith(".png", url);
        Assert.Equal("VipsForeignLoadPngBuffer", Image.FindLoadBuffer(bytes));
    }
}
