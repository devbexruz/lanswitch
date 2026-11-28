using System;
using System.Linq;
using System.Threading.Tasks;
using Lanswitch.Application.Interfaces;
using Lanswitch.Domain.Entities;
using Lanswitch.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lanswitch.Api.Controllers;

[Route("api/[controller]")]
[ApiController]
public class WatchHistoryController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IPopularityScoringService _popularityService;

    public WatchHistoryController(AppDbContext context, IPopularityScoringService popularityService)
    {
        _context = context;
        _popularityService = popularityService;
    }

    [HttpPost("heartbeat")]
    public async Task<IActionResult> Heartbeat([FromBody] HeartbeatRequest request)
    {
        long userId = request.UserId;
        var userIdString = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (long.TryParse(userIdString, out var parsedId))
        {
            userId = parsedId;
        }

        var media = await _context.Medias.AsNoTracking().FirstOrDefaultAsync(m => m.Id == request.MediaId);
        int totalDurationSec = media != null
            ? (media.DurationSeconds > 0 ? media.DurationSeconds : (media.DurationalMinutes ?? 10) * 60)
            : 600;
        double retentionRatio = totalDurationSec > 0
            ? Math.Clamp((double)request.CurrentTimeSeconds / totalDurationSec, 0.0, 1.0)
            : 0.25;

        if (userId <= 0)
        {
            // Guest user watch time still contributes to video popularity
            await _popularityService.RecordWatchActivityAsync(request.MediaId, null, watchedSecondsDelta: 10, retentionRatio, isNewView: false);
            return Ok();
        }

        var history = await _context.WatchHistories
            .FirstOrDefaultAsync(w => w.UserId == userId && w.MediaId == request.MediaId);

        int deltaSec = 10;
        if (history == null)
        {
            history = new WatchHistory
            {
                UserId = userId,
                MediaId = request.MediaId,
                CurrentTimeSeconds = request.CurrentTimeSeconds,
                IsCompleted = request.IsCompleted || retentionRatio >= 0.9,
                LastWatchedAt = DateTime.UtcNow
            };
            _context.WatchHistories.Add(history);
        }
        else
        {
            deltaSec = Math.Clamp(request.CurrentTimeSeconds - history.CurrentTimeSeconds, 5, 60);
            history.CurrentTimeSeconds = request.CurrentTimeSeconds;
            history.LastWatchedAt = DateTime.UtcNow;
            if (request.IsCompleted || retentionRatio >= 0.9)
            {
                history.IsCompleted = true;
            }
            else if (request.CurrentTimeSeconds < 30)
            {
                history.IsCompleted = false;
            }
        }

        await _context.SaveChangesAsync();

        await _popularityService.RecordWatchActivityAsync(request.MediaId, userId, deltaSec, retentionRatio, isNewView: false);

        // Keep the 15 most recent watch history records per user
        var excessHistories = await _context.WatchHistories
            .Where(w => w.UserId == userId)
            .OrderByDescending(w => w.LastWatchedAt)
            .Skip(15)
            .ToListAsync();

        if (excessHistories.Any())
        {
            _context.WatchHistories.RemoveRange(excessHistories);
            await _context.SaveChangesAsync();
        }

        return Ok();
    }

    [HttpGet("continue-watching/{userId}")]
    public async Task<IActionResult> GetContinueWatchingWithId(long userId)
    {
        return await FetchContinueWatching(userId);
    }

    [HttpGet("continue-watching")]
    public async Task<IActionResult> GetContinueWatching()
    {
        long userId = 0;
        var userIdString = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (long.TryParse(userIdString, out var parsedId))
        {
            userId = parsedId;
        }

        if (userId <= 0)
        {
            return Ok(Array.Empty<object>());
        }

        return await FetchContinueWatching(userId);
    }

    private async Task<IActionResult> FetchContinueWatching(long userId)
    {
        var histories = await _context.WatchHistories
            .AsNoTracking()
            .Include(w => w.Media)
            .Where(w => w.UserId == userId && !w.IsCompleted)
            .OrderByDescending(w => w.LastWatchedAt)
            .Take(10)
            .ToListAsync();

        var result = histories.Select(h =>
        {
            int duration = h.Media != null
                ? (h.Media.DurationSeconds > 0 ? h.Media.DurationSeconds : (h.Media.DurationalMinutes ?? 0) * 60)
                : 0;
            int progress = duration > 0 ? (int)Math.Min(100, Math.Max(0, (h.CurrentTimeSeconds * 100.0) / duration)) : 0;
            return new
            {
                h.Id,
                h.MediaId,
                h.CurrentTimeSeconds,
                h.IsCompleted,
                h.LastWatchedAt,
                DurationSeconds = duration,
                ProgressPercentage = progress,
                Media = h.Media == null ? null : new
                {
                    h.Media.Id,
                    h.Media.Title,
                    h.Media.SourceType,
                    h.Media.YouTubeVideoId,
                    h.Media.YouTubeChannelName,
                    h.Media.ThumbnailUrl,
                    h.Media.IsFilm,
                    h.Media.DurationalMinutes,
                    h.Media.DurationSeconds,
                    h.Media.Level,
                    h.Media.LanguageId
                }
            };
        });

        return Ok(result);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> RemoveFromHistory(long id)
    {
        var history = await _context.WatchHistories.FindAsync(id);
        if (history != null)
        {
            _context.WatchHistories.Remove(history);
            await _context.SaveChangesAsync();
        }
        return Ok();
    }

    [HttpDelete("media/{mediaId}")]
    public async Task<IActionResult> RemoveMediaFromHistory(long mediaId)
    {
        long userId = 0;
        var userIdString = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (long.TryParse(userIdString, out var parsedId))
        {
            userId = parsedId;
        }

        var histories = await _context.WatchHistories
            .Where(w => (userId <= 0 || w.UserId == userId) && w.MediaId == mediaId)
            .ToListAsync();

        if (histories.Any())
        {
            _context.WatchHistories.RemoveRange(histories);
            await _context.SaveChangesAsync();
        }
        return Ok();
    }
}

public class HeartbeatRequest
{
    public long UserId { get; set; }
    public long MediaId { get; set; }
    public int CurrentTimeSeconds { get; set; }
    public bool IsCompleted { get; set; }
}
