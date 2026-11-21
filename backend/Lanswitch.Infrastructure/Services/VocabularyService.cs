using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Lanswitch.Application.Interfaces;
using Lanswitch.Application.Models;
using Lanswitch.Domain.Entities;
using Lanswitch.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Lanswitch.Infrastructure.Services;

public class VocabularyService : IVocabularyService
{
    private readonly AppDbContext _db;
    private readonly IGeminiAiService _aiService;

    public VocabularyService(AppDbContext db, IGeminiAiService aiService)
    {
        _db = db;
        _aiService = aiService;
    }

    public async Task<List<Book>> GetBooksAsync()
    {
        return await _db.Books.OrderBy(b => b.Title).ToListAsync();
    }

    public async Task<List<BookPart>> GetBookPartsAsync(long bookId)
    {
        return await _db.BookParts
            .Where(p => p.BookId == bookId)
            .OrderBy(p => p.PartNumber)
            .ToListAsync();
    }

    public async Task<List<BookUnit>> GetBookUnitsAsync(long partId)
    {
        return await _db.BookUnits
            .Where(u => u.PartId == partId)
            .OrderBy(u => u.UnitNumber)
            .ToListAsync();
    }

    public async Task<List<BookWord>> GetUnitWordsAsync(long unitId)
    {
        return await _db.BookWords
            .Where(w => w.UnitId == unitId)
            .OrderBy(w => w.Id)
            .ToListAsync();
    }

    public async Task<List<QuizQuestionDto>> GenerateUnitQuizAsync(long unitId, int count = 20)
    {
        var words = await _db.BookWords
            .Where(w => w.UnitId == unitId)
            .ToListAsync();

        if (words.Count < 4)
        {
            // Unitda so'zlar kam bo'lsa, umumiy bazadan qo'shimcha so'zlarni olamiz
            var extraWords = await _db.BookWords
                .Where(w => w.UnitId != unitId)
                .Take(20)
                .ToListAsync();
            words.AddRange(extraWords);
        }

        if (words.Count < 4)
            return new List<QuizQuestionDto>();

        var random = new Random();
        var selectedWords = words.OrderBy(_ => random.Next()).Take(Math.Min(count, words.Count)).ToList();
        var questions = new List<QuizQuestionDto>();

        int index = 0;
        foreach (var word in selectedWords)
        {
            // 50% EN -> UZ, 50% UZ -> EN
            bool isEnToUz = (index % 2 == 0);
            index++;

            var question = new QuizQuestionDto
            {
                WordId = word.Id,
                QuestionText = isEnToUz ? word.Word : word.TranslationUz,
                Direction = isEnToUz ? "EN_TO_UZ" : "UZ_TO_EN",
                Ipa = isEnToUz ? word.Ipa : null,
                Options = new List<QuizOptionDto>()
            };

            // To'g'ri javob
            question.Options.Add(new QuizOptionDto
            {
                Text = isEnToUz ? word.TranslationUz : word.Word,
                IsCorrect = true
            });

            // 3 ta random noto'g'ri variantlar (distractors)
            var distractors = words
                .Where(w => w.Id != word.Id)
                .OrderBy(_ => random.Next())
                .Take(3)
                .Select(w => new QuizOptionDto
                {
                    Text = isEnToUz ? w.TranslationUz : w.Word,
                    IsCorrect = false
                })
                .ToList();

            question.Options.AddRange(distractors);

            // Variantlarni random aralashtirish
            question.Options = question.Options.OrderBy(_ => random.Next()).ToList();
            questions.Add(question);
        }

        return questions;
    }

    public async Task<List<CustomVocabularyCollectionDto>> GetCustomCollectionsAsync(long? teacherId = null, long? groupId = null, long? studentId = null)
    {
        var query = _db.CustomVocabularyCollections
            .Include(c => c.Teacher)
            .Include(c => c.TargetGroup)
            .AsNoTracking()
            .AsQueryable();

        if (teacherId.HasValue)
        {
            query = query.Where(c => c.TeacherId == teacherId.Value);
            if (groupId.HasValue)
            {
                query = query.Where(c => c.TargetScope == "AllStudents" || c.TargetGroupId == groupId.Value);
            }
        }
        else if (studentId.HasValue)
        {
            var studentGroupIds = await _db.GroupMembers
                .Where(m => m.StudentId == studentId.Value && m.IsActive)
                .Select(m => m.GroupId)
                .ToListAsync();

            var groupOwnerIds = await _db.TelegramGroups
                .Where(g => studentGroupIds.Contains(g.Id))
                .Select(g => g.OwnerId)
                .ToListAsync();

            var adminTeacherIds = await _db.GroupAdmins
                .Where(a => studentGroupIds.Contains(a.GroupId))
                .Select(a => a.UserId)
                .ToListAsync();

            var allTeacherIds = groupOwnerIds.Concat(adminTeacherIds).Distinct().ToList();

            query = query.Where(c => 
                (c.TargetScope == "AllStudents" && allTeacherIds.Contains(c.TeacherId)) ||
                (c.TargetScope == "Group" && c.TargetGroupId.HasValue && studentGroupIds.Contains(c.TargetGroupId.Value))
            );
        }
        else if (groupId.HasValue)
        {
            query = query.Where(c => c.TargetScope == "AllStudents" || c.TargetGroupId == groupId.Value);
        }

        var collections = await query.OrderByDescending(c => c.CreatedAt).ToListAsync();

        return collections.Select(c => new CustomVocabularyCollectionDto
        {
            Id = c.Id,
            TeacherId = c.TeacherId,
            TeacherName = c.Teacher != null ? c.Teacher.FullName : null,
            Title = c.Title,
            Description = c.Description,
            LanguageId = c.LanguageId,
            TargetScope = c.TargetScope,
            TargetGroupId = c.TargetGroupId,
            TargetGroupTitle = c.TargetGroup?.Title,
            WordsCount = c.WordsCount,
            CreatedAt = c.CreatedAt
        }).ToList();
    }

    public async Task<CustomVocabularyCollectionDto?> GetCustomCollectionByIdAsync(long collectionId)
    {
        var c = await _db.CustomVocabularyCollections
            .Include(x => x.Teacher)
            .Include(x => x.TargetGroup)
            .Include(x => x.Words)
            .FirstOrDefaultAsync(x => x.Id == collectionId);

        if (c == null) return null;

        return new CustomVocabularyCollectionDto
        {
            Id = c.Id,
            TeacherId = c.TeacherId,
            TeacherName = c.Teacher != null ? c.Teacher.FullName : null,
            Title = c.Title,
            Description = c.Description,
            LanguageId = c.LanguageId,
            TargetScope = c.TargetScope,
            TargetGroupId = c.TargetGroupId,
            TargetGroupTitle = c.TargetGroup?.Title,
            WordsCount = c.Words?.Count ?? c.WordsCount,
            CreatedAt = c.CreatedAt,
            Words = c.Words?.OrderBy(w => w.Id).Select(w => new CustomVocabularyWordDto
            {
                Id = w.Id,
                CollectionId = w.CollectionId,
                Word = w.Word,
                TranslationUz = w.TranslationUz,
                Ipa = w.Ipa,
                PartOfSpeech = w.PartOfSpeech,
                ExampleSentence = w.ExampleSentence,
                CreatedAt = w.CreatedAt
            }).ToList() ?? new List<CustomVocabularyWordDto>()
        };
    }

    public async Task<CustomVocabularyCollectionDto> CreateCustomCollectionAsync(CreateCustomCollectionDto dto)
    {
        var collection = new CustomVocabularyCollection
        {
            TeacherId = dto.TeacherId,
            Title = dto.Title.Trim(),
            Description = dto.Description?.Trim(),
            LanguageId = dto.LanguageId,
            TargetScope = string.IsNullOrWhiteSpace(dto.TargetScope) ? "AllStudents" : dto.TargetScope,
            TargetGroupId = dto.TargetScope == "Group" ? dto.TargetGroupId : null,
            WordsCount = 0
        };

        if (dto.InitialWords != null && dto.InitialWords.Count > 0)
        {
            foreach (var w in dto.InitialWords)
            {
                if (!string.IsNullOrWhiteSpace(w.Word) && !string.IsNullOrWhiteSpace(w.TranslationUz))
                {
                    collection.Words.Add(new CustomVocabularyWord
                    {
                        Word = w.Word.Trim(),
                        TranslationUz = w.TranslationUz.Trim(),
                        Ipa = w.Ipa?.Trim(),
                        PartOfSpeech = w.PartOfSpeech?.Trim(),
                        ExampleSentence = w.ExampleSentence?.Trim()
                    });
                }
            }
            collection.WordsCount = collection.Words.Count;
        }

        _db.CustomVocabularyCollections.Add(collection);
        await _db.SaveChangesAsync();

        return (await GetCustomCollectionByIdAsync(collection.Id))!;
    }

    public async Task<CustomVocabularyCollectionDto?> UpdateCustomCollectionAsync(long collectionId, UpdateCustomCollectionDto dto)
    {
        var c = await _db.CustomVocabularyCollections.FirstOrDefaultAsync(x => x.Id == collectionId);
        if (c == null) return null;

        if (!string.IsNullOrWhiteSpace(dto.Title)) c.Title = dto.Title.Trim();
        if (dto.Description != null) c.Description = dto.Description.Trim();
        if (dto.LanguageId.HasValue) c.LanguageId = dto.LanguageId.Value;
        if (!string.IsNullOrWhiteSpace(dto.TargetScope))
        {
            c.TargetScope = dto.TargetScope;
            c.TargetGroupId = dto.TargetScope == "Group" ? dto.TargetGroupId : null;
        }

        await _db.SaveChangesAsync();
        return await GetCustomCollectionByIdAsync(collectionId);
    }

    public async Task<bool> DeleteCustomCollectionAsync(long collectionId)
    {
        var c = await _db.CustomVocabularyCollections.FirstOrDefaultAsync(x => x.Id == collectionId);
        if (c == null) return false;

        _db.CustomVocabularyCollections.Remove(c);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<List<CustomVocabularyWordDto>> AddWordsToCollectionAsync(long collectionId, List<AddCustomWordItemDto> words)
    {
        var c = await _db.CustomVocabularyCollections.FirstOrDefaultAsync(x => x.Id == collectionId);
        if (c == null) return new List<CustomVocabularyWordDto>();

        var addedList = new List<CustomVocabularyWord>();
        foreach (var w in words)
        {
            if (!string.IsNullOrWhiteSpace(w.Word) && !string.IsNullOrWhiteSpace(w.TranslationUz))
            {
                var wordEntity = new CustomVocabularyWord
                {
                    CollectionId = collectionId,
                    Word = w.Word.Trim(),
                    TranslationUz = w.TranslationUz.Trim(),
                    Ipa = w.Ipa?.Trim(),
                    PartOfSpeech = w.PartOfSpeech?.Trim(),
                    ExampleSentence = w.ExampleSentence?.Trim()
                };
                _db.CustomVocabularyWords.Add(wordEntity);
                addedList.Add(wordEntity);
            }
        }

        c.WordsCount += addedList.Count;
        await _db.SaveChangesAsync();

        return addedList.Select(w => new CustomVocabularyWordDto
        {
            Id = w.Id,
            CollectionId = w.CollectionId,
            Word = w.Word,
            TranslationUz = w.TranslationUz,
            Ipa = w.Ipa,
            PartOfSpeech = w.PartOfSpeech,
            ExampleSentence = w.ExampleSentence,
            CreatedAt = w.CreatedAt
        }).ToList();
    }

    public async Task<bool> DeleteCustomWordAsync(long wordId)
    {
        var w = await _db.CustomVocabularyWords.FirstOrDefaultAsync(x => x.Id == wordId);
        if (w == null) return false;

        var c = await _db.CustomVocabularyCollections.FirstOrDefaultAsync(x => x.Id == w.CollectionId);
        if (c != null && c.WordsCount > 0)
        {
            c.WordsCount -= 1;
        }

        _db.CustomVocabularyWords.Remove(w);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<CustomVocabularyWordDto?> UpdateCustomWordAsync(long wordId, AddCustomWordItemDto dto)
    {
        var w = await _db.CustomVocabularyWords.FirstOrDefaultAsync(x => x.Id == wordId);
        if (w == null) return null;

        if (!string.IsNullOrWhiteSpace(dto.Word)) w.Word = dto.Word.Trim();
        if (!string.IsNullOrWhiteSpace(dto.TranslationUz)) w.TranslationUz = dto.TranslationUz.Trim();
        if (dto.Ipa != null) w.Ipa = dto.Ipa.Trim();
        if (dto.PartOfSpeech != null) w.PartOfSpeech = dto.PartOfSpeech.Trim();
        if (dto.ExampleSentence != null) w.ExampleSentence = dto.ExampleSentence.Trim();

        await _db.SaveChangesAsync();

        return new CustomVocabularyWordDto
        {
            Id = w.Id,
            CollectionId = w.CollectionId,
            Word = w.Word,
            TranslationUz = w.TranslationUz,
            Ipa = w.Ipa,
            PartOfSpeech = w.PartOfSpeech,
            ExampleSentence = w.ExampleSentence,
            CreatedAt = w.CreatedAt
        };
    }

    public async Task<List<AddCustomWordItemDto>> GenerateWordsWithAiAsync(AiGenerateVocabularyWordsRequest request)
    {
        return await _aiService.GenerateVocabularyWordsFromTextAsync(request.Text, request.Language, request.ContextOrTheme);
    }

    public async Task<List<QuizQuestionDto>> GenerateCustomCollectionQuizAsync(long collectionId, int count = 20)
    {
        var words = await _db.CustomVocabularyWords
            .Where(w => w.CollectionId == collectionId)
            .ToListAsync();

        if (words.Count == 0) return new List<QuizQuestionDto>();

        // Distractorlar uchun qo'shimcha so'zlar agar 4 tadan kam bo'lsa
        var allWordItems = words.Select(w => new { w.Id, w.Word, w.TranslationUz, w.Ipa }).ToList();
        if (allWordItems.Count < 4)
        {
            var extraBookWords = await _db.BookWords.Take(20).Select(w => new { w.Id, w.Word, w.TranslationUz, w.Ipa }).ToListAsync();
            allWordItems.AddRange(extraBookWords);
        }

        var random = new Random();
        var selectedWords = words.OrderBy(_ => random.Next()).Take(Math.Min(count, words.Count)).ToList();
        var questions = new List<QuizQuestionDto>();

        int index = 0;
        foreach (var word in selectedWords)
        {
            bool isEnToUz = (index % 2 == 0);
            index++;

            var question = new QuizQuestionDto
            {
                WordId = word.Id,
                QuestionText = isEnToUz ? word.Word : word.TranslationUz,
                Direction = isEnToUz ? "EN_TO_UZ" : "UZ_TO_EN",
                Ipa = isEnToUz ? word.Ipa : null,
                Options = new List<QuizOptionDto>()
            };

            // To'g'ri javob
            question.Options.Add(new QuizOptionDto
            {
                Text = isEnToUz ? word.TranslationUz : word.Word,
                IsCorrect = true
            });

            // 3 ta noto'g'ri variant
            var distractors = allWordItems
                .Where(w => w.Id != word.Id)
                .OrderBy(_ => random.Next())
                .Take(3)
                .Select(w => new QuizOptionDto
                {
                    Text = isEnToUz ? w.TranslationUz : w.Word,
                    IsCorrect = false
                })
                .ToList();

            question.Options.AddRange(distractors);
            question.Options = question.Options.OrderBy(_ => random.Next()).ToList();
            questions.Add(question);
        }

        return questions;
    }
}
