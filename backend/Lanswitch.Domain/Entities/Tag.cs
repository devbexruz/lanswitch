using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace Lanswitch.Domain.Entities;

public class Tag : BaseEntity
{
    public string Name { get; set; } = null!;
    public string Slug { get; set; } = null!;
    public long? LanguageId { get; set; }
    public int UsageCount { get; set; } = 0;
    public long TotalViewsCount { get; set; } = 0;
    public long TotalWatchTimeSeconds { get; set; } = 0;
    public double TrendingScore { get; set; } = 0;

    [JsonIgnore]
    public virtual Language? Language { get; set; }

    [JsonIgnore]
    public virtual ICollection<MediaTag> MediaTags { get; set; } = new List<MediaTag>();

    [JsonIgnore]
    public virtual ICollection<UserTagInterest> UserInterests { get; set; } = new List<UserTagInterest>();
}
