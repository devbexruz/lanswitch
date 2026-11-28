using System.Text.Json.Serialization;

namespace Lanswitch.Domain.Entities;

public class PlaylistItem : BaseEntity
{
    public long PlaylistId { get; set; }
    public long MediaId { get; set; }
    public int OrderIndex { get; set; } = 1;
    public string? CustomTitle { get; set; }

    [JsonIgnore]
    public virtual Playlist? Playlist { get; set; }

    [JsonIgnore]
    public virtual Media? Media { get; set; }
}
