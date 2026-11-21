using System.Threading.Tasks;
using Lanswitch.Application.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Lanswitch.Api.Controllers;

[ApiController]
[Route("api/v1/vocabulary")]
public class VocabularyController : ControllerBase
{
    private readonly IVocabularyService _vocabularyService;

    public VocabularyController(IVocabularyService vocabularyService)
    {
        _vocabularyService = vocabularyService;
    }

    /// <summary>
    /// Barcha darslik kitoblar ro'yxati (masalan, Destination B1, 4000 Essential English Words)
    /// </summary>
    [HttpGet("books")]
    public async Task<IActionResult> GetBooks()
    {
        var books = await _vocabularyService.GetBooksAsync();
        return Ok(books);
    }

    /// <summary>
    /// Kitobning qismlari (Parts)
    /// </summary>
    [HttpGet("books/{bookId}/parts")]
    public async Task<IActionResult> GetBookParts(long bookId)
    {
        var parts = await _vocabularyService.GetBookPartsAsync(bookId);
        return Ok(parts);
    }

    /// <summary>
    /// Qism ichidagi Unitlar
    /// </summary>
    [HttpGet("parts/{partId}/units")]
    public async Task<IActionResult> GetBookUnits(long partId)
    {
        var units = await _vocabularyService.GetBookUnitsAsync(partId);
        return Ok(units);
    }

    /// <summary>
    /// Unit ichidagi so'zlar ro'yxati (Flashcardlar uchun)
    /// </summary>
    [HttpGet("units/{unitId}/words")]
    public async Task<IActionResult> GetUnitWords(long unitId)
    {
        var words = await _vocabularyService.GetUnitWordsAsync(unitId);
        return Ok(words);
    }

    /// <summary>
    /// Unit bo'yicha 4-variantli random test generatsiyasi (EN <-> UZ)
    /// </summary>
    [HttpGet("units/{unitId}/quiz")]
    public async Task<IActionResult> GenerateQuiz(long unitId, [FromQuery] int count = 20)
    {
        var quiz = await _vocabularyService.GenerateUnitQuizAsync(unitId, count);
        return Ok(quiz);
    }

    private long GetUserId()
    {
        var claim = User.Claims.FirstOrDefault(c => c.Type == System.Security.Claims.ClaimTypes.NameIdentifier || c.Type == "sub");
        if (claim != null && long.TryParse(claim.Value, out long id))
            return id;
        return 0;
    }

    /// <summary>
    /// O'qituvchi yaratgan maxsus lug'atlar to'plami ro'yxati (o'qituvchi yoki guruh/talaba bo'yicha)
    /// </summary>
    [HttpGet("custom-collections")]
    public async Task<IActionResult> GetCustomCollections([FromQuery] long? teacherId = null, [FromQuery] long? groupId = null, [FromQuery] long? studentId = null)
    {
        var tId = teacherId ?? (groupId == null && studentId == null ? GetUserId() : (long?)null);
        var collections = await _vocabularyService.GetCustomCollectionsAsync(tId, groupId, studentId);
        return Ok(collections);
    }

    /// <summary>
    /// To'plam tafsilotlari va so'zlar ro'yxati
    /// </summary>
    [HttpGet("custom-collections/{id}")]
    public async Task<IActionResult> GetCustomCollectionById(long id)
    {
        var collection = await _vocabularyService.GetCustomCollectionByIdAsync(id);
        if (collection == null) return NotFound(new { message = "To'plam topilmadi" });
        return Ok(collection);
    }

    /// <summary>
    /// Yangi maxsus lug'atlar to'plami yaratish
    /// </summary>
    [HttpPost("custom-collections")]
    public async Task<IActionResult> CreateCustomCollection([FromBody] Lanswitch.Application.Models.CreateCustomCollectionDto dto, [FromQuery] long? teacherId = null)
    {
        var tId = teacherId ?? dto.TeacherId;
        if (tId <= 0) tId = GetUserId();
        if (tId <= 0) return Unauthorized(new { message = "O'qituvchi aniqlanmadi" });

        dto.TeacherId = tId;
        var result = await _vocabularyService.CreateCustomCollectionAsync(dto);
        return Ok(result);
    }

    /// <summary>
    /// To'plamni tahrirlash
    /// </summary>
    [HttpPut("custom-collections/{id}")]
    public async Task<IActionResult> UpdateCustomCollection(long id, [FromBody] Lanswitch.Application.Models.UpdateCustomCollectionDto dto)
    {
        var result = await _vocabularyService.UpdateCustomCollectionAsync(id, dto);
        if (result == null) return NotFound(new { message = "To'plam topilmadi" });
        return Ok(result);
    }

    /// <summary>
    /// To'plamni o'chirish
    /// </summary>
    [HttpDelete("custom-collections/{id}")]
    public async Task<IActionResult> DeleteCustomCollection(long id)
    {
        var deleted = await _vocabularyService.DeleteCustomCollectionAsync(id);
        if (!deleted) return NotFound(new { message = "To'plam topilmadi" });
        return Ok(new { success = true });
    }

    /// <summary>
    /// To'plamga yangi so'zlar qo'shish (qo'lda yoki AI orqali generatsiya qilinganlar)
    /// </summary>
    [HttpPost("custom-collections/{id}/words")]
    public async Task<IActionResult> AddWordsToCollection(long id, [FromBody] Lanswitch.Application.Models.AddCustomWordsListDto dto)
    {
        if (dto.Words == null || dto.Words.Count == 0)
            return BadRequest(new { message = "Qo'shish uchun so'zlar kiritilmagan" });

        var words = await _vocabularyService.AddWordsToCollectionAsync(id, dto.Words);
        return Ok(words);
    }

    /// <summary>
    /// To'plamdagi so'zni tahrirlash
    /// </summary>
    [HttpPut("custom-words/{wordId}")]
    public async Task<IActionResult> UpdateCustomWord(long wordId, [FromBody] Lanswitch.Application.Models.AddCustomWordItemDto dto)
    {
        var word = await _vocabularyService.UpdateCustomWordAsync(wordId, dto);
        if (word == null) return NotFound(new { message = "So'z topilmadi" });
        return Ok(word);
    }

    /// <summary>
    /// To'plamdagi so'zni o'chirish
    /// </summary>
    [HttpDelete("custom-words/{wordId}")]
    public async Task<IActionResult> DeleteCustomWord(long wordId)
    {
        var deleted = await _vocabularyService.DeleteCustomWordAsync(wordId);
        if (!deleted) return NotFound(new { message = "So'z topilmadi" });
        return Ok(new { success = true });
    }

    /// <summary>
    /// AI yordamida matn yoki so'zlar ro'yxatidan lug'at generatsiya qilish
    /// </summary>
    [HttpPost("ai-generate-words")]
    public async Task<IActionResult> AiGenerateWords([FromBody] Lanswitch.Application.Models.AiGenerateVocabularyWordsRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Text))
            return BadRequest(new { message = "Matn yoki so'zlar kiritilishi shart" });

        try
        {
            var words = await _vocabularyService.GenerateWordsWithAiAsync(request);
            return Ok(words);
        }
        catch (System.Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Maxsus to'plam bo'yicha 4-variantli test generatsiyasi
    /// </summary>
    [HttpGet("custom-collections/{id}/quiz")]
    public async Task<IActionResult> GenerateCustomCollectionQuiz(long id, [FromQuery] int count = 20)
    {
        var quiz = await _vocabularyService.GenerateCustomCollectionQuizAsync(id, count);
        return Ok(quiz);
    }
}

