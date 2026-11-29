using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Lanswitch.Application.Interfaces;
using Lanswitch.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Lanswitch.Infrastructure.Services;

public class HybridSearchService : IHybridSearchService
{
    private readonly AppDbContext _db;
    private readonly IGeminiAiService _geminiAi;

    public HybridSearchService(AppDbContext db, IGeminiAiService geminiAi)
    {
        _db = db;
        _geminiAi = geminiAi;
    }

    public async Task<List<HybridSearchResultItemDto>> SearchMediasAsync(
        string? query,
        string? tagSlug = null,
        long? languageId = null,
        string? level = null,
        string sortBy = "trending",
        long? currentUserId = null,
        int limit = 40)
    {
        var baseQuery = _db.Medias
            .AsNoTracking()
            .Include(m => m.CreatorUser)
            .Include(m => m.MediaTags)
                .ThenInclude(mt => mt.Tag)
            .Where(m => m.IsPublished);

        if (languageId.HasValue && languageId.Value > 0)
        {
            baseQuery = baseQuery.Where(m => m.LanguageId == languageId.Value);
        }

        if (!string.IsNullOrWhiteSpace(level) && !level.Equals("ALL", StringComparison.OrdinalIgnoreCase))
        {
            baseQuery = baseQuery.Where(m => m.Level == level);
        }

        if (!string.IsNullOrWhiteSpace(tagSlug) && !tagSlug.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            var normalizedSlug = PopularityScoringService.NormalizeSlug(tagSlug);
            baseQuery = baseQuery.Where(m => m.MediaTags.Any(mt => mt.Tag != null && mt.Tag.Slug == normalizedSlug));
        }

        var medias = await baseQuery.ToListAsync();

        // Load user's personal tag interests if logged in
        var userTagAffinities = new Dictionary<long, double>();
        if (currentUserId.HasValue && currentUserId.Value > 0)
        {
            userTagAffinities = await _db.UserTagInterests
                .AsNoTracking()
                .Where(u => u.UserId == currentUserId.Value)
                .ToDictionaryAsync(u => u.TagId, u => u.AffinityScore);
        }

        var cleanQuery = query?.Trim();
        bool hasSearchQuery = !string.IsNullOrWhiteSpace(cleanQuery);

        float[] queryEmbedding = Array.Empty<float>();
        Dictionary<long, MatchedSubtitleSceneDto> bestSubtitleChunkByMedia = new();

        if (hasSearchQuery)
        {
            // 1. Generate 768-dim vector for user's search query
            queryEmbedding = await _geminiAi.GenerateEmbeddingAsync(cleanQuery!);

            // 2. Search across SubtitleEmbeddingChunks for timestamp-level scene matches
            var mediaIds = medias.Select(m => m.Id).ToList();
            var chunks = await _db.SubtitleEmbeddingChunks
                .AsNoTracking()
                .Where(c => mediaIds.Contains(c.MediaId))
                .ToListAsync();

            var queryTokens = cleanQuery!.ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries);

            foreach (var chunk in chunks)
            {
                double vecSim = (queryEmbedding.Length > 0 && chunk.Embedding != null && chunk.Embedding.Length == queryEmbedding.Length)
                    ? CosineSimilarity(queryEmbedding, chunk.Embedding)
                    : 0;

                double textSim = 0;
                var lowerChunk = chunk.ChunkText.ToLowerInvariant();
                if (lowerChunk.Contains(cleanQuery.ToLowerInvariant()))
                {
                    textSim = 0.85;
                }
                else if (queryTokens.Length > 0)
                {
                    int matchedWords = queryTokens.Count(t => t.Length > 2 && lowerChunk.Contains(t));
                    textSim = (double)matchedWords / queryTokens.Length * 0.65;
                }

                double combinedSceneScore = Math.Max(vecSim, textSim);
                if (combinedSceneScore >= 0.48)
                {
                    if (!bestSubtitleChunkByMedia.TryGetValue(chunk.MediaId, out var existing) || combinedSceneScore > existing.SimilarityScore)
                    {
                        bestSubtitleChunkByMedia[chunk.MediaId] = new MatchedSubtitleSceneDto
                        {
                            ChunkId = chunk.Id,
                            StartTime = chunk.StartTime,
                            EndTime = chunk.EndTime,
                            SnippetText = chunk.ChunkText.Length > 160 ? chunk.ChunkText[..160] + "..." : chunk.ChunkText,
                            SimilarityScore = Math.Round(combinedSceneScore, 3)
                        };
                    }
                }
            }
        }

        var results = new List<HybridSearchResultItemDto>();
        var tokens = hasSearchQuery
            ? cleanQuery!.ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries)
            : Array.Empty<string>();

        foreach (var m in medias)
        {
            double keywordScore = 0;
            double mediaVectorScore = 0;
            double subtitleSceneScore = 0;

            if (hasSearchQuery)
            {
                var qLower = cleanQuery!.ToLowerInvariant();
                var titleLower = (m.Title ?? "").ToLowerInvariant();
                var descLower = (m.Description ?? "").ToLowerInvariant();
                var channelLower = (m.YouTubeChannelName ?? m.CreatorUser?.FullName ?? "").ToLowerInvariant();

                if (titleLower.Contains(qLower)) keywordScore += 1.0;
                if (channelLower.Contains(qLower)) keywordScore += 0.7;
                if (descLower.Contains(qLower)) keywordScore += 0.5;

                // Tag match with RelevanceWeight
                foreach (var mt in m.MediaTags)
                {
                    if (mt.Tag != null)
                    {
                        var tName = mt.Tag.Name.ToLowerInvariant();
                        if (tName.Contains(qLower) || qLower.Contains(tName))
                        {
                            keywordScore += 0.9 * mt.RelevanceWeight;
                        }
                    }
                }

                // Multi-word token matching
                if (tokens.Length > 1)
                {
                    int tokenHits = tokens.Count(tok => tok.Length > 2 && (titleLower.Contains(tok) || descLower.Contains(tok)));
                    keywordScore += ((double)tokenHits / tokens.Length) * 0.6;
                }

                keywordScore = Math.Min(1.0, keywordScore);

                // Vector cosine similarity on Media Overview
                if (queryEmbedding.Length > 0 && m.Embedding != null && m.Embedding.Length == queryEmbedding.Length)
                {
                    mediaVectorScore = Math.Max(0, CosineSimilarity(queryEmbedding, m.Embedding));
                }

                if (bestSubtitleChunkByMedia.TryGetValue(m.Id, out var matchedScene))
                {
                    subtitleSceneScore = matchedScene.SimilarityScore;
                }

                // Hybrid RRF Score: 40% Keyword/Tag + 35% Media Vector + 25% Subtitle Scene Vector
                double hybridScore = (keywordScore * 0.40) + (mediaVectorScore * 0.35) + (subtitleSceneScore * 0.25);

                // Filter out completely irrelevant results when searching
                if (keywordScore < 0.1 && mediaVectorScore < 0.45 && subtitleSceneScore < 0.48)
                {
                    continue;
                }

                results.Add(MapToDto(m, hybridScore, keywordScore, Math.Max(mediaVectorScore, subtitleSceneScore),
                    bestSubtitleChunkByMedia.TryGetValue(m.Id, out var scene) ? scene : null));
            }
            else
            {
                // Feed Ranking (No Search Query): Combine Trending, Popularity, and User Tag Affinity
                double personalTagBoost = 0;
                if (userTagAffinities.Count > 0)
                {
                    foreach (var mt in m.MediaTags)
                    {
                        if (userTagAffinities.TryGetValue(mt.TagId, out var affinity))
                        {
                            personalTagBoost += affinity * mt.RelevanceWeight;
                        }
                    }
                }

                double feedScore = sortBy.ToLowerInvariant() switch
                {
                    "popular" => m.PopularityScore,
                    "newest" => (m.CreatedAt - DateTime.UnixEpoch).TotalHours,
                    "recommended" => (m.TrendingScore * 15.0) + (m.PopularityScore * 0.4) + (personalTagBoost * 4.0),
                    _ => (m.TrendingScore * 20.0) + (m.PopularityScore * 0.25) + (personalTagBoost * 1.5)
                };

                results.Add(MapToDto(m, feedScore, 0, 0, null));
            }
        }

        return results
            .OrderByDescending(r => r.FinalSearchScore)
            .ThenByDescending(r => r.PopularityScore)
            .Take(limit)
            .ToList();
    }

    private static HybridSearchResultItemDto MapToDto(
        Domain.Entities.Media m,
        double finalScore,
        double keywordScore,
        double vectorScore,
        MatchedSubtitleSceneDto? matchedScene)
    {
        return new HybridSearchResultItemDto
        {
            MediaId = m.Id,
            Token = m.Token,
            Title = m.Title,
            Description = m.Description,
            SourceType = m.SourceType,
            CreatorUserId = m.SourceType == "YouTube" ? null : m.CreatorUserId,
            CreatorFullName = m.SourceType == "YouTube" ? null : m.CreatorUser?.FullName,
            CreatorAvatarUrl = m.SourceType == "YouTube" ? null : (m.CreatorUser?.AvatarUrl ?? m.CreatorUser?.ProfileImage),
            YouTubeVideoId = m.YouTubeVideoId,
            YouTubeChannelName = m.YouTubeChannelName,
            YouTubeChannelAvatarUrl = m.YouTubeChannelAvatarUrl,
            ThumbnailUrl = m.ThumbnailUrl,
            VideoUrl = m.VideoUrl,
            Level = m.Level,
            LanguageId = m.LanguageId,
            DurationSeconds = m.DurationSeconds > 0 ? m.DurationSeconds : (m.DurationalMinutes ?? 0) * 60,
            ViewsCount = m.ViewsCount,
            PopularityScore = m.PopularityScore,
            TrendingScore = m.TrendingScore,
            Tags = m.MediaTags
                .OrderByDescending(mt => mt.RelevanceWeight)
                .Where(mt => mt.Tag != null)
                .Select(mt => mt.Tag!.Name)
                .ToList(),
            FinalSearchScore = Math.Round(finalScore, 4),
            KeywordScore = Math.Round(keywordScore, 3),
            VectorScore = Math.Round(vectorScore, 3),
            MatchedScene = matchedScene
        };
    }

    public static double CosineSimilarity(float[] vecA, float[] vecB)
    {
        if (vecA == null || vecB == null || vecA.Length == 0 || vecA.Length != vecB.Length)
            return 0;

        double dot = 0;
        double normA = 0;
        double normB = 0;

        for (int i = 0; i < vecA.Length; i++)
        {
            dot += vecA[i] * vecB[i];
            normA += vecA[i] * vecA[i];
            normB += vecB[i] * vecB[i];
        }

        if (normA <= 0 || normB <= 0) return 0;
        return dot / (Math.Sqrt(normA) * Math.Sqrt(normB));
    }
}
