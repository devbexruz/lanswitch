using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Lanswitch.Application.Interfaces;

public class MatchedSubtitleSceneDto
{
    public long ChunkId { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
    public int StartSeconds => (int)StartTime.TotalSeconds;
    public string SnippetText { get; set; } = null!;
    public double SimilarityScore { get; set; }
}

public class HybridSearchResultItemDto
{
    public long MediaId { get; set; }
    public string Token { get; set; } = null!;
    public string Title { get; set; } = null!;
    public string Description { get; set; } = null!;
    public string SourceType { get; set; } = "YouTube";
    public long? CreatorUserId { get; set; }
    public string? CreatorFullName { get; set; }
    public string? CreatorAvatarUrl { get; set; }
    public string? YouTubeVideoId { get; set; }
    public string? YouTubeChannelName { get; set; }
    public string? YouTubeChannelAvatarUrl { get; set; }
    public string ThumbnailUrl { get; set; } = null!;
    public string? VideoUrl { get; set; }
    public string Level { get; set; } = "B1";
    public long LanguageId { get; set; }
    public int DurationSeconds { get; set; }
    public long ViewsCount { get; set; }
    public double PopularityScore { get; set; }
    public double TrendingScore { get; set; }
    public List<string> Tags { get; set; } = new();
    public double FinalSearchScore { get; set; }
    public double KeywordScore { get; set; }
    public double VectorScore { get; set; }
    public MatchedSubtitleSceneDto? MatchedScene { get; set; }
}

public interface IHybridSearchService
{
    Task<List<HybridSearchResultItemDto>> SearchMediasAsync(
        string? query,
        string? tagSlug = null,
        long? languageId = null,
        string? level = null,
        string sortBy = "trending", // "trending", "popular", "recommended", "newest"
        long? currentUserId = null,
        int limit = 40);
}
