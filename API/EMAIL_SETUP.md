# Order Confirmation Email

The API sends an **order confirmation email** (items + totals) after a successful payment.

## Configure SMTP

Update `API/appsettings.json` (and/or `API/appsettings.Development.json`) under `EmailSettings`:

- `EmailSettings:From`: sender email
- `EmailSettings:SmtpServer`: SMTP host (example: `smtp.gmail.com`)
- `EmailSettings:Port`: usually `587` (STARTTLS) or `465` (SSL)
- `EmailSettings:EnableSsl`: `true`
- `EmailSettings:Username` / `EmailSettings:Password`: SMTP credentials
- `EmailSettings:FromName`: sender name

Avoid committing real passwords; prefer environment variables or .NET user-secrets.

## Local overrides (recommended)

`API/Program.cs` loads an optional `API/appsettings.Local.json` (not meant for source control). Put your SMTP password there for local testing.

## Test from Swagger

- `POST /api/email/test` sends a test email to the logged-in user's email.
- `POST /api/email/order-confirmation/{orderId}` retries sending the order confirmation (if not already sent) and returns `{ sent, reason, error? }`.

## When it sends

The email is queued after:

- `POST /api/payments/razorpay/verify` succeeds, or
- Razorpay webhook `payment.captured` updates the order.

To prevent duplicates, `Order.OrderConfirmationEmailSentAtUtc` is set after a successful send.
