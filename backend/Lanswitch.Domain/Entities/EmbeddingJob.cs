using System;
using System.Text.Json.Serialization;

namespace Lanswitch.Domain.Entities;

public class EmbeddingJob : BaseEntity
{
    public long MediaId { get; set; }

    /// <summary>
    /// "MediaOverview" (Priority 1: Title + Description + Tags + Level)
    /// "SubtitleChunks" (Priority 2: 30-45s semantic subtitle windows)
    /// </summary>
    public string JobType { get; set; } = "MediaOverview";

    public int Priority { get; set; } = 1;

    /// <summary>
    /// "Pending", "Processing", "Completed", "Failed"
    /// </summary>
    public string Status { get; set; } = "Pending";

    public int Attempts { get; set; } = 0;
    public DateTime ScheduledAt { get; set; } = DateTime.UtcNow;
    public DateTime? ProcessedAt { get; set; }
    public string? LastError { get; set; }

    [JsonIgnore]
    public virtual Media? Media { get; set; }
}
