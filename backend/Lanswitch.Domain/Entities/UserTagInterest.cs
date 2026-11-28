using System;
using System.Text.Json.Serialization;

namespace Lanswitch.Domain.Entities;

public class UserTagInterest : BaseEntity
{
    public long UserId { get; set; }
    public long TagId { get; set; }
    public int WatchCount { get; set; } = 0;
    public long TotalWatchSeconds { get; set; } = 0;
    public double AffinityScore { get; set; } = 0;
    public DateTime LastInteractedAt { get; set; } = DateTime.UtcNow;

    [JsonIgnore]
    public virtual User? User { get; set; }

    [JsonIgnore]
    public virtual Tag? Tag { get; set; }
}
