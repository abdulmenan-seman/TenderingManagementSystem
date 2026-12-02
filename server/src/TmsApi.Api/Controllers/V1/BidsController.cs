namespace TmsApi.Api.Controllers.V1;

using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using TmsApi.Application.Bids.Commands.AddBidDocument;
using TmsApi.Application.Bids.Commands.SubmitBid;
using TmsApi.Application.Bids.DTOs;
using TmsApi.Application.Bids.Queries.GetBidsByTenderId;
using TmsApi.Application.Common.Interfaces;
using TmsApi.Infrastructure.Identity;
using TmsApi.Infrastructure.Persistence;

[ApiController]
[Route("api/v1/bids")]
[Authorize]
public class BidsController : ControllerBase
{
    private readonly ISender _mediator;
    private readonly TmsDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;

    public BidsController(ISender mediator, TmsDbContext context, UserManager<ApplicationUser> userManager)
    {
        _mediator = mediator;
        _context = context;
        _userManager = userManager;
    }

    [HttpPost]
    [Authorize(Roles = "Bidder")]
    public async Task<IActionResult> SubmitBid([FromBody] SubmitBidRequestDto dto, CancellationToken cancellationToken)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var bidderId))
            return Unauthorized();

        var result = await _mediator.Send(new SubmitBidCommand(bidderId, dto), cancellationToken);

        if (!result.IsSuccess)
            return BadRequest(new ProblemDetails { Detail = result.Error });

        return Ok(new { BidId = result.Value });
    }

    [HttpPost("{bidId:int}/documents")]
    [Authorize(Roles = "Bidder")]
    [RequestSizeLimit(20 * 1024 * 1024)]
    public async Task<IActionResult> AddDocument(int bidId, [FromForm] string documentType, [FromForm(Name = "file")] IFormFile? file, CancellationToken cancellationToken)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var bidderId))
            return Unauthorized();
        if (file is null || file.Length == 0)
            return BadRequest(new ProblemDetails { Detail = "No document file was provided." });
        if (file.Length > 20 * 1024 * 1024)
            return BadRequest(new ProblemDetails { Detail = "The document cannot be larger than 20 MB." });

        var ownsBid = await _context.Bids.AnyAsync(b => b.Id == bidId && b.SupplierId == bidderId && !b.IsDeleted, cancellationToken);
        if (!ownsBid)
            return NotFound();

        await using var stream = file.OpenReadStream();
        using var memoryStream = new MemoryStream();
        await stream.CopyToAsync(memoryStream, cancellationToken);
        var dto = new AddBidDocumentRequestDto(bidId, documentType, file.FileName, null!, memoryStream.ToArray(), file.ContentType);
        var result = await _mediator.Send(new AddBidDocumentCommand(dto), cancellationToken);

        if (!result.IsSuccess)
            return BadRequest(new ProblemDetails { Detail = result.Error });

        return Ok(new { DocumentId = result.Value });
    }

    [HttpGet("mine")]
    [Authorize(Roles = "Bidder")]
    public async Task<IActionResult> GetMine(CancellationToken cancellationToken)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var bidderId))
            return Unauthorized();

        var bids = await _context.Bids
            .AsNoTracking()
            .Include(b => b.Documents)
            .Include(b => b.Tender)
            .Where(b => b.SupplierId == bidderId && !b.IsDeleted)
            .OrderByDescending(b => b.SubmissionDate)
            .ToListAsync(cancellationToken);

        return Ok(bids.Select(b => new BidderBidResponseDto(
            b.Id,
            b.TenderId,
            b.Tender.ReferenceNumber,
            b.Tender.Title,
            b.Tender.Status.ToString(),
            b.Tender.SubmissionDeadline,
            b.Tender.EstimatedBudget,
            b.SupplierId,
            b.FinancialProposalAmount,
            b.SubmissionDate,
            b.Status.ToString(),
            b.Documents.Select(d => new BidDocumentDto(
                d.Id, d.DocumentType, d.FileName, $"/api/v1/bids/documents/{d.Id}/download", d.UploadedAt)).ToList())));
    }

    [HttpGet("results")]
    [Authorize(Roles = "Bidder")]
    public async Task<IActionResult> GetMyResults(CancellationToken cancellationToken)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var bidderId))
            return Unauthorized();

        var myBids = await _context.Bids
            .AsNoTracking()
            .Include(b => b.Tender)
            .Where(b => b.SupplierId == bidderId && !b.IsDeleted)
            .OrderByDescending(b => b.SubmissionDate)
            .ToListAsync(cancellationToken);

        var tenderIds = myBids.Select(b => b.TenderId).Distinct().ToList();
        var tenderResults = await _context.TenderResults
            .AsNoTracking()
            .Where(tr => tenderIds.Contains(tr.TenderId))
            .ToDictionaryAsync(tr => tr.TenderId, cancellationToken);

        var results = myBids.Select(b =>
        {
            tenderResults.TryGetValue(b.TenderId, out var tenderResult);
            var isWinner = b.Status == TmsApi.Domain.Entities.BidStatus.Awarded
                           || (tenderResult is not null && tenderResult.WinningBidId == b.Id)
                           || b.Tender.WinningBidId == b.Id;

            return new BidderResultDto(
                b.TenderId,
                b.Tender.ReferenceNumber,
                b.Tender.Title,
                b.Tender.Status.ToString(),
                b.Id,
                b.FinancialProposalAmount,
                b.Status.ToString(),
                isWinner,
                tenderResult?.AwardedAmount,
                tenderResult?.AwardedAt,
                tenderResult?.SummaryNotes);
        });

        return Ok(results);
    }

    [HttpGet("profile")]
    [Authorize(Roles = "Bidder")]
    public async Task<IActionResult> GetMyProfile(CancellationToken cancellationToken)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var bidderId))
            return Unauthorized();

        var user = await _userManager.FindByIdAsync(bidderId.ToString());
        if (user is null || user.IsDeleted)
            return NotFound();

        var profile = await _context.BidderProfiles
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.UserId == bidderId, cancellationToken);

        if (profile is null)
            return NotFound(new ProblemDetails { Detail = "Bidder company profile was not found." });

        return Ok(new BidderProfileDto(
            user.Id,
            user.FullName,
            user.Email ?? string.Empty,
            user.PhoneNumber,
            profile.CompanyName,
            profile.ContactPerson,
            profile.BusinessLicenseNo,
            profile.TaxId,
            profile.Address));
    }

    [HttpPut("profile")]
    [Authorize(Roles = "Bidder")]
    public async Task<IActionResult> UpdateMyProfile([FromBody] UpdateBidderProfileRequestDto dto, CancellationToken cancellationToken)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var bidderId))
            return Unauthorized();

        var user = await _userManager.FindByIdAsync(bidderId.ToString());
        if (user is null || user.IsDeleted)
            return NotFound();

        var profile = await _context.BidderProfiles
            .FirstOrDefaultAsync(p => p.UserId == bidderId, cancellationToken);

        if (profile is null)
            return NotFound(new ProblemDetails { Detail = "Bidder company profile was not found." });

        try
        {
            user.FullName = dto.FullName.Trim();
            user.PhoneNumber = string.IsNullOrWhiteSpace(dto.PhoneNumber) ? null : dto.PhoneNumber.Trim();
            profile.Update(
                dto.CompanyName.Trim(),
                dto.ContactPerson.Trim(),
                dto.BusinessLicenseNo.Trim(),
                dto.TaxId.Trim(),
                dto.Address.Trim());

            await _userManager.UpdateAsync(user);
            await _context.SaveChangesAsync(cancellationToken);

            return Ok(new BidderProfileDto(
                user.Id,
                user.FullName,
                user.Email ?? string.Empty,
                user.PhoneNumber,
                profile.CompanyName,
                profile.ContactPerson,
                profile.BusinessLicenseNo,
                profile.TaxId,
                profile.Address));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new ProblemDetails { Detail = ex.Message });
        }
    }

    [HttpGet("documents/{documentId:int}/download")]
    [Authorize(Roles = "Bidder,TenderOfficer,Admin,Evaluator")]
    public async Task<IActionResult> DownloadDocument(int documentId, CancellationToken cancellationToken)
    {
        var document = await _context.BidDocuments.Include(d => d.Bid)
            .FirstOrDefaultAsync(d => d.Id == documentId && !d.Bid.IsDeleted, cancellationToken);
        if (document is null) return NotFound();

        if (User.IsInRole("Bidder") && (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var bidderId) || document.Bid.SupplierId != bidderId))
            return NotFound();

        return File(document.Content, document.ContentType, document.FileName);
    }

    [HttpDelete("{bidId:int}")]
    [Authorize(Roles = "Bidder")]
    public async Task<IActionResult> Withdraw(int bidId, CancellationToken cancellationToken)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var bidderId))
            return Unauthorized();

        var bid = await _context.Bids.FirstOrDefaultAsync(
            b => b.Id == bidId && b.SupplierId == bidderId && !b.IsDeleted, cancellationToken);
        if (bid is null) return NotFound();

        try
        {
            bid.Withdraw();
            await _context.SaveChangesAsync(cancellationToken);
            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new ProblemDetails { Detail = ex.Message });
        }
    }

    [HttpGet("tender/{tenderId:int}")]
    [Authorize(Roles = "TenderOfficer,Evaluator,Admin")]
    public async Task<IActionResult> GetByTenderId(int tenderId, CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new GetBidsByTenderIdQuery(tenderId), cancellationToken);

        if (!result.IsSuccess)
            return NotFound(new ProblemDetails { Detail = result.Error });

        return Ok(result.Value);
    }
}