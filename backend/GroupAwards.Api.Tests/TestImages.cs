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
