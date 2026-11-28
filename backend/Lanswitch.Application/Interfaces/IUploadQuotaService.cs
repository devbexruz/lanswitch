using System;
using System.Threading.Tasks;

namespace Lanswitch.Application.Interfaces;

public class UploadQuotaStatusDto
{
    public long UserId { get; set; }
    public bool IsPremium { get; set; }
    public string PlanName { get; set; } = "Free";
    public string? PremiumPlanType { get; set; }
    public DateTime? PremiumExpiresAt { get; set; }

    public int DailyUploadsUsed { get; set; }
    public int MaxDailyUploads { get; set; } // Free: 1, Premium: 5
    public int MonthlyUploadsUsed { get; set; }
    public int MaxMonthlyUploads { get; set; } // Free: 5, Premium: 60

    public int MaxDurationMinutes { get; set; } // Free: 30, Premium: 240
    public int MaxFileSizeMb { get; set; } // Free: 500, Premium: 1024 (1GB)
    public long MaxFileSizeBytes => (long)MaxFileSizeMb * 1024 * 1024;

    public bool CanUploadToday => DailyUploadsUsed < MaxDailyUploads && MonthlyUploadsUsed < MaxMonthlyUploads;
}

public class QuotaValidationResult
{
    public bool IsAllowed { get; set; }
    public string? ErrorCode { get; set; }
    public string? ErrorMessage { get; set; }
    public UploadQuotaStatusDto? QuotaStatus { get; set; }
}

public interface IUploadQuotaService
{
    Task<UploadQuotaStatusDto> GetUserQuotaStatusAsync(long userId);
    Task<QuotaValidationResult> ValidateVideoUploadAsync(long userId, long? fileSizeBytes = null, int? durationSeconds = null);
}
