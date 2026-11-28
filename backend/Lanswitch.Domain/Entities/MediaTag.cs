using System.Text.Json.Serialization;

namespace Lanswitch.Domain.Entities;

public class MediaTag : BaseEntity
{
    public long MediaId { get; set; }
    public long TagId { get; set; }
    public double RelevanceWeight { get; set; } = 1.0;
    public bool IsAiGenerated { get; set; } = false;

    [JsonIgnore]
    public virtual Media? Media { get; set; }

    [JsonIgnore]
    public virtual Tag? Tag { get; set; }
}
