using Lanswitch.Domain.Entities;
using Lanswitch.Infrastructure.Data;
using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Telegram.Bot;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace Lanswitch.Api.Extensions
{
    public static class WebhookExtensions
    {
        public static async Task<WebApplication> UseTelegramWebhook(this WebApplication app, IConfiguration configuration)
        {
            using var scope = app.Services.CreateScope();
            var botClient = scope.ServiceProvider.GetRequiredService<ITelegramBotClient>();
            var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var loggerFactory = scope.ServiceProvider.GetRequiredService<ILoggerFactory>();
            var logger = loggerFactory.CreateLogger("WebhookExtensions");
            var webhookUrl = configuration["BotConfiguration:WebhookUrl"];

            // -----------------------  Lanswitch 2.0 DB Schema Migration & Seed  -----------------------
            try
            {
                try
                {
                    dbContext.Database.ExecuteSqlRaw(@"
                        -- 1. Drop obsolete Teacher, Classroom, Telegram Group, Book, Episode, and Old Subscription tables
                        DROP TABLE IF EXISTS ""ItemSubmissionAttachments"" CASCADE;
                        DROP TABLE IF EXISTS ""AssignmentItemSubmissions"" CASCADE;
                        DROP TABLE IF EXISTS ""AssignmentItems"" CASCADE;
                        DROP TABLE IF EXISTS ""Assignments"" CASCADE;
                        DROP TABLE IF EXISTS ""AiHomeworkDrafts"" CASCADE;
                        DROP TABLE IF EXISTS ""TeacherHomeworkContexts"" CASCADE;
                        DROP TABLE IF EXISTS ""GroupMessageContexts"" CASCADE;
                        DROP TABLE IF EXISTS ""GroupAdmins"" CASCADE;
                        DROP TABLE IF EXISTS ""GroupMembers"" CASCADE;
                        DROP TABLE IF EXISTS ""CustomVocabularyWords"" CASCADE;
                        DROP TABLE IF EXISTS ""CustomVocabularyCollections"" CASCADE;
                        DROP TABLE IF EXISTS ""TelegramGroups"" CASCADE;
                        DROP TABLE IF EXISTS ""BookWords"" CASCADE;
                        DROP TABLE IF EXISTS ""BookUnits"" CASCADE;
                        DROP TABLE IF EXISTS ""BookParts"" CASCADE;
                        DROP TABLE IF EXISTS ""Books"" CASCADE;
                        DROP TABLE IF EXISTS ""EpisodeChatMessages"" CASCADE;
                        DROP TABLE IF EXISTS ""Episodes"" CASCADE;
                        DROP TABLE IF EXISTS ""UserSubscriptions"" CASCADE;
                        DROP TABLE IF EXISTS ""SubscriptionPlanConfigs"" CASCADE;
                        DROP TABLE IF EXISTS ""SubscriptionPaymentRequests"" CASCADE;
                        DROP TABLE IF EXISTS ""SubscriptionLogs"" CASCADE;
                        DROP TABLE IF EXISTS ""CardPaymentSettings"" CASCADE;

                        -- 2. Clean EpisodeId from Subtitles and WatchHistories if exists
                        ALTER TABLE ""Subtitles"" DROP COLUMN IF EXISTS ""EpisodeId"";
                        ALTER TABLE ""WatchHistories"" DROP COLUMN IF EXISTS ""EpisodeId"";

                        -- 3. Update Users table with Profile Subscribers & Creator Premium columns
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""Bio"" text;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""SubscribersCount"" integer NOT NULL DEFAULT 0;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""FollowingCount"" integer NOT NULL DEFAULT 0;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""IsPremium"" boolean NOT NULL DEFAULT false;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""PremiumPlanType"" character varying(32);
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""PremiumExpiresAt"" timestamp with time zone;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""IsBlocked"" boolean NOT NULL DEFAULT false;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""BlockReason"" text;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""BlockedAt"" timestamp with time zone;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""BlockedBy"" text;

                        -- 4. Update Medias table with YouTube/Upload ownership, Popularity, Trending & Vector Embedding columns
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""SourceType"" character varying(24) NOT NULL DEFAULT 'YouTube';
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""CreatorUserId"" bigint REFERENCES ""Users""(""Id"") ON DELETE SET NULL;
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""YouTubeVideoId"" character varying(32);
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""YouTubeChannelName"" text;
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""YouTubeChannelAvatarUrl"" text;
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""DurationSeconds"" integer NOT NULL DEFAULT 0;
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""FileSizeBytes"" bigint;
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""ViewsCount"" bigint NOT NULL DEFAULT 0;
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""TotalWatchTimeSeconds"" bigint NOT NULL DEFAULT 0;
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""AverageRetentionRate"" double precision NOT NULL DEFAULT 0;
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""WordLookupsCount"" bigint NOT NULL DEFAULT 0;
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""PopularityScore"" double precision NOT NULL DEFAULT 0;
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""TrendingScore"" double precision NOT NULL DEFAULT 0;
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""Embedding"" real[];
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""EmbeddingStatus"" character varying(24) NOT NULL DEFAULT 'Pending';
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""IsPublished"" boolean NOT NULL DEFAULT true;

                        -- 5. Create Playlists (Serial | Tutorial | Playlist) & PlaylistItems
                        CREATE TABLE IF NOT EXISTS ""Playlists"" (
                            ""Id"" bigserial PRIMARY KEY,
                            ""Title"" text NOT NULL,
                            ""Description"" text,
                            ""ThumbnailUrl"" text,
                            ""Type"" character varying(24) NOT NULL DEFAULT 'Playlist',
                            ""CreatorUserId"" bigint NOT NULL REFERENCES ""Users""(""Id"") ON DELETE CASCADE,
                            ""LanguageId"" bigint NOT NULL DEFAULT 2,
                            ""Level"" character varying(16) DEFAULT 'B1',
                            ""ItemsCount"" integer NOT NULL DEFAULT 0,
                            ""ViewsCount"" bigint NOT NULL DEFAULT 0,
                            ""IsPublished"" boolean NOT NULL DEFAULT true,
                            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""UpdatedAt"" timestamp with time zone
                        );

                        CREATE TABLE IF NOT EXISTS ""PlaylistItems"" (
                            ""Id"" bigserial PRIMARY KEY,
                            ""PlaylistId"" bigint NOT NULL REFERENCES ""Playlists""(""Id"") ON DELETE CASCADE,
                            ""MediaId"" bigint NOT NULL REFERENCES ""Medias""(""Id"") ON DELETE CASCADE,
                            ""OrderIndex"" integer NOT NULL DEFAULT 1,
                            ""CustomTitle"" text,
                            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""UpdatedAt"" timestamp with time zone,
                            UNIQUE (""PlaylistId"", ""MediaId"")
                        );

                        -- 6. Create UserFollows (Profile Subscriptions)
                        CREATE TABLE IF NOT EXISTS ""UserFollows"" (
                            ""Id"" bigserial PRIMARY KEY,
                            ""FollowerId"" bigint NOT NULL REFERENCES ""Users""(""Id"") ON DELETE CASCADE,
                            ""FollowingId"" bigint NOT NULL REFERENCES ""Users""(""Id"") ON DELETE CASCADE,
                            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""UpdatedAt"" timestamp with time zone,
                            UNIQUE (""FollowerId"", ""FollowingId"")
                        );

                        -- 7. Create Tags, MediaTags & UserTagInterests
                        CREATE TABLE IF NOT EXISTS ""Tags"" (
                            ""Id"" bigserial PRIMARY KEY,
                            ""Name"" character varying(64) NOT NULL,
                            ""Slug"" character varying(64) NOT NULL UNIQUE,
                            ""LanguageId"" bigint,
                            ""UsageCount"" integer NOT NULL DEFAULT 0,
                            ""TotalViewsCount"" bigint NOT NULL DEFAULT 0,
                            ""TotalWatchTimeSeconds"" bigint NOT NULL DEFAULT 0,
                            ""TrendingScore"" double precision NOT NULL DEFAULT 0,
                            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""UpdatedAt"" timestamp with time zone
                        );

                        CREATE TABLE IF NOT EXISTS ""MediaTags"" (
                            ""Id"" bigserial PRIMARY KEY,
                            ""MediaId"" bigint NOT NULL REFERENCES ""Medias""(""Id"") ON DELETE CASCADE,
                            ""TagId"" bigint NOT NULL REFERENCES ""Tags""(""Id"") ON DELETE CASCADE,
                            ""RelevanceWeight"" double precision NOT NULL DEFAULT 1.0,
                            ""IsAiGenerated"" boolean NOT NULL DEFAULT false,
                            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""UpdatedAt"" timestamp with time zone,
                            UNIQUE (""MediaId"", ""TagId"")
                        );

                        CREATE TABLE IF NOT EXISTS ""UserTagInterests"" (
                            ""Id"" bigserial PRIMARY KEY,
                            ""UserId"" bigint NOT NULL REFERENCES ""Users""(""Id"") ON DELETE CASCADE,
                            ""TagId"" bigint NOT NULL REFERENCES ""Tags""(""Id"") ON DELETE CASCADE,
                            ""WatchCount"" integer NOT NULL DEFAULT 0,
                            ""TotalWatchSeconds"" bigint NOT NULL DEFAULT 0,
                            ""AffinityScore"" double precision NOT NULL DEFAULT 0,
                            ""LastInteractedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""UpdatedAt"" timestamp with time zone,
                            UNIQUE (""UserId"", ""TagId"")
                        );

                        -- 8. Create MediaDailyStats
                        CREATE TABLE IF NOT EXISTS ""MediaDailyStats"" (
                            ""Id"" bigserial PRIMARY KEY,
                            ""MediaId"" bigint NOT NULL REFERENCES ""Medias""(""Id"") ON DELETE CASCADE,
                            ""Date"" date NOT NULL,
                            ""ViewsCount"" integer NOT NULL DEFAULT 0,
                            ""WatchTimeSeconds"" bigint NOT NULL DEFAULT 0,
                            ""LikesGained"" integer NOT NULL DEFAULT 0,
                            ""WordLookupsCount"" integer NOT NULL DEFAULT 0,
                            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""UpdatedAt"" timestamp with time zone,
                            UNIQUE (""MediaId"", ""Date"")
                        );

                        -- 9. Create EmbeddingJobs & SubtitleEmbeddingChunks
                        CREATE TABLE IF NOT EXISTS ""EmbeddingJobs"" (
                            ""Id"" bigserial PRIMARY KEY,
                            ""MediaId"" bigint NOT NULL REFERENCES ""Medias""(""Id"") ON DELETE CASCADE,
                            ""JobType"" character varying(32) NOT NULL DEFAULT 'MediaOverview',
                            ""Priority"" integer NOT NULL DEFAULT 1,
                            ""Status"" character varying(24) NOT NULL DEFAULT 'Pending',
                            ""Attempts"" integer NOT NULL DEFAULT 0,
                            ""ScheduledAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""ProcessedAt"" timestamp with time zone,
                            ""LastError"" text,
                            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""UpdatedAt"" timestamp with time zone
                        );

                        CREATE TABLE IF NOT EXISTS ""SubtitleEmbeddingChunks"" (
                            ""Id"" bigserial PRIMARY KEY,
                            ""MediaId"" bigint NOT NULL REFERENCES ""Medias""(""Id"") ON DELETE CASCADE,
                            ""ChunkIndex"" integer NOT NULL DEFAULT 1,
                            ""StartTime"" interval NOT NULL,
                            ""EndTime"" interval NOT NULL,
                            ""ChunkText"" text NOT NULL,
                            ""Embedding"" real[],
                            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""UpdatedAt"" timestamp with time zone
                        );
                    ");
                }
                catch (Exception rawEx)
                {
                    logger.LogWarning(rawEx, "ExecuteSqlRaw schema migration warning");
                }

                // Seed Languages
                if (!dbContext.Languages.Any())
                {
                    dbContext.Languages.AddRange(
                        new Language { Title = "O'zbekcha" },
                        new Language { Title = "English" },
                        new Language { Title = "Русский" }
                    );
                    dbContext.SaveChanges();
                }

                // Seed Starter Tags
                if (!dbContext.Tags.Any())
                {
                    var starterTags = new[]
                    {
                        ("Podcast", "podcast", 15.0),
                        ("IELTS", "ielts", 14.0),
                        ("Daily Conversation", "daily-conversation", 13.0),
                        ("Movies", "movies", 12.0),
                        ("Business English", "business-english", 11.0),
                        ("Grammar", "grammar", 10.0),
                        ("Technology", "technology", 9.0),
                        ("Motivation", "motivation", 8.0)
                    };
                    foreach (var (name, slug, score) in starterTags)
                    {
                        dbContext.Tags.Add(new Tag
                        {
                            Name = name,
                            Slug = slug,
                            LanguageId = 2,
                            TrendingScore = score
                        });
                    }
                    dbContext.SaveChanges();
                }
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "❌ Database migration/seed error");
            }

            // -----------------------  Telegram webhook  -----------------------
            if (!string.IsNullOrWhiteSpace(webhookUrl))
            {
                try
                {
                    await botClient.SetWebhook(url: webhookUrl, dropPendingUpdates: true);
                    logger.LogInformation("✅ Webhook configured successfully: {Url}", webhookUrl);
                }
                catch (Exception ex)
                {
                    logger.LogWarning(ex, "⚠️ Could not configure Telegram webhook.");
                }
            }

            return app;
        }
    }
}
