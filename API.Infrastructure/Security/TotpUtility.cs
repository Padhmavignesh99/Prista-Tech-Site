using OtpNet;
using QRCoder;

namespace API.Security;

public static class TotpUtility
{
    public static string GenerateBase32Secret(int bytesLength = 20)
    {
        var bytes = KeyGeneration.GenerateRandomKey(Math.Max(10, bytesLength));
        return Base32Encoding.ToString(bytes);
    }

    public static bool ValidateCode(string base32Secret, string code, int digits = 6, int periodSeconds = 30, int allowedDriftSteps = 2)
    {
        if (string.IsNullOrWhiteSpace(base32Secret) || string.IsNullOrWhiteSpace(code))
        {
            return false;
        }

        var normalizedCode = new string(code.Where(char.IsDigit).ToArray());
        if (normalizedCode.Length != digits)
        {
            return false;
        }

        var key = Base32Encoding.ToBytes(base32Secret.Trim());
        var mode = digits == 8 ? OtpHashMode.Sha256 : OtpHashMode.Sha1;
        var totp = new Totp(key, step: periodSeconds, mode: mode, totpSize: digits);
        var window = new VerificationWindow(previous: allowedDriftSteps, future: allowedDriftSteps);
        return totp.VerifyTotp(normalizedCode, out _, window);
    }

    public static string BuildOtpAuthUri(string issuer, string email, string base32Secret)
    {
        var safeIssuer = Uri.EscapeDataString((issuer ?? "PristaTech").Trim());
        var safeEmail = Uri.EscapeDataString(email.Trim());
        var safeSecret = Uri.EscapeDataString(base32Secret.Trim());
        return $"otpauth://totp/{safeIssuer}:{safeEmail}?secret={safeSecret}&issuer={safeIssuer}&algorithm=SHA1&digits=6&period=30";
    }

    public static string BuildQrCodeDataUrl(string payload, int pixelsPerModule = 10)
    {
        if (string.IsNullOrWhiteSpace(payload))
        {
            return string.Empty;
        }

        using var generator = new QRCodeGenerator();
        using var data = generator.CreateQrCode(payload, QRCodeGenerator.ECCLevel.Q);
        var qrCode = new PngByteQRCode(data);
        var pngBytes = qrCode.GetGraphic(Math.Max(2, pixelsPerModule));
        return $"data:image/png;base64,{Convert.ToBase64String(pngBytes)}";
    }
}
