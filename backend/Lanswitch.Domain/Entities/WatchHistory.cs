using System;
using System.Text.Json.Serialization;

namespace Lanswitch.Domain.Entities;

public class WatchHistory : BaseEntity
{
    public long UserId { get; set; }
    public long MediaId { get; set; }

    public int CurrentTimeSeconds { get; set; }
    public bool IsCompleted { get; set; }
    public DateTime LastWatchedAt { get; set; }

    [JsonIgnore]
    public virtual User? User { get; set; }

    [JsonIgnore]
    public virtual Media? Media { get; set; }
}
