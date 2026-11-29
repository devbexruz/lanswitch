using System.Linq;
using System.Threading.Tasks;
using Lanswitch.Application.Interfaces;
using Lanswitch.Domain.Entities;
using Lanswitch.Domain.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Lanswitch.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class WordController : ControllerBase
{
    private readonly IGenericRepository<Word> _wordRepo;
    private readonly IGenericRepository<WordTranslate> _wordTranslateRepo;
    private readonly IGeminiAiService _geminiService;
    private readonly IPopularityScoringService _popularityService;

    public WordController(
        IGenericRepository<Word> wordRepo,
        IGenericRepository<WordTranslate> wordTranslateRepo,
        IGeminiAiService geminiService,
        IPopularityScoringService popularityService)
    {
        _wordRepo = wordRepo;
        _wordTranslateRepo = wordTranslateRepo;
        _geminiService = geminiService;
        _popularityService = popularityService;
    }

    [HttpGet("translate")]
    public async Task<IActionResult> TranslateWord(
        [FromQuery] string? text = null,
        [FromQuery] string? word = null,
        [FromQuery] long? languageId = null,
        [FromQuery] long? mediaId = null)
    {
        var rawText = !string.IsNullOrWhiteSpace(text) ? text : word;
        if (string.IsNullOrWhiteSpace(rawText)) return BadRequest(new { message = "So'z kiritilmagan" });

        if (mediaId.HasValue && mediaId.Value > 0)
        {
            await _popularityService.RecordWordLookupAsync(mediaId.Value);
        }

        var wordText = rawText.Trim().ToLower();
        bool isCyrillic = System.Text.RegularExpressions.Regex.IsMatch(wordText, @"\p{IsCyrillic}");
        long resolvedLanguageId = languageId ?? (isCyrillic ? 3 : 2);
        string sourceLang = resolvedLanguageId == 3 ? "ru" : "en";

        var allWords = await _wordRepo.GetAllAsync();
        var existingWord = allWords.FirstOrDefault(w => w.Text.ToLower() == wordText && (languageId == null || w.LanguageId == resolvedLanguageId));

        if (existingWord != null)
        {
            var allTranslates = await _wordTranslateRepo.GetAllAsync();
            var existingTranslate = allTranslates.FirstOrDefault(t => t.WordId == existingWord.Id && t.LanguageId == 1);
            if (existingTranslate != null)
            {
                return Ok(new { word = existingWord.Text, translation = existingTranslate.TranslateText });
            }
        }

        var aiTranslation = await _geminiService.TranslateWordAsync(wordText, sourceLang);

        long wordId;
        if (existingWord == null)
        {
            var newWord = new Word { Text = wordText, LanguageId = resolvedLanguageId };
            await _wordRepo.AddAsync(newWord);
            wordId = newWord.Id;
        }
        else
        {
            wordId = existingWord.Id;
        }

        var newTranslate = new WordTranslate { WordId = wordId, LanguageId = 1, TranslateText = aiTranslation };
        await _wordTranslateRepo.AddAsync(newTranslate);

        return Ok(new { word = wordText, translation = aiTranslation });
    }

    [HttpGet("translate-sentence")]
    public async Task<IActionResult> TranslateSentence(
        [FromQuery] string text,
        [FromQuery] string? sourceLang = "en",
        [FromQuery] long? mediaId = null)
    {
        if (string.IsNullOrWhiteSpace(text)) return BadRequest(new { message = "Matn kiritilmagan" });

        if (mediaId.HasValue && mediaId.Value > 0)
        {
            await _popularityService.RecordWordLookupAsync(mediaId.Value);
        }

        var translation = await _geminiService.TranslateWordAsync(text.Trim(), sourceLang ?? "en");
        return Ok(new { original = text, translation });
    }
}
