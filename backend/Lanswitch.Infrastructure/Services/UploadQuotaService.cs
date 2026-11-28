using System;
using System.Linq;
using System.Threading.Tasks;
using Lanswitch.Application.Interfaces;
using Lanswitch.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Lanswitch.Infrastructure.Services;

public class UploadQuotaService : IUploadQuotaService
{
    private readonly AppDbContext _db;

    public UploadQuotaService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<UploadQuotaStatusDto> GetUserQuotaStatusAsync(long userId)
    {
        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId);

        bool isPremiumActive = user != null && (user.IsAdmin || (user.IsPremium && (!user.PremiumExpiresAt.HasValue || user.PremiumExpiresAt.Value > DateTime.UtcNow)));

        var now = DateTime.UtcNow;
        var todayStart = new DateTime(now.Year, now.Month, now.Day, 0, 0, 0, DateTimeKind.Utc);
        var monthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);

        int dailyUsed = 0;
        int monthlyUsed = 0;

        if (userId > 0)
        {
            dailyUsed = await _db.Medias.CountAsync(m =>
                m.CreatorUserId == userId &&
                m.SourceType == "Upload" &&
                m.CreatedAt >= todayStart);

            monthlyUsed = await _db.Medias.CountAsync(m =>
                m.CreatorUserId == userId &&
                m.SourceType == "Upload" &&
                m.CreatedAt >= monthStart);
        }

        if (user?.IsAdmin == true)
        {
            return new UploadQuotaStatusDto
            {
                UserId = userId,
                IsPremium = true,
                PlanName = "Admin Unlimited",
                PremiumPlanType = "Admin",
                DailyUploadsUsed = dailyUsed,
                MaxDailyUploads = 999,
                MonthlyUploadsUsed = monthlyUsed,
                MaxMonthlyUploads = 9999,
                MaxDurationMinutes = 600,
                MaxFileSizeMb = 2048
            };
        }

        return new UploadQuotaStatusDto
        {
            UserId = userId,
            IsPremium = isPremiumActive,
            PlanName = isPremiumActive
                ? (user?.PremiumPlanType == "Yearly_29000" ? "Creator Premium (Yillik - 29,000 so'm/oy)" : "Creator Premium (Oylik - 44,000 so'm)")
                : "Bepul (Free)",
            PremiumPlanType = user?.PremiumPlanType,
            PremiumExpiresAt = user?.PremiumExpiresAt,
            DailyUploadsUsed = dailyUsed,
            MaxDailyUploads = isPremiumActive ? 5 : 1,
            MonthlyUploadsUsed = monthlyUsed,
            MaxMonthlyUploads = isPremiumActive ? 60 : 5,
            MaxDurationMinutes = isPremiumActive ? 240 : 30,
            MaxFileSizeMb = isPremiumActive ? 1024 : 500
        };
    }

    public async Task<QuotaValidationResult> ValidateVideoUploadAsync(long userId, long? fileSizeBytes = null, int? durationSeconds = null)
    {
        var status = await GetUserQuotaStatusAsync(userId);

        if (status.DailyUploadsUsed >= status.MaxDailyUploads)
        {
            var upgradeHint = status.IsPremium
                ? "Ertaga yana yuklashingiz mumkin."
                : "Creator Premium tarifiga o'tib kuniga 5 tagacha (oyda 60 ta, 1GB gacha) video yuklashingiz mumkin (Yillik: 29,000 so'm/oy yoki 1 oy: 44,000 so'm).";

            return new QuotaValidationResult
            {
                IsAllowed = false,
                ErrorCode = "DAILY_LIMIT_REACHED",
                ErrorMessage = $"Kunlik video yuklash limiti tugadi ({status.DailyUploadsUsed}/{status.MaxDailyUploads} ta). {upgradeHint}",
                QuotaStatus = status
            };
        }

        if (status.MonthlyUploadsUsed >= status.MaxMonthlyUploads)
        {
            var upgradeHint = status.IsPremium
                ? "Oylik 60 ta video limitingiz to'ldi."
                : "Bepul tarifda oyda maksimum 5 ta video yuklash mumkin. Creator Premium bilan oyda 60 tagacha video yuklang!";

            return new QuotaValidationResult
            {
                IsAllowed = false,
                ErrorCode = "MONTHLY_LIMIT_REACHED",
                ErrorMessage = $"Oylik video yuklash limiti tugadi ({status.MonthlyUploadsUsed}/{status.MaxMonthlyUploads} ta). {upgradeHint}",
                QuotaStatus = status
            };
        }

        if (fileSizeBytes.HasValue && fileSizeBytes.Value > status.MaxFileSizeBytes)
        {
            var actualMb = Math.Round(fileSizeBytes.Value / (1024.0 * 1024.0), 1);
            return new QuotaValidationResult
            {
                IsAllowed = false,
                ErrorCode = "FILE_SIZE_EXCEEDED",
                ErrorMessage = $"Video hajmi ({actualMb} MB) ruxsat etilgan limitdan ({status.MaxFileSizeMb} MB) katta. {(status.IsPremium ? "" : "Creator Premium bilan 1 GB (1024 MB) gacha video yuklash mumkin!")}",
                QuotaStatus = status
            };
        }

        if (durationSeconds.HasValue && durationSeconds.Value > status.MaxDurationMinutes * 60)
        {
            var actualMin = Math.Round(durationSeconds.Value / 60.0, 1);
            return new QuotaValidationResult
            {
                IsAllowed = false,
                ErrorCode = "DURATION_EXCEEDED",
                ErrorMessage = $"Video davomiyligi ({actualMin} minut) ruxsat etilgan limitdan ({status.MaxDurationMinutes} minut) oshib ketdi.",
                QuotaStatus = status
            };
        }

        return new QuotaValidationResult
        {
            IsAllowed = true,
            QuotaStatus = status
        };
    }
}
