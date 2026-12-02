namespace TmsApi.Api.Controllers.V1;

using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using TmsApi.Application.Common.Interfaces;
using TmsApi.Application.Evaluations.Commands.FinalizeTenderResult;
using TmsApi.Application.Evaluations.Commands.SubmitBidEvaluation;
using TmsApi.Application.Evaluations.DTOs;
using TmsApi.Application.Evaluations.Queries.GetEvaluationsByBidId;

[ApiController]
[Route("api/v1/bid-evaluations")]
[Authorize(Roles = "TenderOfficer,Evaluator,Admin")]
public class BidEvaluationsController : ControllerBase
{
    private readonly ISender _mediator;
    private readonly ITmsDbContext _context;

    public BidEvaluationsController(ISender mediator, ITmsDbContext context)
    {
        _mediator = mediator;
        _context = context;
    }

    [HttpPost("score")]
    public async Task<IActionResult> SubmitEvaluation([FromBody] SubmitBidEvaluationRequestDto dto, CancellationToken cancellationToken)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var evaluatorId))
            return Unauthorized();

        var result = await _mediator.Send(new SubmitBidEvaluationCommand(evaluatorId, dto), cancellationToken);

        if (!result.IsSuccess)
            return BadRequest(new ProblemDetails { Detail = result.Error });

        return Ok(new { EvaluationId = result.Value });
    }

    [HttpGet("bid/{bidId:int}")]
    public async Task<IActionResult> GetByBidId(int bidId, CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new GetEvaluationsByBidIdQuery(bidId), cancellationToken);

        if (!result.IsSuccess)
            return BadRequest(new ProblemDetails { Detail = result.Error });

        return Ok(result.Value);
    }

    [HttpGet("tender/{tenderId:int}/evaluator-workspace")]
    public async Task<IActionResult> GetEvaluatorWorkspace(int tenderId, CancellationToken cancellationToken)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var evaluatorId))
            return Unauthorized();

        if (User.IsInRole("Evaluator") && !User.IsInRole("Admin") && !User.IsInRole("TenderOfficer"))
        {
            var isAssigned = await _context.TenderEvaluatorAssignments
                .AsNoTracking()
                .AnyAsync(a => a.TenderId == tenderId && a.EvaluatorId == evaluatorId, cancellationToken);
            if (!isAssigned)
                return Forbid();
        }

        var tender = await _context.Tenders
            .AsNoTracking()
            .Include(t => t.Documents)
            .FirstOrDefaultAsync(t => t.Id == tenderId && !t.IsDeleted, cancellationToken);
        if (tender is null)
            return NotFound();

        var criteria = await _context.EvaluationCriteria
            .AsNoTracking()
            .Where(c => c.TenderId == tenderId)
            .ToListAsync(cancellationToken);

        var bids = await _context.Bids
            .AsNoTracking()
            .Include(b => b.Documents)
            .Where(b => b.TenderId == tenderId && !b.IsDeleted)
            .OrderByDescending(b => b.SubmissionDate)
            .ToListAsync(cancellationToken);

        var bidIds = bids.Select(b => b.Id).ToList();
        var supplierIds = bids.Select(b => b.SupplierId).Distinct().ToList();

        var myEvaluations = await _context.BidEvaluations
            .AsNoTracking()
            .Where(e => bidIds.Contains(e.BidId) && e.EvaluatorId == evaluatorId)
            .ToListAsync(cancellationToken);

        var profiles = await _context.BidderProfiles
            .AsNoTracking()
            .Where(p => supplierIds.Contains(p.UserId))
            .ToDictionaryAsync(p => p.UserId, cancellationToken);

        return Ok(new
        {
            Tender = new
            {
                tender.Id,
                tender.ReferenceNumber,
                tender.Title,
                tender.Description,
                tender.EstimatedBudget,
                tender.SubmissionDeadline,
                Status = tender.Status.ToString(),
                Documents = tender.Documents.Select(d => new
                {
                    d.Id,
                    d.FileName,
                    FilePath = $"/api/v1/tenders/documents/{d.Id}/download",
                    d.UploadedAt
                })
            },
            Criteria = criteria.Select(c => new
            {
                c.Id,
                c.CriteriaName,
                c.Description,
                c.WeightPercentage,
                c.MaxScore
            }),
            Bids = bids.Select(b =>
            {
                profiles.TryGetValue(b.SupplierId, out var profile);
                var evals = myEvaluations.Where(e => e.BidId == b.Id).ToList();

                decimal myWeightedScore = 0m;
                foreach (var criterion in criteria)
                {
                    var match = evals.FirstOrDefault(e => e.EvaluationCriteriaId == criterion.Id);
                    if (match is not null && criterion.MaxScore > 0)
                    {
                        myWeightedScore += (match.AssignedScore / criterion.MaxScore) * criterion.WeightPercentage;
                    }
                }

                return new
                {
                    b.Id,
                    b.TenderId,
                    b.SupplierId,
                    CompanyName = profile?.CompanyName ?? $"Supplier #{b.SupplierId}",
                    b.FinancialProposalAmount,
                    b.SubmissionDate,
                    Status = b.Status.ToString(),
                    Documents = b.Documents.Select(d => new
                    {
                        d.Id,
                        d.DocumentType,
                        d.FileName,
                        FilePath = $"/api/v1/bids/documents/{d.Id}/download",
                        d.UploadedAt
                    }),
                    MyWeightedScore = Math.Round(myWeightedScore, 2),
                    MyScores = evals.Select(e => new
                    {
                        e.Id,
                        CriteriaId = e.EvaluationCriteriaId,
                        Score = e.AssignedScore,
                        Remarks = e.Comments ?? string.Empty,
                        e.EvaluatedAt
                    })
                };
            })
        });
    }

    [HttpGet("my-reports")]
    public async Task<IActionResult> GetMyEvaluationReports(CancellationToken cancellationToken)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var evaluatorId))
            return Unauthorized();

        var myEvals = await _context.BidEvaluations
            .AsNoTracking()
            .Include(e => e.Bid)
            .ThenInclude(b => b.Tender)
            .Include(e => e.EvaluationCriteria)
            .Where(e => e.EvaluatorId == evaluatorId && !e.Bid.IsDeleted && !e.Bid.Tender.IsDeleted)
            .OrderByDescending(e => e.EvaluatedAt)
            .ToListAsync(cancellationToken);

        var supplierIds = myEvals.Select(e => e.Bid.SupplierId).Distinct().ToList();
        var profiles = await _context.BidderProfiles
            .AsNoTracking()
            .Where(p => supplierIds.Contains(p.UserId))
            .ToDictionaryAsync(p => p.UserId, cancellationToken);

        return Ok(myEvals.Select(e =>
        {
            profiles.TryGetValue(e.Bid.SupplierId, out var profile);
            return new
            {
                e.Id,
                TenderId = e.Bid.TenderId,
                TenderReferenceNumber = e.Bid.Tender.ReferenceNumber,
                TenderTitle = e.Bid.Tender.Title,
                TenderStatus = e.Bid.Tender.Status.ToString(),
                BidId = e.BidId,
                CompanyName = profile?.CompanyName ?? $"Supplier #{e.Bid.SupplierId}",
                CriteriaName = e.EvaluationCriteria.CriteriaName,
                WeightPercentage = e.EvaluationCriteria.WeightPercentage,
                MaxScore = e.EvaluationCriteria.MaxScore,
                AssignedScore = e.AssignedScore,
                Remarks = e.Comments ?? string.Empty,
                e.EvaluatedAt
            };
        }));
    }

    [HttpGet("tender/{tenderId:int}/summary")]
    public async Task<IActionResult> GetTenderEvaluationSummary(int tenderId, CancellationToken cancellationToken)
    {
        var tender = await _context.Tenders
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == tenderId && !t.IsDeleted, cancellationToken);
        if (tender is null)
            return NotFound();

        var criteria = await _context.EvaluationCriteria
            .AsNoTracking()
            .Where(c => c.TenderId == tenderId)
            .ToListAsync(cancellationToken);

        var bids = await _context.Bids
            .AsNoTracking()
            .Where(b => b.TenderId == tenderId && !b.IsDeleted)
            .OrderByDescending(b => b.SubmissionDate)
            .ToListAsync(cancellationToken);

        var bidIds = bids.Select(b => b.Id).ToList();
        var supplierIds = bids.Select(b => b.SupplierId).Distinct().ToList();

        var evaluations = await _context.BidEvaluations
            .AsNoTracking()
            .Where(e => bidIds.Contains(e.BidId))
            .ToListAsync(cancellationToken);

        var profiles = await _context.BidderProfiles
            .AsNoTracking()
            .Where(p => supplierIds.Contains(p.UserId))
            .ToDictionaryAsync(p => p.UserId, cancellationToken);

        var tenderResult = await _context.TenderResults
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.TenderId == tenderId, cancellationToken);

        var bidSummaries = bids.Select(bid =>
        {
            profiles.TryGetValue(bid.SupplierId, out var profile);
            var bidEvals = evaluations.Where(e => e.BidId == bid.Id).ToList();

            decimal weightedScore = 0m;
            foreach (var criterion in criteria)
            {
                var scoresForCriterion = bidEvals.Where(e => e.EvaluationCriteriaId == criterion.Id).ToList();
                if (scoresForCriterion.Count > 0 && criterion.MaxScore > 0)
                {
                    var avgScore = scoresForCriterion.Average(e => e.AssignedScore);
                    weightedScore += (avgScore / criterion.MaxScore) * criterion.WeightPercentage;
                }
            }

            return new
            {
                BidId = bid.Id,
                bid.SupplierId,
                CompanyName = profile?.CompanyName ?? $"Supplier #{bid.SupplierId}",
                bid.FinancialProposalAmount,
                bid.SubmissionDate,
                Status = bid.Status.ToString(),
                EvaluatorCount = bidEvals.Select(e => e.EvaluatorId).Distinct().Count(),
                EvaluationsCount = bidEvals.Count,
                WeightedScore = Math.Round(weightedScore, 2)
            };
        }).OrderByDescending(b => b.WeightedScore).ToList();

        return Ok(new
        {
            TenderId = tender.Id,
            tender.ReferenceNumber,
            tender.Title,
            Status = tender.Status.ToString(),
            tender.EstimatedBudget,
            Criteria = criteria.Select(c => new
            {
                c.Id,
                c.CriteriaName,
                c.Description,
                c.WeightPercentage,
                c.MaxScore
            }),
            Bids = bidSummaries,
            FinalResult = tenderResult is null
                ? null
                : new
                {
                    tenderResult.Id,
                    tenderResult.WinningBidId,
                    tenderResult.AwardedAmount,
                    tenderResult.AwardedAt,
                    tenderResult.SummaryNotes
                }
        });
    }

    [HttpGet("awards")]
    [Authorize(Roles = "TenderOfficer,Admin")]
    public async Task<IActionResult> GetAwards(CancellationToken cancellationToken)
    {
        var results = await _context.TenderResults
            .AsNoTracking()
            .Include(r => r.Tender)
            .Include(r => r.WinningBid)
            .Where(r => !r.Tender.IsDeleted)
            .OrderByDescending(r => r.AwardedAt)
            .ToListAsync(cancellationToken);

        var supplierIds = results.Select(r => r.WinningBid.SupplierId).Distinct().ToList();
        var profiles = await _context.BidderProfiles
            .AsNoTracking()
            .Where(p => supplierIds.Contains(p.UserId))
            .ToDictionaryAsync(p => p.UserId, cancellationToken);

        return Ok(results.Select(r =>
        {
            profiles.TryGetValue(r.WinningBid.SupplierId, out var profile);
            return new
            {
                r.Id,
                r.TenderId,
                TenderReferenceNumber = r.Tender.ReferenceNumber,
                TenderTitle = r.Tender.Title,
                EstimatedBudget = r.Tender.EstimatedBudget,
                r.WinningBidId,
                WinningCompanyName = profile?.CompanyName ?? $"Supplier #{r.WinningBid.SupplierId}",
                r.AwardedAmount,
                r.AwardedAt,
                r.SummaryNotes
            };
        }));
    }

    [HttpPost("finalize-result")]
    [Authorize(Roles = "TenderOfficer,Admin")]
    public async Task<IActionResult> FinalizeResult([FromBody] FinalizeTenderResultRequestDto dto, CancellationToken cancellationToken)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var officerId))
            return Unauthorized();

        var sanitizedDto = dto with { AwardedByOfficerId = officerId };
        var result = await _mediator.Send(new FinalizeTenderResultCommand(sanitizedDto), cancellationToken);

        if (!result.IsSuccess)
            return BadRequest(new ProblemDetails { Detail = result.Error });

        return Ok(result.Value);
    }
}
