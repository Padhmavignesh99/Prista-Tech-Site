# Registration and order email

The API sends a welcome email after registration and an order confirmation email (items + totals) after a successful payment. Password resets, verification codes and order status changes also use the same SMTP sender.

## Configure SMTP

The checked-in settings deliberately contain no sender credentials. Set the following using `API/appsettings.Local.json`, .NET user secrets (development), or environment variables:

- `EmailSettings:From`: sender email
- `EmailSettings:SmtpServer`: SMTP host (example: `smtp.gmail.com`)
- `EmailSettings:Port`: usually `587` (STARTTLS) or `465` (SSL)
- `EmailSettings:EnableSsl`: `true`
- `EmailSettings:Username` / `EmailSettings:Password`: SMTP credentials
- `EmailSettings:FromName`: sender name

Avoid committing real passwords; prefer environment variables or .NET user-secrets.

## Local overrides (recommended)

`API/Program.cs` loads an optional `API/appsettings.Local.json` (not meant for source control). Put your SMTP password there for local testing.

```json
{
  "EmailSettings": {
    "From": "your-sender@gmail.com",
    "Username": "your-sender@gmail.com",
    "Password": "your-google-app-password",
    "SmtpServer": "smtp.gmail.com",
    "Port": 465,
    "EnableSsl": true,
    "FromName": "PristaTech"
  }
}
```

For Gmail, use an app password for an account with two-step verification enabled. Do not use the account's normal login password.

Environment variable names use double underscores, for example `EmailSettings__From`, `EmailSettings__Username` and `EmailSettings__Password`. Environment variables and command-line values override local settings; development user secrets override local settings as well. Restart the API after changing credentials.

## Test from Swagger

- `POST /api/email/test` sends a test email to the logged-in user's email.
- `POST /api/email/order-confirmation/{orderId}` retries sending the order confirmation (if not already sent) and returns `{ sent, reason, error? }`.

## When it sends

The email is queued after:

- `POST /api/payments/razorpay/verify` succeeds, or
- Razorpay webhook `payment.captured` updates the order.

To prevent duplicates, `Order.OrderConfirmationEmailSentAtUtc` is set after a successful send.

Welcome emails are saved in `OutboxMessages` with type `email.welcome` before being queued. Failed sends remain pending with an attempt count and last error. A recovery worker runs at startup and every minute to retry pending welcome emails and paid orders without a sent timestamp, including orders that have already shipped or been delivered. Unpaid, cancelled, returned and refunded orders do not receive a purchase confirmation.

If the SMTP host, sender, username or password is missing, the recovery worker logs one configuration warning and exits without querying or attempting delivery. Pending emails are retained. Configure all four values and restart the API to resume recovery. An explicit order email attempt returns `reason: "email_not_configured"`; it does not mark the order email as sent. Shutdown cancellation ends recovery and the local Harness timer normally.

Transient SMTP connection failures and temporary SMTP responses are retried up to three times per send. Authentication and configuration errors require corrected credentials. Other user notifications use the background queue and these SMTP retries, but are not stored for recovery after a restart.

Delivery is at least once: an API crash after the SMTP server accepts a message but before its database marker is saved can cause a duplicate on recovery. The sent markers prevent ordinary repeat requests from resending successful messages.
