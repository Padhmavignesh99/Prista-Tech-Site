using API.Data;
using API.DTOs;
using API.Mappers;
using API.Models;
using API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CartController(AppDbContext dbContext) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetMine()
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(claim, out var userId))
        {
            return Unauthorized();
        }
        var cart = await dbContext.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.UserId == userId);

        if (cart is null)
        {
            return Ok(new CartResponseDto(
                0,
                userId.ToString(),
                0,
                0,
                0,
                0,
                DateTime.UtcNow,
                []
            ));
        }

        var productIds = cart.Items.Select(item => item.ProductId).Distinct().ToList();
        var products = await dbContext.Products.AsNoTracking().Include(product => product.ProductPlans)
            .Where(product => productIds.Contains(product.ProductId) && product.IsActive == true)
            .ToDictionaryAsync(product => product.ProductId);
        foreach (var item in cart.Items)
        {
            if (products.TryGetValue(item.ProductId, out var product)) item.UnitPrice = ResolveCartUnitPrice(product);
        }
        cart.UpdatedAtUtc = DateTime.UtcNow;
        await dbContext.SaveChangesAsync();
        return Ok(cart.ToDto());
    }

    [HttpPut]
    public async Task<IActionResult> Upsert([FromBody] CartUpsertRequest request)
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(claim, out var userId))
        {
            return Unauthorized();
        }
        var shippingPrice = Math.Max(0, request.ShippingPrice);
        var discountPrice = Math.Max(0, request.DiscountPrice);

        var productIds = request.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await dbContext.Products
            .AsNoTracking()
            .Include(p => p.ProductPlans)
            .Where(p => productIds.Contains(p.ProductId) && p.IsActive == true)
            .ToDictionaryAsync(p => p.ProductId);

        if (products.Count != productIds.Count)
        {
            return BadRequest("One or more cart products are invalid or inactive.");
        }

        var cart = await dbContext.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.UserId == userId);

        if (cart is null)
        {
            cart = new Cart
            {
                UserId = userId
            };
            dbContext.Carts.Add(cart);
        }

        cart.ShippingPrice = shippingPrice;
        cart.DiscountPrice = discountPrice;
        cart.UpdatedAtUtc = DateTime.UtcNow;

        dbContext.CartItems.RemoveRange(cart.Items);
        cart.Items.Clear();

        foreach (var item in request.Items)
        {
            if (item.Quantity <= 0)
            {
                return BadRequest("Quantity should be greater than zero.");
            }

            cart.Items.Add(new CartItem
            {
                ProductId = item.ProductId,
                Quantity = item.Quantity,
                UnitPrice = ResolveCartUnitPrice(products[item.ProductId])
            });
        }

        var subtotal = cart.Items.Sum(i => i.UnitPrice * i.Quantity);
        if (discountPrice > subtotal + shippingPrice)
        {
            return BadRequest("Discount price cannot exceed subtotal plus shipping.");
        }

        await dbContext.SaveChangesAsync();
        return Ok(cart.ToDto());
    }

    private static decimal ResolveCartUnitPrice(Product product)
    {
        var plans = product.ProductPlans.Where(p => p.IsActive != false).ToList();
        if (plans.Count == 0)
        {
            return 0;
        }

        if (product.IsApp == true)
        {
            // For software in cart, use the shortest-duration plan.
            return plans
                .Where(p => p.PlanType == "Individual" && p.DurationInMonths > 0)
                .OrderBy(p => p.DurationInMonths)
                .Select(p => ProductOfferPricing.EffectivePrice(product, p, DateTime.UtcNow))
                .FirstOrDefault();
        }

        var duration0 = plans
            .Where(p => p.PlanType == "Individual" && p.DurationInMonths == 0)
            .OrderBy(p => p.ProductPlanId)
            .Select(p => ProductOfferPricing.EffectivePrice(product, p, DateTime.UtcNow))
            .FirstOrDefault();

        if (duration0 > 0)
        {
            return duration0;
        }

        // If a product doesn't have a 0-month plan, fall back to the shortest positive-duration plan.
        return plans
            .Where(p => p.PlanType == "Individual" && p.DurationInMonths > 0)
            .OrderBy(p => p.DurationInMonths)
            .Select(p => ProductOfferPricing.EffectivePrice(product, p, DateTime.UtcNow))
            .FirstOrDefault();
    }

    [HttpDelete]
    public async Task<IActionResult> Clear()
    {
        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!long.TryParse(claim, out var userId))
        {
            return Unauthorized();
        }
        var cart = await dbContext.Carts
            .Include(c => c.Items)
            .FirstOrDefaultAsync(c => c.UserId == userId);

        if (cart is null)
        {
            return NoContent();
        }

        dbContext.CartItems.RemoveRange(cart.Items);
        cart.Items.Clear();
        cart.ShippingPrice = 0;
        cart.DiscountPrice = 0;
        cart.UpdatedAtUtc = DateTime.UtcNow;

        await dbContext.SaveChangesAsync();
        return NoContent();
    }
}
