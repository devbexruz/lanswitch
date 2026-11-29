using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Lanswitch.Application.Interfaces;
using Lanswitch.Domain.Entities;
using Lanswitch.Infrastructure.Data;
using Lanswitch.Infrastructure.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lanswitch.Api.Controllers;

[ApiController]
[Route("api/playlists")]
public class PlaylistController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IPopularityScoringService _popularityService;

    public PlaylistController(AppDbContext db, IPopularityScoringService popularityService)
    {
        _db = db;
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
        [FromQuery] string? type = null,
        [FromQuery] long? creatorUserId = null,
        [FromQuery] long? languageId = null)
    {
        var query = _db.Playlists
            .AsNoTracking()
            .Include(p => p.CreatorUser)
            .Include(p => p.Items)
                .ThenInclude(i => i.Media)
            .Where(p => p.IsPublished);

        if (!string.IsNullOrWhiteSpace(type) && !type.Equals("ALL", StringComparison.OrdinalIgnoreCase))
        {
            query = query.Where(p => p.Type == type);
        }

        if (creatorUserId.HasValue && creatorUserId.Value > 0)
        {
            query = query.Where(p => p.CreatorUserId == creatorUserId.Value);
        }

        if (languageId.HasValue && languageId.Value > 0)
        {
            query = query.Where(p => p.LanguageId == languageId.Value);
        }

        var list = await query
            .OrderByDescending(p => p.ViewsCount)
            .ThenByDescending(p => p.CreatedAt)
            .Select(p => new
            {
                p.Id,
                p.Title,
                p.Description,
                p.Type, // "Serial", "Tutorial", "Playlist"
                p.LanguageId,
                p.Level,
                p.CreatorUserId,
                CreatorFullName = p.CreatorUser != null ? p.CreatorUser.FullName : "Lanswitch",
                CreatorAvatarUrl = p.CreatorUser != null ? (p.CreatorUser.AvatarUrl ?? p.CreatorUser.ProfileImage) : null,
                ThumbnailUrl = !string.IsNullOrEmpty(p.ThumbnailUrl)
                    ? p.ThumbnailUrl
                    : p.Items.OrderBy(i => i.OrderIndex).Select(i => i.Media != null ? i.Media.ThumbnailUrl : null).FirstOrDefault(),
                ItemsCount = p.Items.Count,
                p.ViewsCount,
                p.CreatedAt
            })
            .ToListAsync();

        return Ok(list);
    }

    [HttpGet("{id:long}")]
    public async Task<IActionResult> GetById(long id)
    {
        var playlist = await _db.Playlists
            .Include(p => p.CreatorUser)
            .Include(p => p.Items.OrderBy(i => i.OrderIndex))
                .ThenInclude(i => i.Media)
                    .ThenInclude(m => m!.CreatorUser)
            .Include(p => p.Items)
                .ThenInclude(i => i.Media)
                    .ThenInclude(m => m!.MediaTags)
                        .ThenInclude(mt => mt.Tag)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (playlist == null)
            return NotFound(new { message = "Playlist topilmadi" });

        playlist.ViewsCount += 1;
        await _db.SaveChangesAsync();

        return Ok(new
        {
            playlist.Id,
            playlist.Title,
            playlist.Description,
            playlist.Type,
            playlist.LanguageId,
            playlist.Level,
            playlist.CreatorUserId,
            CreatorFullName = playlist.CreatorUser?.FullName ?? "Lanswitch",
            CreatorAvatarUrl = playlist.CreatorUser?.AvatarUrl ?? playlist.CreatorUser?.ProfileImage,
            ThumbnailUrl = !string.IsNullOrEmpty(playlist.ThumbnailUrl)
                ? playlist.ThumbnailUrl
                : playlist.Items.OrderBy(i => i.OrderIndex).FirstOrDefault()?.Media?.ThumbnailUrl,
            ItemsCount = playlist.Items.Count,
            playlist.ViewsCount,
            playlist.CreatedAt,
            Items = playlist.Items.OrderBy(i => i.OrderIndex).Select(i => new
            {
                i.Id,
                i.OrderIndex,
                i.CustomTitle,
                i.MediaId,
                Media = i.Media == null ? null : new
                {
                    i.Media.Id,
                    i.Media.Token,
                    Title = !string.IsNullOrWhiteSpace(i.CustomTitle) ? i.CustomTitle : i.Media.Title,
                    OriginalTitle = i.Media.Title,
                    i.Media.Description,
                    i.Media.SourceType,
                    CreatorUserId = i.Media.SourceType == "YouTube" ? null : i.Media.CreatorUserId,
                    CreatorFullName = i.Media.SourceType == "YouTube" ? null : i.Media.CreatorUser?.FullName,
                    i.Media.YouTubeVideoId,
                    i.Media.YouTubeChannelName,
                    i.Media.VideoUrl,
                    i.Media.ThumbnailUrl,
                    i.Media.Level,
                    i.Media.LanguageId,
                    DurationSeconds = i.Media.DurationSeconds > 0 ? i.Media.DurationSeconds : (i.Media.DurationalMinutes ?? 0) * 60,
                    i.Media.ViewsCount,
                    Tags = i.Media.MediaTags.Where(mt => mt.Tag != null).Select(mt => mt.Tag!.Name).ToList()
                }
            })
        });
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreatePlaylistRequest req)
    {
        var userId = req.CreatorUserId ?? GetCurrentUserId();
        if (!userId.HasValue || userId.Value <= 0)
            return Unauthorized(new { message = "Playlist yaratish uchun tizimga kiring." });

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId.Value);
        if (user == null)
            return Unauthorized(new { message = "Foydalanuvchi topilmadi." });

        var requestedType = NormalizePlaylistType(req.Type);

        // Rule: Only Admin can create 'Serial'
        if (requestedType == "Serial" && !user.IsAdmin)
        {
            return StatusCode(403, new { message = "Faqat Admin 'Serial' turidagi to'plam yarata oladi. Siz 'Tutorial' yoki 'Playlist' yaratishingiz mumkin." });
        }

        var playlist = new Playlist
        {
            Title = req.Title.Trim(),
            Description = req.Description?.Trim(),
            ThumbnailUrl = req.ThumbnailUrl,
            Type = requestedType,
            CreatorUserId = user.Id,
            LanguageId = req.LanguageId > 0 ? req.LanguageId : 2,
            Level = !string.IsNullOrWhiteSpace(req.Level) ? req.Level : "B1",
            IsPublished = true
        };

        _db.Playlists.Add(playlist);
        await _db.SaveChangesAsync();

        return Ok(playlist);
    }

    [HttpPost("{id:long}/items")]
    public async Task<IActionResult> AddMediaToPlaylist(long id, [FromBody] AddPlaylistItemRequest req)
    {
        var userId = req.UserId ?? GetCurrentUserId();
        var playlist = await _db.Playlists
            .Include(p => p.Items)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (playlist == null)
            return NotFound(new { message = "Playlist topilmadi." });

        if (userId.HasValue)
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId.Value);
            if (user != null && !user.IsAdmin && playlist.CreatorUserId != user.Id)
            {
                return StatusCode(403, new { message = "Siz faqat o'zingizning playlistingizga video qo'sha olasiz." });
            }
        }

        long targetMediaId = req.MediaId ?? 0;

        // If the user passed a YouTube URL directly, auto-create or find the unowned YouTube Media!
        if (targetMediaId <= 0 && !string.IsNullOrWhiteSpace(req.YouTubeUrl))
        {
            var ytId = TelegramBotAppService.ExtractYouTubeVideoId(req.YouTubeUrl);
            if (string.IsNullOrEmpty(ytId))
                return BadRequest(new { message = "Yaroqsiz YouTube havola." });

            var existingMedia = await _db.Medias.FirstOrDefaultAsync(m => m.YouTubeVideoId == ytId);
            if (existingMedia == null)
            {
                var (ytTitle, ytChannel, ytThumb) = await TelegramBotAppService.FetchYouTubeOEmbedAsync(ytId);
                existingMedia = new Media
                {
                    Title = !string.IsNullOrWhiteSpace(req.CustomTitle) ? req.CustomTitle : ytTitle,
                    Description = $"YouTube video ({ytChannel})",
                    SourceType = "YouTube",
                    CreatorUserId = null, // Never owned by any user
                    YouTubeVideoId = ytId,
                    YouTubeChannelName = ytChannel,
                    VideoUrl = $"https://www.youtube.com/watch?v={ytId}",
                    ThumbnailUrl = ytThumb,
                    LanguageId = playlist.LanguageId,
                    Level = playlist.Level ?? "B1",
                    IsPublished = true,
                    EmbeddingStatus = "Pending"
                };
                _db.Medias.Add(existingMedia);
                await _db.SaveChangesAsync();
                await _popularityService.EnqueueMediaEmbeddingJobsAsync(existingMedia.Id, false);
            }
            targetMediaId = existingMedia.Id;
        }

        if (targetMediaId <= 0 || !await _db.Medias.AnyAsync(m => m.Id == targetMediaId))
            return BadRequest(new { message = "Qo'shiladigan Media (Video) topilmadi." });

        var alreadyInPlaylist = playlist.Items.Any(i => i.MediaId == targetMediaId);
        if (alreadyInPlaylist)
            return BadRequest(new { message = "Bu video allaqachon ushbu playlistda mavjud." });

        int nextOrder = playlist.Items.Count > 0 ? playlist.Items.Max(i => i.OrderIndex) + 1 : 1;

        var item = new PlaylistItem
        {
            PlaylistId = playlist.Id,
            MediaId = targetMediaId,
            OrderIndex = req.OrderIndex ?? nextOrder,
            CustomTitle = req.CustomTitle
        };

        _db.PlaylistItems.Add(item);
        playlist.ItemsCount = playlist.Items.Count + 1;
        await _db.SaveChangesAsync();

        return Ok(new { message = "Video playlistga muvaffaqiyatli qo'shildi", itemId = item.Id, mediaId = targetMediaId, orderIndex = item.OrderIndex });
    }

    [HttpDelete("{id:long}/items/{mediaId:long}")]
    public async Task<IActionResult> RemoveMediaFromPlaylist(long id, long mediaId)
    {
        var item = await _db.PlaylistItems.FirstOrDefaultAsync(i => i.PlaylistId == id && i.MediaId == mediaId);
        if (item == null)
            return NotFound(new { message = "Video playlist ichidan topilmadi." });

        _db.PlaylistItems.Remove(item);

        var playlist = await _db.Playlists.FirstOrDefaultAsync(p => p.Id == id);
        if (playlist != null)
        {
            playlist.ItemsCount = Math.Max(0, playlist.ItemsCount - 1);
        }

        await _db.SaveChangesAsync();
        return Ok(new { message = "Video playlistdan olib tashlandi." });
    }

    [HttpDelete("{id:long}")]
    public async Task<IActionResult> DeletePlaylist(long id)
    {
        var playlist = await _db.Playlists.FirstOrDefaultAsync(p => p.Id == id);
        if (playlist == null) return NotFound();

        _db.Playlists.Remove(playlist);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Playlist o'chirildi." });
    }

    private static string NormalizePlaylistType(string? raw)
    {
        if (string.Equals(raw, "Serial", StringComparison.OrdinalIgnoreCase)) return "Serial";
        if (string.Equals(raw, "Tutorial", StringComparison.OrdinalIgnoreCase)) return "Tutorial";
        return "Playlist";
    }
}

public class CreatePlaylistRequest
{
    public string Title { get; set; } = null!;
    public string? Description { get; set; }
    public string? ThumbnailUrl { get; set; }
    public string Type { get; set; } = "Playlist"; // "Serial" | "Tutorial" | "Playlist"
    public long LanguageId { get; set; } = 2;
    public string? Level { get; set; } = "B1";
    public long? CreatorUserId { get; set; }
}

public class AddPlaylistItemRequest
{
    public long? MediaId { get; set; }
    public string? YouTubeUrl { get; set; }
    public int? OrderIndex { get; set; }
    public string? CustomTitle { get; set; }
    public long? UserId { get; set; }
}
