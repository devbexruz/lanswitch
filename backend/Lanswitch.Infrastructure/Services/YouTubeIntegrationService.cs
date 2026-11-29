using System;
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
using Microsoft.Extensions.Logging;

namespace Lanswitch.Infrastructure.Services;

public class YouTubeIntegrationService : IYouTubeIntegrationService
{
    private readonly AppDbContext _db;
    private readonly ICloudStorageService _cloudStorage;
    private readonly IPopularityScoringService _popularityService;
    private readonly ILogger<YouTubeIntegrationService> _logger;

    private static readonly HttpClient _httpClient = new(new HttpClientHandler
    {
        AutomaticDecompression = System.Net.DecompressionMethods.GZip | System.Net.DecompressionMethods.Deflate
    })
    {
        Timeout = TimeSpan.FromSeconds(15)
    };

    static YouTubeIntegrationService()
    {
        _httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36");
        _httpClient.DefaultRequestHeaders.AcceptLanguage.ParseAdd("en-US,en;q=0.9");
        _httpClient.DefaultRequestHeaders.Add("Cookie", "SOCS=CAESEwgDEgk2OTg5MjY5MjEaAmVuIAEaBgiA_LyaBg; CONSENT=YES+cb.20210720-07-p0.en+FX+410");
    }

    public YouTubeIntegrationService(
        AppDbContext db,
        ICloudStorageService cloudStorage,
        IPopularityScoringService popularityService,
        ILogger<YouTubeIntegrationService> logger)
    {
        _db = db;
        _cloudStorage = cloudStorage;
        _popularityService = popularityService;
        _logger = logger;
    }

    public string? ExtractVideoId(string? input)
    {
        if (string.IsNullOrWhiteSpace(input)) return null;
        input = input.Trim();
        if (Regex.IsMatch(input, @"^[a-zA-Z0-9_-]{11}$")) return input;

        var match = Regex.Match(
            input,
            @"(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})",
            RegexOptions.IgnoreCase);
        return match.Success ? match.Groups[1].Value : null;
    }

    public async Task<YouTubeVideoDetails> FetchVideoDetailsAsync(string ytId)
    {
        var details = new YouTubeVideoDetails
        {
            VideoId = ytId,
            Title = $"YouTube Video ({ytId})",
            ChannelName = "YouTube",
            OriginalThumbnailUrl = $"https://i.ytimg.com/vi/{ytId}/hqdefault.jpg"
        };

        try
        {
            var watchUrl = $"https://www.youtube.com/watch?v={ytId}";
            var html = await _httpClient.GetStringAsync(watchUrl);

            // 1. Parse ytInitialPlayerResponse JSON
            var playerMatch = Regex.Match(html, @"ytInitialPlayerResponse\s*=\s*({.+?});(?:\s*var\s|\s*<\/script>)", RegexOptions.Singleline);
            if (!playerMatch.Success)
            {
                playerMatch = Regex.Match(html, @"ytInitialPlayerResponse\s*=\s*({.+?});", RegexOptions.Singleline);
            }

            if (playerMatch.Success)
            {
                try
                {
                    using var doc = JsonDocument.Parse(playerMatch.Groups[1].Value);
                    if (doc.RootElement.TryGetProperty("videoDetails", out var vd))
                    {
                        if (vd.TryGetProperty("title", out var t) && !string.IsNullOrWhiteSpace(t.GetString()))
                            details.Title = t.GetString()!.Trim();

                        if (vd.TryGetProperty("author", out var a) && !string.IsNullOrWhiteSpace(a.GetString()))
                            details.ChannelName = a.GetString()!.Trim();

                        if (vd.TryGetProperty("lengthSeconds", out var len) && int.TryParse(len.GetString(), out var sec))
                            details.DurationSeconds = sec;

                        if (vd.TryGetProperty("shortDescription", out var desc) && !string.IsNullOrWhiteSpace(desc.GetString()))
                            details.Description = desc.GetString()!.Trim();

                        if (vd.TryGetProperty("keywords", out var kw) && kw.ValueKind == JsonValueKind.Array)
                        {
                            foreach (var elem in kw.EnumerateArray())
                            {
                                var k = elem.GetString();
                                if (!string.IsNullOrWhiteSpace(k)) details.Keywords.Add(k.Trim());
                            }
                        }
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to parse ytInitialPlayerResponse for {YtId}", ytId);
                }
            }

            // 2. Fallbacks if description or title are still empty
            if (string.IsNullOrWhiteSpace(details.Description))
            {
                var descMeta = Regex.Match(html, @"<meta\s+name=[""']description[""']\s+content=[""']([^""']+)[""']", RegexOptions.IgnoreCase);
                if (descMeta.Success) details.Description = System.Net.WebUtility.HtmlDecode(descMeta.Groups[1].Value);
            }

            if (details.Keywords.Count == 0)
            {
                var kwMeta = Regex.Match(html, @"<meta\s+name=[""']keywords[""']\s+content=[""']([^""']+)[""']", RegexOptions.IgnoreCase);
                if (kwMeta.Success)
                {
                    var raw = System.Net.WebUtility.HtmlDecode(kwMeta.Groups[1].Value);
                    foreach (var part in raw.Split(',', StringSplitOptions.RemoveEmptyEntries))
                    {
                        var trimmed = part.Trim();
                        if (!string.IsNullOrWhiteSpace(trimmed) && !details.Keywords.Contains(trimmed, StringComparer.OrdinalIgnoreCase))
                        {
                            details.Keywords.Add(trimmed);
                        }
                    }
                }
            }

            // 3. Extract hashtags from description
            if (!string.IsNullOrWhiteSpace(details.Description))
            {
                var hashMatches = Regex.Matches(details.Description, @"#([a-zA-Z0-9_\u0400-\u04FF]+)");
                foreach (Match hm in hashMatches)
                {
                    var tag = hm.Groups[1].Value.Trim();
                    if (!string.IsNullOrWhiteSpace(tag))
                    {
                        if (!details.Hashtags.Contains(tag, StringComparer.OrdinalIgnoreCase))
                            details.Hashtags.Add(tag);
                        if (!details.Keywords.Contains(tag, StringComparer.OrdinalIgnoreCase))
                            details.Keywords.Add(tag);
                    }
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Error fetching YouTube watch page for {YtId}. Using oEmbed fallback.", ytId);
        }

        // 3.5. Ensure official title and channel name from oEmbed if watch page had generic fallback
        if (details.Title.StartsWith("YouTube Video (") || details.ChannelName == "YouTube")
        {
            try
            {
                var oembedUrl = $"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={ytId}&format=json";
                var json = await _httpClient.GetStringAsync(oembedUrl);
                using var doc = JsonDocument.Parse(json);
                if (doc.RootElement.TryGetProperty("title", out var t) && !string.IsNullOrWhiteSpace(t.GetString()))
                    details.Title = t.GetString()!.Trim();
                if (doc.RootElement.TryGetProperty("author_name", out var a) && !string.IsNullOrWhiteSpace(a.GetString()))
                    details.ChannelName = a.GetString()!.Trim();
            }
            catch {}
        }

        // 3.6. Fetch full structured description from Innertube Next
        if (string.IsNullOrWhiteSpace(details.Description) || details.Description.StartsWith("Enjoy the videos"))
        {
            await FetchFromInnertubeNextAsync(ytId, details);
        }

        // 3.7. Fetch exact duration from YouTube search
        if (details.DurationSeconds == 0)
        {
            await FetchDurationFromSearchAsync(ytId, details);
        }

        // 3.8. Ensure all hashtags from description are indexed
        if (!string.IsNullOrWhiteSpace(details.Description))
        {
            var hashMatches = Regex.Matches(details.Description, @"#([a-zA-Z0-9_\u0400-\u04FF]+)");
            foreach (Match hm in hashMatches)
            {
                var tag = hm.Groups[1].Value.Trim();
                if (!string.IsNullOrWhiteSpace(tag))
                {
                    if (!details.Hashtags.Contains(tag, StringComparer.OrdinalIgnoreCase))
                        details.Hashtags.Add(tag);
                    if (!details.Keywords.Contains(tag, StringComparer.OrdinalIgnoreCase))
                        details.Keywords.Add(tag);
                }
            }
        }

        // 4. Download and upload thumbnail to Cloudflare R2
        try
        {
            details.R2ThumbnailUrl = await DownloadAndUploadThumbnailToR2Async(ytId, details.OriginalThumbnailUrl);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Could not upload thumbnail to R2 for {YtId}. Falling back to default URL.", ytId);
            details.R2ThumbnailUrl = details.OriginalThumbnailUrl;
        }

        return details;
    }

    public async Task<string> DownloadAndUploadThumbnailToR2Async(string ytId, string? fallbackUrl = null)
    {
        string[] candidateUrls = new[]
        {
            $"https://i.ytimg.com/vi/{ytId}/maxresdefault.jpg",
            $"https://i.ytimg.com/vi/{ytId}/hqdefault.jpg",
            fallbackUrl ?? ""
        };

        foreach (var url in candidateUrls)
        {
            if (string.IsNullOrWhiteSpace(url)) continue;
            try
            {
                var response = await _httpClient.GetAsync(url);
                if (response.IsSuccessStatusCode)
                {
                    var bytes = await response.Content.ReadAsByteArrayAsync();
                    if (bytes.Length > 1024) // Ensure it's not a 1x1 blank image
                    {
                        using var ms = new MemoryStream(bytes);
                        var fileName = $"yt_{ytId}_{Guid.NewGuid():N}.jpg";
                        var r2Url = await _cloudStorage.UploadImageAsync(fileName, ms, "image/jpeg");
                        if (!string.IsNullOrWhiteSpace(r2Url))
                        {
                            return r2Url;
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed downloading candidate thumbnail {Url} for {YtId}", url, ytId);
            }
        }

        return fallbackUrl ?? $"https://i.ytimg.com/vi/{ytId}/hqdefault.jpg";
    }

    public async Task<List<YouTubeSearchResultItem>> SearchYouTubeAsync(string query, int limit = 25)
    {
        var items = new List<YouTubeSearchResultItem>();
        if (string.IsNullOrWhiteSpace(query)) return items;

        try
        {
            var searchUrl = $"https://www.youtube.com/results?search_query={Uri.EscapeDataString(query.Trim())}";
            var html = await _httpClient.GetStringAsync(searchUrl);

            var dataMatch = Regex.Match(html, @"ytInitialData\s*=\s*({.+?});(?:\s*var\s|\s*<\/script>)", RegexOptions.Singleline);
            if (!dataMatch.Success)
            {
                dataMatch = Regex.Match(html, @"ytInitialData\s*=\s*({.+?});", RegexOptions.Singleline);
            }

            if (dataMatch.Success)
            {
                using var doc = JsonDocument.Parse(dataMatch.Groups[1].Value);
                if (doc.RootElement.TryGetProperty("contents", out var contents) &&
                    contents.TryGetProperty("twoColumnSearchResultsRenderer", out var twoCol) &&
                    twoCol.TryGetProperty("primaryContents", out var primary) &&
                    primary.TryGetProperty("sectionListRenderer", out var secList) &&
                    secList.TryGetProperty("contents", out var sections))
                {
                    foreach (var section in sections.EnumerateArray())
                    {
                        if (section.TryGetProperty("itemSectionRenderer", out var itemSec) &&
                            itemSec.TryGetProperty("contents", out var entries))
                        {
                            foreach (var entry in entries.EnumerateArray())
                            {
                                if (entry.TryGetProperty("videoRenderer", out var vr))
                                {
                                    var vid = vr.TryGetProperty("videoId", out var vIdProp) ? vIdProp.GetString() : null;
                                    if (string.IsNullOrWhiteSpace(vid)) continue;

                                    string title = "";
                                    if (vr.TryGetProperty("title", out var titleProp) &&
                                        titleProp.TryGetProperty("runs", out var titleRuns) &&
                                        titleRuns.GetArrayLength() > 0)
                                    {
                                        title = titleRuns[0].TryGetProperty("text", out var tText) ? tText.GetString() ?? "" : "";
                                    }

                                    string channel = "YouTube";
                                    if (vr.TryGetProperty("ownerText", out var ownerProp) &&
                                        ownerProp.TryGetProperty("runs", out var ownerRuns) &&
                                        ownerRuns.GetArrayLength() > 0)
                                    {
                                        channel = ownerRuns[0].TryGetProperty("text", out var oText) ? oText.GetString() ?? "" : "";
                                    }

                                    string? durationFormatted = null;
                                    if (vr.TryGetProperty("lengthText", out var lenProp) &&
                                        lenProp.TryGetProperty("simpleText", out var lenSimple))
                                    {
                                        durationFormatted = lenSimple.GetString();
                                    }

                                    string? viewsText = null;
                                    if (vr.TryGetProperty("viewCountText", out var vcProp) &&
                                        vcProp.TryGetProperty("simpleText", out var vcSimple))
                                    {
                                        viewsText = vcSimple.GetString();
                                    }

                                    string thumb = $"https://i.ytimg.com/vi/{vid}/hqdefault.jpg";
                                    if (vr.TryGetProperty("thumbnail", out var thProp) &&
                                        thProp.TryGetProperty("thumbnails", out var thArr) &&
                                        thArr.GetArrayLength() > 0)
                                    {
                                        var lastThumb = thArr[thArr.GetArrayLength() - 1];
                                        if (lastThumb.TryGetProperty("url", out var u))
                                            thumb = u.GetString() ?? thumb;
                                    }

                                    items.Add(new YouTubeSearchResultItem
                                    {
                                        Id = vid,
                                        Title = !string.IsNullOrWhiteSpace(title) ? title : $"YouTube Video ({vid})",
                                        Channel = channel,
                                        DurationFormatted = durationFormatted,
                                        DurationSeconds = ParseDurationSeconds(durationFormatted),
                                        ViewsText = viewsText,
                                        ThumbnailUrl = thumb
                                    });

                                    if (items.Count >= limit) break;
                                }
                            }
                        }
                        if (items.Count >= limit) break;
                    }
                }
            }

            // Link existing Medias from database
            if (items.Count > 0)
            {
                var candidateIds = items.Select(i => i.Id).ToList();
                var existingMedias = await _db.Medias
                    .AsNoTracking()
                    .Where(m => m.YouTubeVideoId != null && candidateIds.Contains(m.YouTubeVideoId))
                    .Select(m => new { m.Id, m.YouTubeVideoId, m.Token, m.ThumbnailUrl })
                    .ToListAsync();

                var map = existingMedias.ToDictionary(m => m.YouTubeVideoId!, StringComparer.OrdinalIgnoreCase);
                foreach (var item in items)
                {
                    if (map.TryGetValue(item.Id, out var existing))
                    {
                        item.ExistingToken = existing.Token;
                        item.ExistingMediaId = existing.Id;
                        if (!string.IsNullOrWhiteSpace(existing.ThumbnailUrl) && existing.ThumbnailUrl.Contains("r2.dev"))
                        {
                            item.ThumbnailUrl = existing.ThumbnailUrl;
                        }
                    }
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to search YouTube for query: {Query}", query);
        }

        return items;
    }

    public async Task<Media> GetOrCreateMediaFromYouTubeAsync(string ytId, string? customTitle = null, long? playlistId = null)
    {
        var existing = await _db.Medias
            .Include(m => m.Categories)
            .Include(m => m.MediaTags)
            .FirstOrDefaultAsync(m => m.YouTubeVideoId == ytId);

        if (existing != null)
        {
            // If existing doesn't have R2 thumbnail yet, upgrade it in background
            if (string.IsNullOrWhiteSpace(existing.ThumbnailUrl) || existing.ThumbnailUrl.Contains("ytimg.com"))
            {
                try
                {
                    var r2Thumb = await DownloadAndUploadThumbnailToR2Async(ytId, existing.ThumbnailUrl);
                    if (!string.IsNullOrWhiteSpace(r2Thumb) && r2Thumb.Contains("r2.dev"))
                    {
                        existing.ThumbnailUrl = r2Thumb;
                        await _db.SaveChangesAsync();
                    }
                }
                catch {}
            }

            // Enrich existing media if title/description was generic or duration was 0
            if (existing.Title.StartsWith("YouTube Video (") ||
                string.IsNullOrWhiteSpace(existing.Description) ||
                existing.Description.StartsWith("Enjoy the videos") ||
                existing.DurationSeconds == 0)
            {
                try
                {
                    var refreshed = await FetchVideoDetailsAsync(ytId);
                    if (!refreshed.Title.StartsWith("YouTube Video ("))
                    {
                        existing.Title = refreshed.Title;
                    }
                    if (!string.IsNullOrWhiteSpace(refreshed.Description) && !refreshed.Description.StartsWith("Enjoy the videos"))
                    {
                        existing.Description = refreshed.Description;
                    }
                    if (refreshed.DurationSeconds > 0)
                    {
                        existing.DurationSeconds = refreshed.DurationSeconds;
                        existing.DurationalMinutes = (int)Math.Max(1, Math.Round(refreshed.DurationSeconds / 60.0));
                    }
                    if ((existing.YouTubeChannelName == "YouTube" || string.IsNullOrWhiteSpace(existing.YouTubeChannelName)) && refreshed.ChannelName != "YouTube")
                    {
                        existing.YouTubeChannelName = refreshed.ChannelName;
                    }
                    await _db.SaveChangesAsync();

                    var refreshedTags = refreshed.Keywords.Concat(refreshed.Hashtags)
                        .Select(t => t.Trim().TrimStart('#'))
                        .Where(t => t.Length >= 2 && t.Length <= 50)
                        .Distinct(StringComparer.OrdinalIgnoreCase)
                        .Take(15).ToList();
                    if (refreshedTags.Count > 0 && (existing.MediaTags == null || existing.MediaTags.Count == 0))
                    {
                        await _popularityService.AttachTagsToMediaAsync(existing.Id, refreshedTags, existing.LanguageId, false);
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Could not enrich existing media {MediaId} for {YtId}", existing.Id, ytId);
                }
            }

            // If playlist is provided, link it if not already in playlist
            if (playlistId.HasValue && playlistId.Value > 0)
            {
                var inPlaylist = await _db.PlaylistItems.AnyAsync(pi => pi.PlaylistId == playlistId.Value && pi.MediaId == existing.Id);
                if (!inPlaylist)
                {
                    var maxOrder = await _db.PlaylistItems.Where(pi => pi.PlaylistId == playlistId.Value).Select(pi => (int?)pi.OrderIndex).MaxAsync() ?? 0;
                    _db.PlaylistItems.Add(new PlaylistItem
                    {
                        PlaylistId = playlistId.Value,
                        MediaId = existing.Id,
                        OrderIndex = maxOrder + 1,
                        CustomTitle = customTitle
                    });
                    await _db.SaveChangesAsync();
                }
            }

            return existing;
        }

        // 1. Fetch full details from YouTube (Title, Channel, Duration, Description, Keywords, Hashtags)
        var details = await FetchVideoDetailsAsync(ytId);

        // 2. Resolve final thumbnail (from R2 or original)
        var thumb = !string.IsNullOrWhiteSpace(details.R2ThumbnailUrl) ? details.R2ThumbnailUrl : details.OriginalThumbnailUrl;

        var defaultCategory = await _db.Categories.FirstOrDefaultAsync();

        var media = new Media
        {
            Title = !string.IsNullOrWhiteSpace(customTitle) ? customTitle.Trim() : details.Title,
            Description = details.Description,
            SourceType = "YouTube",
            CreatorUserId = null, // Rule: YouTube links never belong to any user profile!
            YouTubeVideoId = ytId,
            YouTubeChannelName = details.ChannelName,
            VideoUrl = $"https://www.youtube.com/watch?v={ytId}",
            ThumbnailUrl = thumb,
            DurationSeconds = details.DurationSeconds,
            DurationalMinutes = details.DurationSeconds > 0 ? (int)Math.Max(1, Math.Round(details.DurationSeconds / 60.0)) : 1,
            LanguageId = 2, // English
            Level = "B1",
            IsFilm = false,
            IsPublished = true,
            EmbeddingStatus = "Pending"
        };

        if (defaultCategory != null)
        {
            media.Categories.Add(defaultCategory);
        }

        _db.Medias.Add(media);
        await _db.SaveChangesAsync();

        // 3. Link to playlist if specified
        if (playlistId.HasValue && playlistId.Value > 0)
        {
            var maxOrder = await _db.PlaylistItems.Where(pi => pi.PlaylistId == playlistId.Value).Select(pi => (int?)pi.OrderIndex).MaxAsync() ?? 0;
            _db.PlaylistItems.Add(new PlaylistItem
            {
                PlaylistId = playlistId.Value,
                MediaId = media.Id,
                OrderIndex = maxOrder + 1,
                CustomTitle = customTitle
            });
            await _db.SaveChangesAsync();
        }

        // 4. Attach all extracted tags (Keywords + Hashtags)
        var allTags = new List<string>();
        allTags.AddRange(details.Keywords);
        allTags.AddRange(details.Hashtags);
        var distinctTags = allTags
            .Select(t => t.Trim().TrimStart('#'))
            .Where(t => t.Length >= 2 && t.Length <= 50)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(15)
            .ToList();

        if (distinctTags.Count > 0)
        {
            await _popularityService.AttachTagsToMediaAsync(media.Id, distinctTags, media.LanguageId, isAiGenerated: false);
        }

        // 5. Enqueue background vector embedding job
        await _popularityService.EnqueueMediaEmbeddingJobsAsync(media.Id, includeSubtitles: false);

        return media;
    }

    private async Task FetchFromInnertubeNextAsync(string ytId, YouTubeVideoDetails details)
    {
        try
        {
            var reqObj = new
            {
                videoId = ytId,
                context = new
                {
                    client = new
                    {
                        clientName = "WEB",
                        clientVersion = "2.20240306.01.00",
                        hl = "en"
                    }
                }
            };
            var content = new StringContent(JsonSerializer.Serialize(reqObj), System.Text.Encoding.UTF8, "application/json");
            var res = await _httpClient.PostAsync("https://www.youtube.com/youtubei/v1/next", content);
            if (res.IsSuccessStatusCode)
            {
                var jsonStr = await res.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(jsonStr);

                if (doc.RootElement.TryGetProperty("engagementPanels", out var panels) && panels.ValueKind == JsonValueKind.Array)
                {
                    foreach (var panel in panels.EnumerateArray())
                    {
                        if (panel.TryGetProperty("engagementPanelSectionListRenderer", out var secList) &&
                            secList.TryGetProperty("panelIdentifier", out var pId) &&
                            pId.GetString() == "engagement-panel-structured-description")
                        {
                            if (secList.TryGetProperty("content", out var cObj) &&
                                cObj.TryGetProperty("structuredDescriptionContentRenderer", out var structDesc) &&
                                structDesc.TryGetProperty("items", out var items) &&
                                items.ValueKind == JsonValueKind.Array)
                            {
                                foreach (var item in items.EnumerateArray())
                                {
                                    if (item.TryGetProperty("expandableVideoDescriptionBodyRenderer", out var body))
                                    {
                                        if (body.TryGetProperty("attributedDescriptionBodyText", out var attr) &&
                                            attr.TryGetProperty("content", out var cVal) &&
                                            !string.IsNullOrWhiteSpace(cVal.GetString()))
                                        {
                                            details.Description = cVal.GetString()!.Trim();
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed fetching description via Innertube next for {YtId}", ytId);
        }
    }

    private async Task FetchDurationFromSearchAsync(string ytId, YouTubeVideoDetails details)
    {
        try
        {
            var searchItems = await SearchYouTubeAsync(ytId, 5);
            var match = searchItems.FirstOrDefault(i => string.Equals(i.Id, ytId, StringComparison.OrdinalIgnoreCase));
            if (match != null)
            {
                if (match.DurationSeconds > 0)
                {
                    details.DurationSeconds = match.DurationSeconds;
                }
                if (details.Title.StartsWith("YouTube Video (") && !string.IsNullOrWhiteSpace(match.Title))
                {
                    details.Title = match.Title;
                }
                if (details.ChannelName == "YouTube" && !string.IsNullOrWhiteSpace(match.Channel))
                {
                    details.ChannelName = match.Channel;
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed fetching duration from search for {YtId}", ytId);
        }
    }

    private static int ParseDurationSeconds(string? durationText)
    {
        if (string.IsNullOrWhiteSpace(durationText)) return 0;
        var parts = durationText.Split(':');
        if (parts.Length == 2 && int.TryParse(parts[0], out var m) && int.TryParse(parts[1], out var s))
        {
            return (m * 60) + s;
        }
        if (parts.Length == 3 && int.TryParse(parts[0], out var h) && int.TryParse(parts[1], out var min) && int.TryParse(parts[2], out var sec))
        {
            return (h * 3600) + (min * 60) + sec;
        }
        return 0;
    }
}
