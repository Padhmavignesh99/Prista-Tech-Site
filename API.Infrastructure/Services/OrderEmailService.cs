using API.Data;
using API.Models;
using Microsoft.EntityFrameworkCore;
using System.Data;
using System.Net;
using System.Text;

using Microsoft.Extensions.Logging;

namespace API.Services;

public class OrderEmailService(AppDbContext dbContext, IEmailSender emailSender, ILogger<OrderEmailService> logger) : IOrderEmailService
{
    public async Task<OrderEmailSendResult> SendOrderConfirmationIfNeededAsync(int orderId, CancellationToken cancellationToken = default)
    {
        await using var tx = await dbContext.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);

        var order = await dbContext.Orders
            .Include(o => o.Items)
            .Include(o => o.User)
            .FirstOrDefaultAsync(o => o.Id == orderId, cancellationToken);

        if (order is null)
        {
            return new OrderEmailSendResult(false, "order_not_found");
        }

        if (order.PaymentStatus != PaymentStatus.Paid ||
            order.Status is not (OrderStatus.Confirmed or OrderStatus.Shipped or OrderStatus.Delivered))
        {
            logger.LogInformation(
                "Skipping order confirmation email for order {OrderId}: PaymentStatus={PaymentStatus}, Status={Status}.",
                orderId,
                order.PaymentStatus,
                order.Status);
            return new OrderEmailSendResult(false, "order_not_paid_or_not_confirmed");
        }

        if (order.OrderConfirmationEmailSentAtUtc.HasValue)
        {
            logger.LogInformation("Skipping order confirmation email for order {OrderId}: already sent at {SentAtUtc}.", orderId, order.OrderConfirmationEmailSentAtUtc);
            return new OrderEmailSendResult(false, "already_sent");
        }

        var toEmail = order.User?.UserName;
        if (string.IsNullOrWhiteSpace(toEmail))
        {
            logger.LogWarning("Order {OrderId} has no user email; skipping confirmation email.", orderId);
            return new OrderEmailSendResult(false, "missing_user_email");
        }

        var productIds = order.Items.Select(i => i.ProductId).Distinct().ToList();
        var productTitles = await dbContext.Products
            .AsNoTracking()
            .Where(p => productIds.Contains(p.ProductId))
            .Select(p => new { p.ProductId, p.Title })
            .ToDictionaryAsync(p => p.ProductId, p => p.Title, cancellationToken);

        var subject = $"Order #{order.Id} confirmed";
        var html = BuildOrderConfirmationHtml(order, productTitles);

        try
        {
            await emailSender.SendAsync(
                new EmailMessage(
                    ToEmail: toEmail,
                    Subject: subject,
                    HtmlBody: html,
                    ToName: order.User?.DisplayName),
                cancellationToken);

            order.OrderConfirmationEmailSentAtUtc = DateTime.UtcNow;
            order.UpdatedAtUtc = DateTime.UtcNow;
            await dbContext.SaveChangesAsync(cancellationToken);
            await tx.CommitAsync(cancellationToken);
            return new OrderEmailSendResult(true, "sent");
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested) { throw; }
        catch (EmailNotConfiguredException ex)
        {
            logger.LogWarning("Order confirmation email for order {OrderId} remains pending: {Reason}", order.Id, ex.Message);
            return new OrderEmailSendResult(false, "email_not_configured", ex.Message);
        }
        catch (Exception ex)
        {
            logger.LogError("Failed sending order confirmation email for order {OrderId}. Failure type {ErrorType}", order.Id, ex.GetType().Name);
            await tx.RollbackAsync(cancellationToken);
            return new OrderEmailSendResult(false, "smtp_error", "Email delivery failed.");
        }
    }

    public async Task<OrderEmailSendResult> SendOrderStatusEmailAsync(int orderId, CancellationToken cancellationToken = default)
    {
        var order = await dbContext.Orders
            .Include(o => o.Items)
            .Include(o => o.User)
            .FirstOrDefaultAsync(o => o.Id == orderId, cancellationToken);

        if (order is null)
        {
            return new OrderEmailSendResult(false, "order_not_found");
        }

        var toEmail = order.User?.UserName;
        if (string.IsNullOrWhiteSpace(toEmail))
        {
            logger.LogWarning("Order {OrderId} has no user email; skipping status email.", orderId);
            return new OrderEmailSendResult(false, "missing_user_email");
        }

        var content = BuildStatusEmail(order);
        if (content is null)
        {
            logger.LogInformation("Skipping status email for order {OrderId} with status {Status}.", orderId, order.Status);
            return new OrderEmailSendResult(false, "status_not_supported");
        }

        var (subject, htmlBody, textBody) = content.Value;

        try
        {
            await emailSender.SendAsync(
                new EmailMessage(
                    ToEmail: toEmail,
                    Subject: subject,
                    HtmlBody: htmlBody,
                    TextBody: textBody,
                    ToName: order.User?.DisplayName),
                cancellationToken);

            return new OrderEmailSendResult(true, "sent");
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested) { throw; }
        catch (EmailNotConfiguredException ex)
        {
            logger.LogWarning("Order status email for order {OrderId} could not be sent: {Reason}", order.Id, ex.Message);
            return new OrderEmailSendResult(false, "email_not_configured", ex.Message);
        }
        catch (Exception ex)
        {
            logger.LogError("Failed sending order status email for order {OrderId}. Failure type {ErrorType}", order.Id, ex.GetType().Name);
            return new OrderEmailSendResult(false, "smtp_error", "Email delivery failed.");
        }
    }

    private static string BuildOrderConfirmationHtml(Order order, IReadOnlyDictionary<int, string> productTitles)
    {
        static string Money(decimal amount) => amount.ToString("0.00");
        const string Inr = "&#8377;";

        var sb = new StringBuilder();
        sb.Append("""
            <div style="font-family:Arial,Helvetica,sans-serif;max-width:720px;margin:0 auto;color:#111">
              <h2 style="margin:0 0 8px 0">Order confirmed</h2>
              <p style="margin:0 0 16px 0">Thanks for your purchase. Your payment was successful.</p>
        """);

        sb.Append($"<p style=\"margin:0 0 16px 0\"><b>Order ID:</b> {order.Id}<br/><b>Payment ID:</b> {WebUtility.HtmlEncode(order.RazorpayPaymentId ?? "-")}</p>");

        sb.Append("<h3 style=\"margin:16px 0 8px 0\">Shipping address</h3>");
        sb.Append("<p style=\"margin:0 0 16px 0;white-space:pre-line\">");
        sb.Append(WebUtility.HtmlEncode(order.ShippingAddress));
        sb.Append("</p>");

        sb.Append("""
              <h3 style="margin:0 0 8px 0">Items</h3>
              <table style="width:100%;border-collapse:collapse">
                <thead>
                  <tr>
                    <th align="left" style="border-bottom:1px solid #ddd;padding:8px 6px">Product</th>
                    <th align="right" style="border-bottom:1px solid #ddd;padding:8px 6px">Qty</th>
                    <th align="right" style="border-bottom:1px solid #ddd;padding:8px 6px">Unit</th>
                    <th align="right" style="border-bottom:1px solid #ddd;padding:8px 6px">Total</th>
                  </tr>
                </thead>
                <tbody>
        """);

        foreach (var item in order.Items.OrderBy(i => i.Id))
        {
            var title = productTitles.TryGetValue(item.ProductId, out var t) ? t : $"Product #{item.ProductId}";
            var lineTotal = item.UnitPrice * item.Quantity;
            sb.Append("<tr>");
            sb.Append($"<td style=\"border-bottom:1px solid #f0f0f0;padding:8px 6px\">{WebUtility.HtmlEncode(title)}</td>");
            sb.Append($"<td align=\"right\" style=\"border-bottom:1px solid #f0f0f0;padding:8px 6px\">{item.Quantity}</td>");
            sb.Append($"<td align=\"right\" style=\"border-bottom:1px solid #f0f0f0;padding:8px 6px\">{Inr}{Money(item.UnitPrice)}</td>");
            sb.Append($"<td align=\"right\" style=\"border-bottom:1px solid #f0f0f0;padding:8px 6px\">{Inr}{Money(lineTotal)}</td>");
            sb.Append("</tr>");
        }

        sb.Append("""
                </tbody>
              </table>
        """);

        sb.Append($"""
              <h3 style="margin:16px 0 8px 0">Summary</h3>
              <table style="width:100%;border-collapse:collapse">
                <tbody>
                  <tr><td style="padding:6px 0">Subtotal</td><td align="right" style="padding:6px 0">{Inr}{Money(order.SubtotalAmount)}</td></tr>
                  <tr><td style="padding:6px 0">Shipping</td><td align="right" style="padding:6px 0">{Inr}{Money(order.ShippingPrice)}</td></tr>
                  <tr><td style="padding:6px 0">Discount</td><td align="right" style="padding:6px 0">- {Inr}{Money(order.DiscountPrice)}</td></tr>
                  <tr><td style="padding:10px 0;border-top:1px solid #ddd"><b>Total</b></td><td align="right" style="padding:10px 0;border-top:1px solid #ddd"><b>{Inr}{Money(order.TotalAmount)}</b></td></tr>
                </tbody>
              </table>
              <hr style="border:none;border-top:1px solid #eee;margin:16px 0"/>
              <p style="margin:0;color:#666;font-size:12px">If you have questions, reply to this email.</p>
            </div>
        """);

        return sb.ToString();
    }

    private static (string Subject, string HtmlBody, string TextBody)? BuildStatusEmail(Order order)
    {
        var money = (decimal amount) => amount.ToString("0.00");
        const string inrHtml = "&#8377;";
        const string inrText = "INR ";

        string subject;
        string intro;
        string? refundLine = null;

        switch (order.Status)
        {
            case OrderStatus.Shipped:
                subject = $"Order #{order.Id} shipped";
                intro = "Good news! Your order has been shipped and is on the way.";
                break;
            case OrderStatus.Delivered:
                subject = $"Order #{order.Id} delivered";
                intro = "Your order was delivered. Thank you for shopping with us.";
                refundLine = "If something isn’t right, you can request a return within 7 days of delivery.";
                break;
            case OrderStatus.Cancelled:
                subject = $"Order #{order.Id} cancelled";
                intro = "Your order has been cancelled.";
                break;
            case OrderStatus.Returned:
                subject = $"Order #{order.Id} return processed";
                intro = "We have processed your return request.";
                break;
            default:
                return null;
        }

        if (order.PaymentStatus == PaymentStatus.Refunded)
        {
            refundLine ??= "A refund has been initiated to your original payment method.";
        }

        var safeAddress = WebUtility.HtmlEncode(order.ShippingAddress);

        var html = new StringBuilder();
        html.Append("""
            <div style="font-family:Arial,Helvetica,sans-serif;max-width:720px;margin:0 auto;color:#111">
        """);
        html.Append($"<h2 style=\"margin:0 0 8px 0\">{WebUtility.HtmlEncode(subject)}</h2>");
        html.Append($"<p style=\"margin:0 0 12px 0\">{WebUtility.HtmlEncode(intro)}</p>");
        html.Append($"<p style=\"margin:0 0 12px 0\"><b>Order ID:</b> {order.Id}</p>");
        html.Append("<h3 style=\"margin:12px 0 6px 0\">Shipping address</h3>");
        html.Append($"<p style=\"margin:0 0 12px 0;white-space:pre-line\">{safeAddress}</p>");
        html.Append("""
              <h3 style="margin:12px 0 6px 0">Summary</h3>
              <table style="width:100%;border-collapse:collapse">
                <tbody>
        """);
        html.Append($"<tr><td style=\"padding:6px 0\">Subtotal</td><td align=\"right\" style=\"padding:6px 0\">{inrHtml}{money(order.SubtotalAmount)}</td></tr>");
        html.Append($"<tr><td style=\"padding:6px 0\">Shipping</td><td align=\"right\" style=\"padding:6px 0\">{inrHtml}{money(order.ShippingPrice)}</td></tr>");
        html.Append($"<tr><td style=\"padding:6px 0\">Discount</td><td align=\"right\" style=\"padding:6px 0\">- {inrHtml}{money(order.DiscountPrice)}</td></tr>");
        html.Append($"<tr><td style=\"padding:10px 0;border-top:1px solid #ddd\"><b>Total</b></td><td align=\"right\" style=\"padding:10px 0;border-top:1px solid #ddd\"><b>{inrHtml}{money(order.TotalAmount)}</b></td></tr>");
        html.Append("""
                </tbody>
              </table>
        """);

        if (!string.IsNullOrWhiteSpace(refundLine))
        {
            html.Append($"<p style=\"margin:12px 0 0 0\">{WebUtility.HtmlEncode(refundLine)}</p>");
        }

        html.Append("<hr style=\"border:none;border-top:1px solid #eee;margin:16px 0\"/>");
        html.Append("<p style=\"margin:0;color:#666;font-size:12px\">If you have questions, reply to this email.</p>");
        html.Append("</div>");

        var textBuilder = new StringBuilder();
        textBuilder.AppendLine(subject);
        textBuilder.AppendLine(intro);
        textBuilder.AppendLine($"Order ID: {order.Id}");
        textBuilder.AppendLine("Summary:");
        textBuilder.AppendLine($"Subtotal: {inrText}{money(order.SubtotalAmount)}");
        textBuilder.AppendLine($"Shipping: {inrText}{money(order.ShippingPrice)}");
        textBuilder.AppendLine($"Discount: -{inrText}{money(order.DiscountPrice)}");
        textBuilder.AppendLine($"Total: {inrText}{money(order.TotalAmount)}");
        if (!string.IsNullOrWhiteSpace(order.ShippingAddress))
        {
            textBuilder.AppendLine("Shipping address:");
            textBuilder.AppendLine(order.ShippingAddress);
        }
        if (!string.IsNullOrWhiteSpace(refundLine))
        {
            textBuilder.AppendLine();
            textBuilder.AppendLine(refundLine);
        }

        return (subject, html.ToString(), textBuilder.ToString());
    }
}
