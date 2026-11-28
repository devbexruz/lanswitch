using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace Lanswitch.Domain.Entities;

public class Subtitle : BaseEntity
{
    public long MediaId { get; set; }
    public int Index { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
    public string Text { get; set; } = null!;

    public float[]? Embedding { get; set; }

    [JsonIgnore]
    public virtual Media? Media { get; set; }

    [JsonIgnore]
    public virtual ICollection<Gap> Gaps { get; set; } = new List<Gap>();

    [JsonIgnore]
    public virtual ICollection<SubtitleWord> SubtitleWords { get; set; } = new List<SubtitleWord>();
}
