using System;
using System.Threading.Tasks;
using Lanswitch.Application.Interfaces;
using Lanswitch.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Lanswitch.Api.Controllers;

[ApiController]
[Route("api/users")]
public class UserController : ControllerBase
{
    private readonly IUserAppService _userService;

    public UserController(IUserAppService userService)
    {
        _userService = userService;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] User user)
    {
        var created = await _userService.CreateUserAsync(user);
        return Ok(created);
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var users = await _userService.GetAllUsersAsync();
        return Ok(users);
    }

    [HttpGet("by-telegram/{telegramId}")]
    public async Task<IActionResult> GetByTelegramId(string telegramId)
    {
        var user = await _userService.GetByTelegramIdAsync(telegramId);
        if (user == null)
        {
            return NotFound(new { message = "Foydalanuvchi topilmadi" });
        }

        return Ok(new
        {
            user.Id,
            user.FullName,
            user.Username,
            user.Bio,
            user.TelegramId,
            user.ProfileImage,
            user.AvatarUrl,
            user.NativeLanguageId,
            user.Role,
            user.IsAdmin,
            user.IsPremium,
            user.PremiumPlanType,
            user.PremiumExpiresAt,
            user.SubscribersCount,
            user.FollowingCount,
            user.CreatedAt
        });
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> GetMe()
    {
        var userIdString = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userIdString) || !long.TryParse(userIdString, out var userId))
        {
            return Unauthorized(new { message = "Tasdiqlanmagan foydalanuvchi" });
        }

        var user = await _userService.GetUserByIdAsync(userId);
        if (user == null)
        {
            return NotFound(new { message = "Foydalanuvchi topilmadi" });
        }

        return Ok(new
        {
            user.Id,
            user.FullName,
            user.Username,
            user.Bio,
            user.TelegramId,
            user.ProfileImage,
            user.AvatarUrl,
            user.NativeLanguageId,
            user.Role,
            user.IsAdmin,
            user.IsPremium,
            user.PremiumPlanType,
            user.PremiumExpiresAt,
            user.SubscribersCount,
            user.FollowingCount,
            user.CreatedAt
        });
    }

    [HttpPut("me")]
    [Authorize]
    public async Task<IActionResult> UpdateMe([FromBody] UpdateProfileRequest req)
    {
        var userIdString = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userIdString) || !long.TryParse(userIdString, out var userId))
        {
            return Unauthorized();
        }

        var user = await _userService.GetUserByIdAsync(userId);
        if (user == null) return NotFound();

        if (!string.IsNullOrEmpty(req.FullName))
        {
            user.FullName = req.FullName.Trim();
        }
        if (req.Bio != null)
        {
            user.Bio = req.Bio.Trim();
        }

        await _userService.UpdateUserAsync(user);

        return Ok(new
        {
            user.Id,
            user.FullName,
            user.Username,
            user.Bio,
            user.TelegramId,
            user.ProfileImage,
            user.AvatarUrl,
            user.NativeLanguageId,
            user.Role,
            user.IsAdmin,
            user.IsPremium,
            user.SubscribersCount,
            user.FollowingCount
        });
    }
}

public class UpdateProfileRequest
{
    public string? FullName { get; set; }
    public string? Bio { get; set; }
}