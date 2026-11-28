using System.Collections.Generic;
using System.Threading.Tasks;

namespace Lanswitch.Application.Interfaces;

public interface IPopularityScoringService
{
    Task RecordWatchActivityAsync(long mediaId, long? userId, int watchedSecondsDelta, double retentionRatio, bool isNewView = false);
    Task RecordWordLookupAsync(long mediaId, long? userId = null);
    Task RecordLikeActivityAsync(long mediaId, long? userId, int likeDelta);
    Task RecalculateMediaScoresAsync(long mediaId);
    Task AttachTagsToMediaAsync(long mediaId, List<string> tagNames, long? languageId = null, bool isAiGenerated = false);
    Task EnqueueMediaEmbeddingJobsAsync(long mediaId, bool includeSubtitles = false);
}
