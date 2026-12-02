namespace TmsApi.Application.Tenders.Handlers;

using MediatR;
using Microsoft.EntityFrameworkCore;
using TmsApi.Application.Common.Interfaces;
using TmsApi.Application.Common.Models;
using TmsApi.Application.Tenders.QueriesAndCommands;

public class StartTenderEvaluationCommandHandler : IRequestHandler<StartTenderEvaluationCommand, Result<bool>>
{
    private readonly ITmsDbContext context;
    private readonly INotificationService notificationService;

    public StartTenderEvaluationCommandHandler(ITmsDbContext context, INotificationService notificationService)
    {
        this.context = context;
        this.notificationService = notificationService;
    }

    public async Task<Result<bool>> Handle(StartTenderEvaluationCommand request, CancellationToken cancellationToken)
    {
        var tender = await context.Tenders.FirstOrDefaultAsync(t => t.Id == request.Id && !t.IsDeleted, cancellationToken);
        if (tender is null) return Result<bool>.Failure($"Tender with ID {request.Id} was not found.");

        try
        {
            tender.StartEvaluation();
            await context.SaveChangesAsync(cancellationToken);

            var bidderIds = await context.Bids
                .AsNoTracking()
                .Where(b => b.TenderId == tender.Id && !b.IsDeleted)
                .Select(b => b.SupplierId)
                .Distinct()
                .ToListAsync(cancellationToken);

            await notificationService.SendNotificationToUsersAsync(
                bidderIds,
                "Tender Under Evaluation",
                $"Evaluation has started for tender '{tender.Title}' ({tender.ReferenceNumber}).",
                "TenderUnderEvaluation",
                cancellationToken);

            return Result<bool>.Success(true);
        }
        catch (InvalidOperationException ex)
        {
            return Result<bool>.Failure(ex.Message);
        }
    }
}

public class CloseTenderCommandHandler : IRequestHandler<CloseTenderCommand, Result<bool>>
{
    private readonly ITmsDbContext context;
    private readonly INotificationService notificationService;

    public CloseTenderCommandHandler(ITmsDbContext context, INotificationService notificationService)
    {
        this.context = context;
        this.notificationService = notificationService;
    }

    public async Task<Result<bool>> Handle(CloseTenderCommand request, CancellationToken cancellationToken)
    {
        var tender = await context.Tenders.FirstOrDefaultAsync(t => t.Id == request.Id && !t.IsDeleted, cancellationToken);
        if (tender is null) return Result<bool>.Failure($"Tender with ID {request.Id} was not found.");

        try
        {
            tender.CloseTender();
            await context.SaveChangesAsync(cancellationToken);

            var bidderIds = await context.Bids
                .AsNoTracking()
                .Where(b => b.TenderId == tender.Id && !b.IsDeleted)
                .Select(b => b.SupplierId)
                .Distinct()
                .ToListAsync(cancellationToken);

            await notificationService.SendNotificationToUsersAsync(
                bidderIds,
                "Tender Closed",
                $"Tender '{tender.Title}' ({tender.ReferenceNumber}) has been closed.",
                "TenderClosed",
                cancellationToken);

            return Result<bool>.Success(true);
        }
        catch (InvalidOperationException ex)
        {
            return Result<bool>.Failure(ex.Message);
        }
    }
}
