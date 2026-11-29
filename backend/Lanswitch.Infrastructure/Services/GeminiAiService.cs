using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Lanswitch.Application.Interfaces;
using Lanswitch.Domain.Entities;
using Lanswitch.Domain.Interfaces;

namespace Lanswitch.Infrastructure.Services;

public class GeminiAiService : IGeminiAiService
{
    private readonly HttpClient _httpClient;
    private readonly string _apiKey;
    private readonly IFileStorageService _fileStorage;
    private readonly IGenericRepository<GrammarContext> _grammarContextRepo;

    public GeminiAiService(
        HttpClient httpClient,
        IConfiguration configuration,
        IFileStorageService fileStorage,
        IGenericRepository<GrammarContext> grammarContextRepo)
    {
        _httpClient = httpClient;
        _apiKey = configuration["Gemini:ApiKey"] ?? throw new ArgumentNullException("Gemini ApiKey is missing");
        _fileStorage = fileStorage;
        _httpClient.Timeout = TimeSpan.FromMinutes(10);
        _grammarContextRepo = grammarContextRepo;
    }

    private class GeminiSubtitleDto
    {
        public int Index { get; set; }
        public string? StartTime { get; set; }
        public string? EndTime { get; set; }
        public string? Text { get; set; }
    }

    public async Task<List<Subtitle>> TranscribeAudioAsync(List<string> audioFilePaths, long mediaId, int chunkMinutes = 11, int overlapMinutes = 1)
    {
        var allSubtitles = new List<Subtitle>();
        if (string.IsNullOrWhiteSpace(_apiKey) || _apiKey == "YOUR_GEMINI_API_KEY_HERE")
            return allSubtitles;

        var uploadUrl = $"https://generativelanguage.googleapis.com/upload/v1beta/files?uploadType=media&key={_apiKey}";
        var generateUrl = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={_apiKey}";

        int chunkIndex = 0;
        var chunkSubtitlesList = new List<List<Subtitle>>();

        foreach (var chunkPath in audioFilePaths)
        {
            var chunkSubtitles = new List<Subtitle>();
            try
            {
                var audioBytes = await System.IO.File.ReadAllBytesAsync(chunkPath);
                using var uploadContent = new ByteArrayContent(audioBytes);
                uploadContent.Headers.ContentType = new MediaTypeHeaderValue("audio/mp3");
                uploadContent.Headers.Add("X-Goog-Upload-Mime-Type", "audio/mp3");

                var uploadResponse = await _httpClient.PostAsync(uploadUrl, uploadContent);
                if (!uploadResponse.IsSuccessStatusCode)
                {
                    var err = await uploadResponse.Content.ReadAsStringAsync();
                    throw new Exception($"Gemini Upload Error for chunk {chunkIndex}: {err}");
                }
                var uploadJson = await uploadResponse.Content.ReadAsStringAsync();
                using var uploadDoc = JsonDocument.Parse(uploadJson);
                var fileUri = uploadDoc.RootElement.GetProperty("file").GetProperty("uri").GetString();
                if (string.IsNullOrEmpty(fileUri)) continue;

                var prompt = "Listen to this audio chunk. Generate full subtitles for it. Return ONLY a JSON array of objects. Each object must have exactly these keys: 'Index', 'StartTime' (string format 'hh:mm:ss,fff'), 'EndTime' (string format 'hh:mm:ss,fff'), and 'Text' (string containing the exact spoken sentence). Do not include any markdown formatting or extra text, just the raw JSON array. If there is absolutely no speech, return an empty array [].";

                var requestBody = new
                {
                    contents = new[] {
                        new {
                            parts = new object[] {
                                new { fileData = new { fileUri = fileUri, mimeType = "audio/mp3" } },
                                new { text = prompt }
                            }
                        }
                    },
                    generationConfig = new
                    {
                        temperature = 0.1,
                        thinkingConfig = new { thinkingBudget = 0 }
                    }
                };

                var content = new StringContent(JsonSerializer.Serialize(requestBody), Encoding.UTF8, "application/json");
                var response = await _httpClient.PostAsync(generateUrl, content);
                if (!response.IsSuccessStatusCode)
                {
                    var err = await response.Content.ReadAsStringAsync();
                    throw new Exception($"Gemini Transcription Error for chunk {chunkIndex}: {err}");
                }

                var responseJson = await response.Content.ReadAsStringAsync();
                using var jsonDoc = JsonDocument.Parse(responseJson);

                string? textResult = null;
                try
                {
                    textResult = jsonDoc.RootElement
                        .GetProperty("candidates")[0]
                        .GetProperty("content")
                        .GetProperty("parts")[0]
                        .GetProperty("text").GetString();
                }
                catch { }

                if (string.IsNullOrWhiteSpace(textResult)) continue;

                var cleanJson = CleanJsonBlock(textResult);
                if (cleanJson == "[]") continue;

                var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
                var dtoList = JsonSerializer.Deserialize<List<GeminiSubtitleDto>>(cleanJson, options);

                if (dtoList != null)
                {
                    TimeSpan chunkOffset = TimeSpan.FromMinutes(chunkIndex * (chunkMinutes - overlapMinutes));
                    foreach (var dto in dtoList)
                    {
                        TimeSpan.TryParse(dto.StartTime?.Replace(',', '.'), out var st);
                        TimeSpan.TryParse(dto.EndTime?.Replace(',', '.'), out var et);
                        chunkSubtitles.Add(new Subtitle
                        {
                            MediaId = mediaId,
                            StartTime = st.Add(chunkOffset),
                            EndTime = et.Add(chunkOffset),
                            Text = dto.Text ?? ""
                        });
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error processing chunk {chunkIndex}: {ex.Message}");
            }
            finally
            {
                if (chunkSubtitles.Any()) chunkSubtitlesList.Add(chunkSubtitles);
                chunkIndex++;
                try { if (System.IO.File.Exists(chunkPath)) System.IO.File.Delete(chunkPath); } catch { }
            }
        }

        if (chunkSubtitlesList.Count == 0) return allSubtitles;

        var mergedSubtitles = new List<Subtitle>();
        mergedSubtitles.AddRange(chunkSubtitlesList[0]);

        for (int i = 1; i < chunkSubtitlesList.Count; i++)
        {
            var previousChunk = mergedSubtitles;
            var currentChunk = chunkSubtitlesList[i];

            TimeSpan overlapStart = TimeSpan.FromMinutes(i * (chunkMinutes - overlapMinutes));
            TimeSpan overlapEnd = overlapStart.Add(TimeSpan.FromMinutes(overlapMinutes));

            var overlapFromPrev = previousChunk.Where(s => s.EndTime >= overlapStart && s.StartTime <= overlapEnd).ToList();
            var overlapFromCurr = currentChunk.Where(s => s.EndTime >= overlapStart && s.StartTime <= overlapEnd).ToList();

            if (overlapFromPrev.Any() && overlapFromCurr.Any())
            {
                var mergedOverlap = await MergeOverlappingSubtitlesAsync(overlapFromPrev, overlapFromCurr, overlapStart, overlapEnd);

                previousChunk.RemoveAll(s => overlapFromPrev.Contains(s));
                currentChunk.RemoveAll(s => overlapFromCurr.Contains(s));

                mergedSubtitles.AddRange(mergedOverlap);
            }

            mergedSubtitles.AddRange(currentChunk);
        }

        mergedSubtitles = mergedSubtitles.OrderBy(s => s.StartTime).ToList();
        for (int i = 0; i < mergedSubtitles.Count; i++)
        {
            mergedSubtitles[i].Index = i + 1;
        }

        return mergedSubtitles;
    }

    public async Task<List<Subtitle>> MergeOverlappingSubtitlesAsync(List<Subtitle> firstPart, List<Subtitle> secondPart, TimeSpan overlapStart, TimeSpan overlapEnd)
    {
        if (!firstPart.Any() && !secondPart.Any()) return new List<Subtitle>();

        var firstJson = JsonSerializer.Serialize(firstPart.Select(s => new { StartTime = s.StartTime.ToString(@"hh\:mm\:ss\.fff"), EndTime = s.EndTime.ToString(@"hh\:mm\:ss\.fff"), s.Text }));
        var secondJson = JsonSerializer.Serialize(secondPart.Select(s => new { StartTime = s.StartTime.ToString(@"hh\:mm\:ss\.fff"), EndTime = s.EndTime.ToString(@"hh\:mm\:ss\.fff"), s.Text }));

        var prompt = $@"Merge two overlapping subtitle timelines ({overlapStart} to {overlapEnd}) into a single synchronized timeline without duplicates.
Set 1: {firstJson}
Set 2: {secondJson}
Return ONLY a JSON array of objects with 'StartTime' ('hh:mm:ss.fff'), 'EndTime' ('hh:mm:ss.fff'), and 'Text'.";

        var requestBody = new
        {
            contents = new[] { new { parts = new[] { new { text = prompt } } } },
            generationConfig = new { temperature = 0.1 }
        };

        var generateUrl = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={_apiKey}";
        var content = new StringContent(JsonSerializer.Serialize(requestBody), Encoding.UTF8, "application/json");

        try
        {
            var response = await _httpClient.PostAsync(generateUrl, content);
            if (response.IsSuccessStatusCode)
            {
                var responseJson = await response.Content.ReadAsStringAsync();
                using var jsonDoc = JsonDocument.Parse(responseJson);
                var textResult = jsonDoc.RootElement.GetProperty("candidates")[0].GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString();

                if (!string.IsNullOrWhiteSpace(textResult))
                {
                    var cleanJson = CleanJsonBlock(textResult);
                    var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
                    var dtoList = JsonSerializer.Deserialize<List<GeminiSubtitleDto>>(cleanJson, options);

                    if (dtoList != null)
                    {
                        var merged = new List<Subtitle>();
                        foreach (var dto in dtoList)
                        {
                            TimeSpan.TryParse(dto.StartTime?.Replace(',', '.'), out var st);
                            TimeSpan.TryParse(dto.EndTime?.Replace(',', '.'), out var et);
                            merged.Add(new Subtitle { StartTime = st, EndTime = et, Text = dto.Text ?? "", MediaId = firstPart.FirstOrDefault()?.MediaId ?? 0 });
                        }
                        return merged;
                    }
                }
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Error merging subtitles: {ex.Message}");
        }

        return firstPart;
    }

    public async Task<List<SentenceAnalysisResult>?> AnalyzeGrammarAsync(string subtitlesJson, string targetLanguage = "Ingliz")
    {
        bool isRussian = targetLanguage.Contains("Rus", StringComparison.OrdinalIgnoreCase) ||
                         targetLanguage.Contains("ru", StringComparison.OrdinalIgnoreCase) ||
                         targetLanguage.Contains("Рус", StringComparison.OrdinalIgnoreCase);

        var allGrammar = await _grammarContextRepo.GetAllAsync();
        var grammarContexts = allGrammar
            .Where(gc => isRussian ? gc.LanguageId == 3 : (gc.LanguageId == 2 || gc.LanguageId == 1))
            .ToList();

        var grammatik_qoidalar = new StringBuilder();
        foreach (var grammarContext in grammarContexts)
        {
            var summary = !string.IsNullOrWhiteSpace(grammarContext.Description) ? grammarContext.Description : grammarContext.Name;
            grammatik_qoidalar.AppendLine($"Qoida - (ID:{grammarContext.Id}): {grammarContext.Name} -> {summary}");
        }

        if (string.IsNullOrWhiteSpace(_apiKey) || _apiKey == "YOUR_GEMINI_API_KEY_HERE")
            return null;

        var url = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={_apiKey}";
        var langName = isRussian ? "Rus" : "Ingliz";
        var prompt = $@"Siz {langName} tilini o'rgatuvchi tajribali ustozsiz. Quyida sizga JSON array ko'rinishida subtitrlar ro'yxati (ID va Text) beriladi:
    {subtitlesJson}

    GRAMMATIK QOIDALAR:
    {grammatik_qoidalar}

    VAZIFA:
    1. Ushbu matnni to'liq o'qing va uni mantiqiy tugallangan gaplarga ajrating.
    2. Har bir ajratilgan to'liq gap qaysi Subtitle ID'ga eng ko'p mos kelsa, o'sha Subtitle ID ni ko'rsating.
    3. Har bir gap uchun uning tabiiy ma'nosi, SO'ZMA-SO'Z arxitekturasi va eng muhim grammatik qoidasini sodda, tushunarli qilib O'ZBEK tilida Markdown formatida yozing.
    4. Har bir gapdan asosiy o'zak so'zlarni (Root words) va ularning o'zbek tilidagi aniq tarjimasini ajratib oling.
    5. GRAMMATIK QOIDALAR da berilgan qoidalardan mos keladiganlarining ID raqamlarini [1,2..] ko'rsating.
    Natijalar FAQAT JSON array formatida bo'lishi shart:
    - ""subtitleId"": (raqam)
    - ""sentenceText"": (string)
    - ""aiAnalysis"": (string, Markdown)
    - ""rootWords"": [{{ ""word"": ""..."", ""translation"": ""..."" }}]
    - ""grammarContextIds"": [1, 2]";

        var requestBody = new
        {
            contents = new[] {
                new { parts = new[] { new { text = prompt } } }
            },
            generationConfig = new
            {
                temperature = 0.2,
                responseMimeType = "application/json",
                thinkingConfig = new { thinkingBudget = 0 }
            }
        };

        var serializeOptions = new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        };

        var content = new StringContent(
            JsonSerializer.Serialize(requestBody, serializeOptions),
            Encoding.UTF8,
            "application/json"
        );

        int maxRetries = 4;
        for (int i = 0; i < maxRetries; i++)
        {
            try
            {
                var response = await _httpClient.PostAsync(url, content);
                if (response.IsSuccessStatusCode)
                {
                    var responseJson = await response.Content.ReadAsStringAsync();
                    using var jsonDoc = JsonDocument.Parse(responseJson);
                    var textResult = jsonDoc.RootElement
                        .GetProperty("candidates")[0]
                        .GetProperty("content")
                        .GetProperty("parts")[0]
                        .GetProperty("text").GetString();
                    if (string.IsNullOrEmpty(textResult)) return null;

                    var cleanJson = CleanJsonBlock(textResult);
                    if (cleanJson.StartsWith("{") && !cleanJson.StartsWith("["))
                    {
                        cleanJson = "[" + cleanJson + "]";
                    }

                    var options = new JsonSerializerOptions
                    {
                        PropertyNameCaseInsensitive = true,
                        NumberHandling = JsonNumberHandling.AllowReadingFromString
                    };
                    return JsonSerializer.Deserialize<List<SentenceAnalysisResult>>(cleanJson, options);
                }
                if ((int)response.StatusCode == 429 || (int)response.StatusCode == 503)
                {
                    await Task.Delay(3000 * (i + 1));
                    continue;
                }
                return null;
            }
            catch
            {
                await Task.Delay(2000);
            }
        }
        return null;
    }

    public async Task<float[]> GenerateEmbeddingAsync(string text)
    {
        if (string.IsNullOrWhiteSpace(_apiKey) || _apiKey.Contains("YOUR_GEMINI") || string.IsNullOrWhiteSpace(text))
        {
            return Array.Empty<float>();
        }

        var modelsToTry = new[] { "text-embedding-004", "gemini-embedding-001" };

        foreach (var modelName in modelsToTry)
        {
            var url = $"https://generativelanguage.googleapis.com/v1beta/models/{modelName}:embedContent?key={_apiKey}";
            var requestBody = new
            {
                model = $"models/{modelName}",
                content = new
                {
                    parts = new[] { new { text = text.Length > 6000 ? text[..6000] : text } }
                }
            };

            try
            {
                var jsonPayload = JsonSerializer.Serialize(requestBody);
                var content = new StringContent(jsonPayload, Encoding.UTF8, "application/json");
                var response = await _httpClient.PostAsync(url, content);

                if (response.IsSuccessStatusCode)
                {
                    var responseJson = await response.Content.ReadAsStringAsync();
                    using var jsonDoc = JsonDocument.Parse(responseJson);

                    if (jsonDoc.RootElement.TryGetProperty("embedding", out var embedding) &&
                        embedding.TryGetProperty("values", out var values))
                    {
                        var result = new float[values.GetArrayLength()];
                        int index = 0;
                        foreach (var val in values.EnumerateArray())
                        {
                            result[index++] = (float)val.GetDouble();
                        }
                        return result;
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Embedding error ({modelName}): {ex.Message}");
            }
        }

        return Array.Empty<float>();
    }

    public async Task<List<float[]>> GenerateBatchEmbeddingsAsync(List<string> texts)
    {
        var results = new List<float[]>();
        if (texts == null || texts.Count == 0 || string.IsNullOrWhiteSpace(_apiKey) || _apiKey.Contains("YOUR_GEMINI"))
            return results;

        var modelName = "text-embedding-004";
        var url = $"https://generativelanguage.googleapis.com/v1beta/models/{modelName}:batchEmbedContents?key={_apiKey}";

        // Process in batches of 30 chunks per HTTP call
        const int batchSize = 30;
        for (int i = 0; i < texts.Count; i += batchSize)
        {
            var batch = texts.Skip(i).Take(batchSize).ToList();
            var requests = batch.Select(t => new
            {
                model = $"models/{modelName}",
                content = new
                {
                    parts = new[] { new { text = string.IsNullOrWhiteSpace(t) ? "." : (t.Length > 3000 ? t[..3000] : t) } }
                }
            }).ToArray();

            var payload = new { requests = requests };

            try
            {
                var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
                var response = await _httpClient.PostAsync(url, content);

                if (response.IsSuccessStatusCode)
                {
                    var responseJson = await response.Content.ReadAsStringAsync();
                    using var jsonDoc = JsonDocument.Parse(responseJson);

                    if (jsonDoc.RootElement.TryGetProperty("embeddings", out var embeddingsArr))
                    {
                        foreach (var embItem in embeddingsArr.EnumerateArray())
                        {
                            if (embItem.TryGetProperty("values", out var values))
                            {
                                var vec = new float[values.GetArrayLength()];
                                int idx = 0;
                                foreach (var val in values.EnumerateArray())
                                {
                                    vec[idx++] = (float)val.GetDouble();
                                }
                                results.Add(vec);
                            }
                            else
                            {
                                results.Add(Array.Empty<float>());
                            }
                        }
                        continue;
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"BatchEmbedding Error: {ex.Message}");
            }

            // Fallback to single calls if batch endpoint fails
            foreach (var itemText in batch)
            {
                var singleVec = await GenerateEmbeddingAsync(itemText);
                results.Add(singleVec);
                await Task.Delay(250);
            }
        }

        return results;
    }

    public async Task<List<ExtractedTagDto>> ExtractVideoTagsAsync(string title, string description, string? sampleSubtitles = null)
    {
        var fallbackTags = new List<ExtractedTagDto>();
        if (string.IsNullOrWhiteSpace(_apiKey) || _apiKey.Contains("YOUR_GEMINI"))
            return fallbackTags;

        var url = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={_apiKey}";
        var subSample = !string.IsNullOrWhiteSpace(sampleSubtitles) && sampleSubtitles.Length > 1000
            ? sampleSubtitles[..1000]
            : (sampleSubtitles ?? "");

        var prompt = $@"Analyze this language learning video and extract 5 to 8 relevant tags (e.g. 'Podcast', 'IELTS', 'Daily Conversation', 'Business', 'Grammar', 'Movies', 'Motivation', 'Technology', 'Travel', 'Interview').
Title: {title}
Description: {description}
Sample Subtitles: {subSample}

Return ONLY a JSON array of objects with 'name' (short 1-2 word tag name) and 'weight' (relevance from 0.4 to 1.0).";

        var requestBody = new
        {
            contents = new[] { new { parts = new[] { new { text = prompt } } } },
            generationConfig = new
            {
                temperature = 0.2,
                responseMimeType = "application/json",
                thinkingConfig = new { thinkingBudget = 0 }
            }
        };

        try
        {
            var content = new StringContent(JsonSerializer.Serialize(requestBody), Encoding.UTF8, "application/json");
            var response = await _httpClient.PostAsync(url, content);
            if (response.IsSuccessStatusCode)
            {
                var responseJson = await response.Content.ReadAsStringAsync();
                using var jsonDoc = JsonDocument.Parse(responseJson);
                var textResult = jsonDoc.RootElement.GetProperty("candidates")[0].GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString();
                if (!string.IsNullOrWhiteSpace(textResult))
                {
                    var cleanJson = CleanJsonBlock(textResult);
                    var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
                    var parsed = JsonSerializer.Deserialize<List<ExtractedTagDto>>(cleanJson, options);
                    if (parsed != null) return parsed;
                }
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine($"ExtractVideoTagsAsync error: {ex.Message}");
        }

        return fallbackTags;
    }

    public async Task<string> ChatWithContextAsync(string userMessage, List<MediaChatMessage> history, List<Subtitle> contextSubtitles, long? currentSubtitleId = null, string targetLanguage = "Ingliz")
    {
        var historyPairs = history?.Select(m => (m.Role, m.Content)) ?? Enumerable.Empty<(string Role, string Content)>();
        return await ExecuteChatWithContextAsync(userMessage, historyPairs, contextSubtitles, currentSubtitleId, targetLanguage);
    }

    private async Task<string> ExecuteChatWithContextAsync(string userMessage, IEnumerable<(string Role, string Content)> history, List<Subtitle> contextSubtitles, long? currentSubtitleId, string targetLanguage)
    {
        if (string.IsNullOrWhiteSpace(_apiKey) || _apiKey == "YOUR_GEMINI_API_KEY_HERE")
            return "Gemini API kaliti kiritilmagan.";

        var url = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={_apiKey}";

        var systemInstruction = $@"Siz {targetLanguage} tili arxitekturasi va grammatikasi bo'yicha aniq, chuqur va o'ta ixcham AI ustozsiz. Foydalanuvchi {targetLanguage} tilini o'rganmoqda.
ASOSIY TALABLAR:
1. Kam token sarflash: Ortiqcha salom-alik, umumiy kirish yoki xulosalarsiz, to'g'ridan-to'g'ri, lo'nda javob bering.
2. Javob strukturasi:
   - 🎯 **Tabiiy ma'nosi**: Gapning kontekstdagi erkin, tabiiy tarjimasi.
   - 🧩 **So'zma-so'z arxitekturasi**: Gapdagi har bir so'z/birikmaning qat'iy so'zma-so'z ma'nosi va bog'lanishi.
   - 💡 **Arxitektura mantiqi**: Nega aynan shu konstruksiya ishlatilgani haqida 1-2 qisqa jumla.";

        var contents = new List<object>();

        foreach (var (role, content) in history)
        {
            contents.Add(new
            {
                role = role == "User" ? "user" : "model",
                parts = new[] { new { text = content } }
            });
        }

        var sb = new StringBuilder();
        if (contextSubtitles != null && contextSubtitles.Count > 0)
        {
            sb.AppendLine("KONTEKST (Subtitrlar):");
            foreach (var sub in contextSubtitles)
            {
                if (currentSubtitleId.HasValue && sub.Id == currentSubtitleId.Value)
                {
                    sb.AppendLine($"📍 [TANLANGAN GAP]: \"{sub.Text}\"");
                }
                else
                {
                    sb.AppendLine($"   \"{sub.Text}\"");
                }
            }
            sb.AppendLine();
        }
        sb.AppendLine($"Foydalanuvchi savoli: {userMessage}");

        contents.Add(new
        {
            role = "user",
            parts = new[] { new { text = sb.ToString() } }
        });

        var requestBody = new
        {
            systemInstruction = new
            {
                parts = new[] { new { text = systemInstruction } }
            },
            contents = contents,
            generationConfig = new
            {
                thinkingConfig = new { thinkingBudget = 0 },
                temperature = 0.2,
                maxOutputTokens = 450
            }
        };

        var requestContent = new StringContent(JsonSerializer.Serialize(requestBody), Encoding.UTF8, "application/json");

        var response = await _httpClient.PostAsync(url, requestContent);
        if (response.IsSuccessStatusCode)
        {
            var responseJson = await response.Content.ReadAsStringAsync();
            using var jsonDoc = JsonDocument.Parse(responseJson);
            var textResult = jsonDoc.RootElement
                .GetProperty("candidates")[0]
                .GetProperty("content")
                .GetProperty("parts")[0]
                .GetProperty("text").GetString();

            return textResult ?? "Kechirasiz, javobni shakllantirib bo'lmadi.";
        }

        return "Xatolik yuz berdi, iltimos qayta urinib ko'ring.";
    }

    public async Task<string> TranslateWordAsync(string word, string sourceLanguage = "auto")
    {
        if (string.IsNullOrWhiteSpace(_apiKey) || _apiKey == "YOUR_GEMINI_API_KEY_HERE" || string.IsNullOrWhiteSpace(word))
            return word;

        var url = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={_apiKey}";

        string langPrompt;
        if (sourceLanguage == "ru" || sourceLanguage.Contains("Rus", StringComparison.OrdinalIgnoreCase) || sourceLanguage.Contains("Рус", StringComparison.OrdinalIgnoreCase))
        {
            langPrompt = "Ushbu ruscha so'zning o'zbekcha eng asosiy aniq tarjimasini qaytaring.";
        }
        else if (sourceLanguage == "en" || sourceLanguage.Contains("Ingliz", StringComparison.OrdinalIgnoreCase) || sourceLanguage.Contains("Eng", StringComparison.OrdinalIgnoreCase))
        {
            langPrompt = "Ushbu inglizcha so'zning o'zbekcha eng asosiy aniq tarjimasini qaytaring.";
        }
        else
        {
            langPrompt = "Ushbu so'zning (inglizcha yoki ruscha) o'zbekcha eng asosiy aniq tarjimasini qaytaring.";
        }

        var requestBody = new
        {
            contents = new[] {
                new { parts = new[] { new { text = $"{langPrompt} Faqat tarjimaning o'zini yozing, hech qanday qo'shimcha so'z yoki belgi bo'lmasin. So'z: {word}" } } }
            },
            generationConfig = new
            {
                thinkingConfig = new { thinkingBudget = 0 },
                temperature = 0.1,
                maxOutputTokens = 30
            }
        };

        var content = new StringContent(JsonSerializer.Serialize(requestBody), Encoding.UTF8, "application/json");
        var response = await _httpClient.PostAsync(url, content);

        if (response.IsSuccessStatusCode)
        {
            var responseJson = await response.Content.ReadAsStringAsync();
            using var jsonDoc = JsonDocument.Parse(responseJson);
            var textResult = jsonDoc.RootElement
                .GetProperty("candidates")[0]
                .GetProperty("content")
                .GetProperty("parts")[0]
                .GetProperty("text").GetString();

            return textResult?.Trim() ?? word;
        }

        return word;
    }

    public async Task<string> TranscribeVoiceAudioAsync(byte[] audioBytes, string mimeType = "audio/ogg")
    {
        if (string.IsNullOrWhiteSpace(_apiKey) || _apiKey == "YOUR_GEMINI_API_KEY_HERE" || audioBytes == null || audioBytes.Length == 0)
            return "";

        var url = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={_apiKey}";
        var base64Data = Convert.ToBase64String(audioBytes);

        var requestBody = new
        {
            contents = new[]
            {
                new
                {
                    parts = new object[]
                    {
                        new { inlineData = new { mimeType = mimeType, data = base64Data } },
                        new { text = "Transcribe this audio precisely into plain text. Return ONLY the spoken words in their original language (Uzbek, Russian or English) without any explanations." }
                    }
                }
            },
            generationConfig = new
            {
                thinkingConfig = new { thinkingBudget = 0 },
                temperature = 0.1,
                maxOutputTokens = 400
            }
        };

        var content = new StringContent(JsonSerializer.Serialize(requestBody), Encoding.UTF8, "application/json");
        var response = await _httpClient.PostAsync(url, content);

        if (response.IsSuccessStatusCode)
        {
            var responseJson = await response.Content.ReadAsStringAsync();
            using var jsonDoc = JsonDocument.Parse(responseJson);
            var textResult = jsonDoc.RootElement
                .GetProperty("candidates")[0]
                .GetProperty("content")
                .GetProperty("parts")[0]
                .GetProperty("text").GetString();

            return textResult?.Trim() ?? "";
        }

        return "";
    }

    public async Task<List<Subtitle>> TranscribeYouTubeVideoAsync(string youtubeVideoId, long mediaId)
    {
        var subtitles = new List<Subtitle>();
        if (string.IsNullOrWhiteSpace(_apiKey) || _apiKey == "YOUR_GEMINI_API_KEY_HERE" || string.IsNullOrWhiteSpace(youtubeVideoId))
            return subtitles;

        var prompt = @"Transcribe all the spoken audio of this video into a synchronized JSON array of subtitles for English language learners.
Each item must have exactly these keys:
- 'Index': integer sequence starting from 1
- 'StartTime': string in format 'hh:mm:ss,fff' (e.g. '00:00:01,250')
- 'EndTime': string in format 'hh:mm:ss,fff' (e.g. '00:00:04,800')
- 'Text': the exact sentence spoken in English

Return ONLY a raw JSON array of objects without markdown formatting or code fences. If no speech is present, return [].";

        var requestBody = new
        {
            contents = new[]
            {
                new
                {
                    parts = new object[]
                    {
                        new { fileData = new { fileUri = $"https://www.youtube.com/watch?v={youtubeVideoId}", mimeType = "video/*" } },
                        new { text = prompt }
                    }
                }
            },
            generationConfig = new
            {
                responseMimeType = "application/json",
                temperature = 0.1
            }
        };

        var generateUrl = $"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={_apiKey}";
        var content = new StringContent(JsonSerializer.Serialize(requestBody), Encoding.UTF8, "application/json");

        try
        {
            var response = await _httpClient.PostAsync(generateUrl, content);
            if (!response.IsSuccessStatusCode)
            {
                var err = await response.Content.ReadAsStringAsync();
                Console.WriteLine($"Gemini YouTube Transcription Error for {youtubeVideoId}: {err}");
                return subtitles;
            }

            var responseJson = await response.Content.ReadAsStringAsync();
            using var jsonDoc = JsonDocument.Parse(responseJson);

            string? textResult = null;
            try
            {
                textResult = jsonDoc.RootElement
                    .GetProperty("candidates")[0]
                    .GetProperty("content")
                    .GetProperty("parts")[0]
                    .GetProperty("text").GetString();
            }
            catch { }

            if (string.IsNullOrWhiteSpace(textResult)) return subtitles;

            var cleanJson = CleanJsonBlock(textResult);
            if (cleanJson == "[]") return subtitles;

            var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
            var dtoList = JsonSerializer.Deserialize<List<GeminiSubtitleDto>>(cleanJson, options);

            if (dtoList != null)
            {
                int idx = 1;
                foreach (var dto in dtoList)
                {
                    if (string.IsNullOrWhiteSpace(dto.Text)) continue;
                    TimeSpan.TryParse(dto.StartTime?.Replace(',', '.'), out var st);
                    TimeSpan.TryParse(dto.EndTime?.Replace(',', '.'), out var et);
                    if (et <= st) et = st.Add(TimeSpan.FromSeconds(3));

                    subtitles.Add(new Subtitle
                    {
                        MediaId = mediaId,
                        Index = idx++,
                        StartTime = st,
                        EndTime = et,
                        Text = dto.Text.Trim(),
                        CreatedAt = DateTime.UtcNow
                    });
                }
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Error transcribing YouTube video {youtubeVideoId}: {ex.Message}");
        }

        return subtitles;
    }

    private static string CleanJsonBlock(string raw)
    {
        var clean = raw.Trim();
        if (clean.StartsWith("```json")) clean = clean.Substring(7);
        else if (clean.StartsWith("```")) clean = clean.Substring(3);
        if (clean.EndsWith("```")) clean = clean.Substring(0, clean.Length - 3);
        return clean.Trim();
    }
}

