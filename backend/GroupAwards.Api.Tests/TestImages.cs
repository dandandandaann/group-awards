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

    /// <summary>
    /// A real 64x48 Ultra HDR JPEG (SDR base image plus gain map, like iOS Safari's HEIC-to-JPEG output), so
    /// libvips picks VipsForeignLoadUhdrBuffer. Made with libvips 8.18.8 uhdrsave (NetVips.UhdrsaveBuffer, q 85)
    /// from a horizontal scRGB ramp (0..1) x (3, 2, 1) per band.
    /// </summary>
    public static byte[] UhdrJpeg() => Convert.FromBase64String(
        "/9j/4AAQSkZJRgABAQAAAQABAAD/4QC8RXhpZgAASUkqAAgAAAAGABIBAwABAAAAAQAAABoBBQABAAAAVgAAABsBBQABAAAAXgAAACgBAwAB" +
        "AAAAAgAAABMCAwABAAAAAQAAAGmHBAABAAAAZgAAAAAAAAA4YwAA6AMAADhjAADoAwAABgAAkAcABAAAADAyMTABkQcABAAAAAECAwAAoAcA" +
        "BAAAADAxMDABoAMAAQAAAP//AAACoAQAAQAAAEAAAAADoAQAAQAAADAAAAAAAAAA/+ICaElDQ19QUk9GSUxFAAEBAAACWAAAAAAEMAAAbW50" +
        "clJHQiBYWVogAAAAAAAAAAAAAAAAYWNzcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAPbWAAEAAAAA0y0AAAAAAAAAAAAAAAAAAAAA" +
        "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJZGVzYwAAAPAAAABkclhZWgAAAVQAAAAUZ1hZWgAAAWgAAAAUYlhZWgAAAXwA" +
        "AAAUd3RwdAAAAZAAAAAUclRSQwAAAaQAAAAoZ1RSQwAAAcwAAAAoYlRSQwAAAfQAAAAoY3BydAAAAhwAAAA8bWx1YwAAAAAAAAABAAAADGVu" +
        "VVMAAABGAAAAHABEAGkAcwBwAGwAYQB5ACAAUAAzACAARwBhAG0AdQB0ACAAdwBpAHQAaAAgAHMAUgBHAEIAIABUAHIAYQBuAHMAZgBlAHIA" +
        "AFhZWiAAAAAAAACD3gAAPb7///+7WFlaIAAAAAAAAEq+AACxNgAACrlYWVogAAAAAAAAKDsAABEMAADIzVhZWiAAAAAAAAD21gABAAAAANMt" +
        "cGFyYQAAAAAABAAAAAJmZgAA8qcAAA1ZAAAT0AAAClsAAAAAAAAAAHBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABw" +
        "YXJhAAAAAAAEAAAAAmZmAADypwAADVkAABPQAAAKWwAAAAAAAAAAbWx1YwAAAAAAAAABAAAADGVuVVMAAAAgAAAAHABHAG8AbwBnAGwAZQAg" +
        "AEkAbgBjAC4AIAAyADAAMgAy/+IAInVybjppc286c3RkOmlzbzp0czoyMTQ5NjotMQAAAAAA/9sAQwAFAwQEBAMFBAQEBQUFBgcMCAcHBwcP" +
        "CwsJDBEPEhIRDxERExYcFxMUGhURERghGBodHR8fHxMXIiQiHiQcHh8e/9sAQwEFBQUHBgcOCAgOHhQRFB4eHh4eHh4eHh4eHh4eHh4eHh4e" +
        "Hh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4e/8AAEQgAMABAAwERAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkK" +
        "C//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNE" +
        "RUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY" +
        "2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMR" +
        "BAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2" +
        "d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/iAFhN" +
        "UEYATU0AKgAAAAgAA7AAAAcAAAAEMDEwMLABAAQAAAABAAAAArACAAcAAAAgAAAAMgAAAAAAAwAAAAAHXwAAAAAAAAAAAAAAAAAABGkAAAGq" +
        "AAAAAP/aAAwDAQACEQMRAD8A8v8AhT/yArH/AK5L/KvLxHxM7aXwnrmk/dFcbOhHRWnQVkzRGpBUsaLsXSpGWY6QywlIZKtJjPkr4U/8gKx/" +
        "65L/ACr2MR8TPOpfCeuaT90Vxs6EdFadBWTNEakFSxouxdKkZZjpDLCUhkq0mM+SvhT/AMgKx/65L/KvYxHxM86l8J65pP3RXGzoR0Vp0FZM" +
        "0RqQVLGi7F0qRlmOkMsJSGSrSYz5K+FP/ICsf+uS/wAq9jEfEzzqXwnrmk/dFcbOhHRWnQVkzRGpBUsaLsXSpGWY6QywlIZKtJjPkr4U/wDI" +
        "Csf+uS/yr2MR8TPOpfCeuaT90Vxs6EdFadBWTNEakFSxouxdKkZZjpDLCUhkq0mM+SvhT/yArH/rkv8AKvYxHxM86l8J65pP3RXGzoR0Vp0F" +
        "ZM0RqQVLGi7F0qRlmOkMsJSGSrSYz//Z/9j/4gBbdXJuOmlzbzpzdGQ6aXNvOnRzOjIxNDk2Oi0xAAAAAABAAAAAAAAAAAEAWfVBABAAAAAA" +
        "AAAAAAABAFn1QQAQAAAAAAABAAAAAQAAAAAAAAABAAAAAAAAAAH/4AAQSkZJRgABAQAAAQABAAD/4gIwSUNDX1BST0ZJTEUAAQEAAAIgAAAA" +
        "AARAAABtbnRyUkdCIFhZWiAAAAAAAAAAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAA" +
        "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAApkZXNjAAAA/AAAAFxyWFlaAAABWAAAABRnWFlaAAABbAAAABRi" +
        "WFlaAAABgAAAABR3dHB0AAABlAAAABRyVFJDAAABqAAAABBnVFJDAAABuAAAABBiVFJDAAAByAAAABBjaWNwAAAB2AAAAAxjcHJ0AAAB5AAA" +
        "ADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAD4AAAAcAHMAUgBHAEIAIABHAGEAbQB1AHQAIAB3AGkAdABoACAATABpAG4AZQBhAHIAIABUAHIA" +
        "YQBuAHMAZgBlAHIAAFhZWiAAAAAAAABvogAAOPUAAAOQWFlaIAAAAAAAAGKZAAC3hQAAGNpYWVogAAAAAAAAJKAAAA+EAAC2z1hZWiAAAAAA" +
        "AAD21gABAAAAANMtcGFyYQAAAAAAAAAAAAEAAHBhcmEAAAAAAAAAAAABAABwYXJhAAAAAAAAAAAAAQAAY2ljcAAAAAABCAABbWx1YwAAAAAA" +
        "AAABAAAADGVuVVMAAAAgAAAAHABHAG8AbwBnAGwAZQAgAEkAbgBjAC4AIAAyADAAMgAy//4ASlNvdXJjZTogZ29vZ2xlIGxpYnVoZHIgdjIu" +
        "MC4yLCBDb2RlcjogbGlianBlZyB2ODAsIEF0dHJpYjogR2Fpbk1hcCBJbWFnZf/bAEMABQMEBAQDBQQEBAUFBQYHDAgHBwcHDwsLCQwRDxIS" +
        "EQ8RERMWHBcTFBoVEREYIRgaHR0fHx8TFyIkIh4kHB4fHv/AAAsIABgAIAEBEQD/xAAfAAABBQEBAQEBAQAAAAAAAAAAAQIDBAUGBwgJCgv/" +
        "xAC1EAACAQMDAgQDBQUEBAAAAX0BAgMABBEFEiExQQYTUWEHInEUMoGRoQgjQrHBFVLR8CQzYnKCCQoWFxgZGiUmJygpKjQ1Njc4OTpDREVG" +
        "R0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna" +
        "4eLj5OXm5+jp6vHy8/T19vf4+fr/2gAIAQEAAD8A+V7T/j/n/wCurfzrp9N6Cuhsu1bFr2rx+0/4/wCf/rq3866fTegrobLtWxa9q8ftP+P+" +
        "f/rq3866fTegrobLtWxa9q//2Q==");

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
