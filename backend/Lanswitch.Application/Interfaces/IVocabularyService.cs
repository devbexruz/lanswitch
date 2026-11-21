using System.Collections.Generic;
using System.Threading.Tasks;
using Lanswitch.Application.Models;
using Lanswitch.Domain.Entities;

namespace Lanswitch.Application.Interfaces;

public interface IVocabularyService
{
    Task<List<Book>> GetBooksAsync();
    Task<List<BookPart>> GetBookPartsAsync(long bookId);
    Task<List<BookUnit>> GetBookUnitsAsync(long partId);
    Task<List<BookWord>> GetUnitWordsAsync(long unitId);
    Task<List<QuizQuestionDto>> GenerateUnitQuizAsync(long unitId, int count = 20);

    // Custom Vocabulary Collections (Teachers & Students)
    Task<List<CustomVocabularyCollectionDto>> GetCustomCollectionsAsync(long? teacherId = null, long? groupId = null, long? studentId = null);
    Task<CustomVocabularyCollectionDto?> GetCustomCollectionByIdAsync(long collectionId);
    Task<CustomVocabularyCollectionDto> CreateCustomCollectionAsync(CreateCustomCollectionDto dto);
    Task<CustomVocabularyCollectionDto?> UpdateCustomCollectionAsync(long collectionId, UpdateCustomCollectionDto dto);
    Task<bool> DeleteCustomCollectionAsync(long collectionId);

    // Custom Words
    Task<List<CustomVocabularyWordDto>> AddWordsToCollectionAsync(long collectionId, List<AddCustomWordItemDto> words);
    Task<bool> DeleteCustomWordAsync(long wordId);
    Task<CustomVocabularyWordDto?> UpdateCustomWordAsync(long wordId, AddCustomWordItemDto dto);

    // AI Generation
    Task<List<AddCustomWordItemDto>> GenerateWordsWithAiAsync(AiGenerateVocabularyWordsRequest request);

    // Quiz Generation from Custom Collection
    Task<List<QuizQuestionDto>> GenerateCustomCollectionQuizAsync(long collectionId, int count = 20);
}
