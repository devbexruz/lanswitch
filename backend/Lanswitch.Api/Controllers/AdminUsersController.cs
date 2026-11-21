using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Lanswitch.Domain.Entities;
using Lanswitch.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Telegram.Bot;
using Telegram.Bot.Types.Enums;

namespace Lanswitch.Api.Controllers;

/// <summary>
/// Admin panel: foydalanuvchilarni bloklash, blokdan chiqarish va butunlay o'chirish.
/// </summary>
[ApiController]
[Authorize]
[Route("api/admin/users")]
public class AdminUsersController : ControllerBase
{
    /// <summary>O'chirishni tasdiqlash uchun admin aynan shu so'zni yozishi shart.</summary>
    public const string DeleteConfirmWord = "O'CHIRISH";

    private readonly AppDbContext _context;
    private readonly ITelegramBotClient _botClient;
    private readonly ILogger<AdminUsersController> _logger;

    public AdminUsersController(AppDbContext context, ITelegramBotClient botClient, ILogger<AdminUsersController> logger)
    {
        _context = context;
        _botClient = botClient;
        _logger = logger;
    }

    public class BlockUserRequest
    {
        public string? Reason { get; set; }
        public bool NotifyUser { get; set; } = true;
    }

    public class DeleteUserRequest
    {
        public string? ConfirmText { get; set; }
    }

    private async Task<User?> GetAdminAsync()
    {
        var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? User.FindFirst("id")?.Value
                    ?? User.FindFirst("sub")?.Value;
        if (!long.TryParse(claim, out var id)) return null;
        var admin = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id);
        return admin != null && admin.IsAdmin ? admin : null;
    }

    private static string Html(string? s) =>
        System.Net.WebUtility.HtmlEncode(s ?? string.Empty);

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        if (await GetAdminAsync() == null) return Forbid();

        var users = await _context.Users.AsNoTracking()
            .OrderByDescending(u => u.CreatedAt)
            .Select(u => new
            {
                u.Id,
                u.FullName,
                u.Username,
                u.TelegramId,
                u.Role,
                u.IsAdmin,
                u.Balance,
                u.CreatedAt,
                u.IsBlocked,
                u.BlockReason,
                u.BlockedAt,
                u.BlockedBy,
                OwnedGroupsCount = u.OwnedGroups.Count()
            })
            .ToListAsync();

        return Ok(users);
    }

    [HttpPost("{id:long}/block")]
    public async Task<IActionResult> Block(long id, [FromBody] BlockUserRequest req)
    {
        var admin = await GetAdminAsync();
        if (admin == null) return Forbid();

        var reason = req.Reason?.Trim();
        if (string.IsNullOrWhiteSpace(reason) || reason.Length < 3)
            return BadRequest(new { message = "Bloklash sababini yozing (kamida 3 ta belgi)." });
        if (reason.Length > 500)
            return BadRequest(new { message = "Sabab 500 belgidan oshmasligi kerak." });

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user == null) return NotFound(new { message = "Foydalanuvchi topilmadi." });
        if (user.Id == admin.Id) return BadRequest(new { message = "O'zingizni bloklay olmaysiz." });
        if (user.IsAdmin) return BadRequest(new { message = "Administratorni bloklab bo'lmaydi." });

        user.IsBlocked = true;
        user.BlockReason = reason;
        user.BlockedAt = DateTime.UtcNow;
        user.BlockedBy = admin.FullName;
        user.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        if (req.NotifyUser && long.TryParse(user.TelegramId, out var chatId) && chatId > 0)
        {
            try
            {
                await _botClient.SendMessage(chatId,
                    "⛔️ <b>Hisobingiz bloklandi</b>\n\n" +
                    $"<b>Sabab:</b> {Html(reason)}\n\n" +
                    "Agar bu xato deb hisoblasangiz, administrator bilan bog'laning.",
                    parseMode: ParseMode.Html);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Blok xabarini yuborib bo'lmadi (user {UserId})", user.Id);
            }
        }

        return Ok(new { message = "Foydalanuvchi bloklandi.", user.Id, user.IsBlocked, user.BlockReason, user.BlockedAt, user.BlockedBy });
    }

    [HttpPost("{id:long}/unblock")]
    public async Task<IActionResult> Unblock(long id)
    {
        if (await GetAdminAsync() == null) return Forbid();

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == id);
        if (user == null) return NotFound(new { message = "Foydalanuvchi topilmadi." });

        user.IsBlocked = false;
        user.BlockReason = null;
        user.BlockedAt = null;
        user.BlockedBy = null;
        user.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        if (long.TryParse(user.TelegramId, out var chatId) && chatId > 0)
        {
            try
            {
                await _botClient.SendMessage(chatId,
                    "✅ <b>Hisobingiz blokdan chiqarildi.</b>\n\nLanswitch'dan yana to'liq foydalanishingiz mumkin.",
                    parseMode: ParseMode.Html);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Blokdan chiqarish xabarini yuborib bo'lmadi (user {UserId})", user.Id);
            }
        }

        return Ok(new { message = "Foydalanuvchi blokdan chiqarildi.", user.Id, user.IsBlocked });
    }

    /// <summary>
    /// Foydalanuvchini va unga tegishli BARCHA ma'lumotlarni qaytarib bo'lmaydigan tarzda o'chiradi.
    /// Ustoz bo'lsa — uning guruhlari, vazifalari va lug'at to'plamlari ham o'chadi.
    /// </summary>
    [HttpDelete("{id:long}")]
    public async Task<IActionResult> Delete(long id, [FromBody] DeleteUserRequest req)
    {
        var admin = await GetAdminAsync();
        if (admin == null) return Forbid();

        if (!string.Equals(req.ConfirmText?.Trim(), DeleteConfirmWord, StringComparison.Ordinal))
            return BadRequest(new { message = $"Tasdiqlash uchun \"{DeleteConfirmWord}\" so'zini yozing." });

        var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id);
        if (user == null) return NotFound(new { message = "Foydalanuvchi topilmadi." });
        if (user.Id == admin.Id) return BadRequest(new { message = "O'zingizni o'chira olmaysiz." });
        if (user.IsAdmin) return BadRequest(new { message = "Administratorni o'chirib bo'lmaydi." });

        await using var tx = await _context.Database.BeginTransactionAsync();
        try
        {
            // Tartib muhim: FK "Restrict"/"NoAction" bo'lgan bog'lanishlar avval tozalanadi,
            // qolganlari (Cascade) Users o'chirilganda avtomatik o'chadi.
            var sql = new[]
            {
                // 1) Ustozga tegishli guruhlar bilan bog'liq, FK'siz jadvallar
                @"UPDATE ""CustomVocabularyCollections"" SET ""TargetGroupId"" = NULL
                  WHERE ""TargetGroupId"" IN (SELECT ""Id"" FROM ""TelegramGroups"" WHERE ""OwnerId"" = {0})",
                @"DELETE FROM ""AiHomeworkDrafts"" WHERE ""GroupId"" IN (SELECT ""Id"" FROM ""TelegramGroups"" WHERE ""OwnerId"" = {0})",
                @"DELETE FROM ""TeacherHomeworkContexts"" WHERE ""GroupId"" IN (SELECT ""Id"" FROM ""TelegramGroups"" WHERE ""OwnerId"" = {0})",
                @"DELETE FROM ""GroupMessageContexts"" WHERE ""GroupId"" IN (SELECT ""Id"" FROM ""TelegramGroups"" WHERE ""OwnerId"" = {0})",

                // 2) Guruhlar (a'zolar, adminlar, vazifalar va topshiriqlar cascade bilan o'chadi)
                @"DELETE FROM ""TelegramGroups"" WHERE ""OwnerId"" = {0}",

                // 3) Boshqa guruhlarda shu foydalanuvchi yaratgan vazifalar
                @"DELETE FROM ""Assignments"" WHERE ""CreatorId"" = {0}",

                // 4) Ustozning lug'at to'plamlari
                @"UPDATE ""AssignmentItems"" SET ""TargetCustomCollectionId"" = NULL
                  WHERE ""TargetCustomCollectionId"" IN (SELECT ""Id"" FROM ""CustomVocabularyCollections"" WHERE ""TeacherId"" = {0})",
                @"DELETE FROM ""CustomVocabularyWords""
                  WHERE ""CollectionId"" IN (SELECT ""Id"" FROM ""CustomVocabularyCollections"" WHERE ""TeacherId"" = {0})",
                @"DELETE FROM ""CustomVocabularyCollections"" WHERE ""TeacherId"" = {0}",

                // 5) FK'siz shaxsiy ma'lumotlar
                @"DELETE FROM ""AiHomeworkDrafts"" WHERE ""TeacherId"" = {0}",
                @"DELETE FROM ""TeacherHomeworkContexts"" WHERE ""TeacherId"" = {0}",
                @"DELETE FROM ""MediaLikes"" WHERE ""UserId"" = {0}",

                // 6) Boshqalarning javob-izohlari o'chib ketmasligi uchun ularni ildizga ko'taramiz
                @"UPDATE ""Comments"" SET ""ParentCommentId"" = NULL
                  WHERE ""UserId"" <> {0} AND ""ParentCommentId"" IN (SELECT ""Id"" FROM ""Comments"" WHERE ""UserId"" = {0})",
                @"DELETE FROM ""Comments"" WHERE ""UserId"" = {0}",

                // 7) Foydalanuvchining o'zi (qolgan bog'lanishlar Cascade / SetNull)
                @"DELETE FROM ""Users"" WHERE ""Id"" = {0}"
            };

            foreach (var statement in sql)
            {
                await _context.Database.ExecuteSqlRawAsync(statement, id);
            }

            await tx.CommitAsync();
        }
        catch (Exception ex)
        {
            await tx.RollbackAsync();
            _logger.LogError(ex, "Foydalanuvchini o'chirishda xatolik (user {UserId})", id);
            return StatusCode(500, new { message = "O'chirishda xatolik yuz berdi. Hech narsa o'zgarmadi.", detail = ex.Message });
        }

        _logger.LogWarning("🗑 Admin {AdminId} ({AdminName}) foydalanuvchi #{UserId} ({UserName}) ni butunlay o'chirdi",
            admin.Id, admin.FullName, user.Id, user.FullName);

        return Ok(new { message = $"\"{user.FullName}\" va unga tegishli barcha ma'lumotlar butunlay o'chirildi." });
    }
}
