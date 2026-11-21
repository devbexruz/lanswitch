using System;
using System.Collections.Generic;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.Tasks;
using Lanswitch.Domain.Entities;
using Lanswitch.Application.Models;

namespace Lanswitch.Application.Interfaces;

public class FlexibleLongConverter : JsonConverter<long>
{
    public override long Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        if (reader.TokenType == JsonTokenType.Number)
        {
            if (reader.TryGetInt64(out var val)) return val;
            if (reader.TryGetDouble(out var d)) return (long)d;
        }
        else if (reader.TokenType == JsonTokenType.String)
        {
            var s = reader.GetString();
            if (long.TryParse(s, out var val)) return val;
        }
        return 0;
    }

    public override void Write(Utf8JsonWriter writer, long value, JsonSerializerOptions options)
    {
        writer.WriteNumberValue(value);
    }
}

public class FlexibleLongListConverter : JsonConverter<List<long>>
{
    public override List<long> Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        var list = new List<long>();
        if (reader.TokenType != JsonTokenType.StartArray) return list;

        while (reader.Read())
        {
            if (reader.TokenType == JsonTokenType.EndArray) break;

            if (reader.TokenType == JsonTokenType.Number && reader.TryGetInt64(out var val))
            {
                list.Add(val);
            }
            else if (reader.TokenType == JsonTokenType.String && long.TryParse(reader.GetString(), out var sVal))
            {
                list.Add(sVal);
            }
        }
        return list;
    }

    public override void Write(Utf8JsonWriter writer, List<long> value, JsonSerializerOptions options)
    {
        JsonSerializer.Serialize(writer, value, options);
    }
}

public class RootWordDto
{
    public string Word { get; set; } = null!;
    public string Translation { get; set; } = null!;
}

public class SentenceAnalysisResult
{
    [JsonConverter(typeof(FlexibleLongConverter))]
    public long SubtitleId { get; set; }

    public string SentenceText { get; set; } = null!;
    public string AiAnalysis { get; set; } = null!;
    public List<RootWordDto> RootWords { get; set; } = new List<RootWordDto>();

    [JsonConverter(typeof(FlexibleLongListConverter))]
    public List<long> GrammarContextIds { get; set; } = new List<long>();
}

public class GroupMessageIntentResult
{
    public string Intent { get; set; } = "CasualChat"; // "AssignHomework", "AskHomework", "AskEnglishQuestion", "CasualChat"
    public bool IsDirectlyAddressingAi { get; set; } = false;
    public string? Reason { get; set; }
}

public interface IGeminiAiService
{
    Task<List<Subtitle>> TranscribeAudioAsync(List<string> audioFilePaths, long mediaId, int chunkMinutes = 11, int overlapMinutes = 1);
    Task<List<Subtitle>> MergeOverlappingSubtitlesAsync(List<Subtitle> firstPart, List<Subtitle> secondPart, TimeSpan overlapStart, TimeSpan overlapEnd);
    Task<List<SentenceAnalysisResult>?> AnalyzeGrammarAsync(string subtitlesJson, string targetLanguage = "Ingliz");
    Task<float[]> GenerateEmbeddingAsync(string text);
    Task<string> ChatWithContextAsync(string userMessage, List<EpisodeChatMessage> history, List<Subtitle> contextSubtitles, long? currentSubtitleId = null, string targetLanguage = "Ingliz");
    Task<string> ChatWithContextAsync(string userMessage, List<MediaChatMessage> history, List<Subtitle> contextSubtitles, long? currentSubtitleId = null, string targetLanguage = "Ingliz");
    Task<string> TranslateWordAsync(string word, string sourceLanguage = "auto");
    Task<string> TranscribeVoiceAudioAsync(byte[] audioBytes, string mimeType = "audio/ogg");
    Task<AiHomeworkAnalysisResult> AnalyzeAndGenerateHomeworkAsync(string text, string? teacherContext);
    Task<AiHomeworkAnalysisResult> RefineHomeworkDraftAsync(AiHomeworkAnalysisResult currentDraft, string modificationPrompt, string? teacherContext = null);
    Task<string> LearnAndUpdateTeacherContextAsync(string currentContext, string publishedHomeworkSummary);
    Task<string> LearnContextFromModificationPromptAsync(string currentContext, string modificationPrompt);
    Task<string> AnswerStudentProQuestionAsync(string question, string groupTitle, string targetLanguage = "Ingliz tili");
    Task<string> AnswerStudentWithGroupContextAsync(string studentMessage, string groupTitle, string groupContext, string studentName, string targetLanguage = "Ingliz tili");
    Task<GroupMessageIntentResult> ClassifyGroupMessageIntentAsync(string text, bool isTeacher, string targetLanguage = "Ingliz tili");
    Task<string> ExplainHomeworkToStudentAsync(string assignmentTitle, DateTime deadline, List<AssignmentItem> items, string studentQuestion, string studentName, string groupTitle, string targetLanguage = "Ingliz tili");
    Task<List<AddCustomWordItemDto>> GenerateVocabularyWordsFromTextAsync(string text, string language = "en", string? contextOrTheme = null);
}
