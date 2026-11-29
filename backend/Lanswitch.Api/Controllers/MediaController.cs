using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Lanswitch.Application.Interfaces;
using Lanswitch.Domain.Entities;
using Lanswitch.Domain.Interfaces;
using Lanswitch.Infrastructure.Data;
using Lanswitch.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lanswitch.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MediaController : ControllerBase
{
    private readonly IGenericRepository<Media> _mediaRepository;
    private readonly IUploadQuotaService _quotaService;
    private readonly IPopularityScoringService _popularityService;

    public MediaController(
        IGenericRepository<Media> mediaRepository,
        IUploadQuotaService quotaService,
        IPopularityScoringService popularityService)
    {
        _mediaRepository = mediaRepository;
        _quotaService = quotaService;
        _popularityService = popularityService;
    }

    private long? GetCurrentUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
        if (long.TryParse(claim, out var id)) return id;
        if (Request.Headers.TryGetValue("X-User-Id", out var hVal) && long.TryParse(hVal, out var hId)) return hId;
        return null;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromServices] AppDbContext context,
        [FromQuery] string? tag = null,
        [FromQuery] string sortBy = "trending")
    {
        var isAdmin = User.IsInRole("Admin");

        var query = context.Medias
            .AsNoTracking()
            .Include(m => m.Categories)
            .Include(m => m.CreatorUser)
            .Include(m => m.MediaTags)
                .ThenInclude(mt => mt.Tag)
            .AsQueryable();

        if (!isAdmin)
        {
            query = query.Where(m => m.IsPublished);
        }

        if (!string.IsNullOrWhiteSpace(tag) && !tag.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            var slug = PopularityScoringService.NormalizeSlug(tag);
            query = query.Where(m => m.MediaTags.Any(mt => mt.Tag != null && mt.Tag.Slug == slug));
        }

        query = sortBy.ToLowerInvariant() switch
        {
            "popular" => query.OrderByDescending(m => m.PopularityScore).ThenByDescending(m => m.ViewsCount),
            "newest" => query.OrderByDescending(m => m.CreatedAt),
            _ => query.OrderByDescending(m => m.TrendingScore).ThenByDescending(m => m.PopularityScore).ThenByDescending(m => m.CreatedAt)
        };

        var mediaList = await query
            .Select(m => new
            {
                m.Id,
                m.Token,
                m.Title,
                m.Description,
                m.SourceType,
                // Rule: YouTube links never belong to any user
                CreatorUserId = m.SourceType == "YouTube" ? null : m.CreatorUserId,
                CreatorFullName = m.SourceType == "YouTube" ? null : (m.CreatorUser != null ? m.CreatorUser.FullName : null),
                CreatorAvatarUrl = m.SourceType == "YouTube" ? null : (m.CreatorUser != null ? (m.CreatorUser.AvatarUrl ?? m.CreatorUser.ProfileImage) : null),
                m.YouTubeVideoId,
                m.YouTubeChannelName,
                m.YouTubeChannelAvatarUrl,
                m.LanguageId,
                m.VideoUrl,
                m.Level,
                CategoryIds = m.Categories.Select(c => c.Id).ToList(),
                Tags = m.MediaTags.OrderByDescending(mt => mt.RelevanceWeight).Where(mt => mt.Tag != null).Select(mt => mt.Tag!.Name).ToList(),
                m.ThumbnailUrl,
                m.DurationalMinutes,
                DurationSeconds = m.DurationSeconds > 0 ? m.DurationSeconds : (m.DurationalMinutes ?? 0) * 60,
                m.IsFilm,
                m.ViewsCount,
                m.PopularityScore,
                m.TrendingScore,
                m.EmbeddingStatus,
                m.IsPublished,
                m.CreatedAt,
                EpisodeCount = 0
            })
            .ToListAsync();

        return Ok(mediaList);
    }

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories([FromServices] AppDbContext context)
    {
        var categories = await context.Categories.ToListAsync();
        return Ok(categories);
    }

    public record CreateCategoryRequest(string Name);

    [HttpPost("categories")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateCategory([FromBody] CreateCategoryRequest request, [FromServices] AppDbContext context)
    {
        if (string.IsNullOrWhiteSpace(request.Name)) return BadRequest();
        var category = new Category { Name = request.Name };
        context.Categories.Add(category);
        await context.SaveChangesAsync();
        return Ok(category);
    }

    [HttpPut("categories/{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateCategory(long id, [FromBody] CreateCategoryRequest request, [FromServices] AppDbContext context)
    {
        var category = await context.Categories.FindAsync(id);
        if (category == null) return NotFound();
        if (string.IsNullOrWhiteSpace(request.Name)) return BadRequest();

        category.Name = request.Name;
        await context.SaveChangesAsync();
        return Ok(category);
    }

    [HttpDelete("categories/{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteCategory(long id, [FromServices] AppDbContext context)
    {
        var category = await context.Categories.FindAsync(id);
        if (category == null) return NotFound();

        context.Categories.Remove(category);
        await context.SaveChangesAsync();
        return Ok(new { message = "Category deleted" });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteMedia(long id, [FromServices] AppDbContext context)
    {
        var media = await context.Medias.FindAsync(id);
        if (media == null) return NotFound();

        var currentUserId = GetCurrentUserId();
        var isAdmin = User.IsInRole("Admin");
        if (!isAdmin && (!currentUserId.HasValue || media.CreatorUserId != currentUserId.Value))
        {
            return Forbid();
        }

        context.Medias.Remove(media);
        await context.SaveChangesAsync();

        return Ok(new { message = "Media deleted successfully" });
    }

    public record CreateMediaRequest(
        string Title,
        string Description,
        bool IsFilm,
        string ThumbnailUrl,
        long? LanguageId,
        string? Level,
        List<long>? CategoryIds,
        string? VideoUrl = null,
        bool? IsPublished = true,
        string? SourceType = null,
        List<string>? Tags = null,
        int? DurationSeconds = null,
        long? FileSizeBytes = null,
        long? PlaylistId = null
    );

    [HttpPost]
    public async Task<IActionResult> CreateMedia([FromBody] CreateMediaRequest request, [FromServices] AppDbContext context)
    {
        var currentUserId = GetCurrentUserId();
        var ytId = TelegramBotAppService.ExtractYouTubeVideoId(request.VideoUrl);
        bool isYouTube = !string.IsNullOrEmpty(ytId) || string.Equals(request.SourceType, "YouTube", StringComparison.OrdinalIgnoreCase);

        string resolvedTitle = request.Title;
        string resolvedThumb = request.ThumbnailUrl;
        string? resolvedChannel = null;

        if (isYouTube && !string.IsNullOrEmpty(ytId))
        {
            var (ytTitle, ytChannel, ytThumb) = await TelegramBotAppService.FetchYouTubeOEmbedAsync(ytId);
            if (string.IsNullOrWhiteSpace(resolvedTitle)) resolvedTitle = ytTitle;
            if (string.IsNullOrWhiteSpace(resolvedThumb)) resolvedThumb = ytThumb;
            resolvedChannel = ytChannel;
        }
        else if (currentUserId.HasValue && currentUserId.Value > 0)
        {
            // Validate upload quota for non-YouTube video uploads (Free: 1/day, 5/month, 30m, 500MB | Premium: 5/day, 60/month, 1GB)
            var validation = await _quotaService.ValidateVideoUploadAsync(currentUserId.Value, request.FileSizeBytes, request.DurationSeconds);
            if (!validation.IsAllowed)
            {
                return StatusCode(429, new
                {
                    code = validation.ErrorCode,
                    message = validation.ErrorMessage,
                    quota = validation.QuotaStatus
                });
            }
        }

        var newMedia = new Media
        {
            Title = string.IsNullOrWhiteSpace(resolvedTitle) ? "Yangi Video" : resolvedTitle.Trim(),
            Description = request.Description ?? "",
            SourceType = isYouTube ? "YouTube" : "Upload",
            // Rule: YouTube links never belong to any user profile!
            CreatorUserId = isYouTube ? null : currentUserId,
            YouTubeVideoId = ytId,
            YouTubeChannelName = resolvedChannel,
            IsFilm = true,
            ThumbnailUrl = string.IsNullOrWhiteSpace(resolvedThumb)
                ? "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?q=80&w=1200&auto=format&fit=crop"
                : resolvedThumb,
            LanguageId = request.LanguageId ?? 2,
            Level = request.Level ?? "B1",
            VideoUrl = request.VideoUrl ?? "",
            DurationSeconds = request.DurationSeconds ?? 0,
            DurationalMinutes = request.DurationSeconds.HasValue ? Math.Max(1, (int)Math.Round(request.DurationSeconds.Value / 60.0)) : null,
            FileSizeBytes = request.FileSizeBytes,
            IsPublished = true, // All videos are Public!
            EmbeddingStatus = "Pending"
        };

        if (request.CategoryIds != null && request.CategoryIds.Any())
        {
            var categories = await context.Categories.Where(c => request.CategoryIds.Contains(c.Id)).ToListAsync();
            newMedia.Categories = categories;
        }
        else
        {
            var defaultCategory = await context.Categories.FirstOrDefaultAsync();
            if (defaultCategory != null) newMedia.Categories.Add(defaultCategory);
        }

        context.Medias.Add(newMedia);
        await context.SaveChangesAsync();

        // Attach tags if provided
        if (request.Tags != null && request.Tags.Count > 0)
        {
            await _popularityService.AttachTagsToMediaAsync(newMedia.Id, request.Tags, newMedia.LanguageId, isAiGenerated: false);
        }

        // If PlaylistId was specified (e.g. adding to a Serial, Tutorial, or Playlist), link it
        if (request.PlaylistId.HasValue && request.PlaylistId.Value > 0)
        {
            var playlist = await context.Playlists.Include(p => p.Items).FirstOrDefaultAsync(p => p.Id == request.PlaylistId.Value);
            if (playlist != null)
            {
                int nextOrder = playlist.Items.Count > 0 ? playlist.Items.Max(i => i.OrderIndex) + 1 : 1;
                context.PlaylistItems.Add(new PlaylistItem
                {
                    PlaylistId = playlist.Id,
                    MediaId = newMedia.Id,
                    OrderIndex = nextOrder
                });
                playlist.ItemsCount = playlist.Items.Count + 1;
                await context.SaveChangesAsync();
            }
        }

        // Enqueue EmbeddingJob (1-2 minute background worker)
        await _popularityService.EnqueueMediaEmbeddingJobsAsync(newMedia.Id, includeSubtitles: false);
        await _popularityService.RecalculateMediaScoresAsync(newMedia.Id);

        return Ok(newMedia);
    }

    [HttpPost("{id}/publish")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> PublishMedia(long id, [FromServices] AppDbContext context)
    {
        var media = await context.Medias.FindAsync(id);
        if (media == null) return NotFound();

        media.IsPublished = true;
        await context.SaveChangesAsync();

        return Ok(new { message = "Media e'lon qilindi", isPublished = true });
    }

    [HttpPost("{id}/unpublish")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UnpublishMedia(long id, [FromServices] AppDbContext context)
    {
        var media = await context.Medias.FindAsync(id);
        if (media == null) return NotFound();

        media.IsPublished = false;
        await context.SaveChangesAsync();

        return Ok(new { message = "Media yashirildi", isPublished = false });
    }

    [HttpPut("{id}/toggle-type")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ToggleType(long id, [FromServices] AppDbContext context)
    {
        var media = await context.Medias.FindAsync(id);
        if (media == null) return NotFound();

        media.IsFilm = !media.IsFilm;
        await context.SaveChangesAsync();

        return Ok(new { message = "Media type toggled", isFilm = media.IsFilm });
    }

    public record UpdateMediaRequest(
        string Title,
        string Description,
        bool IsFilm,
        string ThumbnailUrl,
        long? LanguageId,
        string? Level,
        List<long>? CategoryIds,
        string? VideoUrl = null,
        List<string>? Tags = null
    );

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateMedia(long id, [FromBody] UpdateMediaRequest request, [FromServices] AppDbContext context)
    {
        var media = await context.Medias
            .Include(m => m.Categories)
            .FirstOrDefaultAsync(m => m.Id == id);
        if (media == null) return NotFound();

        var currentUserId = GetCurrentUserId();
        var isAdmin = User.IsInRole("Admin");
        if (!isAdmin && (!currentUserId.HasValue || media.CreatorUserId != currentUserId.Value))
        {
            return Forbid();
        }

        media.Title = request.Title;
        media.Description = request.Description;
        if (!string.IsNullOrWhiteSpace(request.ThumbnailUrl))
        {
            media.ThumbnailUrl = request.ThumbnailUrl;
        }

        if (request.VideoUrl != null)
        {
            media.VideoUrl = request.VideoUrl;
            var ytId = TelegramBotAppService.ExtractYouTubeVideoId(request.VideoUrl);
            if (!string.IsNullOrEmpty(ytId))
            {
                media.SourceType = "YouTube";
                media.CreatorUserId = null;
                media.YouTubeVideoId = ytId;
            }
        }

        if (request.LanguageId.HasValue && request.LanguageId > 0)
        {
            media.LanguageId = request.LanguageId.Value;
        }

        if (!string.IsNullOrWhiteSpace(request.Level))
        {
            media.Level = request.Level;
        }

        if (request.CategoryIds != null)
        {
            media.Categories.Clear();
            var categories = await context.Categories.Where(c => request.CategoryIds.Contains(c.Id)).ToListAsync();
            foreach (var cat in categories)
            {
                media.Categories.Add(cat);
            }
        }

        await context.SaveChangesAsync();

        if (request.Tags != null && request.Tags.Count > 0)
        {
            await _popularityService.AttachTagsToMediaAsync(media.Id, request.Tags, media.LanguageId, isAiGenerated: false);
        }

        await _popularityService.EnqueueMediaEmbeddingJobsAsync(media.Id, includeSubtitles: false);

        return Ok(media);
    }

    [HttpGet("{identifier}")]
    public async Task<IActionResult> GetById(string identifier, [FromServices] AppDbContext context)
    {
        var query = context.Medias
            .AsNoTracking()
            .Include(m => m.Categories)
            .Include(m => m.CreatorUser)
            .Include(m => m.MediaTags)
                .ThenInclude(mt => mt.Tag)
            .Include(m => m.PlaylistItems)
                .ThenInclude(pi => pi.Playlist);

        Media? media;
        if (long.TryParse(identifier, out var id))
        {
            media = await query.FirstOrDefaultAsync(m => m.Id == id || m.Token == identifier);
        }
        else
        {
            media = await query.FirstOrDefaultAsync(m => m.Token == identifier);
        }

        if (media == null) return NotFound();

        var currentUserId = GetCurrentUserId() ?? 0;

        var likesCount = await context.MediaLikes.CountAsync(ml => ml.MediaId == media.Id && !ml.IsDislike);
        var dislikesCount = await context.MediaLikes.CountAsync(ml => ml.MediaId == media.Id && ml.IsDislike);
        var userLike = currentUserId > 0
            ? await context.MediaLikes.FirstOrDefaultAsync(ml => ml.MediaId == media.Id && ml.UserId == currentUserId)
            : null;

        bool isSubscribedToCreator = false;
        if (currentUserId > 0 && media.CreatorUserId.HasValue && media.SourceType != "YouTube")
        {
            isSubscribedToCreator = await context.UserFollows
                .AnyAsync(uf => uf.FollowerId == currentUserId && uf.FollowingId == media.CreatorUserId.Value);
        }

        var result = new
        {
            media.Id,
            media.Token,
            media.Title,
            media.Description,
            media.SourceType,
            CreatorUserId = media.SourceType == "YouTube" ? null : media.CreatorUserId,
            CreatorFullName = media.SourceType == "YouTube" ? null : media.CreatorUser?.FullName,
            CreatorAvatarUrl = media.SourceType == "YouTube" ? null : (media.CreatorUser?.AvatarUrl ?? media.CreatorUser?.ProfileImage),
            CreatorSubscribersCount = media.SourceType == "YouTube" ? 0 : (media.CreatorUser?.SubscribersCount ?? 0),
            IsSubscribedToCreator = isSubscribedToCreator,
            media.YouTubeVideoId,
            media.YouTubeChannelName,
            media.YouTubeChannelAvatarUrl,
            media.VideoUrl,
            media.ThumbnailUrl,
            media.Level,
            media.LanguageId,
            media.IsFilm,
            media.DurationalMinutes,
            DurationSeconds = media.DurationSeconds > 0 ? media.DurationSeconds : (media.DurationalMinutes ?? 0) * 60,
            media.ViewsCount,
            media.PopularityScore,
            media.TrendingScore,
            media.IsPublished,
            LikesCount = likesCount,
            DislikesCount = dislikesCount,
            UserHasLiked = userLike != null && !userLike.IsDislike,
            UserHasDisliked = userLike != null && userLike.IsDislike,
            CategoryIds = media.Categories.Select(c => c.Id).ToList(),
            Tags = media.MediaTags.OrderByDescending(mt => mt.RelevanceWeight).Where(mt => mt.Tag != null).Select(mt => mt.Tag!.Name).ToList(),
            Playlists = media.PlaylistItems.Where(pi => pi.Playlist != null).Select(pi => new
            {
                pi.PlaylistId,
                pi.Playlist!.Title,
                pi.Playlist.Type,
                pi.OrderIndex
            }).ToList(),
            Episodes = Array.Empty<object>()
        };

        return Ok(result);
    }

    [HttpPost("{id}/like")]
    public async Task<IActionResult> ToggleLike(long id, [FromServices] AppDbContext context)
    {
        var userId = GetCurrentUserId() ?? 0;
        if (userId <= 0)
        {
            return Unauthorized(new { message = "Faqat tizimga kirgan foydalanuvchilar like bosa oladi." });
        }

        var media = await context.Medias.FindAsync(id);
        if (media == null) return NotFound();

        int delta = 0;
        var existing = await context.MediaLikes.FirstOrDefaultAsync(ml => ml.MediaId == id && ml.UserId == userId);
        if (existing == null)
        {
            context.MediaLikes.Add(new MediaLike { MediaId = id, UserId = userId, IsDislike = false });
            delta = 1;
        }
        else if (existing.IsDislike)
        {
            existing.IsDislike = false;
            delta = 1;
        }
        else
        {
            context.MediaLikes.Remove(existing);
            delta = -1;
        }

        await context.SaveChangesAsync();
        await _popularityService.RecordLikeActivityAsync(id, userId, delta);

        var likesCount = await context.MediaLikes.CountAsync(ml => ml.MediaId == id && !ml.IsDislike);
        var dislikesCount = await context.MediaLikes.CountAsync(ml => ml.MediaId == id && ml.IsDislike);
        var current = await context.MediaLikes.FirstOrDefaultAsync(ml => ml.MediaId == id && ml.UserId == userId);

        return Ok(new
        {
            likesCount,
            dislikesCount,
            userHasLiked = current != null && !current.IsDislike,
            userHasDisliked = current != null && current.IsDislike
        });
    }

    [HttpPost("{id}/dislike")]
    public async Task<IActionResult> ToggleDislike(long id, [FromServices] AppDbContext context)
    {
        var userId = GetCurrentUserId() ?? 0;
        if (userId <= 0)
        {
            return Unauthorized(new { message = "Faqat tizimga kirgan foydalanuvchilar dislike bosa oladi." });
        }

        var media = await context.Medias.FindAsync(id);
        if (media == null) return NotFound();

        var existing = await context.MediaLikes.FirstOrDefaultAsync(ml => ml.MediaId == id && ml.UserId == userId);
        if (existing == null)
        {
            context.MediaLikes.Add(new MediaLike { MediaId = id, UserId = userId, IsDislike = true });
        }
        else if (!existing.IsDislike)
        {
            existing.IsDislike = true;
        }
        else
        {
            context.MediaLikes.Remove(existing);
        }

        await context.SaveChangesAsync();
        await _popularityService.RecalculateMediaScoresAsync(id);

        var likesCount = await context.MediaLikes.CountAsync(ml => ml.MediaId == id && !ml.IsDislike);
        var dislikesCount = await context.MediaLikes.CountAsync(ml => ml.MediaId == id && ml.IsDislike);
        var current = await context.MediaLikes.FirstOrDefaultAsync(ml => ml.MediaId == id && ml.UserId == userId);

        return Ok(new
        {
            likesCount,
            dislikesCount,
            userHasLiked = current != null && !current.IsDislike,
            userHasDisliked = current != null && current.IsDislike
        });
    }

    [HttpGet("{id}/reactions")]
    public async Task<IActionResult> GetReactions(long id, [FromServices] AppDbContext context)
    {
        var userId = GetCurrentUserId() ?? 0;

        var likesCount = await context.MediaLikes.CountAsync(ml => ml.MediaId == id && !ml.IsDislike);
        var dislikesCount = await context.MediaLikes.CountAsync(ml => ml.MediaId == id && ml.IsDislike);
        var current = userId > 0 ? await context.MediaLikes.FirstOrDefaultAsync(ml => ml.MediaId == id && ml.UserId == userId) : null;

        return Ok(new
        {
            likesCount,
            dislikesCount,
            userHasLiked = current != null && !current.IsDislike,
            userHasDisliked = current != null && current.IsDislike
        });
    }

    [HttpPost("{id}/view")]
    public async Task<IActionResult> IncrementViewCount(long id, [FromServices] AppDbContext context)
    {
        var media = await context.Medias.FindAsync(id);
        if (media == null) return NotFound();

        var userId = GetCurrentUserId();
        await _popularityService.RecordWatchActivityAsync(id, userId, watchedSecondsDelta: 5, retentionRatio: 0.1, isNewView: true);

        return Ok(new { viewsCount = media.ViewsCount });
    }
}
