using Lanswitch.Domain.Entities;
using Lanswitch.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Telegram.Bot;
using Telegram.Bot.Types.Enums;
using Telegram.Bot.Types.ReplyMarkups;

namespace Lanswitch.Api.Controllers;

[Route("api/[controller]")]
[ApiController]
public class CommentController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly ITelegramBotClient _botClient;
    private readonly IConfiguration _configuration;

    public CommentController(AppDbContext context, ITelegramBotClient botClient, IConfiguration configuration)
    {
        _context = context;
        _botClient = botClient;
        _configuration = configuration;
    }

    [HttpGet("media/{mediaId}")]
    public async Task<IActionResult> GetMediaComments(long mediaId, [FromQuery] long? userId = null)
    {
        long? currentUserId = userId;
        if (!currentUserId.HasValue || currentUserId.Value <= 0)
        {
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (long.TryParse(userIdStr, out var parsedId))
            {
                currentUserId = parsedId;
            }
        }

        var comments = await _context.Comments
            .Include(c => c.User)
            .Include(c => c.Likes)
            .Include(c => c.Replies)
                .ThenInclude(r => r.User)
            .Include(c => c.Replies)
                .ThenInclude(r => r.Likes)
            .Where(c => c.MediaId == mediaId && c.ParentCommentId == null)
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();

        var result = comments.Select(c => {
            var myReaction = currentUserId.HasValue
                ? c.Likes.FirstOrDefault(l => l.UserId == currentUserId.Value)
                : null;

            return new {
                c.Id,
                c.Text,
                c.CreatedAt,
                LikesCount = c.Likes.Count(l => !l.IsDislike),
                DislikesCount = c.Likes.Count(l => l.IsDislike),
                UserReaction = myReaction == null ? null : (myReaction.IsDislike ? "dislike" : "like"),
                User = new {
                    c.User?.Id,
                    c.User?.FullName,
                    c.User?.ProfileImage,
                    c.User?.AvatarUrl,
                    c.User?.Role,
                    c.User?.IsAdmin
                },
                Replies = c.Replies.Select(r => {
                    var myReplyReaction = currentUserId.HasValue
                        ? r.Likes.FirstOrDefault(l => l.UserId == currentUserId.Value)
                        : null;

                    return new {
                        r.Id,
                        r.Text,
                        r.CreatedAt,
                        r.ParentCommentId,
                        LikesCount = r.Likes.Count(l => !l.IsDislike),
                        DislikesCount = r.Likes.Count(l => l.IsDislike),
                        UserReaction = myReplyReaction == null ? null : (myReplyReaction.IsDislike ? "dislike" : "like"),
                        User = new {
                            r.User?.Id,
                            r.User?.FullName,
                            r.User?.ProfileImage,
                            r.User?.AvatarUrl,
                            r.User?.Role,
                            r.User?.IsAdmin
                        }
                    };
                }).OrderBy(r => r.CreatedAt).ToList()
            };
        });

        return Ok(result);
    }

    [HttpPost]
    public async Task<IActionResult> AddComment([FromBody] AddCommentRequest request)
    {
        long userId = request.UserId;
        var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (long.TryParse(userIdStr, out var parsedId))
        {
            userId = parsedId;
        }

        if (userId <= 0) userId = 1; // Default fallback for guests

        // 1. Resolve target comment and actual parent thread comment
        Comment? targetComment = null;
        long? actualParentCommentId = null;

        if (request.ReplyToCommentId.HasValue && request.ReplyToCommentId.Value > 0)
        {
            targetComment = await _context.Comments
                .Include(c => c.User)
                .Include(c => c.Media)
                .FirstOrDefaultAsync(c => c.Id == request.ReplyToCommentId.Value);
        }

        if (targetComment == null && request.ParentCommentId.HasValue && request.ParentCommentId.Value > 0)
        {
            targetComment = await _context.Comments
                .Include(c => c.User)
                .Include(c => c.Media)
                .FirstOrDefaultAsync(c => c.Id == request.ParentCommentId.Value);
        }

        if (targetComment != null)
        {
            // If targetComment is already a reply, its ParentCommentId is the root thread.
            // If targetComment is root, targetComment.Id is the root thread.
            actualParentCommentId = targetComment.ParentCommentId ?? targetComment.Id;
        }
        else
        {
            actualParentCommentId = request.ParentCommentId;
        }

        var comment = new Comment
        {
            MediaId = request.MediaId,
            UserId = userId,
            Text = request.Text.Trim(),
            ParentCommentId = actualParentCommentId,
            CreatedAt = DateTime.UtcNow
        };

        _context.Comments.Add(comment);
        await _context.SaveChangesAsync();

        var createdComment = await _context.Comments
            .Include(c => c.User)
            .FirstOrDefaultAsync(c => c.Id == comment.Id);

        // 2. Telegram Bot orqali bildirishnoma yuborish
        if (targetComment != null && targetComment.UserId != userId)
        {
            var senderUser = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId);
            string senderName = senderUser?.FullName ?? "Foydalanuvchi";
            string mediaTitle = targetComment.Media?.Title ?? "";
            if (string.IsNullOrWhiteSpace(mediaTitle))
            {
                var m = await _context.Medias.AsNoTracking().FirstOrDefaultAsync(x => x.Id == request.MediaId);
                mediaTitle = m?.Title ?? "Video";
            }

            try
            {
                await SendCommentReplyNotificationAsync(targetComment, comment.Text, senderName, mediaTitle, request.MediaId, isThreadUpdate: false);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[CommentController] Telegram notification error: {ex.Message}");
            }

            // Agar javobga javob yozilgan bo'lsa va root sharh muallifi boshqa inson bo'lsa, uni ham xabardor qilish
            if (actualParentCommentId.HasValue && actualParentCommentId.Value != targetComment.Id)
            {
                var rootComment = await _context.Comments
                    .Include(c => c.User)
                    .FirstOrDefaultAsync(c => c.Id == actualParentCommentId.Value);

                if (rootComment?.User != null && rootComment.UserId != userId && rootComment.UserId != targetComment.UserId)
                {
                    try
                    {
                        await SendCommentReplyNotificationAsync(rootComment, comment.Text, senderName, mediaTitle, request.MediaId, isThreadUpdate: true);
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"[CommentController] Root thread Telegram notification error: {ex.Message}");
                    }
                }
            }
        }

        return Ok(new {
            createdComment?.Id,
            createdComment?.Text,
            createdComment?.CreatedAt,
            createdComment?.ParentCommentId,
            LikesCount = 0,
            DislikesCount = 0,
            UserReaction = (string?)null,
            User = new {
                createdComment?.User?.Id,
                createdComment?.User?.FullName,
                createdComment?.User?.ProfileImage,
                createdComment?.User?.AvatarUrl,
                createdComment?.User?.Role,
                createdComment?.User?.IsAdmin
            },
            Replies = new object[] { }
        });
    }

    private async Task SendCommentReplyNotificationAsync(
        Comment targetComment, 
        string replyText, 
        string senderName, 
        string mediaTitle, 
        long mediaId, 
        bool isThreadUpdate = false)
    {
        var targetUser = targetComment.User;
        if (targetUser == null || string.IsNullOrWhiteSpace(targetUser.TelegramId))
            return;

        if (!long.TryParse(targetUser.TelegramId, out var targetChatId))
            return;

        string frontendHost = _configuration.GetValue<string>("Frontend:Host", "lanswitch.developerlogic.uz");
        var playerUrl = $"https://{frontendHost}/player/{mediaId}?telegram_id={targetUser.TelegramId}";

        string safeSender = System.Net.WebUtility.HtmlEncode(senderName);
        string safeMedia = System.Net.WebUtility.HtmlEncode(mediaTitle);
        string safeText = System.Net.WebUtility.HtmlEncode(replyText.Trim());
        if (safeText.Length > 250) safeText = safeText[..250] + "...";

        string targetType = isThreadUpdate 
            ? "muhokamadagi sharhingizga" 
            : (targetComment.ParentCommentId.HasValue ? "javobingizga" : "fikringizga");

        var messageText = $"💬 <b>Sizning {targetType} yangi javob yozildi!</b>\n\n" +
                          $"🎬 <b>Kino/Dars:</b> {safeMedia}\n" +
                          $"👤 <b>Muallif:</b> {safeSender}\n\n" +
                          $"📝 <b>Javob matni:</b>\n<i>\"{safeText}\"</i>\n\n" +
                          $"<i>Javobni to'liq ko'rish uchun quyidagi tugmani bosing:</i>";

        var notifyKb = new InlineKeyboardMarkup(new[]
        {
            new[]
            {
                InlineKeyboardButton.WithWebApp("🎬 Javobni ko'rish", new Telegram.Bot.Types.WebAppInfo { Url = playerUrl })
            }
        });

        await _botClient.SendMessage(
            chatId: targetChatId,
            text: messageText,
            parseMode: ParseMode.Html,
            replyMarkup: notifyKb
        );
    }

    [HttpPost("{id}/like")]
    public async Task<IActionResult> ToggleLike(long id, [FromBody] ReactionRequest? request)
    {
        return await HandleReaction(id, request?.UserId, isDislike: false);
    }

    [HttpPost("{id}/dislike")]
    public async Task<IActionResult> ToggleDislike(long id, [FromBody] ReactionRequest? request)
    {
        return await HandleReaction(id, request?.UserId, isDislike: true);
    }

    [HttpPost("{id}/react")]
    public async Task<IActionResult> React(long id, [FromBody] ReactRequest request)
    {
        bool isDislike = string.Equals(request.Reaction, "dislike", StringComparison.OrdinalIgnoreCase);
        return await HandleReaction(id, request.UserId, isDislike);
    }

    private async Task<IActionResult> HandleReaction(long commentId, long? requestUserId, bool isDislike)
    {
        long userId = requestUserId ?? 0;
        var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (long.TryParse(userIdStr, out var parsedId))
        {
            userId = parsedId;
        }

        if (userId <= 0) userId = 1;

        var existingReaction = await _context.CommentLikes
            .FirstOrDefaultAsync(cl => cl.CommentId == commentId && cl.UserId == userId);

        if (existingReaction != null)
        {
            if (existingReaction.IsDislike == isDislike)
            {
                // Clicking the same active reaction toggles it off
                _context.CommentLikes.Remove(existingReaction);
            }
            else
            {
                // Clicking opposite reaction switches it
                existingReaction.IsDislike = isDislike;
                existingReaction.UpdatedAt = DateTime.UtcNow;
            }
        }
        else
        {
            // Adding fresh reaction
            _context.CommentLikes.Add(new CommentLike
            {
                CommentId = commentId,
                UserId = userId,
                IsDislike = isDislike,
                CreatedAt = DateTime.UtcNow
            });
        }

        await _context.SaveChangesAsync();

        var likesCount = await _context.CommentLikes.CountAsync(cl => cl.CommentId == commentId && !cl.IsDislike);
        var dislikesCount = await _context.CommentLikes.CountAsync(cl => cl.CommentId == commentId && cl.IsDislike);
        var currentReaction = await _context.CommentLikes.FirstOrDefaultAsync(cl => cl.CommentId == commentId && cl.UserId == userId);
        string? userReaction = currentReaction == null ? null : (currentReaction.IsDislike ? "dislike" : "like");

        return Ok(new {
            commentId,
            likesCount,
            dislikesCount,
            userReaction,
            liked = userReaction == "like",
            disliked = userReaction == "dislike"
        });
    }
}

public class AddCommentRequest
{
    public long UserId { get; set; }
    public long MediaId { get; set; }
    public string Text { get; set; } = null!;
    public long? ParentCommentId { get; set; }
    public long? ReplyToCommentId { get; set; }
}

public class ReactionRequest
{
    public long UserId { get; set; }
}

public class ReactRequest
{
    public long UserId { get; set; }
    public string Reaction { get; set; } = "like"; // "like" or "dislike"
}
