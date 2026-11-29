using System.Collections.Generic;
using System.Threading.Tasks;
using Lanswitch.Domain.Entities;

namespace Lanswitch.Application.Interfaces;

public class YouTubeVideoDetails
{
    public string VideoId { get; set; } = null!;
    public string Title { get; set; } = null!;
    public string ChannelName { get; set; } = null!;
    public int DurationSeconds { get; set; }
    public string Description { get; set; } = "";
    public List<string> Keywords { get; set; } = new();
    public List<string> Hashtags { get; set; } = new();
    public string OriginalThumbnailUrl { get; set; } = "";
    public string? R2ThumbnailUrl { get; set; }
}

public class YouTubeSearchResultItem
{
    public string Id { get; set; } = null!;
    public string Title { get; set; } = null!;
    public string Channel { get; set; } = null!;
    public string? DurationFormatted { get; set; }
    public int DurationSeconds { get; set; }
    public string? ViewsText { get; set; }
    public string ThumbnailUrl { get; set; } = null!;
    public string? ExistingToken { get; set; }
    public long? ExistingMediaId { get; set; }
}

public interface IYouTubeIntegrationService
{
    string? ExtractVideoId(string? urlOrId);
    Task<YouTubeVideoDetails> FetchVideoDetailsAsync(string ytId);
    Task<string> DownloadAndUploadThumbnailToR2Async(string ytId, string? fallbackUrl = null);
    Task<List<YouTubeSearchResultItem>> SearchYouTubeAsync(string query, int limit = 25);
    Task<Media> GetOrCreateMediaFromYouTubeAsync(string ytId, string? customTitle = null, long? playlistId = null);
}
