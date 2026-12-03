using NetVips;

namespace GroupAwards.Api.Tests;

/// <summary>Real tiny images generated at test time.</summary>
public static class TestImages
{
    public static byte[] Jpeg(int width = 40, int height = 20, Action<MutableImage>? configure = null)
    {
        using var plain = Image.Black(width, height).NewFromImage(new double[] { 200, 80, 40 })
            .Copy(interpretation: Enums.Interpretation.Srgb).Cast(Enums.BandFormat.Uchar);
        using var image = configure is null ? plain.Copy() : plain.Mutate(configure);
        return image.JpegsaveBuffer(q: 90);
    }

    public static byte[] Png(int width, int height, bool alpha)
    {
        var colour = alpha ? new double[] { 10, 200, 30, 100 } : new double[] { 10, 200, 30 };
        using var image = Image.Black(width, height, bands: colour.Length).NewFromImage(colour)
            .Copy(interpretation: Enums.Interpretation.Srgb).Cast(Enums.BandFormat.Uchar);
        return image.PngsaveBuffer();
    }

    /// <summary>
    /// A real 96x64 HEIC (HEVC, ftyp "heic") in colour (200, 80, 40), made with pillow-heif.
    /// Embedded because the bundled libvips decodes HEVC but cannot encode it.
    /// </summary>
    public static byte[] Heic() => Convert.FromBase64String(
        "AAAAHGZ0eXBoZWljAAAAAG1pZjFoZWljbWlhZgAAAVZtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAACJp" +
        "bG9jAAAAAERAAAEAAQAAAAABegABAAAAAAAAACEAAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABodmMxAAAAAA5waXRtAAAAAAAB" +
        "AAAA1mlwcnAAAAC3aXBjbwAAAHhodmNDAQNwAAAAkAAAAAAAHvAA/P34+AAADwNgAAEAGEABDAH//wNwAAADAJAAAAMAAAMAHroCQGEA" +
        "AQArQgEBA3AAAAMAkAAAAwAAAwAeoDCBBZbqSSmubgIaDAgAAAMAyAAAAwAIQGIAAQAHRAHBcrAiQAAAABNjb2xybmNseAABAA0ABoAA" +
        "AAAUaXNwZQAAAAAAAABgAAAAQAAAABBwaXhpAAAAAAMICAgAAAAXaXBtYQAAAAAAAAABAAEEgQIDBAAAACltZGF0AAAAHSgBrwY4Wvz9" +
        "N+xe///8iR+h/ebEqvEJj73yvd+A");

    /// <summary>
    /// iPhone-style rotated HEIC: 120x60 stored pixels (red left, blue right) with both an irot box and
    /// EXIF orientation 6. Shown upright it is 60x120, red on top. Made with pillow-heif.
    /// </summary>
    public static byte[] HeicRotated() => Convert.FromBase64String(
        "AAAAHGZ0eXBoZWljAAAAAG1pZjFoZWljbWlhZgAAAchtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAADRp" +
        "bG9jAAAAAERAAAIAAQAAAAAB7AABAAAAAAAAAOUAAgAAAAAC0QABAAAAAAAAACQAAAA4aWluZgAAAAAAAgAAABVpbmZlAgAAAAABAABo" +
        "dmMxAAAAABVpbmZlAgAAAQACAABFeGlmAAAAAA5waXRtAAAAAAABAAABB2lwcnAAAADmaXBjbwAAAHZodmNDAQNwAAAAkAAAAAAAHvAA" +
        "/P34+AAADwNgAAEAGEABDAH//wNwAAADAJAAAAMAAAMAHroCQGEAAQAqQgEBA3AAAAMAkAAAAwAAAwAeoDyBBZbq5Ka5uAhoMCAAAAMD" +
        "IAAAAwAhYgABAAZEAcFzwYkAAAATY29scm5jbHgAAQANAAaAAAAAFGlzcGUAAAAAAAAAeAAAAEAAAAAoY2xhcAAAAHgAAAABAAAAPAAA" +
        "AAEAAAAAAAAAAv////wAAAACAAAAEHBpeGkAAAAAAwgICAAAAAlpcm90AwAAABlpcG1hAAAAAAAAAAEAAQaBAgMFhIYAAAAaaXJlZgAA" +
        "AAAAAAAOY2RzYwACAAEAAQAAARFtZGF0AAAA4SgBrwY0f9CJLnwv9SBP//+PV/Zf3RCHwL+Fa63WT/jay6/tsz5cTn063Xju9/q/nupD" +
        "vtXAp4IvlbnmrVURV6sZNdkUruN7K4/21z4TsslmTOAGtk8EFETSJTaSTKxU6Yx+W45K3mU/ch5blUlntXOuHLVwM9qq9ywvq4NH+2jW" +
        "ka/F301QXZKtc5ctJ7Wg7GzkPcW6s8n99fF+Pv4cuChlcnIFsKIuc0iNXhaSZlsONw8KHEJrF9yZ5Zhe0TUp9Vr1L7mxjEDXFIv4f8W0" +
        "yErv5HVLM9bKtefBeb3HKa2NIAAAAAZFeGlmAABNTQAqAAAACAABARIAAwAAAAEABgAAAAAAAA==");

    /// <summary>A transparent AVIF (same HEIF loader as HEIC; libvips can encode AV1).</summary>
    public static byte[] TransparentAvif(int width = 30, int height = 20)
    {
        using var image = Image.Black(width, height, bands: 4).NewFromImage(new double[] { 10, 200, 30, 0 })
            .Copy(interpretation: Enums.Interpretation.Srgb).Cast(Enums.BandFormat.Uchar);
        return image.HeifsaveBuffer(compression: Enums.ForeignHeifCompression.Av1, lossless: true);
    }

    /// <summary>JPEG with GPS EXIF, XMP and an orientation tag.</summary>
    public static byte[] JpegWithGps(int width = 40, int height = 20, int orientation = 1) =>
        Jpeg(width, height, image =>
        {
            image.Set(GValue.GStrType, "exif-ifd0-Make", "TestCam");
            image.Set(GValue.GStrType, "exif-ifd3-GPSLatitudeRef", "S");
            image.Set(GValue.GStrType, "exif-ifd3-GPSLatitude", "23/1 32/1 0/1");
            image.Set(GValue.GStrType, "exif-ifd3-GPSLongitudeRef", "W");
            image.Set(GValue.GStrType, "exif-ifd3-GPSLongitude", "46/1 38/1 0/1");
            image.Set(GValue.BlobType, "xmp-data", System.Text.Encoding.UTF8.GetBytes(
                "<x:xmpmeta xmlns:x=\"adobe:ns:meta/\"><secret>gps-in-xmp</secret></x:xmpmeta>"));
            image.Set(GValue.GIntType, "orientation", orientation);
        });
}
