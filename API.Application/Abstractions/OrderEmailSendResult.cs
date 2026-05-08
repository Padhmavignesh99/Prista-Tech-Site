namespace API.Services;

public readonly record struct OrderEmailSendResult(bool Sent, string Reason, string? Error = null);

