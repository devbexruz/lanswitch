using Lanswitch.Domain.Entities;
using Lanswitch.Domain.Interfaces;
using Microsoft.AspNetCore.Mvc;
using System.Threading.Tasks;
using System.Linq;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using Lanswitch.Infrastructure.Data;
using Lanswitch.Application.Interfaces;
using Lanswitch.Api.Attributes;

namespace Lanswitch.Api.Controllers;

[Route("api/[controller]")]
[ApiController]
public class SubtitleController : ControllerBase
{
    private readonly IGenericRepository<Subtitle> _subtitleRepository;
    private readonly AppDbContext _context;
    private readonly IGeminiAiService _geminiService;
    private readonly ISubtitleParserService _subtitleParser;

    public SubtitleController(
        IGenericRepository<Subtitle> subtitleRepository,
        AppDbContext context,
        IGeminiAiService geminiService,
        ISubtitleParserService subtitleParser)
    {
        _subtitleRepository = subtitleRepository;
        _context = context;
        _geminiService = geminiService;
        _subtitleParser = subtitleParser;
    }

    [HttpGet]
    public async Task<IActionResult> GetSubtitles([FromQuery] long? mediaId, [FromQuery] long? episodeId)
    {
        IQueryable<Subtitle> query = _context.Subtitles
            .Include(s => s.Gaps)
            .Include(s => s.SubtitleWords)
                .ThenInclude(sw => sw.Word)
                    .ThenInclude(w => w!.Translates);
        
        if (episodeId.HasValue)
        {
            query = query.Where(s => s.EpisodeId == episodeId.Value);
        }
        else if (mediaId.HasValue)
        {
            query = query.Where(s => s.MediaId == mediaId.Value && s.EpisodeId == null);
        }

        var result = await query.OrderBy(s => s.Index).ToListAsync();
        
        // Prepare projection to avoid circular references if any (handled by IgnoreCycles but let's be safe)
        var projectedResult = result.Select(s => new {
            s.Id,
            s.MediaId,
            s.EpisodeId,
            s.Index,
            s.StartTime,
            s.EndTime,
            s.Text,
            s.CreatedAt,
            Gaps = s.Gaps.Select(g => new {
                g.Id,
                g.Text,
                g.Index,
                g.AiAnalysis
            }),
            Words = s.SubtitleWords.Select(sw => new {
                sw.Word?.Id,
                sw.Word?.Text,
                sw.Word?.LanguageId,
                Translation = sw.Word?.Translates.FirstOrDefault()?.TranslateText
            })
        });

        return Ok(projectedResult);
    }

    [HttpPost("{id}/analyze")]
    public async Task<IActionResult> AnalyzeSubtitle(long id)
    {
        var subtitle = await _context.Subtitles
            .Include(s => s.Gaps)
            .Include(s => s.SubtitleWords).ThenInclude(sw => sw.Word).ThenInclude(w => w!.Translates)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (subtitle == null) return NotFound("Subtitle not found");

        // If already analyzed, just return it
        if (subtitle.Gaps.Any())
        {
            return Ok(new {
                subtitle.Id,
                subtitle.MediaId,
                subtitle.EpisodeId,
                subtitle.Index,
                subtitle.StartTime,
                subtitle.EndTime,
                subtitle.Text,
                subtitle.CreatedAt,
                Gaps = subtitle.Gaps.Select(g => new {
                    g.Id,
                    g.Text,
                    g.Index,
                    g.AiAnalysis
                }),
                Words = subtitle.SubtitleWords.Select(sw => new {
                    sw.Word?.Id,
                    sw.Word?.Text,
                    sw.Word?.LanguageId,
                    Translation = sw.Word?.Translates.FirstOrDefault()?.TranslateText
                })
            });
        }

        // Pass structured JSON array so Gemini knows the subtitle ID and sentence context
        var singleSubJson = System.Text.Json.JsonSerializer.Serialize(new[] {
            new { id = subtitle.Id, text = subtitle.Text }
        });

        // Determine target language from media or episode
        string langTitle = "Ingliz";
        if (subtitle.MediaId > 0)
        {
            var media = await _context.Medias.Include(m => m.Language).FirstOrDefaultAsync(m => m.Id == subtitle.MediaId);
            langTitle = media?.Language?.Title ?? "Ingliz";
        }
        else if (subtitle.EpisodeId.HasValue && subtitle.EpisodeId.Value > 0)
        {
            var ep = await _context.Episodes.Include(e => e.Media).ThenInclude(m => m!.Language).FirstOrDefaultAsync(e => e.Id == subtitle.EpisodeId.Value);
            langTitle = ep?.Media?.Language?.Title ?? "Ingliz";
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

        // Fetch again to get updated relationships
        var updatedSubtitle = await _context.Subtitles
            .Include(s => s.Gaps)
            .Include(s => s.SubtitleWords).ThenInclude(sw => sw!.Word).ThenInclude(w => w!.Translates)
            .FirstOrDefaultAsync(s => s.Id == id);

        var projectedResult = new {
            updatedSubtitle!.Id,
            updatedSubtitle.MediaId,
            updatedSubtitle.EpisodeId,
            updatedSubtitle.Index,
            updatedSubtitle.StartTime,
            updatedSubtitle.EndTime,
            updatedSubtitle.Text,
            updatedSubtitle.CreatedAt,
            Gaps = updatedSubtitle.Gaps.Select(g => new {
                g.Id,
                g.Text,
                g.Index,
                g.AiAnalysis
            }),
            Words = updatedSubtitle.SubtitleWords.Select(sw => new {
                sw.Word?.Id,
                sw.Word?.Text,
                sw.Word?.LanguageId,
                Translation = sw.Word?.Translates.FirstOrDefault()?.TranslateText
            })
        };

        return Ok(projectedResult);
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

    public record UploadSubtitleTextRequest(long? MediaId, long? EpisodeId, string Content, bool ReplaceExisting = true);

    [HttpPost("upload-text")]
    public async Task<IActionResult> UploadSubtitleText([FromBody] UploadSubtitleTextRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Content))
            return BadRequest("Subtitr matni bo'sh bo'lishi mumkin emas");

        var parsed = _subtitleParser.ParseSubtitles(request.Content, request.MediaId, request.EpisodeId);
        if (parsed.Count == 0)
            return BadRequest("Subtitrlar formatini aniqlab bo'lmadi (.srt yoki .vtt tekshiring)");

        if (request.ReplaceExisting)
        {
            var old = _context.Subtitles.Where(s => 
                (request.EpisodeId.HasValue && s.EpisodeId == request.EpisodeId.Value) ||
                (!request.EpisodeId.HasValue && request.MediaId.HasValue && s.MediaId == request.MediaId.Value && s.EpisodeId == null));
            _context.Subtitles.RemoveRange(old);
        }

        _context.Subtitles.AddRange(parsed);
        await _context.SaveChangesAsync();

        return Ok(new { count = parsed.Count, message = $"{parsed.Count} ta subtitr muvaffaqiyatli saqlandi!" });
    }

    [HttpPost("upload-file")]
    public async Task<IActionResult> UploadSubtitleFile([FromForm] Microsoft.AspNetCore.Http.IFormFile file, [FromForm] long? mediaId, [FromForm] long? episodeId, [FromForm] bool replaceExisting = true)
    {
        if (file == null || file.Length == 0)
            return BadRequest("Fayl tanlanmagan");

        using var reader = new System.IO.StreamReader(file.OpenReadStream());
        var content = await reader.ReadToEndAsync();

        var parsed = _subtitleParser.ParseSubtitles(content, mediaId, episodeId);
        if (parsed.Count == 0)
            return BadRequest("Subtitrlar formatini aniqlab bo'lmadi (.srt yoki .vtt tekshiring)");

        if (replaceExisting)
        {
            var old = _context.Subtitles.Where(s => 
                (episodeId.HasValue && s.EpisodeId == episodeId.Value) ||
                (!episodeId.HasValue && mediaId.HasValue && s.MediaId == mediaId.Value && s.EpisodeId == null));
            _context.Subtitles.RemoveRange(old);
        }

        _context.Subtitles.AddRange(parsed);
        await _context.SaveChangesAsync();

        return Ok(new { count = parsed.Count, message = $"{parsed.Count} ta subtitr muvaffaqiyatli yuklandi!" });
    }
}
