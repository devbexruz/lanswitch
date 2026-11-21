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
        /// <summary>
        /// Configures database migration, seed data and Telegram webhook.
        /// Call after <c>var app = builder.Build();</c>.
        /// </summary>
        public static async Task<WebApplication> UseTelegramWebhook(this WebApplication app, IConfiguration configuration)
        {
            using var scope = app.Services.CreateScope();
            var botClient = scope.ServiceProvider.GetRequiredService<ITelegramBotClient>();
            var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var loggerFactory = scope.ServiceProvider.GetRequiredService<ILoggerFactory>();
            var logger = loggerFactory.CreateLogger("WebhookExtensions");
            var webhookUrl = configuration["BotConfiguration:WebhookUrl"];

            // -----------------------  DB migration & seed  -----------------------
            try
            {
                try
                {
                    dbContext.Database.ExecuteSqlRaw(@"
                        ALTER TABLE ""CardPaymentSettings"" ADD COLUMN IF NOT EXISTS ""InitialBonusAmount"" numeric NOT NULL DEFAULT 25000;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""HasReceivedInitialBonus"" boolean NOT NULL DEFAULT false;
                        ALTER TABLE ""Users"" ALTER COLUMN ""HasReceivedInitialBonus"" SET DEFAULT false;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""IsBlocked"" boolean NOT NULL DEFAULT false;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""BlockReason"" text;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""BlockedAt"" timestamp with time zone;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""BlockedBy"" text;
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""ViewsCount"" bigint NOT NULL DEFAULT 0;
                        ALTER TABLE ""Medias"" ADD COLUMN IF NOT EXISTS ""IsPublished"" boolean NOT NULL DEFAULT true;
                        ALTER TABLE ""CommentLikes"" ADD COLUMN IF NOT EXISTS ""IsDislike"" boolean NOT NULL DEFAULT false;

                        CREATE TABLE IF NOT EXISTS ""MediaLikes"" (
                            ""Id"" bigserial PRIMARY KEY,
                            ""MediaId"" bigint NOT NULL,
                            ""UserId"" bigint NOT NULL,
                            ""IsDislike"" boolean NOT NULL DEFAULT false,
                            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""UpdatedAt"" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
                        );

                        CREATE TABLE IF NOT EXISTS ""TeacherHomeworkContexts"" (
                            ""Id"" bigserial PRIMARY KEY,
                            ""TeacherId"" bigint NOT NULL,
                            ""GroupId"" bigint,
                            ""LearnedContext"" text NOT NULL DEFAULT '',
                            ""LastTemplateJson"" text,
                            ""TotalAssignmentsCreated"" integer NOT NULL DEFAULT 0,
                            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""UpdatedAt"" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
                        );

                        CREATE TABLE IF NOT EXISTS ""AiHomeworkDrafts"" (
                            ""Id"" bigserial PRIMARY KEY,
                            ""DraftCode"" character varying(64) NOT NULL,
                            ""TeacherId"" bigint NOT NULL,
                            ""GroupId"" bigint NOT NULL,
                            ""RawInputText"" text NOT NULL,
                            ""AudioFileId"" text,
                            ""Title"" text NOT NULL DEFAULT 'Yangi Uyga Vazifa',
                            ""Deadline"" timestamp with time zone NOT NULL,
                            ""ItemsJson"" text NOT NULL DEFAULT '[]',
                            ""Explanation"" text,
                            ""Status"" character varying(32) NOT NULL DEFAULT 'PendingConfirm',
                            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""UpdatedAt"" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
                        );

                        CREATE TABLE IF NOT EXISTS ""GroupMessageContexts"" (
                            ""Id"" bigserial PRIMARY KEY,
                            ""GroupId"" bigint NOT NULL,
                            ""TelegramChatId"" bigint NOT NULL,
                            ""SenderUserId"" bigint,
                            ""SenderName"" text NOT NULL DEFAULT '',
                            ""UserMessage"" text NOT NULL,
                            ""BotReply"" text NOT NULL,
                            ""Embedding"" real[],
                            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""UpdatedAt"" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
                        );
                        CREATE INDEX IF NOT EXISTS ""IX_GroupMessageContexts_GroupId"" ON ""GroupMessageContexts"" (""GroupId"");

                        ALTER TABLE ""AssignmentItems"" ADD COLUMN IF NOT EXISTS ""TargetCustomCollectionId"" bigint;
                        ALTER TABLE ""AssignmentItems"" ADD COLUMN IF NOT EXISTS ""IsReminderOnly"" boolean NOT NULL DEFAULT false;

                        CREATE TABLE IF NOT EXISTS ""CustomVocabularyCollections"" (
                            ""Id"" bigserial PRIMARY KEY,
                            ""TeacherId"" bigint NOT NULL,
                            ""Title"" text NOT NULL,
                            ""Description"" text,
                            ""LanguageId"" bigint NOT NULL DEFAULT 2,
                            ""TargetScope"" character varying(32) NOT NULL DEFAULT 'AllStudents',
                            ""TargetGroupId"" bigint,
                            ""WordsCount"" integer NOT NULL DEFAULT 0,
                            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""UpdatedAt"" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
                        );

                        CREATE TABLE IF NOT EXISTS ""CustomVocabularyWords"" (
                            ""Id"" bigserial PRIMARY KEY,
                            ""CollectionId"" bigint NOT NULL,
                            ""Word"" text NOT NULL,
                            ""TranslationUz"" text NOT NULL,
                            ""Ipa"" text,
                            ""PartOfSpeech"" text,
                            ""ExampleSentence"" text,
                            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            ""UpdatedAt"" timestamp with time zone DEFAULT CURRENT_TIMESTAMP
                        );

                        CREATE INDEX IF NOT EXISTS ""IX_CustomVocabularyCollections_TeacherId"" ON ""CustomVocabularyCollections"" (""TeacherId"");
                        CREATE INDEX IF NOT EXISTS ""IX_CustomVocabularyCollections_TargetGroupId"" ON ""CustomVocabularyCollections"" (""TargetGroupId"");
                        CREATE INDEX IF NOT EXISTS ""IX_CustomVocabularyWords_CollectionId"" ON ""CustomVocabularyWords"" (""CollectionId"");
                    ");
                }
                catch (Exception rawEx)
                {
                    logger.LogWarning(rawEx, "ExecuteSqlRaw error");
                }

                dbContext.Database.Migrate();

                // Languages
                if (!dbContext.Languages.Any())
                {
                    dbContext.Languages.AddRange(
                        new Language { Title = "O'zbekcha" },
                        new Language { Title = "English" },
                        new Language { Title = "Русский" }
                    );
                    dbContext.SaveChanges();
                    logger.LogInformation("✅ Default languages added.");
                }

                // Fix corrupted Russian language title if exists
                var russianLang = dbContext.Languages.FirstOrDefault(l => l.Id == 3 || l.Title.Contains("Ð"));
                if (russianLang != null && (russianLang.Title != "Русский"))
                {
                    russianLang.Title = "Русский";
                    dbContext.SaveChanges();
                    logger.LogInformation("✅ Russian language title fixed.");
                }

                // Categories
                if (!dbContext.Categories.Any())
                {
                    dbContext.Categories.Add(new Category { Name = "Asosiy Kategoriya" });
                    dbContext.SaveChanges();
                    logger.LogInformation("✅ Default category added.");
                }

                // Default English grammar rules
                if (!dbContext.Set<GrammarContext>().Any())
                {
                    dbContext.Set<GrammarContext>().AddRange(
                        new GrammarContext
                        {
                            LanguageId = 2,
                            Name = "Simple Present Tense",
                            Description = "Uses the base form of the verb for habitual actions.",
                            Content = "Subject + verb (base form) + ..."
                        },
                        new GrammarContext
                        {
                            LanguageId = 2,
                            Name = "Simple Past Tense",
                            Description = "Regular verbs add -ed, irregular have unique forms.",
                            Content = "Subject + verb (past form) + ..."
                        },
                        new GrammarContext
                        {
                            LanguageId = 2,
                            Name = "Present Continuous",
                            Description = "Describes actions happening right now.",
                            Content = "Subject + am/is/are + verb‑ing"
                        }
                    );
                    dbContext.SaveChanges();
                    logger.LogInformation("✅ Default English grammar rules added.");
                }
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "❌ Database migration/seed error");
            }

            // -----------------------  Telegram webhook  -----------------------
            logger.LogInformation("=====================================");
            logger.LogInformation("⏳ Setting Telegram webhook…");
            logger.LogInformation($"🔗 Url: {webhookUrl}");

            if (!string.IsNullOrWhiteSpace(webhookUrl))
            {
                const int maxRetries = 3;
                var retryCount = 0;
                var configured = false;

                while (retryCount < maxRetries)
                {
                    try
                    {
                        await botClient.SetWebhook(url: webhookUrl, dropPendingUpdates: true);
                        logger.LogInformation("✅ Webhook configured successfully!");
                        configured = true;
                        break;
                    }
                    catch (Exception ex)
                    {
                        retryCount++;
                        logger.LogError(ex, "❌ Webhook configuration failed (Attempt {Attempt}/{MaxRetries})", retryCount, maxRetries);
                        if (retryCount < maxRetries)
                        {
                            await Task.Delay(2000);
                        }
                    }
                }

                if (!configured)
                {
                    logger.LogWarning("⚠️ Could not configure Telegram webhook. The server will continue running. Please check if your tunnel domain is valid and reachable.");
                }
            }
            else
            {
                logger.LogWarning("❌ Webhook URL not found in configuration!");
            }

            logger.LogInformation("=====================================");
            return app;
        }
    }
}
