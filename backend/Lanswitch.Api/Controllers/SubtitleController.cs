using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Lanswitch.Api.Attributes;
using Lanswitch.Application.Interfaces;
using Lanswitch.Domain.Entities;
using Lanswitch.Domain.Interfaces;
using Lanswitch.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lanswitch.Api.Controllers;

[Route("api/[controller]")]
[ApiController]
public class SubtitleController : ControllerBase
{
    private readonly IGenericRepository<Subtitle> _subtitleRepository;
    private readonly AppDbContext _context;
    private readonly IGeminiAiService _geminiService;
    private readonly ISubtitleParserService _subtitleParser;
    private readonly IPopularityScoringService _popularityService;

    public SubtitleController(
        IGenericRepository<Subtitle> subtitleRepository,
        AppDbContext context,
        IGeminiAiService geminiService,
        ISubtitleParserService subtitleParser,
        IPopularityScoringService popularityService)
    {
        _subtitleRepository = subtitleRepository;
        _context = context;
        _geminiService = geminiService;
        _subtitleParser = subtitleParser;
        _popularityService = popularityService;
    }

    [HttpGet]
    public async Task<IActionResult> GetSubtitles([FromQuery] string? mediaId = null, [FromQuery] string? token = null)
    {
        var rawIdentifier = !string.IsNullOrWhiteSpace(token) ? token : mediaId;
        Media? targetMedia = null;
        long resolvedMediaId = 0;

        if (!string.IsNullOrWhiteSpace(rawIdentifier))
        {
            if (long.TryParse(rawIdentifier, out var numericId))
            {
                resolvedMediaId = numericId;
                targetMedia = await _context.Medias.FirstOrDefaultAsync(m => m.Id == numericId);
            }
            else
            {
                targetMedia = await _context.Medias.FirstOrDefaultAsync(m => m.Token == rawIdentifier);
                if (targetMedia != null) resolvedMediaId = targetMedia.Id;
            }
        }

        if (resolvedMediaId == 0 && targetMedia == null)
        {
            return Ok(Array.Empty<object>());
        }

        var result = await _context.Subtitles
            .AsNoTracking()
            .Include(s => s.Gaps)
            .Include(s => s.SubtitleWords)
                .ThenInclude(sw => sw.Word)
                    .ThenInclude(w => w!.Translates)
            .Where(s => s.MediaId == resolvedMediaId)
            .OrderBy(s => s.Index)
            .ToListAsync();

        // Auto-transcribe YouTube video with Gemini if subtitles are missing
        if (result.Count == 0 && targetMedia != null && !string.IsNullOrWhiteSpace(targetMedia.YouTubeVideoId))
        {
            try
            {
                var generated = await _geminiService.TranscribeYouTubeVideoAsync(targetMedia.YouTubeVideoId, targetMedia.Id);
                if (generated != null && generated.Count > 0)
                {
                    _context.Subtitles.AddRange(generated);
                    await _context.SaveChangesAsync();

                    result = await _context.Subtitles
                        .AsNoTracking()
                        .Include(s => s.Gaps)
                        .Include(s => s.SubtitleWords)
                            .ThenInclude(sw => sw.Word)
                                .ThenInclude(w => w!.Translates)
                        .Where(s => s.MediaId == resolvedMediaId)
                        .OrderBy(s => s.Index)
                        .ToListAsync();
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error during on-demand YouTube subtitle transcription: {ex.Message}");
            }
        }

        var projectedResult = result.Select(s => new
        {
            s.Id,
            s.MediaId,
            s.Index,
            s.StartTime,
            s.EndTime,
            s.Text,
            s.CreatedAt,
            Gaps = s.Gaps.Select(g => new
            {
                g.Id,
                g.Text,
                g.Index,
                g.AiAnalysis,
                g.AiGrammarContextIds
            }),
            Words = s.SubtitleWords.Select(sw => new
            {
                sw.Word?.Id,
                sw.Word?.Text,
                sw.Word?.LanguageId,
                Translation = sw.Word?.Translates.FirstOrDefault()?.TranslateText
            })
        });

        return Ok(projectedResult);
    }

    [HttpPost("transcribe-youtube/{id}")]
    public async Task<IActionResult> TranscribeYouTubeVideo(long id)
    {
        var media = await _context.Medias.FirstOrDefaultAsync(m => m.Id == id);
        if (media == null) return NotFound("Media not found");
        if (string.IsNullOrWhiteSpace(media.YouTubeVideoId)) return BadRequest("Media is not a YouTube video");

        var generated = await _geminiService.TranscribeYouTubeVideoAsync(media.YouTubeVideoId, media.Id);
        if (generated.Count == 0) return BadRequest("Could not transcribe video audio");

        // Remove old subtitles for this media if any
        var old = await _context.Subtitles.Where(s => s.MediaId == media.Id).ToListAsync();
        if (old.Count > 0) _context.Subtitles.RemoveRange(old);

        _context.Subtitles.AddRange(generated);
        await _context.SaveChangesAsync();

        return Ok(new { count = generated.Count, message = "YouTube subtitles transcribed successfully" });
    }


    [HttpPost("{id}/analyze")]
    public async Task<IActionResult> AnalyzeSubtitle(long id)
    {
        var subtitle = await _context.Subtitles
            .Include(s => s.Gaps)
            .Include(s => s.SubtitleWords).ThenInclude(sw => sw.Word).ThenInclude(w => w!.Translates)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (subtitle == null) return NotFound("Subtitle not found");

        await _popularityService.RecordWordLookupAsync(subtitle.MediaId);

        // If already analyzed in cache, return immediately
        if (subtitle.Gaps.Any())
        {
            return Ok(new
            {
                subtitle.Id,
                subtitle.MediaId,
                subtitle.Index,
                subtitle.StartTime,
                subtitle.EndTime,
                subtitle.Text,
                subtitle.CreatedAt,
                Gaps = subtitle.Gaps.Select(g => new
                {
                    g.Id,
                    g.Text,
                    g.Index,
                    g.AiAnalysis,
                    g.AiGrammarContextIds
                }),
                Words = subtitle.SubtitleWords.Select(sw => new
                {
                    sw.Word?.Id,
                    sw.Word?.Text,
                    sw.Word?.LanguageId,
                    Translation = sw.Word?.Translates.FirstOrDefault()?.TranslateText
                })
            });
        }

        var singleSubJson = System.Text.Json.JsonSerializer.Serialize(new[]
        {
            new { id = subtitle.Id, text = subtitle.Text }
        });

        string langTitle = "Ingliz";
        if (subtitle.MediaId > 0)
        {
            var media = await _context.Medias.Include(m => m.Language).FirstOrDefaultAsync(m => m.Id == subtitle.MediaId);
            langTitle = media?.Language?.Title ?? "Ingliz";
        }

        var analysis = await _geminiService.AnalyzeGrammarAsync(singleSubJson, langTitle);

        if (analysis != null && analysis.Any())
        {
            int sentenceIndex = 0;
            foreach (var sentence in analysis)
            {
                var sentenceText = !string.IsNullOrWhiteSpace(sentence.SentenceText)
                    ? sentence.SentenceText
                    : subtitle.Text;

                var gap = new Gap
                {
                    SubtitleId = subtitle.Id,
                    Text = sentenceText,
                    AiAnalysis = sentence.AiAnalysis ?? "Ushbu ibora grammatikasi tahlili tayyorlandi.",
                    Index = sentenceIndex++,
                    AiGrammarContextIds = sentence.GrammarContextIds ?? new List<long>()
                };

                _context.Gaps.Add(gap);
            }

            await _context.SaveChangesAsync();
        }

        var updatedSubtitle = await _context.Subtitles
            .Include(s => s.Gaps)
            .Include(s => s.SubtitleWords).ThenInclude(sw => sw!.Word).ThenInclude(w => w!.Translates)
            .FirstOrDefaultAsync(s => s.Id == id);

        return Ok(new
        {
            updatedSubtitle!.Id,
            updatedSubtitle.MediaId,
            updatedSubtitle.Index,
            updatedSubtitle.StartTime,
            updatedSubtitle.EndTime,
            updatedSubtitle.Text,
            updatedSubtitle.CreatedAt,
            Gaps = updatedSubtitle.Gaps.Select(g => new
            {
                g.Id,
                g.Text,
                g.Index,
                g.AiAnalysis,
                g.AiGrammarContextIds
            }),
            Words = updatedSubtitle.SubtitleWords.Select(sw => new
            {
                sw.Word?.Id,
                sw.Word?.Text,
                sw.Word?.LanguageId,
                Translation = sw.Word?.Translates.FirstOrDefault()?.TranslateText
            })
        });
    }

    [HttpPost]
    [ApiKey]
    public async Task<IActionResult> AddSubtitle([FromBody] Subtitle subtitle)
    {
        if (subtitle == null) return BadRequest("Subtitle cannot be null");

        await _subtitleRepository.AddAsync(subtitle);
        return Ok(subtitle);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteSubtitle(long id)
    {
        var subtitle = await _subtitleRepository.GetByIdAsync(id);
        if (subtitle == null) return NotFound("Subtitle not found");

        _subtitleRepository.Remove(subtitle);
        return Ok("Subtitle deleted successfully");
    }

    public record UploadSubtitleTextRequest(long? MediaId, string Content, bool ReplaceExisting = true);

    [HttpPost("upload-text")]
    public async Task<IActionResult> UploadSubtitleText([FromBody] UploadSubtitleTextRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Content))
            return BadRequest("Subtitr matni bo'sh bo'lishi mumkin emas");

        var parsed = _subtitleParser.ParseSubtitles(request.Content, request.MediaId);
        if (parsed.Count == 0)
            return BadRequest("Subtitrlar formatini aniqlab bo'lmadi (.srt yoki .vtt tekshiring)");

        if (request.ReplaceExisting && request.MediaId.HasValue)
        {
            var old = _context.Subtitles.Where(s => s.MediaId == request.MediaId.Value);
            _context.Subtitles.RemoveRange(old);
        }

        _context.Subtitles.AddRange(parsed);
        await _context.SaveChangesAsync();

        if (request.MediaId.HasValue && request.MediaId.Value > 0)
        {
            await _popularityService.EnqueueMediaEmbeddingJobsAsync(request.MediaId.Value, includeSubtitles: true);
        }

        return Ok(new { count = parsed.Count, message = $"{parsed.Count} ta subtitr muvaffaqiyatli saqlandi va vektor navbatiga qo'shildi!" });
    }

    [HttpPost("upload-file")]
    public async Task<IActionResult> UploadSubtitleFile(
        [FromForm] Microsoft.AspNetCore.Http.IFormFile file,
        [FromForm] long? mediaId,
        [FromForm] bool replaceExisting = true)
    {
        if (file == null || file.Length == 0)
            return BadRequest("Fayl tanlanmagan");

        using var reader = new System.IO.StreamReader(file.OpenReadStream());
        var content = await reader.ReadToEndAsync();

        var parsed = _subtitleParser.ParseSubtitles(content, mediaId);
        if (parsed.Count == 0)
            return BadRequest("Subtitrlar formatini aniqlab bo'lmadi (.srt yoki .vtt tekshiring)");

        if (replaceExisting && mediaId.HasValue)
        {
            var old = _context.Subtitles.Where(s => s.MediaId == mediaId.Value);
            _context.Subtitles.RemoveRange(old);
        }

        _context.Subtitles.AddRange(parsed);
        await _context.SaveChangesAsync();

        if (mediaId.HasValue && mediaId.Value > 0)
        {
            await _popularityService.EnqueueMediaEmbeddingJobsAsync(mediaId.Value, includeSubtitles: true);
        }

        return Ok(new { count = parsed.Count, message = $"{parsed.Count} ta subtitr muvaffaqiyatli yuklandi va vektor navbatiga qo'shildi!" });
    }
}
