using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace Lanswitch.Domain.Entities;

public class Playlist : BaseEntity
{
    public string Title { get; set; } = null!;
    public string? Description { get; set; }
    public string? ThumbnailUrl { get; set; }

    /// <summary>
    /// "Serial" (Faqat Admin yarata oladi),
    /// "Tutorial" (Foydalanuvchi o'z profilida yaratadigan darslik turkumi),
    /// "Playlist" (Har qanday foydalanuvchi YouTube yoki boshqa videolarni yig'ib tuzadigan to'plam)
    /// </summary>
    public string Type { get; set; } = "Playlist";

    public long CreatorUserId { get; set; }
    public long LanguageId { get; set; } = 2; // 2 = English, 3 = Russian
    public string? Level { get; set; } = "B1";

    public int ItemsCount { get; set; } = 0;
    public long ViewsCount { get; set; } = 0;
    public bool IsPublished { get; set; } = true;

    [JsonIgnore]
    public virtual User? CreatorUser { get; set; }

    [JsonIgnore]
    public virtual Language? Language { get; set; }

    [JsonIgnore]
    public virtual ICollection<PlaylistItem> Items { get; set; } = new List<PlaylistItem>();
}
