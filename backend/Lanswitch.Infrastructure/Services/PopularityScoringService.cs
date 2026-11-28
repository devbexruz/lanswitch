using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Lanswitch.Application.Interfaces;
using Lanswitch.Domain.Entities;
using Lanswitch.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Lanswitch.Infrastructure.Services;

public class PopularityScoringService : IPopularityScoringService
{
    private readonly AppDbContext _db;

    public PopularityScoringService(AppDbContext db)
    {
        _db = db;
    }

    public async Task RecordWatchActivityAsync(long mediaId, long? userId, int watchedSecondsDelta, double retentionRatio, bool isNewView = false)
    {
        var media = await _db.Medias
            .Include(m => m.MediaTags)
                .ThenInclude(mt => mt.Tag)
            .FirstOrDefaultAsync(m => m.Id == mediaId);

        if (media == null) return;

        var clampedDelta = Math.Clamp(watchedSecondsDelta, 0, 300);
        var clampedRetention = Math.Clamp(retentionRatio, 0.0, 1.0);

        if (isNewView)
        {
            media.ViewsCount += 1;
        }

        media.TotalWatchTimeSeconds += clampedDelta;

        // Exponential moving average for AverageRetentionRate
        if (media.AverageRetentionRate <= 0.001)
            media.AverageRetentionRate = clampedRetention;
        else
            media.AverageRetentionRate = Math.Round((media.AverageRetentionRate * 0.85) + (clampedRetention * 0.15), 4);

        // Update MediaDailyStat
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var daily = await _db.MediaDailyStats.FirstOrDefaultAsync(d => d.MediaId == mediaId && d.Date == today);
        if (daily == null)
        {
            daily = new MediaDailyStat
            {
                MediaId = mediaId,
                Date = today,
                ViewsCount = isNewView ? 1 : 0,
                WatchTimeSeconds = clampedDelta
            };
            _db.MediaDailyStats.Add(daily);
        }
        else
        {
            if (isNewView) daily.ViewsCount += 1;
            daily.WatchTimeSeconds += clampedDelta;
        }

        // Update Tag stats & UserTagInterests
        foreach (var mt in media.MediaTags)
        {
            if (mt.Tag != null)
            {
                if (isNewView) mt.Tag.TotalViewsCount += 1;
                mt.Tag.TotalWatchTimeSeconds += clampedDelta;
                mt.Tag.TrendingScore = CalculateTagTrendingScore(mt.Tag);
            }

            if (userId.HasValue && userId.Value > 0)
            {
                var interest = await _db.UserTagInterests
                    .FirstOrDefaultAsync(u => u.UserId == userId.Value && u.TagId == mt.TagId);

                if (interest == null)
                {
                    interest = new UserTagInterest
                    {
                        UserId = userId.Value,
                        TagId = mt.TagId,
                        WatchCount = 1,
                        TotalWatchSeconds = clampedDelta,
                        AffinityScore = Math.Round(1.0 * mt.RelevanceWeight + (clampedDelta / 60.0), 2),
                        LastInteractedAt = DateTime.UtcNow
                    };
                    _db.UserTagInterests.Add(interest);
                }
                else
                {
                    if (isNewView) interest.WatchCount += 1;
                    interest.TotalWatchSeconds += clampedDelta;
                    interest.AffinityScore = Math.Round(interest.WatchCount * 1.5 * mt.RelevanceWeight + (interest.TotalWatchSeconds / 45.0), 2);
                    interest.LastInteractedAt = DateTime.UtcNow;
                }
            }
        }

        await _db.SaveChangesAsync();
        await RecalculateMediaScoresAsync(mediaId);
    }

    public async Task RecordWordLookupAsync(long mediaId, long? userId = null)
    {
        if (mediaId <= 0) return;

        var media = await _db.Medias.FirstOrDefaultAsync(m => m.Id == mediaId);
        if (media == null) return;

        media.WordLookupsCount += 1;

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var daily = await _db.MediaDailyStats.FirstOrDefaultAsync(d => d.MediaId == mediaId && d.Date == today);
        if (daily == null)
        {
            daily = new MediaDailyStat
            {
                MediaId = mediaId,
                Date = today,
                WordLookupsCount = 1
            };
            _db.MediaDailyStats.Add(daily);
        }
        else
        {
            daily.WordLookupsCount += 1;
        }

        await _db.SaveChangesAsync();
        await RecalculateMediaScoresAsync(mediaId);
    }

    public async Task RecordLikeActivityAsync(long mediaId, long? userId, int likeDelta)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var daily = await _db.MediaDailyStats.FirstOrDefaultAsync(d => d.MediaId == mediaId && d.Date == today);
        if (daily == null)
        {
            daily = new MediaDailyStat
            {
                MediaId = mediaId,
                Date = today,
                LikesGained = Math.Max(0, likeDelta)
            };
            _db.MediaDailyStats.Add(daily);
        }
        else
        {
            daily.LikesGained = Math.Max(0, daily.LikesGained + likeDelta);
        }

        if (userId.HasValue && userId.Value > 0 && likeDelta > 0)
        {
            var mediaTags = await _db.MediaTags.Where(mt => mt.MediaId == mediaId).ToListAsync();
            foreach (var mt in mediaTags)
            {
                var interest = await _db.UserTagInterests
                    .FirstOrDefaultAsync(u => u.UserId == userId.Value && u.TagId == mt.TagId);
                if (interest != null)
                {
                    interest.AffinityScore += 3.0 * mt.RelevanceWeight;
                    interest.LastInteractedAt = DateTime.UtcNow;
                }
            }
        }

        await _db.SaveChangesAsync();
        await RecalculateMediaScoresAsync(mediaId);
    }

    public async Task RecalculateMediaScoresAsync(long mediaId)
    {
        var media = await _db.Medias.FirstOrDefaultAsync(m => m.Id == mediaId);
        if (media == null) return;

        var likesCount = await _db.MediaLikes.CountAsync(l => l.MediaId == mediaId && !l.IsDislike);
        var dislikesCount = await _db.MediaLikes.CountAsync(l => l.MediaId == mediaId && l.IsDislike);
        var commentsCount = await _db.Comments.CountAsync(c => c.MediaId == mediaId);

        // 1. All-Time PopularityScore Formula
        double popularity = (media.ViewsCount * 1.0)
                          + (media.AverageRetentionRate * 60.0)
                          + (media.TotalWatchTimeSeconds / 60.0 * 0.5)
                          + (likesCount * 4.0)
                          - (dislikesCount * 2.0)
                          + (commentsCount * 5.0)
                          + (media.WordLookupsCount * 2.0);

        media.PopularityScore = Math.Round(Math.Max(0, popularity), 2);

        // 2. Time-Decayed TrendingScore Formula (Recent 7 days activity / age decay)
        var sevenDaysAgo = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-7));
        var recentStats = await _db.MediaDailyStats
            .Where(d => d.MediaId == mediaId && d.Date >= sevenDaysAgo)
            .ToListAsync();

        double recentPoints = recentStats.Sum(d =>
            (d.ViewsCount * 1.5) +
            (d.WatchTimeSeconds / 45.0) +
            (d.LikesGained * 5.0) +
            (d.WordLookupsCount * 2.5));

        if (recentPoints <= 0)
        {
            recentPoints = Math.Min(media.PopularityScore, 25.0);
        }

        double hoursSinceCreated = Math.Max(1.0, (DateTime.UtcNow - media.CreatedAt).TotalHours);
        // Decay smoothly over days so fresh high-engagement videos surface at top
        double decayDenominator = Math.Pow((hoursSinceCreated / 6.0) + 2.0, 1.35);
        media.TrendingScore = Math.Round((recentPoints + 5.0) / decayDenominator, 4);

        await _db.SaveChangesAsync();
    }

    public async Task AttachTagsToMediaAsync(long mediaId, List<string> tagNames, long? languageId = null, bool isAiGenerated = false)
    {
        if (tagNames == null || tagNames.Count == 0) return;

        var existingMediaTags = await _db.MediaTags
            .Where(mt => mt.MediaId == mediaId)
            .ToListAsync();

        int idx = 0;
        foreach (var rawTag in tagNames)
        {
            var cleanName = rawTag?.Trim().TrimStart('#').Trim();
            if (string.IsNullOrWhiteSpace(cleanName) || cleanName.Length < 2) continue;

            var slug = NormalizeSlug(cleanName);
            if (string.IsNullOrWhiteSpace(slug)) continue;

            var tag = await _db.Tags.FirstOrDefaultAsync(t => t.Slug == slug);
            if (tag == null)
            {
                tag = new Tag
                {
                    Name = cleanName,
                    Slug = slug,
                    LanguageId = languageId,
                    UsageCount = 1,
                    TrendingScore = 1.0
                };
                _db.Tags.Add(tag);
                await _db.SaveChangesAsync();
            }

            if (!existingMediaTags.Any(mt => mt.TagId == tag.Id))
            {
                double weight = idx == 0 ? 1.0 : idx <= 2 ? 0.85 : 0.65;
                var mediaTag = new MediaTag
                {
                    MediaId = mediaId,
                    TagId = tag.Id,
                    RelevanceWeight = weight,
                    IsAiGenerated = isAiGenerated
                };
                _db.MediaTags.Add(mediaTag);
                existingMediaTags.Add(mediaTag);

                tag.UsageCount = await _db.MediaTags.CountAsync(mt => mt.TagId == tag.Id) + 1;
                tag.TrendingScore = CalculateTagTrendingScore(tag);
            }
            idx++;
        }

        await _db.SaveChangesAsync();
    }

    public async Task EnqueueMediaEmbeddingJobsAsync(long mediaId, bool includeSubtitles = false)
    {
        var hasPendingOverview = await _db.EmbeddingJobs.AnyAsync(j =>
            j.MediaId == mediaId &&
            j.JobType == "MediaOverview" &&
            (j.Status == "Pending" || j.Status == "Processing"));

        if (!hasPendingOverview)
        {
            _db.EmbeddingJobs.Add(new EmbeddingJob
            {
                MediaId = mediaId,
                JobType = "MediaOverview",
                Priority = 1,
                Status = "Pending",
                ScheduledAt = DateTime.UtcNow
            });
        }

        if (includeSubtitles)
        {
            var hasPendingSubs = await _db.EmbeddingJobs.AnyAsync(j =>
                j.MediaId == mediaId &&
                j.JobType == "SubtitleChunks" &&
                (j.Status == "Pending" || j.Status == "Processing"));

            if (!hasPendingSubs)
            {
                _db.EmbeddingJobs.Add(new EmbeddingJob
                {
                    MediaId = mediaId,
                    JobType = "SubtitleChunks",
                    Priority = 2,
                    Status = "Pending",
                    ScheduledAt = DateTime.UtcNow.AddMinutes(1)
                });
            }
        }

        await _db.SaveChangesAsync();
    }

    private static double CalculateTagTrendingScore(Tag tag)
    {
        return Math.Round((tag.UsageCount * 3.0) + (tag.TotalViewsCount * 1.2) + (tag.TotalWatchTimeSeconds / 60.0 * 1.5), 2);
    }

    public static string NormalizeSlug(string input)
    {
        var lower = input.ToLowerInvariant().Trim();
        lower = Regex.Replace(lower, @"[^a-z0-9а-яё\-_\s]", "");
        lower = Regex.Replace(lower, @"[\s_]+", "-");
        return lower.Trim('-');
    }
}
