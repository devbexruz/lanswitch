using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Lanswitch.Application.Interfaces;
using Lanswitch.Domain.Entities;
using Lanswitch.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Lanswitch.Api.Services;

/// <summary>
/// Har 1-2 minutda (default: 90 sekund) 1 ta video yoki subtitrlar guruhini navbat (EmbeddingJobs) bo'yicha
/// vektorlashtiruvchi (Embedding) va avtomatik AI teglar ajratuvchi Background Worker.
/// </summary>
public class EmbeddingQueueWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<EmbeddingQueueWorker> _logger;
    private readonly TimeSpan _interval;

    public EmbeddingQueueWorker(
        IServiceScopeFactory scopeFactory,
        IConfiguration configuration,
        ILogger<EmbeddingQueueWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;

        int intervalSeconds = int.TryParse(configuration["EmbeddingQueue:IntervalSeconds"], out var sec) && sec >= 20
            ? sec
            : 90; // Default: har 1.5 minutda 1 ta video
        _interval = TimeSpan.FromSeconds(intervalSeconds);
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await Task.Delay(TimeSpan.FromSeconds(15), stoppingToken);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await ProcessNextJobInQueueAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "EmbeddingQueueWorker error during cycle.");
            }

            await Task.Delay(_interval, stoppingToken);
        }
    }

    private async Task ProcessNextJobInQueueAsync(CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var geminiAi = scope.ServiceProvider.GetRequiredService<IGeminiAiService>();
        var popularityService = scope.ServiceProvider.GetRequiredService<IPopularityScoringService>();

        // 1. Agar bazada Embedding'i yo'q va navbatga qo'yilmagan videolar bo'lsa, avtomatik navbatga qo'yamiz
        var unqueuedMedias = await db.Medias
            .Where(m => m.Embedding == null && m.EmbeddingStatus == "Pending")
            .Where(m => !db.EmbeddingJobs.Any(j => j.MediaId == m.Id))
            .OrderByDescending(m => m.CreatedAt)
            .Take(5)
            .ToListAsync(ct);

        foreach (var um in unqueuedMedias)
        {
            var hasSubs = await db.Subtitles.AnyAsync(s => s.MediaId == um.Id, ct);
            await popularityService.EnqueueMediaEmbeddingJobsAsync(um.Id, hasSubs);
        }

        // 2. Navbatdan eng yuqori Priority'li 1 dona Pending vazifani olamiz
        var now = DateTime.UtcNow;
        var job = await db.EmbeddingJobs
            .Where(j => j.Status == "Pending" && j.ScheduledAt <= now && j.Attempts < 3)
            .OrderBy(j => j.Priority)
            .ThenBy(j => j.ScheduledAt)
            .FirstOrDefaultAsync(ct);

        if (job == null) return;

        job.Status = "Processing";
        job.Attempts += 1;
        await db.SaveChangesAsync(ct);

        try
        {
            if (job.JobType == "MediaOverview")
            {
                await ProcessMediaOverviewJobAsync(db, geminiAi, popularityService, job, ct);
            }
            else if (job.JobType == "SubtitleChunks")
            {
                await ProcessSubtitleChunksJobAsync(db, geminiAi, job, ct);
            }

            job.Status = "Completed";
            job.ProcessedAt = DateTime.UtcNow;
            job.LastError = null;
            await db.SaveChangesAsync(ct);
        }
        catch (Exception ex)
        {
            job.LastError = ex.Message;
            job.Status = job.Attempts >= 3 ? "Failed" : "Pending";
            job.ScheduledAt = DateTime.UtcNow.AddMinutes(2);
            await db.SaveChangesAsync(ct);
        }
    }

    private static async Task ProcessMediaOverviewJobAsync(
        AppDbContext db,
        IGeminiAiService geminiAi,
        IPopularityScoringService popularityService,
        EmbeddingJob job,
        CancellationToken ct)
    {
        var media = await db.Medias
            .Include(m => m.Categories)
            .Include(m => m.MediaTags)
                .ThenInclude(mt => mt.Tag)
            .FirstOrDefaultAsync(m => m.Id == job.MediaId, ct);

        if (media == null) return;

        var sampleSubs = await db.Subtitles
            .Where(s => s.MediaId == media.Id)
            .OrderBy(s => s.Index)
            .Take(25)
            .Select(s => s.Text)
            .ToListAsync(ct);

        var subSampleText = string.Join(" ", sampleSubs);

        if (media.MediaTags.Count < 2)
        {
            var aiTags = await geminiAi.ExtractVideoTagsAsync(media.Title, media.Description, subSampleText);
            if (aiTags.Count > 0)
            {
                await popularityService.AttachTagsToMediaAsync(
                    media.Id,
                    aiTags.Select(t => t.Name).ToList(),
                    media.LanguageId,
                    isAiGenerated: true);

                await db.Entry(media).Collection(m => m.MediaTags).Query().Include(mt => mt.Tag).LoadAsync(ct);
            }
        }

        var tagNames = media.MediaTags.Where(mt => mt.Tag != null).Select(mt => mt.Tag!.Name).ToList();
        var catNames = media.Categories.Select(c => c.Name).ToList();
        var langLabel = media.LanguageId == 3 ? "Russian / Русский" : "English / Ingliz tili";

        var overviewBuilder = new StringBuilder();
        overviewBuilder.AppendLine($"Title: {media.Title}");
        if (!string.IsNullOrWhiteSpace(media.YouTubeChannelName))
            overviewBuilder.AppendLine($"Channel: {media.YouTubeChannelName}");
        overviewBuilder.AppendLine($"Language: {langLabel} | Level: {media.Level}");
        if (tagNames.Count > 0)
            overviewBuilder.AppendLine($"Tags: {string.Join(", ", tagNames)}");
        if (catNames.Count > 0)
            overviewBuilder.AppendLine($"Categories: {string.Join(", ", catNames)}");
        overviewBuilder.AppendLine($"Description: {media.Description}");
        if (!string.IsNullOrWhiteSpace(subSampleText))
            overviewBuilder.AppendLine($"Transcript Excerpt: {subSampleText}");

        var embedding = await geminiAi.GenerateEmbeddingAsync(overviewBuilder.ToString());
        if (embedding.Length > 0)
        {
            media.Embedding = embedding;
            media.EmbeddingStatus = "Completed";
            await db.SaveChangesAsync(ct);
        }
        else
        {
            throw new Exception("Gemini embedding returned empty vector.");
        }
    }

    private static async Task ProcessSubtitleChunksJobAsync(
        AppDbContext db,
        IGeminiAiService geminiAi,
        EmbeddingJob job,
        CancellationToken ct)
    {
        var subtitles = await db.Subtitles
            .Where(s => s.MediaId == job.MediaId)
            .OrderBy(s => s.StartTime)
            .ToListAsync(ct);

        if (subtitles.Count == 0) return;

        var oldChunks = await db.SubtitleEmbeddingChunks
            .Where(c => c.MediaId == job.MediaId)
            .ToListAsync(ct);
        if (oldChunks.Count > 0)
        {
            db.SubtitleEmbeddingChunks.RemoveRange(oldChunks);
            await db.SaveChangesAsync(ct);
        }

        var newChunks = new List<SubtitleEmbeddingChunk>();
        int chunkIdx = 1;
        TimeSpan windowStart = subtitles[0].StartTime;
        TimeSpan windowEnd = subtitles[0].EndTime;
        var textParts = new List<string>();

        foreach (var sub in subtitles)
        {
            if (textParts.Count > 0 && ((sub.EndTime - windowStart).TotalSeconds > 38 || textParts.Count >= 8))
            {
                newChunks.Add(new SubtitleEmbeddingChunk
                {
                    MediaId = job.MediaId,
                    ChunkIndex = chunkIdx++,
                    StartTime = windowStart,
                    EndTime = windowEnd,
                    ChunkText = string.Join(" ", textParts)
                });
                textParts.Clear();
                windowStart = sub.StartTime;
            }

            if (textParts.Count == 0)
                windowStart = sub.StartTime;

            windowEnd = sub.EndTime;
            if (!string.IsNullOrWhiteSpace(sub.Text))
                textParts.Add(sub.Text.Trim());
        }

        if (textParts.Count > 0)
        {
            newChunks.Add(new SubtitleEmbeddingChunk
            {
                MediaId = job.MediaId,
                ChunkIndex = chunkIdx,
                StartTime = windowStart,
                EndTime = windowEnd,
                ChunkText = string.Join(" ", textParts)
            });
        }

        if (newChunks.Count == 0) return;

        var textsToEmbed = newChunks.Select(c => c.ChunkText).ToList();
        var embeddings = await geminiAi.GenerateBatchEmbeddingsAsync(textsToEmbed);

        for (int i = 0; i < newChunks.Count && i < embeddings.Count; i++)
        {
            if (embeddings[i] != null && embeddings[i].Length > 0)
            {
                newChunks[i].Embedding = embeddings[i];
            }
        }

        db.SubtitleEmbeddingChunks.AddRange(newChunks);
        await db.SaveChangesAsync(ct);
    }
}
