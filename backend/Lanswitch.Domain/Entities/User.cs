using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace Lanswitch.Domain.Entities;

public class User : BaseEntity
{
    public long NativeLanguageId { get; set; } = 1;
    public string TelegramId { get; set; } = null!;
    public string? Username { get; set; }
    public string FullName { get; set; } = null!;
    public string? Bio { get; set; }
    public string? ProfileImage { get; set; }
    public string? AvatarUrl { get; set; }
    public string Role { get; set; } = "User"; // "User", "Admin"
    public bool IsAdmin { get; set; } = false;

    // Ijtimoiy Profil Obunachilari (YouTube Channel Subscribers)
    public int SubscribersCount { get; set; } = 0;
    public int FollowingCount { get; set; } = 0;

    // Yagona Creator Premium Tarifi (Free: 1/kun, 5/oy, 30min, 500MB | Premium: 5/kun, 60/oy, 1GB — 29k/oy yillik yoki 44k/1 oy)
    public bool IsPremium { get; set; } = false;
    public string? PremiumPlanType { get; set; } // "Monthly_44000", "Yearly_29000"
    public DateTime? PremiumExpiresAt { get; set; }

    // Admin tomonidan bloklash
    public bool IsBlocked { get; set; } = false;
    public string? BlockReason { get; set; }
    public DateTime? BlockedAt { get; set; }
    public string? BlockedBy { get; set; }

    // Auth Magic Link
    public string? LoginToken { get; set; }
    public DateTime? LoginTokenExpiry { get; set; }

    [JsonIgnore]
    public virtual Language? NativeLanguage { get; set; }

    [JsonIgnore]
    public virtual ICollection<LearningLanguage> LearningLanguages { get; set; } = new List<LearningLanguage>();

    [JsonIgnore]
    public virtual ICollection<UserWord> UserWords { get; set; } = new List<UserWord>();

    [JsonIgnore]
    public virtual ICollection<UserGrammar> UserGrammars { get; set; } = new List<UserGrammar>();

    [JsonIgnore]
    public virtual ICollection<UserSession> UserSessions { get; set; } = new List<UserSession>();

    [JsonIgnore]
    public virtual ICollection<Media> UploadedMedias { get; set; } = new List<Media>();

    [JsonIgnore]
    public virtual ICollection<Playlist> CreatedPlaylists { get; set; } = new List<Playlist>();

    [JsonIgnore]
    public virtual ICollection<UserTagInterest> TagInterests { get; set; } = new List<UserTagInterest>();
}
