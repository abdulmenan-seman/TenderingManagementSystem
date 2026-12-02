namespace TmsApi.Api.Controllers.V1;

using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TmsApi.Domain.Entities;
using TmsApi.Infrastructure.Identity;
using TmsApi.Infrastructure.Persistence;

[ApiController]
[Route("api/v1/users")]
[Authorize(Policy = "RequireAdminRole")]
public class UsersController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly TmsDbContext _dbContext;

    public UsersController(UserManager<ApplicationUser> userManager, TmsDbContext dbContext)
    {
        _userManager = userManager;
        _dbContext = dbContext;
    }

    [HttpGet("overview")]
    public async Task<IActionResult> GetSystemOverview(CancellationToken ct)
    {
        var allUsers = await _userManager.Users
            .AsNoTracking()
            .Where(u => !u.IsDeleted)
            .ToListAsync(ct);

        var admins = await _userManager.GetUsersInRoleAsync("Admin");
        var officers = await _userManager.GetUsersInRoleAsync("TenderOfficer");
        var evaluators = await _userManager.GetUsersInRoleAsync("Evaluator");
        var bidders = await _userManager.GetUsersInRoleAsync("Bidder");

        var tenders = await _dbContext.Tenders
            .AsNoTracking()
            .Where(t => !t.IsDeleted)
            .ToListAsync(ct);

        var totalBids = await _dbContext.Bids.AsNoTracking().CountAsync(b => !b.IsDeleted, ct);
        var totalAuditLogs = await _dbContext.AuditLogs.AsNoTracking().CountAsync(ct);

        var recentLogs = await _dbContext.AuditLogs
            .AsNoTracking()
            .OrderByDescending(l => l.Timestamp)
            .Take(8)
            .ToListAsync(ct);

        var userEmailMap = allUsers.ToDictionary(u => u.Id, u => u.Email ?? string.Empty);

        return Ok(new
        {
            totalUsers = allUsers.Count,
            activeUsers = allUsers.Count(u => u.IsActive),
            inactiveUsers = allUsers.Count(u => !u.IsActive),
            adminCount = admins.Count(u => !u.IsDeleted),
            officerCount = officers.Count(u => !u.IsDeleted),
            evaluatorCount = evaluators.Count(u => !u.IsDeleted),
            bidderCount = bidders.Count(u => !u.IsDeleted),
            totalTenders = tenders.Count,
            publishedTenders = tenders.Count(t => t.Status == TenderStatus.Published),
            underEvaluationTenders = tenders.Count(t => t.Status == TenderStatus.UnderEvaluation),
            awardedTenders = tenders.Count(t => t.Status == TenderStatus.Awarded),
            totalEstimatedBudget = tenders.Sum(t => t.EstimatedBudget),
            totalBids,
            totalAuditLogs,
            recentLogs = recentLogs.Select(l => new
            {
                l.Id,
                l.UserId,
                UserEmail = l.UserId.HasValue && userEmailMap.TryGetValue(l.UserId.Value, out var email)
                    ? email
                    : (l.EntityId ?? "System"),
                l.Action,
                l.EntityName,
                l.EntityId,
                IpAddress = l.IpAddress ?? "N/A",
                IsSuccess = !string.Equals(l.Action, "LOGIN_FAILED", StringComparison.OrdinalIgnoreCase),
                FailureReason = string.Equals(l.Action, "LOGIN_FAILED", StringComparison.OrdinalIgnoreCase)
                    ? "Invalid credentials"
                    : null,
                l.Timestamp
            })
        });
    }

    [HttpGet]
    public async Task<IActionResult> GetUsers(
        [FromQuery] string? searchTerm,
        [FromQuery] string? role,
        [FromQuery] bool? isActive,
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = 10)
    {
        var query = _userManager.Users
            .AsNoTracking()
            .Where(u => !u.IsDeleted)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(role))
        {
            var usersInRole = await _userManager.GetUsersInRoleAsync(role.Trim());
            var roleUserIds = usersInRole.Select(u => u.Id).ToList();
            query = query.Where(u => roleUserIds.Contains(u.Id));
        }

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            var term = searchTerm.Trim().ToLower();
            query = query.Where(u => u.FullName.ToLower().Contains(term) || u.Email!.ToLower().Contains(term));
        }

        if (isActive.HasValue)
        {
            query = query.Where(u => u.IsActive == isActive.Value);
        }

        var safePage = Math.Max(1, pageNumber);
        var safeSize = Math.Clamp(pageSize, 1, 100);

        var totalCount = await query.CountAsync();
        var users = await query
            .OrderByDescending(u => u.Id)
            .Skip((safePage - 1) * safeSize)
            .Take(safeSize)
            .ToListAsync();

        var lastSuccessLogs = await _dbContext.AuditLogs
            .AsNoTracking()
            .Where(l => l.Action == "LOGIN_SUCCESS" && l.UserId != null)
            .GroupBy(l => l.UserId!.Value)
            .Select(g => new { UserId = g.Key, LastLoginAt = g.Max(x => x.Timestamp) })
            .ToDictionaryAsync(x => x.UserId, x => x.LastLoginAt);

        var items = new List<object>();

        foreach (var user in users)
        {
            var roles = await _userManager.GetRolesAsync(user);
            lastSuccessLogs.TryGetValue(user.Id, out var lastLogin);

            items.Add(new
            {
                id = user.Id,
                fullName = user.FullName,
                email = user.Email,
                roles = roles,
                isActive = user.IsActive,
                isDeleted = user.IsDeleted,
                lastLoginAt = lastLogin == default ? (DateTime?)null : lastLogin
            });
        }

        return Ok(new
        {
            items,
            totalCount,
            pageNumber = safePage,
            pageSize = safeSize
        });
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetUserById(int id)
    {
        var user = await _userManager.FindByIdAsync(id.ToString());
        if (user == null || user.IsDeleted) return NotFound();

        var roles = await _userManager.GetRolesAsync(user);

        return Ok(new
        {
            id = user.Id,
            fullName = user.FullName,
            email = user.Email,
            roles = roles,
            isActive = user.IsActive
        });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> SoftDeleteUser(int id)
    {
        if (int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var currentUserId) && currentUserId == id)
            return BadRequest(new ProblemDetails { Detail = "You cannot delete your own administrator account." });

        var user = await _userManager.FindByIdAsync(id.ToString());
        if (user == null || user.IsDeleted) return NotFound();

        user.IsDeleted = true;
        user.IsActive = false;
        user.RefreshToken = null;
        user.RefreshTokenExpiryTime = null;
        await _userManager.UpdateAsync(user);

        _dbContext.AuditLogs.Add(new AuditLog(
            "DELETED_USER",
            "ApplicationUser",
            int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var adminId) ? adminId : null,
            user.Email,
            HttpContext.Connection.RemoteIpAddress?.ToString()));
        await _dbContext.SaveChangesAsync();

        return NoContent();
    }

    [HttpGet("logs")]
    public async Task<IActionResult> GetLoginActivityLogs([FromQuery] int? userId, [FromQuery] int take = 50)
    {
        var query = _dbContext.AuditLogs.AsNoTracking().AsQueryable();
        if (userId.HasValue)
        {
            query = query.Where(l => l.UserId == userId.Value);
        }

        var logs = await query
            .OrderByDescending(l => l.Timestamp)
            .Take(Math.Clamp(take, 1, 200))
            .ToListAsync();

        var userIds = logs.Where(l => l.UserId.HasValue).Select(l => l.UserId!.Value).Distinct().ToList();
        var emails = await _userManager.Users
            .AsNoTracking()
            .Where(u => userIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, u => u.Email ?? string.Empty);

        return Ok(logs.Select(l => new
        {
            id = l.Id.ToString(),
            userId = l.UserId ?? 0,
            userEmail = l.UserId.HasValue && emails.TryGetValue(l.UserId.Value, out var email)
                ? email
                : (l.EntityId ?? "System"),
            action = l.Action,
            entityName = l.EntityName,
            entityId = l.EntityId,
            ipAddress = l.IpAddress ?? "N/A",
            userAgent = $"{l.Action} ({l.EntityName})",
            isSuccess = !string.Equals(l.Action, "LOGIN_FAILED", StringComparison.OrdinalIgnoreCase),
            failureReason = string.Equals(l.Action, "LOGIN_FAILED", StringComparison.OrdinalIgnoreCase)
                ? "Invalid email or password"
                : null,
            timestamp = l.Timestamp
        }));
    }
}
