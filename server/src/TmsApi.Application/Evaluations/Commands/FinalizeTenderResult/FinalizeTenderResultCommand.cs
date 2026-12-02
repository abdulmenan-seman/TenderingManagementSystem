namespace TmsApi.Application.Evaluations.Commands.FinalizeTenderResult;

using MediatR;
using Microsoft.EntityFrameworkCore;
using TmsApi.Application.Common.Interfaces;
using TmsApi.Application.Common.Models;
using TmsApi.Application.Evaluations.DTOs;
using TmsApi.Domain.Entities;

public record FinalizeTenderResultCommand(FinalizeTenderResultRequestDto FinalizeDto) : IRequest<Result<TenderResultResponseDto>>;

public class FinalizeTenderResultCommandHandler : IRequestHandler<FinalizeTenderResultCommand, Result<TenderResultResponseDto>>
{
    private readonly ITmsDbContext _context;
    private readonly INotificationService _notificationService;

    public FinalizeTenderResultCommandHandler(ITmsDbContext context, INotificationService notificationService)
    {
        _context = context;
        _notificationService = notificationService;
    }

    public async Task<Result<TenderResultResponseDto>> Handle(FinalizeTenderResultCommand request, CancellationToken cancellationToken)
    {
        var dto = request.FinalizeDto;

        var tender = await _context.Tenders.FindAsync(new object[] { dto.TenderId }, cancellationToken);
        if (tender is null)
            return Result<TenderResultResponseDto>.Failure($"Tender with ID {dto.TenderId} was not found.");

        var winningBid = await _context.Bids.FindAsync(new object[] { dto.WinningBidId }, cancellationToken);
        if (winningBid is null || winningBid.TenderId != dto.TenderId)
            return Result<TenderResultResponseDto>.Failure($"Winning bid with ID {dto.WinningBidId} is invalid for this tender.");

        if (tender.Status == TenderStatus.Closed || tender.Status == TenderStatus.UnderEvaluation)
        {
            tender.AwardToBid(dto.WinningBidId);
        }

        // Mark winning bid as Awarded and reject other submitted bids
        var allBids = await _context.Bids.Where(b => b.TenderId == dto.TenderId && !b.IsDeleted).ToListAsync(cancellationToken);
        foreach (var bid in allBids)
        {
            if (bid.Id == dto.WinningBidId)
                bid.UpdateStatus(BidStatus.Awarded);
            else if (bid.Status != BidStatus.Disqualified)
                bid.UpdateStatus(BidStatus.Rejected);
        }

        var existingResult = await _context.TenderResults.FirstOrDefaultAsync(tr => tr.TenderId == dto.TenderId, cancellationToken);
        TenderResult savedResult;
        if (existingResult is null && dto.AwardedByOfficerId > 0)
        {
            savedResult = new TenderResult(dto.TenderId, dto.WinningBidId, dto.AwardedByOfficerId, winningBid.FinancialProposalAmount, dto.Remarks);
            _context.TenderResults.Add(savedResult);
        }
        else
        {
            savedResult = existingResult!;
        }

        await _context.SaveChangesAsync(cancellationToken);

        await _notificationService.SendNotificationAsync(
            winningBid.SupplierId,
            "Bid Awarded",
            $"Congratulations! Your bid for '{tender.Title}' ({tender.ReferenceNumber}) has been awarded.",
            "TenderAwarded",
            cancellationToken);

        var otherBidderIds = allBids
            .Where(b => b.SupplierId != winningBid.SupplierId)
            .Select(b => b.SupplierId)
            .Distinct();

        await _notificationService.SendNotificationToUsersAsync(
            otherBidderIds,
            "Tender Result Published",
            $"Evaluation for '{tender.Title}' ({tender.ReferenceNumber}) has been finalized.",
            "TenderAwarded",
            cancellationToken);

        var response = new TenderResultResponseDto(
            savedResult?.Id ?? 1,
            dto.TenderId,
            dto.WinningBidId,
            dto.AwardedByOfficerId,
            savedResult?.AwardedAt ?? DateTime.UtcNow,
            dto.Remarks
        );

        return Result<TenderResultResponseDto>.Success(response);
    }
}
