using Lanswitch.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Lanswitch.Infrastructure.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    // 1. Foydalanuvchilar, Profillar va Xavfsizlik
    public DbSet<User> Users { get; set; }
    public DbSet<UserFollow> UserFollows { get; set; }
    public DbSet<Language> Languages { get; set; }
    public DbSet<LearningLanguage> LearningLanguages { get; set; }
    public DbSet<UserSession> UserSessions { get; set; }
    public DbSet<AppNotification> AppNotifications { get; set; }

    // 2. YouTube & Yuklangan Videolar, Pleylistlar (Serial / Tutorial / Playlist) va Teglar
    public DbSet<Category> Categories { get; set; }
    public DbSet<Media> Medias { get; set; }
    public DbSet<Playlist> Playlists { get; set; }
    public DbSet<PlaylistItem> PlaylistItems { get; set; }
    public DbSet<Tag> Tags { get; set; }
    public DbSet<MediaTag> MediaTags { get; set; }
    public DbSet<UserTagInterest> UserTagInterests { get; set; }
    public DbSet<MediaDailyStat> MediaDailyStats { get; set; }

    // 3. Subtitrlar, Vektor Qidiruv, Navbatli Embedding va AI Lug'at / Grammatika
    public DbSet<Subtitle> Subtitles { get; set; }
    public DbSet<SubtitleEmbeddingChunk> SubtitleEmbeddingChunks { get; set; }
    public DbSet<EmbeddingJob> EmbeddingJobs { get; set; }
    public DbSet<GrammarContext> GrammarContexts { get; set; }
    public DbSet<Gap> Gaps { get; set; }
    public DbSet<Word> Words { get; set; }
    public DbSet<WordTranslate> WordTranslates { get; set; }
    public DbSet<UserWord> UserWords { get; set; }
    public DbSet<UserGrammar> UserGrammars { get; set; }
    public DbSet<SubtitleWord> SubtitleWords { get; set; }
    public DbSet<MediaChatMessage> MediaChatMessages { get; set; }

    // 4. Izohlar, Reaksiyalar va Ko'rish Tarixi
    public DbSet<Comment> Comments { get; set; }
    public DbSet<CommentLike> CommentLikes { get; set; }
    public DbSet<MediaLike> MediaLikes { get; set; }
    public DbSet<WatchHistory> WatchHistories { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Word unique index
        modelBuilder.Entity<Word>()
            .HasIndex(w => new { w.LanguageId, w.Text })
            .IsUnique();

        // Media -> CreatorUser (NULL for YouTube videos, User.Id for uploaded videos)
        modelBuilder.Entity<Media>(entity =>
        {
            entity.HasIndex(m => m.Token).IsUnique();
            entity.HasIndex(m => m.YouTubeVideoId);
            entity.HasIndex(m => m.SourceType);
            entity.HasIndex(m => m.TrendingScore);
            entity.HasIndex(m => m.PopularityScore);

            entity.HasOne(m => m.CreatorUser)
                .WithMany(u => u.UploadedMedias)
                .HasForeignKey(m => m.CreatorUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // Playlists (Type: Serial | Tutorial | Playlist)
        modelBuilder.Entity<Playlist>(entity =>
        {
            entity.HasIndex(p => p.Type);
            entity.HasOne(p => p.CreatorUser)
                .WithMany(u => u.CreatedPlaylists)
                .HasForeignKey(p => p.CreatorUserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(p => p.Language)
                .WithMany()
                .HasForeignKey(p => p.LanguageId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // PlaylistItems (Any Media can be added to a Playlist)
        modelBuilder.Entity<PlaylistItem>(entity =>
        {
            entity.HasIndex(pi => new { pi.PlaylistId, pi.MediaId }).IsUnique();
            entity.HasIndex(pi => new { pi.PlaylistId, pi.OrderIndex });

            entity.HasOne(pi => pi.Playlist)
                .WithMany(p => p.Items)
                .HasForeignKey(pi => pi.PlaylistId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(pi => pi.Media)
                .WithMany(m => m.PlaylistItems)
                .HasForeignKey(pi => pi.MediaId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // UserFollows (Profile to Profile Subscription)
        modelBuilder.Entity<UserFollow>(entity =>
        {
            entity.HasIndex(uf => new { uf.FollowerId, uf.FollowingId }).IsUnique();

            entity.HasOne(uf => uf.Follower)
                .WithMany()
                .HasForeignKey(uf => uf.FollowerId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(uf => uf.Following)
                .WithMany()
                .HasForeignKey(uf => uf.FollowingId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // Tags
        modelBuilder.Entity<Tag>(entity =>
        {
            entity.HasIndex(t => t.Slug).IsUnique();
            entity.HasIndex(t => t.TrendingScore);
        });

        // MediaTags
        modelBuilder.Entity<MediaTag>(entity =>
        {
            entity.HasIndex(mt => new { mt.MediaId, mt.TagId }).IsUnique();

            entity.HasOne(mt => mt.Media)
                .WithMany(m => m.MediaTags)
                .HasForeignKey(mt => mt.MediaId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(mt => mt.Tag)
                .WithMany(t => t.MediaTags)
                .HasForeignKey(mt => mt.TagId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // UserTagInterests
        modelBuilder.Entity<UserTagInterest>(entity =>
        {
            entity.HasIndex(uti => new { uti.UserId, uti.TagId }).IsUnique();

            entity.HasOne(uti => uti.User)
                .WithMany(u => u.TagInterests)
                .HasForeignKey(uti => uti.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(uti => uti.Tag)
                .WithMany(t => t.UserInterests)
                .HasForeignKey(uti => uti.TagId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // MediaDailyStats
        modelBuilder.Entity<MediaDailyStat>(entity =>
        {
            entity.HasIndex(mds => new { mds.MediaId, mds.Date }).IsUnique();

            entity.HasOne(mds => mds.Media)
                .WithMany(m => m.DailyStats)
                .HasForeignKey(mds => mds.MediaId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // EmbeddingJobs (Rate-limited Queue)
        modelBuilder.Entity<EmbeddingJob>(entity =>
        {
            entity.HasIndex(ej => new { ej.Status, ej.Priority, ej.ScheduledAt });

            entity.HasOne(ej => ej.Media)
                .WithMany()
                .HasForeignKey(ej => ej.MediaId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // SubtitleEmbeddingChunks (30-45s Semantic Subtitle Windows)
        modelBuilder.Entity<SubtitleEmbeddingChunk>(entity =>
        {
            entity.HasIndex(sec => new { sec.MediaId, sec.ChunkIndex });

            entity.HasOne(sec => sec.Media)
                .WithMany(m => m.SubtitleChunks)
                .HasForeignKey(sec => sec.MediaId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}