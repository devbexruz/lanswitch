using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Lanswitch.Application.Interfaces;
using Lanswitch.Domain.Entities;
using Lanswitch.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lanswitch.Api.Controllers;

[ApiController]
[Route("api/profiles")]
public class ProfileController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IUploadQuotaService _quotaService;

    public ProfileController(AppDbContext db, IUploadQuotaService quotaService)
    {
        _db = db;
        _quotaService = quotaService;
    }

    private long? GetCurrentUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
        if (long.TryParse(claim, out var id)) return id;
        if (Request.Headers.TryGetValue("X-User-Id", out var hVal) && long.TryParse(hVal, out var hId)) return hId;
        return null;
    }

    [HttpGet("{userId:long}")]
    public async Task<IActionResult> GetPublicProfile(long userId)
    {
        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId);
        if (user == null)
            return NotFound(new { message = "Profil topilmadi." });

        var currentUserId = GetCurrentUserId();
        bool isSubscribedByMe = currentUserId.HasValue &&
            await _db.UserFollows.AnyAsync(uf => uf.FollowerId == currentUserId.Value && uf.FollowingId == userId);

        // User's uploaded videos (Note: YouTube links have CreatorUserId = null, so only actual uploads appear here!)
        var uploadedVideos = await _db.Medias
            .AsNoTracking()
            .Include(m => m.MediaTags)
                .ThenInclude(mt => mt.Tag)
            .Where(m => m.CreatorUserId == userId && m.SourceType == "Upload" && m.IsPublished)
            .OrderByDescending(m => m.CreatedAt)
            .Select(m => new
            {
                m.Id,
                m.Title,
                m.Description,
                m.SourceType,
                m.VideoUrl,
                m.ThumbnailUrl,
                m.Level,
                m.LanguageId,
                m.DurationSeconds,
                m.ViewsCount,
                m.PopularityScore,
                m.CreatedAt,
                Tags = m.MediaTags.Where(mt => mt.Tag != null).Select(mt => mt.Tag!.Name).ToList()
            })
            .ToListAsync();

        // User's Tutorials and Playlists
        var playlists = await _db.Playlists
            .AsNoTracking()
            .Include(p => p.Items)
                .ThenInclude(i => i.Media)
            .Where(p => p.CreatorUserId == userId && p.IsPublished)
            .OrderByDescending(p => p.CreatedAt)
            .Select(p => new
            {
                p.Id,
                p.Title,
                p.Description,
                p.Type, // "Tutorial", "Playlist", "Serial"
                p.Level,
                p.LanguageId,
                ItemsCount = p.Items.Count,
                p.ViewsCount,
                ThumbnailUrl = !string.IsNullOrEmpty(p.ThumbnailUrl)
                    ? p.ThumbnailUrl
                    : p.Items.OrderBy(i => i.OrderIndex).Select(i => i.Media != null ? i.Media.ThumbnailUrl : null).FirstOrDefault(),
                p.CreatedAt
            })
            .ToListAsync();

        return Ok(new
        {
            user.Id,
            user.FullName,
            user.Username,
            user.Bio,
            AvatarUrl = user.AvatarUrl ?? user.ProfileImage,
            user.IsPremium,
            user.SubscribersCount,
            user.FollowingCount,
            IsSubscribedByMe = isSubscribedByMe,
            UploadedVideosCount = uploadedVideos.Count,
            UploadedVideos = uploadedVideos,
            Tutorials = playlists.Where(p => p.Type == "Tutorial").ToList(),
            Playlists = playlists.Where(p => p.Type != "Tutorial").ToList()
        });
    }

    [HttpPost("{targetUserId:long}/follow")]
    public async Task<IActionResult> ToggleFollow(long targetUserId, [FromQuery] long? followerId = null)
    {
        var currentUserId = followerId ?? GetCurrentUserId();
        if (!currentUserId.HasValue || currentUserId.Value <= 0)
            return Unauthorized(new { message = "Obuna bo'lish uchun tizimga kiring." });

        if (currentUserId.Value == targetUserId)
            return BadRequest(new { message = "O'zingizning profilingizga obuna bo'la olmaysiz." });

        var targetUser = await _db.Users.FirstOrDefaultAsync(u => u.Id == targetUserId);
        var currentUser = await _db.Users.FirstOrDefaultAsync(u => u.Id == currentUserId.Value);
        if (targetUser == null || currentUser == null)
            return NotFound(new { message = "Foydalanuvchi topilmadi." });

        var existing = await _db.UserFollows
            .FirstOrDefaultAsync(uf => uf.FollowerId == currentUser.Id && uf.FollowingId == targetUser.Id);

        bool isSubscribed;
        if (existing != null)
        {
            _db.UserFollows.Remove(existing);
            isSubscribed = false;
        }
        else
        {
            _db.UserFollows.Add(new UserFollow
            {
                FollowerId = currentUser.Id,
                FollowingId = targetUser.Id
            });
            isSubscribed = true;

            _db.AppNotifications.Add(new AppNotification
            {
                UserId = targetUser.Id,
                Title = "🔔 Yangi Obunachi!",
                Message = $"{currentUser.FullName} sizning profilingizga obuna bo'ldi.",
                Type = "info",
                Link = $"/profile/{currentUser.Id}"
            });
        }

        await _db.SaveChangesAsync();

        targetUser.SubscribersCount = await _db.UserFollows.CountAsync(uf => uf.FollowingId == targetUser.Id);
        currentUser.FollowingCount = await _db.UserFollows.CountAsync(uf => uf.FollowerId == currentUser.Id);
        await _db.SaveChangesAsync();

        return Ok(new
        {
            isSubscribed,
            subscribersCount = targetUser.SubscribersCount
        });
    }

    [HttpGet("me/quota")]
    public async Task<IActionResult> GetMyUploadQuota([FromQuery] long? userId = null)
    {
        var uid = userId ?? GetCurrentUserId() ?? 0;
        var status = await _quotaService.GetUserQuotaStatusAsync(uid);

        return Ok(new
        {
            quota = status,
            plans = new[]
            {
                new
                {
                    planId = "Free",
                    name = "Bepul (Free)",
                    monthlyPrice = 0,
                    totalPrice = 0,
                    maxDailyUploads = 1,
                    maxMonthlyUploads = 5,
                    maxDurationMinutes = 30,
                    maxFileSizeMb = 500
                },
                new
                {
                    planId = "Monthly_44000",
                    name = "Creator Premium (1 Oylik Sinov)",
                    monthlyPrice = 44000,
                    totalPrice = 44000,
                    maxDailyUploads = 5,
                    maxMonthlyUploads = 60,
                    maxDurationMinutes = 240,
                    maxFileSizeMb = 1024
                },
                new
                {
                    planId = "Yearly_29000",
                    name = "Creator Premium (Yillik Paket - 34% Tejamkor)",
                    monthlyPrice = 29000,
                    totalPrice = 348000,
                    maxDailyUploads = 5,
                    maxMonthlyUploads = 60,
                    maxDurationMinutes = 240,
                    maxFileSizeMb = 1024
                }
            }
        });
    }

    [HttpPost("admin/{userId:long}/grant-premium")]
    public async Task<IActionResult> GrantCreatorPremium(long userId, [FromBody] GrantCreatorPremiumRequest req)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);
        if (user == null) return NotFound(new { message = "Foydalanuvchi topilmadi." });

        bool isYearly = string.Equals(req.PlanType, "Yearly_29000", StringComparison.OrdinalIgnoreCase);
        user.IsPremium = true;
        user.PremiumPlanType = isYearly ? "Yearly_29000" : "Monthly_44000";
        user.PremiumExpiresAt = isYearly ? DateTime.UtcNow.AddYears(1) : DateTime.UtcNow.AddMonths(1);

        await _db.SaveChangesAsync();
        return Ok(new
        {
            message = "Creator Premium muvaffaqiyatli faollashtirildi!",
            user.Id,
            user.IsPremium,
            user.PremiumPlanType,
            user.PremiumExpiresAt
        });
    }
}

public class GrantCreatorPremiumRequest
{
    public string PlanType { get; set; } = "Yearly_29000"; // "Monthly_44000" | "Yearly_29000"
}
