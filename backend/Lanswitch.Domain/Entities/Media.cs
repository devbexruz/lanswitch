using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace Lanswitch.Domain.Entities;

public class Media : BaseEntity
{
    public string Title { get; set; } = null!;
    public string Description { get; set; } = null!;

    /// <summary>
    /// "YouTube" (CreatorUserId = null, YouTube iconkasi bilan chiqadi, hech kimga tegishli emas)
    /// "Upload" (Foydalanuvchi/Admin o'zi yuklagan video fayl, CreatorUserId = User.Id)
    /// </summary>
    public string SourceType { get; set; } = "YouTube";

    /// <summary>
    /// Unique public URL token for sharing and routing (e.g. /video/<token>)
    /// </summary>
    public string Token { get; set; } = GenerateToken();

    public static string GenerateToken()
    {
        return Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(6)).ToLowerInvariant();
    }

    public long? CreatorUserId { get; set; }
    public string? YouTubeVideoId { get; set; }
    public string? YouTubeChannelName { get; set; }
    public string? YouTubeChannelAvatarUrl { get; set; }

    public long LanguageId { get; set; }
    public string? VideoUrl { get; set; }
    public string Level { get; set; } = "B1";
    public string ThumbnailUrl { get; set; } = null!;
    public int? DurationalMinutes { get; set; }
    public int DurationSeconds { get; set; } = 0;
    public long? FileSizeBytes { get; set; }
    public bool IsFilm { get; set; } = true;

    // Mashhurlik va Analitika (YouTube Ranking Engine)
    public long ViewsCount { get; set; } = 0;
    public long TotalWatchTimeSeconds { get; set; } = 0;
    public double AverageRetentionRate { get; set; } = 0;
    public long WordLookupsCount { get; set; } = 0;
    public double PopularityScore { get; set; } = 0;
    public double TrendingScore { get; set; } = 0;

    // Navbatli Vektor Embedding (768-dim Gemini text-embedding-004)
    public float[]? Embedding { get; set; }
    public string EmbeddingStatus { get; set; } = "Pending"; // "Pending", "Processing", "Completed", "Failed"

    public bool IsPublished { get; set; } = true;

    [JsonIgnore]
    public virtual Language? Language { get; set; }

    [JsonIgnore]
    public virtual User? CreatorUser { get; set; }

    [JsonIgnore]
    public virtual ICollection<Category> Categories { get; set; } = new List<Category>();

    [JsonIgnore]
    public virtual ICollection<Subtitle> Subtitles { get; set; } = new List<Subtitle>();

    [JsonIgnore]
    public virtual ICollection<MediaTag> MediaTags { get; set; } = new List<MediaTag>();

    [JsonIgnore]
    public virtual ICollection<PlaylistItem> PlaylistItems { get; set; } = new List<PlaylistItem>();

    [JsonIgnore]
    public virtual ICollection<SubtitleEmbeddingChunk> SubtitleChunks { get; set; } = new List<SubtitleEmbeddingChunk>();

    [JsonIgnore]
    public virtual ICollection<MediaDailyStat> DailyStats { get; set; } = new List<MediaDailyStat>();
}
