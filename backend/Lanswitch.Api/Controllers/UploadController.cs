using System;
using System.IO;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Lanswitch.Application.Interfaces;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Lanswitch.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UploadController : ControllerBase
{
    private readonly ICloudStorageService _cloudStorageService;
    private readonly IMTProtoClient _mtProtoClient;
    private readonly IUploadQuotaService _quotaService;

    public UploadController(
        ICloudStorageService cloudStorageService,
        IMTProtoClient mtProtoClient,
        IUploadQuotaService quotaService)
    {
        _cloudStorageService = cloudStorageService;
        _mtProtoClient = mtProtoClient;
        _quotaService = quotaService;
    }

    private long? GetCurrentUserId()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? User.FindFirst("sub")?.Value;
        if (long.TryParse(claim, out var id)) return id;
        if (Request.Headers.TryGetValue("X-User-Id", out var hVal) && long.TryParse(hVal, out var hId)) return hId;
        return null;
    }

    [HttpPost("image")]
    public async Task<IActionResult> UploadImage(IFormFile file)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest("File is empty or not provided.");
        }

        var allowedContentTypes = new[] { "image/jpeg", "image/png", "image/gif", "image/webp" };
        if (!allowedContentTypes.Contains(file.ContentType))
        {
            return BadRequest("Invalid file type. Only JPEG, PNG, GIF, and WEBP are allowed.");
        }

        var fileName = $"{Guid.NewGuid()}{Path.GetExtension(file.FileName)}";

        using var memoryStream = new MemoryStream();
        await file.CopyToAsync(memoryStream);
        memoryStream.Position = 0;

        var url = await _cloudStorageService.UploadImageAsync(fileName, memoryStream, file.ContentType);

        return Ok(new { url });
    }

    [HttpPost("video")]
    [RequestSizeLimit(1_100_000_000)] // Up to 1GB for Creator Premium (Free is capped at 500MB by UploadQuotaService)
    [RequestFormLimits(MultipartBodyLengthLimit = 1_100_000_000)]
    public async Task<IActionResult> UploadVideo(IFormFile file, [FromQuery] int? durationSeconds = null)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest("Fayl bo'sh yoki ko'rsatilmagan.");
        }

        var allowedExtensions = new[] { ".mp4", ".mov", ".mkv", ".webm", ".avi" };
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!allowedExtensions.Contains(ext))
        {
            return BadRequest("Faqat MP4, MOV, MKV, WEBM video formatlari qabul qilinadi.");
        }

        var userId = GetCurrentUserId();
        if (userId.HasValue && userId.Value > 0)
        {
            var validation = await _quotaService.ValidateVideoUploadAsync(userId.Value, file.Length, durationSeconds);
            if (!validation.IsAllowed)
            {
                return StatusCode(429, new
                {
                    code = validation.ErrorCode,
                    message = validation.ErrorMessage,
                    quota = validation.QuotaStatus
                });
            }
        }

        var fileName = $"{Guid.NewGuid()}{ext}";

        using var stream = file.OpenReadStream();
        var videoUrl = await _cloudStorageService.UploadVideoAsync(fileName, stream);

        return Ok(new { url = videoUrl, fileSizeBytes = file.Length });
    }

    [HttpPost("process-telegram-video")]
    public async Task<IActionResult> ProcessTelegramVideo([FromQuery] int messageId)
    {
        if (messageId <= 0)
        {
            return BadRequest("Invalid messageId.");
        }

        try
        {
            await _mtProtoClient.LoginBotIfNeededAsync();

            var tempFilePath = Path.GetTempFileName();
            try
            {
                using (var fileStream = new FileStream(tempFilePath, FileMode.Create, FileAccess.Write, FileShare.None))
                {
                    await _mtProtoClient.DownloadMessageMediaAsync(messageId, fileStream);
                }

                var fileName = $"{Guid.NewGuid()}.mp4";

                using (var readStream = new FileStream(tempFilePath, FileMode.Open, FileAccess.Read, FileShare.Read))
                {
                    var videoUrl = await _cloudStorageService.UploadVideoAsync(fileName, readStream);
                    return Ok(new { videoUrl });
                }
            }
            finally
            {
                if (System.IO.File.Exists(tempFilePath))
                {
                    System.IO.File.Delete(tempFilePath);
                }
            }
        }
        catch (Exception ex)
        {
            return StatusCode(500, $"An error occurred while processing the video: {ex.Message}");
        }
    }
}
