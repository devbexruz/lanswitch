using Lanswitch.Infrastructure.Data;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

namespace Lanswitch.Api.Middlewares;

/// <summary>
/// Admin tomonidan bloklangan foydalanuvchilarning barcha API so'rovlarini 403 bilan to'xtatadi.
/// Javobda <c>code = "USER_BLOCKED"</c> va bloklash sababi qaytariladi — frontend shu bo'yicha
/// "Hisobingiz bloklangan" ekranini ko'rsatadi.
/// </summary>
public class BlockedUserMiddleware
{
    private readonly RequestDelegate _next;

    public BlockedUserMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task Invoke(HttpContext context, AppDbContext dbContext)
    {
        var path = context.Request.Path.Value ?? string.Empty;

        // Faqat API; Telegram webhook va logout har doim ishlashi kerak
        if (!path.StartsWith("/api", StringComparison.OrdinalIgnoreCase) ||
            path.StartsWith("/api/bot", StringComparison.OrdinalIgnoreCase) ||
            path.StartsWith("/api/auth/logout", StringComparison.OrdinalIgnoreCase))
        {
            await _next(context);
            return;
        }

        long? userId = null;
        var claim = context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? context.User?.FindFirst("sub")?.Value;
        if (long.TryParse(claim, out var claimId)) userId = claimId;
        else if (context.Request.Headers.TryGetValue("X-User-Id", out var headerVal) && long.TryParse(headerVal, out var headerId))
            userId = headerId;

        if (userId.HasValue)
        {
            var info = await dbContext.Users.AsNoTracking()
                .Where(u => u.Id == userId.Value)
                .Select(u => new { u.IsBlocked, u.IsAdmin, u.BlockReason, u.BlockedAt })
                .FirstOrDefaultAsync();

            if (info != null && info.IsBlocked && !info.IsAdmin)
            {
                await WriteBlockedAsync(context, info.BlockReason, info.BlockedAt);
                return;
            }
        }

        await _next(context);
    }

    public static Task WriteBlockedAsync(HttpContext context, string? reason, DateTime? blockedAt)
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        return context.Response.WriteAsJsonAsync(new
        {
            code = "USER_BLOCKED",
            message = "Hisobingiz administrator tomonidan bloklangan.",
            reason,
            blockedAt
        });
    }
}
