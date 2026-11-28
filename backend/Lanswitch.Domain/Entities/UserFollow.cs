using System.Text.Json.Serialization;

namespace Lanswitch.Domain.Entities;

public class UserFollow : BaseEntity
{
    public long FollowerId { get; set; }
    public long FollowingId { get; set; }

    [JsonIgnore]
    public virtual User? Follower { get; set; }

    [JsonIgnore]
    public virtual User? Following { get; set; }
}
