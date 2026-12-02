namespace TmsApi.Application.Evaluations.Commands.SubmitBidEvaluation;

using MediatR;
using Microsoft.EntityFrameworkCore;
using TmsApi.Application.Common.Interfaces;
using TmsApi.Application.Common.Models;
using TmsApi.Application.Evaluations.DTOs;
using TmsApi.Domain.Entities;

public record SubmitBidEvaluationCommand(int EvaluatorId, SubmitBidEvaluationRequestDto EvaluationDto) : IRequest<Result<int>>;

public class SubmitBidEvaluationCommandHandler : IRequestHandler<SubmitBidEvaluationCommand, Result<int>>
{
    private readonly ITmsDbContext _context;
    private readonly INotificationService _notificationService;

    public SubmitBidEvaluationCommandHandler(ITmsDbContext context, INotificationService notificationService)
    {
        _context = context;
        _notificationService = notificationService;
    }

    public async Task<Result<int>> Handle(SubmitBidEvaluationCommand request, CancellationToken cancellationToken)
    {
        var dto = request.EvaluationDto;

        var bid = await _context.Bids
            .Include(b => b.Tender)
            .FirstOrDefaultAsync(b => b.Id == dto.BidId && !b.IsDeleted, cancellationToken);
        if (bid is null)
            return Result<int>.Failure($"Bid with ID {dto.BidId} was not found.");

        var criteriaExists = await _context.EvaluationCriteria.FindAsync(new object[] { dto.CriteriaId }, cancellationToken);
        if (criteriaExists is null)
            return Result<int>.Failure($"Evaluation criteria with ID {dto.CriteriaId} was not found.");

        if (criteriaExists.TenderId != bid.TenderId)
            return Result<int>.Failure("The selected evaluation criterion does not belong to this bid's tender.");

        if (dto.Score > criteriaExists.MaxScore)
            return Result<int>.Failure($"Score cannot exceed the maximum of {criteriaExists.MaxScore}.");

        try
        {
            var existingEvaluation = await _context.BidEvaluations.FirstOrDefaultAsync(
                e => e.BidId == dto.BidId &&
                     e.EvaluatorId == request.EvaluatorId &&
                     e.EvaluationCriteriaId == dto.CriteriaId,
                cancellationToken);

            BidEvaluation evaluation;
            if (existingEvaluation is not null)
            {
                existingEvaluation.UpdateScore(dto.Score, dto.Remarks);
                evaluation = existingEvaluation;
            }
            else
            {
                evaluation = new BidEvaluation(
                    dto.BidId,
                    request.EvaluatorId,
                    dto.CriteriaId,
                    dto.Score,
                    dto.Remarks
                );
                _context.BidEvaluations.Add(evaluation);
            }

            if (bid.Status == BidStatus.Submitted)
            {
                bid.UpdateStatus(BidStatus.UnderReview);
            }

            await _context.SaveChangesAsync(cancellationToken);

            await _notificationService.SendNotificationAsync(
                bid.Tender.CreatedByOfficerId,
                "Evaluation Score Submitted",
                $"An evaluator scored Bid #{bid.Id} for '{bid.Tender.Title}' ({criteriaExists.CriteriaName}: {dto.Score}/{criteriaExists.MaxScore}).",
                "EvaluationSubmitted",
                cancellationToken);

            return Result<int>.Success(evaluation.Id);
        }
        catch (ArgumentOutOfRangeException ex)
        {
            return Result<int>.Failure(ex.Message);
        }
    }
}
