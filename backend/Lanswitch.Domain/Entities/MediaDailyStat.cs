using System;
using System.Text.Json.Serialization;

namespace Lanswitch.Domain.Entities;

public class MediaDailyStat : BaseEntity
{
    public long MediaId { get; set; }
    public DateOnly Date { get; set; }
    public int ViewsCount { get; set; } = 0;
    public long WatchTimeSeconds { get; set; } = 0;
    public int LikesGained { get; set; } = 0;
    public int WordLookupsCount { get; set; } = 0;

    [JsonIgnore]
    public virtual Media? Media { get; set; }
}
