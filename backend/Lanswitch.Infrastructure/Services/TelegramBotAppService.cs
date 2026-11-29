using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Lanswitch.Application.Interfaces;
using Lanswitch.Domain.Entities;
using Lanswitch.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Telegram.Bot;
using Telegram.Bot.Types;
using Telegram.Bot.Types.Enums;
using Telegram.Bot.Types.ReplyMarkups;

namespace Lanswitch.Infrastructure.Services;

public class TelegramBotAppService : ITelegramBotAppService
{
    private readonly ITelegramBotClient _botClient;
    private readonly IMTProtoClient _mtClient;
    private readonly ICloudStorageService _storageService;
    private readonly IVideoProcessor _videoProcessor;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IConfiguration _configuration;

    private static readonly ConcurrentDictionary<string, (string Url, long ChatId)> PendingUrlDownloads = new();
    private static readonly HttpClient SharedHttpClient = new() { Timeout = TimeSpan.FromMinutes(15) };

    public TelegramBotAppService(
        ITelegramBotClient botClient,
        IMTProtoClient mtClient,
        ICloudStorageService storageService,
        IVideoProcessor videoProcessor,
        IServiceScopeFactory scopeFactory,
        IConfiguration configuration)
    {
        _botClient = botClient;
        _mtClient = mtClient;
        _storageService = storageService;
        _videoProcessor = videoProcessor;
        _scopeFactory = scopeFactory;
        _configuration = configuration;
    }

    private string GetFrontendBaseUrl()
    {
        var host = _configuration["BotConfiguration:HostAddress"] ?? "https://lanswitch.developerlogic.uz";
        return host.TrimEnd('/');
    }

    public async Task HandleUpdateAsync(Update update)
    {
        try
        {
            if (update.Type == UpdateType.Message && update.Message != null)
            {
                // Ignore group/supergroup chat messages completely (group functionality removed)
                if (update.Message.Chat.Type != ChatType.Private)
                    return;

                await HandlePrivateMessageAsync(update.Message);
            }
            else if (update.Type == UpdateType.CallbackQuery && update.CallbackQuery != null)
            {
                await HandleCallbackQueryAsync(update.CallbackQuery);
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[TelegramBotAppService] Error: {ex.Message}");
        }
    }

    private async Task HandlePrivateMessageAsync(Message message)
    {
        var chatId = message.Chat.Id;
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var quotaService = scope.ServiceProvider.GetRequiredService<IUploadQuotaService>();
        var popularityService = scope.ServiceProvider.GetRequiredService<IPopularityScoringService>();
        var geminiAi = scope.ServiceProvider.GetRequiredService<IGeminiAiService>();

        var user = await EnsureUserExistsAsync(db, message.From, chatId);
        if (user.IsBlocked)
        {
            await _botClient.SendMessage(chatId, $"⛔ Sizning profilingiz bloklangan.\nSabab: {user.BlockReason ?? "Qoidabuzarlik"}");
            return;
        }

        var text = message.Text?.Trim() ?? message.Caption?.Trim() ?? "";

        // 1. /start or /login commands
        if (text.StartsWith("/start", StringComparison.OrdinalIgnoreCase) ||
            text.StartsWith("/login", StringComparison.OrdinalIgnoreCase))
        {
            await SendWelcomeAndLoginMenuAsync(db, user, chatId);
            return;
        }

        // 2. /quota or /premium command
        if (text.StartsWith("/quota", StringComparison.OrdinalIgnoreCase) ||
            text.StartsWith("/premium", StringComparison.OrdinalIgnoreCase))
        {
            var quota = await quotaService.GetUserQuotaStatusAsync(user.Id);
            await SendQuotaSummaryAsync(chatId, quota);
            return;
        }

        // 3. Check if user sent a Video file or video Document
        if (message.Video != null || (message.Document != null && (message.Document.MimeType?.StartsWith("video/") == true)))
        {
            await HandleUserVideoUploadAsync(db, quotaService, popularityService, geminiAi, user, message);
            return;
        }

        // 4. Check if user sent a YouTube link
        var ytId = ExtractYouTubeVideoId(text);
        if (!string.IsNullOrEmpty(ytId))
        {
            await HandleYouTubeLinkSubmissionAsync(db, popularityService, chatId, text, ytId);
            return;
        }

        // 5. Check if Admin sent a direct URL to download to Cloudflare R2
        if (user.IsAdmin && Regex.IsMatch(text, @"^https?://\S+$", RegexOptions.IgnoreCase))
        {
            var code = Guid.NewGuid().ToString("N")[..8];
            PendingUrlDownloads[code] = (text, chatId);

            var kb = new InlineKeyboardMarkup(new[]
            {
                new[]
                {
                    InlineKeyboardButton.WithCallbackData("⬆️ Yukla (Cloudflare R2)", $"dlurl_yes_{code}"),
                    InlineKeyboardButton.WithCallbackData("❌ Yo'q", $"dlurl_no_{code}")
                }
            });

            await _botClient.SendMessage(
                chatId,
                $"🔗 <b>Havola aniqlandi:</b>\n<code>{text}</code>\n\nUshbu faylni Cloudflare R2 ga yuklab olaymi?",
                parseMode: ParseMode.Html,
                replyMarkup: kb);
            return;
        }

        // Default Help Message
        await SendWelcomeAndLoginMenuAsync(db, user, chatId);
    }

    private async Task SendWelcomeAndLoginMenuAsync(AppDbContext db, Domain.Entities.User user, long chatId)
    {
        user.LoginToken = Guid.NewGuid().ToString("N");
        user.LoginTokenExpiry = DateTime.UtcNow.AddMinutes(15);
        await db.SaveChangesAsync();

        var baseUrl = GetFrontendBaseUrl();
        var magicUrl = $"{baseUrl}/api/auth/redirect?token={user.LoginToken}";

        var kb = new InlineKeyboardMarkup(new[]
        {
            new[] { InlineKeyboardButton.WithWebApp("🎬 Lanswitch YouTube Platformani Ochish", new WebAppInfo { Url = baseUrl }) },
            new[] { InlineKeyboardButton.WithUrl("💻 Brauzer orqali kirish (Magic Link)", magicUrl) },
            new[] { InlineKeyboardButton.WithCallbackData("📊 Mening Video Yuklash Limitim & Premium", "check_quota") }
        });

        var msg = $"👋 <b>Salom, {System.Net.WebUtility.HtmlEncode(user.FullName)}!</b>\n\n" +
                  $"🎬 <b>Lanswitch 2.0</b> — YouTube va shaxsiy videolarni interaktiv subtitr hamda AI grammatika tahlili bilan bepul o'rganish platformasi!\n\n" +
                  $"📌 <b>Bot orqali nima qila olasiz?</b>\n" +
                  $"1️⃣ Menga istalgan <b>YouTube video link</b> yoki <b>Video fayl</b> yuboring — men sizga darhol <b>IFrame Player & AI Subtitr Tahlil URL</b> manzilini yaratib beraman!\n" +
                  $"2️⃣ <b>Bepul limit:</b> Kuniga 1 ta video (30 min / 500 MB gacha), oyda 5 ta video yuklash bepul.\n" +
                  $"3️⃣ <b>Creator Premium:</b> Kuniga 5 ta video (1 GB gacha), oyda 60 ta video (Yillik: 29,000 so'm/oy | 1 oy: 44,000 so'm).";

        await _botClient.SendMessage(chatId, msg, parseMode: ParseMode.Html, replyMarkup: kb);
    }

    private async Task SendQuotaSummaryAsync(long chatId, UploadQuotaStatusDto quota)
    {
        var baseUrl = GetFrontendBaseUrl();
        var msg = $"📊 <b>Sizning Video Yuklash Kvota Holatingiz:</b>\n\n" +
                  $"🏷 <b>Joriy Tarif:</b> {quota.PlanName}\n" +
                  $"📅 <b>Bugungi yuklashlar:</b> {quota.DailyUploadsUsed} / {quota.MaxDailyUploads} ta\n" +
                  $"🗓 <b>Shu oydagi yuklashlar:</b> {quota.MonthlyUploadsUsed} / {quota.MaxMonthlyUploads} ta\n" +
                  $"⏱ <b>Maksimal video davomiyligi:</b> {quota.MaxDurationMinutes} minut\n" +
                  $"📦 <b>Maksimal video hajmi:</b> {quota.MaxFileSizeMb} MB\n\n" +
                  (quota.IsPremium
                      ? $"✅ <b>Creator Premium faol!</b>"
                      : $"👑 <b>Creator Premium paketi:</b>\n• Kuniga <b>5 ta</b>, oyda <b>60 ta</b> video\n• Bitta video hajmi <b>1 GB</b> gacha\n• Narxi: Yillik olinsa <b>29,000 so'm/oy</b> (1 oylik sinov: <b>44,000 so'm</b>)");

        var kb = new InlineKeyboardMarkup(new[]
        {
            new[] { InlineKeyboardButton.WithWebApp("👤 Profilim & Videolarimni Ochish", new WebAppInfo { Url = $"{baseUrl}/movies" }) }
        });

        await _botClient.SendMessage(chatId, msg, parseMode: ParseMode.Html, replyMarkup: kb);
    }

    private async Task HandleYouTubeLinkSubmissionAsync(
        AppDbContext db,
        IPopularityScoringService popularityService,
        long chatId,
        string rawUrl,
        string ytId)
    {
        var existing = await db.Medias.FirstOrDefaultAsync(m => m.YouTubeVideoId == ytId);
        if (existing == null)
        {
            var (title, channelName, thumbnailUrl) = await FetchYouTubeOEmbedAsync(ytId);

            existing = new Media
            {
                Title = title,
                Description = $"YouTube video ({channelName})",
                SourceType = "YouTube",
                CreatorUserId = null, // YouTube video hech kimga tegishli bo'lmaydi!
                YouTubeVideoId = ytId,
                YouTubeChannelName = channelName,
                VideoUrl = $"https://www.youtube.com/watch?v={ytId}",
                ThumbnailUrl = thumbnailUrl,
                LanguageId = 2,
                Level = "B1",
                IsPublished = true,
                EmbeddingStatus = "Pending"
            };

            db.Medias.Add(existing);
            await db.SaveChangesAsync();

            // Navbatga (EmbeddingJobs) qo'shamiz (har 1-2 minutda 1 ta vektor va AI teglar yaratiladi)
            await popularityService.EnqueueMediaEmbeddingJobsAsync(existing.Id, includeSubtitles: false);
        }

        var baseUrl = GetFrontendBaseUrl();
        var mediaToken = !string.IsNullOrWhiteSpace(existing.Token) ? existing.Token : existing.Id.ToString();
        var watchUrl = $"{baseUrl}/video/{mediaToken}";

        var kb = new InlineKeyboardMarkup(new[]
        {
            new[] { InlineKeyboardButton.WithWebApp("▶️ IFrame Player va Subtitr Tahlilda Ochish", new WebAppInfo { Url = watchUrl }) },
            new[] { InlineKeyboardButton.WithUrl("🌐 Brauzerda Ochish", watchUrl) }
        });

        await _botClient.SendMessage(
            chatId,
            $"✅ <b>YouTube Video Tayyor!</b>\n\n" +
            $"🎬 <b>Nomi:</b> {System.Net.WebUtility.HtmlEncode(existing.Title)}\n" +
            $"📺 <b>Kanal:</b> {System.Net.WebUtility.HtmlEncode(existing.YouTubeChannelName ?? "YouTube")}\n" +
            $"🔗 <b>Maxsus Tahlil URL:</b>\n<code>{watchUrl}</code>\n\n" +
            $"👇 <i>Quyidagi tugmani bosib videoni IFrame playerda oching va subtitrlarini AI orqali tahlil qiling:</i>",
            parseMode: ParseMode.Html,
            replyMarkup: kb);
    }

    private async Task HandleUserVideoUploadAsync(
        AppDbContext db,
        IUploadQuotaService quotaService,
        IPopularityScoringService popularityService,
        IGeminiAiService geminiAi,
        Domain.Entities.User user,
        Message message)
    {
        var chatId = message.Chat.Id;
        long fileSize = message.Video?.FileSize ?? message.Document?.FileSize ?? 0;
        int durationSec = message.Video?.Duration ?? 0;
        string fileId = message.Video?.FileId ?? message.Document?.FileId ?? "";
        string rawTitle = !string.IsNullOrWhiteSpace(message.Caption)
            ? message.Caption.Trim()
            : (message.Video?.FileName ?? message.Document?.FileName ?? $"Video #{DateTime.UtcNow:yyyyMMdd_HHmm}");

        // 1. Validate User Upload Quota (Free: 1/day, 5/month, 30m, 500MB | Premium: 5/day, 60/month, 1GB)
        var validation = await quotaService.ValidateVideoUploadAsync(user.Id, fileSize, durationSec);
        if (!validation.IsAllowed)
        {
            await _botClient.SendMessage(
                chatId,
                $"⚠️ <b>Video yuklash cheklovi:</b>\n\n{validation.ErrorMessage}",
                parseMode: ParseMode.Html);
            if (validation.QuotaStatus != null)
            {
                await SendQuotaSummaryAsync(chatId, validation.QuotaStatus);
            }
            return;
        }

        var statusMsg = await _botClient.SendMessage(
            chatId,
            "⏳ <b>Videongiz qabul qilindi!</b>\nCloudflare R2 xotirasiga yuklanmoqda va AI subtitr tahliliga tayyorlanmoqda...",
            parseMode: ParseMode.Html);

        string tempVideoPath = Path.Combine(Path.GetTempPath(), $"upload_{Guid.NewGuid():N}.mp4");
        try
        {
            // 2. Download video file from Telegram (Bot API for <20MB, MTProto for large files up to 1GB)
            if (fileSize > 0 && fileSize < 19 * 1024 * 1024)
            {
                var tgFile = await _botClient.GetFile(fileId);
                await using var fs = new FileStream(tempVideoPath, FileMode.Create, FileAccess.Write);
                await _botClient.DownloadFile(tgFile.FilePath!, fs);
            }
            else
            {
                await _mtClient.LoginBotIfNeededAsync();
                await using var fs = new FileStream(tempVideoPath, FileMode.Create, FileAccess.Write, FileShare.None);
                await _mtClient.DownloadMessageMediaAsync(message.MessageId, fs);
            }

            // 3. Upload to Cloudflare R2
            string r2FileName = $"user_{user.Id}_{Guid.NewGuid():N}.mp4";
            string publicVideoUrl;
            await using (var readStream = File.OpenRead(tempVideoPath))
            {
                publicVideoUrl = await _storageService.UploadVideoAsync(r2FileName, readStream);
            }

            // 4. Create Public Media Entity owned by this User
            var media = new Media
            {
                Title = rawTitle.Length > 140 ? rawTitle[..140] : rawTitle,
                Description = message.Caption ?? $"{user.FullName} tomonidan yuklangan video.",
                SourceType = "Upload",
                CreatorUserId = user.Id,
                VideoUrl = publicVideoUrl,
                ThumbnailUrl = "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80",
                LanguageId = 2,
                Level = "B1",
                DurationSeconds = durationSec,
                DurationalMinutes = Math.Max(1, (int)Math.Round(durationSec / 60.0)),
                FileSizeBytes = fileSize,
                IsPublished = true,
                EmbeddingStatus = "Pending"
            };

            db.Medias.Add(media);
            await db.SaveChangesAsync();

            // 5. Try to extract audio and transcribe subtitles automatically
            bool hasSubs = false;
            try
            {
                var audioChunks = await _videoProcessor.ExtractAudioSegmentsAsync(tempVideoPath);
                if (audioChunks != null && audioChunks.Count > 0)
                {
                    var subs = await geminiAi.TranscribeAudioAsync(audioChunks, media.Id);
                    if (subs != null && subs.Count > 0)
                    {
                        db.Subtitles.AddRange(subs);
                        await db.SaveChangesAsync();
                        hasSubs = true;
                    }
                }
            }
            catch (Exception subEx)
            {
                Console.WriteLine($"[AutoTranscribe Warning]: {subEx.Message}");
            }

            // 6. Enqueue EmbeddingJob (1-2 min background queue)
            await popularityService.EnqueueMediaEmbeddingJobsAsync(media.Id, includeSubtitles: hasSubs);

            var baseUrl = GetFrontendBaseUrl();
            var mediaToken = !string.IsNullOrWhiteSpace(media.Token) ? media.Token : media.Id.ToString();
            var watchUrl = $"{baseUrl}/video/{mediaToken}";

            var kb = new InlineKeyboardMarkup(new[]
            {
                new[] { InlineKeyboardButton.WithWebApp("🎬 Videoni Ochish & Subtitr Tahlil Qilish", new WebAppInfo { Url = watchUrl }) },
                new[] { InlineKeyboardButton.WithUrl("🌐 Brauzerda Ochish", watchUrl) }
            });

            await _botClient.EditMessageText(
                chatId,
                statusMsg.MessageId,
                $"🎉 <b>Videongiz muvaffaqiyatli yuklandi!</b>\n\n" +
                $"🎬 <b>Nomi:</b> {System.Net.WebUtility.HtmlEncode(media.Title)}\n" +
                $"👤 <b>Muallif:</b> {System.Net.WebUtility.HtmlEncode(user.FullName)}\n" +
                $"📝 <b>Subtitrlar:</b> {(hasSubs ? "Avtomatik yaratildi ✅" : "Player ichida SRT yuklashingiz mumkin")}\n" +
                $"🔗 <b>Maxsus Tahlil URL:</b>\n<code>{watchUrl}</code>\n\n" +
                $"👇 <i>Ushbu link orqali videoni IFrame playerda ochib, subtitrlarini tahlil qilishingiz va do'stlaringizga ulashishingiz mumkin:</i>",
                parseMode: ParseMode.Html,
                replyMarkup: kb);
        }
        catch (Exception ex)
        {
            await _botClient.EditMessageText(
                chatId,
                statusMsg.MessageId,
                $"❌ Videoni yuklashda xatolik yuz berdi: {ex.Message}");
        }
        finally
        {
            try { if (File.Exists(tempVideoPath)) File.Delete(tempVideoPath); } catch { }
        }
    }

    private async Task HandleCallbackQueryAsync(CallbackQuery cb)
    {
        var data = cb.Data ?? "";
        var chatId = cb.Message?.Chat.Id ?? cb.From.Id;

        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var quotaService = scope.ServiceProvider.GetRequiredService<IUploadQuotaService>();

        if (data == "check_quota")
        {
            var user = await EnsureUserExistsAsync(db, cb.From, chatId);
            var quota = await quotaService.GetUserQuotaStatusAsync(user.Id);
            await _botClient.AnswerCallbackQuery(cb.Id);
            await SendQuotaSummaryAsync(chatId, quota);
            return;
        }

        if (data.StartsWith("dlurl_no_"))
        {
            var code = data.Replace("dlurl_no_", "");
            PendingUrlDownloads.TryRemove(code, out _);
            await _botClient.AnswerCallbackQuery(cb.Id, "Bekor qilindi");
            if (cb.Message != null)
            {
                await _botClient.EditMessageText(chatId, cb.Message.MessageId, "❌ Havolani yuklash bekor qilindi.");
            }
            return;
        }

        if (data.StartsWith("dlurl_yes_"))
        {
            var code = data.Replace("dlurl_yes_", "");
            if (!PendingUrlDownloads.TryRemove(code, out var info))
            {
                await _botClient.AnswerCallbackQuery(cb.Id, "Havola muddati o'tgan");
                return;
            }

            await _botClient.AnswerCallbackQuery(cb.Id, "Yuklanmoqda...");
            if (cb.Message != null)
            {
                await _botClient.EditMessageText(chatId, cb.Message.MessageId, "⏳ Fayl Cloudflare R2 ga yuklanmoqda...");
            }

            try
            {
                using var response = await SharedHttpClient.GetAsync(info.Url, HttpCompletionOption.ResponseHeadersRead);
                response.EnsureSuccessStatusCode();

                var contentType = response.Content.Headers.ContentType?.MediaType ?? "application/octet-stream";
                var ext = GuessExtension(info.Url, contentType);
                var fileName = $"{Guid.NewGuid():N}{ext}";

                await using var stream = await response.Content.ReadAsStreamAsync();
                var r2Url = contentType.StartsWith("image/")
                    ? await _storageService.UploadImageAsync(fileName, stream, contentType)
                    : await _storageService.UploadVideoAsync(fileName, stream);

                if (cb.Message != null)
                {
                    await _botClient.EditMessageText(
                        chatId,
                        cb.Message.MessageId,
                        $"✅ <b>Cloudflare R2 ga muvaffaqiyatli yuklandi!</b>\n\n🔗 <b>CDN Link:</b>\n<code>{r2Url}</code>",
                        parseMode: ParseMode.Html);
                }
            }
            catch (Exception ex)
            {
                if (cb.Message != null)
                {
                    await _botClient.EditMessageText(chatId, cb.Message.MessageId, $"❌ Yuklashda xatolik: {ex.Message}");
                }
            }
        }
    }

    private static async Task<Domain.Entities.User> EnsureUserExistsAsync(AppDbContext db, Telegram.Bot.Types.User? tgUser, long chatId)
    {
        var tgId = (tgUser?.Id ?? chatId).ToString();
        var user = await db.Users.FirstOrDefaultAsync(u => u.TelegramId == tgId);
        if (user == null)
        {
            user = new Domain.Entities.User
            {
                TelegramId = tgId,
                Username = tgUser?.Username,
                FullName = $"{tgUser?.FirstName} {tgUser?.LastName}".Trim(),
                NativeLanguageId = 1,
                Role = "User"
            };
            if (string.IsNullOrWhiteSpace(user.FullName))
                user.FullName = "Lanswitch User";

            db.Users.Add(user);
            await db.SaveChangesAsync();
        }
        return user;
    }

    public static string? ExtractYouTubeVideoId(string? input)
    {
        if (string.IsNullOrWhiteSpace(input)) return null;
        var match = Regex.Match(
            input,
            @"(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})",
            RegexOptions.IgnoreCase);
        return match.Success ? match.Groups[1].Value : null;
    }

    public static async Task<(string Title, string ChannelName, string ThumbnailUrl)> FetchYouTubeOEmbedAsync(string ytId)
    {
        string defaultThumb = $"https://img.youtube.com/vi/{ytId}/hqdefault.jpg";
        try
        {
            var oembedUrl = $"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={ytId}&format=json";
            var json = await SharedHttpClient.GetStringAsync(oembedUrl);
            using var doc = JsonDocument.Parse(json);
            var title = doc.RootElement.TryGetProperty("title", out var t) ? t.GetString() : null;
            var author = doc.RootElement.TryGetProperty("author_name", out var a) ? a.GetString() : null;
            var thumb = doc.RootElement.TryGetProperty("thumbnail_url", out var th) ? th.GetString() : null;

            return (
                !string.IsNullOrWhiteSpace(title) ? title! : $"YouTube Video ({ytId})",
                !string.IsNullOrWhiteSpace(author) ? author! : "YouTube",
                !string.IsNullOrWhiteSpace(thumb) ? thumb! : defaultThumb
            );
        }
        catch
        {
            return ($"YouTube Video ({ytId})", "YouTube", defaultThumb);
        }
    }

    private static string GuessExtension(string url, string contentType)
    {
        if (contentType.Contains("mp4") || url.EndsWith(".mp4", StringComparison.OrdinalIgnoreCase)) return ".mp4";
        if (contentType.Contains("webm")) return ".webm";
        if (contentType.Contains("jpeg") || contentType.Contains("jpg")) return ".jpg";
        if (contentType.Contains("png")) return ".png";
        if (contentType.Contains("mpeg") || contentType.Contains("mp3")) return ".mp3";
        return ".bin";
    }
}
