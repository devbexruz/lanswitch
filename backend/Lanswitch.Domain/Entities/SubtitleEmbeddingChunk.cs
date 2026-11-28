using System;
using System.Text.Json.Serialization;

namespace Lanswitch.Domain.Entities;

public class SubtitleEmbeddingChunk : BaseEntity
{
    public long MediaId { get; set; }
    public int ChunkIndex { get; set; }
    public TimeSpan StartTime { get; set; }
    public TimeSpan EndTime { get; set; }
    public string ChunkText { get; set; } = null!;
    public float[]? Embedding { get; set; }

    [JsonIgnore]
    public virtual Media? Media { get; set; }
}
