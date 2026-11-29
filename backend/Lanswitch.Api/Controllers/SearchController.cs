using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Lanswitch.Application.Interfaces;
using Lanswitch.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lanswitch.Api.Controllers;

[ApiController]
[Route("api/search")]
public class SearchController : ControllerBase
{
    private readonly IHybridSearchService _searchService;
    private readonly AppDbContext _db;
    private readonly IYouTubeIntegrationService _youtubeService;

    public SearchController(
        IHybridSearchService searchService, 
        AppDbContext db,
        IYouTubeIntegrationService youtubeService)
    {
        _searchService = searchService;
        _db = db;
        _youtubeService = youtubeService;
    }

    private long? GetCurrentUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
        if (long.TryParse(claim, out var id)) return id;
        if (Request.Headers.TryGetValue("X-User-Id", out var hVal) && long.TryParse(hVal, out var hId)) return hId;
        return null;
    }

    /// <summary>
    /// YouTube-Style Gibrid Qidiruv: Keyword/Tag (40%) + Video Vektor (35%) + Subtitr Sahna Timestamp Vektori (25%)
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> Search(
        [FromQuery] string? q = null,
        [FromQuery] string? tag = null,
        [FromQuery] long? languageId = null,
        [FromQuery] string? level = null,
        [FromQuery] string sortBy = "trending",
        [FromQuery] int limit = 40)
    {
        var userId = GetCurrentUserId();
        var results = await _searchService.SearchMediasAsync(q, tag, languageId, level, sortBy, userId, limit);
        return Ok(results);
    }

    /// <summary>
    /// YouTube'dan to'g'ridan-to'g'ri qidirish (Tizimda mavjudligi tekshiriladi)
    /// </summary>
    [HttpGet("youtube")]
    public async Task<IActionResult> SearchYouTube([FromQuery] string q, [FromQuery] int limit = 25)
    {
        if (string.IsNullOrWhiteSpace(q)) return Ok(System.Array.Empty<object>());
        var results = await _youtubeService.SearchYouTubeAsync(q, limit);
        return Ok(results);
    }

    public record ImportYouTubeRequest(string UrlOrId, string? CustomTitle = null, long? PlaylistId = null);

    /// <summary>
    /// YouTube videoni tizimga import qilish (Description, Teglar va R2 Thumbnail yuklash bilan)
    /// </summary>
    [HttpPost("youtube/import")]
    public async Task<IActionResult> ImportFromYouTube([FromBody] ImportYouTubeRequest req)
    {
        var vid = _youtubeService.ExtractVideoId(req.UrlOrId);
        if (string.IsNullOrEmpty(vid))
            return BadRequest(new { message = "Yaroqsiz YouTube havola yoki video ID." });

        var media = await _youtubeService.GetOrCreateMediaFromYouTubeAsync(vid, req.CustomTitle, req.PlaylistId);
        return Ok(new
        {
            media.Id,
            media.Token,
            media.Title,
            media.Description,
            media.ThumbnailUrl,
            media.DurationSeconds,
            media.YouTubeVideoId,
            media.YouTubeChannelName,
            media.Level,
            media.LanguageId
        });
    }

    /// <summary>
    /// Bosh sahifa tepadagi qaynoq teglar (Trending Tag Chips) ro'yxati
    /// </summary>
    [HttpGet("tags")]
    [HttpGet("tags/trending")]
    public async Task<IActionResult> GetTrendingTags([FromQuery] long? languageId = null, [FromQuery] int limit = 25)
    {
        var query = _db.Tags.AsNoTracking();
        if (languageId.HasValue && languageId.Value > 0)
        {
            query = query.Where(t => t.LanguageId == null || t.LanguageId == languageId.Value);
        }

        var tags = await query
            .OrderByDescending(t => t.TrendingScore)
            .ThenByDescending(t => t.UsageCount)
            .Take(limit)
            .Select(t => new
            {
                t.Id,
                t.Name,
                t.Slug,
                t.UsageCount,
                t.TotalViewsCount,
                t.TotalWatchTimeSeconds,
                t.TrendingScore
            })
            .ToListAsync();

        return Ok(tags);
    }

    /// <summary>
    /// Har 1-2 minutda 1 ta video/subtitrni vektorlashtiruvchi navbat (EmbeddingJobs) holati
    /// </summary>
    [HttpGet("embedding-queue")]
    public async Task<IActionResult> GetEmbeddingQueueStatus()
    {
        var stats = await _db.EmbeddingJobs
            .AsNoTracking()
            .GroupBy(j => j.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync();

        var recentJobs = await _db.EmbeddingJobs
            .AsNoTracking()
            .Include(j => j.Media)
            .OrderByDescending(j => j.CreatedAt)
            .Take(20)
            .Select(j => new
            {
                j.Id,
                j.MediaId,
                MediaTitle = j.Media != null ? j.Media.Title : null,
                j.JobType,
                j.Priority,
                j.Status,
                j.Attempts,
                j.ScheduledAt,
                j.ProcessedAt,
                j.LastError
            })
            .ToListAsync();

        return Ok(new
        {
            intervalSeconds = 90,
            summary = stats,
            recentJobs
        });
    }
}
